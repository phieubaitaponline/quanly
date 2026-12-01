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

// ====================== CHUẨN HOÁ TÊN & LỚP (thay cho việc cô phải sửa tay trong file báo cáo) ======================
// Mỗi dòng = 1 cách học sinh đã gõ (lớp gõ + tên gõ, coi như nhau nếu chỉ khác hoa/thường, biểu tượng, số cuối, kiểu bỏ dấu).
// Cô chọn lớp đúng + gõ họ tên đúng (hoặc nhận gợi ý / ẩn lượt thử) → lưu vào bảng sửa gopten[lớp gõ][khoá] = 'LỚP|Họ Tên đúng' hoặc '__an'.
// Chỉ áp trên trang web – file báo cáo giữ nguyên.
VIEWS.danhsach = {
  ten: 'Chuẩn hoá tên & lớp', ic: '🧹', loc: 'can', lop: '', q: '', sua: {},
  danhSachLopChuan() { return Array.from(new Set(Q.classes.filter(laLopChuan).concat(Object.keys(Q.luu.danhsach || {})))).sort(soSanhLop); },
  hienTai(R) {        // giá trị đang áp dụng cho dòng R: {lop, ten, an}
    const m = ((Q.luu.gopten || {})[R.lopRaw] || {})[R.key];
    if (m === '__an') return { lop: R.lopRaw, ten: '', an: true };
    if (m) { const i = m.indexOf('|'); const st = Q.students[R.sk]; return { lop: m.slice(0, i), ten: st ? st.ten : hienTen(m.slice(i + 1)), an: false }; }
    const st = Q.students[R.sk];
    return { lop: R.sk ? R.sk.split('|')[0] : R.lopRaw, ten: st ? st.ten : hienTen(this.tenNhieu(R)), an: !!R.thu };
  },
  diem(R) {           // độ tin của 1 cách viết
    const ts = Object.keys(R.ten), t = this.tenNhieu(R);
    return R.n + 2 * ts.length + (coDau(t) ? 2 : 0) + (ts.some(x => x.trim() === hienTen(x)) ? 1 : 0) - (/\s\S\s|\b\S{1,2}\b\s*$/.test(t.trim()) ? 1 : 0);
  },
  tenNhieu(R) { return Object.keys(R.ten).sort((a, b) => R.ten[b] - R.ten[a] || (coDau(b) - coDau(a)))[0]; },
  loi(R) {            // các lỗi gõ nhận ra được
    const o = [], ts = Object.keys(R.ten);
    if (!laLopChuan(R.lopRaw)) o.push(['Lớp sai mẫu', 'p-bad']);
    if (ts.some(t => /[^\p{L}\s\d]/u.test(t))) o.push(['Ký tự lạ', 'p-warn']);
    if (ts.some(t => /\d/.test(t))) o.push(['Có số', 'p-warn']);
    if (ts.some(t => t !== t.trim() || /\s{2,}/.test(t))) o.push(['Thừa dấu cách', 'p-mute']);
    if (ts.some(t => { const h = hienTen(t); return h && t.trim().replace(/\s+/g, ' ') !== h && !/[^\p{L}\s]/u.test(t); })) o.push(['Hoa/thường lộn xộn', 'p-mute']);
    if (ts.some(t => !coDau(t) && /[a-z]/i.test(t))) o.push(['Không dấu', 'p-warn']);
    if (ts.length > 1) o.push([ts.length + ' cách viết', 'p-brand']);
    if (laLuotThu(this.tenNhieu(R))) o.push(['Nghi lượt thử', 'p-mute']);
    return o;
  },
  goiY(R, tatCa) {    // gợi ý {lop, ten, ly, tin} – tin: 1 chắc chắn, 0.x gần đúng
    const gopLop = (Q.luu.gopten || {}).__lop || {};
    const chuan = this.danhSachLopChuan();
    let lop = laLopChuan(R.lopRaw) ? R.lopRaw : (gopLop[R.lopRaw] && gopLop[R.lopRaw] !== '__an' ? gopLop[R.lopRaw] : (chuan.filter(c => R.lopRaw.indexOf(c) === 0).sort((a, b) => b.length - a.length)[0] || ''));
    const tenGo = this.tenNhieu(R), k0 = khongDau(chuanTen(tenGo));
    if (laLuotThu(tenGo)) return { an: true, lop: lop, ten: '', ly: 'Tên không hợp lệ – nên ẩn', tin: 1 };
    if (!lop) return { lop: '', ten: hienTen(tenGo), ly: 'Chưa đoán được lớp – cô chọn lớp đúng', tin: 0 };
    const ds = (Q.luu.danhsach || {})[lop] || [];
    if (ds.length) {
      let best = null, bd = 0;
      ds.forEach(t => { const k = khongDau(chuanTen(t)); const v = k === k0 ? 1 : giongNhau(chuanTen(tenGo), chuanTen(t)); if (v > bd) { bd = v; best = t; } });
      if (bd >= 0.999) return { lop: lop, ten: best, ly: 'Khớp danh sách lớp', tin: 1 };
      if (bd >= 0.72) return { lop: lop, ten: best, ly: 'Gần giống "' + best + '" trong danh sách – cô xác nhận', tin: Math.min(bd, 0.95) };
      return { lop: lop, ten: hienTen(tenGo), ly: 'Không có trong danh sách lớp ' + lop + ' – cô gõ tên đúng hoặc ẩn', tin: 0 };
    }
    // chưa có danh sách lớp: so với các tên khác cùng lớp
    let best = null, bd = 0, bn = 0;
    (tatCa.byLop[lop] || []).forEach(X => {
      if (X === R || X.thu) return;
      const tx = this.tenNhieu(X), kx = khongDau(chuanTen(tx));
      let v = kx === k0 ? ((R.lopRaw !== lop || (coDau(tx) && !coDau(tenGo))) ? 1 : 0) : giongNhau(chuanTen(tenGo), chuanTen(tx));
      if (kx !== k0 && this.diem(X) <= this.diem(R)) v = 0;   // chỉ gộp về cách viết "đáng tin" hơn (nhiều lượt, nhiều cách gõ trùng, có dấu, viết hoa đúng)
      if (v > bd || (v === bd && this.diem(X) > bn)) { bd = v; best = tx; bn = this.diem(X); }
    });
    if (best && bd >= 0.999) return { lop: lop, ten: hienTen(best), ly: R.lopRaw !== lop ? 'Lớp gõ sai – cùng tên ở lớp ' + lop : 'Cùng tên, lấy bản có dấu', tin: 1 };
    if (best && bd >= 0.86) return { lop: lop, ten: hienTen(best), ly: 'Gần giống "' + hienTen(best) + '" – cô xem có phải cùng 1 em không', tin: Math.min(bd, 0.95) };
    return { lop: lop, ten: hienTen(tenGo), ly: R.lopRaw !== lop ? 'Lớp gõ sai mẫu → lớp ' + lop : '', tin: 1 };
  },
  tinh() {
    const tatCa = Object.values(Q.raw || {});
    tatCa.byLop = {}; tatCa.forEach(X => { if (laLopChuan(X.lopRaw)) (tatCa.byLop[X.lopRaw] = tatCa.byLop[X.lopRaw] || []).push(X); });
    const chuan = this.danhSachLopChuan();
    const rows = tatCa.map(R => {
      const ht = this.hienTai(R), gy = this.goiY(R, tatCa), sua = this.sua[R.key];
      const khac = gy.an ? !ht.an : (gy.lop !== ht.lop || (gy.ten && gy.ten !== ht.ten));
      let tt = R.daSua ? 'xong' : ht.an ? 'an' : (!gy.lop || (gy.tin === 0)) ? 'can' : khac ? 'goiy' : 'ok';
      if (R.daSua && ht.an) tt = 'an';
      return { R: R, ht: ht, gy: gy, sua: sua, tt: tt, loi: this.loi(R) };
    });
    const dem = { can: 0, goiy: 0, xong: 0, an: 0, ok: 0 }; rows.forEach(x => dem[x.tt]++);
    return { tatCa: tatCa, chuan: chuan, rows: rows, dem: dem };
  },
  render() {
    const self = this;
    const { tatCa, chuan, rows, dem } = this.tinh();
    const lopChon = this.lop, q = khongDau(chuanTen(this.q));
    let hien = rows.filter(x => {
      if (lopChon === '__sai') { if (laLopChuan(x.R.lopRaw)) return false; }
      else if (lopChon && x.R.lopRaw !== lopChon && x.ht.lop !== lopChon) return false;
      if (q && Object.keys(x.R.ten).every(t => khongDau(chuanTen(t)).indexOf(q) < 0) && khongDau(chuanTen(x.ht.ten)).indexOf(q) < 0) return false;
      if (this.loc === 'can') return x.tt === 'can' || x.tt === 'goiy';
      if (this.loc === 'an') return x.tt === 'an';
      if (this.loc === 'xong') return x.tt === 'xong';
      return true;
    }).sort((a, b) => soSanhLop(a.ht.lop || a.R.lopRaw, b.ht.lop || b.R.lopRaw) || soSanhTen(a.ht.ten || '', b.ht.ten || ''));
    const tong = hien.length; hien = hien.slice(0, 400);
    this._hien = hien; this._rows = rows;
    const optLop = v => `<option value="">– chọn lớp –</option>` + chuan.map(c => `<option value="${esc(c)}"${c === v ? ' selected' : ''}>${esc(c)}</option>`).join('');
    const nSua = Object.keys(this.sua).length;
    const dsLopCo = Array.from(new Set(chuan.concat(Object.keys(Q.luu.danhsach || {}))));
    const top = `
      <div class="note block">Học sinh tự gõ họ tên và lớp nên hay sai: viết thường, không dấu, thêm biểu tượng, gõ "VD: 4A2", gõ số… Ở đây cô <b>sửa một lần</b> – mọi báo cáo, biểu đồ, phiếu nhận xét, tin nhắn Zalo đều dùng tên và lớp đã sửa. <b>File báo cáo Google Sheet giữ nguyên, không bị sửa.</b>
      Mẹo: dán <b>danh sách lớp</b> (ô bên dưới) trước – trang sẽ tự khớp tên học sinh gõ với danh sách, kể cả gõ không dấu.</div>
      <div class="kpis">
        <div class="kpi"><div class="k">Cách gõ khác nhau</div><div class="v">${rows.length}</div><div class="d">lớp + tên học sinh đã gõ</div></div>
        <div class="kpi"><div class="k">Cần cô xem</div><div class="v" style="color:var(--bad)">${dem.can}</div><div class="d">chưa đoán được lớp / không có trong danh sách</div></div>
        <div class="kpi"><div class="k">Có gợi ý sửa</div><div class="v" style="color:var(--warn)">${dem.goiy}</div><div class="d">nhận 1 lần bằng nút bên dưới</div></div>
        <div class="kpi"><div class="k">Cô đã chuẩn hoá</div><div class="v" style="color:var(--good)">${dem.xong}</div></div>
        <div class="kpi"><div class="k">Lượt thử đang ẩn</div><div class="v">${dem.an}</div></div>
      </div>
      <div class="filters">
        ${oChon('cs-lop', 'Lớp', 'w1', [['', 'Tất cả lớp'], ['__sai', 'Lớp gõ sai mẫu']].concat(chuan.map(c => [c, 'Lớp ' + c])), lopChon)}
        ${oChon('cs-loc', 'Hiện', 'w1', [['can', 'Cần xử lý (' + (dem.can + dem.goiy) + ')'], ['tatca', 'Tất cả'], ['xong', 'Đã chuẩn hoá'], ['an', 'Đang ẩn']], this.loc)}
        ${oNhap('cs-q', 'Tìm tên', 'w1', 'search', this.q, 'gõ không dấu cũng được')}
        <div class="actions" style="margin-left:auto">
          <button class="btn" id="cs-nhan" title="Điền các gợi ý chắc chắn (khác dấu, hoa/thường, lớp gõ thừa chữ…) vào các dòng đang hiện – chưa lưu. Gợi ý 'gần giống' cô bấm từng dòng.">✓ Nhận các gợi ý chắc chắn</button>
          <button class="btn primary" id="cs-luu"${nSua ? '' : ' disabled'}>💾 Lưu ${nSua ? nSua + ' thay đổi' : 'thay đổi'}</button>
          ${nSua ? '<button class="btn" id="cs-huy">Bỏ thay đổi chưa lưu</button>' : ''}
        </div>
        <div class="fcount">${tong ? 'Đang hiện ' + Math.min(tong, 400) + '/' + tong + ' dòng' + (tong > 400 ? ' – lọc theo lớp để xem hết' : '') : ''}</div>
      </div>`;
    const bang = hien.length ? `<div class="card block"><div class="tbl-wrap" style="max-height:640px"><table class="t" id="cs-bang"><thead><tr>
        <th>Lớp đã gõ</th><th>Tên học sinh đã gõ</th><th class="n">Lượt</th><th>Lỗi phát hiện</th><th>Lớp đúng</th><th>Họ và tên đúng</th><th class="c">Ẩn</th><th>Gợi ý</th></tr></thead><tbody>
      ${hien.map(x => {
        const v = x.sua || x.ht;
        const ttPill = { can: '<span class="pill p-bad">Cần xem</span>', goiy: '<span class="pill p-warn">Có gợi ý</span>', xong: '<span class="pill p-good">Đã sửa</span>', an: '<span class="pill p-mute">Đang ẩn</span>', ok: '' }[x.tt];
        const gyTxt = x.gy.an ? 'Ẩn (lượt thử)' : (x.gy.lop ? x.gy.lop + ' · ' : '') + (x.gy.ten || '');
        const coGY = x.tt === 'goiy' || (x.tt === 'can' && x.gy.lop);
        return `<tr data-k="${esc(x.R.key)}"${x.sua ? ' style="background:#fffbea"' : ''}>
          <td class="nowrap"><b>${esc(x.R.lopRaw)}</b></td>
          <td>${Object.keys(x.R.ten).map(t => `<div>${esc(t)}${x.R.ten[t] > 1 ? ` <small style="color:var(--ink3)">×${x.R.ten[t]}</small>` : ''}</div>`).join('')}</td>
          <td class="n">${x.R.n}</td>
          <td>${x.loi.map(l => `<span class="pill ${l[1]}" style="margin:1px">${esc(l[0])}</span>`).join(' ')}</td>
          <td><select class="cs-l" style="border:1.5px solid var(--line2);border-radius:8px;padding:5px;max-width:110px">${optLop(v.lop)}</select></td>
          <td><input class="cs-t" list="dl-${esc(v.lop || 'x')}" value="${esc(v.ten || '')}" style="border:1.5px solid var(--line2);border-radius:8px;padding:6px 8px;width:210px"></td>
          <td class="c"><input type="checkbox" class="cs-a"${v.an ? ' checked' : ''}></td>
          <td style="min-width:200px">${ttPill} ${coGY ? `<a class="lnk cs-g" title="Bấm để điền gợi ý">→ ${esc(gyTxt)}</a>${x.gy.tin < 1 ? ' <span class="pill p-warn">cần xác nhận</span>' : ''}` : ''}${(x.tt === 'can' || x.tt === 'goiy') ? ` · <a class="lnk cs-giu" title="Tên và lớp đang ghi là đúng – không cần sửa">Giữ nguyên</a>` : ''}<div style="font-size:12px;color:var(--ink3)">${esc(x.gy.ly || '')}</div></td></tr>`;
      }).join('')}
      </tbody></table></div>
      ${dsLopCo.map(l => `<datalist id="dl-${esc(l)}">${((Q.luu.danhsach || {})[l] || []).map(t => `<option value="${esc(t)}">`).join('')}</datalist>`).join('')}</div>`
      : `<div class="card block"><div class="empty">${this.loc === 'can' ? 'Không còn tên nào cần xử lý 🎉' : 'Không có dòng phù hợp.'}</div></div>`;
    // danh sách lớp + gộp lớp hàng loạt
    const lopDS = (lopChon && lopChon !== '__sai') ? lopChon : (chuan[0] || '');
    const roster = (Q.luu.danhsach || {})[lopDS] || [];
    const gopLop = (Q.luu.gopten || {}).__lop || {};
    const lopSai = {}; tatCa.forEach(R => { if (!laLopChuan(R.lopRaw) && !laLuotThu(this.tenNhieu(R))) (lopSai[R.lopRaw] = lopSai[R.lopRaw] || { n: 0, ten: {} }).n += R.n, lopSai[R.lopRaw].ten[hienTen(this.tenNhieu(R))] = 1; });
    const duoi = `<div class="grid g2 block">
      <div class="card"><h3>Danh sách lớp ${esc(lopDS)}</h3><div class="cap">Dán từ Excel/Word – mỗi dòng 1 em (có số thứ tự cũng được). ${roster.length ? 'Đang có ' + roster.length + ' em.' : 'Chưa có danh sách.'} Có danh sách thì trang biết em nào chưa làm bài và tự khớp tên gõ sai.</div>
        <div class="form-row">${oChon('cs-dslop', 'Lớp', 'w1', dsLopCo.map(c => [c, 'Lớp ' + c]), lopDS)}<label class="fld w1"><span>Thêm lớp</span><div class="row-pair"><input id="cs-moi" placeholder="VD: 4A2" style="width:90px"><button class="btn sm" id="cs-them">Thêm</button></div></label></div>
        <textarea class="edit" id="cs-ds" style="min-height:240px" placeholder="1. Nguyễn Văn An&#10;2. Trần Thị Bình&#10;…">${esc(roster.join('\n'))}</textarea>
        <div class="actions" style="margin-top:10px"><button class="btn primary" id="cs-luuds">Lưu danh sách</button><button class="btn" id="cs-taods" title="Lấy các tên đã chuẩn hoá của lớp này điền vào ô (chưa lưu)">Tạo từ tên đã chuẩn hoá</button>${roster.length ? '<button class="btn danger" id="cs-xoads">Xoá danh sách</button>' : ''}</div></div>
      <div class="card"><h3>Gộp cả lớp gõ sai (${Object.keys(lopSai).length})</h3><div class="cap">Gộp mọi em gõ cùng một lớp sai vào lớp đúng một lần (VD "888", "4A1GV" → 4A1). Muốn sửa riêng từng em thì dùng bảng phía trên.</div>
        <div class="tbl-wrap" style="max-height:300px"><table class="t"><thead><tr><th>Lớp đã gõ</th><th class="n">Lượt</th><th>Học sinh</th><th>Gộp vào</th></tr></thead><tbody>
        ${Object.keys(lopSai).sort().map(l => `<tr><td><b>${esc(l)}</b></td><td class="n">${lopSai[l].n}</td><td>${esc(Object.keys(lopSai[l].ten).slice(0, 3).join(', '))}${Object.keys(lopSai[l].ten).length > 3 ? '…' : ''}</td><td><select data-lop="${esc(l)}" style="border:1.5px solid var(--line2);border-radius:8px;padding:5px"><option value="">– Giữ nguyên –</option><option value="__an"${gopLop[l] === '__an' ? ' selected' : ''}>Lượt thử – ẩn</option>${chuan.map(x => `<option value="${esc(x)}"${gopLop[l] === x ? ' selected' : ''}>Lớp ${esc(x)}</option>`).join('')}</select></td></tr>`).join('') || '<tr><td colspan="4" class="empty">Không có lớp gõ sai 👍</td></tr>'}
        </tbody></table></div>${Object.keys(lopSai).length ? '<div class="actions" style="margin-top:10px"><button class="btn primary" id="cs-goplop">Lưu gộp lớp</button></div>' : ''}</div></div>`;
    return {
      title: 'Chuẩn hoá tên & lớp', sub: 'Sửa tên, lớp học sinh gõ sai một lần – áp cho mọi báo cáo trên web', top: top + bang + duoi, blocks: [], noExport: true,
      bind() {
        const veLaiGiu = () => { const y = window.scrollY; veLai(); window.scrollTo(0, y); };
        $('#cs-lop').onchange = e => { self.lop = e.target.value; veLai(); };
        $('#cs-loc').onchange = e => { self.loc = e.target.value; veLai(); };
        let t; $('#cs-q').oninput = e => { self.q = e.target.value; clearTimeout(t); t = setTimeout(() => { veLai(); const el = $('#cs-q'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, 350); };
        const ghi = tr => {
          const k = tr.dataset.k, x = self._rows.find(r => r.R.key === k);
          const v = { lop: $('.cs-l', tr).value, ten: $('.cs-t', tr).value.trim().replace(/\s+/g, ' '), an: $('.cs-a', tr).checked };
          if (!v.an && v.lop === x.ht.lop && v.ten === x.ht.ten && !x.ht.an) delete self.sua[k]; else self.sua[k] = v;
          tr.style.background = self.sua[k] ? '#fffbea' : '';
          const b = $('#cs-luu'), n = Object.keys(self.sua).length; b.disabled = !n; b.textContent = '💾 Lưu ' + (n ? n + ' thay đổi' : 'thay đổi');
        };
        $$('#cs-bang tbody tr').forEach(tr => {
          $('.cs-l', tr).onchange = () => { $('.cs-t', tr).setAttribute('list', 'dl-' + $('.cs-l', tr).value); ghi(tr); };
          $('.cs-t', tr).oninput = () => ghi(tr);
          $('.cs-t', tr).onblur = () => { const i = $('.cs-t', tr); if (i.value && i.value === i.value.toLowerCase()) { i.value = hienTen(i.value); ghi(tr); } };
          $('.cs-a', tr).onchange = () => ghi(tr);
          const g = $('.cs-g', tr); if (g) g.onclick = () => nhanGoiY(tr);
          const gi = $('.cs-giu', tr); if (gi) gi.onclick = () => {
            const x = self._rows.find(r => r.R.key === tr.dataset.k), lop = $('.cs-l', tr).value;
            if (!lop) return toast('Cô chọn lớp đúng trước');
            self.sua[tr.dataset.k] = { lop: lop, ten: $('.cs-t', tr).value.trim() || x.ht.ten, an: false, giu: true };
            tr.style.background = '#fffbea'; const b = $('#cs-luu'), n = Object.keys(self.sua).length; b.disabled = !n; b.textContent = '💾 Lưu ' + n + ' thay đổi';
          };
        });
        function nhanGoiY(tr) {
          const x = self._rows.find(r => r.R.key === tr.dataset.k);
          if (x.gy.an) $('.cs-a', tr).checked = true;
          else { if (x.gy.lop) $('.cs-l', tr).value = x.gy.lop; if (x.gy.ten) $('.cs-t', tr).value = x.gy.ten; $('.cs-a', tr).checked = false; }
          ghi(tr);
        }
        $('#cs-nhan').onclick = () => {
          let n = 0, m = 0;
          $$('#cs-bang tbody tr').forEach(tr => { if (!$('.cs-g', tr)) return; const x = self._rows.find(r => r.R.key === tr.dataset.k); if (x.gy.tin >= 1) { nhanGoiY(tr); n++; } else m++; });
          toast(n ? 'Đã điền ' + n + ' gợi ý chắc chắn – xem lại rồi bấm Lưu' + (m ? '. Còn ' + m + ' gợi ý "gần giống" cô bấm từng dòng' : '') : (m ? 'Còn ' + m + ' gợi ý "gần giống" – cô bấm từng dòng để xác nhận' : 'Không có gợi ý nào'), 5000);
        };
        const h = $('#cs-huy'); if (h) h.onclick = () => { self.sua = {}; veLaiGiu(); };
        $('#cs-luu').onclick = async () => {
          const theoLop = {};
          for (const k of Object.keys(self.sua)) {
            const v = self.sua[k], R = Q.raw[k]; if (!R) continue;
            if (!v.an && (!v.lop || !v.ten)) { toast('Dòng "' + Object.keys(R.ten)[0] + '" thiếu lớp hoặc họ tên đúng'); return; }
            const b = theoLop[R.lopRaw] = theoLop[R.lopRaw] || Object.assign({}, (Q.luu.gopten || {})[R.lopRaw] || {});
            b[k] = v.an ? '__an' : v.lop + '|' + hienTen(v.ten);
          }
          const nut = $('#cs-luu'); nut.disabled = true; nut.textContent = 'Đang lưu…';
          try { for (const l of Object.keys(theoLop)) await luuDuLieu('gopten', l, theoLop[l]); self.sua = {}; dungDuLieu(); veLaiGiu(); toast('Đã lưu – mọi báo cáo dùng tên, lớp mới'); }
          catch (e) { nut.disabled = false; nut.textContent = '💾 Lưu thay đổi'; }
        };
        // danh sách lớp
        $('#cs-dslop').onchange = e => { self.lop = e.target.value; veLai(); };
        $('#cs-them').onclick = () => { const l = chuanLop($('#cs-moi').value); if (laLopChuan(l)) { Q.luu.danhsach[l] = Q.luu.danhsach[l] || []; self.lop = l; veLai(); } else toast('Lớp phải có dạng 4A1, 5B, 12A2…'); };
        $('#cs-taods').onclick = () => {
          const ten = Object.values(Q.students).filter(s => s.lop === lopDS && s.att.length).map(s => s.ten).sort(soSanhTen);
          const con = rows.filter(x => (x.tt === 'can' || x.tt === 'goiy') && (x.gy.lop === lopDS || x.ht.lop === lopDS)).length;
          $('#cs-ds').value = ten.map((t, i) => (i + 1) + '. ' + t).join('\n');
          toast(con ? 'Lưu ý: lớp ' + lopDS + ' còn ' + con + ' tên chưa xử lý ở bảng trên – nên nhận gợi ý / sửa trước rồi mới tạo danh sách, kẻo có tên trùng.' : 'Đã điền ' + ten.length + ' em – xem lại, xoá em không thuộc lớp rồi bấm Lưu danh sách', 7000);
        };
        $('#cs-luuds').onclick = async () => {
          const ten = $('#cs-ds').value.split(/\r?\n/).map(x => x.replace(/^\s*\d+[.)\-\s]*/, '').replace(/\t.*$/, '').trim()).filter(x => /\p{L}/u.test(x)).map(x => x === x.toLowerCase() || x === x.toUpperCase() ? hienTen(x) : x.replace(/\s+/g, ' '));
          await luuDuLieu('danhsach', lopDS, ten.length ? ten : null); dungDuLieu(); veLaiGiu();
        };
        const xd = $('#cs-xoads'); if (xd) xd.onclick = async () => { if (confirm('Xoá danh sách lớp ' + lopDS + '?')) { await luuDuLieu('danhsach', lopDS, null); dungDuLieu(); veLaiGiu(); } };
        const gl = $('#cs-goplop'); if (gl) gl.onclick = async () => {
          const m = Object.assign({}, (Q.luu.gopten || {}).__lop || {});
          $$('select[data-lop]').forEach(sel => { if (sel.value) m[sel.dataset.lop] = sel.value; else delete m[sel.dataset.lop]; });
          await luuDuLieu('gopten', '__lop', Object.keys(m).length ? m : null); dungDuLieu(); veLaiGiu();
        };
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
