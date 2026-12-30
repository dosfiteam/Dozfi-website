// Render locally so invoice data and private links never leave the page.
// Canvas keeps Unicode names and descriptions independent of PDF base fonts.
async function downloadInvoice(i) {
  const canvas = document.createElement('canvas');
  canvas.width = 1224; canvas.height = 1584;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  const pages = [];
  let y;
  function startPage() {
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 612, 792);
    ctx.fillStyle = '#5141cf'; ctx.font = 'bold 15px sans-serif';
    ctx.fillText('INVOICE', 44, 50);
    ctx.fillText(String(i.number), 132, 50, 305);
    ctx.font = '12px sans-serif'; ctx.fillText('Page ' + (pages.length + 1), 514, 50);
    y = 86;
  }
  async function finishPage() {
    const image = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .94));
    if (!image) throw Error('Image unavailable');
    pages.push(image);
  }
  async function row(left, right = '', bold = false) {
    const font = (bold ? 'bold ' : '') + '13px sans-serif';
    ctx.font = font;
    const lines = [];
    for (const paragraph of String(left).split('\n')) {
      let line = '';
      for (const ch of paragraph) {
        if (ctx.measureText(line + ch).width > (right ? 345 : 520)) {
          lines.push(line); line = '';
        }
        line += ch;
      }
      lines.push(line);
    }
    for (let j = 0; j < lines.length; j++) {
      if (y > 744) { await finishPage(); startPage(); }
      ctx.font = font; ctx.fillStyle = '#211e35';
      ctx.fillText(lines[j], 44, y);
      if (!j && right) {
        ctx.textAlign = 'right'; ctx.fillText(right, 568, y, 165); ctx.textAlign = 'left';
      }
      y += 18;
    }
    y += 7;
  }
  startPage();
  await row(i.business, '', true);
  if (i.brand?.address) await row(i.brand.address);
  await row('Issued ' + (i.issuedOn || '') + (i.dueOn ? '   Due ' + i.dueOn : ''));
  for (const line of i.lines) await row(line.description + (line.quantity > 1 ? ' × ' + line.quantity : ''), money(line.amount));
  const t = i.totals;
  if (t.tax) await row('Tax', money(t.tax));
  await row('Total', money(t.total), true);
  if (t.paid) await row('Paid', money(t.paid));
  if (t.processing) await row('Being processed', money(t.processing));
  await row(t.balance ? 'Amount due' : 'Paid in full', money(t.balance), true);
  for (const x of i.installments || []) await row('Installment ' + x.dueOn + ' · ' + String(x.status).replaceAll('_',' ') + (x.paid ? ' · paid ' + money(x.paid) : ''), money(x.amount));
  for (const r of i.receipts || []) await row('Receipt ' + String(r.date || '').slice(0,10) + ' · ' + r.method + (r.test ? ' (test)' : '') + (r.refunded ? ' · refunded ' + money(r.refunded) : ''), money(r.amount));
  if (i.brand?.footer) await row(i.brand.footer);
  await finishPage();

  // PDF objects use byte offsets. Only ASCII markup and binary JPEG streams
  // enter the document; all invoice text was drawn above.
  const parts = [], offsets = [];
  let bytes = 0;
  function add(data) { parts.push(data); bytes += typeof data === 'string' ? data.length : data.size; }
  function object(id, ...chunks) {
    offsets.push(bytes); add(id + ' 0 obj\n'); chunks.forEach(add); add('\nendobj\n');
  }
  add('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map((_, j) => (3 + j * 3) + ' 0 R').join(' ') + '] >>');
  pages.forEach((image, j) => {
    const n = 3 + j * 3;
    object(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Im ${n+1} 0 R >> >> /Contents ${n+2} 0 R >>`);
    object(n+1, `<< /Type /XObject /Subtype /Image /Width 1224 /Height 1584 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.size} >>\nstream\n`, image, '\nendstream');
    const draw = 'q 612 0 0 792 0 0 cm /Im Do Q';
    object(n+2, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
  });
  const xref = bytes;
  add('xref\n0 ' + (offsets.length+1) + '\n0000000000 65535 f \n');
  offsets.forEach(pos => add(String(pos).padStart(10, '0') + ' 00000 n \n'));
  add(`trailer\n<< /Size ${offsets.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(parts, {type:'application/pdf'}));
  a.download = 'Invoice-' + String(i.number).replace(/[^a-zA-Z0-9_-]/g, '_') + '.pdf';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
