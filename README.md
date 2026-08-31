# Art Trainer

Focused browser-based drawing reference trainer.

Live page: `https://zerviate.github.io/art-trainer/`

The app does one thing: select a local image folder, then show random references from it for practice.

Images are not uploaded. The selected files stay on the current device and are read by the browser only for the active page session.

## TODO

- the design is still is still subject to change, having it work first and foremost was more important
- light/dark switch
- ready made folders with reference images
- 3d object viewer for perspective training
- how-to-use subsite / docu

## Use

1. Open the live page in a modern browser.
2. Select a folder that contains reference images.
3. Use `Random`, `Previous`, and `Next` to practice from the selected folder.

Supported image types: `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.avif`.

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Run local dev server:

```bash
npm run dev
```

## Browser support

Modern Chromium browsers use the File System Access API folder picker. Other browsers can use the fallback folder input where supported.

Because the app uses local browser-selected files, folder permission is not persisted across page reloads.

## Build

This project is configured for static GitHub Pages hosting.

```bash
npm run build
npm run preview
```

GitHub Pages is deployed by `.github/workflows/deploy-pages.yml` with `BASE_PATH=/art-trainer`.
