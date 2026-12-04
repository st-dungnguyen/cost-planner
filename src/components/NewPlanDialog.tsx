import { useState, type CSSProperties } from 'react';
import type { PlannerTemplate } from '../types';
import { DEFAULT_TEMPLATE_ID, TEMPLATES, getTemplate } from '../templates';
import { Modal } from './Modal';

interface Props {
  onClose: () => void;
  onCreate: (t: PlannerTemplate, name: string) => void;
}

export function NewPlanDialog({ onClose, onCreate }: Props) {
  const [tid, setTid] = useState(DEFAULT_TEMPLATE_ID);
  const [name, setName] = useState('');
  const chosen = getTemplate(tid);

  return (
    <Modal title="Tạo kế hoạch chi tiêu mới" onClose={onClose} wide>
      <p className="muted small">Chọn một mẫu để bắt đầu — mọi hạng mục, sự kiện và hoạt động đều sửa được sau.</p>
      <div className="tpl-grid" role="radiogroup" aria-label="Mẫu kế hoạch">
        {TEMPLATES.map((t) => {
          const items = t.categories.reduce((s, c) => s + c.items.length, 0);
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={t.id === tid}
              className={`tpl${t.id === tid ? ' on' : ''}`}
              style={{ '--tpl': t.theme.accent } as CSSProperties}
              onClick={() => setTid(t.id)}
            >
              <span className="tpl-icon">{t.icon}</span>
              <b>{t.name}</b>
              <small>{t.description}</small>
              <em>
                {t.categories.length} hạng mục · {items} khoản · {t.events.length} sự kiện
              </em>
            </button>
          );
        })}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onCreate(chosen, name);
        }}
      >
        <label className="field">
          Tên kế hoạch
          <input value={name} placeholder={chosen.defaultName} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>
            Hủy
          </button>
          <button className="btn primary">Tạo kế hoạch</button>
        </div>
      </form>
    </Modal>
  );
}
