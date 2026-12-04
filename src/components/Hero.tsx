import type { Plan, PlannerTemplate } from '../types';
import type { UpdatePlan } from '../store';
import { useNow } from '../lib/hooks';
import { countdown, daysFromToday, eventDateTime, formatDateVi, formatShortDate, relativeLabel } from '../lib/dates';
import { formatLunar } from '../lib/lunar';

interface Props {
  plan: Plan;
  template: PlannerTemplate;
  update: UpdatePlan;
  onOpenEvents: () => void;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function Hero({ plan, template, update, onOpenEvents }: Props) {
  const now = useNow(1000);
  const primary = plan.events.find((e) => e.id === plan.primaryEventId) ?? plan.events[0];
  const target = primary ? eventDateTime(primary.date, primary.time) : null;
  const cd = target ? countdown(target, now) : null;
  const lunar = primary?.date ? formatLunar(primary.date) : null;

  const dated = plan.events
    .filter((e) => e.date)
    .map((e) => ({ e, at: eventDateTime(e.date, e.time)!.getTime() }))
    .sort((a, b) => a.at - b.at);

  return (
    <section className="hero">
      <div className="hero-motif" aria-hidden="true">
        {template.theme.motif}
      </div>
      <div className="hero-inner">
        <div className="hero-head">
          <span className="hero-badge">
            {template.icon} {template.name}
          </span>
          <input
            className="hero-title"
            value={plan.name}
            onChange={(e) => update((d) => void (d.name = e.target.value))}
            aria-label="Tên kế hoạch"
          />
          <input
            className="hero-sub"
            value={plan.subtitle ?? ''}
            placeholder="Thêm dòng mô tả…"
            onChange={(e) => update((d) => void (d.subtitle = e.target.value))}
            aria-label="Mô tả"
          />
        </div>

        <div className="hero-count">
          {!primary && (
            <button className="btn gold" onClick={onOpenEvents}>
              ＋ Thêm sự kiện để đếm ngược
            </button>
          )}

          {primary && !cd && (
            <div className="hero-setdate">
              <p>
                Chọn ngày <b>{primary.name}</b> để bắt đầu đếm ngược
              </p>
              <input
                type="date"
                value=""
                aria-label={`Ngày ${primary.name}`}
                onChange={(e) =>
                  update((d) => {
                    const ev = d.events.find((x) => x.id === primary.id);
                    if (ev) ev.date = e.target.value || undefined;
                  })
                }
              />
            </div>
          )}

          {primary && cd && !cd.past && (
            <>
              <div className="cd" role="timer" aria-label={`Còn ${cd.days} ngày đến ${primary.name}`}>
                {[
                  [cd.days, 'Ngày'],
                  [cd.hours, 'Giờ'],
                  [cd.minutes, 'Phút'],
                  [cd.seconds, 'Giây'],
                ].map(([v, label], i) => (
                  <div className="cd-box" key={label}>
                    <span className="cd-num">{i === 0 ? v : pad(v as number)}</span>
                    <span className="cd-unit">{label}</span>
                  </div>
                ))}
              </div>
              <p className="cd-caption">
                đến <b>{primary.name}</b> · {formatDateVi(primary.date!)}
                {primary.time ? ` · ${primary.time}` : ''}
                {lunar && <span className="cd-lunar"> · Âm lịch {lunar}</span>}
              </p>
            </>
          )}

          {primary && cd?.past && (
            <p className="cd-done">
              🎉 <b>{primary.name}</b> đã diễn ra {cd.days > 0 ? `${cd.days} ngày trước` : 'hôm nay'}
            </p>
          )}

          {plan.events.length > 1 && (
            <label className="hero-target">
              Đếm ngược tới
              <select
                value={primary?.id}
                onChange={(e) => update((d) => void (d.primaryEventId = e.target.value))}
              >
                {plan.events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.icon} {e.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {dated.length > 0 && (
        <ol className="hero-timeline" aria-label="Lịch các sự kiện">
          {dated.map(({ e }) => {
            const days = daysFromToday(e.date!, now)!;
            return (
              <li key={e.id} className={days < 0 ? 'past' : e.id === primary?.id ? 'primary' : ''}>
                <span className="tl-icon">{e.icon}</span>
                <span className="tl-text">
                  <b>{e.name}</b>
                  <small>
                    {formatShortDate(e.date!)} · {relativeLabel(days)}
                  </small>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
