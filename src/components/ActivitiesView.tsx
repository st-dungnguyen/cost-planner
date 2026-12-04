import { useState, type FormEvent } from 'react';
import type { Activity, Plan } from '../types';
import type { UpdatePlan } from '../store';
import { NumberField } from './NumberField';
import { useNow } from '../lib/hooks';
import { daysFromToday, formatShortDate, offsetLabel, relativeLabel } from '../lib/dates';
import { activityDue, primaryDate } from '../lib/plan';
import { uid } from '../lib/id';

interface Props {
  plan: Plan;
  update: UpdatePlan;
}

type Filter = 'all' | 'todo' | 'done';

export function ActivitiesView({ plan, update }: Props) {
  const now = useNow(60_000);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const primary = primaryDate(plan);
  const primaryEvent = plan.events.find((e) => e.id === plan.primaryEventId);
  const done = plan.activities.filter((a) => a.done).length;
  const total = plan.activities.length;

  const rows = plan.activities
    .map((a, idx) => ({ a, idx, due: activityDue(a, primary) }))
    .filter(({ a }) => filter === 'all' || (filter === 'done' ? a.done : !a.done))
    .sort((x, y) => {
      if (x.due.date && y.due.date) return x.due.date.localeCompare(y.due.date) || x.idx - y.idx;
      if (x.due.date) return -1;
      if (y.due.date) return 1;
      return x.idx - y.idx;
    });

  const add = (e: FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    update((d) => void d.activities.push({ id: uid(), title: t, dueDate: date || undefined, cost: 0, done: false }));
    setTitle('');
    setDate('');
  };

  const edit = (id: string) => (fn: (a: Activity) => void) =>
    update((d) => {
      const a = d.activities.find((x) => x.id === id);
      if (a) fn(a);
    });

  return (
    <div className="acts">
      <div className="acts-head card">
        <div className="acts-progress">
          <b>
            {done}/{total}
          </b>{' '}
          việc đã xong
          <div className="meter" aria-hidden="true">
            <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
          </div>
        </div>
        <div className="seg" role="radiogroup" aria-label="Lọc">
          {(
            [
              ['all', 'Tất cả'],
              ['todo', 'Chưa xong'],
              ['done', 'Đã xong'],
            ] as const
          ).map(([k, label]) => (
            <button key={k} role="radio" aria-checked={filter === k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <form className="act-add card" onSubmit={add}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Thêm hoạt động, ví dụ: Đi xem nhẫn cưới"
          aria-label="Tên hoạt động"
        />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Ngày thực hiện" />
        <button className="btn primary" disabled={!title.trim()}>
          Thêm
        </button>
      </form>

      {!primary && plan.activities.some((a) => a.offsetDays != null) && (
        <p className="hint">
          💡 Nhập ngày cho <b>{primaryEvent?.name ?? 'sự kiện chính'}</b> ở tab Sự kiện để xem ngày gợi ý cho từng việc.
        </p>
      )}

      <ul className="act-list card">
        {rows.map(({ a, due }) => (
          <ActivityRow key={a.id} a={a} due={due} now={now} plan={plan} edit={edit(a.id)} onRemove={() => update((d) => void (d.activities = d.activities.filter((x) => x.id !== a.id)))} />
        ))}
        {rows.length === 0 && <li className="act-empty muted">Không có hoạt động nào.</li>}
      </ul>
    </div>
  );
}

interface RowProps {
  a: Activity;
  due: { date?: string; suggested: boolean };
  now: Date;
  plan: Plan;
  edit: (fn: (a: Activity) => void) => void;
  onRemove: () => void;
}

function ActivityRow({ a, due, now, plan, edit, onRemove }: RowProps) {
  const days = due.date ? daysFromToday(due.date, now) : null;
  const status = a.done ? 'done' : days == null ? 'none' : days < 0 ? 'overdue' : days <= 7 ? 'soon' : 'ok';

  return (
    <li className={`act is-${status}`}>
      <input type="checkbox" checked={a.done} onChange={(e) => edit((x) => void (x.done = e.target.checked))} aria-label="Đã xong" />
      <div className="act-main">
        <input className="act-title" value={a.title} onChange={(e) => edit((x) => void (x.title = e.target.value))} aria-label="Tên hoạt động" />
        <div className="act-meta">
          <input
            type="date"
            value={a.dueDate ?? ''}
            onChange={(e) => edit((x) => void (x.dueDate = e.target.value || undefined))}
            aria-label="Ngày thực hiện"
          />
          {due.suggested && due.date && (
            <span className="act-suggest" title="Tính từ ngày của sự kiện chính">
              Gợi ý {formatShortDate(due.date)} ({offsetLabel(a.offsetDays!)})
            </span>
          )}
          {!due.date && a.offsetDays != null && <span className="act-suggest">Nên làm {offsetLabel(a.offsetDays)} sự kiện chính</span>}
          {days != null && !a.done && (
            <span className={`chip ${status}`}>{days < 0 ? `Trễ ${-days} ngày` : relativeLabel(days)}</span>
          )}
          {plan.events.length > 0 && (
            <select
              value={a.eventId ?? ''}
              onChange={(e) => edit((x) => void (x.eventId = e.target.value || undefined))}
              aria-label="Gắn với sự kiện"
            >
              <option value="">Không gắn sự kiện</option>
              {plan.events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.icon} {ev.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      <div className="act-cost" title="Chi phí riêng của hoạt động (được cộng vào tổng)">
        <NumberField value={a.cost} onChange={(v) => edit((x) => void (x.cost = v))} ariaLabel="Chi phí" placeholder="Chi phí" suffix />
      </div>
      <button className="icon-btn" onClick={onRemove} aria-label={`Xóa ${a.title}`} title="Xóa hoạt động">
        ✕
      </button>
    </li>
  );
}
