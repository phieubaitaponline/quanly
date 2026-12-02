/* Xuất báo cáo: PDF · Word (.docx) · Excel (.xlsx) – dùng chung các khối của màn hình đang xem */
'use strict';
function tieuDeBC() {
  const r = Q.report;
  return { ten: r.title, phu: (r.sub ? r.sub + ' · ' : '') + (Q.info ? 'GV ' + Q.info.ten + (Q.info.truong ? ' – ' + Q.info.truong : '') : '') + ' · Xuất ngày ' + dtstr(new Date()) };
}
function tenTep(duoi) {
  const r = Q.report;
  return (r.fileName || khongDau(r.title).replace(/[^A-Za-z0-9]+/g, '_')).replace(/_+$/, '') + '_' + iso(new Date()) + '.' + duoi;
}
function chiaMaTran(b, max) {
  const n = b.head.length - 1; if (n <= max) return [b];
  const out = [];
  for (let i = 0; i < n; i += max) out.push(Object.assign({}, b, { title: b.title + (i ? ' (tiếp)' : ''), head: [b.head[0]].concat(b.head.slice(1 + i, 1 + i + max)), rows: b.rows.map(r => [r[0]].concat(r.slice(1 + i, 1 + i + max))) }));
  return out;
}
function phang(blocks) { const o = []; blocks.forEach(b => b.t === 'grid' ? o.push.apply(o, b.items) : o.push(b)); return o; }
function chuKhoi(b) { return b.getText ? b.getText() : b.text; }
function anhBieuDo(b) { try { return b.chart ? b.chart.toBase64Image('image/png', 1) : null; } catch (e) { return null; } }
const MAU_O = { h1c: ['#cfeed5', '#0d5b1a'], h2c: ['#fff0c2', '#7a5200'], h0c: ['#f9d3d3', '#9b1c1d'], hnc: ['#f1f0f5', '#9a97a8'], b8: ['#cfeed5', '#0d5b1a'], b65: ['#d6e8fb', '#16518f'], b5: ['#fff0c2', '#7a5200'], b0: ['#f9d3d3', '#9b1c1d'] };

