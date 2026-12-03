'use client';

import React, { useEffect, useRef } from 'react';
import { SUGGESTED_QUESTIONS } from './bhavyaKnowledge';
import type { LookTargetInput, NamedLookTarget } from './CharacterInteractionController';

interface SuggestedQuestionsProps {
  disabled?: boolean;
  registerLookTarget: (name: NamedLookTarget, el: HTMLElement | null) => void;
  onHoverQuestion: (target: LookTargetInput) => void;
  onLeaveQuestion: () => void;
  onSelectQuestion: (question: string) => void;
}

export const SuggestedQuestions: React.FC<SuggestedQuestionsProps> = ({
  disabled = false,
  registerLookTarget,
  onHoverQuestion,
  onLeaveQuestion,
  onSelectQuestion,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    registerLookTarget('suggestedQuestions', containerRef.current);
    return () => registerLookTarget('suggestedQuestions', null);
  }, [registerLookTarget]);

  return (
    <div ref={containerRef} className="pt-2 pb-2">
      <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-500 mb-2">
        Suggested Questions
      </div>
      <div className="flex flex-wrap gap-1.5">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={disabled}
            onMouseEnter={(e) => onHoverQuestion(e.currentTarget)}
            onFocus={(e) => onHoverQuestion(e.currentTarget)}
            onMouseLeave={onLeaveQuestion}
            onBlur={onLeaveQuestion}
            onClick={() => onSelectQuestion(q)}
            className="text-left text-[11px] leading-snug px-2.5 py-1.5 rounded-md border border-zinc-800/90 bg-zinc-950/75 text-zinc-300 hover:text-white hover:border-pink-400/50 transition-colors duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
};
