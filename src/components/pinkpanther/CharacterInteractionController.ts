'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type CharacterInteractionState =
  | 'idle'
  | 'greeting'
  | 'cursorTracking'
  | 'curious'
  | 'typing'
  | 'thinking'
  | 'surprised'
  | 'proud'
  | 'confused'
  | 'responding'
  | 'approving'
  | 'introducing'
  | 'footballCelebration';

export type NamedLookTarget =
  | 'chatInput'
  | 'suggestedQuestions'
  | 'conversationMessages'
  | 'introductionButton'
  | 'projectPanel'
  | 'projectLinks';

export interface ScreenLookCoordinate {
  /** Normalized screen coordinate [-1..1] (-1 = far left, +1 = far right) */
  x: number;
  /** Normalized screen coordinate [-1..1] (-1 = bottom, +1 = top) */
  y: number;
}

export type LookTargetInput = NamedLookTarget | ScreenLookCoordinate | HTMLElement | null;

export type GreetingVariant = 'first-visit' | 'revisit';

export interface CharacterControllerSnapshot {
  state: CharacterInteractionState;
  stateEnteredAt: number;
  greetingVariant: GreetingVariant;
  directVisitorEyeContact: boolean;
  /** Resolved normalized [-1..1] target when contextual gaze is active */
  contextualTarget: ScreenLookCoordinate | null;
  activeNamedTarget: NamedLookTarget | null;
  /** Pulsed on each keystroke during typing for subtle micro-reactions */
  typingPulseAt: number;
  /** Voice cadence envelope [0..1] when speaking/responding */
  speechEnergy: number;
  /** Incremented on each easter-egg/special reaction trigger */
  reactionSeq: number;
}

/**
 * Strict animation priority hierarchy (higher number wins):
 * 1. Greeting (60)
 * 2. Surprised / special interaction (50)
 * 3. Thinking / responding / approving (40)
 * 4. Curious / confused / proud / typing (30)
 * 5. Contextual eye tracking (20)
 * 6. Normal idle / cursorTracking (10)
 */
const STATE_PRIORITY: Record<CharacterInteractionState, number> = {
  footballCelebration: 70,
  greeting: 60,
  surprised: 50,
  thinking: 40,
  responding: 40,
  approving: 40,
  introducing: 35,
  curious: 30,
  confused: 30,
  proud: 30,
  typing: 25,
  cursorTracking: 10,
  idle: 10,
};

const REVISIT_STORAGE_KEY = 'pinky-section-visited-v1';

export function measureElementScreenCoord(el: HTMLElement): ScreenLookCoordinate {
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  const w = Math.max(window.innerWidth, 1);
  const h = Math.max(window.innerHeight, 1);
  return {
    x: Math.max(-1, Math.min(1, (cx / w) * 2 - 1)),
    y: Math.max(-1, Math.min(1, -((cy / h) * 2 - 1))),
  };
}

/**
 * Central priority-based interaction controller managing Pink Panther's 11 states,
 * registered UI targets, easter eggs, and non-conflicting state transitions without
 * driving per-frame React re-renders.
 */
