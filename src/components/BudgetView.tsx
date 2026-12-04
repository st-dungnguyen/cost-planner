import { useLayoutEffect, useRef } from 'react';
import type { BudgetItem, Category, Payer, Plan, PlannerTemplate } from '../types';
import type { UpdatePlan } from '../store';
import { NumberField } from './NumberField';
import { formatNumber, formatVND } from '../lib/money';
import { lineTotal, newItem, type CategoryTotal, type Totals } from '../lib/plan';
import { uid } from '../lib/id';

interface Props {
  plan: Plan;
  template: PlannerTemplate;
  totals: Totals;
  update: UpdatePlan;
}

export function BudgetView({ plan, template, totals, update }: Props) {
  const allCollapsed = plan.categories.length > 0 && plan.categories.every((c) => c.collapsed);

  const addCategory = () =>
    update((d) => {
      d.categories.push({ id: uid(), name: 'Hạng mục mới', icon: '📦', items: [newItem()] });
    });

  return (
    <div className="budget">
      <div className="toolbar">
        <p className="muted small">
          {plan.categories.length} hạng mục · {totals.includedCount}/{totals.itemCount} khoản đang tính · Mẹo: gõ{' '}
          <kbd>500k</kbd> <kbd>5tr</kbd> <kbd>1,2 tỷ</kbd>
        </p>
        <div className="toolbar-actions">
          {plan.categories.length > 0 && (
            <button
              className="btn ghost sm"
              onClick={() => update((d) => d.categories.forEach((c) => (c.collapsed = !allCollapsed)))}
            >
              {allCollapsed ? 'Mở rộng tất cả' : 'Thu gọn tất cả'}
            </button>
          )}
          <button className="btn sm" onClick={addCategory}>
            ＋ Thêm hạng mục
          </button>
        </div>
      </div>

      {plan.categories.map((c, idx) => (
        <CategoryCard
          key={c.id}
          cat={c}
          total={totals.byCategory[idx]}
          payers={plan.payers}
          payerTitle={template.labels.payerTitle}
          update={update}
        />
      ))}

      {plan.categories.length === 0 && (
        <div className="empty card">
          <p>Chưa có hạng mục nào.</p>
          <button className="btn primary" onClick={addCategory}>
            ＋ Thêm hạng mục đầu tiên
          </button>
        </div>
      )}

      <IncomeCard plan={plan} template={template} totals={totals} update={update} />
    </div>
  );
}

/* ---------- category ---------- */

interface CategoryProps {
  cat: Category;
  total: CategoryTotal;
  payers: Payer[];
  payerTitle: string;
  update: UpdatePlan;
}

