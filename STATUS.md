# Status

> Temporary note, written on 2026-12-30. Delete it once the site has real documentation.

The design is drawn in Figma. **There is no site code yet**, and the stack and the hosting are not chosen.

## What the site is

A computer with Knoll installed. The visitor does not scroll a page, they use a desktop:

1. The logo is drawn on an empty desktop (4.8 s, a click skips it, played whole only on the first visit).
2. The island comes down from the top edge and the taskbar comes up from the bottom.
3. If nothing happens for a few seconds, the notch turns into a capsule that invites the visitor to open it, once.
4. The island opens with sample data. The taskbar opens the windows.

It introduces the app, and it gives Google the public home page, privacy policy and terms that its consent screen asks for.

## Structure

### Addresses

| Window | Turkish | English |
|---|---|---|
| Desktop | `/` | `/en` |
| Introduction | `/tanitim` | `/en/tour` |
| Privacy | `/gizlilik` | `/en/privacy` |
| Terms | `/sartlar` | `/en/terms` |
| Download | `/indir` | `/en/download` |

- An address that belongs to a window opens that window at once, without the logo animation.
- Search engines and Google must be able to read the texts as plain pages, without running the desktop.
- The address decides the language. A browser that is not in Turkish starts in English.

### Parts

| Part | How it works |
|---|---|
| Landscape | A 3D scene drawn in the browser (three.js, one shader). Three moments: morning, sunset, night. It follows the visitor's clock, or the choice made with the button on the taskbar, which the browser remembers. A picture replaces it on phones, without 3D and with reduced motion |
| Island | The app's island with made-up data: 25 tabs and Settings. Reloading the page resets it |
| Taskbar | Frosted glass, white line icons, never coloured: landscape, Knoll, the four windows, GitHub, language, tray icon, clock |
| Tray menu | The app's menu. Its rows work on the site |
| Windows | Introduction, Privacy, Terms, Download. They can be minimised, maximised and closed |
| Phone | Its own screens, below 700 px. A window covers the screen, and the island is as wide as the screen. Tablets get the desktop |

### Texts

Every text is a variable in the Figma collection `Text` (291, Turkish and English), named like an i18n key, for example `privacy/google-email`. Change a text there, never in a layer. The site can take its language files from the same names.

### Motion

Times are in milliseconds from the trigger. All of them, with their curves, are on the Figma page **Hareketler**.

| Motion | Time |
|---|---|
| Island comes down / taskbar comes up / its buttons appear | 0–420 / 200–550 / 300–835 |
| Window grows out of its taskbar button / goes back | 420 / 300 |
| Light turns from one moment to the next | 1500 |
| Island opens / closes | 480 / 300 |
| Language: old text out / new text in / widths change | 0–100 / 100–200 / 0–250 |
| Phone window slides up / down | 380 / 300 |

With reduced motion nothing plays. The landscape stops while a window is open.

## Where things are

| Place | What is there |
|---|---|
| [Figma](https://www.figma.com/design/smbmgiTx69IPGFdM6wHqxB) | The whole design. Colours, sizes, text styles and components are on **Temeller ve bileşenler** |
| [TA2PWD/knoll](https://github.com/TA2PWD/knoll) | The app: the source of the island, its timings and its tab panels |
| `assets/brand/` | The logo for light and dark backgrounds |
| `prototype/landscape/scene.js` | The 3D scene. `?t=sabah`, `gunbatimi` or `gece` picks the moment |
| `prototype/landscape/motion.js` | The same scene with moving water and mist, the shift with the mouse and the turning light. It only renders picture sequences (`?m=live` or `?m=light`, with `&a=` and `&b=` for the first and last frame), it does not play live yet |

`prototype/` is a trial, not the start of the site. `index.html` loads `b.js`, a bundle that is not in the repo. To build it, with `three` and `esbuild` installed:

```sh
esbuild prototype/landscape/scene.js --bundle --minify --outfile=prototype/landscape/b.js
```

## State

| Part | State |
|---|---|
| Desktop, island, taskbar, tray menu, landscape | Drawn |
| Introduction | Drawn, shows all 25 tabs as finished |
| Privacy | Drawn, the text is a draft written for one shared Google project |
| Terms | Drawn, the text is a draft. The section on use waits for the licence |
| Download | Drawn, before and after the first release |
| Phone screens | Drawn |
| English | Drawn. 21 tab pictures and Settings are still in Turkish |
| Motion | Drawn, 8 playable frames, waiting for approval |
| Code | Not started |

## Open

**To decide before coding**

- The stack. The app uses React, Vite and TypeScript.
- The hosting. It has to serve each address as a readable page.
- How the tab panels are built. The design says the island is not a picture, but 21 of the 25 panels and Settings are pictures exported from the app's Figma file. Only Music, Calendar, Notes and Claude Code are laid out again for phones.

**Waiting for something else**

- Licence: put off. The app repo has none.
- Domain: none for now, perhaps once the site is done.
- Google: one shared project will be applied for once the site is up. If Google refuses, everyone uses their own project and the Google section of the privacy text changes. Compare the sentence on limited use with Google's current wording before applying.
- English tab pictures: taken from the app once its tabs are finished.
- Release: the app comes out when every tab is finished. Until then Download says "soon". The setup file will not be signed.

**To try while coding**

- Whether the landscape runs smoothly on ordinary computers. It has only been rendered as still frames.
