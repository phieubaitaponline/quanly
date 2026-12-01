/* Các màn hình (phần 3): Giao bài & nhắc · Danh sách lớp · Phiếu nhận xét · Link bài & QR */
'use strict';

// ====================== GIAO BÀI ======================
VIEWS.giaobai = {
  ten: 'Giao bài & nhắc nhở', ic: '📅',
  render() {
    const ds = giaoBaiList().sort((a, b) => String(b.tu || '').localeCompare(String(a.tu || '')));
    const now = new Date();
    const cards = ds.map(g => {
      const t = tienDoGiao(g), han = t.han, qua = han && han < now;
      const du = t.hs.filter(h => h.du).length, tre = t.hs.filter(h => Object.keys(h.tre).length).length, tong = t.hs.length;
      const theoLop = (g.lop || []).map(l => { const h = t.hs.filter(x => x.lop === l); return `Lớp ${esc(l)}: <b>${h.filter(x => x.du).length}/${h.length}</b>`; }).join(' · ');
      return `<div class="asg" data-id="${esc(g.id)}"><div class="asg-top"><div><h4>${esc(tenGiao(g))}</h4>
        <div class="meta">Giao ${g.tu ? esc(dstr(new Date(g.tu + 'T00:00:00'))) : ''} · ${han ? 'Hạn nộp <b>' + esc(dtstr(han)) + '</b>' : 'Không đặt hạn'} ${qua ? '<span class="pill p-mute">Đã hết hạn</span>' : '<span class="pill p-brand">Đang mở</span>'}${g.ghichu ? ' · ' + esc(g.ghichu) : ''}</div></div>
        <div class="actions"><button class="btn sm" data-a="chua">Ai chưa nộp</button><button class="btn sm primary" data-a="zalo">Tin nhắn nhắc</button><button class="btn sm danger" data-a="xoa">Xoá</button></div></div>
        <div class="bar"><i style="width:${pct(du - tre, tong)}%;background:#0aac23"></i><i style="width:${pct(tre, tong)}%;background:#fbb315"></i></div>
        <div class="meta">${theoLop} · Nộp đủ ${du}/${tong} em${tre ? ' (' + tre + ' em nộp trễ hạn)' : ''}${(g.bai || []).length > 1 ? ' · ' + g.bai.length + ' bài' : ''}</div></div>`;
    }).join('');
    const top = `<div class="filters" style="align-items:center"><button class="btn primary" id="g-moi">＋ Giao bài mới</button>
      ${oChon('g-xh', 'Gọi học sinh là', 'w1', [['con', '"con"'], ['em', '"em"']], xungHo())}
      <div class="fcount">Giao bài ở đây chỉ để cô theo dõi ai đã nộp, ai chưa – học sinh vẫn làm bằng link cũ. Sĩ số tính theo <a href="#danhsach">danh sách lớp</a> (chưa dán thì tính các em đã từng làm bài).</div></div>`;
    return {
      title: 'Giao bài & nhắc nhở', sub: 'Đặt hạn nộp, theo dõi tiến độ, nhắc phụ huynh qua Zalo', top: top,
      blocks: ds.length ? [{ t: 'note', html: '' }].slice(1) : [{ t: 'note', html: 'Chưa có bài nào được giao. Bấm <b>＋ Giao bài mới</b> để chọn bài, lớp và hạn nộp.' }],
      extraHTML: cards,
      excel: () => ds.map(g => { const t = tienDoGiao(g); return { title: tenGiao(g).slice(0, 28), head: ['Lớp', 'Họ và tên', 'Đã nộp đủ', 'Nộp trễ', 'Số bài đã nộp'], rows: t.hs.map(h => [h.lop, h.s.ten, h.du ? 'Có' : 'Chưa', Object.keys(h.tre).length ? 'Trễ' : '', h.soXong + '/' + t.keys.length]) }; }),
      bind() {
        $('#g-moi').onclick = () => formGiao();
        $('#g-xh').onchange = async e => { Q.luu.caidat.chung = Object.assign({}, Q.luu.caidat.chung, { xungho: e.target.value }); await luuDuLieu('caidat', 'chung', Q.luu.caidat.chung); };
        $$('.asg').forEach(el => {
          const g = ds.find(x => x.id === el.dataset.id);
          $$('[data-a]', el).forEach(b => b.onclick = async () => {
            if (b.dataset.a === 'xoa') { if (confirm('Xoá lượt giao "' + tenGiao(g) + '"? (Không ảnh hưởng kết quả học sinh)')) { await luuDuLieu('giaobai', g.id, null); veLai(); } }
            if (b.dataset.a === 'chua') hopThoai('Chưa nộp đủ – ' + tenGiao(g), dsChuaNop(g), [['Đóng', null]]);
            if (b.dataset.a === 'zalo') hopThoai('Tin nhắn nhắc phụ huynh', `<div class="cap" style="margin-bottom:8px">Cô sửa nếu cần rồi bấm Chép, dán vào nhóm Zalo lớp.</div>${(g.lop || []).length > 1 ? oChon('z-lop', 'Lớp', 'w1', g.lop.map(l => [l, 'Lớp ' + l]), g.lop[0]) : ''}<textarea id="z-txt">${esc(tinNhan(g, g.lop[0]))}</textarea>`,
              [['Chép tin nhắn', async bg => { await chepChu($('#z-txt', bg).value); return false; }, true], ['Đóng', null]]);
            const zl = $('#z-lop'); if (zl) zl.onchange = () => { $('#z-txt').value = tinNhan(g, zl.value); };
          });
        });
      }
    };
  }
};
function dsChuaNop(g) {
  const t = tienDoGiao(g);
  return (g.lop || []).map(l => {
    const h = t.hs.filter(x => x.lop === l && !x.du);
    return `<h4 style="margin:10px 0 4px">Lớp ${esc(l)} – ${h.length} em</h4>` + (h.length ? '<ol style="margin:0;padding-left:20px">' + h.map(x => `<li>${esc(x.s.ten)}${t.keys.length > 1 ? ` <small style="color:var(--ink3)">(đã nộp ${x.soXong}/${t.keys.length})</small>` : ''}</li>`).join('') + '</ol>' : '<div style="color:var(--good)">Đã nộp đủ cả lớp 🎉</div>');
  }).join('');
}
function tinNhan(g, lop) {
  const X = xungHo(), t = tienDoGiao(Object.assign({}, g, { lop: [lop] }));
  const chua = t.hs.filter(h => !h.du), han = t.han;
  const thu = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const bai = t.keys.map(k => Q.lessons[k]).filter(Boolean);
  let s = '📚 NHẮC LÀM BÀI – LỚP ' + lop + '\n';
  s += bai.map(L => '• ' + L.set.mon + ' – ' + L.ten + (L.link ? '\n  Link: ' + L.link : '')).join('\n') + '\n';
  if (han) s += '⏰ Hạn nộp: ' + p2(han.getHours()) + 'h' + p2(han.getMinutes()) + ' ' + thu[han.getDay()] + ', ' + dstr(han) + '\n';
  if (chua.length) {
    s += '\nCác ' + X + ' chưa nộp (' + chua.length + '/' + t.hs.length + '):\n' + chua.map((h, i) => (i + 1) + '. ' + h.s.ten).join('\n') + '\n';
    s += '\nKính nhờ quý phụ huynh nhắc ' + X + ' làm bài giúp cô. Khi làm, ' + X + ' nhập đúng họ tên và lớp; làm xong câu cuối bấm "Xem kết quả", chờ vài giây rồi mới đóng trang ạ. Cô cảm ơn!';
  } else s += '\n🎉 Cả lớp đã nộp đủ. Cô khen các ' + X + '!';
  return s;
}
function formGiao() {
  const sets = Q.sets.filter(s => s.data);
  const hom = iso(new Date()), han = iso(new Date(Date.now() + 3 * 864e5));
  const bg = hopThoai('Giao bài mới', `
    <div class="form-row">${oChon('n-bo', 'Môn', 'w1', sets.map(s => [s.ma, s.mon]), sets[0] ? sets[0].ma : '')}${oNhap('n-tim', 'Tìm bài', 'w1', 'search', '', 'Gõ số bài hoặc tên…')}</div>
    <div class="checklist" id="n-bai"></div>
    <div style="margin:10px 0 4px;font-size:12px;color:var(--ink3);font-weight:600">LỚP</div>
    <div class="checklist" id="n-lop" style="max-height:120px;display:flex;flex-wrap:wrap;gap:4px 16px">${Q.classes.map(l => `<label><input type="checkbox" value="${esc(l)}">Lớp ${esc(l)}</label>`).join('') || '<span class="cap">Chưa có lớp – dán danh sách lớp trước.</span>'}</div>
    <div class="form-row" style="margin-top:10px">${oNhap('n-tu', 'Ngày giao', 'wd', 'date', hom)}${oNhap('n-han', 'Hạn nộp', 'wd', 'date', han)}${oNhap('n-gio', 'Giờ', 'w0', 'time', '20:00')}</div>
    ${oNhap('n-gc', 'Ghi chú (không bắt buộc)', 'w2', 'text', '', 'VD: Bài về nhà tuần 14')}`,
    [['Huỷ', null], ['Lưu giao bài', async bg => {
      const bai = $$('#n-bai input:checked', bg).map(x => x.value), lop = $$('#n-lop input:checked', bg).map(x => x.value);
      if (!bai.length || !lop.length) { toast('Chọn ít nhất 1 bài và 1 lớp'); return false; }
      const g = { bo: $('#n-bo', bg).value, bai: bai, lop: lop, tu: $('#n-tu', bg).value, han: $('#n-han', bg).value ? $('#n-han', bg).value + 'T' + ($('#n-gio', bg).value || '23:59') : '', ghichu: $('#n-gc', bg).value.trim() };
      try { await luuDuLieu('giaobai', uid(), g); veLai(); } catch (e) { return false; }
    }, true]]);
  const veBai = () => {
    const s = Q.sets.find(x => x.ma === $('#n-bo', bg).value), q = khongDau(chuanTen($('#n-tim', bg).value));
    $('#n-bai', bg).innerHTML = (s.bai || []).filter(L => !q || khongDau(chuanTen(L.ten)).indexOf(q) >= 0).map(L => `<label><input type="checkbox" value="${esc(L.tab)}"><span>${esc(L.ten)}${laDe(L) ? ' <span class="pill p-brand">Đề</span>' : ''}</span></label>`).join('');
  };
  $('#n-bo', bg).onchange = veBai; $('#n-tim', bg).oninput = veBai; veBai();
}

