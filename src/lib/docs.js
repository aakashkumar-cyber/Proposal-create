import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { AlignmentType, BorderStyle, Document, ExternalHyperlink, HeadingLevel, ImageRun, Packer, Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType } from 'docx'
import { saveAs } from 'file-saver'
import logoUrl from '../assets/idcube-logo.png?inline'
import logoDark from '../assets/idcube-logo-dark.png?inline'
import { DOC_TYPES, SITE_URL, consolidated, inr, lineNet, totals } from './core'

const LOGO_RATIO = 744 / 261 // width / height of the logo image
const logoBytes = () => Uint8Array.from(atob(logoUrl.split(',')[1]), c => c.charCodeAt(0))

const NAVY = [11, 27, 58]
const TEAL = [0, 168, 150]

export function docModel(q, type) {
  const t = DOC_TYPES[type]
  const T = totals(q)
  const partyLabel = q.org === 'idcube' ? 'System Integrator' : 'Customer'
  const meta = [
    ['Reference', q.ref], ['Date', new Date(q.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })],
    [partyLabel, q.party], ['Project', q.project || '-'],
    ['Solution', q.mode === 'multi' ? 'Cloud access control - Multi-facility' : 'Cloud access control - Single facility'],
    ['Prepared by', q.ownerName],
  ]
  const sortLines = ls => [...ls].sort((a, b) => (a.type === b.type ? 0 : a.type === 'Hardware' ? -1 : 1))
  const sections = q.facilities.map((f, i) => ({
    name: q.mode === 'multi' ? `${i + 1}. ${f.name || 'Facility ' + (i + 1)}` : f.name || '',
    lines: sortLines(f.lines),
    subtotal: T.facs[i].subtotal,
  }))
  return { ...t, title: t.label, ref: q.ref, meta, sections, T, q, summary: consolidated(q), partyLabel }
}

const heads = m => (m.prices ? ['#', 'Item', 'Type', 'Qty', 'UoM', 'Unit price', 'Disc.', 'Amount'] : ['#', 'Item', 'Type', 'Qty', 'UoM'])
const pct = d => (d ? d + '%' : '-')
export const rowsOf = (m, lines, pdf) =>
  lines.map((l, i) => (m.prices
    ? [i + 1, l.name, l.type, l.qty, l.uom || '-', inr(l.price, pdf), pct(l.discount), inr(lineNet(l), pdf)]
    : [i + 1, l.name, l.type, l.qty, l.uom || '-']))
export const tableHeads = heads

export function totalsRows(m, pdf) {
  const { T, q } = m
  const r = []
  if (T.itemDiscount > 0.004) r.push(['List total', inr(T.gross, pdf)], ['Item discounts', '- ' + inr(T.itemDiscount, pdf)])
  r.push([T.itemDiscount > 0.004 ? 'Net total' : 'Sub-total', inr(T.subtotal, pdf)])
  if (q.discount) r.push([`Additional discount (${q.discount}%)`, '- ' + inr(T.discount, pdf)])
  r.push([`GST (${q.gst}%)`, inr(T.gst, pdf)], ['Grand total', inr(T.total, pdf)])
  return r
}

