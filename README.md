# Color Vision Exam (web)

A single-page web port of the VB.Net Color Vision Exam in `../Color Vision Exam - VB.Net`.
It shows 35 randomly generated pseudoisochromatic plates and tallies the answers by plate type.
Everything runs in the browser; there is no server code.

## Commands

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Development server with hot reload |
| `npm test` | Engine tests (Vitest), including parity with the original VB code |
| `npm run build` | Type-check and build static files into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm run digits` | Regenerate `src/engine/digits.ts` from the original `Num0.bmp`..`Num9.bmp` |
| `npm run parity` | Regenerate the VB parity fixture (Windows, needs the .NET Framework 4 `vbc.exe`) |

## Deploying

`npm run build`, then serve the contents of `dist/` over HTTPS from any static host (IIS,
Azure Static Web Apps, and so on). It is a single page with no client-side routes, so no
URL rewrite rules are needed. All asset URLs are relative (`base: './'` in `vite.config.ts`),
so the same build works at the site root or in any subdirectory.

## Layout

| Path | Ported from |
|---|---|
| `src/engine/color.ts` | `PICP.vb` utility functions: RGB, YUV, YSP and LMS conversions, gamut limits |
| `src/engine/plate.ts` | `PICP.vb`: colour selection, number generation, dot rendering |
| `src/engine/exam.ts` | `CVE Test Form.vb`: plate sequence, parameters, scoring |
| `src/engine/random.ts` | Random helpers (injectable for seeded tests) |
| `src/engine/digits.ts` | Generated from `Resources/Num*.bmp` |
| `src/components/PlateCanvas.tsx` | Draws a plate at device-pixel resolution without smoothing |
| `src/App.tsx` | The exam form, instructions, results dialog and About box |
| `src/license.ts`, `src/components/LicenseDialog.tsx` | New: first-visit license agreement and consent cookie |
| `src/components/ReadMe.tsx` | `Color Vision Exam.doc` (Read Me / FAQ), updated for the web version |

## Changes from the original

- **Tritan hue range.** The anomalous-colour range check now handles ranges that cross 180°
  (`angleInRange`). The original compared a hue normalized to -180..180 against 131..232, so
  every background hue above 180° failed and the anomalous colour could fall outside the range.
- **Shuffle.** Plate order uses an unbiased Fisher-Yates shuffle (first three plates are still
  "everyone can see" controls).
- **RandomDouble.** Reversed bounds no longer truncate the larger bound to an integer.
- **RenderPlate.** Dot height uses the vertical ratio (`dotYRatio`); both ratios are 5, so plates
  look the same.
- **Not carried over:** the DRWAppSec licence/expiry check, dynamic code evaluation, MAC address
  and disk serial lookups, the self-signed certificate override, and the (already disabled)
  results upload. The rendering progress bar is gone because a plate now draws instantly.
- The unused plate types (luminance, cone-excitation and hue discrimination) are ported in
  `plate.ts` but, as before, not used by the exam.

## License

Licensed under the GNU Affero General Public License, version 3 or (at your option) any later
version (see `LICENSE` for the version 3 text).

On a visitor's first load the app shows the full license in a modal. "I Accept" is enabled
only after the text has been scrolled to the end, and the modal can't be dismissed any
other way. Accepting sets the cookie `cve_license_accepted=agpl-3.0` (one year, `Path=/`,
`SameSite=Lax`, `Secure` over HTTPS), and the modal isn't shown again while it is present.
Changing `CONSENT_VALUE` in `src/license.ts` asks everyone to accept again. The About box
shows the license notice, a link to the source on GitHub (AGPL section 13), and a
"View License" button.