// ---------- PDF ----------
function pdfKhoi(b, ngang, nua) {
  if (b.t === 'brk') return '<div class="brk" data-pg="brk"></div>';
  if (b.t === 'grid') return `<div style="display:flex;gap:12px;align-items:flex-start">${b.items.map(x => `<div style="flex:1;min-width:0">${pdfKhoi(x, ngang, true)}</div>`).join('')}</div>`;
  if (b.t === 'h') return `<div data-pg="h"><h3 style="font-size:15px;margin:6px 0 2px">${esc(b.text)}</h3>${b.sub ? `<div class="psub">${esc(b.sub)}</div>` : ''}</div>`;
  if (b.t === 'kpi') return `<div class="pk" data-pg="u">${b.items.map(k => `<div><span>${esc(k[0])}</span><b>${esc(k[1])}</b></div>`).join('')}</div>`;
  if (b.t === 'chart') {
    const img = anhBieuDo(b); if (!img) return '';
    const w = nua ? '100%' : (ngang ? '760px' : '620px');
    return `<div data-pg="u"><h3>${esc(b.title || '')}</h3>${b.legend ? `<div style="font-size:9.5px;color:#555;margin-bottom:3px">${b.legend.map(l => `<span style="display:inline-block;width:8px;height:8px;background:${l[1]};margin:0 3px 0 6px"></span>${esc(l[0])}`).join('')}</div>` : ''}<img src="${img}" style="width:${w}"></div>`;
  }
  if (b.t === 'table' && b.rows.length) return `${b.title ? `<h3 data-pg="h">${esc(b.title)}</h3>` : ''}<table><thead><tr>${b.head.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr data-pg="tr">${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  if (b.t === 'matrix' && b.rows.length && b.head.length - 1 > (ngang ? 30 : 20) && !b._chia) return chiaMaTran(b, ngang ? 30 : 20).map(x => pdfKhoi(Object.assign(x, { _chia: 1 }), ngang)).join('');
  if (b.t === 'matrix' && b.rows.length) {
    const nc = b.head.length, fs = nc > 24 ? 7.5 : nc > 16 ? 8.5 : 9.5;
    return `<div data-pg="h"><h3>${esc(b.title || '')}</h3>${b.cap ? `<div class="psub">${esc(b.cap)}</div>` : ''}</div><table style="font-size:${fs}px"><thead><tr>${b.head.map(x => `<th style="padding:2px">${esc(x)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr data-pg="tr"><td style="white-space:nowrap">${esc(r[0])}</td>${r.slice(1).map(c => { const m = MAU_O[c.c] || ['#fff', '#111']; return `<td style="background:${m[0]};color:${m[1]};text-align:center;padding:2px">${esc(c.v)}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
  }
  if (b.t === 'text') return `<div data-pg="u"><h3>${esc(b.title || '')}</h3><div class="ptext">${esc(chuKhoi(b))}</div></div>`;
  return '';
}
// Tự ngắt trang: không cắt ngang khối/dòng bảng, tiêu đề luôn đi cùng nội dung sau nó, bảng sang trang lặp lại dòng tiêu đề
function chiaTrang(el, PH) {
  const top0 = el.getBoundingClientRect().top;
  $$('[data-pg]', el).forEach(it => {
    const r = it.getBoundingClientRect(), top = r.top - top0, h = r.height, cuoi = (Math.floor(top / PH) + 1) * PH;
    const loai = it.dataset.pg;
    let can = 0;
    if (loai === 'brk') { if (top % PH > 1) can = cuoi - top; }
    else { const need = h + (loai === 'h' ? 110 : 0); if (top + need > cuoi + 0.5 && need <= PH) can = cuoi - top; }
    if (can <= 0) return;
    if (loai === 'tr') {
      const sp = document.createElement('tr'); sp.innerHTML = `<td colspan="99" style="height:${can}px;border:0;padding:0;background:#fff"></td>`;
      it.parentNode.insertBefore(sp, it);
      const th = it.closest('table').querySelector('thead tr'); if (th) it.parentNode.insertBefore(th.cloneNode(true), it);
    } else { const sp = document.createElement('div'); sp.style.height = can + 'px'; it.parentNode.insertBefore(sp, it); }
  });
}
async function xuatPDF() {
  if (!Q.report || !Q.report.blocks.length) return toast('Màn hình này chưa có gì để xuất');
  toast('Đang tạo PDF…', 4000);
  await taiScript('vendor/html2pdf.min.js'); await taiScript('vendor/html2canvas.min.js');
  const t = tieuDeBC(), ngang = !!Q.report.ngang;
  const W = ngang ? 1060 : 740, PH = ngang ? W * (210 - 22) / (297 - 18) : W * (297 - 22) / (210 - 18);
  const el = document.createElement('div'); el.className = 'print-root'; el.style.width = W + 'px';
  el.innerHTML = `<div data-pg="u"><h1>${esc(t.ten)}</h1><div class="psub">${esc(t.phu)}</div></div>` + Q.report.blocks.map(b => pdfKhoi(b, ngang)).join('');
  const wrap = document.createElement('div'); wrap.className = 'print-wrap'; wrap.appendChild(el); document.body.appendChild(wrap);
  // html2canvas chỉ vẽ được phần nằm trong khung trang → đặt bản in ở góc trên trái, phía sau, che bằng lớp "Đang tạo PDF…"
  wrap.style.cssText = 'position:absolute;left:0;top:0;z-index:-1';
  const che = document.createElement('div');
  che.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#f4f2fb;display:flex;align-items:center;justify-content:center;font:600 18px system-ui;color:#4b32b8';
  che.textContent = 'Đang tạo PDF…'; document.body.appendChild(che);
  await new Promise(r => setTimeout(r, 50));
  const cuon = window.scrollY; window.scrollTo(0, 0);
  const P = PH - 2;                    // chiều cao 1 trang (px CSS) – dùng CHUNG cho ngắt trang và cắt ảnh, không lệch dần
  chiaTrang(el, P);
  // Vẽ từng cụm vài trang rồi ghép (01/12/2026): vẽ cả tài liệu một lần thì quá giới hạn khung vẽ của trình duyệt
  // (vd. phiếu nhận xét 46 trang ≈ 80 000 px) → mọi trang TRẮNG TINH. Mỗi cụm ≤ 5 trang (≤ ~11 triệu điểm ảnh, an toàn cả iPhone).
  try {
    const SC = 1.7, MG = [10, 9, 12, 9], KHO = ngang ? [297, 210] : [210, 297];
    const rongMm = KHO[0] - MG[1] - MG[3];
    const H = Math.ceil(el.scrollHeight), soTrang = Math.max(1, Math.ceil((H - 2) / P)), CUM = 5;
    let pdf = null;
    for (let c = 0; c < soTrang; c += CUM) {
      const nTr = Math.min(CUM, soTrang - c), cao = Math.ceil(Math.min(nTr * P, H - c * P));
      // vẽ đúng vùng [c*P, c*P + cao) của bản in, đúng bố cục đã ngắt trang (html2canvas cắt theo x/y/width/height)
      const r0 = el.getBoundingClientRect();
      const cv = await html2canvas(el, { scale: SC, useCORS: true, backgroundColor: '#ffffff', logging: false,
        x: r0.left + window.scrollX, y: r0.top + window.scrollY + c * P, width: W, height: cao, scrollX: 0, scrollY: 0,
        windowWidth: Math.max(document.documentElement.clientWidth, W + 40), windowHeight: Math.max(window.innerHeight, 900) });
      if (!pdf) pdf = await html2pdf().set({ jsPDF: { unit: 'mm', format: 'a4', orientation: ngang ? 'landscape' : 'portrait' } }).from('<div></div>').toPdf().get('pdf');
      const k = cv.height / cao;          // tỉ lệ thật (html2pdf có thể vẽ trong khung rộng khác W)
      const pxTrang = Math.round(P * k), wMm = rongMm * (cv.width / k) / W;
      for (let i = 0; i < nTr; i++) {
        const y0 = i * pxTrang, hh = Math.min(pxTrang, cv.height - y0); if (hh <= 2) continue;
        const t = document.createElement('canvas'); t.width = cv.width; t.height = hh;
        const g = t.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, t.width, hh); g.drawImage(cv, 0, y0, cv.width, hh, 0, 0, cv.width, hh);
        if (c + i > 0) pdf.addPage('a4', ngang ? 'l' : 'p');
        pdf.addImage(t.toDataURL('image/jpeg', 0.85), 'JPEG', MG[1], MG[0], wMm, (hh / k) * rongMm / W);
      }
      che.textContent = 'Đang tạo PDF… ' + Math.min(c + CUM, soTrang) + '/' + soTrang + ' trang';
    }
    pdf.save(tenTep('pdf'));
    toast('Đã tải PDF (' + soTrang + ' trang)');
  } catch (e) { toast('Lỗi tạo PDF: ' + e.message, 5000); }
  wrap.remove(); che.remove(); window.scrollTo(0, cuon);
}