export function makePdf(m) {
  const d = new jsPDF({ unit: 'pt', format: 'a4' })
  const W = d.internal.pageSize.getWidth()
  const H = d.internal.pageSize.getHeight()
  d.setFillColor(...NAVY); d.rect(0, 0, W, 78, 'F')
  d.setFillColor(...TEAL); d.rect(0, 78, W, 4, 'F')
  const lh = 44, lw = lh * LOGO_RATIO
  d.addImage(logoDark, 'PNG', 40, 17, lw, lh)
  d.link(40, 17, lw, lh, { url: SITE_URL })
  d.setTextColor(255); d.setFont('helvetica', 'normal'); d.setFontSize(9); d.text('Cloud Based Access Control', 40 + lw + 18, 49)
  d.setFontSize(18); d.setFont('helvetica', 'bold'); d.text(m.title.toUpperCase(), W - 40, 48, { align: 'right' })
  let y = 108
  d.setTextColor(40)
  autoTable(d, {
    startY: y, theme: 'plain', body: m.meta.map(([k, v]) => [k, String(v)]),
    styles: { fontSize: 10, cellPadding: 3 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 100, textColor: NAVY } },
    margin: { left: 40, right: 40 },
  })
  y = d.lastAutoTable.finalY + 14
  const cs = m.prices
    ? { 0: { cellWidth: 22 }, 2: { cellWidth: 50 }, 3: { halign: 'center', cellWidth: 28 }, 4: { cellWidth: 62 }, 5: { halign: 'right', cellWidth: 60 }, 6: { halign: 'right', cellWidth: 36 }, 7: { halign: 'right', cellWidth: 68 } }
    : { 0: { cellWidth: 30 }, 2: { cellWidth: 70 }, 3: { halign: 'center', cellWidth: 44 }, 4: { cellWidth: 100 } }
  m.sections.forEach(s => {
    if (s.name) { d.setFont('helvetica', 'bold'); d.setFontSize(12); d.setTextColor(...NAVY); d.text(s.name, 40, y + 4); y += 10 }
    autoTable(d, {
      startY: y + 2, head: [heads(m)], body: rowsOf(m, s.lines, true),
      headStyles: { fillColor: NAVY }, alternateRowStyles: { fillColor: [243, 247, 252] },
      styles: { fontSize: 9, cellPadding: 5 }, columnStyles: cs, margin: { left: 40, right: 40 },
    })
    y = d.lastAutoTable.finalY + 8
    if (m.prices && m.sections.length > 1) {
      d.setFont('helvetica', 'bold'); d.setFontSize(10); d.setTextColor(40)
      d.text(`Facility sub-total: ${inr(s.subtotal, true)}`, W - 40, y + 8, { align: 'right' }); y += 24
    } else y += 8
  })
  if (m.sections.length > 1 && !m.prices) {
    d.setFont('helvetica', 'bold'); d.setFontSize(12); d.setTextColor(...NAVY); d.text('Consolidated quantities (all facilities)', 40, y + 4)
    autoTable(d, {
      startY: y + 12, head: [['#', 'Item', 'Type', 'Qty', 'UoM']], body: rowsOf(m, m.summary, true),
      headStyles: { fillColor: TEAL }, styles: { fontSize: 9, cellPadding: 5 }, columnStyles: cs, margin: { left: 40, right: 40 },
    })
    y = d.lastAutoTable.finalY + 14
  }
  if (m.prices) {
    autoTable(d, {
      startY: y, theme: 'plain', body: totalsRows(m, true), tableWidth: 240, margin: { left: W - 40 - 240 },
      styles: { fontSize: 10, cellPadding: 4, halign: 'right' }, columnStyles: { 0: { halign: 'left', fontStyle: 'bold' } },
      didParseCell: h => { if (h.row.index === h.table.body.length - 1) { h.cell.styles.fillColor = NAVY; h.cell.styles.textColor = 255; h.cell.styles.fontStyle = 'bold' } },
    })
    y = d.lastAutoTable.finalY + 20
  }
  if (m.terms) {
    if (y > H - 160) { d.addPage(); y = 50 }
    d.setFont('helvetica', 'bold'); d.setFontSize(13); d.setTextColor(...NAVY); d.text('Terms & Conditions', 40, y)
    autoTable(d, {
      startY: y + 8, theme: 'plain', body: m.q.terms.map((t, i) => [i + 1 + '.', t]),
      styles: { fontSize: 9.5, cellPadding: 3 }, columnStyles: { 0: { cellWidth: 20 } }, margin: { left: 40, right: 40 },
    })
  }
  const n = d.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    d.setPage(i); d.setFontSize(8); d.setTextColor(120); d.setFont('helvetica', 'normal')
    d.text(`${m.ref}  |  IDCUBE Cloud Access Control  |  Page ${i} of ${n}`, W / 2, H - 20, { align: 'center' })
  }
  return d
}

