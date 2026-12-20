# Color Vision Exam

A quick screening exam for abnormalities and deficiencies in color vision, which runs
entirely in a web browser.

## What it does

The exam shows 40 pseudoisochromatic plates. Each plate is a field of colored dots with a
two-digit number hidden in it, and the examinee types the number they see, or answers that
they can't see one. The plates come in five types:

| Plate type | Count | Who should see the number |
|---|---|---|
| Control – Everybody | 10 | Everyone |
| Control – Nobody | 5 | No one (there is no number) |
| Deuteranomalous/Deuteranope detection | 10 | People with normal medium-wavelength (green) cones |
| Protanomalous/Protanope detection | 10 | People with normal long-wavelength (red) cones |
| Tritanope detection | 5 | People with normal short-wavelength (blue) cones |

At the end, the answers are tallied by plate type. Counts outside the normal range are
highlighted, with a plain-language explanation of what they may mean. The two kinds of
control plates catch typing mistakes and guessing.

The exam also times each answer and shows the average time for each plate type, to the tenth
of a second. A plate type whose average is 2.5 times or more the average for the plates
everyone can see is highlighted too, since taking much longer can mean those plates were hard
to see even when the answers were right.

The results can be saved as a PDF, with the exam date, the results table, the explanation and
notes on how the plates are made and scored, to keep or to give to an optometrist.

Every plate is generated from scratch during the exam: the numbers, the colors and the order
of the plates are all random, so the exam is different each time and can't be memorized.
Everything runs in the browser. Nothing about the answers or results is sent anywhere, and
the only thing stored is a cookie recording that the license was accepted.

The exam is a screening tool, not a diagnosis. Its accuracy depends on the display: a
good-quality, calibrated computer monitor is needed for meaningful results. The app's
**Read Me / FAQ** (linked at the bottom of the page) covers accuracy, limitations and how to
interpret the results in detail.

## How it works

The plate colors are chosen with the method in:

> Françoise Viénot, Hans Brettel and John D. Mollon,
> [*Digital Video Colourmaps for Checking the Legibility of Displays by Dichromats*](https://vision.psychol.cam.ac.uk/jdmollon/papers/colourmaps.pdf),
> Color Research & Application, vol. 24, no. 4, pp. 243–252, 1999.

Screen colors are converted to LMS cone responses (the responses of the long-, medium- and
short-wavelength cones). For each detection plate, the number's color is moved away from the
background color along a line that changes the response of only one cone type. A person
missing that cone, or with a weakened or shifted one, sees the two colors as the same or
nearly the same, so the number disappears into the background. Random variation in the dots'
brightness stops the number from being read by brightness alone.

Plates are drawn on an HTML canvas at the screen's full pixel resolution with no smoothing,
because blending the edges of the dots would create in-between colors that could give the
number away. The page around the plates uses only neutral grays, so nearby colors don't
change how the plates look.

## Running it

You need [Node.js](https://nodejs.org/) 20.19 or later (or 22.12 or later) and npm.

```sh
git clone https://github.com/wilsondr9999/5001-Color-Vision-Exam.git
cd 5001-Color-Vision-Exam
npm install
npm run dev
```

`npm run dev` starts the [Vite](https://vite.dev/) development server and prints its address,
normally <http://localhost:5173/>. Open that in a browser; the page reloads as you edit the
source.

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Start the development server with hot reload |
| `npm test` | Run the engine tests (Vitest) |
| `npm run lint` | Lint the source (oxlint) |
| `npm run build` | Type-check and build the static site into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |

### Deploying

Run `npm run build`, then copy the contents of `dist/` to any static web host, preferably
over HTTPS. There is no server code, and the app is a single page with no client-side
routes, so no URL rewrite rules are needed. All asset URLs are relative (`base: './'` in
`vite.config.ts`), so the same build works at the site root or in any subdirectory.

## Layout

| Path | Contents |
|---|---|
| `src/engine/color.ts` | Color-space conversions (RGB, YUV, YSP and LMS) and display gamut limits |
| `src/engine/plate.ts` | Color selection for each plate type, number generation and dot rendering |
| `src/engine/exam.ts` | Plate sequence and parameters, scoring and the results explanation |
| `src/engine/random.ts` | Random-number helpers (injectable, so tests can use a seeded generator) |
| `src/engine/digits.ts` | Bitmap shapes of the digits 0–9 used to draw the numbers |
| `src/components/PlateCanvas.tsx` | Draws a plate at device-pixel resolution without smoothing |
| `src/components/Dialog.tsx` | Modal dialog used for the instructions, results, About box and Read Me |
| `src/components/LicenseDialog.tsx`, `src/license.ts` | First-visit license agreement and consent cookie |
| `src/components/ReadMe.tsx` | The in-app Read Me / FAQ |
| `src/report/resultsPdf.ts` | The results PDF (built in the browser with jsPDF and jsPDF-AutoTable) |
| `src/App.tsx` | The exam page, instructions, results and About box |
| `src/appInfo.ts` | Title, version, copyright and source link |

## License

Copyright © 2006–2026 Dan Wilson.

This program is free software: you can redistribute it and/or modify it under the terms of
the GNU Affero General Public License as published by the Free Software Foundation, either
version 3 of the License, or (at your option) any later version. See [`LICENSE`](LICENSE)
for the version 3 text.

This program is distributed in the hope that it will be useful, but without any warranty;
without even the implied warranty of merchantability or fitness for a particular purpose.

On a visitor's first visit, the app shows the full license and asks them to accept it before
continuing. Acceptance is remembered in a cookie for one year.
