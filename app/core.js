/* Trang quản lý Phiếu bài tập Online – lõi: gọi dữ liệu, chuẩn hoá, bộ lọc, khối hiển thị */
'use strict';
const Q = {
  gv: (window.GV || new URLSearchParams(location.search).get('gv') || '').toLowerCase(),
  k: '', info: null, sets: [], luu: null, att: [], lessons: {}, students: {}, classes: [],
  view: 'tongquan', charts: [], report: null, f: null, lastLoad: null
};
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt1 = x => (x == null || isNaN(x)) ? '–' : (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const median = a => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const tg = s => { if (s == null || isNaN(s)) return '–'; s = Math.round(s); return Math.floor(s / 60) + 'p' + String(s % 60).padStart(2, '0') + 's'; };
const p2 = n => String(n).padStart(2, '0');
const dstr = d => d ? p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear() : '';
const dtstr = d => d ? dstr(d) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) : '';
const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const dayKey = d => iso(d);
const khongDau = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const uid = () => Math.random().toString(36).slice(2, 10);

// ---------- chuẩn hoá tên / lớp ----------
// Bỏ dấu kiểu cũ / kiểu mới coi là một: hòa = hoà, thủy = thuỷ, khỏe = khoẻ
const DAU_KIEU = [['òa', 'oà'], ['óa', 'oá'], ['ỏa', 'oả'], ['õa', 'oã'], ['ọa', 'oạ'], ['òe', 'oè'], ['óe', 'oé'], ['ỏe', 'oẻ'], ['õe', 'oẽ'], ['ọe', 'oẹ'],
  ['ùy', 'uỳ'], ['úy', 'uý'], ['ủy', 'uỷ'], ['ũy', 'uỹ'], ['ụy', 'uỵ']];
function chuanDau(t) { DAU_KIEU.forEach(p => { if (t.indexOf(p[0]) >= 0) t = t.split(p[0]).join(p[1]); }); return t; }
function chuanTen(s) {   // khoá so khớp: thường, bỏ biểu tượng, bỏ số (tên "Nam 2" = làm lại), gọn khoảng trắng, đồng bộ kiểu bỏ dấu
  return chuanDau(String(s || '').normalize('NFC').toLowerCase()).replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}
function coDau(s) { return /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i.test(String(s).normalize('NFC')); }
function hienTen(s) {    // hiển thị: Viết Hoa Đầu Mỗi Chữ, bỏ biểu tượng
  const t = String(s || '').normalize('NFC').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim().replace(/\s+\d+$/, '');
  return t.toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}
function chuanLop(s) {
  let t = String(s || '').normalize('NFC').toUpperCase().replace(/^\s*(VD|VÍ DỤ)\s*:?\s*/u, '').replace(/^\s*L[ỚO]P\s*/u, '').replace(/[\s.\-_:]/g, '');
  return t || '?';
}
function laLopChuan(l) { const m = String(l).match(/^(\d{1,2})[A-Z]{1,2}\d{0,2}$/); return !!m && +m[1] >= 1 && +m[1] <= 12; }
function laLuotThu(ten) {
  const t = chuanTen(ten);
  return !t || t.length < 2 || /^(test|thu|thử|kiểm tra|kiem tra|abc|aaa|a|b)( |$)/.test(t) || /kiểm tra báo cáo/.test(t);
}
function xepLoai(d) { return d >= 8 ? 0 : d >= 6.5 ? 1 : d >= 5 ? 2 : 3; }
const LOAI = ['Tốt (≥ 8)', 'Khá (6,5–8)', 'Đạt (5–6,5)', 'Cần cố gắng (< 5)'];
const LOAI_NGAN = ['Tốt', 'Khá', 'Đạt', 'Cần cố gắng'];
const LOAI_MAU = ['#0aac23', '#257de0', '#f2a600', '#dc3c3d'];
function scCls(d) { return ['sc-g', 'sc-k', 'sc-d', 'sc-b'][xepLoai(d)]; }
function bCls(d) { return ['b8', 'b65', 'b5', 'b0'][xepLoai(d)]; }
const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];

