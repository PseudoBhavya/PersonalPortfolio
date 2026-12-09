'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { PinkyAnimationKey } from './PinkPantherAnimator';

export type CharacterInteractionState =
  | 'idle'
  | 'greeting'
  | 'thinking'
  | 'responding'
  | 'approving'
  | 'confused'
  | 'proud'
  | 'surprised'
  | 'introducing'
  | 'manualAction'
  | 'ambient';

export type PinkyActionButtonId =
  | 'idle'
  | 'dance'
  | 'folded'
  | 'talk'
  | 'nod'
  | 'shake'
  | 'hit'
  | 'look'
  | 'stand'
  | 'laugh'
  | 'peek';

export type NamedLookTarget =
  | 'chatInput'
  | 'suggestedQuestions'
  | 'conversationMessages'
  | 'introductionButton'
  | 'projectPanel'
  | 'projectLinks';

export interface ScreenLookCoordinate {
  x: number;
  y: number;
}

export type LookTargetInput = NamedLookTarget | ScreenLookCoordinate | HTMLElement | null;

export interface CharacterControllerSnapshot {
  state: CharacterInteractionState;
  clip: PinkyAnimationKey;
  /** Monotonic command counter so PinkPantherScene detects exact transition & replay requests */
  clipCommandSeq: number;
  /** Optional fade override in seconds (clamped [0.25, 0.45] inside animator) */
  fadeDurationSec: number;
  /** Active manual right-side button when triggered */
  activeButtonAction: PinkyActionButtonId | null;
}

export const BUTTON_CLIP_CONFIG: Record<
  PinkyActionButtonId,
  { clip: PinkyAnimationKey; holdMs: number | null; oneShot: boolean }
> = {
  idle: { clip: 'Idle', holdMs: null, oneShot: false },
  dance: { clip: 'Dance', holdMs: 4650, oneShot: false },
  folded: { clip: 'Arms folded', holdMs: 4600, oneShot: false },
  talk: { clip: 'Talking', holdMs: 4600, oneShot: false },
  nod: { clip: 'Nodding yes', holdMs: 3900, oneShot: true },
  shake: { clip: 'Shaking head no', holdMs: 3900, oneShot: true },
  hit: { clip: 'Hit 2', holdMs: 1450, oneShot: true },
  look: { clip: 'Look around', holdMs: 5400, oneShot: true },
  stand: { clip: 'Standing', holdMs: 5200, oneShot: false },
  laugh: { clip: 'Laugh 2', holdMs: 4500, oneShot: true },
  peek: { clip: 'Peek', holdMs: 4000, oneShot: true },
};

/** Ambient autonomous cycle during 9s+ chatbot/user inactivity (strictly chest-up clips) */
const AMBIENT_BEHAVIOR_SEQUENCE: Array<{
  clip: PinkyAnimationKey;
  holdMs: number;
  idleGapMs: number;
}> = [
  { clip: 'Look around', holdMs: 5200, idleGapMs: 4200 },
  { clip: 'Arms folded', holdMs: 4200, idleGapMs: 4200 },
  { clip: 'Standing', holdMs: 4800, idleGapMs: 4200 },
  { clip: 'Peek', holdMs: 3900, idleGapMs: 4200 },
  { clip: 'Laugh 2', holdMs: 3600, idleGapMs: 4800 },
];

const INACTIVITY_START_MS = 9000;

/**
 * Coordinates Pink Panther's chest-up skeletal clips across chatbot states (Idle, Arms folded,
 * Talking, contextual Nodding/Shaking/Laugh), the right-side chest-up animation controls,
 * and autonomous inactivity ambient behaviors.
 */
