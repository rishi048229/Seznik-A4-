# Login design lab

Five A4-themed, animated sign-in concepts, built as live React components so they can be compared and
one picked. All of them are mock-ups: no network, no real sign-in. The chosen design is wired to the real
auth later (web `~/lib/sync`, phone `src/lib/sync`).

## Open it

```
cd "A4 web"
npm run dev            # then open http://localhost:5173/dev/login-lab
```

| URL | What |
|---|---|
| `/dev/login-lab` | Gallery. Each variant has a live desktop frame (1440 x 900) and a live phone frame (390 x 844). |
| `/dev/login-lab/v1` ... `/v5` | One variant full screen with a small toolbar at the bottom. |
| `/dev/login-lab/v5?embed=1` | The bare variant. The gallery loads this inside its frames. |

The routes are **dev-only**: they render in the dev server, or in a built site only when the URL has `?lab=1`
(for example `/dev/login-lab?lab=1`). Without either, they redirect to `/`. They are registered outside the site
layout (`src/App.tsx`), so they never appear in the navigation or sidebar.

## Compare and pick

- **Controls (top bar):** Light / Dark, the five screens (Sign in, Sign up, Code, Forgot, Phone), Reduced motion.
- **Replay / Error / Success** (top bar for all frames, or on each card): remounts the variant, or makes the
  next mock submit fail or succeed. `Trigger error` and `Trigger success` fire a `login-lab:trigger` window event;
  a variant that listens to it (V5 does) skips field validation. Others get their form submitted instead, so
  fill the fields first.
- **Compare two:** tick Compare on two cards, and they open side by side at the top, full size.
- **Pick this one:** stores the choice in `localStorage` (`seznik.loginLab.choice`) and shows
  "Chosen: ..." in the header. Say which one you picked and it gets built for the app and the site.
- **Keyboard:** `1`-`5` opens a variant full screen, `Esc` goes back to the gallery.
- Only cards near the viewport mount their iframes, so only what you can see animates.

## The contract

`shared.ts` defines `LoginVariantProps` (`dark`, `reducedMotion`, `screen`, `onScreenChange`, `onSubmit`) and the
five entries in `LOGIN_VARIANTS`. A variant is a default-exported component in `V<n>*.tsx`; the gallery finds
files with `import.meta.glob('./V[1-9]*.tsx')`, so a missing file shows "Not ready yet" instead of breaking.
`onSubmit` resolves after about 1.2 s, and rejects once when the lab's error is triggered.

## The five concepts

| # | Name | Web build | Phone port |
|---|---|---|---|
| 1 | Sheet Feed | `motion` transforms and clip paths, inline SVG | Reanimated translate + clip masks; Skia for the ink-in text reveal |
| 2 | Paper Stack | `motion` values for parallax, SVG documents | Reanimated shared values with a tilt, SVG documents |
| 3 | Blueprint | `motion`, SVG stroke-dash draw-on | react-native-svg stroke-dash draw-on, driven by Reanimated |
| 4 | Thermal Dots | `motion` + a dot-grid engine (`v4-engine.ts`) | Skia canvas dot grid with a shared-value print head |
| 5 | Stamp & Fold | `motion` transforms, SVG polygons, one SVG speckle mask | Reanimated 2D fold transforms, react-native-svg, Skia noise for the stamp |

Library choices: everything here uses only `motion/react` (already a dependency) plus SVG and CSS transforms.
No Lottie or other native-module animation libraries, so nothing in the phone port needs a new native build.

### V5 notes

- Files: `V5StampFold.tsx` (form and flow), `v5-parts.tsx` (desk, stamp, fold, scribble), `v5.css` (prefix `.v5-`).
- Fold: paper is split into polygons. A crease is a `scaleY(cos)` across the crease line, so it is a pure 2D
  affine transform. That ports straight to Reanimated (`rotate`, `scaleY`), no 3D or clip-path needed.
- Stamp: SVG with a noise mask (`feTurbulence`) for the worn-ink look. On the phone use a Skia noise shader.
- Light pool: one oversized gradient element moved with a transform (cheap). Dark theme dims the desk around it.
- Reduced motion: no drops, drifts, folds or scribbles; stamps and the final screen appear in place.
- Loops pause while the tab is hidden.