function CategoryCard({ cat, total, payers, payerTitle, update }: CategoryProps) {
  const edit = (fn: (c: Category) => void) =>
    update((d) => {
      const c = d.categories.find((x) => x.id === cat.id);
      if (c) fn(c);
    });
  const editItem = (id: string) => (fn: (i: BudgetItem) => void) =>
    edit((c) => {
      const i = c.items.find((x) => x.id === id);
      if (i) fn(i);
    });
  const hasPayers = payers.length > 0;
  const paidPct = total.total > 0 ? Math.min(total.paid / total.total, 1) : 0;

  return (
    <section className={`card cat${cat.collapsed ? ' is-collapsed' : ''}`}>
      <header className="cat-head">
        <button
          className="cat-toggle"
          onClick={() => edit((c) => void (c.collapsed = !c.collapsed))}
          aria-expanded={!cat.collapsed}
          aria-label={cat.collapsed ? 'Mở rộng' : 'Thu gọn'}
        >
          ▾
        </button>
        <input
          className="cat-icon"
          value={cat.icon}
          onChange={(e) => edit((c) => void (c.icon = e.target.value))}
          aria-label="Biểu tượng"
        />
        <input
          className="cat-name"
          value={cat.name}
          onChange={(e) => edit((c) => void (c.name = e.target.value))}
          aria-label="Tên hạng mục"
        />
        <span className="cat-meta">
          {total.includedCount}/{total.count} khoản
          {total.paid > 0 && <> · đã chi {Math.round(paidPct * 100)}%</>}
        </span>
        <span className="cat-total">{formatVND(total.total)}</span>
        <button
          className="icon-btn"
          title="Xóa hạng mục"
          aria-label={`Xóa hạng mục ${cat.name}`}
          onClick={() => {
            if (confirm(`Xóa hạng mục “${cat.name}” và ${cat.items.length} khoản chi bên trong?`))
              update((d) => void (d.categories = d.categories.filter((c) => c.id !== cat.id)));
          }}
        >
          🗑
        </button>
      </header>

      {!cat.collapsed && (
        <div className={`items${hasPayers ? ' has-payers' : ''}`} role="table" aria-label={cat.name}>
          <div className="item item-head" role="row">
            <span title="Tính vào tổng">✓</span>
            <span>Khoản chi</span>
            <span className="r">SL</span>
            <span className="r">Đơn giá (₫)</span>
            <span className="r">Thành tiền</span>
            {hasPayers && <span>{payerTitle}</span>}
            <span className="r">Đã chi / cọc</span>
            <span />
          </div>
          {cat.items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              payers={payers}
              payerTitle={payerTitle}
              edit={editItem(item.id)}
              onRemove={() => edit((c) => void (c.items = c.items.filter((x) => x.id !== item.id)))}
            />
          ))}
          <button className="add-row" onClick={() => edit((c) => void c.items.push(newItem()))}>
            ＋ Thêm khoản chi
          </button>
        </div>
      )}
    </section>
  );
}

interface ItemProps {
  item: BudgetItem;
  payers: Payer[];
  payerTitle: string;
  edit: (fn: (i: BudgetItem) => void) => void;
  onRemove: () => void;
}

