/**
 * CẦU NỐI DỮ LIỆU – TRANG WEB QUẢN LÝ "PHIẾU BÀI TẬP ONLINE"  (bản 1.0 – 01/12/2026)
 *
 * Dự án Apps Script RIÊNG, KHÔNG gắn vào file báo cáo nào và KHÔNG ghi gì vào file báo cáo của các cô:
 *   - chỉ ĐỌC các file báo cáo (trang Tổng hợp, Link bài tập, các trang bài) để trả dữ liệu cho trang web quản lý;
 *   - những gì cô lưu trên web (danh sách lớp, giao bài, gộp tên, ẩn lượt thử, nhận xét) ghi vào FILE CẤU HÌNH riêng
 *     do dự án này tự tạo ("WEB QUẢN LÝ – CẦU NỐI DỮ LIỆU"), không chia sẻ cho ai.
 *
 * Mỗi cô 1 link trang quản lý, 1 mã quản lý. Cô mua 1 bộ hay nhiều bộ đều vào cùng 1 link, xem được mọi bộ đã mua.
 * Danh sách cô + bộ tự đồng bộ mỗi giờ từ file "QUẢN LÝ PHIẾU BÀI TẬP ONLINE – CÁC CÔ ĐÃ GIAO" (trang "Các bộ đã giao").
 *
 * Cài đặt (1 lần): script.google.com → Dự án mới → dán đè Code.gs bằng đoạn này → Lưu → chọn hàm setup → Chạy → cho phép.
 *   Triển khai → Tùy chọn triển khai mới → Ứng dụng web → Thực thi: Tôi → Truy cập: Bất kỳ ai → Triển khai → chép link /exec
 *   vào cấu hình trang web (app/cauhinh.js: API).
 * Sửa mã: Lưu → Triển khai → Quản lý → bút chì → Phiên bản mới → Triển khai (link /exec giữ nguyên).
 *
 * Bản 1.3 (01/12/2026) – GHIM 3 TRANG QUAN TRỌNG trong file báo cáo của các cô (việc ghi DUY NHẤT vào file báo cáo):
 *   file báo cáo tạo trang bài mới chèn ngay sau trang đầu → đẩy Thống kê, Tổng hợp xuống giữa. Cứ 15 phút, hàm sapTrang
 *   xếp lại: Thống kê · Tổng hợp · Link bài tập (tô màu) ở đầu → các trang bài theo đúng thứ tự trang "Link bài tập"
 *   → Các lần làm → Hàng đợi. Chỉ đổi vị trí + màu thẻ trang, không đụng dữ liệu. Cài: chọn hàm caiSapTrang → Chạy (1 lần).
 */
const FILE_QUAN_LY = '__FILE_QUAN_LY__';      // file quản lý các cô (chỉ đọc)
const LINK_WEB = 'https://phieubaitaponline.github.io/quanly/';           // + <mã cô>/
const TAB_GV = 'Giáo viên', TAB_BO = 'Các bộ', TAB_LUU = 'Dữ liệu cô', TAB_NK = 'Nhật ký';
const HEAD_GV = ['Mã cô', 'Họ và tên', 'Trường', 'Mã quản lý', 'Link trang quản lý', 'Bật', 'Ghi chú'];
const HEAD_BO = ['Mã cô', 'Mã bộ', 'Môn', 'Lớp / khối', 'Gói đã giao', 'Mã file báo cáo', 'Bật'];
const HEAD_LUU = ['Mã cô', 'Loại', 'Khoá', 'Dữ liệu (máy dùng)', 'Cập nhật lúc'];
const HEAD_NK = ['Lúc', 'Mã cô', 'Việc', 'Ghi chú'];
const KHONG_PHAI_BAI = ['Link bài tập', 'Thống kê', 'Tổng hợp', 'Các lần làm', 'Hàng đợi'];
const LOAI_LUU = ['danhsach', 'giaobai', 'gopten', 'an', 'nhanxet', 'caidat'];
const PHUT_CACHE = 10;
const BAN = '1.7';

// ======================= CÀI ĐẶT =======================
function setup() {
  const ss = fileCauHinh(true);
  [[TAB_GV, HEAD_GV], [TAB_BO, HEAD_BO], [TAB_LUU, HEAD_LUU], [TAB_NK, HEAD_NK]].forEach(x => taoTrang(ss, x[0], x[1]));
  ss.getSheets().forEach(s => { if ([TAB_GV, TAB_BO, TAB_LUU, TAB_NK].indexOf(s.getName()) < 0 && ss.getSheets().length > 4) ss.deleteSheet(s); });
  ss.getSheetByName(TAB_LUU).hideColumns(4);
  dongBo();
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'dongBo') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('dongBo').timeBased().everyHours(1).create();
  Logger.log('File cấu hình: ' + ss.getUrl());
}

function fileCauHinh(taoMoi) {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('CAU_HINH');
  if (id) return SpreadsheetApp.openById(id);
  if (!taoMoi) throw new Error('Chưa chạy setup');
  const ss = SpreadsheetApp.create('WEB QUẢN LÝ – CẦU NỐI DỮ LIỆU (không chia sẻ)');
  p.setProperty('CAU_HINH', ss.getId());
  return ss;
}

function taoTrang(ss, ten, head) {
  let sh = ss.getSheetByName(ten);
  if (!sh) sh = ss.insertSheet(ten);
  sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#E8E3FF');
  sh.setFrozenRows(1);
  return sh;
}

