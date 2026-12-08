'use client';

import React, { useState } from 'react';
import { PinkPantherScene } from './PinkPantherScene';
import { AssistantChat } from './AssistantChat';
import { IntroductionExperience } from './IntroductionExperience';
import { useCharacterInteractionController } from './CharacterInteractionController';

interface AboutPanelProps {
  onClose?: () => void;
}

/**
 * Interactive Pink Panther portfolio assistant preserving the left nearly-black
 * conversation column and right ambient blue presentation area.
 */
export const AboutPanel: React.FC<AboutPanelProps> = () => {
  const [mode, setMode] = useState<'chat' | 'intro'>('chat');

  const {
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
  } = useCharacterInteractionController();

  return (
    <div
      data-pinky-state={state}
      className="relative w-full h-full min-h-screen overflow-hidden select-none bg-[#0a0a0a] font-sans"
    >
      {/* Preserved Ambient Deep-Blue Studio Gradient Behind Pink Panther on the Right */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background:
            'radial-gradient(circle at 72% 48%, #133163 0%, #0b1b38 34%, #091224 58%, #0a0a0a 80%)',
        }}
      />

      {/* Transparent Three.js WebGL Stage Rendering Pink Panther + Dance / Death / Bow Controls */}
      <PinkPantherScene
        snapshotRef={snapshotRef}
        activeAction={activeAction}
        onTriggerAction={triggerActionButton}
        onClipFinished={onClipFinished}
        onSingleClick={onPinkPantherSingleClick}
        onTripleClick={onPinkPantherTripleClick}
      />

      {/* Soft Scrim so Left Conversation Column Always Reads Cleanly Over Desktop & Mobile */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 h-[70vh] pointer-events-none z-[5] lg:hidden"
        style={{
          background:
            'linear-gradient(to top, rgba(10,10,10,0.96) 0%, rgba(10,10,10,0.88) 68%, rgba(10,10,10,0) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="hidden lg:block fixed inset-y-0 left-0 w-[52%] pointer-events-none z-[5]"
        style={{
          background:
            'linear-gradient(to right, rgba(10,10,10,0.94) 0%, rgba(10,10,10,0.8) 64%, rgba(10,10,10,0) 100%)',
        }}
      />

      {/* Outer wrapper uses pointer-events-none so right-side Pink Panther clicks pass through */}
      <div className="relative z-10 w-full h-full flex items-end lg:items-center justify-start pointer-events-none px-5 pt-5 pb-16 sm:p-10 md:p-14 lg:p-16">
        <div className="w-full max-w-[480px] sm:max-w-[520px] h-[52vh] lg:h-[640px] lg:max-h-[85vh] flex flex-col pointer-events-auto">
          {mode === 'intro' ? (
            <IntroductionExperience
              registerLookTarget={registerLookTarget}
              setIntroClickHook={setIntroClickHook}
              onExit={() => {
                onIntroEnd();
                setMode('chat');
              }}
              onStartIntroNod={onIntroStart}
              onChapterChange={onIntroChapterChange}
              onIntroEnd={onIntroEnd}
              onStartSpeaking={onStartSpeaking}
              onStopSpeaking={onStopSpeaking}
              onSpeechEnergy={setSpeechEnergy}
              onHoverItem={onHoverSuggestedQuestion}
              onLeaveItem={onHoverLeave}
              onProjectClick={onProjectClick}
              onLinkClick={onLinkClick}
            />
          ) : (
            <AssistantChat
              registerLookTarget={registerLookTarget}
              onHoverQuestion={onHoverSuggestedQuestion}
              onHoverLeave={onHoverLeave}
              onChatInputFocus={onChatInputFocus}
              onChatInputBlur={onChatInputBlur}
              onChatTyping={onChatTyping}
              onChatSubmit={onChatSubmit}
              onChatStreamingStart={onChatStreamingStart}
              onAIResponseArrived={onAIResponseArrived}
              onChatReset={onChatReset}
              onStartSpeaking={onStartSpeaking}
              onStopSpeaking={onStopSpeaking}
              onSpeechEnergy={setSpeechEnergy}
              onProjectHover={onProjectHover}
              onProjectClick={onProjectClick}
              onLinkClick={onLinkClick}
              onStartIntroduction={() => setMode('intro')}
            />
          )}
        </div>
      </div>
    </div>
  );
};
