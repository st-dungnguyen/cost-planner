import { useEffect, useRef } from 'react';
import type { Plan } from '../types';
import { getTemplate } from '../templates';

interface Props {
  plans: Plan[];
  plan: Plan;
  onSelect: (id: string) => void;
  onNew: () => void;
  onShare: () => void;
  onExport: () => void;
  onImportFile: (file: File) => void;
  onDelete: () => void;
}

export function TopBar({ plans, plan, onSelect, onNew, onShare, onExport, onImportFile, onDelete }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDetailsElement>(null);

  // close the ⋯ menu on outside click
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      const m = menuRef.current;
      if (m?.open && !m.contains(e.target as Node)) m.open = false;
    };
    document.addEventListener('click', onDoc);
    return () => document.removeEventListener('click', onDoc);
  }, []);

  const run = (fn: () => void) => () => {
    if (menuRef.current) menuRef.current.open = false;
    fn();
  };

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <span className="brand-mark">₫</span>
          <span className="brand-name">Sổ Chi Tiêu</span>
        </div>
        <select className="plan-select" value={plan.id} onChange={(e) => onSelect(e.target.value)} aria-label="Chọn kế hoạch">
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {getTemplate(p.templateId).icon} {p.name || 'Chưa đặt tên'}
            </option>
          ))}
        </select>
        <div className="topbar-actions">
          <button className="btn ghost" onClick={onNew}>
            ＋ <span className="hide-sm">Kế hoạch mới</span>
          </button>
          <button className="btn primary" onClick={onShare}>
            Chia sẻ
          </button>
          <details className="menu" ref={menuRef}>
            <summary className="btn ghost" aria-label="Tùy chọn khác">
              ⋯
            </summary>
            <div className="menu-pop">
              <button onClick={run(onExport)}>⬇ Tải file sao lưu (.json)</button>
              <button onClick={run(() => fileRef.current?.click())}>⬆ Mở file sao lưu…</button>
              <hr />
              <button className="danger" onClick={run(onDelete)}>
                🗑 Xóa kế hoạch này
              </button>
            </div>
          </details>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportFile(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>
    </header>
  );
}
