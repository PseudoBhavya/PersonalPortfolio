import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, type Interactions } from '@google/genai';
import { buildPinkySystemInstruction } from '@/lib/pinky/systemInstruction';
import { checkPinkyRateLimit } from '@/lib/pinky/rateLimit';

const GEMINI_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODELS: Array<{ model: string; thinkingLevel: 'low' | 'minimal' }> = [
  { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal' },
];
const MAX_MESSAGE_CHARS = 1200;
const MAX_HISTORY_TURNS = 12;
const MAX_HISTORY_CHARS = 1000;
const REQUEST_TIMEOUT_MS = 60_000;

interface IncomingHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

interface IncomingChatBody {
  message?: unknown;
  previousInteractionId?: unknown;
  history?: unknown;
}

const PROJECT_MATCHERS: Array<{ id: string; re: RegExp }> = [
  { id: 'devdebug-ai', re: /\bdevdebug\b/i },
  { id: 'gravitas-ai', re: /\bgravitas/i },
  { id: 'dilse-tadka', re: /\bdil\s?se\s?tadka\b|\bdilsetadka\b/i },
  { id: 'cubesnap', re: /\bcubesnap\b|\bkociemba\b/i },
  { id: 'sorted', re: /\bsorted\b/i },
  { id: 'nexus-bridge', re: /\bnexus\s?bridge\b/i },
];

function extractFeaturedProjectIds(userMsg: string, replyText: string): string[] {
  const combined = `${userMsg}\n${replyText}`;
  const matched: string[] = [];
  for (const { id, re } of PROJECT_MATCHERS) {
    if (re.test(combined) && !matched.includes(id)) {
      matched.push(id);
    }
  }
  return matched;
}

function inferReplyMood(
  replyText: string,
  featuredProjectIds: string[]
): 'approving' | 'proud' | 'confused' {
  const lower = replyText.toLowerCase();
  if (
    lower.includes("don't have confirmed") ||
    lower.includes('do not have confirmed') ||
    lower.includes("don't have details") ||
    lower.includes('do not have details') ||
    lower.includes('not in my verified') ||
    lower.includes('no confirmed record')
  ) {
    return 'confused';
  }
  if (featuredProjectIds.length > 0) {
    return 'proud';
  }
  return 'approving';
}

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) {
    const first = fwd.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.headers.get('x-real-ip')?.trim() || 'local-visitor';
}

function sanitizeHistory(raw: unknown): IncomingHistoryTurn[] {
  if (!Array.isArray(raw)) return [];
  const valid: IncomingHistoryTurn[] = [];
  for (const item of raw.slice(-MAX_HISTORY_TURNS)) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role === 'user' || role === 'assistant') && typeof content === 'string') {
      const cleaned = content.trim();
      if (cleaned) {
        valid.push({
          role,
          content: cleaned.slice(0, MAX_HISTORY_CHARS),
        });
      }
    }
  }
  return valid;
}

function buildFallbackTranscriptInput(history: IncomingHistoryTurn[], latestMessage: string): string {
  if (history.length === 0) return latestMessage;
  const recent = history
    .slice(-8)
    .map((h) => `${h.role === 'user' ? 'Visitor' : 'Pinky'}: ${h.content}`)
    .join('\n');
  return `Conversation so far:\n${recent}\n\nVisitor: ${latestMessage}`;
}

