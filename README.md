# Art Trainer

Focused browser-based drawing reference trainer.

Live page: `https://refapp.zerviates.net/`

Preview on GitHub Pages: `https://zerviate.github.io/art-trainer/`

The app does one thing: select a local image folder, then show random references from it for practice.

Images are not uploaded. The selected files stay on the current device and are read by the browser only for the active page session.

## TODO

- ready made folders with reference images
- 3d object viewer for perspective training
- how-to-use subsite / docu

## Use

1. Open the live page in a modern browser.
2. Select a folder that contains reference images. Subfolders are included.
3. Practice with the buttons under the image:
   - `Random` shows a new image. Every image in the folder is shown once before any image repeats.
   - `Previous` goes back through the images you have already seen, in order.
   - `Next` goes forward again through those images, and shows a new random image once you reach the newest one.

The `seen` counter shows how many different images you have viewed.

Images are never cropped and always keep a margin inside the image area. Large images shrink to fit; small ones are enlarged in small steps (0.1×) up to at most 2×, so most references show at a similar size without tiny files turning into a blur (`src/lib/fit.js`).

### Pose timer

Pick a pose length (30s, 1m, 2m, 5m or 10m) from the `timer` menu. The countdown starts when images are loaded, a bar along the top of the image shows the time left, and the next image appears automatically when the time is up. Changing the image yourself restarts the countdown. `Pause` stops it until you resume. The app remembers the chosen length in this browser.

### Study aids

- `Flip` mirrors the image horizontally, to check your drawing's proportions with fresh eyes.
- `Greyscale` removes colour, to study values.

### Light and dark theme

The page follows your system's light or dark setting. The button next to the title switches theme, and the app remembers your choice in this browser.

The design uses only black, anthracite and white, with Space Grotesk as the typeface. The font is bundled with the site (`@fontsource-variable/space-grotesk`), so no requests go to third-party font services. Colours are defined once as variables in `src/app.css`, which also holds the shared `.btn` style used by every button.

### Keyboard shortcuts

| Key     | Action                |
| ------- | --------------------- |
| `←` `→` | Previous / next image |
| `Space` | Random image          |
| `T`     | Pause or resume timer |
| `F`     | Flip on or off        |
| `G`     | Greyscale on or off   |

Shortcuts are ignored while the timer menu has focus, and when Ctrl, Alt or Cmd is held.

Supported image types: `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.avif`. Other files and macOS `._` metadata files are ignored, and files or subfolders that can't be read are skipped. If a file has an image extension but the browser can't display it, the app says so and you can move on with `Next`.

## Security

The site has no server side: images never leave the browser. A Content-Security-Policy is built into every page as a `<meta>` tag (configured in `vite.config.js`), so it applies on both hosts. On Cloudflare, `static/_headers` adds the protections that only work as HTTP headers: no framing, `nosniff`, no referrer, and a restrictive permissions policy.

## Browser support

Modern Chromium browsers use the File System Access API folder picker. Other browsers can use the fallback folder input where supported.

Because the app uses local browser-selected files, folder permission is not persisted across page reloads.

## Development

Requires Node.js 22.17 or newer (CI and Cloudflare use the version in `.node-version`).

```bash
npm install
npm run dev
```

| Command           | What it does                                   |
| ----------------- | ---------------------------------------------- |
| `npm run dev`     | Local dev server                               |
| `npm test`        | Unit tests (Vitest)                            |
| `npm run check`   | Type check (JSDoc, `checkJs` + `strict`)       |
| `npm run format`  | Format with Prettier (`format:check` to check) |
| `npm run verify`  | Format check, type check and tests in one go   |
| `npm run build`   | Static build into `build/`                     |
| `npm run preview` | Serve the build locally                        |

Navigation logic lives in `src/lib/navigator.js` and folder scanning in `src/lib/library.js`; both have tests next to them.

## Deployment

`main` is protected: changes land through pull requests, and the GitHub `build` check (format check, type check, tests, build) must pass before merging.

Every push to `main` deploys to two places:

- **Cloudflare Worker** at `https://refapp.zerviates.net/`. Workers Builds (Cloudflare's GitHub integration) uses the build command `npm run verify && npm run build` and the deploy command `npx wrangler deploy`, so a commit that fails the checks is never deployed. `wrangler.jsonc` defines an assets-only Worker named `art-trainer` that serves `build/` on the custom domain `refapp.zerviates.net`. This build has no base path.
- **GitHub Pages** at `https://zerviate.github.io/art-trainer/`, from `.github/workflows/deploy-pages.yml`. The workflow runs the format check, type check and tests, then builds with `BASE_PATH=/art-trainer`. Pull requests run the same checks without deploying.

To try the Cloudflare build locally:

```bash
npm run build
npx wrangler dev
```

To build with the Pages path locally:

```bash
BASE_PATH=/art-trainer npm run build
```

In Git Bash on Windows, prefix it with `MSYS_NO_PATHCONV=1`, otherwise Git Bash turns `/art-trainer` into a Windows path and the build fails. In PowerShell: `$env:BASE_PATH='/art-trainer'; npm run build`.
