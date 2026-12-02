// Inventory export for the admin Products page: in-stock products only,
// as CSV or PDF (with product thumbnails), built entirely in the browser.

const qtyOf = (p) => (p.variants || []).reduce((n, v) => n + (Number(v.stock) || 0), 0)

const variantText = (p) =>
  (p.variants || [])
    .filter((v) => Number(v.stock) > 0)
    .map((v) => `${[v.size, v.flavour].filter(Boolean).join(' ') || v.sku || 'Default'}: ${Number(v.stock)}`)
    .join(', ')

export function inStockRows(products = []) {
  return products
    .map((p) => ({
      name: p.name || '',
      category: p.category?.name || p.category || '',
      image: p.images?.[0] || '',
      variants: variantText(p),
      qty: qtyOf(p),
    }))
    .filter((r) => r.qty > 0)
    .sort((a, b) => a.name.localeCompare(b.name))
}

const today = () => new Date().toISOString().slice(0, 10)
const fileName = (ext) => `AnimalVeda-Inventory-${today()}.${ext}`

function download(blob, name) {
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const csvCell = (v) => {
  const s = String(v ?? '')
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function exportInventoryCSV(products) {
  const rows = inStockRows(products)
  const total = rows.reduce((n, r) => n + r.qty, 0)
  const lines = [
    ['#', 'Product name', 'Image URL', 'Available quantity', 'Stock by variant'],
    ...rows.map((r, i) => [i + 1, r.name, r.image, r.qty, r.variants]),
    [],
    ['', 'Total', '', total, `${rows.length} products in stock`],
  ].map((l) => l.map(csvCell).join(','))
  // BOM so Excel opens the file as UTF-8 (₹, accented names, etc.)
  download(new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), fileName('csv'))
  return rows.length
}

// Loads a product image into a small square JPEG (white background) for the PDF.
function thumb(src, size = 96) {
  return new Promise((resolve) => {
    if (!src) return resolve(null)
    const img = new Image()
    img.crossOrigin = 'anonymous'
    const done = (v) => { clearTimeout(t); resolve(v) }
    const t = setTimeout(() => done(null), 10000)
    img.onload = () => {
      try {
        const c = document.createElement('canvas')
        c.width = c.height = size
        const ctx = c.getContext('2d')
        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, size, size)
        const k = Math.min(size / img.naturalWidth, size / img.naturalHeight)
        const w = img.naturalWidth * k
        const h = img.naturalHeight * k
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h)
        done(c.toDataURL('image/jpeg', 0.85))
      } catch {
        done(null)
      }
    }
    img.onerror = () => done(null)
    img.src = src
  })
}

export async function exportInventoryPDF(products) {
  const rows = inStockRows(products)
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const thumbs = await Promise.all(rows.map((r) => thumb(r.image)))
  const total = rows.reduce((n, r) => n + r.qty, 0)

  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const pageW = doc.internal.pageSize.getWidth()
  const generated = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

  doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(25, 27, 31)
  doc.text('AnimalVeda — Inventory (in stock)', 40, 50)
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(110)
  doc.text(`Generated ${generated}  ·  ${rows.length} products  ·  ${total} units available`, 40, 68)

  const IMG = 40
  autoTable(doc, {
    startY: 84,
    margin: { left: 40, right: 40 },
    head: [['#', 'Image', 'Product name', 'Available qty']],
    body: rows.map((r, i) => [i + 1, '', { content: r.name + (r.variants ? `\n${r.variants}` : '') }, r.qty]),
    foot: [['', '', 'Total', total]],
    showFoot: 'lastPage',
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 9.5, cellPadding: 6, valign: 'middle', lineColor: [230, 230, 230], textColor: [25, 27, 31] },
    headStyles: { fillColor: [255, 90, 36], textColor: 255, fontStyle: 'bold' },
    footStyles: { fillColor: [245, 245, 245], textColor: [25, 27, 31], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 28, halign: 'center' },
      1: { cellWidth: IMG + 12, minCellHeight: IMG + 12 },
      3: { cellWidth: 80, halign: 'right', fontStyle: 'bold' },
    },
    didParseCell: (d) => {
      if (d.section === 'foot' && d.column.index === 3) d.cell.styles.halign = 'right'
    },
    didDrawCell: (d) => {
      if (d.section !== 'body' || d.column.index !== 1) return
      const data = thumbs[d.row.index]
      if (data) doc.addImage(data, 'JPEG', d.cell.x + 6, d.cell.y + (d.cell.height - IMG) / 2, IMG, IMG)
    },
    didDrawPage: () => {
      const n = doc.internal.getNumberOfPages()
      doc.setFontSize(8).setTextColor(150)
      doc.text(`Page ${n}`, pageW - 40, doc.internal.pageSize.getHeight() - 20, { align: 'right' })
    },
  })

  doc.save(fileName('pdf'))
  return rows.length
}
