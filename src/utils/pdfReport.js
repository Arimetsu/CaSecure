export function drawReportHeader(doc, { title, subtitle, generatedAt, accent = [53, 109, 243] }) {
  const pageWidth = doc.internal.pageSize.getWidth()

  doc.setFillColor(accent[0], accent[1], accent[2])
  doc.roundedRect(24, 20, pageWidth - 48, 58, 12, 12, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(21)
  doc.text(title, 40, 46)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.text(subtitle, 40, 63)

  doc.setTextColor(219, 234, 254)
  doc.setFontSize(10)
  doc.text(`Generated: ${generatedAt}`, pageWidth - 38, 63, { align: 'right' })

  doc.setTextColor(15, 23, 42)
}

export function drawStatCard(doc, { x, y, w, h, label, value, fill = [255, 255, 255], accent = [53, 109, 243] }) {
  doc.setFillColor(fill[0], fill[1], fill[2])
  doc.setDrawColor(215, 226, 239)
  doc.roundedRect(x, y, w, h, 10, 10, 'FD')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(accent[0], accent[1], accent[2])
  doc.text(String(label).toUpperCase(), x + 12, y + 16)

  doc.setFontSize(20)
  doc.setTextColor(15, 23, 42)
  doc.text(String(value), x + 12, y + 40)
}

export function drawSectionTitle(doc, { title, x, y, accent = [53, 109, 243] }) {
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(accent[0], accent[1], accent[2])
  doc.text(title, x, y)
  doc.setDrawColor(215, 226, 239)
  doc.line(x, y + 4, x + 680, y + 4)
}

export function drawKpiLine(doc, { x, y, label, value, labelWidth = 58 }) {
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(15, 23, 42)
  doc.text(`${label}:`, x, y)

  doc.setFont('helvetica', 'normal')
  doc.setTextColor(100, 116, 139)
  doc.text(String(value), x + labelWidth, y)
}

export function drawRow(doc, { x, y, width, height = 28, left, right, fill = [248, 250, 252] }) {
  doc.setFillColor(fill[0], fill[1], fill[2])
  doc.setDrawColor(219, 226, 241)
  doc.roundedRect(x, y, width, height, 8, 8, 'FD')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(15, 23, 42)
  doc.text(String(left), x + 12, y + 18)

  doc.setFont('helvetica', 'normal')
  doc.setTextColor(100, 116, 139)
  doc.text(String(right), x + width - 12, y + 18, { align: 'right' })
}