function formatFriendlyApiError(err: unknown): {
  status: number;
  message: string;
  retryable: boolean;
} {
  const rawMsg = err instanceof Error ? err.message : String(err ?? '');
  const lower = rawMsg.toLowerCase();

  if (err instanceof DOMException && err.name === 'AbortError') {
    return {
      status: 504,
      message: 'Pinky took a little too long to respond. Please try again.',
      retryable: true,
    };
  }
  if (
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit')
  ) {
    return {
      status: 429,
      message: 'Gemini API quota or rate limit was reached. Please wait a moment and retry.',
      retryable: true,
    };
  }
  if (
    lower.includes('api key') ||
    lower.includes('api_key') ||
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('permission')
  ) {
    return {
      status: 503,
      message: 'Gemini authentication failed on the server. Please verify GEMINI_API_KEY.',
      retryable: false,
    };
  }
  if (
    lower.includes('503') ||
    lower.includes('high demand') ||
    lower.includes('service_unavailable') ||
    lower.includes('unavailable') ||
    lower.includes('overloaded')
  ) {
    return {
      status: 503,
      message: 'Gemini AI is experiencing temporary high traffic right now. Please tap Retry in a moment.',
      retryable: true,
    };
  }
  if (lower.includes('fetch failed') || lower.includes('network') || lower.includes('enotfound')) {
    return {
      status: 502,
      message: 'Could not reach the Gemini service due to a network issue. Please retry.',
      retryable: true,
    };
  }

  return {
    status: 502,
    message: 'Pinky encountered a temporary AI service error. Please try again.',
    retryable: true,
  };
}

