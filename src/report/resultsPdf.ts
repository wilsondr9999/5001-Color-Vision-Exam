// Builds a PDF of the exam results for the user to keep or give to an eye-care
// professional. Everything is made in the browser; nothing is uploaded.

import { jsPDF } from 'jspdf'
import autoTable, { type Table } from 'jspdf-autotable'
import { APP_INFO } from '../appInfo'
import {
  KIND_ORDER,
  PLATE_COUNT,
  PLATE_KINDS,
  RESULTS_DISCLAIMER,
  type ResultRow,
  SLOW_FACTOR,
  formatSeconds,
  interpretResults,
} from '../engine/exam'

export const PAPER_CITATION =
  'Viénot, F., Brettel, H. & Mollon, J. D. (1999). Digital video colourmaps for checking the legibility of displays by dichromats. Color Research & Application, 24(4), 243–252.'

const ORANGE: [number, number, number] = [255, 140, 0]
const DARK: [number, number, number] = [28, 28, 28]
const MUTED: [number, number, number] = [90, 90, 90]
const HEAD_GREY: [number, number, number] = [230, 230, 230]

/** Marks flagged numbers, so they still stand out when printed in black and white. */
const FLAG_MARK = ' *'

const MARGIN = 54 // 0.75 in
const BODY_SIZE = 10.5
const LINE = 1.35 // line height, as a multiple of the font size

export function resultsFileName(completedAt: Date): string {
  return `Color Vision Exam Results ${isoDate(completedAt)}.pdf`
}

/**
 * Makes the results PDF. Call `.save(name)` on the result to download it.
 * `compress: false` leaves the page text readable in the file, for tests.
 */
