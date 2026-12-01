/* Các màn hình (phần 2): Học sinh · Phân tích câu hỏi */
'use strict';

// ====================== THEO HỌC SINH ======================
VIEWS.hocsinh = {
  ten: 'Báo cáo theo học sinh', ic: '🧒',
  render(arg) {
    const sk = arg ? decodeURIComponent(arg) : '';
    const st = Q.students[sk];
    if (!st) return this.timKiem();
    const f = Object.assign({}, Q.f, { lop: '', bai: '', ten: '', d1: '', d2: '', tt: 'tatca', lan: 'tatca' });
    const mine = locLuot(f).filter(x => x.sk === sk);
    const nop = mine.filter(x => x.nop).sort((a, b) => a.t - b.t);
    const best = chonLan(nop, 'cao');
    const muc = [[0, 0], [0, 0], [0, 0]];
    best.forEach(x => [0, 1, 2].forEach(i => { if (x.muc[i] !== '' && x.L.muc[i]) { muc[i][0] += Number(x.muc[i]) || 0; muc[i][1] += x.L.muc[i]; } }));
    const dau = nop.reduce((s, x) => s + (x.dau || 0), 0), tong = nop.reduce((s, x) => s + (x.tong || 0), 0);
    const cuoi = mine.reduce((m, x) => !m || (x.t && x.t > m) ? x.t : m, null);
    const blocks = [
      { t: 'h', text: st.ten + ' – Lớp ' + st.lop, sub: (st.coTrongDS ? 'Có trong danh sách lớp' : 'Chưa có trong danh sách lớp của cô') + (Object.keys(st.tenDem).length > 1 ? ' · tên đã gộp: ' + Object.keys(st.tenDem).join(', ') : '') },
      {
        t: 'kpi', items: [
          ['Bài/đề đã nộp', best.length, nop.length > best.length ? nop.length + ' lượt (có làm lại)' : ''],
          ['Điểm TB (điểm cao nhất mỗi bài)', fmt1(avg(best.map(x => x.diem)))],
          ['Điểm lần đầu TB', fmt1(avg(chonLan(nop, 'dau').map(x => x.diem)))],
          ['Đúng ngay lần 1', tong ? pct(dau, tong) + '%' : '–', 'Trên tổng số câu các lượt nộp'],
          ['Thời gian làm TB', tg(avg(nop.map(x => x.giay).filter(x => x > 0)))],
          ['Lần làm gần nhất', cuoi ? dstr(cuoi) : '–']
        ]
      }
    ];
    // biểu đồ điểm theo thời gian
    const setsCo = Array.from(new Set(nop.map(x => x.set)));
    const ds = setsCo.slice(0, 4).map(s => ({
      label: s.mon, data: nop.filter(x => x.set === s).map(x => ({ x: nop.indexOf(x), y: x.diem, L: x.L, t: x.t })),
      borderColor: s.color, backgroundColor: s.color, showLine: true, tension: .25, pointRadius: 4, pointBorderColor: '#fff', pointBorderWidth: 2
    }));
    if (setsCo.length > 4) ds.push({ label: 'Môn khác', data: nop.filter(x => setsCo.indexOf(x.set) >= 4).map(x => ({ x: nop.indexOf(x), y: x.diem, L: x.L, t: x.t })), borderColor: '#8d89a0', backgroundColor: '#8d89a0', showLine: false, pointRadius: 4 });
    blocks.push({
      t: 'grid', cols: 2, items: [
        {
          t: 'chart', title: 'Điểm các lượt nộp theo thời gian', cap: 'Mỗi điểm là 1 lượt nộp, xếp theo thứ tự thời gian', legend: ds.length > 1 ? ds.map(d => [d.label, d.borderColor]) : null,
          cfg: {
            type: 'scatter', data: { datasets: ds },
            options: {
              scales: { y: { min: 0, max: 10, ticks: { stepSize: 2 }, grid: { color: '#efedf6' } }, x: { ticks: { display: false }, grid: { display: false }, title: { display: true, text: '← cũ hơn · mới hơn →' } } },
              plugins: { tooltip: { callbacks: { label: c => ' ' + c.raw.L.ten + ': ' + fmt1(c.raw.y) + ' (' + dstr(c.raw.t) + ')' } } }
            }
          }
        },
        { t: 'chart', title: 'Tỉ lệ đúng theo mức độ', cap: 'Bài đã nộp (điểm cao nhất mỗi bài)', cfg: cotNgang(['Nhận biết', 'Thông hiểu', 'Vận dụng'], muc.map(m => m[1] ? pct(m[0], m[1]) : 0), { colors: ['#257de0', '#00b894', '#f47230'], ngang: true, max: 100, tickFmt: v => v + '%', tip: c => ' ' + c.raw + '% câu đúng (' + muc[c.dataIndex][0] + '/' + muc[c.dataIndex][1] + ')' }) }
      ]
    });
    // bảng các bài
    const theoBai = {}; mine.forEach(x => (theoBai[x.L.key] = theoBai[x.L.key] || []).push(x));
    const ks = Object.keys(theoBai).map(k => Q.lessons[k]).sort((a, b) => a.set === b.set ? a.stt - b.stt : Q.sets.indexOf(a.set) - Q.sets.indexOf(b.set));
    const rows = ks.map(L => {
      const arr = theoBai[L.key].sort((a, b) => a.t - b.t), n = arr.filter(x => x.nop);
      const b1 = n[0], bm = n.reduce((m, x) => !m || x.diem > m.diem ? x : m, null), last = arr[arr.length - 1];
      return { L: L, so: arr.length, dau: b1 ? b1.diem : null, cao: bm ? bm.diem : null, last: last, tgian: bm ? bm.giay : null, dang: !n.length };
    });
    blocks.push({
      t: 'table', title: 'Các bài/đề đã làm', head: ['Môn', 'Bài / đề', 'Số lần làm', 'Điểm lần đầu', 'Điểm cao nhất', 'Thời gian làm', 'Lần gần nhất'], align: ['nowrap', '', 'n', 'n', 'n', 'n', 'nowrap'],
      rows: rows.map(r => [r.L.set.mon, r.L.ten, r.so, r.dang ? 'Đang làm dở' : fmt1(r.dau), fmt1(r.cao), tg(r.tgian), dtstr(r.last.t)]),
      html: rows.map(r => [esc(r.L.set.monNgan), esc(r.L.ten), r.so, r.dang ? `<span class="pill p-mute">Dở ${r.last.dalam}/${r.last.tong}</span>` : diemHTML(r.dau), r.cao == null ? '–' : diemHTML(r.cao), tg(r.tgian), esc(dtstr(r.last.t))])
    });
    // bài giao chưa làm
    const chua = [];
    giaoBaiList().filter(g => (g.lop || []).indexOf(st.lop) >= 0).forEach(g => {
      const t = tienDoGiao(Object.assign({}, g, { lop: [st.lop] }));
      const h = t.hs.find(x => x.s.sk === sk);
      t.keys.forEach(k => { if (!h || !h.xong[k]) { const L = Q.lessons[k]; chua.push([L ? L.set.mon : '', L ? L.ten : k, g.han ? dtstr(ngayHan(g)) : 'Không hạn']); } });
    });
    if (chua.length) blocks.push({ t: 'table', title: 'Bài cô đã giao mà em chưa nộp', head: ['Môn', 'Bài / đề', 'Hạn nộp'], align: ['nowrap', '', 'nowrap'], rows: chua });
    const nx = (Q.luu.nhanxet || {})[sk];
    blocks.push({ t: 'text', title: 'Nhận xét của cô', text: nx ? nx.text : nhanXetTuDong(st, mine), edit: true, onSave: v => luuDuLieu('nhanxet', sk, { text: v, luc: new Date().toISOString() }) });
    return {
      title: 'Hồ sơ học sinh', sub: st.ten + ' · Lớp ' + st.lop, top: thanhLoc({ an: ['lop', 'bai', 'tt', 'lan', 'diem', 'ten'] }) + `<div style="margin:-6px 0 12px"><a class="lnk" href="#hocsinh">‹ Chọn học sinh khác</a> · <a class="lnk" href="#lop" onclick="Q.f.lop='${esc(st.lop)}'">Xem cả lớp ${esc(st.lop)}</a></div>`,
      blocks: blocks, fileName: 'HocSinh_' + khongDau(st.ten).replace(/\s+/g, '') + '_' + st.lop
    };
  },
  timKiem() {
    const lopSel = Q.f.lop || '';
    const html = `<div class="card block"><h3>Chọn học sinh</h3><div class="cap">Gõ vài chữ của tên (không cần dấu) hoặc chọn lớp</div>
      <div class="form-row">${oChon('hs-lop', 'Lớp', 'w1', dsLop(), lopSel)}${oNhap('hs-q', 'Tên học sinh', 'w2', 'search', Q.f.ten || '', 'VD: nguyen van a')}</div>
      <div class="search-list" id="hs-list"></div></div>`;
    return {
      title: 'Báo cáo theo học sinh', sub: 'Hồ sơ từng em: điểm, tiến bộ, mạnh/yếu, nhận xét', top: html, blocks: [], noExport: true,
      bind() {
        const ve = () => {
          const q = khongDau(chuanTen($('#hs-q').value)), lop = $('#hs-lop').value;
          const ds = Object.values(Q.students).filter(s => s.att.length && (!lop || s.lop === lop) && (!q || khongDau(chuanTen(s.ten)).indexOf(q) >= 0))
            .sort((a, b) => soSanhLop(a.lop, b.lop) || soSanhTen(a.ten, b.ten)).slice(0, 200);
          $('#hs-list').innerHTML = ds.map(s => `<div data-sk="${esc(s.sk)}"><span><b>${esc(s.ten)}</b> <small>Lớp ${esc(s.lop)}</small></span><small>${s.att.filter(x => x.nop).length} lượt nộp</small></div>`).join('') || '<div class="empty">Không tìm thấy.</div>';
          $$('#hs-list [data-sk]').forEach(d => d.onclick = () => { location.hash = 'hocsinh/' + encodeURIComponent(d.dataset.sk); });
        };
        $('#hs-q').oninput = ve; $('#hs-lop').onchange = () => { Q.f.lop = $('#hs-lop').value; luuLoc(); ve(); }; ve(); $('#hs-q').focus();
      }
    };
  }
};

