import type { Plan, PlanEvent } from '../types';
import type { UpdatePlan } from '../store';
import { useNow } from '../lib/hooks';
import { daysFromToday, formatDateVi, relativeLabel } from '../lib/dates';
import { formatLunar } from '../lib/lunar';
import { uid } from '../lib/id';

interface Props {
  plan: Plan;
  update: UpdatePlan;
}

export function EventsView({ plan, update }: Props) {
  const now = useNow(60_000);
  const edit = (id: string) => (fn: (e: PlanEvent) => void) =>
    update((d) => {
      const ev = d.events.find((x) => x.id === id);
      if (ev) fn(ev);
    });

  const remove = (ev: PlanEvent) => {
    if (!confirm(`Xóa sự kiện “${ev.name}”?`)) return;
    update((d) => {
      d.events = d.events.filter((x) => x.id !== ev.id);
      d.activities.forEach((a) => a.eventId === ev.id && (a.eventId = undefined));
      if (d.primaryEventId === ev.id) d.primaryEventId = d.events[0]?.id;
    });
  };

  return (
    <div className="events">
      <p className="muted small toolbar">
        Nhập ngày cho từng lễ để xem đếm ngược và ngày âm lịch. Bấm ★ để chọn sự kiện đếm ngược ở đầu trang.
      </p>
      <div className="events-grid">
        {plan.events.map((ev) => (
          <EventCard
            key={ev.id}
            ev={ev}
            now={now}
            isPrimary={ev.id === plan.primaryEventId}
            edit={edit(ev.id)}
            onPrimary={() => update((d) => void (d.primaryEventId = ev.id))}
            onRemove={() => remove(ev)}
          />
        ))}
        <button
          className="event-add"
          onClick={() =>
            update((d) => {
              const id = uid();
              d.events.push({ id, name: 'Sự kiện mới', icon: '📅' });
              if (!d.primaryEventId) d.primaryEventId = id;
            })
          }
        >
          ＋ Thêm sự kiện
        </button>
      </div>
    </div>
  );
}

interface CardProps {
  ev: PlanEvent;
  now: Date;
  isPrimary: boolean;
  edit: (fn: (e: PlanEvent) => void) => void;
  onPrimary: () => void;
  onRemove: () => void;
}

function EventCard({ ev, now, isPrimary, edit, onPrimary, onRemove }: CardProps) {
  const days = ev.date ? daysFromToday(ev.date, now) : null;
  const lunar = ev.date ? formatLunar(ev.date) : null;
  const status = days == null ? 'none' : days < 0 ? 'past' : days <= 7 ? 'soon' : 'ok';

  return (
    <article className={`card event is-${status}${isPrimary ? ' is-primary' : ''}`}>
      <header className="event-head">
        <input
          className="event-icon"
          value={ev.icon}
          onChange={(e) => edit((x) => void (x.icon = e.target.value))}
          aria-label="Biểu tượng"
        />
        <input
          className="event-name"
          value={ev.name}
          onChange={(e) => edit((x) => void (x.name = e.target.value))}
          aria-label="Tên sự kiện"
        />
        <button
          className={`star${isPrimary ? ' on' : ''}`}
          onClick={onPrimary}
          aria-pressed={isPrimary}
          title={isPrimary ? 'Đang đếm ngược ở đầu trang' : 'Đặt làm sự kiện chính (đếm ngược ở đầu trang)'}
        >
          ★
        </button>
        <button className="icon-btn" onClick={onRemove} aria-label={`Xóa ${ev.name}`} title="Xóa sự kiện">
          ✕
        </button>
      </header>
      {ev.hint && <p className="event-hint">{ev.hint}</p>}

      <div className="event-fields">
        <label>
          Ngày
          <input type="date" value={ev.date ?? ''} onChange={(e) => edit((x) => void (x.date = e.target.value || undefined))} />
        </label>
        <label>
          Giờ
          <input type="time" value={ev.time ?? ''} onChange={(e) => edit((x) => void (x.time = e.target.value || undefined))} />
        </label>
        <label className="wide">
          Địa điểm
          <input
            value={ev.location ?? ''}
            placeholder="Nhà hàng, tư gia…"
            onChange={(e) => edit((x) => void (x.location = e.target.value))}
          />
        </label>
        <label className="wide">
          Ghi chú
          <input value={ev.note ?? ''} placeholder="…" onChange={(e) => edit((x) => void (x.note = e.target.value))} />
        </label>
      </div>

      <footer className="event-foot">
        <span className={`chip ${status}`}>{days == null ? 'Chưa chọn ngày' : relativeLabel(days)}</span>
        {ev.date && (
          <span className="event-date">
            {formatDateVi(ev.date)}
            {ev.time ? ` · ${ev.time}` : ''}
          </span>
        )}
        {lunar && <span className="event-lunar">Âm lịch {lunar}</span>}
      </footer>
    </article>
  );
}
