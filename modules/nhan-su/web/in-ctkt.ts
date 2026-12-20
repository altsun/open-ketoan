/**
 * PHASE-044 G16 (NT-NS-008) — in chứng từ khấu trừ thuế TNCN (bản giấy / lưu PDF bằng hộp in của trình duyệt) theo bố cục mẫu chứng từ khấu trừ:
 * tổ chức trả thu nhập · người nộp thuế · thu nhập và thuế. Số liệu lấy từ ảnh chụp lúc lập. Chưa ký số (BLOCKED). Hàm dựng HTML thuần — test dùng lại.
 */
// [2026-12-18 08:46 AM khanhtd] PHASE-044 — G16 / NT-NS-008: bản in chứng từ khấu trừ thuế TNCN (đóng góp)
import { esc, moIn, tien } from './in-luong';
import type { PitCert } from './lib';

const dong = (stt: string, nhan: string, gt: string) => `<tr><td class="c">${stt}</td><td>${esc(nhan)}</td><td class="r">${gt}</td></tr>`;
const ngay = (iso: string) => `ngày ${iso.slice(8, 10)} tháng ${iso.slice(5, 7)} năm ${iso.slice(0, 4)}`;

/** HTML một chứng từ khấu trừ (thuần). Chứng từ đã huỷ in kèm dòng ĐÃ HUỶ. */
export function chungTuKhauTru(c: PitCert): string {
  const s = c.snapshot;
  const f = s.figures;
  return `<section class="page phieu">
    <div class="hd"><div><b>${esc(s.payer.name)}</b><br>MST: ${esc(s.payer.taxCode)}</div><div class="r">Ký hiệu: <b>${esc(c.symbol)}</b><br>Số: <b>${esc(c.no)}</b></div></div>
    <h2>CHỨNG TỪ KHẤU TRỪ THUẾ THU NHẬP CÁ NHÂN</h2>
    ${c.status === 'cancelled' ? `<p class="nhap">ĐÃ HUỶ — ${esc(c.cancelledReason ?? '')}</p>` : ''}
    ${c.replacesNo ? `<p class="c"><i>Thay thế chứng từ số ${esc(c.replacesNo)}</i></p>` : ''}
    <!-- vf-ngoai-le: bản in chứng từ khấu trừ thuế TNCN (chuỗi HTML in, theo bố cục mẫu chứng từ) (đóng góp) -->
    <p><b>I. THÔNG TIN TỔ CHỨC TRẢ THU NHẬP</b></p>
    <table><tbody>
      ${dong('[01]', 'Tên tổ chức trả thu nhập', esc(s.payer.name))}${dong('[02]', 'Mã số thuế', esc(s.payer.taxCode))}${dong('[03]', 'Địa chỉ', esc(s.payer.address))}
    </tbody></table>
    <p><b>II. THÔNG TIN NGƯỜI NỘP THUẾ</b></p>
    <table><tbody>
      ${dong('[05]', 'Họ và tên', esc(s.employee.name))}${dong('[06]', 'Mã số thuế', esc(s.employee.taxCode ?? ''))}
      ${dong('[07]', 'Cá nhân cư trú / không cư trú', s.employee.resident ? 'Cư trú' : 'Không cư trú')}${dong('[08]', 'Số CCCD / hộ chiếu', esc(s.employee.idNumber ?? ''))}
    </tbody></table>
    <p><b>III. THÔNG TIN THUẾ THU NHẬP CÁ NHÂN KHẤU TRỪ</b></p>
    <table><tbody>
      ${dong('[12]', 'Khoản thu nhập', 'Tiền lương, tiền công')}
      ${dong('[13]', 'Thời điểm trả thu nhập', `tháng ${c.fromMonth}${c.toMonth !== c.fromMonth ? ` đến tháng ${c.toMonth}` : ''} năm ${c.year}`)}
      ${dong('[14]', 'Khoản đóng bảo hiểm bắt buộc', tien(f.insurance))}
      ${dong('[15]', 'Tổng thu nhập chịu thuế phải khấu trừ', tien(f.taxable))}
      ${dong('[16]', 'Tổng thu nhập tính thuế', tien(f.assessable))}
      ${dong('[17]', 'Số thuế thu nhập cá nhân đã khấu trừ', `<b>${tien(f.pit)}</b>`)}
    </tbody></table>
    <div class="ky"><div></div><div>${ngay(c.issueDate)}<br>ĐẠI DIỆN TỔ CHỨC TRẢ THU NHẬP<small>(Ký, ghi rõ họ tên, đóng dấu)</small></div></div>
  </section>`;
}

export const inChungTuKhauTru = (c: PitCert) => moIn(`Chứng từ khấu trừ ${c.symbol} ${c.no}`, chungTuKhauTru(c), true);
