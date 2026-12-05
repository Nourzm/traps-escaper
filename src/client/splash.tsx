import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import {
  StrictMode,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from 'react';
import { createRoot } from 'react-dom/client';
import type { DailyState } from '../shared/api';
import { Hero, Logo } from './art';
import intro from './art/bg-intro.webp';
import enter from './art/button.webp';
import { CrowdLine, TodayTablet } from './tablet';

/** Resolves once an image has loaded (or failed: then we stop waiting for it). */
const loaded = (img: HTMLImageElement) =>
  img.complete
    ? Promise.resolve()
    : new Promise<void>((done) => {
        img.addEventListener('load', () => done(), { once: true });
        img.addEventListener('error', () => done(), { once: true });
      });

const Splash = () => {
  const [daily, setDaily] = useState<DailyState | null>(null);
  // The card stays dark until it is whole, then fades in at once: no half-built
  // frame with a black background and a missing tablet.
  const [ready, setReady] = useState(false);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    const state = fetch('/api/state?peek=1')
      .then((res) => (res.ok ? (res.json() as Promise<DailyState>) : null))
      .then(setDaily)
      .catch((err: unknown) => console.error(err));
    const backdrop = new Image();
    backdrop.src = intro;
    const art = [backdrop, ...(main.current?.querySelectorAll('img') ?? [])];
    // Never keep the card dark for long, even on a slow connection.
    const late = new Promise<void>((done) => setTimeout(done, 2500));
    void Promise.race([Promise.all([state, ...art.map(loaded)]), late]).then(() =>
      setReady(true)
    );
  }, []);

  const played = daily?.run?.phase === 'done';
  const open = (e: MouseEvent<HTMLButtonElement>) =>
    requestExpandedMode(e.nativeEvent, 'game');

  return (
    <main
      ref={main}
      className={ready ? 'splash' : 'splash waiting'}
      data-twist={daily?.twist}
    >
      <h1>
        <Logo />
      </h1>
      <p className="tagline">Escape, then leave a trap for the next player.</p>
      {daily && <TodayTablet daily={daily} />}
      {played ? (
        <button className="primary" onClick={open}>
          See how it went
        </button>
      ) : (
        <button className="plaque" onClick={open}>
          <img src={enter} alt="Enter the room" draggable={false} />
        </button>
      )}
      {/* Last, so they fill only the space left under the button. The door and the
          poison pool are painted into the background, between the two. */}
      <div className="crest">
        <Hero hero={{ element: 'pyr', look: 'girl' }} />
        <Hero hero={{ element: 'hydor', look: 'boy' }} />
        {daily && <CrowdLine daily={daily} />}
      </div>
    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
