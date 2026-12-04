import type { Activity, BudgetItem, IncomeItem, Plan, PlannerTemplate, SeedItem } from '../types';
import { addDays } from './dates';
import { uid } from './id';

/* ---------- creation ---------- */

const seedToItem = (s: SeedItem): BudgetItem => ({
  id: uid(),
  name: s.name,
  quantity: s.quantity ?? 1,
  unit: s.unit,
  unitPrice: s.unitPrice,
  paid: 0,
  payerId: s.payer,
  note: s.note,
  included: s.included ?? true,
});

export function createPlanFromTemplate(t: PlannerTemplate, name?: string): Plan {
  const now = new Date().toISOString();
  const eventIds = new Map<string, string>();
  const events = t.events.map((e) => {
    const id = uid();
    eventIds.set(e.key, id);
    return { id, name: e.name, icon: e.icon, hint: e.hint };
  });
  return {
    id: uid(),
    templateId: t.id,
    name: name?.trim() || t.defaultName,
    subtitle: t.defaultSubtitle,
    budget: t.budget ?? 0,
    payers: t.payers.map((p) => ({ ...p })),
    categories: t.categories.map((c) => ({ id: uid(), name: c.name, icon: c.icon, items: c.items.map(seedToItem) })),
    events,
    primaryEventId: (t.primaryEventKey && eventIds.get(t.primaryEventKey)) || events[0]?.id,
    activities: t.activities.map((a) => ({
      id: uid(),
      title: a.title,
      offsetDays: a.offsetDays,
      eventId: a.event ? eventIds.get(a.event) : undefined,
      cost: 0,
      done: false,
    })),
    incomes: t.incomes.map((i) => ({
      id: uid(),
      name: i.name,
      quantity: i.quantity ?? 1,
      unit: i.unit,
      unitPrice: i.unitPrice,
      note: i.note,
    })),
    createdAt: now,
    updatedAt: now,
  };
}

export const newItem = (): BudgetItem => ({ id: uid(), name: '', quantity: 1, unitPrice: 0, paid: 0, included: true });

/* ---------- totals ---------- */

export const lineTotal = (i: Pick<BudgetItem | IncomeItem, 'quantity' | 'unitPrice'>): number =>
  Math.max(0, i.quantity) * Math.max(0, i.unitPrice);

/** Fixed categorical order (validated for CVD); never cycled by rank. */
export const PAYER_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
export const UNASSIGNED_COLOR = '#b8b0a6';

export interface CategoryTotal {
  id: string;
  name: string;
  icon: string;
  total: number;
  paid: number;
  count: number;
  includedCount: number;
}

export interface PayerTotal {
  id: string | null;
  name: string;
  total: number;
  color: string;
}

export interface Totals {
  /** Tổng chi dự kiến (items + activity costs) */
  estimated: number;
  /** Đã chi / đặt cọc */
  paid: number;
  /** Còn phải chi */
  remaining: number;
  activitiesCost: number;
  byCategory: CategoryTotal[];
  byPayer: PayerTotal[];
  income: number;
  /** estimated - income: what you still need to fund yourself */
  net: number;
  itemCount: number;
  includedCount: number;
}

export function computeTotals(plan: Plan): Totals {
  let paid = 0;
  let remaining = 0;
  let itemCount = 0;
  let includedCount = 0;
  let itemsTotal = 0;
  const payerIds = new Set(plan.payers.map((p) => p.id));
  const perPayer = new Map<string | null, number>();
  const addPayer = (k: string | null, v: number) => perPayer.set(k, (perPayer.get(k) ?? 0) + v);

  const byCategory = plan.categories.map((c) => {
    let total = 0;
    let cPaid = 0;
    let inc = 0;
    for (const i of c.items) {
      itemCount++;
      if (!i.included) continue;
      inc++;
      const t = lineTotal(i);
      total += t;
      cPaid += i.paid;
      remaining += Math.max(t - i.paid, 0);
      addPayer(i.payerId && payerIds.has(i.payerId) ? i.payerId : null, t);
    }
    includedCount += inc;
    itemsTotal += total;
    paid += cPaid;
    return { id: c.id, name: c.name, icon: c.icon, total, paid: cPaid, count: c.items.length, includedCount: inc };
  });

  let activitiesCost = 0;
  for (const a of plan.activities) {
    activitiesCost += a.cost;
    if (a.done) paid += a.cost;
    else remaining += a.cost;
  }
  if (activitiesCost > 0) addPayer(null, activitiesCost);

  const byPayer: PayerTotal[] = plan.payers.map((p, idx) => ({
    id: p.id,
    name: p.name,
    total: perPayer.get(p.id) ?? 0,
    color: PAYER_COLORS[idx % PAYER_COLORS.length],
  }));
  const unassigned = perPayer.get(null) ?? 0;
  if (unassigned > 0) byPayer.push({ id: null, name: 'Chưa phân bổ', total: unassigned, color: UNASSIGNED_COLOR });

  const income = plan.incomes.reduce((s, i) => s + lineTotal(i), 0);
  const estimated = itemsTotal + activitiesCost;
  return { estimated, paid, remaining, activitiesCost, byCategory, byPayer, income, net: estimated - income, itemCount, includedCount };
}