// ======================= ĐỒNG BỘ DANH SÁCH CÔ / BỘ TỪ FILE QUẢN LÝ =======================
// Cô mới → thêm dòng "Giáo viên" với mã quản lý ngẫu nhiên. Bộ mới → thêm dòng "Các bộ". Không xoá dòng nào,
// không đổi mã quản lý / cột "Bật" người dùng đã sửa.
function dongBo() {
  const ss = fileCauHinh(false);
  const v = SpreadsheetApp.openById(FILE_QUAN_LY).getSheetByName('Các bộ đã giao').getRange('A5:N').getDisplayValues();
  const shGv = ss.getSheetByName(TAB_GV), shBo = ss.getSheetByName(TAB_BO);
  const gv = docBang(shGv), bo = docBang(shBo);
  const coGv = {}; gv.forEach(r => coGv[r[0]] = 1);
  const viTriBo = {}; bo.forEach((r, i) => viTriBo[r[1]] = i);
  const themGv = [], themBo = [];
  v.forEach(r => {
    const maBo = String(r[0]).trim(), fileId = String(r[12]).trim();
    if (!maBo || !fileId) return;
    const ma = maCo(r[7], r[1]);
    if (!coGv[ma]) {
      coGv[ma] = 1;
      themGv.push([ma, r[1], r[2], maNgauNhien(), LINK_WEB + ma + '/', true, '']);
    }
    const dong = [ma, maBo, r[3], r[4], r[5], fileId];
    if (viTriBo[maBo] == null) { themBo.push(dong.concat([true])); viTriBo[maBo] = -1; }
    else if (viTriBo[maBo] >= 0) {
      const i = viTriBo[maBo];
      if (bo[i].slice(0, 6).join('¦') !== dong.join('¦')) shBo.getRange(i + 2, 1, 1, 6).setValues([dong]);
    }
  });
  if (themGv.length) shGv.getRange(shGv.getLastRow() + 1, 1, themGv.length, HEAD_GV.length).setValues(themGv);
  if (themBo.length) shBo.getRange(shBo.getLastRow() + 1, 1, themBo.length, HEAD_BO.length).setValues(themBo);
  return { coMoi: themGv.length, boMoi: themBo.length };
}

// "GitHub phieubaitaponline/ngonhuquynh" → ngonhuquynh; không có GitHub → họ tên viết liền không dấu
function maCo(noiDang, hoTen) {
  const m = String(noiDang || '').match(/phieubaitaponline\/([a-z0-9-]+)/i) || String(noiDang || '').match(/github\s+\S+\/([a-z0-9-]+)/i);
  if (m) return m[1].toLowerCase();
  return khongDau(hoTen).replace(/[^a-z0-9]/g, '');
}
function khongDau(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}
function maNgauNhien() {
  const c = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = '';
  for (let i = 0; i < 6; i++) s += c.charAt(Math.floor(Math.random() * c.length));
  return s;
}
function docBang(sh) {
  const n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, sh.getLastColumn()).getValues() : [];
}

// ======================= API =======================
// GET  ?act=vao&gv=<mã cô>&k=<mã quản lý>              → thông tin cô + danh sách bộ + dữ liệu đã lưu
// GET  ?act=bo&gv=…&k=…&bo=<mã bộ>[&moi=1]            → toàn bộ lượt làm của 1 bộ (gọn)
// POST {act:'luu', gv, k, loai, khoa, du_lieu}         → lưu (du_lieu = null: xoá)
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (!p.act) return out({ ok: true, message: 'Cầu nối dữ liệu trang quản lý – bản ' + BAN + ' – đang chạy.' });
  try {
    const gv = kiemTra(p.gv, p.k);
    if (!gv) { Utilities.sleep(800); return out({ ok: false, loi: 'Mã quản lý chưa đúng.' }); }
    if (p.act === 'vao') {
      ghiNhatKy(gv.ma, 'vào trang', '');
      return out({ ok: true, gv: { ma: gv.ma, ten: gv.ten, truong: gv.truong }, bo: dsBo(gv.ma), luu: docLuu(gv.ma) });
    }
    if (p.act === 'bo') {
      const b = dsBo(gv.ma).filter(x => x.ma === p.bo)[0];
      if (!b) return out({ ok: false, loi: 'Không có bộ này.' });
      return ContentService.createTextOutput(docBo(b, p.moi === '1')).setMimeType(ContentService.MimeType.JSON);
    }
    return out({ ok: false, loi: 'Không rõ yêu cầu.' });
  } catch (err) {
    return out({ ok: false, loi: String(err && err.message || err) });
  }
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, loi: 'Dữ liệu gửi lên không đọc được.' }); }
  try {
    const gv = kiemTra(d.gv, d.k);
    if (!gv) { Utilities.sleep(800); return out({ ok: false, loi: 'Mã quản lý chưa đúng.' }); }
    if (d.act !== 'luu' || LOAI_LUU.indexOf(d.loai) < 0) return out({ ok: false, loi: 'Không rõ yêu cầu.' });
    const s = d.du_lieu == null ? null : JSON.stringify(d.du_lieu);
    if (s && s.length > 45000) return out({ ok: false, loi: 'Dữ liệu quá dài.' });
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try { luu(gv.ma, d.loai, String(d.khoa || ''), s); SpreadsheetApp.flush(); }
    finally { lock.releaseLock(); }
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, loi: String(err && err.message || err) });
  }
}

function kiemTra(ma, k) {
  ma = String(ma || '').trim().toLowerCase(); k = String(k || '').trim().toLowerCase();
  if (!ma || !k) return null;
  const r = docBang(fileCauHinh(false).getSheetByName(TAB_GV)).filter(x => String(x[0]).toLowerCase() === ma)[0];
  if (!r || r[5] === false || String(r[5]).toUpperCase() === 'FALSE') return null;
  if (String(r[3]).trim().toLowerCase() !== k) return null;
  return { ma: ma, ten: String(r[1]), truong: String(r[2]) };
}

function dsBo(ma) {
  return docBang(fileCauHinh(false).getSheetByName(TAB_BO))
    .filter(r => String(r[0]).toLowerCase() === ma && r[6] !== false && String(r[6]).toUpperCase() !== 'FALSE' && r[5])
    .map(r => ({ ma: String(r[1]), mon: String(r[2]), lop: String(r[3]), goi: String(r[4]), file: String(r[5]) }));
}