// ---------- gọi cầu nối ----------
async function apiGet(params) {
  const u = new URL(window.API);
  Object.keys(params).forEach(k => u.searchParams.set(k, params[k]));
  const r = await fetch(u.toString(), { redirect: 'follow' });
  if (!r.ok) throw new Error('Mạng lỗi (' + r.status + ')');
  return r.json();
}
async function apiPost(body) {
  const r = await fetch(window.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(Object.assign({ gv: Q.gv, k: Q.k }, body)) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.loi || 'Không lưu được');
  return j;
}
async function luuDuLieu(loai, khoa, duLieu) {
  if (duLieu == null) delete Q.luu[loai][khoa]; else Q.luu[loai][khoa] = duLieu;
  try { await apiPost({ act: 'luu', loai: loai, khoa: khoa, du_lieu: duLieu }); toast('Đã lưu'); }
  catch (e) { toast('Chưa lưu được: ' + e.message); throw e; }
}

// ---------- tải dữ liệu ----------
async function taiTatCa(moi) {
  const box = $('#loading'); box.classList.remove('hidden');
  const sets = Q.sets; let xong = 0;
  const cap = (t) => { $('#ld-t').textContent = t; $('#ld-bar').style.width = pct(xong, sets.length) + '%'; };
  cap('Đang tải dữ liệu ' + sets.length + ' bộ…');
  const hang = sets.slice(); const loi = [];
  async function chay() {
    while (hang.length) {
      const s = hang.shift();
      try {
        const j = await apiGet({ act: 'bo', gv: Q.gv, k: Q.k, bo: s.ma, moi: moi ? 1 : 0 });
        if (!j.ok) throw new Error(j.loi);
        s.data = j;
      } catch (e) { loi.push(s.mon + ': ' + e.message); s.data = s.data || null; }
      xong++; cap('Đã tải ' + xong + '/' + sets.length + ' bộ (' + s.mon + ')');
    }
  }
  await Promise.all([chay(), chay(), chay()]);
  box.classList.add('hidden');
  if (loi.length) toast('Một số bộ chưa tải được: ' + loi.join('; '), 6000);
  Q.lastLoad = new Date();
  dungDuLieu();
}

