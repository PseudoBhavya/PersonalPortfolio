import { PROJECTS_DATA, type ProjectData } from '@/data/channels';

export const SUGGESTED_QUESTIONS: string[] = [
  'What has Bhavya built?',
  'Tell me about DevDebug AI.',
  'What technologies does he use?',
  'Tell me about his hackathons.',
  'What is he currently learning?',
  'How can I contact him?',
];

export interface IntroChapter {
  id: string;
  index: number;
  label: string;
  title: string;
  narration: string;
  durationMs: number;
  featuredProjects?: ProjectData[];
  showLinks?: boolean;
}

const INTRO_FEATURED_IDS = ['devdebug-ai', 'gravitas-ai', 'dilse-tadka', 'cubesnap', 'sorted'];
export const INTRO_FEATURED_PROJECTS: ProjectData[] = PROJECTS_DATA.filter((p) =>
  INTRO_FEATURED_IDS.includes(p.id)
);

/**
 * 8-part guided Introduction aligned cleanly with Bhavya Pandey's verified portfolio records.
 */
export const INTRODUCTION_CHAPTERS: IntroChapter[] = [
  {
    id: 'about',
    index: 0,
    label: '01 / About Bhavya',
    title: 'Full Stack & AI Builder',
    narration:
      "Hey there! I'm Pinky, your guide to Bhavya Pandey's portfolio. Bhavya is a final-year BCA developer in Pune building full-stack React and Next.js platforms, mobile tools, and Gemini-integrated workflows — owning features cleanly from UI to API and database.",
    durationMs: 9200,
  },
  {
    id: 'education',
    index: 1,
    label: '02 / Education',
    title: 'Christ University & Coursework',
    narration:
      'He studies Bachelor of Computer Applications at CHRIST University, Pune Lavasa Campus (2023 to 2026), focusing on Data Structures, RDBMS, Operating Systems, AWS Cloud Foundations, Advanced Python, and Computer Vision & Image Analytics.',
    durationMs: 9400,
  },
  {
    id: 'projects',
    index: 2,
    label: '03 / Projects',
    title: 'Verified Engineering Builds',
    narration:
      "Check out his core projects: DevDebug AI for ATS and Gemini resume diagnostics, GravitasAI built at a 24-hour hackathon, DilSeTadka for restaurant and lodging reservations, CubeSnap — a Flutter Kociemba cube solver — and Sorted, his three-platform Python algorithm visualizer.",
    durationMs: 11200,
    featuredProjects: INTRO_FEATURED_PROJECTS,
  },
  {
    id: 'skills',
    index: 3,
    label: '04 / Skills',
    title: 'Technical Stack',
    narration:
      'His primary stack spans React.js 19, Next.js, TypeScript, Tailwind CSS, and Three.js on the frontend; Node.js, Express, Spring Boot, Flask, PostgreSQL, and MySQL on the backend; plus Java, Python, C++, Kotlin, Dart, Flutter, and the Gemini API.',
    durationMs: 9500,
  },
  {
    id: 'experience',
    index: 4,
    label: '05 / Experience',
    title: 'Internships',
    narration:
      'Across industry internships, Bhavya contributed as a Full Stack & ML Intern at the Indian Institute of Robotics, an ML & Engineering Intern at Suvidha Foundation, and a Full Stack Intern at Labmentix.',
    durationMs: 8800,
  },
  {
    id: 'achievements',
    index: 5,
    label: '06 / Achievements',
    title: 'Hackathons, Certs & Roles',
    narration:
      'He placed in the top 5 nationally at the CIT Coimbatore 24-hour hackathon with GravitasAI, holds AWS Academy Cloud Foundations and two UiPath Studio diplomas, and serves as Class Representative for over 60 computer science classmates.',
    durationMs: 9800,
  },
  {
    id: 'interests',
    index: 6,
    label: '07 / Personal Interests',
    title: 'Outside the Editor',
    narration:
      "Away from code, Bhavya runs the 100-meter sprint, represents his department in college football and volleyball, organizes campus tournaments as Esports Lead & Event Director, and enjoys solving Rubik's cubes.",
    durationMs: 9000,
  },
  {
    id: 'connect',
    index: 7,
    label: '08 / Contact',
    title: 'Get in Touch',
    narration:
      "Thanks for touring Bhavya's desk! Reach him anytime via email, GitHub, or LinkedIn right here if you'd like to collaborate, discuss internships, or talk engineering.",
    durationMs: 8200,
    showLinks: true,
  },
];

export interface AssistantTurnInput {
  message: string;
  previousInteractionId?: string | null;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface StreamDoneMetadata {
  interactionId: string | null;
  featuredProjectIds: string[];
  mood: 'approving' | 'proud' | 'confused';
}

export interface StreamCallbacks {
  onMeta?: (interactionId: string) => void;
  onDelta: (chunk: string) => void;
  onDone: (meta: StreamDoneMetadata) => void;
}

/**
 * Streams a multi-turn response from Pinky's Next.js API endpoint (/api/pinky/chat),
 * keeping Gemini credentials and portfolio grounding strictly on the server.
 */
export async function streamPinkyChat(
  payload: AssistantTurnInput,
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  const res = await fetch('/api/pinky/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    let errMessage = `Pinky returned an error (status ${res.status}).`;
    try {
      const json = (await res.json()) as { error?: unknown };
      if (typeof json?.error === 'string' && json.error.trim()) {
        errMessage = json.error;
      }
    } catch {
      // Fall back to default message
    }
    throw new Error(errMessage);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    throw new Error('Unable to read streaming response from Pinky.');
  }

  const decoder = new TextDecoder();
  let buffer = '';
  let receivedDone = false;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? '';

    for (const frame of frames) {
      const line = frame
        .split('\n')
        .find((l) => l.startsWith('data: '));
      if (!line) continue;

      const rawJson = line.slice(6).trim();
      if (!rawJson) continue;

      let parsed: {
        type?: string;
        interactionId?: string | null;
        text?: string;
        featuredProjectIds?: string[];
        mood?: 'approving' | 'proud' | 'confused';
        message?: string;
      };
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        continue;
      }

      if (parsed.type === 'meta' && parsed.interactionId) {
        callbacks.onMeta?.(parsed.interactionId);
      } else if (parsed.type === 'delta' && typeof parsed.text === 'string') {
        callbacks.onDelta(parsed.text);
      } else if (parsed.type === 'done') {
        receivedDone = true;
        callbacks.onDone({
          interactionId: parsed.interactionId ?? null,
          featuredProjectIds: Array.isArray(parsed.featuredProjectIds)
            ? parsed.featuredProjectIds
            : [],
          mood: parsed.mood ?? 'approving',
        });
      } else if (parsed.type === 'error') {
        throw new Error(parsed.message || 'Streaming interrupted.');
      }
    }
  }

  if (!receivedDone) {
    callbacks.onDone({
      interactionId: null,
      featuredProjectIds: [],
      mood: 'approving',
    });
  }
}
