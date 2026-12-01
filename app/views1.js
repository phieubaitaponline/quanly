/* Các màn hình (phần 1): Tổng quan · Kết quả · Theo lớp */
'use strict';
const VIEWS = {};

function hsCuaLop(lop) {   // danh sách lớp của cô (nếu có) + học sinh đã từng làm bài
  return Object.values(Q.students).filter(s => s.lop === lop).sort((a, b) => soSanhTen(a.ten, b.ten));
}
function soSanhTen(a, b) {
  const x = a.split(' '), y = b.split(' ');
  return (x[x.length - 1] || '').localeCompare(y[y.length - 1] || '', 'vi') || a.localeCompare(b, 'vi');
}
function linkHS(st, ten) { return `<a class="lnk" href="#hocsinh/${encodeURIComponent(st)}">${esc(ten)}</a>`; }
function pillLoai(d) { return `<span class="pill ${['p-good', 'p-brand', 'p-warn', 'p-bad'][xepLoai(d)]}">${LOAI_NGAN[xepLoai(d)]}</span>`; }
function diemHTML(d) { return `<span class="sc ${scCls(d)}">${fmt1(d)}</span>`; }
function giaoBaiList() { return Object.keys(Q.luu.giaobai || {}).map(k => Object.assign({ id: k }, Q.luu.giaobai[k])); }
function ngayHan(g) { return g.han ? new Date(g.han.length <= 10 ? g.han + 'T23:59:59' : g.han) : null; }

// Trạng thái bài giao theo học sinh: { lessonKey: attempt nộp sớm nhất }
function tienDoGiao(g) {
  const lops = g.lop || [], keys = (g.bai || []).map(t => g.bo + '|' + t);
  const tu = g.tu ? new Date(g.tu + 'T00:00:00') : null;
  const han = ngayHan(g);
  const kq = [];
  lops.forEach(lop => {
    const hs = hsCuaLop(lop).filter(s => s.coTrongDS || s.att.some(a => a.bo === g.bo));
    hs.forEach(s => {
      const xong = {}, tre = {};
      keys.forEach(k => {
        const nop = s.att.filter(a => a.L.key === k && a.nop && (!tu || !a.t || a.t >= tu)).sort((a, b) => a.t - b.t);
        if (nop.length) { xong[k] = nop[0]; if (han && nop[0].t > han) tre[k] = 1; }
      });
      kq.push({ s: s, lop: lop, xong: xong, tre: tre, du: keys.every(k => xong[k]), soXong: Object.keys(xong).length });
    });
  });
  return { keys: keys, hs: kq, han: han };
}