function dungDuLieu() {
  const an = new Set(Object.keys(Q.luu.an || {}).reduce((a, k) => a.concat(Q.luu.an[k] || []), []));
  const gop = {}; Object.keys(Q.luu.gopten || {}).forEach(k => { if (k !== '__lop') Object.assign(gop, Q.luu.gopten[k] || {}); });
  const gopLop = (Q.luu.gopten || {}).__lop || {};
  const raw = {};   // mỗi cặp (lớp gõ, tên gõ) đã chuẩn hoá khoá → 1 dòng ở màn Chuẩn hoá
  const att = [], lessons = {}, students = {};
  Q.sets.forEach((s, si) => {
    s.color = SERIES[si % SERIES.length];
    s.monNgan = s.mon.replace('Tiếng Việt', 'TV').replace('Tiếng Anh', 'TA');
    const d = s.data; if (!d) return;
    s.bai = d.bai.map((b, i) => {
      const L = { key: s.ma + '|' + b[0], bo: s.ma, set: s, tab: b[0], ten: catTenBai(b[1], s.mon) || b[0], loai: b[2], link: b[3], stt: b[4], n: b[5], muc: [b[6], b[7], b[8]], thuTu: i };
      L.ngan = tenNgan(L); lessons[L.key] = L; return L;
    }).sort((a, b) => a.stt - b.stt || a.thuTu - b.thuTu);
    d.luot.forEach(r => {
      const L = lessons[s.ma + '|' + r[3]]; if (!L) return;
      const lopRaw = chuanLop(r[1]), rawKey = lopRaw + '|' + chuanTen(r[2]);
      let lop = lopRaw, anLop = false, tenSua = null;
      const m = gop[rawKey];
      if (m === '__an') anLop = true;
      else if (m) { const i = m.indexOf('|'); lop = m.slice(0, i); tenSua = m.slice(i + 1); }
      else if (gopLop[lopRaw] === '__an') anLop = true;
      else if (gopLop[lopRaw]) lop = gopLop[lopRaw];
      let sk = lop + '|' + chuanTen(tenSua || r[2]);
      if (!m && gop[sk] && gop[sk] !== '__an') { const v = gop[sk], i = v.indexOf('|'); lop = v.slice(0, i); if (/[A-ZĐ]/.test(v.slice(i + 1))) tenSua = v.slice(i + 1); sk = lop + '|' + chuanTen(v.slice(i + 1)); }
      if (tenSua && !/[A-ZĐ]/.test(tenSua)) tenSua = null;   // bản gộp cũ chỉ lưu khoá, không lưu cách viết
      let R = raw[rawKey]; if (!R) R = raw[rawKey] = { key: rawKey, lopRaw: lopRaw, ten: {}, n: 0, last: null, ids: [], daSua: m != null };
      R.ten[r[2]] = (R.ten[r[2]] || 0) + 1; R.n++; R.ids.push(r[11]);
      const tt = r[0] ? new Date(r[0]) : null; if (tt && (!R.last || tt > R.last)) R.last = tt;
      const a = {
        set: s, bo: s.ma, L: L, t: r[0] ? new Date(r[0]) : null, lopGoc: r[1], lop: sk.split('|')[0], tenGoc: r[2], sk: sk,
        diem: Number(r[4]) || 0, dung: r[5], dau: r[6], tong: r[7] || L.n, giay: r[8], nop: r[9] === 1, dalam: r[10], id: r[11], lan: r[12],
        muc: [r[13], r[14], r[15]], ans: r[16] || '', lopNhap: lopRaw, rawKey: rawKey, tenSua: tenSua, thu: anLop || (!m && laLuotThu(r[2])) || an.has(r[11])
      };
      att.push(a);
      R.sk = sk; R.thu = a.thu;
      if (a.thu) return;
      let st = students[sk];
      if (!st) st = students[sk] = { sk: sk, lop: a.lop, tenDem: {}, att: [] };
      st.tenDem[a.tenGoc] = (st.tenDem[a.tenGoc] || 0) + 1;
      if (a.tenSua) st.tenSua = a.tenSua;
      st.att.push(a);
    });
  });
  // tên hiển thị = cách viết hay dùng nhất; danh sách lớp chuẩn của cô thắng
  const ds = Q.luu.danhsach || {};
  Object.keys(ds).forEach(lop => (ds[lop] || []).forEach(ten => {
    const sk = lop + '|' + chuanTen(ten);
    if (!students[sk]) students[sk] = { sk: sk, lop: lop, tenDem: {}, att: [] };
    students[sk].tenChuan = ten; students[sk].coTrongDS = true;
  }));
  Object.values(students).forEach(st => {
    const best = Object.keys(st.tenDem).sort((a, b) => st.tenDem[b] - st.tenDem[a])[0];
    st.ten = st.tenChuan || st.tenSua || hienTen(best || st.sk.split('|')[1]);
    st.att.sort((a, b) => (a.t || 0) - (b.t || 0));
  });
  att.forEach(a => { a.ten = students[a.sk] ? students[a.sk].ten : hienTen(a.tenGoc); });
  Q.att = att; Q.lessons = lessons; Q.students = students; Q.raw = raw;
  Q.classes = Array.from(new Set(Object.values(students).map(s => s.lop))).sort((a, b) => (laLopChuan(b) - laLopChuan(a)) || soSanhLop(a, b));
}
function soSanhLop(a, b) { return a.localeCompare(b, 'vi', { numeric: true }); }
function catTenBai(t, mon) {
  t = String(t || '');
  return t.replace(new RegExp('^\\s*' + mon.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*[–-]\\s*'), '').replace(/^\[Dùng thử\]\s*/, '').trim();
}
function tenNgan(L) {
  const m = L.tab.match(/_(Bai|Unit)?0*(\d+)$/i), d = L.tab.match(/_(GK1|CK1|GK2|CN|GK|CK)De(\d+)$/i);
  if (d) return L.set.monNgan + ' ' + d[1].toUpperCase() + ' Đề ' + d[2];
  if (m) return L.set.monNgan + ' Bài ' + m[2];
  return L.set.monNgan + ' ' + L.ten.slice(0, 18);
}
function laDe(L) { return /De\d+$/i.test(L.tab) || /^Đề/i.test(L.loai || ''); }

// ---------- bộ lọc ----------
const F0 = { bo: '', lop: '', bai: '', tu: '', den: '', tt: 'nop', d1: '', d2: '', ten: '', lan: 'tatca', thu: false };
function locLuot(f, opt) {
  f = f || Q.f; opt = opt || {};
  const tu = f.tu ? new Date(f.tu + 'T00:00:00') : null, den = f.den ? new Date(f.den + 'T23:59:59') : null;
  const ten = chuanTen(f.ten), d1 = f.d1 === '' ? null : Number(String(f.d1).replace(',', '.')), d2 = f.d2 === '' ? null : Number(String(f.d2).replace(',', '.'));
  let a = Q.att.filter(x => {
    if (x.thu && !f.thu) return false;
    if (f.bo && x.bo !== f.bo) return false;
    if (f.lop && x.lop !== f.lop) return false;
    if (f.bai && x.L.key !== f.bai) return false;
    if (tu && (!x.t || x.t < tu)) return false;
    if (den && (!x.t || x.t > den)) return false;
    if (!opt.boTrangThai) { if (f.tt === 'nop' && !x.nop) return false; if (f.tt === 'dang' && x.nop) return false; }
    if (ten && chuanTen(x.ten).indexOf(ten) < 0 && khongDau(chuanTen(x.ten)).indexOf(khongDau(ten)) < 0) return false;
    if (d1 != null && !isNaN(d1) && x.diem < d1) return false;
    if (d2 != null && !isNaN(d2) && x.diem > d2) return false;
    return true;
  });
  return chonLan(a, f.lan);
}
function chonLan(a, lan) {
  if (!lan || lan === 'tatca') return a;
  const g = {};
  a.forEach(x => { const k = x.sk + '#' + x.L.key; (g[k] = g[k] || []).push(x); });
  return Object.values(g).map(arr => {
    const nop = arr.filter(x => x.nop), use = nop.length ? nop : arr;
    if (lan === 'dau') return use.reduce((m, x) => (x.t || 0) < (m.t || 0) ? x : m);
    if (lan === 'moi') return use.reduce((m, x) => (x.t || 0) > (m.t || 0) ? x : m);
    return use.reduce((m, x) => x.diem > m.diem ? x : m);
  });
}

function oChon(id, label, cls, opts, val) {
  return `<label class="fld ${cls}"><span>${label}</span><select id="${id}">${opts.map(o => `<option value="${esc(o[0])}"${String(o[0]) === String(val) ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`;
}
function oNhap(id, label, cls, type, val, ph) {
  return `<label class="fld ${cls}"><span>${label}</span><input id="${id}" type="${type}" value="${esc(val)}" placeholder="${esc(ph || '')}"></label>`;
}
function dsBo(them) { return [['', them || 'Tất cả môn']].concat(Q.sets.filter(s => s.data).map(s => [s.ma, s.mon])); }
function dsLop(them) { return [['', them || 'Tất cả lớp']].concat(Q.classes.map(l => [l, 'Lớp ' + l])); }
function dsBai(bo, them) {
  const s = Q.sets.find(x => x.ma === bo);
  if (!s || !s.bai) return [['', them || 'Tất cả bài / đề']];
  return [['', them || 'Tất cả bài / đề']].concat(s.bai.map(L => [L.key, (laDe(L) ? '' : '') + L.ten]));
}

// Thanh lọc dùng chung. opts: { an: ['tt','diem',…] } để ẩn ô không cần
function thanhLoc(opts) {
  const f = Q.f, an = new Set((opts && opts.an) || []);
  const h = [];
  if (!an.has('bo')) h.push(oChon('f-bo', 'Môn', 'w1', dsBo(), f.bo));
  if (!an.has('lop')) h.push(oChon('f-lop', 'Lớp', 'w1', (opts && opts.lopBatBuoc) ? Q.classes.map(l => [l, 'Lớp ' + l]) : dsLop(), f.lop));
  if (!an.has('bai')) h.push(oChon('f-bai', 'Bài / đề', 'w2', dsBai(f.bo, f.bo ? '' : 'Chọn môn trước để lọc bài'), f.bai));
  if (!an.has('ngay')) h.push(oNhap('f-tu', 'Từ ngày', 'wd', 'date', f.tu), oNhap('f-den', 'Đến ngày', 'wd', 'date', f.den));
  if (!an.has('tt')) h.push(oChon('f-tt', 'Trạng thái', 'w1', [['nop', 'Đã nộp'], ['dang', 'Đang làm dở'], ['tatca', 'Tất cả']], f.tt));
  if (!an.has('lan')) { const L = [['dau', 'Lần đầu'], ['cao', 'Điểm cao nhất'], ['moi', 'Lần gần nhất']]; h.push(opts && opts.motLan ? oChon('f-lan', 'Mỗi bài tính theo', 'w1', L, f.lan === 'tatca' ? 'cao' : f.lan) : oChon('f-lan', 'Lấy lần làm', 'w1', [['tatca', 'Mọi lần']].concat(L), f.lan)); }
  if (!an.has('diem')) h.push(`<label class="fld w0"><span>Điểm từ – đến</span><div class="row-pair"><input id="f-d1" type="text" inputmode="decimal" value="${esc(f.d1)}" placeholder="0" style="width:58px"><input id="f-d2" type="text" inputmode="decimal" value="${esc(f.d2)}" placeholder="10" style="width:58px"></div></label>`);
  if (!an.has('ten')) h.push(oNhap('f-ten', 'Tìm tên học sinh', 'w1', 'search', f.ten, 'Nhập tên…'));
  h.push(`<button class="btn sm chip-reset" id="f-reset" title="Bỏ mọi bộ lọc">↺ Bỏ lọc</button>`);
  return `<div class="filters" id="filters">${h.join('')}</div>`;
}
function ganLoc(rerender) {
  const map = { 'f-bo': 'bo', 'f-lop': 'lop', 'f-bai': 'bai', 'f-tu': 'tu', 'f-den': 'den', 'f-tt': 'tt', 'f-lan': 'lan', 'f-d1': 'd1', 'f-d2': 'd2', 'f-ten': 'ten' };
  Object.keys(map).forEach(id => {
    const el = document.getElementById(id); if (!el) return;
    const ev = el.tagName === 'SELECT' || el.type === 'date' ? 'change' : 'input';
    let t;
    el.addEventListener(ev, () => {
      Q.f[map[id]] = el.value;
      if (id === 'f-bo') Q.f.bai = '';
      clearTimeout(t); t = setTimeout(() => { luuLoc(); rerender(); }, ev === 'input' ? 300 : 0);
    });
  });
  const r = $('#f-reset'); if (r) r.onclick = () => { const lop = Q.f.lop; Q.f = Object.assign({}, F0); if (rerender.giuLop) Q.f.lop = lop; luuLoc(); rerender(); };
}
function luuLoc() { try { sessionStorage.setItem('ql_f_' + Q.gv, JSON.stringify(Q.f)); } catch (e) { } }

// ---------- khối hiển thị (dùng chung cho màn hình + PDF + Word + Excel) ----------
// block: {t:'kpi',items:[[nhãn, giá trị, ghi chú]]} | {t:'chart',title,cap,cfg,tall,legend} | {t:'table',title,cap,head,rows,align,html,maxRows}
//        {t:'matrix',title,cap,head,rows(cells:{v,c})} | {t:'text',title,text,edit,onSave} | {t:'note',html} | {t:'brk'} | {t:'h',text,sub}
//        {t:'grid',cols:2,items:[block…]}
function veKhoi(blocks, el) {
  Q.charts.forEach(c => c.destroy()); Q.charts = [];
  el.innerHTML = blocks.map((b, i) => khoiHTML(b, 'b' + i)).join('');
  blocks.forEach((b, i) => ganKhoi(b, 'b' + i));
}
function khoiHTML(b, id) {
  if (b.t === 'grid') return `<div class="grid g${b.cols || 2} block">${b.items.map((x, j) => khoiHTML(x, id + '_' + j)).join('')}</div>`;
  if (b.t === 'kpi') return `<div class="kpis">${b.items.map(k => `<div class="kpi"><div class="k">${esc(k[0])}</div><div class="v">${esc(k[1])}</div>${k[2] ? `<div class="d">${esc(k[2])}</div>` : ''}</div>`).join('')}</div>`;
  if (b.t === 'brk' || b.t === 'pdfonly') return '';
  if (b.t === 'h') return `<div class="block" style="margin-top:6px"><h3 style="margin:0">${esc(b.text)}</h3>${b.sub ? `<div class="cap" style="color:var(--ink3);font-size:13px">${esc(b.sub)}</div>` : ''}</div>`;
  if (b.t === 'note') return `<div class="note block">${b.html}</div>`;
  const head = (b.title ? `<h3>${esc(b.title)}</h3>` : '') + (b.cap ? `<div class="cap">${esc(b.cap)}</div>` : '');
  if (b.t === 'chart') {
    const lg = b.legend ? `<div class="legend">${b.legend.map(l => `<span><i style="background:${l[1]}"></i>${esc(l[0])}</span>`).join('')}</div>` : '';
    return `<div class="card block">${head}${lg}<div class="chartbox${b.tall ? ' tall' : ''}" ${b.h ? `style="height:${b.h}px"` : ''}><canvas id="${id}_c"></canvas></div></div>`;
  }
  if (b.t === 'table') {
    if (!b.rows.length) return `<div class="card block">${head}<div class="empty">${esc(b.empty || 'Chưa có dữ liệu phù hợp bộ lọc.')}</div></div>`;
    const al = b.align || [];
    const rows = b.html || b.rows.map(r => r.map(esc));
    const max = b.maxRows || 100000;
    return `<div class="card block">${head}<div class="tbl-wrap" ${b.scrollH ? `style="max-height:${b.scrollH}px"` : ''}><table class="t"><thead><tr>${b.head.map((h, j) => `<th class="${al[j] || ''}${b.sortable ? ' sort' : ''}" data-j="${j}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0, max).map(r => `<tr>${r.map((c, j) => `<td class="${al[j] || ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${b.footer || ''}</div>`;
  }
  if (b.t === 'matrix') {
    if (!b.rows.length) return `<div class="card block">${head}<div class="empty">Chưa có dữ liệu.</div></div>`;
    return `<div class="card block">${head}${b.legendHTML || ''}<div class="tbl-wrap" style="max-height:${b.scrollH || 520}px;border:0"><table class="mx"><thead><tr>${b.head.map((h, j) => `<th ${j === 0 ? 'style="left:0;z-index:2;text-align:left"' : `title="${esc(b.headTitle ? b.headTitle[j] : h)}"`}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr><td class="name">${esc(r[0])}</td>${r.slice(1).map(c => `<td class="${c.c || ''}" title="${esc(c.tip || '')}">${esc(c.v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  }
  if (b.t === 'text') {
    return `<div class="card block">${head}${b.edit ? `<div class="edit" contenteditable="true" id="${id}_e">${esc(b.text)}</div><div class="cap" style="margin:6px 0 0">Cô sửa trực tiếp ở khung trên – tự lưu khi bấm ra ngoài.</div>` : `<div style="white-space:pre-wrap">${esc(b.text)}</div>`}</div>`;
  }
  return '';
}
function ganKhoi(b, id) {
  if (b.t === 'grid') return b.items.forEach((x, j) => ganKhoi(x, id + '_' + j));
  if (b.t === 'chart') {
    const c = document.getElementById(id + '_c'); if (!c) return;
    const ch = new Chart(c, b.cfg); b.chart = ch; Q.charts.push(ch);
  }
  if (b.t === 'text' && b.edit) {
    const e = document.getElementById(id + '_e');
    e.addEventListener('blur', () => { const v = e.innerText.trim(); if (v !== b.text) { b.text = v; b.onSave && b.onSave(v); } });
    b.getText = () => e.innerText.trim();
  }
  if (b.t === 'table' && b.sortable) {
    const tb = document.getElementById(id); // không dùng
  }
  if (b.onMount) b.onMount();
}

// ---------- biểu đồ: mặc định ----------
function chartDefaults() {
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  Chart.defaults.font.size = 12;
  Chart.defaults.color = '#5f5b72';
  Chart.defaults.borderColor = '#ebe9f3';
  Chart.defaults.plugins.legend.display = false;
  Chart.defaults.plugins.tooltip.backgroundColor = '#1f1d2b';
  Chart.defaults.plugins.tooltip.padding = 9;
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
  Chart.defaults.maintainAspectRatio = false;
  Chart.defaults.animation = { duration: 250 };
  Chart.defaults.elements.bar.borderRadius = 4;
  Chart.defaults.elements.bar.borderSkipped = 'start';
  Chart.defaults.elements.line.borderWidth = 2;
  Chart.defaults.elements.point.radius = 3;
  Chart.defaults.elements.point.hoverRadius = 6;
  Chart.defaults.interaction = { mode: 'nearest', intersect: false };
  Chart.register({
    id: 'nenTrang', beforeDraw(c) { const x = c.ctx; x.save(); x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.restore(); }
  });
}
function cotNgang(labels, data, opt) {
  opt = opt || {};
  return {
    type: 'bar', data: { labels: labels, datasets: [{ data: data, backgroundColor: opt.colors || opt.color || '#6b4ee6', maxBarThickness: 26, borderWidth: 0 }] },
    options: {
      indexAxis: opt.ngang ? 'y' : 'x',
      scales: {
        [opt.ngang ? 'x' : 'y']: { beginAtZero: true, max: opt.max, grid: { color: '#efedf6' }, ticks: { precision: 0, callback: opt.tickFmt } },
        [opt.ngang ? 'y' : 'x']: { grid: { display: false }, ticks: { autoSkip: !opt.noSkip, maxRotation: opt.rot == null ? 50 : opt.rot } }
      },
      plugins: { tooltip: { callbacks: { label: opt.tip || (c => ' ' + (opt.fmt ? opt.fmt(c.raw) : c.raw)) } } }
    }
  };
}

// ---------- tiện ích giao diện ----------
function toast(msg, ms) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), ms || 2200);
}
function hopThoai(title, html, acts) {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal"><h3>${esc(title)}</h3><div class="mbody">${html}</div><div class="acts"></div></div>`;
  const a = $('.acts', bg);
  (acts || [['Đóng', null]]).forEach(x => {
    const b = document.createElement('button'); b.className = 'btn' + (x[2] ? ' primary' : ''); b.textContent = x[0];
    b.onclick = async () => { if (x[1]) { const r = await x[1](bg); if (r === false) return; } bg.remove(); };
    a.appendChild(b);
  });
  bg.addEventListener('click', e => { if (e.target === bg) bg.remove(); });
  document.body.appendChild(bg);
  return bg;
}
async function chepChu(s) {
  try { await navigator.clipboard.writeText(s); toast('Đã chép'); }
  catch (e) { const t = document.createElement('textarea'); t.value = s; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); toast('Đã chép'); }
}
function taiScript(src) {
  return new Promise((ok, no) => {
    if (document.querySelector(`script[data-src="${src}"]`)) return ok();
    const s = document.createElement('script'); s.src = (window.APP_BASE || '../app/') + src; s.dataset.src = src;
    s.onload = ok; s.onerror = () => no(new Error('Không tải được ' + src)); document.head.appendChild(s);
  });
}