// ---------- dữ liệu cô lưu từ web ----------
function docLuu(ma) {
  const o = {}; LOAI_LUU.forEach(l => o[l] = {});
  docBang(fileCauHinh(false).getSheetByName(TAB_LUU)).forEach(r => {
    if (String(r[0]) !== ma || !o[r[1]]) return;
    try { o[r[1]][String(r[2])] = JSON.parse(String(r[3])); } catch (err) { }
  });
  return o;
}

function luu(ma, loai, khoa, s) {
  const sh = fileCauHinh(false).getSheetByName(TAB_LUU);
  const v = docBang(sh);
  for (let i = 0; i < v.length; i++) {
    if (String(v[i][0]) === ma && String(v[i][1]) === loai && String(v[i][2]) === khoa) {
      if (s == null) sh.deleteRow(i + 2);
      else sh.getRange(i + 2, 4, 1, 2).setValues([[s, new Date()]]);
      ghiNhatKy(ma, (s == null ? 'xoá ' : 'lưu ') + loai, khoa);
      return;
    }
  }
  if (s == null) return;
  sh.getRange(sh.getLastRow() + 1, 1, 1, 5).setNumberFormat('@').setValues([[ma, loai, khoa, s, '']]);
  sh.getRange(sh.getLastRow(), 5).setNumberFormat('dd/MM/yyyy HH:mm').setValue(new Date());
  ghiNhatKy(ma, 'lưu ' + loai, khoa);
}

function ghiNhatKy(ma, viec, ghiChu) {
  try {
    const sh = fileCauHinh(false).getSheetByName(TAB_NK);
    sh.appendRow([new Date(), ma, viec, String(ghiChu || '').slice(0, 200)]);
  } catch (err) { }
}