// ====================== TỔNG QUAN ======================
VIEWS.tongquan = {
  ten: 'Tổng quan', ic: '📊',
  render() {
    const f = Object.assign({}, Q.f, { tt: 'tatca', bai: '', ten: '', d1: '', d2: '', lan: 'tatca' });
    const a = locLuot(f), nop = a.filter(x => x.nop);
    const hs = new Set(a.map(x => x.sk));
    const now = new Date(), d7 = new Date(now - 7 * 864e5);
    const hs7 = new Set(a.filter(x => x.t && x.t >= d7).map(x => x.sk));
    const dang = a.filter(x => !x.nop);
    const giao = giaoBaiList().filter(g => !f.bo || g.bo === f.bo);
    const moGiao = giao.filter(g => { const h = ngayHan(g); return !h || h >= now; }).length;
    const blocks = [{
      t: 'kpi', items: [
        ['Học sinh đã làm bài', hs.size, 'Theo lớp + họ tên (đã gộp tên trùng)'],
        ['Lượt đã nộp', nop.length.toLocaleString('vi-VN'), (dang.length ? dang.length + ' lượt đang làm dở' : 'Không có lượt dở')],
        ['Điểm TB bài đã nộp', fmt1(avg(nop.map(x => x.diem))), 'Thang 10'],
        ['Thời gian làm phổ biến', tg(median(nop.map(x => x.giay).filter(x => x > 0))), 'Trung vị các lượt đã nộp'],
        ['Hoạt động 7 ngày qua', hs7.size + ' em', 'Có làm ít nhất 1 lượt'],
        ['Bài đang giao', moGiao, giao.length ? 'Tổng ' + giao.length + ' lượt giao' : 'Chưa giao bài nào trên web']
      ]
    }];
    // lượt nộp theo ngày (30 ngày gần nhất trong khoảng lọc)
    const den = f.den ? new Date(f.den + 'T00:00:00') : new Date(); den.setHours(0, 0, 0, 0);
    const tu = f.tu ? new Date(f.tu + 'T00:00:00') : new Date(den - 29 * 864e5);
    const ngays = []; for (let d = new Date(tu); d <= den && ngays.length < 120; d = new Date(d.getTime() + 864e5)) ngays.push(new Date(d));
    const demNgay = {}; nop.forEach(x => { if (x.t) { const k = dayKey(x.t); demNgay[k] = (demNgay[k] || 0) + 1; } });
    blocks.push({
      t: 'chart', title: 'Lượt nộp bài theo ngày', cap: dstr(tu) + ' – ' + dstr(den),
      cfg: cotNgang(ngays.map(d => p2(d.getDate()) + '/' + p2(d.getMonth() + 1)), ngays.map(d => demNgay[dayKey(d)] || 0), { color: '#6b4ee6', rot: 0, tip: c => ' ' + c.raw + ' lượt nộp' })
    });
    // theo môn
    const sets = Q.sets.filter(s => s.data && (!f.bo || s.ma === f.bo));
    const theoMon = sets.map(s => { const n = nop.filter(x => x.bo === s.ma); return { s: s, n: n, all: a.filter(x => x.bo === s.ma) }; });
    const theoMonCo = theoMon.filter(x => x.all.length);
    blocks.push({
      t: 'grid', cols: 2, items: [
        { t: 'chart', title: 'Lượt đã nộp theo môn', cfg: cotNgang(theoMonCo.map(x => x.s.mon), theoMonCo.map(x => x.n.length), { colors: theoMonCo.map(x => x.s.color), ngang: true, tip: c => ' ' + c.raw + ' lượt' }) },
        { t: 'chart', title: 'Điểm trung bình theo môn', cap: 'Bài đã nộp', cfg: cotNgang(theoMonCo.map(x => x.s.mon), theoMonCo.map(x => Math.round((avg(x.n.map(y => y.diem)) || 0) * 10) / 10), { colors: theoMonCo.map(x => x.s.color), ngang: true, max: 10, tip: c => ' Điểm TB ' + fmt1(c.raw) }) }
      ]
    });
    const pb = [0, 0, 0, 0]; nop.forEach(x => pb[xepLoai(x.diem)]++);
    const lops = Array.from(new Set(nop.map(x => x.lop))).sort(soSanhLop);
    blocks.push({
      t: 'grid', cols: 2, items: [
        { t: 'chart', title: 'Phân bố điểm các lượt đã nộp', legend: LOAI.map((l, i) => [l, LOAI_MAU[i]]), cfg: cotNgang(LOAI_NGAN, pb, { colors: LOAI_MAU, rot: 0, tip: c => ' ' + c.raw + ' lượt (' + pct(c.raw, nop.length) + '%)' }) },
        { t: 'chart', title: 'Lượt đã nộp theo lớp', cfg: cotNgang(lops.map(l => 'Lớp ' + l), lops.map(l => nop.filter(x => x.lop === l).length), { color: '#257de0', tip: c => ' ' + c.raw + ' lượt' }) }
      ]
    });
    blocks.push({
      t: 'table', title: 'Tổng hợp theo môn', head: ['Môn', 'Bài/đề có HS làm', 'Học sinh', 'Lượt nộp', 'Đang làm dở', 'Điểm TB', 'Thời gian phổ biến', 'Lần làm gần nhất'],
      align: ['', 'n', 'n', 'n', 'n', 'n', 'n', 'nowrap'],
      rows: theoMon.map(x => [x.s.mon, new Set(x.all.map(y => y.L.key)).size, new Set(x.all.map(y => y.sk)).size, x.n.length, x.all.length - x.n.length,
        fmt1(avg(x.n.map(y => y.diem))), tg(median(x.n.map(y => y.giay).filter(y => y > 0))), dtstr(x.all.reduce((m, y) => !m || (y.t && y.t > m) ? y.t : m, null))])
    });
    const cb = canhBao(a);
    blocks.push({
      t: 'table', title: 'Cần chú ý', cap: 'Điểm TB dưới 5 (từ 2 bài) · Lâu không làm bài (trên 7 ngày) · Bỏ dở bài · Nộp quá nhanh mà điểm thấp',
      head: ['Loại', 'Học sinh', 'Lớp', 'Chi tiết'], align: ['nowrap', 'nowrap', 'nowrap', ''],
      rows: cb.map(c => [c.loai, c.ten, c.lop, c.ct]),
      html: cb.map(c => [`<span class="pill ${c.cls}">${esc(c.loai)}</span>`, linkHS(c.sk, c.ten), esc(c.lop), esc(c.ct)]),
      empty: 'Không có học sinh nào cần chú ý trong phạm vi lọc.', scrollH: 420
    });
    let canXL = 0; try { const d = VIEWS.danhsach.tinh().dem; canXL = d.can + d.goiy; } catch (e) { }
    if (canXL) blocks.unshift({ t: 'note', html: `🧹 Có <b>${canXL}</b> tên/lớp học sinh gõ chưa đúng (viết sai, không dấu, lớp sai…). Số học sinh và báo cáo sẽ chính xác hơn sau khi cô <a class="lnk" href="#danhsach">chuẩn hoá tên & lớp</a>.` });
    return { title: 'Tổng quan', sub: 'Số liệu tự cập nhật từ file báo cáo của cô', top: thanhLoc({ an: ['bai', 'tt', 'lan', 'diem', 'ten'] }), blocks: blocks };
  }
};