function xungHo() { return ((Q.luu.caidat || {}).chung || {}).xungho || 'con'; }
function nhanXetTuDong(st, mine) {
  const X = xungHo(), Xh = X.charAt(0).toUpperCase() + X.slice(1);
  const nop = mine.filter(x => x.nop), best = chonLan(nop, 'cao');
  if (!best.length) return Xh + ' chưa nộp bài nào trong thời gian này. Cô mong ' + X + ' dành thời gian làm các phiếu bài tập cô đã giao nhé!';
  const tb = avg(best.map(x => x.diem)), loai = xepLoai(tb);
  const cau = [];
  cau.push(Xh + ' đã hoàn thành ' + best.length + ' phiếu bài tập, điểm trung bình ' + fmt1(tb) + ' – ' + ['kết quả rất tốt', 'kết quả khá', 'kết quả đạt yêu cầu', 'kết quả còn chưa vững'][loai] + '.');
  const muc = [[0, 0], [0, 0], [0, 0]];
  best.forEach(x => [0, 1, 2].forEach(i => { if (x.muc[i] !== '' && x.L.muc[i]) { muc[i][0] += Number(x.muc[i]) || 0; muc[i][1] += x.L.muc[i]; } }));
  const ten = ['Nhận biết', 'Thông hiểu', 'Vận dụng'], tl = muc.map(m => m[1] ? pct(m[0], m[1]) : null);
  const co = tl.map((v, i) => [v, i]).filter(x => x[0] != null);
  if (co.length >= 2) {
    const manh = co.reduce((a, b) => b[0] > a[0] ? b : a), yeu = co.reduce((a, b) => b[0] < a[0] ? b : a);
    if (yeu[0] >= 80) cau.push(Xh + ' làm chắc cả ba mức Nhận biết – Thông hiểu – Vận dụng (phần ' + ten[yeu[1]] + ' đúng ' + yeu[0] + '%).');
    else if (manh[0] - yeu[0] >= 10) cau.push(Xh + ' làm chắc phần ' + ten[manh[1]] + ' (' + manh[0] + '% câu đúng); phần ' + ten[yeu[1]] + ' còn ' + (yeu[0] < 60 ? 'sai nhiều' : 'sai một số câu') + ' (' + yeu[0] + '% câu đúng), cần luyện thêm' + (yeu[1] === 2 ? ' các bài vận dụng, giải quyết tình huống.' : '.'));
    else cau.push('Kết quả các mức Nhận biết – Thông hiểu – Vận dụng khá đồng đều.');
  }
  if (nop.length >= 4) {
    const k = Math.min(3, Math.floor(nop.length / 2));
    const d = avg(nop.slice(-k).map(x => x.diem)) - avg(nop.slice(0, k).map(x => x.diem));
    if (d >= 1) cau.push('So với các bài đầu, điểm của ' + X + ' đã tiến bộ rõ.');
    else if (d <= -1) cau.push('Các bài gần đây điểm của ' + X + ' thấp hơn trước, ' + X + ' cần đọc kĩ đề và làm cẩn thận hơn.');
  }
  const dau = nop.reduce((s, x) => s + (x.dau || 0), 0), tong = nop.reduce((s, x) => s + (x.tong || 0), 0);
  if (tong && pct(dau, tong) < 60 && tb >= 6.5) cau.push(Xh + ' hay phải làm lại mới đúng – nên suy nghĩ kĩ trước khi chọn đáp án.');
  cau.push(['Cô khen ' + X + ', cố gắng giữ vững nhé!', 'Cô tin ' + X + ' sẽ tiến bộ hơn nữa!', 'Cố gắng hơn nữa ' + X + ' nhé!', 'Phụ huynh cùng cô nhắc ' + X + ' ôn lại bài và làm lại các phiếu điểm thấp nhé.'][loai]);
  return cau.join(' ');
}

