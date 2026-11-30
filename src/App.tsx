import { useEffect, useRef } from 'react';
import { CrtOverlay } from './components/CrtOverlay';
import { DeckPanel } from './components/DeckPanel';
import { Header } from './components/Header';
import { Menu } from './components/Menu';
import { MoodSelector } from './components/MoodSelector';
import { PlayerBar } from './components/PlayerBar';
import { SearchInput } from './components/SearchInput';
import { TrackList } from './components/TrackList';
import { VisualizerPanel } from './components/VisualizerPanel';
import { useAudioEngine } from './hooks/useAudioEngine';
import { useLoopEngine } from './hooks/useLoopEngine';
import { useBrowseStore } from './store/browseStore';
import { usePlayerStore } from './store/playerStore';

export function App() {
  useAudioEngine();
  useLoopEngine();

  const initBrowse = useBrowseStore((s) => s.initBrowse);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const moodButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    void initBrowse();
  }, [initBrowse]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          tag === 'BUTTON' ||
          target.isContentEditable
        ) {
          return;
        }
      }
      e.preventDefault();
      togglePlay();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay]);

  return (
    <div className="h-dvh w-screen overflow-hidden bg-crt-bg p-1.5 sm:p-3">
      <div className="h-full w-full flex flex-col border border-crt-green/70 bg-crt-bg">
        <Header />

        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          <Menu
            activeItem="HOME"
            onFocusSearch={() => searchInputRef.current?.focus()}
            onFocusMood={() => moodButtonRef.current?.focus()}
          />

          <main className="flex-1 min-w-0 min-h-0 flex flex-col gap-2.5 sm:gap-3 p-2.5 sm:p-4 overflow-hidden">
            <MoodSelector firstButtonRef={moodButtonRef} />
            <SearchInput inputRef={searchInputRef} />
            <VisualizerPanel />
            <TrackList />
          </main>
        </div>

        <DeckPanel />
        <PlayerBar />
      </div>

      <CrtOverlay enabled={true} />
    </div>
  );
}

export default App;