export function useCharacterInteractionController() {
  const [state, setState] = useState<CharacterInteractionState>('idle');
  const [activeAction, setActiveAction] = useState<PinkyActionButtonId | null>(null);

  const snapshotRef = useRef<CharacterControllerSnapshot>({
    state: 'idle',
    clip: 'Idle',
    clipCommandSeq: 1,
    fadeDurationSec: 0.32,
    activeButtonAction: null,
  });

  const actionTimerRef = useRef<number | null>(null);
  const reactionTimerRef = useRef<number | null>(null);
  const inactivityStartTimerRef = useRef<number | null>(null);
  const ambientStepTimerRef = useRef<number | null>(null);
  const ambientIndexRef = useRef<number>(0);
  const isBusyRef = useRef<boolean>(false);
  const introClickHookRef = useRef<(() => void) | null>(null);

  const clearActionTimers = useCallback(() => {
    if (actionTimerRef.current !== null) {
      window.clearTimeout(actionTimerRef.current);
      actionTimerRef.current = null;
    }
    if (reactionTimerRef.current !== null) {
      window.clearTimeout(reactionTimerRef.current);
      reactionTimerRef.current = null;
    }
  }, []);

  const clearAmbientTimers = useCallback(() => {
    if (inactivityStartTimerRef.current !== null) {
      window.clearTimeout(inactivityStartTimerRef.current);
      inactivityStartTimerRef.current = null;
    }
    if (ambientStepTimerRef.current !== null) {
      window.clearTimeout(ambientStepTimerRef.current);
      ambientStepTimerRef.current = null;
    }
  }, []);

  const commitClipState = useCallback(
    (
      nextState: CharacterInteractionState,
      clip: PinkyAnimationKey,
      options?: {
        buttonAction?: PinkyActionButtonId | null;
        fadeDurationSec?: number;
        forceReissue?: boolean;
      }
    ) => {
      const prev = snapshotRef.current;
      const nextButton = options?.buttonAction ?? null;
      const shouldIncrementSeq =
        Boolean(options?.forceReissue) ||
        prev.clip !== clip ||
        prev.state !== nextState ||
        prev.activeButtonAction !== nextButton;

      snapshotRef.current = {
        state: nextState,
        clip,
        clipCommandSeq: shouldIncrementSeq ? prev.clipCommandSeq + 1 : prev.clipCommandSeq,
        fadeDurationSec: options?.fadeDurationSec ?? 0.32,
        activeButtonAction: nextButton,
      };
      setState(nextState);
      setActiveAction(nextButton);
    },
    []
  );

  const scheduleAmbientStepRef = useRef<() => void>(() => {});
  const armInactivityTimerRef = useRef<() => void>(() => {});

  const enterIdleAndArmInactivity = useCallback(() => {
    isBusyRef.current = false;
    clearActionTimers();
    commitClipState('idle', 'Idle', { buttonAction: null, fadeDurationSec: 0.34 });
    armInactivityTimerRef.current();
  }, [clearActionTimers, commitClipState]);

  useEffect(() => {
    scheduleAmbientStepRef.current = () => {
      if (isBusyRef.current || snapshotRef.current.state !== 'idle') return;

      const idx = ambientIndexRef.current % AMBIENT_BEHAVIOR_SEQUENCE.length;
      ambientIndexRef.current = (idx + 1) % AMBIENT_BEHAVIOR_SEQUENCE.length;
      const step = AMBIENT_BEHAVIOR_SEQUENCE[idx];

      commitClipState('ambient', step.clip, {
        buttonAction: null,
        fadeDurationSec: 0.35,
        forceReissue: true,
      });

      ambientStepTimerRef.current = window.setTimeout(() => {
        ambientStepTimerRef.current = null;
        if (isBusyRef.current) return;

        commitClipState('idle', 'Idle', {
          buttonAction: null,
          fadeDurationSec: 0.35,
        });

        ambientStepTimerRef.current = window.setTimeout(() => {
          ambientStepTimerRef.current = null;
          scheduleAmbientStepRef.current();
        }, step.idleGapMs);
      }, step.holdMs);
    };

    armInactivityTimerRef.current = () => {
      clearAmbientTimers();
      if (isBusyRef.current) return;
      inactivityStartTimerRef.current = window.setTimeout(() => {
        inactivityStartTimerRef.current = null;
        scheduleAmbientStepRef.current();
      }, INACTIVITY_START_MS);
    };
  }, [clearAmbientTimers, commitClipState]);

  /** Cancels any pending/running ambient sequence immediately on user activity */
  const cancelAmbientAndResetTimer = useCallback(
    (rearmIfIdle: boolean) => {
      clearAmbientTimers();
      if (snapshotRef.current.state === 'ambient') {
        commitClipState('idle', 'Idle', { buttonAction: null, fadeDurationSec: 0.3 });
      }
      if (rearmIfIdle && !isBusyRef.current) {
        armInactivityTimerRef.current();
      }
    },
    [clearAmbientTimers, commitClipState]
  );

  // Subtle greeting on section enter, then resting Idle + inactivity timer
  useEffect(() => {
    const enterTimer = window.setTimeout(() => {
      isBusyRef.current = true;
      commitClipState('greeting', 'Nodding yes', {
        buttonAction: null,
        fadeDurationSec: 0.3,
        forceReissue: true,
      });
      actionTimerRef.current = window.setTimeout(() => {
        enterIdleAndArmInactivity();
      }, 2100);
    }, 150);

    return () => {
      window.clearTimeout(enterTimer);
      clearActionTimers();
      clearAmbientTimers();
    };
  }, [clearActionTimers, clearAmbientTimers, commitClipState, enterIdleAndArmInactivity]);

  /**
   * Called by PinkPantherScene when a LoopOnce clip hits its natural end frame.
   */
  const onClipFinished = useCallback(
    (finishedClip: PinkyAnimationKey) => {
      const snap = snapshotRef.current;
      if (snap.clip !== finishedClip) return;

      if (
        snap.state === 'manualAction' ||
        snap.state === 'approving' ||
        snap.state === 'confused' ||
        snap.state === 'proud' ||
        snap.state === 'surprised' ||
        snap.state === 'greeting'
      ) {
        enterIdleAndArmInactivity();
      }
    },
    [enterIdleAndArmInactivity]
  );

  /** Triggers any chest-up animation button from the right-side control dock */
  const triggerActionButton = useCallback(
    (action: PinkyActionButtonId) => {
      clearActionTimers();
      clearAmbientTimers();

      if (action === 'idle') {
        enterIdleAndArmInactivity();
        return;
      }

      const spec = BUTTON_CLIP_CONFIG[action];
      isBusyRef.current = true;
      commitClipState('manualAction', spec.clip, {
        buttonAction: action,
        fadeDurationSec: 0.32,
        forceReissue: true,
      });

      if (spec.holdMs !== null) {
        actionTimerRef.current = window.setTimeout(() => {
          enterIdleAndArmInactivity();
        }, spec.holdMs);
      }
    },
    [clearActionTimers, clearAmbientTimers, commitClipState, enterIdleAndArmInactivity]
  );

  // Chatbot & User Input Hooks
  const onChatInputFocus = useCallback(() => {
    if (!isBusyRef.current) {
      cancelAmbientAndResetTimer(true);
    }
  }, [cancelAmbientAndResetTimer]);

  const onChatInputBlur = useCallback(() => {
    if (!isBusyRef.current) {
      armInactivityTimerRef.current();
    }
  }, []);

  const onChatTyping = useCallback(() => {
    if (!isBusyRef.current) {
      cancelAmbientAndResetTimer(true);
    }
  }, [cancelAmbientAndResetTimer]);

  /** Chatbot submitted -> Pinky folds arms into thoughtful waiting pose until stream/answer starts */
  const onChatSubmit = useCallback(() => {
    clearActionTimers();
    clearAmbientTimers();
    isBusyRef.current = true;
    commitClipState('thinking', 'Arms folded', {
      buttonAction: null,
      fadeDurationSec: 0.3,
      forceReissue: true,
    });
  }, [clearActionTimers, clearAmbientTimers, commitClipState]);

  /** First token streamed from Gemini -> Pinky transitions smoothly into Talking */
  const onChatStreamingStart = useCallback(() => {
    clearActionTimers();
    clearAmbientTimers();
    isBusyRef.current = true;
    if (snapshotRef.current.state !== 'responding' || snapshotRef.current.clip !== 'Talking') {
      commitClipState('responding', 'Talking', {
        buttonAction: null,
        fadeDurationSec: 0.3,
        forceReissue: true,
      });
    }
  }, [clearActionTimers, clearAmbientTimers, commitClipState]);

  /** Stream finished -> keep Talking briefly, then blend subtle sentiment gesture back to Idle */
  const onAIResponseArrived = useCallback(
    (kind: 'approving' | 'confused' | 'proud' | 'responding' = 'approving') => {
      clearActionTimers();
      clearAmbientTimers();
      isBusyRef.current = true;

      if (snapshotRef.current.clip !== 'Talking') {
        commitClipState('responding', 'Talking', {
          buttonAction: null,
          fadeDurationSec: 0.28,
          forceReissue: true,
        });
      }

      const finishTalkingDelayMs = kind === 'responding' ? 1400 : 1150;
      reactionTimerRef.current = window.setTimeout(() => {
        reactionTimerRef.current = null;
        if (kind === 'confused') {
          commitClipState('confused', 'Shaking head no', {
            buttonAction: null,
            fadeDurationSec: 0.3,
            forceReissue: true,
          });
          actionTimerRef.current = window.setTimeout(() => enterIdleAndArmInactivity(), 2600);
        } else if (kind === 'proud') {
          commitClipState('proud', 'Laugh 2', {
            buttonAction: null,
            fadeDurationSec: 0.3,
            forceReissue: true,
          });
          actionTimerRef.current = window.setTimeout(() => enterIdleAndArmInactivity(), 3200);
        } else if (kind === 'approving') {
          commitClipState('approving', 'Nodding yes', {
            buttonAction: null,
            fadeDurationSec: 0.3,
            forceReissue: true,
          });
          actionTimerRef.current = window.setTimeout(() => enterIdleAndArmInactivity(), 2400);
        } else {
          enterIdleAndArmInactivity();
        }
      }, finishTalkingDelayMs);
    },
    [clearActionTimers, clearAmbientTimers, commitClipState, enterIdleAndArmInactivity]
  );

  const onStartSpeaking = useCallback(() => {
    clearActionTimers();
    clearAmbientTimers();
    isBusyRef.current = true;
    commitClipState('responding', 'Talking', {
      buttonAction: null,
      fadeDurationSec: 0.28,
      forceReissue: true,
    });
  }, [clearActionTimers, clearAmbientTimers, commitClipState]);

  const onStopSpeaking = useCallback(() => {
    if (snapshotRef.current.state === 'responding' || snapshotRef.current.state === 'thinking') {
      enterIdleAndArmInactivity();
    }
  }, [enterIdleAndArmInactivity]);

  const onChatReset = useCallback(() => {
    enterIdleAndArmInactivity();
  }, [enterIdleAndArmInactivity]);

  // Direct character clicks + guided intro compatibility
  const onPinkPantherSingleClick = useCallback(() => {
    introClickHookRef.current?.();
    if (isBusyRef.current && snapshotRef.current.state !== 'idle') {
      return;
    }
    clearActionTimers();
    clearAmbientTimers();
    isBusyRef.current = true;
    commitClipState('approving', 'Nodding yes', {
      buttonAction: null,
      fadeDurationSec: 0.28,
      forceReissue: true,
    });
    actionTimerRef.current = window.setTimeout(() => enterIdleAndArmInactivity(), 2200);
  }, [clearActionTimers, clearAmbientTimers, commitClipState, enterIdleAndArmInactivity]);

  const onPinkPantherTripleClick = useCallback(() => {
    introClickHookRef.current?.();
    clearActionTimers();
    clearAmbientTimers();
    isBusyRef.current = true;
    commitClipState('surprised', 'Hit 2', {
      buttonAction: null,
      fadeDurationSec: 0.26,
      forceReissue: true,
    });
    actionTimerRef.current = window.setTimeout(() => enterIdleAndArmInactivity(), 1450);
  }, [clearActionTimers, clearAmbientTimers, commitClipState, enterIdleAndArmInactivity]);

  const onProjectClick = useCallback(() => {
    if (isBusyRef.current) return;
    clearActionTimers();
    clearAmbientTimers();
    isBusyRef.current = true;
    commitClipState('proud', 'Laugh 2', {
      buttonAction: null,
      fadeDurationSec: 0.3,
      forceReissue: true,
    });
    actionTimerRef.current = window.setTimeout(() => enterIdleAndArmInactivity(), 2400);
  }, [clearActionTimers, clearAmbientTimers, commitClipState, enterIdleAndArmInactivity]);

  const onLinkClick = useCallback(() => {
    if (isBusyRef.current) return;
    clearActionTimers();
    clearAmbientTimers();
    isBusyRef.current = true;
    commitClipState('approving', 'Nodding yes', {
      buttonAction: null,
      fadeDurationSec: 0.28,
      forceReissue: true,
    });
    actionTimerRef.current = window.setTimeout(() => enterIdleAndArmInactivity(), 1800);
  }, [clearActionTimers, clearAmbientTimers, commitClipState, enterIdleAndArmInactivity]);

  const onHoverSuggestedQuestion = useCallback(() => {
    if (!isBusyRef.current) {
      cancelAmbientAndResetTimer(true);
    }
  }, [cancelAmbientAndResetTimer]);

  const onHoverLeave = useCallback(() => {}, []);

  const onProjectHover = useCallback(() => {
    if (!isBusyRef.current) {
      cancelAmbientAndResetTimer(true);
    }
  }, [cancelAmbientAndResetTimer]);

  const onIntroStart = useCallback(() => {
    clearActionTimers();
    clearAmbientTimers();
    isBusyRef.current = true;
    commitClipState('introducing', 'Talking', {
      buttonAction: null,
      fadeDurationSec: 0.32,
      forceReissue: true,
    });
  }, [clearActionTimers, clearAmbientTimers, commitClipState]);

  const onIntroChapterChange = useCallback(
    (chapterId: string) => {
      clearActionTimers();
      clearAmbientTimers();
      isBusyRef.current = true;
      commitClipState(
        'introducing',
        chapterId === 'projects' ? 'Standing' : 'Talking',
        { buttonAction: null, fadeDurationSec: 0.32 }
      );
    },
    [clearActionTimers, clearAmbientTimers, commitClipState]
  );

  const onIntroEnd = useCallback(() => {
    clearActionTimers();
    clearAmbientTimers();
    isBusyRef.current = true;
    commitClipState('approving', 'Nodding yes', {
      buttonAction: null,
      fadeDurationSec: 0.32,
      forceReissue: true,
    });
    actionTimerRef.current = window.setTimeout(() => enterIdleAndArmInactivity(), 2200);
  }, [clearActionTimers, clearAmbientTimers, commitClipState, enterIdleAndArmInactivity]);

  const registerLookTarget = useCallback(() => {}, []);
  const setSpeechEnergy = useCallback(() => {}, []);
  const setIntroClickHook = useCallback((handler: (() => void) | null) => {
    introClickHookRef.current = handler;
  }, []);

  return {
    state,
    activeAction,
    snapshotRef,
    onClipFinished,
    triggerActionButton,
    registerLookTarget,
    onHoverSuggestedQuestion,
    onHoverLeave,
    onChatInputFocus,
    onChatInputBlur,
    onChatTyping,
    onChatSubmit,
    onChatStreamingStart,
    onAIResponseArrived,
    onChatReset,
    onStartSpeaking,
    onStopSpeaking,
    setSpeechEnergy,
    onProjectHover,
    onProjectClick,
    onLinkClick,
    onPinkPantherSingleClick,
    onPinkPantherTripleClick,
    onIntroStart,
    onIntroChapterChange,
    onIntroEnd,
    setIntroClickHook,
  };
}
