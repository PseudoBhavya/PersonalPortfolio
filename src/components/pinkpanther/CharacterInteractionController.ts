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
  | 'dance'
  | 'death'
  | 'bow'
  | 'ambient';

export type PinkyActionButtonId = 'dance' | 'death' | 'bow';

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
  /** Optional fade override in seconds (clamped [0.25, 0.4] inside animator) */
  fadeDurationSec: number;
  /** Active manual right-side button when triggered */
  activeButtonAction: PinkyActionButtonId | null;
}

/** Ambient autonomous cycle during 9s+ chatbot/user inactivity */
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
 * Coordinates Pink Panther's 13 skeletal clips across chatbot states (Idle, Arms folded,
 * Talking, contextual Nodding/Shaking/Laugh), the 3 right-side action buttons
 * (Dance, Death 3, Bow), and autonomous inactivity ambient behaviors.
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
   * For Death 3 we preserve a brief comedic hold before recovering smoothly to Idle.
   */
  const onClipFinished = useCallback(
    (finishedClip: PinkyAnimationKey) => {
      const snap = snapshotRef.current;
      if (snap.clip !== finishedClip) return;

      if (finishedClip === 'Death 3' && snap.state === 'death') {
        clearActionTimers();
        actionTimerRef.current = window.setTimeout(() => {
          enterIdleAndArmInactivity();
        }, 1250);
        return;
      }

      if (finishedClip === 'Bow' && snap.state === 'bow') {
        enterIdleAndArmInactivity();
        return;
      }

      if (
        (finishedClip === 'Nodding yes' ||
          finishedClip === 'Shaking head no' ||
          finishedClip === 'Hit 2' ||
          finishedClip === 'Laugh 2') &&
        (snap.state === 'approving' ||
          snap.state === 'confused' ||
          snap.state === 'proud' ||
          snap.state === 'surprised' ||
          snap.state === 'greeting')
      ) {
        enterIdleAndArmInactivity();
      }
    },
    [clearActionTimers, enterIdleAndArmInactivity]
  );

  /** Triggers one of the 3 right-side circular buttons (Dance, Death 3, Bow) */
  const triggerActionButton = useCallback(
    (action: PinkyActionButtonId) => {
      clearActionTimers();
      clearAmbientTimers();
      isBusyRef.current = true;

      if (action === 'dance') {
        commitClipState('dance', 'Dance', {
          buttonAction: 'dance',
          fadeDurationSec: 0.3,
          forceReissue: true,
        });
        // Dance is LoopRepeat (1.54s/loop): groove for ~4.6s (3 loops), then fade cleanly to Idle
        actionTimerRef.current = window.setTimeout(() => {
          enterIdleAndArmInactivity();
        }, 4650);
        return;
      }

      if (action === 'death') {
        commitClipState('death', 'Death 3', {
          buttonAction: 'death',
          fadeDurationSec: 0.28,
          forceReissue: true,
        });
        // Safety fallback if RAF was paused; primary recovery fires via onClipFinished + 1.25s hold
        actionTimerRef.current = window.setTimeout(() => {
          enterIdleAndArmInactivity();
        }, 3200);
        return;
      }

      // action === 'bow'
      commitClipState('bow', 'Bow', {
        buttonAction: 'bow',
        fadeDurationSec: 0.32,
        forceReissue: true,
      });
      // Safety fallback around 6.41s clip duration; primary return fires on clip 'finished'
      actionTimerRef.current = window.setTimeout(() => {
        enterIdleAndArmInactivity();
      }, 6750);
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

  // Direct character clicks (easter eggs) + guided intro compatibility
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

  const onHoverLeave = useCallback(() => {
    // Intentionally preserve clean idle/ambient pacing without jarring hover resets
  }, []);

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
    commitClipState('approving', 'Bow', {
      buttonAction: null,
      fadeDurationSec: 0.32,
      forceReissue: true,
    });
    actionTimerRef.current = window.setTimeout(() => enterIdleAndArmInactivity(), 3200);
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