// ======================= ĐỌC 1 BỘ (chỉ đọc file báo cáo) =======================
// Trả chuỗi JSON: { ok, bo, ten, bai:[[tab, tên, loại, link, stt, số câu, nNB, nTH, nVD]], luot:[[…]], luc }
// luot: [thời điểm "yyyy-MM-ddTHH:mm:ss", lớp, họ tên, tab bài, điểm, số đúng, đúng lần 1, tổng câu, giây, đã nộp 1/0,
//        số câu đã làm, mã lượt, lần làm, NB, TH, VD, chuỗi kết quả từng câu (1 đúng ngay · 2 đúng lần 2 · 0 sai · - chưa làm)]
function docBo(b, moi) {
  const cache = CacheService.getScriptCache(), key = 'bo11_' + b.file;
  if (!moi) { const c = layCache(cache, key); if (c) return c; }
  const ss = SpreadsheetApp.openById(b.file);
  // Tên trang có thể gõ bằng kiểu mã Unicode khác (dựng sẵn / tổ hợp) → so theo NFC, gọi theo tên gốc
  const tenGoc = {}; ss.getSheets().forEach(s => { if (s.getType() === SpreadsheetApp.SheetType.GRID) tenGoc[nfc(s.getName())] = s.getName(); });   // 1.7: bỏ trang chỉ chứa biểu đồ (OBJECT) do cô tự thêm – không có ô, đọc sẽ lỗi cả bộ
  const tabs = Object.keys(tenGoc);
  const baiTabs = tabs.filter(t => KHONG_PHAI_BAI.indexOf(t) < 0);
  const can = ['Tổng hợp', 'Link bài tập'].filter(t => tabs.indexOf(t) >= 0).concat(baiTabs);
  const v = docNhieuTrang(ss, b.file, can.map(t => tenGoc[t]));   // kết quả theo tên NFC

  // danh sách bài theo trang "Link bài tập" – tìm dòng tiêu đề theo chữ (file mới: STT, Môn – Lớp, Loại, Tên bài / đề, Link làm bài,
  // Trang kết quả trong file; file cũ (cô Hà, cô Quyên): Bài, Tên bài, Link gửi học sinh, Trang kết quả trong Sheet, Trạng thái)
  const bai = [], viTri = {};
  const lk = v['Link bài tập'] || [];
  let hd = -1; for (let i = 0; i < Math.min(lk.length, 10); i++) { const r = (lk[i] || []).map(nfc); if (r.some(x => /^Link/i.test(x)) && r.some(x => /^(Trang kết quả|Tên bài)/i.test(x))) { hd = i; break; } }
  if (hd >= 0) {
    const h = lk[hd].map(nfc), cot = re => h.findIndex(x => re.test(x));
    const cStt = cot(/^(STT|Bài)$/i), cTen = cot(/^Tên bài/i), cLoai = cot(/^Loại/i), cLink = cot(/^Link/i), cTab = cot(/^Trang kết quả/i);
    lk.slice(hd + 1).forEach(r => {
      const tab = cTab >= 0 ? nfc(r[cTab] || '').trim() : tabTuLink(cLink >= 0 ? r[cLink] : '');
      if (!tab || viTri[tab] != null) return;
      viTri[tab] = bai.length;
      bai.push([tab, String(cTen >= 0 ? r[cTen] || '' : ''), String(cLoai >= 0 ? r[cLoai] || '' : ''), String(cLink >= 0 ? r[cLink] || '' : ''), Number(cStt >= 0 ? r[cStt] : 0) || bai.length + 1, 0, 0, 0, 0]);
    });
  }

  // trang từng bài: kết quả từng câu + 3 mức
  const chiTiet = {};
  baiTabs.forEach(t => {
    const rows = v[t] || [];
    if (rows.length < 1) return;
    const h = rows[0].map(x => nfc(x));
    const c1 = h.indexOf('C1');
    if (c1 < 0) return;
    let n = 0; while (h[c1 + n] === 'C' + (n + 1)) n++;
    const iMuc = ['Nhận biết', 'Thông hiểu', 'Vận dụng'].map(p => h.findIndex(x => x.indexOf(p) === 0));
    const soMuc = iMuc.map(i => i < 0 ? 0 : (Number((h[i].match(/\((\d+)/) || [])[1]) || 0));
    const iMa = h.indexOf('Mã lượt làm');
    if (viTri[t] == null) { viTri[t] = bai.length; bai.push([t, '', '', '', 9999, 0, 0, 0, 0]); }
    const x = bai[viTri[t]]; x[5] = n; x[6] = soMuc[0]; x[7] = soMuc[1]; x[8] = soMuc[2];
    rows.slice(1).forEach(r => {
      const id = iMa >= 0 ? String(r[iMa] || '') : '';
      if (!id) return;
      chiTiet[id] = {
        tab: t, ans: r.slice(c1, c1 + n).map(maCau).join(''),
        muc: iMuc.map(i => i < 0 || r[i] === '' ? '' : so(r[i])), row: r, h: h
      };
    });
  });

  // trang Tổng hợp (14 cột) + gắn chi tiết
  const luot = [], daCo = {};
  (v['Tổng hợp'] || []).slice(1).forEach(r => {
    if (!String(r[2] || '').trim() || !r[3]) return;
    const id = String(r[12] || '');
    const ct = (id && chiTiet[id]) || null;
    if (id) daCo[id] = 1;
    const tab = String(r[3]);
    if (viTri[tab] == null) { viTri[tab] = bai.length; bai.push([tab, '', '', '', 9999, 0, 0, 0, 0]); }
    const x = bai[viTri[tab]];
    if (!x[1] && r[4]) x[1] = String(r[4]);
    luot.push([ngay(r[0]), String(r[1] || ''), String(r[2] || ''), tab, so(r[5]), so(r[6]), so(r[7]), so(r[8]), giay(r[9]),
      nfc(r[10] || 'Đã nộp') === 'Đang làm' ? 0 : 1, so(r[11]), id, so(r[13]) || 1,
      ct ? ct.muc[0] : '', ct ? ct.muc[1] : '', ct ? ct.muc[2] : '', ct ? ct.ans : '']);
  });
  // Lượt chỉ còn ở trang bài mà không có ở Tổng hợp = lượt thử đã bị xoá khỏi Tổng hợp → bỏ qua (Tổng hợp là chuẩn).

  const s = JSON.stringify({ ok: true, bo: b.ma, ten: ss.getName(), bai: bai, luot: luot,
    luc: Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', "yyyy-MM-dd'T'HH:mm:ss") });
  datCache(cache, key, s, PHUT_CACHE * 60);
  return s;
}

// Đọc nhiều trang một lượt: dùng Sheets API (dịch vụ nâng cao "Sheets" nếu đã bật) – nhanh; không có thì đọc từng trang.
function docNhieuTrang(ss, fileId, tabs) {
  const kq = {};
  const q = t => "'" + t.replace(/'/g, "''") + "'!A1:CZ";
  try {
    if (typeof Sheets !== 'undefined' && tabs.length) {
      for (let i = 0; i < tabs.length; i += 120) {
        const phan = tabs.slice(i, i + 120);
        const r = Sheets.Spreadsheets.Values.batchGetByDataFilter({
          dataFilters: phan.map(t => ({ a1Range: q(t) })), valueRenderOption: 'FORMATTED_VALUE', majorDimension: 'ROWS'
        }, fileId);
        (r.valueRanges || []).forEach((vr, j) => {   // ghép theo TÊN TRANG trả về (thứ tự trả về không chắc trùng thứ tự hỏi)
          const rg = (vr.valueRange && vr.valueRange.range) || (vr.dataFilters && vr.dataFilters[0] && vr.dataFilters[0].a1Range) || '';
          let ten = rg.replace(/![^!]*$/, '');
          if (/^'.*'$/.test(ten)) ten = ten.slice(1, -1).replace(/''/g, "'");
          kq[nfc(phan.indexOf(ten) >= 0 ? ten : phan[j])] = (vr.valueRange && vr.valueRange.values) || [];
        });
      }
      return kq;
    }
  } catch (err) { Logger.log('Sheets API lỗi, đọc từng trang: ' + err); }
  tabs.forEach(t => {
    const sh = ss.getSheetByName(t);
    kq[nfc(t)] = sh && sh.getLastRow() ? sh.getRange(1, 1, sh.getLastRow(), Math.max(1, sh.getLastColumn())).getDisplayValues() : [];
  });
  return kq;
}

// "…/hoangthithuong/toan3-bai01/" → "Toan3_Bai01"; "…/toan4-gk1de1-k7m2qx/" → "Toan4_GK1De1" (file thiếu cột "Trang kết quả")
function tabTuLink(link) {
  const m = String(link || '').match(/\/([a-z]+)(\d+)-([a-z0-9]+?)(?:-[a-z0-9]{6})?\/?$/i);
  if (!m) return '';
  const MON = { toan: 'Toan', tiengviet: 'TiengViet', tienganh: 'TiengAnh', nguvan: 'NguVan', sinhhoc: 'SinhHoc', khtn: 'KHTN', vatli: 'VatLi', hoahoc: 'HoaHoc', khoahoc: 'KhoaHoc', lsdl: 'LSDL' };
  const mon = MON[m[1].toLowerCase()] || (m[1].charAt(0).toUpperCase() + m[1].slice(1));
  const sau = m[3].replace(/^bai/i, 'Bai').replace(/^unit/i, 'Unit').replace(/^(gk1|ck1|gk2|cn)de(\d+)$/i, (x, a, b) => a.toUpperCase() + 'De' + b);
  return mon + m[2] + '_' + sau;
}
function nfc(t) { return String(t || '').normalize('NFC'); }

// ---------- tiện ích đọc số / giờ ----------
function so(x) {
  if (typeof x === 'number') return x;
  const s = String(x == null ? '' : x).trim().replace(/\s/g, '');
  if (!s) return 0;
  const n = Number(s.indexOf(',') >= 0 ? s.replace(/\./g, '').replace(',', '.') : /^-?\d+\.\d{1,2}$/.test(s) ? s : s.replace(/\./g, ''));
  return isNaN(n) ? 0 : n;
}
function giay(x) {   // "10p30s" (bản 4.3+) hoặc số phút "10,5" (bản cũ)
  const s = String(x == null ? '' : x).trim();
  const m = s.match(/^(\d+)\s*p\s*(\d+)\s*s$/i);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  return Math.round(so(s) * 60);
}
function ngay(x) {   // "15/11/2026 15:37:16" → "2026-11-15T15:37:16"
  if (x instanceof Date) return Utilities.formatDate(x, 'Asia/Ho_Chi_Minh', "yyyy-MM-dd'T'HH:mm:ss");
  const m = String(x || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (!m) return '';
  const p = n => ('0' + n).slice(-2);
  return m[3] + '-' + p(m[2]) + '-' + p(m[1]) + 'T' + p(m[4] || 0) + ':' + p(m[5] || 0) + ':' + p(m[6] || 0);
}
function maCau(x) {
  const s = String(x == null ? '' : x).trim();
  const t = s.normalize('NFC');
  return t === 'Đ' ? '1' : t === 'Đ2' ? '2' : t === 'S' ? '0' : '-';
}

// ---------- cache chia mảnh (giới hạn 100 KB / khoá) ----------
function datCache(c, key, s, giayLuu) {
  try {
    const n = Math.ceil(s.length / 90000), o = {};
    if (n > 90) return;
    for (let i = 0; i < n; i++) o[key + '_' + i] = s.substr(i * 90000, 90000);
    o[key] = String(n);
    c.putAll(o, giayLuu);
  } catch (err) { }
}
function layCache(c, key) {
  try {
    const n = Number(c.get(key));
    if (!n) return null;
    const keys = []; for (let i = 0; i < n; i++) keys.push(key + '_' + i);
    const o = c.getAll(keys);
    let s = '';
    for (let i = 0; i < n; i++) { if (o[keys[i]] == null) return null; s += o[keys[i]]; }
    return s;
  } catch (err) { return null; }
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Chạy tay để xem mã quản lý + link của các cô (Nhật ký thực thi)
function xemMaQuanLy() {
  docBang(fileCauHinh(false).getSheetByName(TAB_GV)).forEach(r => Logger.log(r[1] + ' | ' + r[4] + ' | mã: ' + r[3]));
}


// ======================= GHIM 3 TRANG QUAN TRỌNG (bản 1.3) =======================
// Chỉ đổi VỊ TRÍ + MÀU THẺ trang trong file báo cáo, không đọc/ghi ô dữ liệu nào ngoài trang "Link bài tập" (chỉ đọc).
const TRANG_DAU = [['Thống kê', { red: 1, green: 0.8, blue: 0 }], ['Tổng hợp', { red: 0.2, green: 0.66, blue: 0.33 }], ['Link bài tập', { red: 1, green: 0.5, blue: 0.1 }]];
const TRANG_CUOI = [['Các lần làm', { red: 0.6, green: 0.5, blue: 0.95 }], ['Hàng đợi', { red: 0.7, green: 0.7, blue: 0.7 }]];
const KY_DE = { GK1: 1, CK1: 2, GK2: 3, CK2: 4, CN: 4 };

// Cài 1 lần: chạy ngay + hẹn chạy mỗi 15 phút
function caiSapTrang() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'sapTrang') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('sapTrang').timeBased().everyMinutes(15).create();   // tài khoản Gmail thường: trình kích hoạt tối đa 90 phút chạy/ngày → 15 phút/lần (~30 s/lần)
  sapTrang();
}

// Xếp lại mọi file báo cáo đang bật (trang "Các bộ"); file nào đã đúng thứ tự thì không ghi gì.
function sapTrang() {
  const bo = docBang(fileCauHinh(false).getSheetByName(TAB_BO));
  const daXem = {};
  let doi = 0, loi = 0;
  bo.forEach(r => {
    const id = String(r[5] || '').trim();
    if (!id || daXem[id] || String(r[6]).toUpperCase() === 'FALSE') return;
    daXem[id] = 1;
    if (Object.keys(daXem).length > 1) Utilities.sleep(300);   // hạn mức Sheets ~60 lượt đọc/phút dùng chung với trang web → rải ra
    try { doi += sapTrangMotFile(id); } catch (err) { loi++; Logger.log(id + ': ' + err); }
  });
  Logger.log('Đã xếp lại ' + doi + ' file; lỗi ' + loi);
  return doi;
}

function sapTrangMotFile(id) {
  const ds = Sheets.Spreadsheets.get(id, { fields: 'sheets.properties(sheetId,title,index,tabColorStyle)' }).sheets.map(s => s.properties);
  ds.sort((a, b) => (a.index || 0) - (b.index || 0));
  const theoTen = {}; ds.forEach(p => { theoTen[nfc(p.title)] = p; });
  // thứ tự bài theo trang "Link bài tập"
  // thứ tự bài theo trang "Link bài tập" – nhớ 6 giờ (đỡ tốn lượt đọc; trang bài mới chưa có trong bộ nhớ thì đọc lại)
  const cache = CacheService.getScriptCache(), kc = 'lk_' + id;
  let thuTu = null;
  try { thuTu = JSON.parse(cache.get(kc) || 'null'); } catch (err) { }
  const link = theoTen['Link bài tập'];
  const thieu = !thuTu || ds.some(p => thuTu[nfc(p.title)] == null && KHONG_PHAI_BAI.indexOf(nfc(p.title)) < 0 && !thuTu['__' + nfc(p.title)]);
  if (link && thieu) {
    thuTu = thuTuLink(Sheets.Spreadsheets.Values.get(id, "'" + link.title.replace(/'/g, "''") + "'!A1:L600").values || []);
    ds.forEach(p => { if (thuTu[nfc(p.title)] == null) thuTu['__' + nfc(p.title)] = 1; });   // trang lạ đã biết: khỏi đọc lại
    try { cache.put(kc, JSON.stringify(thuTu), 21600); } catch (err) { }
  }
  thuTu = thuTu || {};
  const dau = TRANG_DAU.map(x => theoTen[x[0]]).filter(Boolean);
  const cuoi = TRANG_CUOI.map(x => theoTen[x[0]]).filter(Boolean);
  const daXep = dau.concat(cuoi).map(p => p.sheetId);
  const bai = ds.filter(p => daXep.indexOf(p.sheetId) < 0).sort((a, b) => soSanhBai(nfc(a.title), nfc(b.title), thuTu));
  const muon = dau.concat(bai, cuoi);

  const yc = [];
  const hienTai = ds.map(p => p.sheetId);
  muon.forEach((p, i) => {
    if (hienTai[i] === p.sheetId) return;
    // đưa trang về vị trí i (luôn dời sang trái vì các vị trí trước đã đúng) – mô phỏng để biết vị trí hiện tại
    hienTai.splice(hienTai.indexOf(p.sheetId), 1); hienTai.splice(i, 0, p.sheetId);
    yc.push({ updateSheetProperties: { properties: { sheetId: p.sheetId, index: i }, fields: 'index' } });
  });
  TRANG_DAU.concat(TRANG_CUOI).forEach(x => {
    const p = theoTen[x[0]]; if (!p) return;
    const c = ((p.tabColorStyle || {}).rgbColor) || {};
    const giong = ['red', 'green', 'blue'].every(k => Math.abs((c[k] || 0) - (x[1][k] || 0)) < 0.02);
    if (!giong) yc.push({ updateSheetProperties: { properties: { sheetId: p.sheetId, tabColorStyle: { rgbColor: x[1] } }, fields: 'tabColorStyle' } });
  });
  if (!yc.length) return 0;
  Sheets.Spreadsheets.batchUpdate({ requests: yc }, id);
  return 1;
}

// Trang "Link bài tập" → { tên trang: thứ tự }. Tìm dòng tiêu đề như docBo (file mới và file cũ).
function thuTuLink(lk) {
  const kq = {};
  let hd = -1;
  for (let i = 0; i < Math.min(lk.length, 10); i++) { const r = (lk[i] || []).map(nfc); if (r.some(x => /^Link/i.test(x)) && r.some(x => /^(Trang kết quả|Tên bài)/i.test(x))) { hd = i; break; } }
  if (hd < 0) return kq;
  const h = lk[hd].map(nfc), cLink = h.findIndex(x => /^Link/i.test(x)), cTab = h.findIndex(x => /^Trang kết quả/i.test(x));
  let n = 0;
  lk.slice(hd + 1).forEach(r => {
    const tab = cTab >= 0 ? nfc(r[cTab] || '').trim() : tabTuLink(cLink >= 0 ? r[cLink] : '');
    if (tab && kq[tab] == null) kq[tab] = n++;
  });
  return kq;
}

// Trang có trong "Link bài tập" xếp theo đó; trang khác (bản cũ, bản sao…) xếp sau: bài trước, đề sau (GK1 → CK1 → GK2 → CN), số tăng dần.
function soSanhBai(a, b, thuTu) {
  const ta = thuTu[a], tb = thuTu[b];
  if (ta != null || tb != null) {
    if (ta == null) return 1;
    if (tb == null) return -1;
    return ta - tb;
  }
  const kyA = khoaDe(a), kyB = khoaDe(b);
  if (kyA !== kyB) return kyA - kyB;
  return a.localeCompare(b, 'vi', { numeric: true, sensitivity: 'base' });
}
function khoaDe(t) {
  const m = t.match(/_(GK1|CK1|GK2|CK2|CN)/i);
  return m ? KY_DE[m[1].toUpperCase()] : 0;
}

// ======================= NÚT "MỞ PHIẾU BÀI TẬP" + "SAO CHÉP LINK" Ở TRANG "LINK BÀI TẬP" (bản 1.4, 01/12/2026) =======================
// Chèn 1 cột ngay sau cột link: "Làm bài" = HYPERLINK(link;"▶ Mở Phiếu bài tập") (cột "Gửi cho lớp" đã bỏ từ 1.6).
// Cột link chữ giữ nguyên (là nguồn) nhưng ẨN. Tìm cột theo CHỮ tiêu đề (3 kiểu trang Link). Chạy lại nhiều lần không sao:
// file đã có nút thì chỉ điền nút cho dòng link mới thêm. caiNutLink: chạy ngay + hẹn chạy lại mỗi đêm (2–3 giờ sáng).
const TRANG_CHEP = 'https://phieubaitaponline.github.io/quanly/chep/';
function caiNutLink() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'themNutLink') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('themNutLink').timeBased().everyDays(1).atHour(2).create();
  themNutLink();
}

function themNutLink(chiFile) {
  if (typeof chiFile !== 'string') chiFile = '';                  // trình kích hoạt truyền vào đối tượng sự kiện
  if (chiFile) { const k = nutLinkMotFile(chiFile); Logger.log(chiFile + ': ' + k); return [k]; }
  const bo = docBang(fileCauHinh(false).getSheetByName(TAB_BO));
  const daXem = {}, kq = [];
  bo.forEach(r => {
    const id = String(r[5] || '').trim();
    if (!id || daXem[id] || String(r[6]).toUpperCase() === 'FALSE' || (chiFile && id !== chiFile)) return;
    daXem[id] = 1;
    if (Object.keys(daXem).length > 1) Utilities.sleep(2000);    // ~3 lượt đọc/file, hạn mức 60/phút dùng chung với trang web
    try { kq.push(r[1] + ': ' + nutLinkMotFile(id)); } catch (err) { kq.push(r[1] + ': LỖI ' + err); }
  });
  Logger.log(kq.join('\n'));
  return kq;
}

function cotChu(c) { let s = ''; c++; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; }

function nutLinkMotFile(id) {
  const meta = Sheets.Spreadsheets.get(id, { fields: 'properties(locale),sheets(properties(sheetId,title,gridProperties(rowCount)))' });
  const sp = meta.sheets.map(s => s.properties).find(p => nfc(p.title) === 'Link bài tập');
  if (!sp) return 'không có trang Link bài tập';
  const ten = "'" + sp.title.replace(/'/g, "''") + "'";
  const g = Sheets.Spreadsheets.get(id, { ranges: [ten + '!A1:Z' + Math.min(sp.gridProperties.rowCount || 1000, 1000)], includeGridData: true,
    fields: 'sheets(data(rowData(values(formattedValue,hyperlink,userEnteredValue)),columnMetadata(pixelSize)))' }).sheets[0].data[0];
  const rows = (g.rowData || []).map(r => r.values || []);
  const o = (r, c) => (rows[r] && rows[r][c]) || {};
  const txt = (r, c) => nfc(o(r, c).formattedValue || '').trim();
  let hd = -1;
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const h = rows[i].map((v, c) => txt(i, c));
    if (h.some(x => /^Link/i.test(x)) && h.some(x => /^(Trang kết quả|Tên bài)/i.test(x))) { hd = i; break; }
  }
  if (hd < 0) return 'không thấy dòng tiêu đề';
  const h = rows[hd].map((v, c) => txt(hd, c));
  const cL = h.findIndex(x => /^Link/i.test(x)), cT = h.findIndex(x => /^Tên bài/i.test(x));
  const daCo = h.indexOf('Làm bài') === cL + 1;
  // các dòng có link
  const ds = [];
  for (let r = hd + 1; r < rows.length; r++) {
    const v = o(r, cL), f = String(v.formattedValue || '').trim();
    const u = /^https?:\/\//.test(f) ? f : (v.hyperlink && /^https?:\/\//.test(v.hyperlink) ? v.hyperlink : '');
    if (!u) continue;
    if (daCo && ((o(r, cL + 1).userEnteredValue || {}).formulaValue)) continue;   // đã có nút
    ds.push([r, u, f !== u]);
  }
  if (daCo && !ds.length) return 'đã có nút, không có dòng mới';
  const sid = sp.sheetId, yc = [];
  if (!daCo) {
    yc.push({ insertDimension: { range: { sheetId: sid, dimension: 'COLUMNS', startIndex: cL + 1, endIndex: cL + 2 }, inheritFromBefore: true } });
    yc.push({ updateCells: { start: { sheetId: sid, rowIndex: hd, columnIndex: cL + 1 }, rows: [{ values: [{ userEnteredValue: { stringValue: 'Làm bài' } }] }], fields: 'userEnteredValue' } });
    yc.push({ updateDimensionProperties: { range: { sheetId: sid, dimension: 'COLUMNS', startIndex: cL + 1, endIndex: cL + 2 }, properties: { pixelSize: 185 }, fields: 'pixelSize' } });
    yc.push({ updateDimensionProperties: { range: { sheetId: sid, dimension: 'COLUMNS', startIndex: cL, endIndex: cL + 1 }, properties: { hiddenByUser: true }, fields: 'hiddenByUser' } });
    const cK = h.findIndex(x => /^Trang kết quả/i.test(x));      // ghi chú đầu trang nói "cột F" → đổi theo cột mới
    if (cK > cL && hd > 0) yc.push({ findReplace: { find: 'cột ' + cotChu(cK), replacement: 'cột ' + cotChu(cK + 1), matchCase: true,
      range: { sheetId: sid, startRowIndex: 0, endRowIndex: hd, startColumnIndex: 0, endColumnIndex: 26 } } });
    const rongTen = cT >= 0 && g.columnMetadata && g.columnMetadata[cT] ? g.columnMetadata[cT].pixelSize : 0;
    if (rongTen > 420) yc.push({ updateDimensionProperties: { range: { sheetId: sid, dimension: 'COLUMNS', startIndex: cT, endIndex: cT + 1 }, properties: { pixelSize: 360 }, fields: 'pixelSize' } });
  }
  const sep = /^vi/i.test((meta.properties || {}).locale || '') ? ';' : ',';
  const L = cotChu(cL), T = cT >= 0 ? cotChu(cT) : '';
  const congThuc = (r, s) => [
    '=IF(' + L + r + '="";"";HYPERLINK(' + L + r + ';"▶ Mở Phiếu bài tập"))',
    '=IF(' + L + r + '="";"";HYPERLINK("' + TRANG_CHEP + '?u="&' + L + r + ';"📋 Sao chép link"))'
  ].map(x => s === ';' ? x : x.replace(/;/g, s));
  const nut = (f, nen, chu) => ({ userEnteredValue: { formulaValue: f }, userEnteredFormat: { backgroundColorStyle: { rgbColor: nen }, horizontalAlignment: 'CENTER', verticalAlignment: 'MIDDLE', wrapStrategy: 'CLIP',
    textFormat: { fontSize: 11, bold: true, underline: false, foregroundColorStyle: { rgbColor: chu } } } });
  const TRUONG = 'userEnteredValue,userEnteredFormat.backgroundColorStyle,userEnteredFormat.horizontalAlignment,userEnteredFormat.verticalAlignment,userEnteredFormat.wrapStrategy,userEnteredFormat.textFormat';
  const ghiNut = s => ds.map(d => {
    const f = congThuc(d[0] + 1, s);
    return { updateCells: { start: { sheetId: sid, rowIndex: d[0], columnIndex: cL + 1 }, rows: [{ values: [
      nut(f[0], { red: 0.42, green: 0.306, blue: 0.902 }, { red: 1, green: 1, blue: 1 })] }], fields: TRUONG } };
  });
  ds.forEach(d => {
    if (d[2]) yc.push({ updateCells: { start: { sheetId: sid, rowIndex: d[0], columnIndex: cL }, rows: [{ values: [{ userEnteredValue: { stringValue: d[1] } }] }], fields: 'userEnteredValue' } });
    yc.push({ updateDimensionProperties: { range: { sheetId: sid, dimension: 'ROWS', startIndex: d[0], endIndex: d[0] + 1 }, properties: { pixelSize: 32 }, fields: 'pixelSize' } });
  });
  Sheets.Spreadsheets.batchUpdate({ requests: yc.concat(ghiNut(sep)) }, id);
  // kiểm 1 ô: công thức lỗi (khác dấu ngăn theo vùng) → ghi lại bằng dấu kia
  if (ds.length) {
    const o1 = cotChu(cL + 1) + (ds[0][0] + 1);
    const v = ((Sheets.Spreadsheets.Values.get(id, ten + '!' + o1).values || [['']])[0] || [''])[0];
    if (String(v).charAt(0) === '#' || String(v) === '') {
      Sheets.Spreadsheets.batchUpdate({ requests: ghiNut(sep === ';' ? ',' : ';') }, id);
      return (daCo ? 'thêm nút ' : 'tạo nút ') + ds.length + ' dòng (đổi dấu ngăn công thức)';
    }
  }
  const la = ds.filter(d => !/^https:\/\/((phieubaitaponline|toan5online)\.github\.io\/|[a-z0-9-]+\.pages\.dev(\/|$))/i.test(d[1])).length;   // trang chép link chỉ nhận 2 kiểu này
  return (daCo ? 'thêm nút ' : 'tạo nút ') + ds.length + ' dòng' + (ds.some(d => d[2]) ? ' (sửa ' + ds.filter(d => d[2]).length + ' ô link về dạng chữ)' : '') + (la ? ' – ' + la + ' link tên miền lạ' : '');
}

// File DÙNG THỬ (không nằm trong "Các bộ"): sửa/điền nút ở trang Link bài tập
function nutLinkDungThu() { themNutLink('1mHbf0nS8DeCVGgmeQuAPWKH2qGlW22cf90AKW-iK49M'); }

// ======================= BỎ NÚT "SAO CHÉP LINK" (bản 1.6, 01/12/2026 – người dùng: "bỏ tính năng sao chép đi") =======================
function boNutChep(chiFile) {
  if (typeof chiFile !== 'string') chiFile = '';
  const ids = chiFile ? [chiFile] : ['1mHbf0nS8DeCVGgmeQuAPWKH2qGlW22cf90AKW-iK49M'];   // file dùng thử + mọi file "Các bộ"
  if (!chiFile) { const daXem = {}; docBang(fileCauHinh(false).getSheetByName(TAB_BO)).forEach(r => { const id = String(r[5] || '').trim(); if (id && !daXem[id] && String(r[6]).toUpperCase() !== 'FALSE') { daXem[id] = 1; ids.push(id); } }); }
  const kq = [];
  ids.forEach((id, i) => {
    if (i) Utilities.sleep(1500);
    try {
      const meta = Sheets.Spreadsheets.get(id, { fields: 'sheets(properties(sheetId,title))' });
      const sp = meta.sheets.map(s => s.properties).find(p => nfc(p.title) === 'Link bài tập');
      if (!sp) { kq.push(id + ': không có trang Link'); return; }
      const v = Sheets.Spreadsheets.Values.get(id, "'" + sp.title.replace(/'/g, "''") + "'!A1:Z10").values || [];
      let hd = -1, cG = -1, cK = -1;
      v.forEach((r, j) => { const h = (r || []).map(x => nfc(x).trim()); const g = h.indexOf('Gửi cho lớp'); if (hd < 0 && g >= 0) { hd = j; cG = g; cK = h.findIndex(x => /^Trang kết quả/i.test(x)); } });
      if (cG < 0) { kq.push(id + ': không có cột Gửi cho lớp'); return; }
      const yc = [{ deleteDimension: { range: { sheetId: sp.sheetId, dimension: 'COLUMNS', startIndex: cG, endIndex: cG + 1 } } }];
      if (cK > cG && hd > 0) yc.push({ findReplace: { find: 'cột ' + cotChu(cK), replacement: 'cột ' + cotChu(cK - 1), matchCase: true,
        range: { sheetId: sp.sheetId, startRowIndex: 0, endRowIndex: hd, startColumnIndex: 0, endColumnIndex: 26 } } });
      Sheets.Spreadsheets.batchUpdate({ requests: yc }, id);
      kq.push(id + ': đã bỏ cột ' + cotChu(cG));
    } catch (err) { kq.push(id + ': LỖI ' + err); }
  });
  Logger.log(kq.join('\n'));
  return kq;
}

// Bỏ nút sao chép riêng cho 10 file cô Quỳnh (người dùng: "bỏ của cô quỳnh trước")
function boNutChepQuynh() {
  const kq = [];
  docBang(fileCauHinh(false).getSheetByName(TAB_BO)).filter(r => r[0] === 'ngonhuquynh').forEach((r, i) => {
    if (i) Utilities.sleep(1500);
    kq.push(r[1] + ' → ' + boNutChep(String(r[5]).trim()).join(' '));
  });
  Logger.log(kq.join('\n'));
}
