'use client';

import React, { useState } from 'react';
import { ArrowLeft, ExternalLink, Volume2, VolumeX, X } from 'lucide-react';
import type { ConstellationPhase } from '@/components/desk3d/constellationController';
import { getConstellationCatalog, type PlacedStar, type StarType } from '@/data/constellations';

export interface ConstellationHudProps {
  phase: ConstellationPhase;
  fadeRef: React.RefObject<HTMLDivElement | null>;
  hoverLabelRef: React.RefObject<HTMLDivElement | null>;
  constellationLabelRefs: React.MutableRefObject<Partial<Record<string, HTMLButtonElement | null>>>;
  hoveredStar: PlacedStar | null;
  selectedStar: PlacedStar | null;
  listViewOpen: boolean;
  muted: boolean;
  onToggleListView: () => void;
  onToggleMute: () => void;
  onSelectStar: (starId: string | null) => void;
  onSelectConstellation: (constellationId: string) => void;
  onOpenJourney: () => void;
  onExit: () => void;
}

const STAR_TYPE_LABEL: Record<StarType, string> = {
  skill: 'Skill',
  project: 'Project',
  achievement: 'Achievement',
  certification: 'Certification',
};

export function ConstellationHud({
  phase,
  fadeRef,
  hoverLabelRef,
  constellationLabelRefs,
  hoveredStar,
  selectedStar,
  listViewOpen,
  muted,
  onToggleListView,
  onToggleMute,
  onSelectStar,
  onSelectConstellation,
  onOpenJourney,
  onExit,
}: ConstellationHudProps) {
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const active = phase !== 'closed';
  const inSky = phase === 'sky';
  const catalog = getConstellationCatalog();

  const certThumbPath =
    selectedStar?.image && !brokenImages[selectedStar.image]
      ? `/globe/${selectedStar.image.replace(/^\/+/, '')}`
      : null;

  const linkedStars = selectedStar
    ? selectedStar.linkSet
        .map((id) => catalog.starById.get(id))
        .filter((s): s is PlacedStar => Boolean(s))
    : [];

  return (
    <>
      {/* Smooth dark crossfade between Desk Globe and Night Sky */}
      <div
        ref={fadeRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[59] bg-[#04060b] opacity-0"
      />

      {active && (
        <div className="pointer-events-none fixed inset-0 z-[60] select-none font-[family-name:var(--font-plus-jakarta)]">
          {/* Plain top controls: Back, subtle look hint, Mute toggle, List view toggle */}
          <div className="flex items-center justify-between gap-4 px-6 pt-6 sm:px-8">
            <button
              type="button"
              onClick={onExit}
              className="pointer-events-auto group inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-zinc-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e8a948]"
            >
              <ArrowLeft className="h-4 w-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
              <span>Back</span>
            </button>

            {inSky && (
              <div className="pointer-events-auto flex items-center gap-5 text-xs font-medium text-zinc-300">
                <span className="hidden text-zinc-400 md:inline">
                  Drag to look · Tab to step stars · Enter to inspect · Esc to return
                </span>
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'Unmute constellation audio' : 'Mute constellation audio'}
                  className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e8a948]"
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  <span>{muted ? 'Unmute' : 'Mute'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleListView}
                  aria-expanded={listViewOpen}
                  className="cursor-pointer underline underline-offset-4 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e8a948]"
                >
                  {listViewOpen ? 'Sky view' : 'List view'}
                </button>
              </div>
            )}
          </div>

          {/* Screen-reader announcement for keyboard-stepped or hovered star */}
          <div className="sr-only" aria-live="polite">
            {hoveredStar
              ? `${hoveredStar.label}, ${STAR_TYPE_LABEL[hoveredStar.type]} in ${hoveredStar.constellationName}`
              : ''}
          </div>

          {/* Plain-text constellation titles & subtitles in the sky, fading with camera angle */}
          {inSky &&
            catalog.constellations.map((c) => (
              <button
                key={c.id}
                ref={(el) => {
                  constellationLabelRefs.current[c.id] = el;
                }}
                type="button"
                onClick={() => onSelectConstellation(c.id)}
                className="fixed left-0 top-0 cursor-pointer bg-transparent px-1 py-0.5 text-center transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a948]"
                style={{ opacity: 0, pointerEvents: 'none' }}
              >
                <span
                  className="block text-sm font-semibold tracking-wide"
                  style={{
                    color: c.color,
                    textShadow: '0 1px 10px rgba(0, 0, 0, 0.95)',
                  }}
                >
                  {c.name}
                </span>
                <span
                  className="block text-[11px] font-normal text-zinc-400"
                  style={{ textShadow: '0 1px 8px rgba(0, 0, 0, 0.95)' }}
                >
                  {c.subtitle}
                </span>
              </button>
            ))}

          {/* Floating plain label next to the hovered star (positioned in rAF via ref) */}
          {inSky && (
            <div
              ref={hoverLabelRef}
              className="pointer-events-none fixed left-0 top-0 whitespace-nowrap transition-opacity duration-100"
              style={{ opacity: hoveredStar ? 1 : 0 }}
            >
              {hoveredStar && (
                <div className="text-left">
                  <div
                    className="text-xs font-semibold tracking-wide text-[#f4f4f5] sm:text-sm"
                    style={{ textShadow: '0 1px 6px rgba(0, 0, 0, 0.95)' }}
                  >
                    {hoveredStar.label}
                  </div>
                  <div
                    className="text-[11px] text-zinc-400"
                    style={{ textShadow: '0 1px 6px rgba(0, 0, 0, 0.95)' }}
                  >
                    {STAR_TYPE_LABEL[hoveredStar.type]} · {hoveredStar.constellationName}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Solid Dark Star Detail Card (no glass, no blur, no pills/badges/chips) */}
          {inSky && selectedStar && (
            <aside
              aria-label={selectedStar.label}
              className="pointer-events-auto fixed bottom-6 left-6 right-6 border border-zinc-800 bg-[#0b0d12] p-5 text-[#f4f4f5] sm:bottom-8 sm:left-8 sm:right-auto sm:w-[370px]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-zinc-400">
                    {STAR_TYPE_LABEL[selectedStar.type]} · {selectedStar.constellationName}
                  </div>
                  <h2 className="mt-1 text-lg font-bold tracking-tight text-white">
                    {selectedStar.label}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectStar(null)}
                  aria-label="Close star details"
                  className="cursor-pointer p-1 text-zinc-400 transition-colors hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {(selectedStar.issuer || selectedStar.year || selectedStar.hours) && (
                <div className="mt-2 text-xs text-zinc-400">
                  {[
                    selectedStar.issuer,
                    selectedStar.date || selectedStar.year,
                    selectedStar.hours ? `${selectedStar.hours} hours` : undefined,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              )}

              {certThumbPath && (
                <div className="mt-3 overflow-hidden border border-zinc-800 bg-[#131720]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={certThumbPath}
                    alt={`${selectedStar.label} certificate`}
                    loading="lazy"
                    className="block max-h-44 w-full object-contain"
                    onError={() => {
                      const imgKey = selectedStar.image;
                      if (imgKey) {
                        setBrokenImages((prev) => ({ ...prev, [imgKey]: true }));
                      }
                    }}
                  />
                </div>
              )}

              <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                {selectedStar.description}
              </p>

              {selectedStar.verifyUrl && (
                <div className="mt-3">
                  <a
                    href={selectedStar.verifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#e8a948] underline underline-offset-4 transition-colors hover:text-white"
                  >
                    <span>Verify credential</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}

              {linkedStars.length > 0 && (
                <div className="mt-4 border-t border-zinc-800 pt-3">
                  <div className="text-xs font-medium text-zinc-400">Connected stars</div>
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                    {linkedStars.map((linked) => (
                      <button
                        key={linked.id}
                        type="button"
                        onClick={() => onSelectStar(linked.id)}
                        className="cursor-pointer text-zinc-200 underline underline-offset-4 transition-colors hover:text-[#e8a948]"
                      >
                        {linked.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          )}

          {/* Accessible Plain-Text List View grouped by Constellation */}
          {inSky && listViewOpen && (
            <section
              aria-label="Constellation star list view"
              className="pointer-events-auto fixed inset-x-4 bottom-4 top-16 overflow-y-auto border border-zinc-800 bg-[#0b0d12] p-5 text-[#f4f4f5] sm:inset-x-auto sm:left-1/2 sm:top-18 sm:bottom-8 sm:w-[680px] sm:-translate-x-1/2 sm:p-7"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-zinc-800 pb-4">
                <div>
                  <h2 className="text-base font-bold text-white sm:text-lg">
                    Constellation Index
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    All skills, projects, achievements, and certifications grouped by constellation.
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <button
                    type="button"
                    onClick={onOpenJourney}
                    className="cursor-pointer font-medium text-[#e8a948] underline underline-offset-4 transition-colors hover:text-white"
                  >
                    Open Journey timeline
                  </button>
                  <button
                    type="button"
                    onClick={onToggleListView}
                    aria-label="Close list view"
                    className="cursor-pointer p-1 text-zinc-400 transition-colors hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-5 space-y-6">
                {catalog.constellations.map((c) => {
                  const groupStars = catalog.stars.filter((s) => s.constellation === c.id);
                  if (groupStars.length === 0) return null;
                  return (
                    <div key={c.id} className="border-b border-zinc-900 pb-5 last:border-b-0 last:pb-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-sm font-semibold" style={{ color: c.color }}>
                          {c.name}
                        </h3>
                        <span className="text-xs text-zinc-400">{c.subtitle}</span>
                      </div>

                      <ul className="mt-3 space-y-2.5">
                        {groupStars.map((star) => (
                          <li key={star.id} className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                            <button
                              type="button"
                              onClick={() => {
                                onToggleListView();
                                onSelectStar(star.id);
                              }}
                              className="cursor-pointer text-left text-sm font-medium text-zinc-100 underline decoration-zinc-700 underline-offset-4 transition-colors hover:text-[#e8a948] hover:decoration-[#e8a948]"
                            >
                              {star.label}
                            </button>
                            <span className="text-xs text-zinc-400">
                              {STAR_TYPE_LABEL[star.type]}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
