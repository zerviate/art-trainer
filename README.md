# Art Trainer

Focused browser-based drawing reference trainer.

Live page: `https://refapp.zerviates.net/`

Preview on GitHub Pages: `https://zerviate.github.io/art-trainer/`

The app does one thing: show random references from an image folder for practice.

Use it on the live page and select a folder there, or [run it yourself](#run-it-yourself) so it opens with your images ready.

On the live page, images are not uploaded. The selected files stay on the current device and are read by the browser only for the active page session.

## TODO

- 3d object viewer for perspective training
- how-to-use subsite / docu

## Use

1. Open the live page in a modern browser.
2. Select a folder that contains reference images. Subfolders are included.
   - If it has subfolders, such as `poses` and `architecture`, a menu next to `Select folder` lets you practice with just one of them.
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

## Run it yourself

The same app can run on your own computer or home server and read a folder directly. It then opens with those images ready in any browser, including Firefox, which can't remember a selected folder. You can still use `Select folder`; reload the page to return to your library.

### Organise your images

Each subfolder directly inside your folder becomes a category. Images in deeper folders count towards the category above them, and images outside any subfolder appear only under `All`.

```text
References/
├── architecture/
├── poses/
│   └── hands/      part of "poses"
└── cover.jpg       only in "All"
```

New images appear when you reload the page. Hidden folders and Synology's `@eaDir` are skipped.

### Set your folder

1. Clone this repository, or download it with `Code` > `Download ZIP`, and open a terminal in its folder.
2. Copy the example settings: `cp .env.example .env` (this works in PowerShell too).
3. Open `.env` in a text editor and set `LIBRARY_DIR`:

| Setting       | What it does                                                                                              |
| ------------- | --------------------------------------------------------------------------------------------------------- |
| `LIBRARY_DIR` | Your reference folder, such as `D:/References` or `/home/me/references`. Empty: select one in the app.    |
| `PORT`        | The port to open in the browser. Default: `8080`.                                                         |
| `HOST`        | `npm start` only. Add `HOST=0.0.0.0` to let other devices on your network connect. Default: only this PC. |

Then start it with Docker or with Node.js. Both use port 8080 by default, so run one at a time.

### With Docker

Requires Docker with Compose; on Windows and macOS, start Docker Desktop first.

| Command                              | What it does                                              |
| ------------------------------------ | --------------------------------------------------------- |
| `docker compose up -d`               | Start with the published image, or apply `.env` changes   |
| `docker compose up -d --build`       | Start with an image built from the code in this folder    |
| `docker compose up -d --pull always` | Update to the newest published image                      |
| `docker compose logs`                | Show the folder and number of images found, and any error |
| `docker compose down`                | Stop and remove the container; your images are untouched  |

Open `http://localhost:8080`, or use your server's address from another device. The app starts again whenever Docker does, until you run `docker compose down`. Your folder is mounted read-only, so the app can't change your images. The app shows the folder name as `library`, its name inside the container.

On a home server you don't need the repository. Save this as `compose.yaml`, change `/path/to/references`, and run `docker compose up -d`:

```yaml
services:
  art-trainer:
    image: ghcr.io/zerviate/art-trainer:latest
    ports:
      - '8080:8080'
    volumes:
      - /path/to/references:/library:ro
    restart: unless-stopped
```

There is no login: anyone who can reach the port can see the images. Keep it on your home network, or put a reverse proxy with a login in front of it.

### With Node.js

Requires Node.js 22.17 or newer.

```bash
npm install
npm run build
npm start
```

Open `http://localhost:8080`. Stop it with `Ctrl+C`. Next time only `npm start` is needed; after updating the code, run all three again.

### If something doesn't work

- **The app opens without images:** check `LIBRARY_DIR` in `.env`, then start the app again. The start message (`docker compose logs` with Docker) says how many images it found.
- **"port is already allocated" or "EADDRINUSE":** something else uses port 8080. Set another `PORT` in `.env`.
- **"failed to connect to the docker API":** Docker isn't running. Start Docker Desktop and wait until it says it is running.
- **On Linux, images are missing or the container keeps restarting:** the container runs as user ID 1000, which needs permission to read your folder.

## Security

The live site has no server side: images never leave the browser. When you run it yourself, `server.js` only answers read requests and only serves image files from inside your library folder; links that lead outside it are refused. A Content-Security-Policy is built into every page as a `<meta>` tag (configured in `vite.config.js`), so it applies on both hosts. On Cloudflare, `static/_headers` adds the protections that only work as HTTP headers: no framing, `nosniff`, no referrer, and a restrictive permissions policy.

## Browser support

Modern Chromium browsers use the File System Access API folder picker. Other browsers can use the fallback folder input where supported.

A folder selected in the browser is not remembered across page reloads. To avoid selecting it each time, [run the app yourself](#run-it-yourself).

## Development

Requires Node.js 22.17 or newer (CI and Cloudflare use the version in `.node-version`).

```bash
npm install
npm run dev
```

| Command           | What it does                                           |
| ----------------- | ------------------------------------------------------ |
| `npm run dev`     | Local dev server                                       |
| `npm test`        | Unit tests (Vitest)                                    |
| `npm run check`   | Type check (JSDoc, `checkJs` + `strict`)               |
| `npm run format`  | Format with Prettier (`format:check` to check)         |
| `npm run verify`  | Format check, type check and tests in one go           |
| `npm run build`   | Static build into `build/`                             |
| `npm run preview` | Serve the build locally                                |
| `npm start`       | Serve the build with your library folder (`server.js`) |

Navigation logic lives in `src/lib/navigator.js` and folder scanning in `src/lib/library.js`; both have tests next to them.

## Deployment

`main` is protected: changes land through pull requests, and the GitHub `build` check (format check, type check, tests, build) must pass before merging.

Every push to `main` deploys to two places and publishes the Docker image:

- **Cloudflare Worker** at `https://refapp.zerviates.net/`. Workers Builds (Cloudflare's GitHub integration) uses the build command `npm run verify && npm run build` and the deploy command `npx wrangler deploy`, so a commit that fails the checks is never deployed. `wrangler.jsonc` defines an assets-only Worker named `art-trainer` that serves `build/` on the custom domain `refapp.zerviates.net`. This build has no base path.
- **GitHub Pages** at `https://zerviate.github.io/art-trainer/`, from `.github/workflows/deploy-pages.yml`. The workflow runs the format check, type check and tests, then builds with `BASE_PATH=/art-trainer`. Pull requests run the same checks without deploying.
- **Docker image** at `ghcr.io/zerviate/art-trainer`, for Intel/AMD and ARM, from `.github/workflows/publish-docker-image.yml`.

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
