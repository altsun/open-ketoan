/** Nhân sự (PHASE-044) — phần máy chủ. Mọi action khai ở đây VÀ trong bizcity.module.json (`actions`). */
// [2026-12-07 08:28 AM khanhtd] PHASE-044 — B1 (S044-3): đăng ký action B1 (đóng góp)
// [2026-12-09 11:15 AM khanhtd] PHASE-044 — B2 (S044-4): đăng ký action bảng lương (đóng góp)
import { defineModule } from '@bizcity/module-sdk';
import manifest from '../bizcity.module.json' with { type: 'json' };
import bangLuongBoGhiSo from './actions/bang-luong-bo-ghi-so.js';
import bangLuongDuyet from './actions/bang-luong-duyet.js';
import bangLuongGet from './actions/bang-luong-get.js';
import bangLuongGhiSo from './actions/bang-luong-ghi-so.js';
import bangLuongGuiDuyet from './actions/bang-luong-gui-duyet.js';
import bangLuongHuy from './actions/bang-luong-huy.js';
import bangLuongLap from './actions/bang-luong-lap.js';
import bangLuongList from './actions/bang-luong-list.js';
import bangLuongTinh from './actions/bang-luong-tinh.js';
import bangLuongTraLai from './actions/bang-luong-tra-lai.js';
import caiDatGet from './actions/cai-dat-get.js';
import chiLuongChi from './actions/chi-luong-chi.js';
import chiLuongConPhaiChi from './actions/chi-luong-con-phai-chi.js';
import chiLuongDoiChieu from './actions/chi-luong-doi-chieu.js';
import chiLuongHuy from './actions/chi-luong-huy.js';
import chiLuongList from './actions/chi-luong-list.js';
import chiLuongNop from './actions/chi-luong-nop.js';
import chiLuongTamUng from './actions/chi-luong-tam-ung.js';
import danhMucGet from './actions/danh-muc-get.js';
import hopDongDuyet from './actions/hop-dong-duyet.js';
import hopDongHuy from './actions/hop-dong-huy.js';
import hopDongList from './actions/hop-dong-list.js';
import hopDongSave from './actions/hop-dong-save.js';
import nhanVienGet from './actions/nhan-vien-get.js';
import nhanVienList from './actions/nhan-vien-list.js';
import nhanVienNgung from './actions/nhan-vien-ngung.js';
import nhanVienSave from './actions/nhan-vien-save.js';

export default defineModule({
  manifest,
  actions: [
    bangLuongBoGhiSo,
    bangLuongDuyet,
    bangLuongGet,
    bangLuongGhiSo,
    bangLuongGuiDuyet,
    bangLuongHuy,
    bangLuongLap,
    bangLuongList,
    bangLuongTinh,
    bangLuongTraLai,
    caiDatGet,
    chiLuongChi,
    chiLuongConPhaiChi,
    chiLuongDoiChieu,
    chiLuongHuy,
    chiLuongList,
    chiLuongNop,
    chiLuongTamUng,
    danhMucGet,
    hopDongDuyet,
    hopDongHuy,
    hopDongList,
    hopDongSave,
    nhanVienGet,
    nhanVienList,
    nhanVienNgung,
    nhanVienSave,
  ],
  subscribers: [],
});