// ====================== DANH SÁCH LỚP + GỘP TÊN ======================
VIEWS.danhsach = {
  ten: 'Danh sách lớp & gộp tên', ic: '📋',
  render() {
    const lops = Array.from(new Set(Q.classes.filter(laLopChuan).concat(Object.keys(Q.luu.danhsach || {})))).sort(soSanhLop);
    // lớp học sinh gõ chưa đúng mẫu (VD 888, 4A32, 1A4GV…)
    const lopLa = {}; Q.att.forEach(a => { const l = a.lopNhap; if (laLuotThu(a.tenGoc)) return; if (laLopChuan(l) && !((Q.luu.gopten || {}).__lop || {})[l]) return; (lopLa[l] = lopLa[l] || { n: 0, ten: {} }).n++; lopLa[l].ten[hienTen(a.tenGoc)] = 1; });
    const daGopLop = (Q.luu.gopten || {}).__lop || {};
    const lopLaHTML = Object.keys(lopLa).length ? `<div class="card block"><h3>Lớp học sinh gõ chưa đúng (${Object.keys(lopLa).length})</h3><div class="cap">Chọn lớp đúng để gộp kết quả, hoặc "Lượt thử – ẩn". Lớp đúng phải có dạng 4A1, 5B, 12A2…</div>
      <div class="tbl-wrap" style="max-height:320px"><table class="t"><thead><tr><th>Lớp đã gõ</th><th class="n">Lượt</th><th>Học sinh</th><th>Gộp vào lớp</th></tr></thead><tbody>
      ${Object.keys(lopLa).sort().map(l => `<tr><td><b>${esc(l)}</b></td><td class="n">${lopLa[l].n}</td><td>${esc(Object.keys(lopLa[l].ten).slice(0, 4).join(', '))}${Object.keys(lopLa[l].ten).length > 4 ? '…' : ''}</td><td><select data-lop="${esc(l)}" style="border:1.5px solid var(--line2);border-radius:8px;padding:5px"><option value="">– Giữ nguyên –</option><option value="__an"${daGopLop[l] === '__an' ? ' selected' : ''}>Lượt thử – ẩn</option>${lops.map(x => `<option value="${esc(x)}"${daGopLop[l] === x || (!daGopLop[l] && l.indexOf(x) === 0 && laLopChuan(x)) ? ' selected' : ''}>Lớp ${esc(x)}</option>`).join('')}</select></td></tr>`).join('')}
      </tbody></table></div><div class="actions" style="margin-top:10px"><button class="btn primary" id="d-goplop">Lưu gộp lớp</button></div></div>` : '';
    if (!this.lop || lops.indexOf(this.lop) < 0) this.lop = Q.f.lop && lops.indexOf(Q.f.lop) >= 0 ? Q.f.lop : lops[0] || '';
    const lop = this.lop, roster = (Q.luu.danhsach || {})[lop] || [];
    const hs = hsCuaLop(lop);
    let lech = hs.filter(s => !s.coTrongDS && s.att.length);
    const dich = roster.length ? roster.map(t => [lop + '|' + chuanTen(t), t]) : hs.filter(s => s.att.length).map(s => [s.sk, s.ten]);
    const goiY = s => { let best = null, bd = 0; dich.forEach(d => { if (d[0] === s.sk) return; const v = giongNhau(chuanTen(s.ten), d[0].split('|')[1]); if (v > bd) { bd = v; best = d[0]; } }); return bd >= 0.72 ? best : ''; };
    if (!roster.length) lech = lech.filter(s => goiY(s));   // chưa có danh sách lớp: chỉ hiện các tên nghi trùng
    const top = `<div class="filters">${oChon('d-lop', 'Lớp', 'w1', lops.map(l => [l, 'Lớp ' + l]), lop)}<label class="fld w1"><span>Thêm lớp mới</span><div class="row-pair"><input id="d-moi" placeholder="VD: 4A2" style="width:90px"><button class="btn sm" id="d-them">Thêm</button></div></label></div>`;
    const html = `<div class="grid g2 block">
      <div class="card"><h3>Danh sách lớp ${esc(lop)}</h3><div class="cap">Dán từ Excel/Word – mỗi dòng 1 em (có số thứ tự cũng được). ${roster.length ? 'Đang có ' + roster.length + ' em.' : 'Chưa có danh sách.'}</div>
        <textarea class="edit" id="d-ds" style="min-height:300px" placeholder="1. Nguyễn Văn An&#10;2. Trần Thị Bình&#10;…">${esc(roster.join('\n'))}</textarea>
        <div class="actions" style="margin-top:10px"><button class="btn primary" id="d-luu">Lưu danh sách</button>${roster.length ? '<button class="btn danger" id="d-xoa">Xoá danh sách</button>' : ''}</div></div>
      <div class="card"><h3>Tên viết khác nhau cần gộp (${lech.length})</h3><div class="cap">${roster.length ? 'Các tên học sinh tự gõ chưa khớp danh sách lớp. Chọn em đúng để gộp kết quả; chọn "Lượt thử – ẩn" để bỏ khỏi báo cáo.' : 'Chưa có danh sách lớp: chỉ hiện các tên nghi là cùng 1 em (viết gần giống nhau). Dán danh sách lớp để làm chính xác hơn.'}</div>
        <div class="tbl-wrap" style="max-height:360px"><table class="t"><thead><tr><th>Tên học sinh đã gõ</th><th class="n">Lượt</th><th>Gộp vào</th></tr></thead><tbody>
        ${lech.map(s => { const g = goiY(s); return `<tr><td>${esc(Object.keys(s.tenDem).join(' / '))}</td><td class="n">${s.att.length}</td><td><select data-sk="${esc(s.sk)}" style="max-width:220px;border:1.5px solid var(--line2);border-radius:8px;padding:5px"><option value="">– Giữ nguyên –</option><option value="__an">Lượt thử – ẩn</option>${dich.filter(d => d[0] !== s.sk).map(d => `<option value="${esc(d[0])}"${d[0] === g ? ' selected' : ''}>${esc(d[1])}${d[0] === g ? ' (gợi ý)' : ''}</option>`).join('')}</select></td></tr>`; }).join('') || '<tr><td colspan="3" class="empty">Không có tên nào lệch 👍</td></tr>'}
        </tbody></table></div>
        ${lech.length ? '<div class="actions" style="margin-top:10px"><button class="btn primary" id="d-gop">Lưu gộp tên</button></div>' : ''}
        ${Object.keys((Q.luu.gopten || {})[lop] || {}).length ? `<div class="cap" style="margin-top:12px">Đã gộp ${Object.keys(Q.luu.gopten[lop]).length} tên · <a class="lnk" id="d-bogop">Bỏ mọi gộp tên của lớp này</a></div>` : ''}
        ${((Q.luu.an || {})[lop] || []).length ? `<div class="cap">Đã ẩn ${Q.luu.an[lop].length} lượt thử · <a class="lnk" id="d-boan">Hiện lại</a></div>` : ''}
      </div></div>`;
    return {
      title: 'Danh sách lớp & gộp tên', sub: 'Biết em nào chưa làm bài; gộp tên, gộp lớp học sinh gõ khác nhau', top: top + html + lopLaHTML, blocks: [], noExport: true,
      bind: () => {
        $('#d-lop').onchange = e => { this.lop = e.target.value; veLai(); };
        $('#d-them').onclick = () => { const l = chuanLop($('#d-moi').value); if (l && l !== '?') { Q.luu.danhsach[l] = Q.luu.danhsach[l] || []; this.lop = l; veLai(); } };
        $('#d-luu').onclick = async () => {
          const ten = $('#d-ds').value.split(/\r?\n/).map(x => x.replace(/^\s*\d+[.)\-\s]*/, '').replace(/\t.*$/, '').trim()).filter(x => /\p{L}/u.test(x));
          await luuDuLieu('danhsach', lop, ten.length ? ten : null); dungDuLieu(); veLai();
        };
        const x = $('#d-xoa'); if (x) x.onclick = async () => { if (confirm('Xoá danh sách lớp ' + lop + '?')) { await luuDuLieu('danhsach', lop, null); dungDuLieu(); veLai(); } };
        const gp = $('#d-gop'); if (gp) gp.onclick = async () => {
          const gop = Object.assign({}, (Q.luu.gopten || {})[lop] || {}), an = ((Q.luu.an || {})[lop] || []).slice();
          $$('select[data-sk]').forEach(sel => {
            const sk = sel.dataset.sk; if (!sel.value) return;
            if (sel.value === '__an') { (Q.students[sk] ? Q.students[sk].att : []).forEach(a => { if (an.indexOf(a.id) < 0) an.push(a.id); }); }
            else Object.keys(Q.students[sk].tenDem).forEach(t => { gop[lop + '|' + chuanTen(t)] = sel.value; });
          });
          // gộp nối tiếp: A→B, B→C ⇒ A→C
          Object.keys(gop).forEach(k => { let v = gop[k], n = 0; while (gop[v] && n++ < 10) v = gop[v]; gop[k] = v; if (k === v) delete gop[k]; });
          await luuDuLieu('gopten', lop, Object.keys(gop).length ? gop : null);
          if (an.length) await luuDuLieu('an', lop, an);
          dungDuLieu(); veLai();
        };
        const gl = $('#d-goplop'); if (gl) gl.onclick = async () => {
          const m = Object.assign({}, (Q.luu.gopten || {}).__lop || {});
          $$('select[data-lop]').forEach(sel => { if (sel.value) m[sel.dataset.lop] = sel.value; else delete m[sel.dataset.lop]; });
          await luuDuLieu('gopten', '__lop', Object.keys(m).length ? m : null); dungDuLieu(); veLai();
        };
        const bg = $('#d-bogop'); if (bg) bg.onclick = async () => { await luuDuLieu('gopten', lop, null); dungDuLieu(); veLai(); };
        const ba = $('#d-boan'); if (ba) ba.onclick = async () => { await luuDuLieu('an', lop, null); dungDuLieu(); veLai(); };
      }
    };
  }
};
function giongNhau(a, b) {   // độ giống 2 tên (0–1), so không dấu, theo bigram
  a = khongDau(a); b = khongDau(b); if (a === b) return 1;
  const bg = s => { const o = {}; for (let i = 0; i < s.length - 1; i++) { const k = s.substr(i, 2); o[k] = (o[k] || 0) + 1; } return o; };
  const x = bg(a), y = bg(b); let c = 0, n = 0;
  Object.keys(x).forEach(k => { n += x[k]; if (y[k]) c += Math.min(x[k], y[k]); }); Object.keys(y).forEach(k => n += y[k]);
  let s = n ? 2 * c / n : 0;
  if (b.indexOf(a) >= 0 || a.indexOf(b) >= 0) s = Math.max(s, 0.8);
  return s;
}