function canhBao(a) {
  const out = [], now = new Date();
  const theoHS = {}; a.forEach(x => (theoHS[x.sk] = theoHS[x.sk] || []).push(x));
  const tvBai = {}; a.filter(x => x.nop && x.giay > 0).forEach(x => (tvBai[x.L.key] = tvBai[x.L.key] || []).push(x.giay));
  Object.keys(tvBai).forEach(k => tvBai[k] = median(tvBai[k]));
  Object.keys(theoHS).forEach(sk => {
    const arr = theoHS[sk], st = Q.students[sk]; if (!st) return;
    const nop = arr.filter(x => x.nop);
    const best = chonLan(nop, 'cao');
    const tb = avg(best.map(x => x.diem));
    if (best.length >= 2 && tb < 5) out.push({ loai: 'Điểm thấp', cls: 'p-bad', sk: sk, ten: st.ten, lop: st.lop, ct: 'Điểm TB ' + fmt1(tb) + ' qua ' + best.length + ' bài', w: 1 });
    const cuoi = arr.reduce((m, x) => !m || (x.t && x.t > m) ? x.t : m, null);
    if (cuoi && now - cuoi > 7 * 864e5) out.push({ loai: 'Lâu không làm', cls: 'p-warn', sk: sk, ten: st.ten, lop: st.lop, ct: 'Lần cuối ' + dstr(cuoi) + ' (' + Math.floor((now - cuoi) / 864e5) + ' ngày)', w: 3 });
    const doBai = {}; arr.forEach(x => { const k = x.L.key; doBai[k] = doBai[k] || { nop: false, dang: null }; if (x.nop) doBai[k].nop = true; else if (!doBai[k].dang || x.t > doBai[k].dang.t) doBai[k].dang = x; });
    const bo = Object.values(doBai).filter(v => !v.nop && v.dang && v.dang.t && now - v.dang.t > 864e5).map(v => v.dang);
    if (bo.length) out.push({ loai: 'Bỏ dở', cls: 'p-mute', sk: sk, ten: st.ten, lop: st.lop, ct: bo.slice(0, 3).map(x => x.L.ngan + ' (' + x.dalam + '/' + x.tong + ' câu)').join(', ') + (bo.length > 3 ? '…' : ''), w: 4 });
    const nhanh = nop.filter(x => tvBai[x.L.key] && x.giay > 0 && x.giay < tvBai[x.L.key] * 0.25 && x.diem < 5);
    if (nhanh.length) out.push({ loai: 'Làm quá nhanh', cls: 'p-warn', sk: sk, ten: st.ten, lop: st.lop, ct: nhanh.slice(0, 3).map(x => x.L.ngan + ' ' + tg(x.giay) + ', ' + fmt1(x.diem) + 'đ').join('; '), w: 2 });
  });
  return out.sort((x, y) => x.w - y.w || soSanhLop(x.lop, y.lop) || soSanhTen(x.ten, y.ten));
}

