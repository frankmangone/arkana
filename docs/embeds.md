# Interactive embeds

Two ways to make an article interactive: runnable Python blocks, written in
the post's markdown, and JS embeds, whose sources live next to the article in
arkana-content.

## Runnable Python

Add `run` to a python fence:

````md
```python run
import numpy as np
print(np.pi)
```
````

- Runs in the browser on [Pyodide](https://pyodide.org) inside a Web Worker
  (`public/python-worker.js`). Pyodide, numpy and matplotlib are fetched from
  the jsDelivr CDN on the first Run only.
- All runnable blocks on a page share one interpreter, like notebook cells.
  Later blocks can use variables from earlier ones, so write them in order.
- Matplotlib figures appear under the cell (`plt.show()` is optional) and are
  themed from the site's design tokens (see `readPlotTheme` in
  `src/components/ui/python-playground/runtime.ts`).
- Plain ` ```python ` blocks stay static. Anywhere that ignores the extra word
  (Obsidian, GitHub) the block is just a normal code block.
- Pyodide is pinned in `public/python-worker.js` (`PYODIDE_VERSION`).

Pieces: `remark-playground.ts` flags the block, `code-block.tsx` swaps it for
`python-playground/`, which talks to the worker through `runtime.ts`.

## Interactive embeds (three.js, custom visualizations, any JS)

```md
<interactive src="math/how-to-solve-a-rubiks-cube-with-math/base-cube" title="Rubik's cube" />
```

- `src` is a path under `embeds/`, without the extension. `title` is optional
  and shows in the card header (default "Interactive").
- Sources live in **arkana-content** at `embeds/<src>.ts` (or `.js`), next to
  the article's images. Files inside a `lib/` folder are shared code, not
  embeds.
- `scripts/build-embeds.mjs` bundles them with esbuild into
  `public/embeds/<src>.js`, which ships with the static export. Code shared by
  several embeds (three.js, a `lib/` module) is split into
  `public/embeds/chunks/` and downloaded once. `pnpm build` and `pnpm dev` run
  it first; `pnpm embeds:watch` rebuilds on change while writing.
- Packages an embed imports (three, ...) are devDependencies of this repo:
  arkana-content has no `package.json`.
- Locally, `src/data/embeds` is a symlink to `arkana-content/embeds`, like
  the other content in `src/data/` (all gitignored, as is `public/embeds/`).
  With no `src/data/embeds` folder the build skips this step.
- In CI, arkana-content's Publish post workflow pushes `embeds/<post-path>/`
  to `/opt/embeds` on the VPS, and the deploy workflow copies `/opt/embeds/`
  into `src/data/embeds` before `pnpm build` (see arkana-content's
  `docs/vps-setup.md`). Embeds are pushed one post at a time, so an embed can
  import only from its own post's folder (and from npm packages).

### Writing an embed

An embed module exports `mount`:

```ts
export function mount(el: HTMLElement): () => void {
  // render into el...
  return () => {
    // ...and undo it: stop loops, dispose WebGL resources, remove nodes
  };
}
```

- It renders in the page itself (no iframe), so it can use the site's CSS
  variables (`var(--surface-overlay)`, `var(--ink-heading)`,
  `var(--font-mono)`...) for colors and fonts. Tailwind classes won't work:
  Tailwind only generates the classes it finds in this repo.
- `<Interactive>` (`src/components/ui/embed/interactive.tsx`) mounts the embed
  when it comes within a screen of the viewport and calls the cleanup once it
  is further away, then mounts it again on the way back. State is lost in
  between, and the cleanup must free the WebGL context
  (`renderer.dispose(); renderer.forceContextLoss()`): browsers only allow
  about 16 per page.
- `el` has no fixed height: the embed decides it (the card keeps a 360px
  placeholder until then). The fullscreen button makes `el` fill the screen,
  so size to the container (e.g. a `ResizeObserver`), not to the window.
- Respect `prefers-reduced-motion`, give canvases `touch-action: none` if they
  handle drags, and don't capture the mouse wheel, or the article stops
  scrolling.
- A missing file, a module without `mount`, or an error thrown while mounting
  shows "This interactive demo couldn't load." in the card and logs the error
  to the console.
