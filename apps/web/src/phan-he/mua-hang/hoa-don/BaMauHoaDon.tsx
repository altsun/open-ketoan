// [2026-12-17 01:10 AM Nguyễn Văn Thủy] MH22 — ba mẫu xem hoá đơn: Mẫu người bán (PDF) · Mẫu cơ quan thuế (bản hiển thị của cổng thuế) · Mẫu chuẩn (dựng từ XML) (đóng góp)
/**
 * BA MẪU XEM HOÁ ĐƠN — dùng chung ở chi tiết hoá đơn (MH22) và khung hoá đơn gốc cạnh phiếu.
 *   Mẫu người bán     PDF bên bán phát hành (tệp đính kèm .pdf)
 *   Mẫu cơ quan thuế  bản hiển thị đúng như cổng thuế: tệp .html đính kèm, hoặc trang hiển thị trong zip tải từ cổng thuế
 *                     (giải nén trên trình duyệt, nhúng script / css / ảnh trong zip); zip có XSL + XML thì biến đổi XSL.
 *                     Không có bản của thuế → thẻ mờ.
 *   Mẫu chuẩn         bản phần mềm dựng từ XML gốc (có chữ ký số) — luôn có, dùng khi thiếu hai bản kia.
 * Mặc định mở Mẫu người bán; không có PDF thì Mẫu cơ quan thuế; không có nữa thì Mẫu chuẩn.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { SupplierInvoice } from '@bizcity/mua-hang-domain';
import { Loading } from '@/components/ui';
import { errorText } from '@/lib/api';
import { docZip, type MucZip } from '@/lib/docZip';
import { purchaseApi, type Attachment } from '../du-lieu';
import { BanTheHienTheoId } from './KhungHoaDonGoc';
import { MauMacDinh } from './MauMacDinh';

type Mau = 'nguoi-ban' | 'thue' | 'chuan';

const laPdf = (f: Attachment) => f.fileName.toLowerCase().endsWith('.pdf') || f.mime.includes('pdf');
const laHtml = (f: Attachment) => /\.html?$/i.test(f.fileName);
const laZip = (f: Attachment) => /\.zip$/i.test(f.fileName);
const laXml = (f: Attachment) => /\.xml$/i.test(f.fileName);

const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', svg: 'image/svg+xml', webp: 'image/webp', css: 'text/css', js: 'text/javascript', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf' };
const duoi = (t: string) => t.split('.').pop()?.toLowerCase() ?? '';
const tenGon = (t: string) => t.replace(/^\.\//, '').split('/').pop()!.toLowerCase();

function base64(du: Uint8Array): string {
  let s = '';
  for (let i = 0; i < du.length; i += 0x8000) s += String.fromCharCode(...du.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Dựng trang hiển thị của cổng thuế từ zip: trang .html (nhúng tài nguyên trong zip) hoặc XML + XSL. Không có → null. */
async function trangTuZip(buf: ArrayBuffer): Promise<string | null> {
  const muc = docZip(buf);
  const theoTen = new Map<string, MucZip>(muc.map((m) => [tenGon(m.ten), m]));
  const td = new TextDecoder('utf-8');
  const html = muc.filter((m) => /\.html?$/i.test(m.ten)).sort((a, b) => Number(/invoice|hoadon|hoa-don/i.test(b.ten)) - Number(/invoice|hoadon|hoa-don/i.test(a.ten)))[0];
  if (html) {
    let doc = td.decode(await html.doc());
    // Tài nguyên dùng tên tệp trong zip: nhúng thẳng vào trang (khung xem không có đường dẫn để tải).
    const thay: { tu: string; sang: string }[] = [];
    for (const m of doc.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>\s*<\/script>/gi)) {
      const t = theoTen.get(tenGon(m[1]!)); if (t) thay.push({ tu: m[0], sang: `<script>${td.decode(await t.doc()).replace(/<\/script/gi, '<\\/script')}</script>` });
    }
    for (const m of doc.matchAll(/<link\b[^>]*\bhref\s*=\s*["']([^"']+\.css)["'][^>]*>/gi)) {
      const t = theoTen.get(tenGon(m[1]!)); if (t) thay.push({ tu: m[0], sang: `<style>${td.decode(await t.doc())}</style>` });
    }
    for (const m of doc.matchAll(/\b(src|href)\s*=\s*["']([^"':]+\.(?:png|jpe?g|gif|svg|webp|woff2?|ttf))["']/gi)) {
      const t = theoTen.get(tenGon(m[2]!)); if (t) thay.push({ tu: m[0], sang: `${m[1]}="data:${MIME[duoi(m[2]!)] ?? 'application/octet-stream'};base64,${base64(await t.doc())}"` });
    }
    for (const x of thay) doc = doc.split(x.tu).join(x.sang);
    // Trang đọc tệp trong zip bằng fetch (vd invoice.xml): trả từ zip, không ra mạng.
    const van: Record<string, string> = {};
    for (const m of muc) if (/\.(xml|json|js|txt)$/i.test(m.ten)) van[tenGon(m.ten)] = td.decode(await m.doc());
    const shim = `<script>(function(){var Z=${JSON.stringify(van).replace(/</g, '\\u003c')};var f=window.fetch;window.fetch=function(u,o){var k=String(u&&u.url||u).split(/[?#]/)[0].split('/').pop().toLowerCase();return Z[k]!=null?Promise.resolve(new Response(Z[k])):f.call(this,u,o);};})();</script>`;
    return /<head[^>]*>/i.test(doc) ? doc.replace(/<head[^>]*>/i, (h) => h + shim) : shim + doc;
  }
  const xsl = muc.find((m) => /\.xslt?$/i.test(m.ten));
  const xml = muc.find((m) => /\.xml$/i.test(m.ten));
  if (xsl && xml && typeof XSLTProcessor !== 'undefined') {
    const p = new DOMParser();
    const proc = new XSLTProcessor();
    proc.importStylesheet(p.parseFromString(td.decode(await xsl.doc()), 'application/xml'));
    const kq = proc.transformToDocument(p.parseFromString(td.decode(await xml.doc()), 'application/xml'));
    return kq ? new XMLSerializer().serializeToString(kq) : null;
  }
  return null;
}

