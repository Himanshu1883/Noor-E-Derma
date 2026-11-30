import { readFile } from "node:fs/promises"
import path from "node:path"
import { PDFDocument, RGB, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib"
import type { InvoicePayload } from "@/lib/commerce/invoice"

const PAGE = { w: 595.28, h: 841.89 }
const MARGIN = 42
const GOLD = rgb(0.722, 0.525, 0.043)
const INK = rgb(0.18, 0.133, 0.063)
const MUTED = rgb(0.42, 0.35, 0.24)
const RULE = rgb(0.89, 0.82, 0.68)
const IVORY = rgb(0.988, 0.941, 0.847)
const GREEN = rgb(0.22, 0.45, 0.28)

function money(value: number) {
  return `INR ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(value))}`
}

function dateLabel(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso))
}

function paymentLabel(invoice: InvoicePayload) {
  if (invoice.paymentMethod === "cod") return "Cash on Delivery"
  return "Paid online (Razorpay)"
}

function wrap(font: PDFFont, text: string, size: number, maxWidth: number) {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ""
  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (font.widthOfTextAtSize(next, size) <= maxWidth) current = next
    else {
      if (current) lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines.length ? lines : [""]
}

function text(
  page: PDFPage,
  font: PDFFont,
  value: string,
  x: number,
  y: number,
  size: number,
  color: RGB = INK,
) {
  page.drawText(value, { x, y, size, font, color })
}

async function embedAssetPng(doc: PDFDocument, file: string) {
  const roots = [path.join(process.cwd(), "public", "assets", file), path.join(process.cwd(), "public", file)]
  for (const filePath of roots) {
    try {
      return await doc.embedPng(await readFile(filePath))
    } catch {
      /* try next */
    }
  }
  return null
}

export async function renderInvoicePdf(invoice: InvoicePayload) {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const italic = await doc.embedFont(StandardFonts.HelveticaOblique)

  let page = doc.addPage([PAGE.w, PAGE.h])
  let y = PAGE.h - MARGIN

  const headerTop = y
  const markH = 44
  let markW = 0
  const mark =
    (await embedAssetPng(doc, "logo-nd-mark.png")) ??
    (await embedAssetPng(doc, "logo-nd.png")) ??
    (await embedAssetPng(doc, "favicon.png"))
  if (mark) {
    markW = Math.min(58, (mark.width / mark.height) * markH)
    page.drawImage(mark, { x: MARGIN, y: headerTop - markH, width: markW, height: markH })
  }

  const invoiceSize = 18
  const invoiceW = bold.widthOfTextAtSize("INVOICE", invoiceSize)
  const invoiceX = PAGE.w - MARGIN - invoiceW
  const name = invoice.seller.storeName
  const nameX = MARGIN + (markW ? markW + 12 : 0)
  let nameSize = 13
  while (nameSize > 9 && nameX + bold.widthOfTextAtSize(name, nameSize) > invoiceX - 16) {
    nameSize -= 1
  }
  if (nameX + bold.widthOfTextAtSize(name, nameSize) <= invoiceX - 16) {
    text(page, bold, name, nameX, headerTop - markH / 2 - nameSize * 0.32, nameSize, GOLD)
  }
  text(page, bold, "INVOICE", invoiceX, headerTop - 16, invoiceSize, GOLD)

  y = headerTop - markH - 14
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE.w - MARGIN, y }, thickness: 1.2, color: GOLD })
  y -= 18

  const meta = [
    ["Invoice no.", invoice.invoiceNumber],
    ["Order no.", invoice.orderNumber],
    ["Invoice date", dateLabel(invoice.issuedAt)],
    ["Order date", dateLabel(invoice.orderDate)],
    ["Status", invoice.refunded ? "Refunded" : invoice.cancelled ? "Cancelled" : invoice.status.replace(/_/g, " ")],
  ]
  let mx = PAGE.w - MARGIN - 210
  let my = y
  for (const [label, value] of meta) {
    text(page, font, label, mx, my, 8, MUTED)
    text(page, bold, value, mx + 72, my, 9, INK)
    my -= 13
  }

  text(page, bold, "From", MARGIN, y, 8, GOLD)
  y -= 13
  const sellerLines = [
    invoice.seller.legalName,
    invoice.seller.address,
    invoice.seller.email,
    invoice.seller.phone,
    invoice.seller.gst ? `GSTIN ${invoice.seller.gst}` : "",
  ].filter(Boolean)
  for (const line of sellerLines) {
    text(page, font, line, MARGIN, y, 9, INK)
    y -= 12
  }

  y = Math.min(y, my) - 10
  text(page, bold, "Bill / ship to", MARGIN, y, 8, GOLD)
  y -= 13
  const bill = invoice.billTo
  const billLines = [
    bill.name,
    bill.line1,
    bill.line2,
    [bill.city, bill.state, bill.pincode].filter(Boolean).join(", "),
    bill.country,
    bill.phone,
    bill.email,
  ].filter(Boolean)
  for (const line of billLines) {
    text(page, font, line, MARGIN, y, 9, INK)
    y -= 12
  }

  y -= 10
  const cols = [
    { key: "sku", label: "SKU", x: MARGIN, w: 70 },
    { key: "name", label: "Description", x: MARGIN + 70, w: 168 },
    { key: "qty", label: "Qty", x: MARGIN + 238, w: 32 },
    { key: "unit", label: "Unit price", x: MARGIN + 270, w: 72 },
    { key: "disc", label: "Discount", x: MARGIN + 342, w: 72 },
    { key: "amt", label: "Amount", x: MARGIN + 414, w: 96 },
  ] as const

  page.drawRectangle({
    x: MARGIN,
    y: y - 16,
    width: PAGE.w - MARGIN * 2,
    height: 20,
    color: IVORY,
  })
  for (const col of cols) {
    const labelX = col.key === "qty" || col.key === "unit" || col.key === "disc" || col.key === "amt"
      ? col.x + col.w - bold.widthOfTextAtSize(col.label, 8)
      : col.x + 4
    text(page, bold, col.label, labelX, y - 10, 8, MUTED)
  }
  y -= 28

  const ensureSpace = (need: number) => {
    if (y - need > 72) return
    page = doc.addPage([PAGE.w, PAGE.h])
    y = PAGE.h - MARGIN
  }

  for (const line of invoice.lines) {
    const nameLines = wrap(font, line.name, 9, 164)
    const rowH = Math.max(18, nameLines.length * 11 + 8)
    ensureSpace(rowH + 8)
    page.drawLine({
      start: { x: MARGIN, y: y + 12 },
      end: { x: PAGE.w - MARGIN, y: y + 12 },
      thickness: 0.4,
      color: RULE,
    })
    const baseline = y
    text(page, font, line.sku.slice(0, 14), cols[0].x + 4, baseline, 8, MUTED)
    nameLines.forEach((row, i) => text(page, font, row, cols[1].x + 4, baseline - i * 11, 9, INK))
    const right = (value: string, col: (typeof cols)[number]) =>
      text(page, font, value, col.x + col.w - font.widthOfTextAtSize(value, 9), baseline, 9, INK)
    right(String(line.quantity), cols[2])
    right(money(line.unitPrice), cols[3])
    right(line.lineDiscount > 0 ? `-${money(line.lineDiscount)}` : "—", cols[4])
    right(money(line.lineNet), cols[5])
    y -= rowH
  }

  y -= 8
  page.drawLine({ start: { x: MARGIN, y: y + 14 }, end: { x: PAGE.w - MARGIN, y: y + 14 }, thickness: 1, color: GOLD })
  y -= 4

  const totals: { label: string; value: string; strong?: boolean; color?: RGB }[] = [
    { label: "Subtotal", value: money(invoice.subtotal) },
  ]
  if (invoice.discount > 0) {
    const coupon = invoice.couponCode ? `Coupon ${invoice.couponCode}` : "Discount"
    totals.push({ label: coupon, value: `-${money(invoice.discount)}`, color: GREEN })
  } else {
    totals.push({ label: "Discount", value: "INR 0" })
  }
  totals.push({
    label: invoice.shippingFee > 0 ? "Shipping" : "Shipping",
    value: invoice.shippingFee > 0 ? money(invoice.shippingFee) : "Free",
  })
  if (invoice.tax > 0) {
    totals.push({
      label: invoice.taxPercent ? `Tax (${invoice.taxPercent}%)` : "Tax",
      value: money(invoice.tax),
    })
  }
  totals.push({ label: "Total", value: money(invoice.total), strong: true })
  if (invoice.amountDue > 0) totals.push({ label: "Amount due", value: money(invoice.amountDue), strong: true })
  else if (invoice.amountPaid > 0) totals.push({ label: "Amount paid", value: money(invoice.amountPaid), color: GREEN })

  ensureSpace(totals.length * 16 + 90)
  const boxX = PAGE.w - MARGIN - 220
  for (const row of totals) {
    const f = row.strong ? bold : font
    const size = row.strong ? 11 : 9
    text(page, font, row.label, boxX, y, 9, MUTED)
    text(page, f, row.value, PAGE.w - MARGIN - f.widthOfTextAtSize(row.value, size), y, size, row.color ?? INK)
    y -= row.strong ? 16 : 14
  }

  y -= 10
  text(page, bold, "Payment", MARGIN, y, 8, GOLD)
  y -= 13
  text(page, font, paymentLabel(invoice), MARGIN, y, 9, INK)
  y -= 12
  text(page, font, `Payment status: ${invoice.paymentStatus}`, MARGIN, y, 9, INK)
  y -= 12
  if (invoice.paymentId) {
    text(page, font, `Razorpay payment ID: ${invoice.paymentId}`, MARGIN, y, 8, MUTED)
    y -= 12
  }
  if (invoice.paymentMethod === "cod" && invoice.amountDue > 0) {
    text(page, italic, "Please keep the invoice amount ready for the courier.", MARGIN, y, 8, MUTED)
    y -= 12
  }

  if (invoice.tax <= 0) {
    y -= 6
    text(page, italic, "Prices are inclusive of all applicable taxes.", MARGIN, y, 8, MUTED)
    y -= 12
  }

  y -= 8
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE.w - MARGIN, y }, thickness: 0.6, color: RULE })
  y -= 16
  const footer = wrap(
    font,
    invoice.notes || "This is a computer-generated invoice and does not require a signature.",
    8,
    PAGE.w - MARGIN * 2,
  )
  for (const line of footer) {
    text(page, font, line, MARGIN, y, 8, MUTED)
    y -= 11
  }
  text(
    page,
    font,
    "Computer-generated tax invoice / sale invoice for NOOR E DERMA. www.noorederma.com",
    MARGIN,
    36,
    7,
    MUTED,
  )

  doc.setTitle(`${invoice.invoiceNumber} — ${invoice.seller.storeName}`)
  doc.setAuthor(invoice.seller.legalName)
  doc.setSubject(`Invoice for order ${invoice.orderNumber}`)
  doc.setCreator("NOOR E DERMA")
  return doc.save()
}