// ---------- Word ----------
async function xuatWord() {
  if (!Q.report || !Q.report.blocks.length) return toast('Màn hình này chưa có gì để xuất');
  toast('Đang tạo file Word…', 4000);
  await taiScript('vendor/docx.umd.js');
  const D = window.docx, t = tieuDeBC(), ngang = !!Q.report.ngang;
  const W = ngang ? 14400 : 9600;   // độ rộng vùng chữ (dxa)
  const FONT = 'Times New Roman';
  const bd = { style: D.BorderStyle.SINGLE, size: 4, color: 'CFCBE0' };
  const borders = { top: bd, bottom: bd, left: bd, right: bd };
  const run = (s, o) => new D.TextRun(Object.assign({ text: String(s == null ? '' : s), font: FONT, size: 22 }, o || {}));
  const para = (s, o, ro) => new D.Paragraph(Object.assign({ children: [run(s, ro)], spacing: { after: 80 } }, o || {}));
  const oBang = (txt, o) => new D.TableCell({
    borders: borders, width: { size: o.w, type: D.WidthType.DXA }, margins: { top: 40, bottom: 40, left: 70, right: 70 },
    shading: o.nen ? { type: D.ShadingType.CLEAR, color: 'auto', fill: o.nen.replace('#', '') } : undefined,
    children: [new D.Paragraph({ alignment: o.giua ? D.AlignmentType.CENTER : D.AlignmentType.LEFT, children: [run(txt, { size: o.co || 20, bold: !!o.dam, color: o.mau ? o.mau.replace('#', '') : undefined })] })]
  });
  const bang = (head, rows, opt) => {
    opt = opt || {};
    const n = head.length;
    let ws = opt.ws || head.map(() => Math.floor(W / n));
    const co = opt.co || (n > 16 ? 14 : n > 9 ? 16 : 20);
    return new D.Table({
      width: { size: ws.reduce((a, b) => a + b, 0), type: D.WidthType.DXA }, columnWidths: ws,
      rows: [new D.TableRow({ tableHeader: true, children: head.map((h, j) => oBang(h, { w: ws[j], dam: true, nen: '#EFEBFF', co: co, giua: opt.giua && j > 0 })) })]
        .concat(rows.map(r => new D.TableRow({ cantSplit: true, children: r.map((c, j) => typeof c === 'object' && c !== null ? oBang(c.v, { w: ws[j], nen: (MAU_O[c.c] || [])[0], mau: (MAU_O[c.c] || [])[1], co: co, giua: true }) : oBang(c, { w: ws[j], co: co })) })))
    });
  };
  const rongCot = (head, rows) => {   // chia độ rộng theo độ dài chữ
    const len = head.map((h, j) => Math.max(String(h).length, ...rows.slice(0, 200).map(r => String(r[j] == null ? '' : (r[j].v != null ? r[j].v : r[j])).length)));
    const w = len.map(l => Math.min(Math.max(l, 5), 32)), s = w.reduce((a, b) => a + b, 0);
    return w.map(x => Math.floor(W * x / s));
  };
  const con = [];
  con.push(new D.Paragraph({ children: [run(t.ten, { bold: true, size: 32, color: '3B2A8F' })], spacing: { after: 60 } }));
  con.push(para(t.phu, { spacing: { after: 200 } }, { size: 19, color: '666666' }));
  let ngat = false;
  const anh = (b, wpx) => { const img = anhBieuDo(b); if (!img) return null; const bin = Uint8Array.from(atob(img.split(',')[1]), c => c.charCodeAt(0)); return new D.ImageRun({ data: bin, transformation: { width: wpx, height: Math.round(wpx * b.chart.height / b.chart.width) } }); };
  const khoiWord = [];
  Q.report.blocks.forEach(b => {
    if (b.t === 'grid' && b.items.every(x => x.t === 'chart')) khoiWord.push({ t: 'cap2', items: b.items });
    else if (b.t === 'grid') khoiWord.push.apply(khoiWord, b.items);
    else if (b.t === 'matrix' && b.rows.length) khoiWord.push.apply(khoiWord, chiaMaTran(b, ngang ? 24 : 14));
    else khoiWord.push(b);
  });
  for (const b of khoiWord) {
    if (b.t === 'cap2') {
      const w = Math.floor(W / b.items.length), wpx = ngang ? 440 : 300, kb = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
      con.push(new D.Table({ width: { size: w * b.items.length, type: D.WidthType.DXA }, columnWidths: Array(b.items.length).fill(w),
        rows: [new D.TableRow({ cantSplit: true, children: b.items.map(x => { const im = anh(x, wpx); return new D.TableCell({ width: { size: w, type: D.WidthType.DXA }, borders: { top: kb, bottom: kb, left: kb, right: kb },
          children: [new D.Paragraph({ children: [run(x.title || '', { bold: true, size: 22 })], spacing: { after: 40 } })].concat(x.legend ? [para(x.legend.map(l => '■ ' + l[0]).join('   '), {}, { size: 16, color: '5F5B72' })] : []).concat(im ? [new D.Paragraph({ children: [im] })] : []) }); }) })] }));
      con.push(new D.Paragraph({ children: [], spacing: { after: 100 } }));
      continue;
    }
    if (b.t === 'brk') { ngat = true; continue; }
    const h3 = s => { if (s) { con.push(new D.Paragraph({ keepNext: true, keepLines: true, pageBreakBefore: ngat, children: [run(s, { bold: true, size: 24 })], spacing: { before: 160, after: 80 } })); ngat = false; } };
    if (b.t === 'h') { con.push(new D.Paragraph({ keepNext: true, pageBreakBefore: ngat, children: [run(b.text, { bold: true, size: 28, color: '3B2A8F' })], spacing: { before: 120, after: 40 } })); ngat = false; if (b.sub) con.push(para(b.sub, { keepNext: true }, { size: 19, color: '666666' })); }
    else if (b.t === 'kpi') {
      const per = ngang ? 6 : 3, rows = [];
      for (let i = 0; i < b.items.length; i += per) rows.push(b.items.slice(i, i + per));
      const w = Math.floor(W / per);
      con.push(new D.Table({
        width: { size: w * per, type: D.WidthType.DXA }, columnWidths: Array(per).fill(w),
        rows: rows.map(r => new D.TableRow({ children: Array.from({ length: per }, (_, j) => { const k = r[j]; return new D.TableCell({ borders: borders, width: { size: w, type: D.WidthType.DXA }, margins: { top: 60, bottom: 60, left: 100, right: 100 }, shading: { type: D.ShadingType.CLEAR, color: 'auto', fill: 'F7F5FF' }, children: k ? [new D.Paragraph({ children: [run(k[0], { size: 18, color: '5F5B72' })] }), new D.Paragraph({ children: [run(k[1], { size: 30, bold: true })] })] : [new D.Paragraph('')] }); }) }))
      }));
      con.push(new D.Paragraph({ children: [], spacing: { after: 60 } }));
    }
    else if (b.t === 'chart') {
      const img = anhBieuDo(b); if (!img) continue;
      h3(b.title);
      if (b.legend) con.push(para(b.legend.map(l => '■ ' + l[0]).join('    '), {}, { size: 18, color: '5F5B72' }));
      const bin = Uint8Array.from(atob(img.split(',')[1]), c => c.charCodeAt(0));
      const cw = b.chart.width, ch = b.chart.height, wpx = ngang ? 900 : 620;
      con.push(new D.Paragraph({ children: [new D.ImageRun({ data: bin, transformation: { width: wpx, height: Math.round(wpx * ch / cw) } })], spacing: { after: 120 } }));
    }
    else if (b.t === 'table' && b.rows.length) { h3(b.title); con.push(bang(b.head, b.rows, { ws: rongCot(b.head, b.rows) })); con.push(new D.Paragraph({ children: [], spacing: { after: 80 } })); }
    else if (b.t === 'matrix' && b.rows.length) {
      h3(b.title); if (b.cap) con.push(para(b.cap, { keepNext: true }, { size: 18, color: '666666' }));
      const n = b.head.length, w0 = Math.min(2600, Math.floor(W * 0.28)), wi = Math.floor((W - w0) / (n - 1));
      con.push(bang(b.head, b.rows, { ws: [w0].concat(Array(n - 1).fill(wi)), co: n > 25 ? 12 : n > 15 ? 14 : 18, giua: true }));
    }
    else if (b.t === 'text') { h3(b.title); chuKhoi(b).split(/\n+/).forEach(s => con.push(para(s, { spacing: { after: 100, line: 320 } }, { size: 24 }))); }
  }
  const doc = new D.Document({
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    sections: [{
      properties: { page: { size: ngang ? { width: 16838, height: 11906, orientation: D.PageOrientation.LANDSCAPE } : { width: 11906, height: 16838 }, margin: { top: 1000, bottom: 1000, left: 1150, right: 1150 } } },
      children: con
    }]
  });
  const blob = await D.Packer.toBlob(doc);
  taiBlob(blob, tenTep('docx'));
  toast('Đã tải file Word');
}