function ItemRow({ item, payers, payerTitle, edit, onRemove }: ItemProps) {
  const total = lineTotal(item);
  const fullyPaid = total > 0 && item.paid >= total;
  return (
    <div className={`item${item.included ? '' : ' is-off'}`} role="row">
      <label
        className="c-chk"
        title={item.included ? 'Đang tính vào tổng — bỏ chọn để loại ra' : 'Đang loại ra — chọn để tính lại'}
      >
        <input
          type="checkbox"
          checked={item.included}
          onChange={(e) => edit((i) => void (i.included = e.target.checked))}
          aria-label="Tính vào tổng"
        />
      </label>
      <div className="c-name">
        <AutoText
          className="item-name"
          value={item.name}
          placeholder="Tên khoản chi"
          onChange={(v) => edit((i) => void (i.name = v))}
          ariaLabel="Tên khoản chi"
          autoFocus={item.name === '' && total === 0}
        />
        <input
          className="item-note"
          value={item.note ?? ''}
          placeholder="Ghi chú…"
          onChange={(e) => edit((i) => void (i.note = e.target.value))}
          aria-label="Ghi chú"
        />
      </div>
      <div className="c-qty" data-label="Số lượng">
        <NumberField value={item.quantity} onChange={(v) => edit((i) => void (i.quantity = v))} ariaLabel="Số lượng" />
        <input
          className="item-unit"
          value={item.unit ?? ''}
          placeholder="đv"
          onChange={(e) => edit((i) => void (i.unit = e.target.value))}
          aria-label="Đơn vị"
        />
      </div>
      <div className="c-price" data-label="Đơn giá">
        <NumberField value={item.unitPrice} onChange={(v) => edit((i) => void (i.unitPrice = v))} ariaLabel="Đơn giá" />
      </div>
      <div className="c-total" data-label="Thành tiền">
        {formatNumber(total)}
      </div>
      {payers.length > 0 && (
        <div className="c-payer" data-label={payerTitle}>
          <select
            value={item.payerId ?? ''}
            onChange={(e) => edit((i) => void (i.payerId = e.target.value || undefined))}
            aria-label={payerTitle}
          >
            <option value="">—</option>
            {payers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className={`c-paid${fullyPaid ? ' is-paid' : ''}`} data-label="Đã chi / cọc">
        <NumberField value={item.paid} onChange={(v) => edit((i) => void (i.paid = v))} ariaLabel="Đã chi / đặt cọc" />
        <button
          className="mini-btn"
          title={fullyPaid ? 'Đã chi đủ — bấm để đặt lại 0' : 'Đánh dấu đã chi đủ'}
          aria-label={fullyPaid ? 'Đặt lại đã chi' : 'Đánh dấu đã chi đủ'}
          onClick={() => edit((i) => void (i.paid = fullyPaid ? 0 : lineTotal(i)))}
          disabled={total === 0}
        >
          {fullyPaid ? '✓' : '○'}
        </button>
      </div>
      <button className="icon-btn c-del" onClick={onRemove} title="Xóa khoản chi" aria-label={`Xóa ${item.name}`}>
        ✕
      </button>
    </div>
  );
}

/** Single-line text that wraps and grows instead of cutting long names. */
function AutoText({
  value,
  onChange,
  ariaLabel,
  className,
  placeholder,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  ariaLabel: string;
  className?: string;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={1}
      className={className}
      value={value}
      placeholder={placeholder}
      aria-label={ariaLabel}
      autoFocus={autoFocus}
      onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
    />
  );
}

/* ---------- income ---------- */

function IncomeCard({ plan, template, totals, update }: Props) {
  const editIncome = (id: string, fn: (i: Plan['incomes'][number]) => void) =>
    update((d) => {
      const i = d.incomes.find((x) => x.id === id);
      if (i) fn(i);
    });
  return (
    <section className="card cat income">
      <header className="cat-head">
        <span className="cat-icon static">🧧</span>
        <div className="cat-name static">
          {template.labels.incomeTitle}
          <small className="muted">{template.labels.incomeHint}</small>
        </div>
        <span className="cat-total plus">+ {formatVND(totals.income)}</span>
      </header>
      <div className="items income-items">
        {plan.incomes.map((inc) => (
          <div className="item" key={inc.id}>
            <div className="c-name">
              <AutoText
                className="item-name"
                value={inc.name}
                placeholder="Tên khoản thu"
                onChange={(v) => editIncome(inc.id, (i) => void (i.name = v))}
                ariaLabel="Tên khoản thu"
              />
              {inc.note && <span className="item-note static">{inc.note}</span>}
            </div>
            <div className="c-qty" data-label="Số lượng">
              <NumberField
                value={inc.quantity}
                onChange={(v) => editIncome(inc.id, (i) => void (i.quantity = v))}
                ariaLabel="Số lượng"
              />
              <input
                className="item-unit"
                value={inc.unit ?? ''}
                placeholder="đv"
                onChange={(e) => editIncome(inc.id, (i) => void (i.unit = e.target.value))}
                aria-label="Đơn vị"
              />
            </div>
            <div className="c-price" data-label="Mỗi đơn vị">
              <NumberField
                value={inc.unitPrice}
                onChange={(v) => editIncome(inc.id, (i) => void (i.unitPrice = v))}
                ariaLabel="Số tiền mỗi đơn vị"
              />
            </div>
            <div className="c-total" data-label="Thành tiền">
              {formatNumber(lineTotal(inc))}
            </div>
            <button
              className="icon-btn c-del"
              onClick={() => update((d) => void (d.incomes = d.incomes.filter((x) => x.id !== inc.id)))}
              aria-label={`Xóa ${inc.name}`}
            >
              ✕
            </button>
          </div>
        ))}
        <button
          className="add-row"
          onClick={() => update((d) => void d.incomes.push({ id: uid(), name: '', quantity: 1, unitPrice: 0 }))}
        >
          ＋ Thêm khoản thu
        </button>
      </div>
    </section>
  );
}