// ====================== PHIẾU NHẬN XÉT ======================
VIEWS.nhanxet = {
  ten: 'Phiếu nhận xét phụ huynh', ic: '📝',
  render() {
    if (!Q.f.lop || Q.classes.indexOf(Q.f.lop) < 0) Q.f.lop = Q.classes[0] || '';
    const lop = Q.f.lop;
    const f = Object.assign({}, Q.f, { tt: 'tatca', bai: '', ten: '', d1: '', d2: '', lan: 'tatca' });
    const a = locLuot(f);
    const hs = hsCuaLop(lop).filter(s => s.coTrongDS || s.att.some(x => !Q.f.bo || x.bo === Q.f.bo));
    const blocks = [];
    const khoang = (Q.f.tu || Q.f.den) ? 'Từ ' + (Q.f.tu ? dstr(new Date(Q.f.tu)) : '…') + ' đến ' + (Q.f.den ? dstr(new Date(Q.f.den)) : dstr(new Date())) : 'Từ đầu năm học đến ' + dstr(new Date());
    hs.forEach((s, i) => {
      const mine = a.filter(x => x.sk === s.sk), best = chonLan(mine.filter(x => x.nop), 'cao').sort((x, y) => x.t - y.t);
      if (i) blocks.push({ t: 'brk' });
      blocks.push({ t: 'h', text: (i + 1) + '. ' + s.ten + ' – Lớp ' + s.lop, sub: 'PHIẾU KẾT QUẢ BÀI TẬP ONLINE · ' + (Q.f.bo ? Q.sets.find(x => x.ma === Q.f.bo).mon : 'Tất cả môn') + ' · ' + khoang });
      blocks.push({ t: 'kpi', items: [['Phiếu đã nộp', best.length], ['Điểm TB', fmt1(avg(best.map(x => x.diem)))], ['Cao nhất', best.length ? fmt1(Math.max.apply(null, best.map(x => x.diem))) : '–'], ['Thấp nhất', best.length ? fmt1(Math.min.apply(null, best.map(x => x.diem))) : '–']] });
      if (best.length) blocks.push({ t: 'table', head: ['Môn', 'Bài / đề', 'Điểm', 'Ngày nộp'], align: ['nowrap', '', 'n', 'nowrap'], rows: best.slice(-12).map(x => [x.set.monNgan, x.L.ten, fmt1(x.diem), dstr(x.t)]), html: best.slice(-12).map(x => [esc(x.set.monNgan), esc(x.L.ten), diemHTML(x.diem), esc(dstr(x.t))]), cap: best.length > 12 ? '12 phiếu gần nhất' : '' });
      const nx = (Q.luu.nhanxet || {})[s.sk];
      blocks.push({ t: 'text', title: 'Nhận xét của cô', text: nx ? nx.text : nhanXetTuDong(s, mine), edit: true, onSave: v => luuDuLieu('nhanxet', s.sk, { text: v, luc: new Date().toISOString() }) });
    });
    if (!hs.length) blocks.push({ t: 'note', html: 'Lớp này chưa có học sinh.' });
    return {
      title: 'Phiếu nhận xét – Lớp ' + lop, sub: hs.length + ' em · mỗi em 1 trang khi xuất PDF/Word · nhận xét tự gợi ý, cô sửa được',
      top: thanhLoc({ an: ['bai', 'tt', 'lan', 'diem', 'ten'], lopBatBuoc: true }) + `<div class="note block">Nhận xét được gợi ý tự động theo điểm, mức độ và tiến bộ của từng em. Cô sửa trực tiếp; bản đã sửa được lưu lại. Gọi học sinh là: <select id="nx-xh" style="border:1.5px solid var(--line2);border-radius:8px;padding:3px 6px">${[['con', '"con"'], ['em', '"em"']].map(o => `<option value="${o[0]}"${xungHo() === o[0] ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></div>`,
      blocks: blocks, giuLop: true, fileName: 'NhanXet_Lop' + lop,
      bind() { $('#nx-xh').onchange = async e => { Q.luu.caidat.chung = Object.assign({}, Q.luu.caidat.chung, { xungho: e.target.value }); await luuDuLieu('caidat', 'chung', Q.luu.caidat.chung); veLai(); }; }
    };
  }
};

// ====================== LINK BÀI & QR ======================
VIEWS.link = {
  ten: 'Link bài & mã QR', ic: '🔗',
  render() {
    const sets = Q.sets.filter(s => s.data);
    if (!this.bo || !sets.find(s => s.ma === this.bo)) this.bo = Q.f.bo || (sets[0] || {}).ma;
    const s = sets.find(x => x.ma === this.bo);
    const q = khongDau(chuanTen(this.q || ''));
    const bai = (s ? s.bai : []).filter(L => L.link && (!q || khongDau(chuanTen(L.ten)).indexOf(q) >= 0));
    const dem = {}; Q.att.forEach(x => { if (!x.thu && x.nop) dem[x.L.key] = (dem[x.L.key] || 0) + 1; });
    const top = `<div class="filters">${oChon('l-bo', 'Môn', 'w1', sets.map(x => [x.ma, x.mon]), this.bo)}${oNhap('l-q', 'Tìm bài', 'w2', 'search', this.q || '', 'Gõ số bài hoặc tên…')}</div>`;
    return {
      title: 'Link bài & mã QR', sub: (s ? s.mon + ' · ' + s.bai.length + ' bài/đề' : ''), top: top,
      blocks: [{
        t: 'table', head: ['STT', 'Loại', 'Tên bài / đề', 'Lượt nộp', 'Link'], align: ['c', 'nowrap', '', 'n', 'nowrap'],
        rows: bai.map(L => [L.stt, L.loai, L.ten, dem[L.key] || 0, L.link]),
        html: bai.map(L => [L.stt, esc(L.loai), esc(L.ten), dem[L.key] || '', `<a class="btn sm" href="${esc(L.link)}" target="_blank" rel="noopener">Mở</a> <button class="btn sm" data-cp="${esc(L.link)}">Chép link</button> <button class="btn sm" data-qr="${esc(L.key)}">Mã QR</button>`])
      }],
      bind: () => {
        $('#l-bo').onchange = e => { this.bo = e.target.value; veLai(); };
        let t; $('#l-q').oninput = e => { this.q = e.target.value; clearTimeout(t); t = setTimeout(() => { veLai(); const el = $('#l-q'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, 300); };
        $$('[data-cp]').forEach(b => b.onclick = () => chepChu(b.dataset.cp));
        $$('[data-qr]').forEach(b => b.onclick = () => moQR(Q.lessons[b.dataset.qr]));
      }
    };
  }
};
async function moQR(L) {
  await taiScript('vendor/qrcode.js');
  const qr = qrcode(0, 'M'); qr.addData(L.link); qr.make();
  const n = qr.getModuleCount(), sc = 8, pad = 4 * sc, W = n * sc + pad * 2;
  const c = document.createElement('canvas'); c.width = W; c.height = W + 70;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#111';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) x.fillRect(pad + k * sc, pad + r * sc, sc, sc);
  x.font = 'bold 18px system-ui,sans-serif'; x.textAlign = 'center';
  const ten = L.set.mon + ' – ' + L.ten;
  const dong = []; let cur = ''; ten.split(' ').forEach(w => { if (x.measureText(cur + ' ' + w).width > W - 30) { dong.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }); dong.push(cur);
  dong.slice(0, 2).forEach((d, i) => x.fillText(d, W / 2, W + 22 + i * 24));
  const bg = hopThoai('Mã QR – ' + L.ten, `<div class="qrbox"></div><div class="cap" style="text-align:center;margin-top:6px">Chiếu lên lớp để học sinh quét bằng điện thoại.</div>`,
    [['Tải ảnh QR', () => { const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'QR_' + L.tab + '.png'; a.click(); return false; }, true], ['Đóng', null]]);
  c.style.width = '260px'; c.style.height = Math.round(260 * c.height / c.width) + 'px';
  $('.qrbox', bg).appendChild(c);
}