// ---------- Excel ----------
async function xuatExcel() {
  const r = Q.report; if (!r) return;
  await taiScript('vendor/xlsx.mini.min.js');
  const wb = XLSX.utils.book_new(), dung = {};
  const them = (title, head, rows) => {
    let n = (title || 'Trang').replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 28) || 'Trang', k = 2;
    while (dung[n]) n = n.slice(0, 26) + ' ' + k++;
    dung[n] = 1;
    const ws = XLSX.utils.aoa_to_sheet([head].concat(rows));
    ws['!cols'] = head.map((h, j) => ({ wch: Math.min(48, Math.max(String(h).length, ...rows.slice(0, 300).map(x => String(x[j] == null ? '' : x[j]).length)) + 2) }));
    XLSX.utils.book_append_sheet(wb, ws, n);
  };
  const soHoa = v => { if (typeof v === 'string' && /^-?\d+(,\d+)?$/.test(v)) return Number(v.replace(',', '.')); return v; };
  if (r.excel) r.excel().forEach(x => them(x.title, x.head, x.rows));
  phang(r.blocks).forEach(b => {
    if (b.t === 'table' && b.rows.length) them(b.title || r.title, b.head, b.rows.map(x => x.map(soHoa)));
    if (b.t === 'matrix' && b.rows.length) them(b.title, b.head, b.rows.map(x => [x[0]].concat(x.slice(1).map(c => soHoa(c.v)))));
    if (b.t === 'kpi') them('Chỉ số', ['Chỉ số', 'Giá trị', 'Ghi chú'], b.items.map(k => [k[0], soHoa(String(k[1])), k[2] || '']));
  });
  if (!wb.SheetNames.length) return toast('Màn hình này không có bảng để xuất Excel');
  XLSX.writeFile(wb, tenTep('xlsx'));
  toast('Đã tải file Excel');
}
function taiBlob(blob, ten) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ten; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
