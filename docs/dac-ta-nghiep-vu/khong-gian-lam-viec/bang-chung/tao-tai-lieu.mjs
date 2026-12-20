// Sinh phần màn, yêu cầu, nghiệm thu của khong-gian-lam-viec.md từ prototype/js/ghi-chu.js; vẽ hai hình quy trình; xuất ba PDF
// node tao-tai-lieu.mjs [--pdf]        dùng hàm chung ở ../../van-hanh-chuoi/bang-chung/tao-tai-lieu.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import '../prototype/js/ghi-chu.js';
import { CANH } from './chup-man.mjs';
import { chu, hop, mt, svg, taoTaiLieu } from '../../van-hanh-chuoi/bang-chung/tao-tai-lieu.mjs';
const TEN = { w01: 'Bàn làm việc', w02: 'Đổi nơi làm việc', w03: 'Thẻ và phiếu làm dở', w04: 'Khung chứng từ', w05: 'Mẫu bàn theo vai', w06: 'Máy dùng chung, bàn giao' };
const CHU = { // [tên ảnh]: điều người đọc cần thấy; ảnh có * được nhúng vào tài liệu chính
  w01: '*Hà giữ hai ghế: việc gom theo từng ghế, việc của ghế khác thì đổi ghế rồi mở', 'w01-ktt': 'Kế toán trưởng: số toàn công ty, nói rõ 4 trên 700 cửa hàng chưa gửi', 'w01-quan-ly': 'Quản lý chi nhánh: số của CN Phú Thọ, bằng số ở màn M01', 'w01-kho': '*Thủ kho: có việc và hàng đang chờ, không có khối tiền',
  'w01-thu-ngan': 'Thu ngân: ca bán và phiếu nộp tiền đang làm dở', 'w01-het-uy-quyen': '*18:00, uỷ quyền hết giờ: tự rời ghế duyệt thay và báo cho người dùng', 'w01-khong-quyen': 'Dũng chưa tới ngày nhận việc: nói rõ chưa có ghế, không nói hết việc',
  w02: '*Xem trước ảnh hưởng trước khi đổi sang ghế duyệt thay', 'w02-chuyen-kho': 'Bình đã chuyển từ kho 106 sang kho 109', 'w02-chua-toi': 'Ghế chưa tới ngày: hiện ra kèm lý do, không chọn được',
  w03: '*Sau khi chuyển kho: thẻ của kho cũ bị khoá, phiếu dở chờ bàn giao', 'w03-doi-goc': '*Chứng từ gốc đã đổi trong lúc phiếu còn dở: so sánh, không cho ghi', 'w03-ky-khoa': 'Phiếu dở thuộc kỳ đã khoá; thẻ duyệt cần ghế khác',
  w04: '*Thủ kho nhận tiếp 2 hộp, lưu dở hoặc ghi chính thức', 'w04-ke-toan': 'Kế toán nội bộ xem bút toán của cùng phiếu', 'w04-cho-duyet': 'Người lập thấy phiếu đang chờ ai, không có nút Duyệt', 'w04-duyet': '*Quản lý chi nhánh mở cùng phiếu: có nút Duyệt', 'w04-khong-quyen': 'Chứng từ ngoài phạm vi: nêu đúng bước bị từ chối, không tải nội dung',
  w05: '*Mẫu bàn của cửa hàng trưởng, phiên bản 2', 'w05-thu-kho': 'Mẫu của thủ kho: khối nào vai không có quyền thì không bật được', 'w05-nhan-vien': 'Nhân viên chỉ xem mẫu, ẩn được khối trên bàn của mình',
  w06: '*Bình kết phiên ở máy kho 106 và chọn người nhận phiếu dở', 'w06-nguoi-sau': '*Dũng vào cùng máy: chỉ thấy phiếu được giao cho mình', 'w06-nhat-ky': 'Kế toán trưởng xem nhật ký ghế và máy',
};
const BL = { 63: '23', 64: '25', 65: '25', 66: '23', 67: '23', 68: '24', 69: '26', 70: '24', 71: '24', 72: '21', 73: '27', 74: '27', 75: '27', 76: '27', 77: '25', 78: '25', 79: '25', 80: '28', 81: '20', 82: '24', 83: '29' };
const DO = { vien: '#c62828' };
const hinh = (ghi) => {
  ghi('doi-ghe.svg', svg(1100, 330, 'Đổi ghế thì cái gì đi theo, cái gì giữ nguyên',
    hop(12, 120, 150, 62, 'Ghế đang ngồi:\nkế toán chi nhánh') + hop(215, 120, 150, 62, 'Chọn ghế khác\nở Đổi nơi làm việc') + hop(418, 120, 160, 62, 'Xem trước ảnh\nhưởng từng thẻ', DO) + hop(631, 120, 150, 62, 'Chuyển ghế,\nghi nhật ký', DO)
    + hop(860, 12, 228, 62, 'Bàn làm việc, menu, số liệu:\nđi theo ghế mới') + hop(860, 92, 228, 76, 'Thẻ: xét lại quyền,\ndùng tiếp, chỉ xem,\ncần ghế khác hoặc khoá', DO) + hop(860, 186, 228, 62, 'Phiếu dở: giữ đơn vị,\nkho, kỳ lúc lập', DO) + hop(860, 264, 228, 48, 'Bộ sổ: không đổi')
    + mt('M162 151H213') + mt('M365 151H416') + mt('M578 151H629') + mt('M781 151H820V43H858') + mt('M781 151H820V130H858') + mt('M781 151H820V217H858') + mt('M781 151H820V288H858')
    + chu(12, 300, 'Viền đỏ: phần cần bổ sung.', 'fill="#556" font-size="12"')));
  ghi('vong-doi-phieu-do.svg', svg(1100, 320, 'Vòng đời một phiếu đang làm dở',
    hop(12, 40, 130, 60, 'Đang nhập') + hop(250, 40, 160, 60, 'Đang dở, lưu\ntrên máy chủ', DO) + hop(560, 40, 190, 60, 'Mở lại: xét quyền, kỳ,\nchứng từ gốc', DO) + hop(900, 40, 180, 60, 'Ghi chính thức qua\ncửa nạp hiện có')
    + hop(250, 210, 160, 60, 'Chờ người khác\nnhận', DO) + hop(560, 210, 190, 60, 'Không ghi được:\nnêu chỗ khác, lý do', DO) + hop(900, 210, 180, 60, 'Đã bỏ, có lý do,\ngiữ lịch sử', DO)
    + mt('M142 70H248', 'Lưu dở', 195, 62) + mt('M410 70H558', 'Mở lại', 484, 62) + mt('M750 70H898', 'Còn đúng', 824, 62) + mt('M300 100V208', 'Bàn giao', 268, 158) + mt('M360 208V102', 'Nhận hoặc trả', 408, 158) + mt('M655 100V208', 'Đã khác', 688, 158) + mt('M750 240H898', 'Bỏ', 824, 232) + mt('M558 240H412', 'Giao', 485, 232)
    + chu(12, 306, 'Chỉ bước "Ghi chính thức" mới sinh số chứng từ, đổi tồn kho và đổi sổ.', 'fill="#556" font-size="12"')));
};
await taoTaiLieu({ GOC: path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), GC: globalThis.GCW, CANH, TEN, CHU, BL, tep: 'khong-gian-lam-viec', ten: 'Không gian làm việc', ngan: 'Không gian làm việc', soMan: 6, font: '../van-hanh-chuoi/prototype/font', duyet: 'Chủ dự án đã duyệt mockup, chưa nghiệm thu trên phần mềm thật', hinh });