/* ---------- activities ---------- */

export function primaryDate(plan: Plan): string | undefined {
  return plan.events.find((e) => e.id === plan.primaryEventId)?.date;
}

/** The date an activity is due: its own date, or one suggested from the primary event. */
export function activityDue(a: Activity, primary?: string): { date?: string; suggested: boolean } {
  if (a.dueDate) return { date: a.dueDate, suggested: false };
  if (a.offsetDays != null && primary) return { date: addDays(primary, -a.offsetDays), suggested: true };
  return { suggested: false };
}

/* ---------- validation (localStorage, files, share links) ---------- */

/* eslint-disable @typescript-eslint/no-explicit-any */
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const optStr = (v: unknown): string | undefined => (typeof v === 'string' && v !== '' ? v : undefined);
const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const optNum = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);

export function normalizePlan(raw: unknown): Plan | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, any>;
  if (!Array.isArray(r.categories)) return null;
  const now = new Date().toISOString();
  const events = arr(r.events).map((e) => ({
    id: str(e?.id) || uid(),
    name: str(e?.name, 'Sự kiện'),
    icon: str(e?.icon, '📅'),
    date: optStr(e?.date),
    time: optStr(e?.time),
    location: optStr(e?.location),
    note: optStr(e?.note),
    hint: optStr(e?.hint),
  }));
  const eventIds = new Set(events.map((e) => e.id));
  const primary = optStr(r.primaryEventId);
  return {
    id: str(r.id) || uid(),
    templateId: str(r.templateId, 'blank'),
    name: str(r.name, 'Kế hoạch'),
    subtitle: optStr(r.subtitle),
    budget: num(r.budget),
    payers: arr(r.payers)
      .filter((p) => p && typeof p.id === 'string')
      .map((p) => ({ id: p.id as string, name: str(p.name, p.id) })),
    categories: arr(r.categories).map((c) => ({
      id: str(c?.id) || uid(),
      name: str(c?.name, 'Hạng mục'),
      icon: str(c?.icon, '📦'),
      collapsed: !!c?.collapsed,
      items: arr(c?.items).map((i) => ({
        id: str(i?.id) || uid(),
        name: str(i?.name),
        quantity: num(i?.quantity, 1),
        unit: optStr(i?.unit),
        unitPrice: num(i?.unitPrice),
        paid: num(i?.paid),
        payerId: optStr(i?.payerId),
        note: optStr(i?.note),
        included: i?.included !== false,
      })),
    })),
    events,
    primaryEventId: primary && eventIds.has(primary) ? primary : events[0]?.id,
    activities: arr(r.activities).map((a) => ({
      id: str(a?.id) || uid(),
      title: str(a?.title),
      dueDate: optStr(a?.dueDate),
      offsetDays: optNum(a?.offsetDays),
      eventId: optStr(a?.eventId),
      cost: num(a?.cost),
      done: !!a?.done,
    })),
    incomes: arr(r.incomes).map((i) => ({
      id: str(i?.id) || uid(),
      name: str(i?.name),
      quantity: num(i?.quantity, 1),
      unit: optStr(i?.unit),
      unitPrice: num(i?.unitPrice),
      note: optStr(i?.note),
    })),
    createdAt: str(r.createdAt, now),
    updatedAt: str(r.updatedAt, now),
  };
}