export function useCharacterInteractionController() {
  const [state, setState] = useState<CharacterInteractionState>('idle');
  const [footballCount, setFootballCount] = useState<number>(0);
  const [footballHintVisible, setFootballHintVisible] = useState<boolean>(true);
  const footballResetTimerRef = useRef<number | null>(null);

  const snapshotRef = useRef<CharacterControllerSnapshot>({
    state: 'idle',
    stateEnteredAt: 0,
    greetingVariant: 'first-visit',
    directVisitorEyeContact: false,
    contextualTarget: null,
    activeNamedTarget: null,
    typingPulseAt: 0,
    speechEnergy: 0,
    reactionSeq: 0,
  });

  const registeredTargetsRef = useRef<Partial<Record<NamedLookTarget, HTMLElement | null>>>({});
  const stateTimerRef = useRef<number | null>(null);
  const introClickHookRef = useRef<(() => void) | null>(null);

  const clearStateTimer = useCallback(() => {
    if (stateTimerRef.current !== null) {
      window.clearTimeout(stateTimerRef.current);
      stateTimerRef.current = null;
    }
  }, []);

  const resolveLookTarget = useCallback((target: LookTargetInput): ScreenLookCoordinate | null => {
    if (!target) return null;
    if (typeof target === 'string') {
      const el = registeredTargetsRef.current[target];
      return el ? measureElementScreenCoord(el) : null;
    }
    if (typeof HTMLElement !== 'undefined' && target instanceof HTMLElement) {
      return measureElementScreenCoord(target);
    }
    if (typeof target === 'object' && 'x' in target && 'y' in target) {
      return {
        x: Math.max(-1, Math.min(1, target.x)),
        y: Math.max(-1, Math.min(1, target.y)),
      };
    }
    return null;
  }, []);

  const transitionTo = useCallback(
    (
      next: CharacterInteractionState,
      options?: {
        force?: boolean;
        lookTarget?: LookTargetInput;
        durationMs?: number;
        returnTo?: CharacterInteractionState;
        directVisitor?: boolean;
      }
    ): boolean => {
      const cur = snapshotRef.current.state;
      const curPri = STATE_PRIORITY[cur];
      const nextPri = STATE_PRIORITY[next];

      if (!options?.force && nextPri < curPri) {
        return false;
      }

      clearStateTimer();

      const named = typeof options?.lookTarget === 'string' ? options.lookTarget : null;
      const resolvedCoord =
        options?.lookTarget !== undefined ? resolveLookTarget(options.lookTarget) : null;

      snapshotRef.current.state = next;
      snapshotRef.current.stateEnteredAt = performance.now();
      snapshotRef.current.activeNamedTarget = named;
      snapshotRef.current.contextualTarget = resolvedCoord;
      snapshotRef.current.directVisitorEyeContact = Boolean(options?.directVisitor);
      snapshotRef.current.reactionSeq += 1;

      setState(next);

      if (options?.durationMs && options.durationMs > 0) {
        const returnState = options.returnTo ?? 'idle';
        stateTimerRef.current = window.setTimeout(() => {
          stateTimerRef.current = null;
          snapshotRef.current.state = returnState;
          snapshotRef.current.stateEnteredAt = performance.now();
          snapshotRef.current.contextualTarget = null;
          snapshotRef.current.activeNamedTarget = null;
          snapshotRef.current.directVisitorEyeContact = false;
          setState(returnState);
        }, options.durationMs);
      }

      return true;
    },
    [clearStateTimer, resolveLookTarget]
  );

  const registerLookTarget = useCallback((name: NamedLookTarget, element: HTMLElement | null) => {
    registeredTargetsRef.current[name] = element;
  }, []);

  const setCharacterLookTarget = useCallback(
    (target: LookTargetInput) => {
      const coord = resolveLookTarget(target);
      snapshotRef.current.activeNamedTarget = typeof target === 'string' ? target : null;
      snapshotRef.current.contextualTarget = coord;
    },
    [resolveLookTarget]
  );

  // Visitor enters / revisits the assistant section -> greeting nod with revisit variation
  const onSectionEnter = useCallback(() => {
    let variant: GreetingVariant = 'first-visit';
    if (typeof window !== 'undefined') {
      try {
        if (window.sessionStorage.getItem(REVISIT_STORAGE_KEY) === '1') {
          variant = 'revisit';
        } else {
          window.sessionStorage.setItem(REVISIT_STORAGE_KEY, '1');
        }
      } catch {
        // Ignore restricted sessionStorage
      }
    }
    snapshotRef.current.greetingVariant = variant;
    transitionTo('greeting', {
      force: true,
      directVisitor: true,
      durationMs: variant === 'revisit' ? 1650 : 1950,
      returnTo: 'idle',
    });
  }, [transitionTo]);

  useEffect(() => {
    const t = window.setTimeout(() => onSectionEnter(), 140);
    return () => {
      window.clearTimeout(t);
      if (footballResetTimerRef.current !== null) {
        window.clearTimeout(footballResetTimerRef.current);
      }
      clearStateTimer();
    };
  }, [clearStateTimer, onSectionEnter]);

  // Event handlers mapped cleanly to visitor actions
  const onHoverSuggestedQuestion = useCallback(
    (target?: LookTargetInput) => {
      transitionTo('curious', {
        lookTarget: target ?? 'suggestedQuestions',
      });
    },
    [transitionTo]
  );

  const onHoverLeave = useCallback(() => {
    const cur = snapshotRef.current.state;
    if (cur === 'curious' || cur === 'proud' || cur === 'confused') {
      transitionTo('idle', { force: true, lookTarget: null });
    } else if (cur === 'cursorTracking') {
      transitionTo('idle', { force: true, lookTarget: null });
    }
  }, [transitionTo]);

  const onChatInputFocus = useCallback(() => {
    transitionTo('typing', { lookTarget: 'chatInput' });
  }, [transitionTo]);

  const onChatInputBlur = useCallback(() => {
    if (snapshotRef.current.state === 'typing') {
      transitionTo('idle', { force: true, lookTarget: null });
    }
  }, [transitionTo]);

  const onChatTyping = useCallback(() => {
    snapshotRef.current.typingPulseAt = performance.now();
    if (snapshotRef.current.state !== 'thinking' && snapshotRef.current.state !== 'greeting') {
      transitionTo('typing', { lookTarget: 'chatInput' });
    }
  }, [transitionTo]);

  const onChatSubmit = useCallback(() => {
    transitionTo('thinking', { force: true, lookTarget: null });
  }, [transitionTo]);

  const onAIResponseArrived = useCallback(
    (kind: 'approving' | 'confused' | 'proud' | 'responding' = 'approving') => {
      if (kind === 'responding') {
        transitionTo('responding', { force: true, directVisitor: true });
      } else if (kind === 'confused') {
        transitionTo('confused', {
          force: true,
          lookTarget: 'conversationMessages',
          durationMs: 1800,
          returnTo: 'idle',
        });
      } else if (kind === 'proud') {
        transitionTo('proud', {
          force: true,
          directVisitor: true,
          durationMs: 1850,
          returnTo: 'idle',
        });
      } else {
        transitionTo('approving', {
          force: true,
          directVisitor: true,
          durationMs: 1350,
          returnTo: 'idle',
        });
      }
    },
    [transitionTo]
  );

  const onStartSpeaking = useCallback(() => {
    transitionTo('responding', { force: true, directVisitor: true });
  }, [transitionTo]);

  const onStopSpeaking = useCallback(() => {
    snapshotRef.current.speechEnergy = 0;
    if (snapshotRef.current.state === 'responding') {
      transitionTo('idle', { force: true, lookTarget: null });
    }
  }, [transitionTo]);

  const setSpeechEnergy = useCallback((energy: number) => {
    snapshotRef.current.speechEnergy = Math.max(0, Math.min(1, energy));
  }, []);

  const onProjectHover = useCallback(
    (target?: LookTargetInput) => {
      transitionTo('curious', { lookTarget: target ?? 'projectPanel' });
    },
    [transitionTo]
  );

  const onProjectClick = useCallback(
    (target?: LookTargetInput) => {
      transitionTo('proud', {
        force: true,
        lookTarget: target ?? 'projectPanel',
        durationMs: 1700,
        returnTo: 'idle',
      });
    },
    [transitionTo]
  );

  const onLinkClick = useCallback(
    (target?: LookTargetInput) => {
      transitionTo('approving', {
        force: true,
        lookTarget: target ?? 'projectLinks',
        durationMs: 1100,
        returnTo: 'idle',
      });
    },
    [transitionTo]
  );

  // Easter egg triggers & future narration hook
  const onPinkPantherSingleClick = useCallback(() => {
    introClickHookRef.current?.();
    if (snapshotRef.current.state === 'surprised' || snapshotRef.current.state === 'greeting') {
      return;
    }
    transitionTo('approving', {
      force: true,
      directVisitor: true,
      durationMs: 1800,
      returnTo: 'idle',
    });
  }, [transitionTo]);

  const onPinkPantherTripleClick = useCallback(() => {
    introClickHookRef.current?.();
    transitionTo('surprised', {
      force: true,
      directVisitor: true,
      durationMs: 1650,
      returnTo: 'idle',
    });
  }, [transitionTo]);

  const setIntroClickHook = useCallback((handler: (() => void) | null) => {
    introClickHookRef.current = handler;
  }, []);

  const onCursorActivity = useCallback(() => {
    if (snapshotRef.current.state === 'idle') {
      snapshotRef.current.state = 'cursorTracking';
    }
  }, []);

  const onFootballClick = useCallback(() => {
    setFootballHintVisible(false);
    if (footballResetTimerRef.current !== null) {
      window.clearTimeout(footballResetTimerRef.current);
      footballResetTimerRef.current = null;
    }

    if (snapshotRef.current.state === 'footballCelebration') {
      return;
    }

    setFootballCount((prev) => {
      const next = prev + 1;
      if (next >= 5) {
        transitionTo('footballCelebration', {
          force: true,
          directVisitor: true,
          durationMs: 2650,
          returnTo: 'idle',
        });
        footballResetTimerRef.current = window.setTimeout(() => {
          setFootballCount(0);
        }, 2700);
        return 5;
      }

      // Brief playful upward peek on each tap without overriding higher-priority conversation
      if (STATE_PRIORITY[snapshotRef.current.state] <= 30) {
        transitionTo('curious', {
          lookTarget: { x: 0.42, y: 0.72 },
          durationMs: 650,
          returnTo: 'idle',
        });
      }

      footballResetTimerRef.current = window.setTimeout(() => {
        setFootballCount(0);
      }, 3200);
      return next;
    });
  }, [transitionTo]);

  const onIntroStart = useCallback(() => {
    transitionTo('greeting', {
      force: true,
      directVisitor: true,
      durationMs: 1400,
      returnTo: 'introducing',
    });
  }, [transitionTo]);

  const onIntroChapterChange = useCallback(
    (chapterId: string) => {
      if (chapterId === 'projects') {
        transitionTo('proud', {
          force: true,
          lookTarget: 'projectPanel',
        });
      } else if (chapterId === 'links') {
        transitionTo('introducing', {
          force: true,
          lookTarget: 'projectLinks',
        });
      } else {
        transitionTo('introducing', {
          force: true,
          lookTarget: 'projectPanel',
        });
      }
    },
    [transitionTo]
  );

  const onIntroEnd = useCallback(() => {
    transitionTo('approving', {
      force: true,
      directVisitor: true,
      durationMs: 1400,
      returnTo: 'idle',
    });
  }, [transitionTo]);

  return {
    state,
    footballCount,
    footballHintVisible,
    snapshotRef,
    transitionTo,
    registerLookTarget,
    setCharacterLookTarget,
    onSectionEnter,
    onCursorActivity,
    onHoverSuggestedQuestion,
    onHoverLeave,
    onChatInputFocus,
    onChatInputBlur,
    onChatTyping,
    onChatSubmit,
    onAIResponseArrived,
    onStartSpeaking,
    onStopSpeaking,
    setSpeechEnergy,
    onProjectHover,
    onProjectClick,
    onLinkClick,
    onPinkPantherSingleClick,
    onPinkPantherTripleClick,
    onFootballClick,
    onIntroStart,
    onIntroChapterChange,
    onIntroEnd,
    setIntroClickHook,
  };
}
