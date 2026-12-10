# Accessibility notes

HeyTools aims for WCAG 2.2 AA in its web interfaces. This file records what is automatically checked, what was fixed, and what has **not** been verified. It is **not a WCAG conformance claim or certification**. Automated tests catch only part of the real barriers, and **no test here replaces TalkBack, VoiceOver or testing with disabled users**. Nothing below was tested on a real screen reader.

## How it is checked (all run in CI)
| Check | Script | Covers |
|---|---|---|
| Full audit | `scripts/audit-a11y.mjs` | Every web tool, 390px wide, light and dark. axe-core (WCAG 2.0/2.1/2.2 A and AA plus best practice), touch-target sizes, Tab walk (reachable controls, visible focus), reduced-motion, 200% text size. Initial page state only. Report-only in CI. |
| Dialogs | `scripts/test-a11y-dialogs.mjs` | Focus moves in, Tab/Shift+Tab stay inside, Escape closes, focus returns to the opener, page not left inert. Tested in 4 dialogs: Alarm Clock editor, Notes editor, Privacy Dashboard confirm, Geo Camera settings. |
| Video Player | `scripts/test-a11y-video.mjs` | Control names that follow state, slider values, live status, caption-track selection, Space/Enter/Escape. |
| Games and canvas | `scripts/test-a11y-games.mjs` | Spin Wheel canvas text equivalent and spoken result, Compass spoken heading, Cyber Rush spoken state and focus on each screen. |
| Calculator | `scripts/test-a11y-calculator.mjs` | Key names, spoken input, spoken result and errors, DEG/RAD, physical keyboard. |

The tests read the browser's accessibility tree and live-region text. That shows what a screen reader is *given*, not how TalkBack actually voices it.

## What changed
- **Shared layer** (`hey-a11y.js`, `hey-a11y.css`, loaded by every tool): dialog focus management (focus in, Tab trap for modals, Escape, focus returns to the opener, page behind made inert), skip link, `HeyA11y.announce()` live-region helper, 44px targets for FAQ rows and footer/nav links, a visible focus ring on every control, reduced-motion handling, wrapping and reflow rules for large text.
- **Contrast**: light accent `#0071e3` to `#0066cc`; black text on the bright dark-mode blue; green `#248a3d` to `#1a7431`; the "More free tools" footer no longer uses opacity; app themes get accent and muted text nudged to 4.5:1; per-tool fixes in 15 tools.
- **Keyboard**: removed a keyboard trap in the Image to PDF drop zone (its handler cancelled Tab); Space now works on the Image to PDF, Image Resizer and Flashlight controls; Spin Wheel returns focus to Spin after a spin; Cyber Rush puts focus on the main button of each screen.
- **Calculator**: every key has a spoken name (`÷` divide, `×` times, `−` minus, `(` open bracket, `AC` all clear...); each key press speaks the current expression and running result; `=` speaks the result; errors and DEG/RAD changes are spoken; tab panels use valid roles.
- **Video Player**: icon buttons named with state (Play/Pause, Mute/Unmute, Full screen), `aria-pressed` for captions and loop, sliders speak time and volume, toasts are live regions, playback errors are alerts, controls reveal on keyboard focus, and the Captions dialog lists caption tracks found in the video so one can be chosen.
- **Games and canvas**: Spin Wheel's canvas is an image whose text lists every option; Compass speaks its heading once it settles and its manual slider reports direction; Cyber Rush announces start, pause, resume, crash, level clear, garage and 25% progress, and its 3D view has a text description of the controls.

## Last audit results (48 web tools)
- axe: no serious or critical findings. Two moderate remain: `heading-order` in Emulsion and `region` in Earth Zip Code.
- Targets under 24px: none. Six controls are between 24 and 43px (above the WCAG 2.2 minimum, below the 44px design target).
- Reduced motion: no looping animation remains. Cyber Rush, Dice Roller and Spin Wheel keep their motion on purpose because it is the tool.
- 200% text: two tools still scroll sideways when text is doubled, Alarm Clock (about 12px) and Internet Speed (its top menu bar). The other 46 do not.
- Notes & To Do: the "To Do" tab is reached with arrow keys (correct for tabs), so the Tab walk reports it as unreached.

## Not done or not verified
- **No real screen-reader testing** (TalkBack, VoiceOver, NVDA, JAWS). This is the largest gap and the Calculator and game behaviour above is unconfirmed on real devices.
- The audit only sees the **initial page state**. States reached by interaction (results, errors, menus, scan and recording flows) were checked only where a test above covers them.
- The shared dialog manager applies to every dialog, but only the 4 listed above are tested.
- Cyber Rush is a fast 3D game. It is announced as text and reachable by keyboard, but it is not a fully playable experience without sight.
- Compass: spoken heading depends on the device sensor, which was not available in testing (manual steering was).
- The 48dp Android target (about 48 CSS px) is not enforced; only 44px is.
- Video: captions in the video file or loaded by the user can be chosen, but the Player does not create captions. Contrast was checked by axe only.
- Colour-contrast checks cover text, not every icon or graphic.
- The "More free tools" block is generated by `scripts/seo-normalize.js`. Its template was updated (no opacity), but re-running it should still be followed by `node scripts/add-hey-a11y.mjs` so the shared layer stays loaded.

## Screen reader test script (10 minutes, TalkBack on Android)
Turn on TalkBack (Settings, Accessibility). Swipe right to move on, double-tap to activate, two-finger swipe to scroll. Mark results on the `device-test/` page.
1. **Home:** swipe through the first screen. Each tool tile should be announced with its name and what it does, once. The search box, filter chips and Customize button should have names.
2. **Open a tool:** open Calculator. Focus should land inside the tool, the Back button in the top bar should be announced as "Back", and the result should be spoken when you press equals.
3. **Settings:** open Settings. Theme and Font options should be announced with their name and "selected" or "not selected". The sheet's Done button should close it and return focus to where you were.
4. **A dialog:** in Notes, delete a note. The confirmation should be announced, focus should stay inside it, and Back should dismiss it.
5. **Clipboard merge:** in Clipboard, choose Select, pick two items and Merge. Each item should say whether it is selected, and the merged text box should be reachable.
6. **A form:** in Expense Tracker add an expense. Every field should be read with its label, and an error should be announced.
7. **Large text:** set Android font size and display size to the largest. Home, Settings and three tools should still be readable with nothing cut off (`scripts/test-reflow.mjs` checks this automatically at 200%, but real phones scale differently).
Write down anything that is read twice, not read, read in the wrong order, or not reachable. That is the list to fix next.