export function buildResultsPdf(rows: ResultRow[], completedAt: Date, { compress = true } = {}): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'letter', putOnlyUsedFonts: true, compress })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const textWidth = pageWidth - 2 * MARGIN
  const { headline, findings, unreliable } = interpretResults(rows)
  const anyFlag = rows.some((r) => r.flagged || r.slow)
  const anySlow = rows.some((r) => r.slow)

  doc.setProperties({
    title: `${APP_INFO.title} Results`,
    subject: `Color vision screening results, ${formatDateTime(completedAt)}`,
    creator: `${APP_INFO.title} ${APP_INFO.version}`,
  })

  let y = MARGIN

  /**
   * Writes wrapped text and moves down; starts a new page when it runs out of room.
   * `marker` (a bullet) is drawn beside the first line, on the same page.
   */
  function paragraph(
    text: string,
    opts: { size?: number; bold?: boolean; color?: [number, number, number]; indent?: number; gapAfter?: number; marker?: string } = {},
  ) {
    const size = opts.size ?? BODY_SIZE
    const indent = opts.indent ?? 0
    doc.setFont('helvetica', opts.bold ? 'bold' : 'normal')
    doc.setFontSize(size)
    doc.setTextColor(...(opts.color ?? DARK))
    const lines: string[] = doc.splitTextToSize(text, textWidth - indent)
    const lineHeight = size * LINE
    lines.forEach((line, i) => {
      if (y + lineHeight > pageHeight - MARGIN - 20) {
        doc.addPage()
        y = MARGIN
      }
      if (i === 0 && opts.marker) doc.text(opts.marker, MARGIN + 3, y + size)
      doc.text(line, MARGIN + indent, y + size)
      y += lineHeight
    })
    y += opts.gapAfter ?? size * 0.6
  }

  function bullet(text: string) {
    paragraph(text, { indent: 14, gapAfter: 4, marker: '•' })
  }

  function heading(text: string) {
    y += 6
    paragraph(text, { size: 12.5, bold: true, gapAfter: 4 })
  }

  // Title block
  paragraph(`${APP_INFO.title} – Results`, { size: 20, bold: true, gapAfter: 8 })
  paragraph(`Exam completed: ${formatDateTime(completedAt)}`, { gapAfter: 2 })
  paragraph(`Exam version: ${APP_INFO.version} (${PLATE_COUNT} plates)`, { gapAfter: 14 })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(BODY_SIZE)
  doc.text('Name:', MARGIN, y + BODY_SIZE)
  doc.setDrawColor(...MUTED)
  doc.setLineWidth(0.5)
  doc.line(MARGIN + 36, y + BODY_SIZE + 2, MARGIN + 300, y + BODY_SIZE + 2)
  y += BODY_SIZE * LINE + 14

  // Results table: the same columns as on screen.
  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN },
    head: [['Plate Type', 'Total Plates', 'Answers Consistent with Normal Vision', 'Answers Consistent with Abnormal Vision', 'Average Time per Plate (seconds)']],
    body: rows.map((r) => [
      r.label,
      String(r.total),
      String(r.normal),
      r.flagged ? `${r.abnormal}${FLAG_MARK}` : String(r.abnormal),
      r.slow ? `${formatSeconds(r.averageSeconds)}${FLAG_MARK}` : formatSeconds(r.averageSeconds),
    ]),
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 9.5, textColor: DARK, lineColor: [170, 170, 170], lineWidth: 0.5, cellPadding: 6, valign: 'middle' },
    headStyles: { fillColor: HEAD_GREY, textColor: DARK, fontStyle: 'bold', halign: 'center' },
    columnStyles: {
      0: { cellWidth: 170, fontStyle: 'bold' },
      1: { halign: 'center' },
      2: { halign: 'center' },
      3: { halign: 'center' },
      4: { halign: 'center' },
    },
    didParseCell: (data) => {
      if (data.section !== 'body') return
      const r = rows[data.row.index]
      if ((data.column.index === 3 && r.flagged) || (data.column.index === 4 && r.slow)) {
        data.cell.styles.fillColor = ORANGE
        data.cell.styles.fontStyle = 'bold'
      }
    },
  })
  // The plugin records the table it drew here; its typings don't declare it.
  y = ((doc as jsPDF & { lastAutoTable?: Table }).lastAutoTable?.finalY ?? y) + 8
  if (anyFlag) {
    paragraph(`Numbers shaded orange and marked with${FLAG_MARK} are outside the normal range.`, { size: 9, color: MUTED, gapAfter: 4 })
  }

  // Interpretation: the same text the results dialog shows.
  heading('Interpretation')
  paragraph(headline, { bold: true })
  for (const f of findings) bullet(f.text)
  if (findings.length > 0) y += 4
  if (anySlow) {
    paragraph(
      `An average time marked as outside the normal range is ${SLOW_FACTOR} times or more the average time for the plates everyone can see. Taking much longer on one type of plate can mean those plates were harder to see, even where the answers were right.`,
    )
  }
  if (unreliable && findings.length > 1) {
    paragraph('Because some control plates were missed, consider taking the exam again before relying on these results.')
  }
  paragraph(RESULTS_DISCLAIMER, { size: 9.5, color: MUTED })

  // How the exam is scored, so a professional can check the findings.
  heading('Notes for the eye-care professional')
  paragraph(
    `The exam shows ${PLATE_COUNT} pseudoisochromatic plates of colored dots, each with a two-digit number. The plates are generated in the browser for each exam, from random numbers and colors, with the color mathematics of Viénot, Brettel and Mollon (reference below). The first 3 plates are always plates everyone can see; the rest are in random order. A detection plate superimposes two numbers: one that stands out with normal color vision, and one whose colors are chosen to stand out instead with the deficiency being tested. Any answer other than the number seen with normal color vision, including "I cannot see a number", counts as consistent with abnormal vision.`,
  )
  for (const k of KIND_ORDER) {
    const info = PLATE_KINDS[k]
    bullet(`${info.label}: ${info.count} plates. ${describeKind(k)} Flagged when more than ${info.flagAbove} ${info.flagAbove === 1 ? 'answer is' : 'answers are'} consistent with abnormal vision.`)
  }
  y += 4
  paragraph(
    `Average time is the mean time, in seconds, from showing each plate to the answer, with time spent in other windows or dialogs left out. An average is flagged when it is ${SLOW_FACTOR} times or more the average for the plates everyone can see.`,
  )
  paragraph(
    'The colors are calculated for a typical (sRGB) monitor. Displays that are not color-accurate, night-light or blue-light filters, and room lighting can all change the results, and the exam cannot measure how strong a deficiency is.',
  )
  paragraph(`Reference: ${PAPER_CITATION}`, { size: 9.5, color: MUTED })

  // Footer on every page
  const pages = doc.getNumberOfPages()
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...MUTED)
    doc.text(`${APP_INFO.title} ${APP_INFO.version} · ${APP_INFO.copyright} · ${APP_INFO.sourceUrl}`, MARGIN, pageHeight - MARGIN / 2)
    doc.text(`Page ${p} of ${pages}`, pageWidth - MARGIN, pageHeight - MARGIN / 2, { align: 'right' })
  }

  return doc
}

function describeKind(k: (typeof KIND_ORDER)[number]): string {
  switch (k) {
    case 'controlAll':
      return 'A number everyone should see; a miss usually means a typing slip.'
    case 'controlNone':
      return 'No number can be seen; entering one suggests guessing.'
    case 'deutan':
      return 'Tests for deuteranopia and deuteranomaly (medium-wavelength, green, cones).'
    case 'protan':
      return 'Tests for protanopia and protanomaly (long-wavelength, red, cones).'
    case 'tritan':
      return 'Tests for tritanopia (short-wavelength, blue, cones).'
  }
}

function isoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function formatDateTime(d: Date): string {
  return d.toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })
}