// ====================== KẾT QUẢ (bảng lượt làm) ======================
VIEWS.ketqua = {
  ten: 'Kết quả & bộ lọc', ic: '🔎', trang: 0, sx: { j: 0, d: -1 },
  render() {
    const self = this;
    let a = locLuot();
    const cols = ['Thời gian', 'Lớp', 'Họ và tên', 'Môn', 'Bài / đề', 'Lần', 'Điểm', 'Đúng / tổng', 'Đúng ngay lần 1', 'Thời gian làm', 'Trạng thái'];
    const keyF = [x => x.t || 0, x => x.lop, x => x.ten, x => x.set.mon, x => x.L.stt + x.bo, x => x.lan, x => x.diem, x => x.dung, x => x.dau, x => x.giay, x => x.nop ? 1 : 0];
    const sx = this.sx;
    a.sort((x, y) => { const p = keyF[sx.j](x), q = keyF[sx.j](y); return (p > q ? 1 : p < q ? -1 : 0) * sx.d; });
    const n = a.length, per = 50, maxP = Math.max(0, Math.ceil(n / per) - 1);
    if (this.trang > maxP) this.trang = maxP;
    const page = a.slice(this.trang * per, this.trang * per + per);
    const nop = a.filter(x => x.nop);
    const rowsPlain = a.map(x => [dtstr(x.t), x.lop, x.ten, x.set.mon, x.L.ten, x.lan, fmt1(x.diem), x.dung + '/' + x.tong, x.dau, tg(x.giay), x.nop ? 'Đã nộp' : 'Đang làm (' + x.dalam + '/' + x.tong + ')']);
    const html = page.map(x => [esc(dtstr(x.t)), esc(x.lop), linkHS(x.sk, x.ten), esc(x.set.monNgan), `<span title="${esc(x.L.ten)}">${esc(x.L.ten.length > 46 ? x.L.ten.slice(0, 44) + '…' : x.L.ten)}</span>`, x.lan, diemHTML(x.diem), x.dung + '/' + x.tong, x.dau, tg(x.giay),
      x.nop ? '<span class="pill p-good">Đã nộp</span>' : `<span class="pill p-mute">Dở ${x.dalam}/${x.tong}</span>`]);
    const footer = `<div class="pager"><span>${n ? (this.trang * per + 1) + '–' + Math.min(n, this.trang * per + per) + ' / ' + n.toLocaleString('vi-VN') + ' lượt' : ''}</span><button class="btn sm" id="pg-p" ${this.trang ? '' : 'disabled'}>‹ Trước</button><button class="btn sm" id="pg-n" ${this.trang < maxP ? '' : 'disabled'}>Sau ›</button></div>`;
    const blocks = [
      { t: 'kpi', items: [['Số lượt (theo lọc)', n.toLocaleString('vi-VN')], ['Học sinh', new Set(a.map(x => x.sk)).size], ['Điểm TB (đã nộp)', fmt1(avg(nop.map(x => x.diem)))], ['Thời gian làm phổ biến', tg(median(nop.map(x => x.giay).filter(x => x > 0)))]] },
      { t: 'table', title: 'Danh sách lượt làm', cap: 'Bấm tiêu đề cột để sắp xếp · bấm tên để xem hồ sơ học sinh', head: cols, sortable: true, align: ['nowrap', 'nowrap', 'nowrap', 'nowrap', '', 'c', 'n', 'n', 'n', 'n', 'nowrap'], rows: rowsPlain, html: html, footer: footer, onMount() {
        $$('table.t th.sort').forEach(th => th.onclick = () => { const j = +th.dataset.j; sx.d = sx.j === j ? -sx.d : (j === 0 || j === 6 ? -1 : 1); sx.j = j; self.trang = 0; veLai(); });
        const p = $('#pg-p'), q = $('#pg-n'); if (p) p.onclick = () => { self.trang--; veLai(); }; if (q) q.onclick = () => { self.trang++; veLai(); };
      } }
    ];
    return { title: 'Kết quả & bộ lọc', sub: 'Mọi lượt làm bài – lọc theo môn, lớp, bài, ngày, điểm, tên', top: thanhLoc(), blocks: blocks, ngang: true, onFilter: () => { self.trang = 0; } };
  }
};

