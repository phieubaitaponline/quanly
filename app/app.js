/* Khởi động: đăng nhập, khung trang, chuyển màn hình */
'use strict';
const LINK_DAT_HANG = window.LINK_DAT_HANG || 'https://phieubaitaponline.github.io/#mua';
const MENU = [
  ['Báo cáo'], ['tongquan'], ['ketqua'], ['lop'], ['hocsinh'], ['cauhoi'],
  ['Quản lý'], ['danhsach'], ['giaobai'], ['nhanxet'], ['link']
];

document.addEventListener('DOMContentLoaded', khoiDong);

function khoiDong() {
  document.title = 'Quản lý Phiếu bài tập Online';
  if (!Q.gv) { document.body.innerHTML = '<div class="login"><div class="login-box"><h1>Thiếu mã cô</h1><p>Link trang quản lý chưa đúng. Cô mở lại link được gửi.</p></div></div>'; return; }
  let nho = null; try { nho = localStorage.getItem('ql_k_' + Q.gv); } catch (e) { }
  const hk = new URLSearchParams(location.hash.replace(/^#\??/, '')).get('k');
  veDangNhap();
  if (hk || nho) dangNhap(hk || nho, true);
}

function veDangNhap(loi) {
  document.body.innerHTML = `<div class="login"><form class="login-box" id="lg">
    <div class="login-logo">📒</div><h1>Quản lý Phiếu bài tập Online</h1>
    <p>Xem kết quả học sinh, báo cáo lớp, xuất PDF/Word và nhắc phụ huynh.</p>
    <label for="lg-k">Mã quản lý của cô</label><input id="lg-k" type="password" autocomplete="current-password" placeholder="Nhập mã quản lý" autofocus>
    <label class="remember"><input type="checkbox" id="lg-nho" checked> Ghi nhớ trên máy này</label>
    <button class="btn primary big" id="lg-b">Vào trang quản lý</button><div class="err" id="lg-e">${esc(loi || '')}</div>
    <p class="login-dh">Chưa có bộ phiếu? <a href="${LINK_DAT_HANG}" target="_blank" rel="noopener">🛒 Đặt hàng tại đây</a></p></form></div>`;
  $('#lg').onsubmit = e => { e.preventDefault(); const k = $('#lg-k').value.trim(); if (k) dangNhap(k, false); };
}

async function dangNhap(k, tuDong) {
  const b = $('#lg-b'); if (b) { b.disabled = true; b.textContent = 'Đang kiểm tra…'; }
  try {
    const j = await apiGet({ act: 'vao', gv: Q.gv, k: k });
    if (!j.ok) throw new Error(j.loi || 'Mã quản lý chưa đúng.');
    Q.k = k; Q.info = j.gv; Q.luu = j.luu;
    const thuTuMon = m => /^Toán/.test(m) ? 0 : /^Tiếng Việt/.test(m) ? 1 : /^Tiếng Anh/.test(m) ? 2 : 3;
    Q.sets = j.bo.slice().sort((a, b) => (parseInt((a.mon.match(/\d+/) || [99])[0]) - parseInt((b.mon.match(/\d+/) || [99])[0])) || thuTuMon(a.mon) - thuTuMon(b.mon) || a.mon.localeCompare(b.mon, 'vi'));
    ['danhsach', 'giaobai', 'gopten', 'an', 'nhanxet', 'caidat'].forEach(x => Q.luu[x] = Q.luu[x] || {});
    try { if (tuDong || $('#lg-nho').checked) localStorage.setItem('ql_k_' + Q.gv, k); } catch (e) { }
    if (location.hash.indexOf('k=') >= 0) history.replaceState(null, '', location.pathname + location.search);
    try { Q.f = Object.assign({}, F0, JSON.parse(sessionStorage.getItem('ql_f_' + Q.gv) || '{}')); } catch (e) { Q.f = Object.assign({}, F0); }
    veKhung();
    chartDefaults();
    await taiTatCa(false);
    if (!Q.sets.some(s => s.data)) toast('Chưa tải được dữ liệu bộ nào – thử bấm "Làm mới".', 6000);
    dieuHuong();
  } catch (e) {
    if (tuDong) { try { localStorage.removeItem('ql_k_' + Q.gv); } catch (x) { } }
    veDangNhap(tuDong && /chưa đúng/.test(e.message) ? 'Mã đã lưu không còn đúng, cô nhập lại.' : e.message);
  }
}

function veKhung() {
  document.body.innerHTML = `
  <div class="mtop"><button class="menu" id="m-open" aria-label="Mở menu">☰</button><b id="m-title"></b><a class="btn sm dathang" href="${LINK_DAT_HANG}" target="_blank" rel="noopener">🛒 Đặt hàng</a></div>
  <div class="app">
    <aside class="side" id="side">
      <div class="who"><b>${esc(Q.info.ten)}</b><span>${esc(Q.info.truong || '')}</span><br><span>${Q.sets.length} bộ: ${esc(Q.sets.map(s => s.mon).join(', '))}</span></div>
      <nav class="nav">${MENU.map(m => m.length === 1 && !VIEWS[m[0]] ? `<div class="grp">${esc(m[0])}</div>` : `<a href="#${m[0]}" data-v="${m[0]}"><span class="ic">${VIEWS[m[0]].ic}</span>${esc(VIEWS[m[0]].ten)}</a>`).join('')}</nav>
      <div class="foot"><a class="btn dathang side-dh" href="${LINK_DAT_HANG}" target="_blank" rel="noopener">🛒 Đặt thêm bộ phiếu</a><div id="capnhat"></div><div class="actions" style="margin-top:8px"><button class="btn sm" id="lam-moi">⟳ Làm mới</button><button class="btn sm" id="thoat">Thoát</button></div></div>
    </aside>
    <main class="main">
      <div class="topbar"><div><h2 id="v-title"></h2><div class="sub" id="v-sub"></div></div>
        <div class="actions"><div class="actions" id="v-exp"><button class="btn" id="x-pdf">⬇ PDF</button><button class="btn" id="x-word">⬇ Word</button><button class="btn" id="x-xls">⬇ Excel</button></div><a class="btn dathang top-dh" href="${LINK_DAT_HANG}" target="_blank" rel="noopener" title="Mở trang bán hàng để đặt thêm bộ phiếu">🛒 Đặt hàng</a></div></div>
      <div id="v-top"></div><div id="v-body"></div><div id="v-extra"></div>
    </main>
  </div>
  <div class="loading hidden" id="loading"><div class="lb"><b>Đang lấy kết quả mới nhất…</b><div class="bar"><i id="ld-bar" style="width:0"></i></div><div class="cap" id="ld-t" style="font-size:13px;color:var(--ink2)"></div></div></div>`;
  window.addEventListener('hashchange', dieuHuong);
  $('#m-open').onclick = () => { $('#side').classList.add('open'); const s = document.createElement('div'); s.className = 'scrim'; s.onclick = dongMenu; document.body.appendChild(s); };
  $('#lam-moi').onclick = async () => { await taiTatCa(true); veLai(); };
  $('#thoat').onclick = () => { if (confirm('Thoát và xoá mã đã ghi nhớ trên máy này?')) { try { localStorage.removeItem('ql_k_' + Q.gv); } catch (e) { } location.reload(); } };
  $('#x-pdf').onclick = () => xuatPDF();
  $('#x-word').onclick = () => xuatWord().catch(e => toast('Lỗi tạo Word: ' + e.message, 5000));
  $('#x-xls').onclick = () => xuatExcel().catch(e => toast('Lỗi tạo Excel: ' + e.message, 5000));
}
function dongMenu() { $('#side').classList.remove('open'); const s = $('.scrim'); if (s) s.remove(); }

function dieuHuong() {
  const h = location.hash.replace(/^#/, '').split('/');
  Q.view = VIEWS[h[0]] ? h[0] : 'tongquan';
  Q.arg = h.slice(1).join('/');
  dongMenu();
  veLai();
  window.scrollTo(0, 0);
}

function veLai() {
  const v = VIEWS[Q.view];
  let r;
  try { r = v.render(Q.arg); }
  catch (e) { console.error(e); r = { title: v.ten, blocks: [{ t: 'note', html: 'Có lỗi khi dựng báo cáo: ' + esc(e.message) }] }; }
  Q.report = r;
  $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.v === Q.view));
  $('#v-title').textContent = r.title; $('#m-title').textContent = r.title;
  $('#v-sub').textContent = r.sub || '';
  $('#v-exp').classList.toggle('hidden', !!r.noExport);
  $('#v-top').innerHTML = r.top || '';
  veKhoi(r.blocks || [], $('#v-body'));
  $('#v-extra').innerHTML = r.extraHTML || '';
  if ($('#filters')) { const fn = () => { if (r.onFilter) r.onFilter(); veLai(); }; fn.giuLop = r.giuLop; ganLoc(fn); }
  if (r.bind) r.bind();
  const c = $('#capnhat'); if (c && Q.lastLoad) c.textContent = 'Cập nhật lúc ' + p2(Q.lastLoad.getHours()) + ':' + p2(Q.lastLoad.getMinutes()) + ' ' + dstr(Q.lastLoad);
}
