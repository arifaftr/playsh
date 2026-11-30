import type { RefObject } from 'react';
import { MOOD_CONFIG, MOOD_IDS, type MoodId } from '../lib/moods';
import { useBrowseStore } from '../store/browseStore';

interface MoodSelectorProps {
  firstButtonRef?: RefObject<HTMLButtonElement | null>;
}

export function MoodSelector({ firstButtonRef }: MoodSelectorProps) {
  const activeMood = useBrowseStore((s) => s.activeMood);
  const selectMood = useBrowseStore((s) => s.selectMood);

  const handleToggle = (mood: MoodId) => {
    void selectMood(activeMood === mood ? null : mood);
  };

  const modeReadout = activeMood
    ? `${MOOD_CONFIG[activeMood].label} // ${MOOD_CONFIG[activeMood].description}`
    : 'TRENDING // ALL CHANNELS';

  return (
    <section
      aria-label="Mood filter"
      className="shrink-0 flex flex-col gap-1 text-xs sm:text-sm uppercase tracking-wider"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-crt-dim mr-1">MOOD:</span>
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {MOOD_IDS.map((moodId, idx) => {
            const config = MOOD_CONFIG[moodId];
            const isSelected = activeMood === moodId;
            return (
              <button
                key={moodId}
                ref={idx === 0 ? firstButtonRef : undefined}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleToggle(moodId)}
                className={`px-2 py-0.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-crt-green ${
                  isSelected
                    ? 'text-crt-amber crt-glow-amber hover:bg-crt-green hover:text-crt-bg hover:shadow-none'
                    : 'text-crt-green crt-glow hover:bg-crt-green hover:text-crt-bg'
                }`}
              >
                [{config.label}]
              </button>
            );
          })}
        </div>
      </div>

      <div className="text-[11px] text-crt-dim truncate">
        &gt; MODE: {modeReadout}
      </div>
    </section>
  );
}
