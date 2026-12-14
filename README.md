# @ayo0la/cursor

Self-injecting custom cursor with smooth lerp tracking, hover and click states. Zero dependencies.

## Install

```bash
npm i @ayo0la/cursor
```

## Usage

```js
import { createCursor } from '@ayo0la/cursor'

const cursor = createCursor({
  color: '#ffffff',
  hoverScale: 5,
  easing: 0.12,
})

// later, if needed:
cursor.destroy()
```

Works with ESM `import` and CommonJS `require`:

```js
const { createCursor } = require('@ayo0la/cursor')
```

**SSR safe:** Returns a no-op stub when `typeof window === 'undefined'`. Safe to import in Next.js, Nuxt, or SvelteKit without guards.

## Behaviour

- **Multiple instances:** call `createCursor()` as many times as you like. Each instance keeps its own colours and sizes. The shared stylesheet is injected once and removed when the last instance is destroyed.
- **Touch devices are skipped:** if `matchMedia('(hover: hover) and (pointer: fine)')` does not match, `createCursor()` does nothing and returns a no-op `{ destroy() {} }`. If `matchMedia` is not available it carries on as normal.
- **Reduced motion is respected:** when `prefers-reduced-motion: reduce` matches, the cursor follows the pointer with no lag and no transitions, and gets the class `ayo-cursor--reduced`.
- **Idle friendly:** the animation loop stops once the cursor reaches the pointer and starts again on the next `mousemove`.
- **Hiding the native cursor:** the package does not hide it. If you want only the custom cursor, add `cursor: none` yourself, for example `body, a, button { cursor: none; }`.

## Options

| Option | Type | Default | Notes |
|---|---|---|---|
| `size` | `number` | `8` | Resting dot diameter in px |
| `hoverScale` | `number` | `5` | Multiplied against `size` on hover. Used only if `hoverSize` is not set. |
| `hoverSize` | `number` | none | Absolute hover diameter in px. Wins over `hoverScale` if both are set. |
| `color` | `string` | `'#ffffff'` | Resting fill color |
| `hoverColor` | `string` | same as `color` | Fill color on hover |
| `clickScale` | `number` | `0.8` | Scale factor on mousedown; resets after 100ms |
| `clickColor` | `string` | same as `color` | Fill color flash on mousedown |
| `easing` | `number` | `0.12` | Lerp factor: `0.05` = smooth/laggy · `0.2` = snappy · `1` = instant. Values above `1` are treated as `1`; `0`, negatives and `NaN` fall back to `0.12`. |
| `blendMode` | `string` | `'normal'` | CSS `mix-blend-mode`. **Note:** `'difference'` inverts colors under the cursor, so it looks great on dark backgrounds, breaks on light ones. |
| `hoverTargets` | `string` | `'a, button, [role="button"]'` | CSS selector for elements that trigger hover state |
| `zIndex` | `number` | `9999` | Stack order of the injected element |

## Changelog

### 0.2.0

- Fixed: 0.1.1 could not be imported because package.json pointed at files that were not in the build. `main`, `module`, `types` and `exports` now match what the build emits, and a publish smoke test checks this before every release.
- Fixed: several cursors on one page no longer overwrite each other's colours and sizes. Options now live in CSS custom properties set on each cursor element.
- Fixed: hover no longer flickers when the pointer moves between children of the same target, or from one target straight to another.
- Fixed: calling `destroy()` twice no longer releases the shared stylesheet of another instance.
- Changed: touch and no-hover devices get no cursor.
- Changed: reduced motion is respected (no lag, no transitions).
- Changed: the animation loop sleeps when the cursor is at rest.
- Changed: the cursor moves with the CSS `translate` property instead of `left` and `top`, and the click effect uses `scale`.
- Changed: `easing` is clamped to the range above 0 up to 1.
- Added: MIT `LICENSE`, repository metadata, CI workflow, `check:package` and `lint:package` scripts.

## License

MIT
