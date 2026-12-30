/**
 * Real screens in real frames. The pictures in public/screens are the app and the Studio themselves, each saved in
 * dark and light: the site's theme decides which one loads, and switching the theme switches every screen.
 */
import { memo, type ReactNode } from 'react';

import { useScheme } from '~/lib/theme';

import { useAutoSteps } from './steps';
import './real.css';

export type AppShot = 'home' | 'pdf' | 'kids' | 'agreements' | 'preview' | 'files' | 'templates' | 'canvas' | 'lock' | 'far-0';
export type WebShot = 'studio' | 'canvas' | 'pdf' | 'pdfs' | 'agree' | 'kids' | 'templates' | 'far-1';

function Shots({ srcs, current, alts, width, height, eager }: { srcs: string[]; current: number; alts?: string[]; width: number; height: number; eager?: boolean }) {
  const scheme = useScheme();
  return srcs.map((src, i) => (
    <img
      key={src}
      src={`/screens/${src}-${scheme}.webp`}
      alt={i === current ? (alts?.[i] ?? '') : ''}
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      className={i === current ? 'on' : ''}
    />
  ));
}

/** Loads a screen before it is shown, so a change never flashes an empty frame. */
export function preloadShot(name: string, scheme: string) {
  new Image().src = `/screens/${name}-${scheme}.webp`;
}

/** A phone with real app screens inside; the current one fades in over the last. */
export const RealPhone = memo(function RealPhone({ screens, current = 0, alts, eager, children }: { screens: AppShot[]; current?: number; alts?: string[]; eager?: boolean; children?: ReactNode }) {
  return (
    <div className="rp">
      <div className="rp-screen shots">
        <Shots srcs={screens} current={current} alts={alts} width={576} height={1248} eager={eager} />
        {children}
      </div>
      <span className="rp-cam" aria-hidden />
    </div>
  );
});

/** A laptop with real Studio pages inside. */
export const RealLaptop = memo(function RealLaptop({ screens, current = 0, alts, eager, children }: { screens: WebShot[]; current?: number; alts?: string[]; eager?: boolean; children?: ReactNode }) {
  return (
    <div className="lap">
      <div className="lap-lid">
        <div className="lap-shot shots">
          <Shots srcs={screens.map((s) => `web-${s}`)} current={current} alts={alts} width={1280} height={800} eager={eager} />
          {children}
        </div>
      </div>
      <div className="lap-base" aria-hidden />
    </div>
  );
});

/** Laptop with the phone in front, both turning their pages by themselves while on screen. */
export function Duo({ web, app, webAlt, appAlt, children }: { web: WebShot[]; app: AppShot[]; webAlt: string; appAlt: string; children?: ReactNode }) {
  const { ref, step } = useAutoSteps(web.length * app.length, 3.6);
  return (
    <div ref={ref} className="duo">
      <RealLaptop screens={web} current={Math.floor((step + 1) / 2) % web.length} alts={web.map(() => webAlt)} />
      <div className="duo-phone">
        <RealPhone screens={app} current={Math.floor(step / 2) % app.length} alts={app.map(() => appAlt)} />
      </div>
      {children}
    </div>
  );
}