// ====================== THEO LỚP ======================
VIEWS.lop = {
  ten: 'Báo cáo theo lớp', ic: '🏫',
  render() {
    if (!Q.classes.length) return { title: 'Báo cáo theo lớp', blocks: [{ t: 'note', html: 'Chưa có học sinh nào làm bài.' }] };
    if (!Q.f.lop || Q.classes.indexOf(Q.f.lop) < 0) Q.f.lop = Q.classes[0];
    const lop = Q.f.lop;
    const lan = Q.f.lan === 'tatca' ? 'cao' : Q.f.lan;
    const f = Object.assign({}, Q.f, { tt: 'nop', bai: '', ten: '', d1: '', d2: '', lan: 'tatca' });
    const nopAll = locLuot(f);
    const nop = chonLan(nopAll, lan);
    const hs = hsCuaLop(lop).filter(s => s.coTrongDS || s.att.some(x => !Q.f.bo || x.bo === Q.f.bo));
    const coDS = hs.some(s => s.coTrongDS);
    const daLam = new Set(nop.map(x => x.sk));
    const baiKeys = Array.from(new Set(nop.map(x => x.L.key))).map(k => Q.lessons[k]).sort((x, y) => x.set === y.set ? x.stt - y.stt : Q.sets.indexOf(x.set) - Q.sets.indexOf(y.set));
    // giao bài của lớp
    const giao = giaoBaiList().filter(g => (g.lop || []).indexOf(lop) >= 0 && (!Q.f.bo || g.bo === Q.f.bo));
    let tongGiao = 0, xongGiao = 0;
    giao.forEach(g => { const t = tienDoGiao(Object.assign({}, g, { lop: [lop] })); t.hs.forEach(h => { tongGiao += t.keys.length; xongGiao += h.soXong; }); });
    const blocks = [{
      t: 'kpi', items: [
        [coDS ? 'Sĩ số (danh sách lớp)' : 'Học sinh đã từng làm', hs.length, coDS ? '' : 'Dán danh sách lớp để biết em nào chưa làm'],
        ['Đã làm ít nhất 1 bài', daLam.size, pct(daLam.size, hs.length) + '% lớp'],
        ['Lượt đã nộp', nopAll.length, 'Bài/đề khác nhau: ' + baiKeys.length],
        ['Điểm TB (' + ({ cao: 'điểm cao nhất', dau: 'lần đầu', moi: 'lần gần nhất' })[lan] + ')', fmt1(avg(nop.map(x => x.diem)))],
        ['Hoàn thành bài giao', giao.length ? pct(xongGiao, tongGiao) + '%' : '–', giao.length ? giao.length + ' lượt giao' : 'Chưa giao bài trên web']
      ]
    }];
    const tbBai = baiKeys.map(L => avg(nop.filter(x => x.L.key === L.key).map(x => x.diem)));
    const pb = [0, 0, 0, 0]; const tbHS = {};
    hs.forEach(s => { const d = nop.filter(x => x.sk === s.sk).map(x => x.diem); if (d.length) { tbHS[s.sk] = avg(d); pb[xepLoai(tbHS[s.sk])]++; } });
    blocks.push({
      t: 'grid', cols: 2, items: [
        { t: 'chart', title: 'Điểm trung bình theo bài', cap: baiKeys.length + ' bài/đề có học sinh nộp', cfg: cotNgang(baiKeys.map(L => L.ngan), tbBai.map(x => Math.round(x * 10) / 10), { colors: tbBai.map(x => LOAI_MAU[xepLoai(x)]), max: 10, tip: c => ' ' + baiKeys[c.dataIndex].ten + ': ' + fmt1(c.raw) }) },
        { t: 'chart', title: 'Xếp loại học sinh theo điểm TB', legend: LOAI.map((l, i) => [l, LOAI_MAU[i]]), cfg: cotNgang(LOAI_NGAN, pb, { colors: LOAI_MAU, rot: 0, tip: c => ' ' + c.raw + ' em' }) }
      ]
    });
    // bảng học sinh
    const rowsHS = hs.map((s, i) => {
      const my = nop.filter(x => x.sk === s.sk), d = my.map(x => x.diem);
      const cuoi = s.att.filter(x => !Q.f.bo || x.bo === Q.f.bo).reduce((m, x) => !m || (x.t && x.t > m) ? x.t : m, null);
      return { s: s, i: i, n: my.length, tb: d.length ? avg(d) : null, max: d.length ? Math.max.apply(null, d) : null, min: d.length ? Math.min.apply(null, d) : null, duoi5: d.filter(x => x < 5).length, cuoi: cuoi };
    });
    blocks.push({
      t: 'table', title: 'Danh sách học sinh lớp ' + lop, cap: 'Mỗi bài tính theo: ' + ({ cao: 'điểm cao nhất', dau: 'lần làm đầu tiên', moi: 'lần làm gần nhất' })[lan],
      head: ['STT', 'Họ và tên', 'Số bài đã nộp', 'Điểm TB', 'Cao nhất', 'Thấp nhất', 'Bài dưới 5', 'Lần làm gần nhất', 'Xếp loại'], align: ['c', 'nowrap', 'n', 'n', 'n', 'n', 'n', 'nowrap', ''],
      rows: rowsHS.map((r, i) => [i + 1, r.s.ten, r.n, r.tb == null ? 'Chưa làm' : fmt1(r.tb), fmt1(r.max), fmt1(r.min), r.duoi5, dtstr(r.cuoi), r.tb == null ? '' : LOAI_NGAN[xepLoai(r.tb)]]),
      html: rowsHS.map((r, i) => [i + 1, linkHS(r.s.sk, r.s.ten), r.n, r.tb == null ? '<span class="pill p-mute">Chưa làm</span>' : diemHTML(r.tb), fmt1(r.max), fmt1(r.min), r.duoi5 || '', esc(dtstr(r.cuoi)), r.tb == null ? '' : pillLoai(r.tb)])
    });
    // bảng điểm học sinh × bài
    blocks.push({
      t: 'matrix', title: 'Bảng điểm học sinh × bài', cap: 'Ô trống = chưa nộp · màu theo xếp loại', ngang: true,
      head: ['Học sinh'].concat(baiKeys.map(L => L.ngan.replace(L.set.monNgan + ' ', baiKeys.some(x => x.set !== L.set) ? L.set.monNgan + ' ' : ''))), headTitle: [''].concat(baiKeys.map(L => L.ten)),
      rows: hs.map(s => [s.ten].concat(baiKeys.map(L => { const x = nop.find(y => y.sk === s.sk && y.L.key === L.key); return x ? { v: fmt1(x.diem), c: bCls(x.diem), tip: L.ten } : { v: '', c: 'hnc', tip: L.ten + ': chưa nộp' }; })))
    });
    // câu sai nhiều nhất
    const cs = cauSaiNhieu(chonLan(nopAll, 'dau'), 10);
    blocks.push({
      t: 'table', title: 'Những câu cả lớp sai nhiều nhất', cap: 'Tính theo lần làm đầu tiên, bài có từ 3 lượt nộp – gợi ý phần cần dạy lại',
      head: ['Bài / đề', 'Câu', 'Mức', 'Sai', 'Đúng ngay lần 1', 'Số lượt'], align: ['', 'c', 'nowrap', 'n', 'n', 'n'],
      rows: cs.map(c => [c.L.set.monNgan + ' – ' + c.L.ten, 'Câu ' + (c.q + 1), c.muc, c.sai + '%', c.dung + '%', c.n]),
      html: cs.map(c => [`<a class="lnk" href="#cauhoi/${encodeURIComponent(c.L.key)}">${esc(c.L.set.monNgan + ' – ' + c.L.ten)}</a>`, 'Câu ' + (c.q + 1), esc(c.muc), `<span class="pill ${c.sai >= 50 ? 'p-bad' : 'p-warn'}">${c.sai}%</span>`, c.dung + '%', c.n]),
      empty: 'Chưa đủ dữ liệu (cần bài có từ 3 lượt nộp).'
    });
    // chưa làm bài giao
    if (giao.length) {
      const rows = [];
      giao.forEach(g => {
        const t = tienDoGiao(Object.assign({}, g, { lop: [lop] }));
        const chua = t.hs.filter(h => !h.du);
        rows.push([tenGiao(g), (g.han ? dtstr(ngayHan(g)) : 'Không hạn'), (t.hs.length - chua.length) + '/' + t.hs.length, chua.map(h => h.s.ten).join(', ') || 'Đủ cả lớp']);
      });
      blocks.push({ t: 'table', title: 'Bài đã giao cho lớp – ai chưa làm', head: ['Bài giao', 'Hạn nộp', 'Đã nộp đủ', 'Chưa nộp'], align: ['', 'nowrap', 'n', ''], rows: rows });
    }
    return { title: 'Báo cáo lớp ' + lop, sub: (Q.f.bo ? Q.sets.find(s => s.ma === Q.f.bo).mon : 'Tất cả môn') + (Q.f.tu || Q.f.den ? ' · ' + (Q.f.tu ? dstr(new Date(Q.f.tu)) : '…') + ' – ' + (Q.f.den ? dstr(new Date(Q.f.den)) : 'nay') : ''), top: thanhLoc({ an: ['bai', 'tt', 'diem', 'ten'], lopBatBuoc: true, motLan: true }), blocks: blocks, giuLop: true };
  }
};

