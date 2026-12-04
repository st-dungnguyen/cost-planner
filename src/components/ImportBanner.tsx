import type { Plan } from '../types';
import { computeTotals } from '../lib/plan';
import { formatShort } from '../lib/money';

interface Props {
  incoming: Plan;
  exists: boolean;
  onSaveNew: () => void;
  onOverwrite: () => void;
  onDismiss: () => void;
}

export function ImportBanner({ incoming, exists, onSaveNew, onOverwrite, onDismiss }: Props) {
  const t = computeTotals(incoming);
  return (
    <div className="import-banner" role="status">
      <div>
        <b>📩 Bạn vừa mở kế hoạch “{incoming.name}”</b>
        <span className="muted">
          {' '}
          · {incoming.categories.length} hạng mục · tổng {formatShort(t.estimated, true)}
          {exists && ' · đã có bản cũ trên máy này'}
        </span>
      </div>
      <div className="import-actions">
        {exists ? (
          <>
            <button className="btn primary sm" onClick={onOverwrite}>
              Cập nhật bản trên máy này
            </button>
            <button className="btn sm" onClick={onSaveNew}>
              Lưu thành bản mới
            </button>
          </>
        ) : (
          <button className="btn primary sm" onClick={onSaveNew}>
            Lưu vào máy này
          </button>
        )}
        <button className="btn ghost sm" onClick={onDismiss}>
          Bỏ qua
        </button>
      </div>
    </div>
  );
}