export const fileName = (m, ext) => `${m.title.replace(/\s+/g, '-')}_${m.ref}.${ext}`
export const downloadPdf = m => makePdf(m).save(fileName(m, 'pdf'))
export const pdfBlob = m => makePdf(m).output('blob')

// ---------------- Word ----------------
const cell = (text, o = {}) =>
  new TableCell({
    shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill, color: 'auto' } : undefined,
    margins: { top: 60, bottom: 60, left: 80, right: 80 },
    width: o.w ? { size: o.w, type: WidthType.PERCENTAGE } : undefined,
    children: [new Paragraph({ alignment: o.right ? AlignmentType.RIGHT : o.center ? AlignmentType.CENTER : AlignmentType.LEFT,
      children: [new TextRun({ text: String(text), bold: o.bold, color: o.color, size: 18 })] })],
  })

function wordTable(m, lines, head) {
  const widths = m.prices ? [4, 29, 10, 6, 14, 13, 9, 15] : [6, 50, 14, 10, 20]
  const right = i => m.prices && i >= 5
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({ tableHeader: true, children: head.map((h, i) => cell(h, { fill: '0B1B3A', color: 'FFFFFF', bold: true, w: widths[i], right: right(i) })) }),
      ...rowsOf(m, lines, false).map((r, ri) => new TableRow({
        children: r.map((c, i) => cell(c, { w: widths[i], right: right(i), center: i === 3, fill: ri % 2 ? 'F3F7FC' : undefined })),
      })),
    ],
  })
}

export async function downloadDocx(m) {
  const kids = [
    new Paragraph({ children: [new ExternalHyperlink({ link: SITE_URL, children: [new ImageRun({ type: 'png', data: logoBytes(), transformation: { width: 150, height: Math.round(150 / LOGO_RATIO) }, altText: { name: 'IDCUBE', title: 'IDCUBE', description: 'IDCUBE logo' } })] })] }),
    new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: 'Cloud Based Access Control', color: '00A896', size: 22 })] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { after: 160 }, children: [new TextRun({ text: m.title.toUpperCase(), color: '0B1B3A' })] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }, insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE } },
      rows: m.meta.map(([k, v]) => new TableRow({ children: [cell(k, { bold: true, w: 25, color: '0B1B3A' }), cell(v, { w: 75 })] })),
    }),
    new Paragraph({ text: '' }),
  ]
  m.sections.forEach(s => {
    if (s.name) kids.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: s.name, color: '0B1B3A' })] }))
    kids.push(wordTable(m, s.lines, heads(m)))
    if (m.prices && m.sections.length > 1) kids.push(new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { before: 80, after: 160 }, children: [new TextRun({ text: `Facility sub-total: ${inr(s.subtotal)}`, bold: true })] }))
    else kids.push(new Paragraph({ text: '' }))
  })
  if (!m.prices && m.sections.length > 1) {
    kids.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: 'Consolidated quantities (all facilities)', color: '0B1B3A' })] }))
    kids.push(wordTable(m, m.summary, heads(m)))
  }
  if (m.prices) {
    totalsRows(m, false).forEach((r, i, a) => kids.push(new Paragraph({
      alignment: AlignmentType.RIGHT,
      children: [new TextRun({ text: `${r[0]}:  ${r[1]}`, bold: i === a.length - 1, size: i === a.length - 1 ? 26 : 20, color: i === a.length - 1 ? '00A896' : undefined })],
    })))
  }
  if (m.terms) {
    kids.push(new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 300 }, children: [new TextRun({ text: 'Terms & Conditions', color: '0B1B3A' })] }))
    m.q.terms.forEach((t, i) => kids.push(new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: `${i + 1}. ${t}`, size: 20 })] })))
  }
  const blob = await Packer.toBlob(new Document({ sections: [{ children: kids }] }))
  saveAs(blob, fileName(m, 'docx'))
}