// ====================== PHÂN TÍCH CÂU HỎI ======================
VIEWS.cauhoi = {
  ten: 'Phân tích câu hỏi', ic: '🧩',
  render(arg) {
    if (arg) { const k = decodeURIComponent(arg); const L = Q.lessons[k]; if (L) { Q.f.bo = L.bo; Q.f.bai = k; luuLoc(); } }
    const sets = Q.sets.filter(s => s.data);
    if (!Q.f.bo || !sets.find(s => s.ma === Q.f.bo)) Q.f.bo = (sets[0] || {}).ma || '';
    const all = Q.att.filter(x => !x.thu && x.bo === Q.f.bo && x.nop && x.ans && (!Q.f.lop || x.lop === Q.f.lop));
    if (!Q.f.bai || !Q.lessons[Q.f.bai] || Q.lessons[Q.f.bai].bo !== Q.f.bo) {
      const dem = {}; all.forEach(x => dem[x.L.key] = (dem[x.L.key] || 0) + 1);
      Q.f.bai = Object.keys(dem).sort((a, b) => dem[b] - dem[a])[0] || '';
    }
    const L = Q.lessons[Q.f.bai];
    const lan = (Q.f.lan === 'tatca' || !Q.f.lan) ? 'dau' : Q.f.lan;
    const top = `<div class="filters">${oChon('c-bo', 'Môn', 'w1', dsBo().slice(1), Q.f.bo)}${oChon('c-bai', 'Bài / đề', 'w2', dsBai(Q.f.bo).slice(1).map(o => { const n = all.filter(x => x.L.key === o[0]).length; return [o[0], o[1] + (n ? ' (' + n + ' lượt)' : ' – chưa có lượt')]; }), Q.f.bai)}${oChon('c-lop', 'Lớp', 'w1', dsLop(), Q.f.lop)}${oChon('c-lan', 'Tính theo', 'w1', [['dau', 'Lần làm đầu'], ['cao', 'Điểm cao nhất'], ['moi', 'Lần gần nhất']], lan)}${oNhap('c-tu', 'Từ ngày', 'wd', 'date', Q.f.tu)}${oNhap('c-den', 'Đến ngày', 'wd', 'date', Q.f.den)}</div>`;
    const bind = () => {
      $('#c-bo').onchange = e => { Q.f.bo = e.target.value; Q.f.bai = ''; luuLoc(); veLai(); };
      $('#c-bai').onchange = e => { Q.f.bai = e.target.value; luuLoc(); veLai(); };
      $('#c-lop').onchange = e => { Q.f.lop = e.target.value; luuLoc(); veLai(); };
      $('#c-lan').onchange = e => { Q.f.lan = e.target.value; luuLoc(); veLai(); };
      $('#c-tu').onchange = e => { Q.f.tu = e.target.value; luuLoc(); veLai(); };
      $('#c-den').onchange = e => { Q.f.den = e.target.value; luuLoc(); veLai(); };
    };
    if (!L) return { title: 'Phân tích câu hỏi', top: top, bind: bind, blocks: [{ t: 'note', html: 'Môn này chưa có lượt nộp nào có kết quả từng câu.' }] };
    const arr = chonLan(locLuot(Object.assign({}, Q.f, { tt: 'nop', ten: '', d1: '', d2: '', lan: 'tatca' })).filter(x => x.ans), lan);
    const k = thongKeCau(arr, L);
    const nn = c => c.c1 + c.c2 + c.c0 + c.cn;
    const blocks = [{
      t: 'kpi', items: [
        ['Số lượt tính', arr.length, ({ dau: 'Lần làm đầu', cao: 'Điểm cao nhất', moi: 'Lần gần nhất' })[lan] + ' của mỗi em'],
        ['Điểm TB', fmt1(avg(arr.map(x => x.diem)))],
        ['Số câu', L.n || k.length],
        ['Câu khó nhất', k.length && arr.length ? 'Câu ' + (k.reduce((m, c) => c.c0 / Math.max(1, nn(c)) > m.c0 / Math.max(1, nn(m)) ? c : m).q + 1) : '–']
      ]
    }];
    if (!arr.length) { blocks.push({ t: 'note', html: 'Chưa có lượt nộp phù hợp bộ lọc.' }); return { title: L.ten, sub: L.set.mon, top: top, bind: bind, blocks: blocks }; }
    const lb = k.map(c => 'C' + (c.q + 1));
    const P = c => [c.c1, c.c2, c.c0, c.cn].map(v => nn(c) ? Math.round(v * 1000 / nn(c)) / 10 : 0);
    const mau = ['#0aac23', '#fbb315', '#dc3c3d', '#cfcbe0'], ten = ['Đúng ngay lần 1', 'Đúng ở lần 2', 'Sai', 'Chưa làm'];
    blocks.push({
      t: 'chart', title: 'Kết quả từng câu', cap: L.ten, tall: true, legend: ten.map((t, i) => [t, mau[i]]),
      cfg: {
        type: 'bar', data: { labels: lb, datasets: ten.map((t, i) => ({ label: t, data: k.map(c => P(c)[i]), backgroundColor: mau[i], borderColor: '#fff', borderWidth: { top: 2 }, borderRadius: 0, maxBarThickness: 34 })) },
        options: {
          scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, max: 100, ticks: { callback: v => v + '%' }, grid: { color: '#efedf6' } } },
          interaction: { mode: 'index', intersect: false },
          plugins: { tooltip: { callbacks: { title: it => 'Câu ' + (it[0].dataIndex + 1) + (mucCau(L, it[0].dataIndex) ? ' · ' + mucCau(L, it[0].dataIndex) : ''), label: c => ' ' + c.dataset.label + ': ' + fmt1(c.raw) + '%' } } }
        }
      }
    });
    const rows = k.map(c => { const n = nn(c), sai = pct(c.c0, n); return { c: c, n: n, sai: sai, d1: pct(c.c1, n), d2: pct(c.c2, n), chua: pct(c.cn, n), muc: mucCau(L, c.q), goi: sai >= 50 ? 'Cần dạy lại' : sai >= 30 ? 'Lưu ý' : '' }; });
    blocks.push({
      t: 'table', title: 'Bảng tỉ lệ từng câu', cap: 'Mức xác định theo thứ tự phần trong phiếu (Nhận biết → Thông hiểu → Vận dụng)',
      head: ['Câu', 'Mức', 'Đúng ngay lần 1', 'Đúng ở lần 2', 'Sai', 'Chưa làm', 'Gợi ý'], align: ['c', 'nowrap', 'n', 'n', 'n', 'n', 'nowrap'],
      rows: rows.map(r => ['Câu ' + (r.c.q + 1), r.muc, r.d1 + '%', r.d2 + '%', r.sai + '%', r.chua + '%', r.goi]),
      html: rows.map(r => ['Câu ' + (r.c.q + 1), esc(r.muc), r.d1 + '%', r.d2 + '%', r.sai >= 30 ? `<span class="pill ${r.sai >= 50 ? 'p-bad' : 'p-warn'}">${r.sai}%</span>` : r.sai + '%', r.chua + '%', r.goi ? `<span class="pill ${r.sai >= 50 ? 'p-bad' : 'p-warn'}">${r.goi}</span>` : ''])
    });
    const hsArr = arr.slice().sort((a, b) => soSanhLop(a.lop, b.lop) || soSanhTen(a.ten, b.ten));
    const cell = { '1': ['Đ', 'h1c'], '2': ['Đ2', 'h2c'], '0': ['S', 'h0c'] };
    blocks.push({
      t: 'matrix', title: 'Bản đồ kết quả: học sinh × câu', cap: 'Đ = đúng ngay lần 1 · Đ2 = đúng ở lần 2 · S = sai · ô xám = chưa làm', ngang: true,
      head: ['Học sinh'].concat(lb).concat(['Điểm']),
      rows: hsArr.map(x => [x.ten + (Q.f.lop ? '' : ' (' + x.lop + ')')].concat(k.map(c => { const v = cell[x.ans.charAt(c.q)]; return v ? { v: v[0], c: v[1] } : { v: '', c: 'hnc' }; })).concat([{ v: fmt1(x.diem), c: bCls(x.diem) }]))
    });
    return { title: 'Phân tích câu hỏi', sub: L.set.mon + ' · ' + L.ten + (Q.f.lop ? ' · Lớp ' + Q.f.lop : ''), top: top, bind: bind, blocks: blocks, fileName: 'PhanTich_' + L.tab };
  }
};
