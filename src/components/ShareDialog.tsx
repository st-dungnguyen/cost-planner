import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import type { Plan } from '../types';
import { buildShareUrl, encodePlan } from '../lib/share';
import { Modal } from './Modal';

interface Props {
  plan: Plan;
  onClose: () => void;
  notify: (msg: string) => void;
}

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]', ''];

export function ShareDialog({ plan, onClose, notify }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [qrFailed, setQrFailed] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let alive = true;
    encodePlan(plan).then(async (code) => {
      if (!alive) return;
      const link = buildShareUrl(code);
      setUrl(link);
      try {
        const data = await QRCode.toDataURL(link, { errorCorrectionLevel: 'L', margin: 2, width: 720 });
        if (alive) setQr(data);
      } catch {
        if (alive) setQrFailed(true);
      }
    });
    return () => {
      alive = false;
    };
  }, [plan]);

  const isLocal = LOCAL_HOSTS.includes(location.hostname) || location.protocol === 'file:';

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      notify('Đã sao chép link chia sẻ');
    } catch {
      textRef.current?.select();
      notify('Hãy nhấn Ctrl/⌘ + C để sao chép');
    }
  };

  const canNativeShare = typeof navigator.share === 'function';

  return (
    <Modal title="Mở trên thiết bị khác" onClose={onClose}>
      <p>
        Toàn bộ kế hoạch được <b>nén ngay trong link</b> — không cần máy chủ hay tài khoản. Mở link trên điện thoại hoặc máy
        khác để lưu một bản vào trình duyệt đó.
      </p>

      {isLocal && (
        <p className="warn small">
          ⚠ Bạn đang mở app ở <code>{location.host || 'file'}</code> nên thiết bị khác không vào được link này. Hãy đưa bản build
          lên hosting tĩnh (GitHub Pages, Netlify, Vercel…) hoặc chạy <code>npm run dev -- --host</code> rồi mở bằng địa chỉ IP
          của máy trong cùng mạng Wi‑Fi.
        </p>
      )}

      <div className="share-box">
        <div className="qr-wrap">
          {qr && (
            <>
              <img className="qr" src={qr} alt="Mã QR chứa link chia sẻ" />
              <small className="muted">Quét bằng camera điện thoại</small>
            </>
          )}
          {!qr && !qrFailed && <div className="qr placeholder">Đang tạo…</div>}
          {qrFailed && (
            <div className="qr placeholder small">
              Kế hoạch quá lớn để nằm gọn trong mã QR — hãy gửi link bên dưới qua Zalo, Messenger, email…
            </div>
          )}
        </div>
        <div className="share-link">
          <textarea ref={textRef} readOnly value={url ?? ''} rows={5} onFocus={(e) => e.currentTarget.select()} aria-label="Link chia sẻ" />
          <small className="muted">{url ? `Độ dài link: ${url.length.toLocaleString('vi-VN')} ký tự` : 'Đang nén dữ liệu…'}</small>
        </div>
      </div>

      <div className="modal-actions">
        {canNativeShare && url && (
          <button className="btn ghost" onClick={() => navigator.share({ title: plan.name, url }).catch(() => {})}>
            Chia sẻ qua ứng dụng…
          </button>
        )}
        <button className="btn primary" onClick={copy} disabled={!url}>
          Sao chép link
        </button>
      </div>
      <p className="muted small">
        Link là bản chụp tại thời điểm tạo: thay đổi sau đó không tự đồng bộ, hãy gửi lại link mới khi cập nhật. Ai có link đều xem
        được nội dung kế hoạch.
      </p>
    </Modal>
  );
}