function mucCau(L, q) {
  const m = L.muc || [0, 0, 0], s = m[0] + m[1] + m[2];
  if (!s || s !== L.n) return '';
  return q < m[0] ? 'Nhận biết' : q < m[0] + m[1] ? 'Thông hiểu' : 'Vận dụng';
}
function thongKeCau(arr, L) {
  const n = L.n || Math.max(0, ...arr.map(x => x.ans.length));
  const k = []; for (let q = 0; q < n; q++) k.push({ q: q, c1: 0, c2: 0, c0: 0, cn: 0 });
  arr.forEach(x => { for (let q = 0; q < n; q++) { const c = x.ans.charAt(q); if (c === '1') k[q].c1++; else if (c === '2') k[q].c2++; else if (c === '0') k[q].c0++; else k[q].cn++; } });
  return k;
}
function cauSaiNhieu(nopDau, top) {
  const theoBai = {}; nopDau.forEach(x => { if (x.ans) (theoBai[x.L.key] = theoBai[x.L.key] || []).push(x); });
  const out = [];
  Object.keys(theoBai).forEach(k => {
    const arr = theoBai[k]; if (arr.length < 3) return;
    const L = Q.lessons[k];
    thongKeCau(arr, L).forEach(c => { const n = c.c1 + c.c2 + c.c0; if (!n) return; out.push({ L: L, q: c.q, muc: mucCau(L, c.q), sai: pct(c.c0, n), dung: pct(c.c1, n), n: n }); });
  });
  return out.filter(c => c.sai >= 30).sort((a, b) => b.sai - a.sai || b.n - a.n).slice(0, top);
}
function tenGiao(g) {
  const s = Q.sets.find(x => x.ma === g.bo);
  const ten = (g.bai || []).map(t => { const L = Q.lessons[g.bo + '|' + t]; return L ? L.ten : t; });
  return (s ? s.mon + ': ' : '') + (ten.length > 2 ? ten.slice(0, 2).join('; ') + ' và ' + (ten.length - 2) + ' bài khác' : ten.join('; '));
}
