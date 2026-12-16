// [2026-12-17 01:10 AM Nguyễn Văn Thủy] MH22 — đọc tệp zip ngay trên trình duyệt (zip tải từ cổng thuế có bản hiển thị hoá đơn) (đóng góp)
/**
 * Đọc zip tối giản, không thư viện ngoài: đọc mục lục cuối tệp (central directory), giải nén kiểu lưu thẳng (0) hoặc
 * deflate (8) bằng DecompressionStream có sẵn của trình duyệt. Đủ cho zip hoá đơn (vài tệp nhỏ); không hỗ trợ zip64 / mã hoá.
 */
export interface MucZip { ten: string; doc: () => Promise<Uint8Array> }

const u16 = (b: DataView, o: number) => b.getUint16(o, true);
const u32 = (b: DataView, o: number) => b.getUint32(o, true);

async function giaiNen(du: Uint8Array): Promise<Uint8Array> {
  const s = new Blob([du as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

/** Danh sách tệp trong zip (bỏ thư mục). Lỗi định dạng → ném lỗi có chữ dễ hiểu. */
export function docZip(buf: ArrayBuffer): MucZip[] {
  const b = new DataView(buf);
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) if (u32(b, i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Tệp không phải zip');
  const n = u16(b, eocd + 10);
  let p = u32(b, eocd + 16);
  const td = new TextDecoder('utf-8');
  const out: MucZip[] = [];
  for (let k = 0; k < n; k++) {
    if (u32(b, p) !== 0x02014b50) throw new Error('Mục lục zip hỏng');
    const cach = u16(b, p + 10), nen = u32(b, p + 20), lenTen = u16(b, p + 28), lenPhu = u16(b, p + 30), lenGhi = u16(b, p + 32), dau = u32(b, p + 42);
    const ten = td.decode(new Uint8Array(buf, p + 46, lenTen));
    p += 46 + lenTen + lenPhu + lenGhi;
    if (ten.endsWith('/')) continue;
    out.push({
      ten,
      doc: async () => {
        const batDau = dau + 30 + u16(b, dau + 26) + u16(b, dau + 28);
        const du = new Uint8Array(buf.slice(batDau, batDau + nen));
        if (cach === 0) return du;
        if (cach === 8) return giaiNen(du);
        throw new Error(`Kiểu nén ${cach} chưa hỗ trợ (${ten})`);
      },
    });
  }
  return out;
}