/** Bản hiển thị của cơ quan thuế: tệp .html đính kèm, hoặc trang trong zip tải từ cổng thuế. */
function BanCoQuanThue({ html, zip, khiKhong }: { html?: Attachment; zip?: Attachment; khiKhong: ReactNode }) {
  const tep = html ?? zip;
  const [v, setV] = useState<{ doc?: string | null; err?: string } | null>(null);
  useEffect(() => {
    let huy = false;
    setV(null);
    if (!tep) return;
    void (async () => {
      try {
        const blob = await purchaseApi.attachmentBlob(tep);
        const doc = html ? await blob.text() : await trangTuZip(await blob.arrayBuffer());
        if (!huy) setV({ doc });
      } catch (e) { if (!huy) setV({ err: errorText(e) }); }
    })();
    return () => { huy = true; };
  }, [tep?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!tep) return <>{khiKhong}</>;
  if (!v) return <div className="hd-ct-trong"><Loading /></div>;
  if (v.err || !v.doc) return (
    <div className="hd-ct-mau-cot">
      <div className="alert alert-warn" style={{ margin: 8 }}>{v.err ? `Không mở được bản của cơ quan thuế (${tep.fileName}): ${v.err}` : `Tệp ${tep.fileName} không có trang hiển thị của cổng thuế`} — đang hiện Mẫu chuẩn dựng từ XML.</div>
      {khiKhong}
    </div>
  );
  // Trang của cổng thuế có thể cần script để vẽ: cho chạy script nhưng tách khỏi phần mềm (không cùng gốc, không đọc được phiên đăng nhập).
  return <iframe className="hd-ct-khung" title="Bản hiển thị của cơ quan thuế" sandbox="allow-scripts" srcDoc={v.doc} style={{ background: '#fff' }} />;
}

export function BaMauHoaDon({ id, inv, lienQuan }: { id: string; inv?: SupplierInvoice; /** Nút mở hoá đơn liên quan (thay thế / bị thay thế) — hiện trong Mẫu chuẩn. */ lienQuan?: ReactNode }) {
  const att = useQuery({ queryKey: ['mua-hang', 'att', 'invoice', id], queryFn: () => purchaseApi.attachments('invoice', id) });
  const files = (att.data?.files ?? []) as Attachment[];
  const pdf = files.find(laPdf);
  const html = files.find(laHtml);
  const zip = files.filter(laZip).sort((a, b) => Number(/gdt|thue/i.test(b.fileName)) - Number(/gdt|thue/i.test(a.fileName)))[0];
  const coXml = files.some(laXml);
  const coThue = Boolean(html || zip);
  const [chon, setChon] = useState<Mau | null>(null);
  const mau: Mau = chon === 'nguoi-ban' && pdf ? 'nguoi-ban' : chon === 'thue' && coThue ? 'thue' : chon === 'chuan' ? 'chuan' : pdf ? 'nguoi-ban' : coThue ? 'thue' : 'chuan';
  const chuan = inv ? <MauMacDinh inv={inv} tuXml={coXml} lienQuan={lienQuan} /> : <div className="hd-ct-trong"><Loading /></div>;
  const the = (k: Mau, nhan: string, co: boolean, goiY: string) => (
    <button type="button" role="tab" aria-selected={mau === k} className={mau === k ? 'dang' : ''} disabled={!co} title={goiY} onClick={() => setChon(k)}>{nhan}</button>
  );
  return (
    <>
      <div className="hd-ct-mau" role="tablist">
        {the('nguoi-ban', 'Mẫu người bán', Boolean(pdf), pdf ? 'Bản gốc bên bán phát hành (PDF, có chữ ký số)' : 'Hoá đơn chưa có PDF của người bán')}
        {the('thue', 'Mẫu cơ quan thuế', coThue, coThue ? 'Bản hiển thị đúng như trên cổng của cơ quan thuế (tệp tải từ cổng thuế)' : 'Chưa có tệp tải từ cổng thuế — xem Mẫu chuẩn')}
        {the('chuan', 'Mẫu chuẩn', true, coXml ? 'Bản phần mềm dựng từ tệp XML gốc (có chữ ký số) — đúng nội dung hoá đơn' : 'Bản phần mềm dựng từ dữ liệu hoá đơn (chưa có XML gốc)')}
      </div>
      <div className="hd-ct-mau-than">
        {att.isLoading ? <div className="hd-ct-trong"><Loading /></div>
          : mau === 'nguoi-ban' ? <BanTheHienTheoId key={`${id}-pdf`} id={id} loai="pdf" />
            : mau === 'thue' ? <BanCoQuanThue key={`${id}-thue`} html={html} zip={zip} khiKhong={chuan} />
              : chuan}
      </div>
    </>
  );
}
