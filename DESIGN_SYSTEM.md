# HeyTools design system

`hey-ui.css` (repo root) is a small, optional stylesheet for shared states. It does not restyle a tool: every class is prefixed `hey-` and every token is `--hey-*`, so it cannot clash with a tool's own CSS.

Use it from a tool with `<link rel="stylesheet" href="../hey-ui.css">`. The tool stays a single `index.html`. The file is in the service worker precache (`heytools-sw.js`).

## What is in it
- **Tokens**: colour, radius (`--hey-r-*`), shadow (`--hey-shadow-*`), type scale (`--hey-fs-*`), spacing (`--hey-s-*`). Light and dark follow `prefers-color-scheme`.
- **Buttons**: `.hey-btn` plus `--primary`, `--secondary`, `--danger`, `--block`. Minimum height 44px.
- **Card / inputs**: `.hey-card`, `.hey-field`, `.hey-label`, `.hey-input`, `.hey-help`.
- **Dialog**: `.hey-dialog-scrim` wrapping `.hey-dialog` (`__title`, `__body`, `__actions`). Set `role="alertdialog"`, `aria-modal="true"`, close on Escape, return focus.
- **Toast**: `.hey-toast`. **Loading**: `.hey-spinner`, `.hey-loading`.
- **States**: `.hey-empty`, `.hey-error` (each with `__title`, `__text`).
- **Focus and motion**: a shared `:focus-visible` ring; animations stop under `prefers-reduced-motion`.

## Rules
1. Adopt gradually, and only for empty, error, loading and dialog states. Keep the tool's own look.
2. Build dialog text with `textContent`, never `innerHTML` with user data.
3. No fonts, images or scripts are loaded by the stylesheet.
4. Tools using it so far: `focus-timer` (dialogs, empty state), `password-generator` (copy-failed dialog).

## App shell (app/app.css)
The shell has its own polish layer at the end of `app/app.css`: type scale (`--fs-*`), easing (`--ease`, `--ease-spring`), depth (`--lift`, `--hair`), a shared focus ring (`--ring`), 44px minimum touch targets, entrance animations (cards, toast, settings sheet, tool opening), a shimmer loading overlay and a dashed empty state. All motion is switched off under `prefers-reduced-motion`. Themes keep working through the existing `--bg/--panel/--ink/--accent` tokens.

## Shared skin (hey-skin.css)
One look for the website, the app and every web tool: Geist (variable, SIL OFL, local `fonts/geist-latin*.woff2`, precached), true black / pure white palette with hairline borders, one button, input, card and chip style, one focus ring.
- Load it as the LAST stylesheet in a tool's `<head>`: `<link rel="stylesheet" href="../hey-skin.css">`, and tag `<html data-hey-tool="<id>">` (`node scripts/add-hey-skin.mjs` does both, idempotently).
- Colours are `--hs-bg --hs-surface --hs-ink --hs-muted --hs-line --hs-accent` (+ `-danger -ok -warn -accent-ink`). Defaults use `:where(:root)` with `prefers-color-scheme`; the app shell sets them on the iframe root and wins. `data-theme` / `.dark` / `.light` in a tool are honoured.
- The tool's own variables (`--bg`, `--panel`, `--ink`, `--accent`, ...) are pointed at the skin. Buttons are 44px minimum with a 12px radius; roles come from classes (`.primary`, `.ghost`/`.secondary`, `.danger`).
- Only chrome is shared. Canvases, charts, wheel segments, swatches, flashlight/screen light, camera and video surfaces and game scenes keep their colours. Per-tool fixes sit at the end of the file under `html[data-hey-tool="id"]` (video player stage text, cyber-rush wordmark and pinned dark palette).
- Opt out with `<html data-hey-skin="off">`, only for a tool that cannot take the skin, and list it here with the reason. Currently: none.
- Known trade-off: Video Player and Music Player had their own colour themes; the skin overrides the theme colours of the page chrome.
- Public pages (home, features, about via `scripts/build-site.js`, and `privacy/`) carry the same palette, font and button radius inline, plus a dark mode.

## App tool bar and full-screen tools
Inside the app every tool opens under ONE slim bar (`.top`: 52px + safe-area inset): back button left, tool name centred, a menu (⋯) right with Reload / Open in browser / Settings / About this tool. The tool frame sits below it, so nothing overlaps tool headers. Hash routing and the Android hardware back are unchanged.
Camera-like tools that need the whole screen are listed in `FULLSCREEN_TOOLS` in `app/app.js` (`geo-camera`, `qr-scanner`, `document-scanner`, `flashlight`). For these the shell sets `body.fs-tool`, hides the bar and shows only a small floating back button. To add one, add its id to that array.

## Website themes
Generated pages and `privacy/` offer exactly two themes: pure black with white text and pure white with black text. The system setting is the default; a header toggle saves the choice in `localStorage` key `heytools.site.theme.v1` (registered in `storage-policy.json`, separate from the app's keys). An inline script in `<head>` sets `data-theme` before paint.