function sseLine(payload: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`);
}

function isTransientUpstreamError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err ?? '').toLowerCase();
  const status = (err as { status?: number })?.status;
  return (
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('service_unavailable') ||
    msg.includes('high demand') ||
    msg.includes('unusable') ||
    msg.includes('temporarily') ||
    msg.includes('econnreset')
  );
}

function isQuotaOrRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err ?? '').toLowerCase();
  const status = (err as { status?: number })?.status;
  return (
    status === 429 ||
    msg.includes('429') ||
    msg.includes('quota') ||
    msg.includes('rate limit') ||
    msg.includes('resource_exhausted')
  );
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Pinky's Gemini AI service is not configured on this server (missing GEMINI_API_KEY).",
      },
      { status: 503 }
    );
  }

  const rate = checkPinkyRateLimit(getClientIp(req));
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: 'Too many messages sent quickly. Please wait a few seconds and try again.',
      },
      {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSec) },
      }
    );
  }

  let body: IncomingChatBody;
  try {
    body = (await req.json()) as IncomingChatBody;
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  if (typeof body.message !== 'string') {
    return NextResponse.json({ error: 'Message must be a text string.' }, { status: 400 });
  }

  const message = body.message.trim();
  if (!message) {
    return NextResponse.json({ error: 'Please enter a message before sending.' }, { status: 400 });
  }
  if (message.length > MAX_MESSAGE_CHARS) {
    return NextResponse.json(
      { error: `Please keep messages under ${MAX_MESSAGE_CHARS} characters.` },
      { status: 400 }
    );
  }

  const prevIdRaw =
    typeof body.previousInteractionId === 'string' ? body.previousInteractionId.trim() : '';
  const previousInteractionId =
    prevIdRaw && prevIdRaw.length <= 160 && /^[a-zA-Z0-9_-]+$/.test(prevIdRaw)
      ? prevIdRaw
      : undefined;

  const history = sanitizeHistory(body.history);
  const systemInstruction = buildPinkySystemInstruction();
  const ai = new GoogleGenAI({ apiKey });

  const timeoutCtrl = new AbortController();
  const timeoutId = setTimeout(() => timeoutCtrl.abort(), REQUEST_TIMEOUT_MS);
  const forwardAbort = () => timeoutCtrl.abort();
  req.signal.addEventListener('abort', forwardAbort, { once: true });

  const openInteractionStream = async (usePrevId: string | undefined) => {
    const candidates: Array<{ model: string; thinkingLevel: 'low' | 'minimal'; retries: number }> = [
      { model: GEMINI_MODEL, thinkingLevel: 'low', retries: 2 },
      ...FALLBACK_MODELS.map((f) => ({ ...f, retries: 2 })),
    ];

    const createOnce = (
      model: string,
      thinkingLevel: 'low' | 'minimal',
      prevId: string | undefined
    ) => {
      const inputPayload = prevId
        ? message
        : buildFallbackTranscriptInput(history, message);

      return ai.interactions.create(
        {
          model,
          system_instruction: systemInstruction,
          input: inputPayload,
          ...(prevId ? { previous_interaction_id: prevId } : {}),
          generation_config: {
            thinking_level: thinkingLevel,
            max_output_tokens: 1000,
          },
          store: true,
          stream: true,
        },
        {
          signal: timeoutCtrl.signal,
          // Disable internal SDK retry which triggers Node 20 Undici Request.clone() unusable errors on POST retries.
          retries: { strategy: 'none' },
        }
      );
    };

    let lastErr: unknown;
    let currentPrevId = usePrevId;

    for (let cIdx = 0; cIdx < candidates.length; cIdx++) {
      const candidate = candidates[cIdx];
      // Do not pass a previousInteractionId created on a different model if falling back cleanly.
      const prevForModel = cIdx === 0 ? currentPrevId : undefined;

      for (let attempt = 1; attempt <= candidate.retries; attempt++) {
        try {
          return await createOnce(candidate.model, candidate.thinkingLevel, prevForModel);
        } catch (err) {
          lastErr = err;
          if (timeoutCtrl.signal.aborted) throw err;

          const msg = err instanceof Error ? err.message.toLowerCase() : '';
          if (
            prevForModel &&
            (msg.includes('not found') || msg.includes('interaction') || msg.includes('400') || msg.includes('404'))
          ) {
            currentPrevId = undefined;
            continue;
          }

          // Skip remaining retries on this model when daily/minute quota is exhausted; try fallback immediately.
          if (isQuotaOrRateLimitError(err)) {
            break;
          }

          if (!isTransientUpstreamError(err) || attempt === candidate.retries) {
            break;
          }

          await new Promise((r) => setTimeout(r, 400 * attempt));
        }
      }
    }
    throw lastErr;
  };

  let interactionStream: AsyncIterable<Interactions.InteractionSSEEvent>;
  try {
    interactionStream = await openInteractionStream(previousInteractionId);
  } catch (err) {
    clearTimeout(timeoutId);
    req.signal.removeEventListener('abort', forwardAbort);
    const mapped = formatFriendlyApiError(err);
    return NextResponse.json({ error: mapped.message }, { status: mapped.status });
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let currentInteractionId = previousInteractionId ?? null;
      let accumulatedText = '';

      try {
        for await (const event of interactionStream) {
          if (event.event_type === 'interaction.created' && event.interaction?.id) {
            currentInteractionId = event.interaction.id;
            controller.enqueue(
              sseLine({ type: 'meta', interactionId: currentInteractionId })
            );
          } else if (event.event_type === 'step.delta' && event.delta?.type === 'text') {
            const chunk = event.delta.text;
            if (chunk) {
              accumulatedText += chunk;
              controller.enqueue(sseLine({ type: 'delta', text: chunk }));
            }
          } else if (event.event_type === 'interaction.completed') {
            if (event.interaction?.id) {
              currentInteractionId = event.interaction.id;
            }
          } else if (event.event_type === 'error') {
            throw new Error(event.error?.message || 'Gemini interaction stream failed.');
          }
        }

        const trimmedReply = accumulatedText.trim();
        if (!trimmedReply) {
          throw new Error('Model returned an empty response.');
        }

        const featuredProjectIds = extractFeaturedProjectIds(message, trimmedReply);
        const mood = inferReplyMood(trimmedReply, featuredProjectIds);

        controller.enqueue(
          sseLine({
            type: 'done',
            interactionId: currentInteractionId,
            featuredProjectIds,
            mood,
          })
        );
      } catch (err) {
        const mapped = formatFriendlyApiError(err);
        controller.enqueue(
          sseLine({
            type: 'error',
            message: mapped.message,
            retryable: mapped.retryable,
          })
        );
      } finally {
        clearTimeout(timeoutId);
        req.signal.removeEventListener('abort', forwardAbort);
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
