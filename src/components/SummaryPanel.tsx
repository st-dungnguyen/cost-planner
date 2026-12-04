import { useState } from 'react';
import type { Plan, PlannerTemplate } from '../types';
import type { UpdatePlan } from '../store';
import type { Totals } from '../lib/plan';
import { NumberField } from './NumberField';
import { formatNumber, formatShort, formatVND } from '../lib/money';

interface Props {
  plan: Plan;
  template: PlannerTemplate;
  totals: Totals;
  update: UpdatePlan;
}

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

export function SummaryPanel({ plan, template, totals, update }: Props) {
  const [hover, setHover] = useState<string | null>(null);
  const estimated = totals.estimated;
  const budget = plan.budget;
  const over = budget > 0 && estimated > budget;

  const cats = [
    ...totals.byCategory.filter((c) => c.total > 0),
    ...(totals.activitiesCost > 0 ? [{ id: '__acts', name: 'Chi phí hoạt động', icon: '🗓', total: totals.activitiesCost }] : []),
  ].sort((a, b) => b.total - a.total);
  const maxCat = Math.max(1, ...cats.map((c) => c.total));

  const payers = totals.byPayer.filter((p) => p.total > 0);
  const payerSum = payers.reduce((s, p) => s + p.total, 0);
  const hovered = payers.find((p) => (p.id ?? '__none') === hover);

  return (
    <div className="summary card">
      <h2 className="sum-title">Tổng chi cần chuẩn bị</h2>
      <div className="sum-hero">
        {formatNumber(estimated)}
        <span> ₫</span>
      </div>
      <p className="muted small">
        ≈ {formatShort(estimated, true)} · {totals.includedCount} khoản chi
      </p>

      <div className="sum-budget">
        <span className="sum-label">Ngân sách dự kiến</span>
        <NumberField
          value={budget}
          onChange={(v) => update((d) => void (d.budget = v))}
          ariaLabel="Ngân sách dự kiến"
          placeholder="Nhập ngân sách"
          suffix
          className="sum-budget-input"
        />
        {budget > 0 && (
          <>
            <div className="meter big" aria-hidden="true">
              <span className={over ? 'over' : ''} style={{ width: `${Math.min(estimated / budget, 1) * 100}%` }} />
            </div>
            <p className={`status ${over ? 'critical' : 'good'}`}>
              {over
                ? `⚠ Vượt ngân sách ${formatShort(estimated - budget, true)}`
                : `✓ Còn dư ${formatShort(budget - estimated, true)} · dùng ${pct(estimated, budget)}% ngân sách`}
            </p>
          </>
        )}
      </div>

      <div className="tiles">
        <div className="tile">
          <span>Đã chi / đặt cọc</span>
          <b>{formatShort(totals.paid, true)}</b>
          <small>{pct(totals.paid, estimated)}% tổng chi</small>
        </div>
        <div className="tile">
          <span>Còn phải chi</span>
          <b>{formatShort(totals.remaining, true)}</b>
          <small>{formatVND(totals.remaining)}</small>
        </div>
      </div>

      {plan.payers.length > 0 && payerSum > 0 && (
        <section className="sum-sec">
          <h3>Theo {template.labels.payerTitle.toLowerCase()}</h3>
          <p className="sum-tip small">
            {hovered ? (
              <>
                <b>{hovered.name}</b>: {formatVND(hovered.total)} ({pct(hovered.total, payerSum)}%)
              </>
            ) : (
              <span className="muted">Rê chuột lên thanh để xem chi tiết</span>
            )}
          </p>
          <div className="stack" onMouseLeave={() => setHover(null)} role="img" aria-label="Tỷ lệ chi theo bên">
            {payers.map((p) => {
              const key = p.id ?? '__none';
              return (
                <span
                  key={key}
                  className={hover && hover !== key ? 'dim' : ''}
                  style={{ flexGrow: p.total, background: p.color }}
                  onMouseEnter={() => setHover(key)}
                />
              );
            })}
          </div>
          <ul className="legend">
            {payers.map((p) => {
              const key = p.id ?? '__none';
              return (
                <li
                  key={key}
                  className={hover === key ? 'hl' : ''}
                  onMouseEnter={() => setHover(key)}
                  onMouseLeave={() => setHover(null)}
                >
                  <i style={{ background: p.color }} />
                  <span>{p.name}</span>
                  <b>{formatShort(p.total)}</b>
                  <small>{pct(p.total, payerSum)}%</small>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {cats.length > 0 && (
        <section className="sum-sec">
          <h3>Theo hạng mục</h3>
          <ul className="bars">
            {cats.map((c) => (
              <li key={c.id} title={`${c.name}: ${formatVND(c.total)} (${pct(c.total, estimated)}%)`}>
                <div className="bar-label">
                  <span>
                    {c.icon} {c.name}
                  </span>
                  <b>{formatShort(c.total)}</b>
                </div>
                <div className="bar">
                  <span style={{ width: `${(c.total / maxCat) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {totals.income > 0 && (
        <section className="sum-sec sum-net">
          <div className="row">
            <span>{template.labels.incomeTitle}</span>
            <b>+ {formatShort(totals.income, true)}</b>
          </div>
          <div className="row strong">
            <span>{totals.net > 0 ? 'Cần tự chuẩn bị (sau khi trừ dự thu)' : 'Dự kiến còn dư'}</span>
            <b>{formatShort(Math.abs(totals.net), true)}</b>
          </div>
        </section>
      )}
    </div>
  );
}
