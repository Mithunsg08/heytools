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
