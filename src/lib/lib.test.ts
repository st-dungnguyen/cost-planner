import { describe, expect, it } from 'vitest';
import { formatShort, formatVND, parseMoney } from './money';
import { canChiYear, solarToLunar } from './lunar';
import { activityDue, computeTotals, createPlanFromTemplate } from './plan';
import { buildShareUrl, decodePlan, encodePlan, pack, readShareCode, toBase64Url } from './share';
import { deflateSync, strToU8 } from 'fflate';
import { weddingTemplate } from '../templates/wedding';
import { daysFromToday, formatDateVi } from './dates';
import { moveById } from './reorder';
import { closestVerticalSpan } from './../components/Sortable';

describe('money', () => {
  it.each([
    ['1.500.000', 1_500_000],
    ['500k', 500_000],
    ['5tr', 5_000_000],
    ['1,5 tỷ', 1_500_000_000],
    ['2.5tr', 2_500_000],
    ['3 triệu', 3_000_000],
    ['1.500k', 1_500_000],
    ['450000đ', 450_000],
    ['  ', 0],
  ])('parses %s', (input, expected) => expect(parseMoney(input)).toBe(expected));

  it('rejects garbage', () => {
    expect(parseMoney('abc')).toBeNull();
    expect(parseMoney('5xyz')).toBeNull();
  });

  it('formats VND', () => {
    expect(formatVND(1_500_000)).toBe('1.500.000 ₫');
    expect(formatShort(436_350_000, true)).toBe('436,4 triệu');
    expect(formatShort(1_200_000_000)).toBe('1,2 tỷ');
  });
});

describe('lunar', () => {
  it('Tết Bính Ngọ 2026 is 17/02/2026', () => {
    expect(solarToLunar(17, 2, 2026)).toEqual({ day: 1, month: 1, year: 2026, leap: false });
    expect(solarToLunar(16, 2, 2026).month).toBe(12);
  });
  it('Tết Đinh Mùi 2027 is 06/02/2027', () => {
    expect(solarToLunar(6, 2, 2027)).toEqual({ day: 1, month: 1, year: 2027, leap: false });
  });
  it('2025 has a leap 6th month', () => {
    expect(solarToLunar(25, 7, 2025)).toEqual({ day: 1, month: 6, year: 2025, leap: true });
  });
  it('can chi', () => {
    expect(canChiYear(2026)).toBe('Bính Ngọ');
    expect(canChiYear(2027)).toBe('Đinh Mùi');
  });
});

describe('dates', () => {
  it('formats Vietnamese weekday', () => {
    expect(formatDateVi('2026-12-12')).toBe('Thứ bảy, 12/12/2026');
  });
  it('counts calendar days', () => {
    expect(daysFromToday('2026-12-14', new Date(2026, 11, 4, 23, 59))).toBe(10);
  });
});

describe('totals', () => {
  it('counts only included items, payers and income', () => {
    const plan = createPlanFromTemplate(weddingTemplate);
    const t = computeTotals(plan);
    const manual = weddingTemplate.categories
      .flatMap((c) => c.items)
      .filter((i) => i.included !== false)
      .reduce((s, i) => s + (i.quantity ?? 1) * i.unitPrice, 0);
    expect(t.estimated).toBe(manual);
    expect(t.byPayer.reduce((s, p) => s + p.total, 0)).toBe(manual);
    expect(t.remaining).toBe(manual);
    expect(t.income).toBe(150_000_000);

    // pay a deposit and exclude an item
    plan.categories[3].items[0].paid = 50_000_000;
    const excluded = plan.categories[0].items[0];
    excluded.included = false;
    const t2 = computeTotals(plan);
    expect(t2.estimated).toBe(manual - excluded.unitPrice);
    expect(t2.paid).toBe(50_000_000);
    expect(t2.remaining).toBe(manual - excluded.unitPrice - 50_000_000);
  });

  it('adds activity costs', () => {
    const plan = createPlanFromTemplate(weddingTemplate);
    const base = computeTotals(plan).estimated;
    plan.activities[0].cost = 1_000_000;
    plan.activities[0].done = true;
    const t = computeTotals(plan);
    expect(t.estimated).toBe(base + 1_000_000);
    expect(t.paid).toBe(1_000_000);
  });

  it('suggests activity dates from the primary event', () => {
    expect(activityDue({ id: 'a', title: 'x', offsetDays: 21, cost: 0, done: false }, '2026-12-26')).toEqual({
      date: '2026-12-05',
      suggested: true,
    });
  });
});

describe('share link', () => {
  it('round-trips a plan through the URL code', async () => {
    const plan = createPlanFromTemplate(weddingTemplate);
    plan.events[5].date = '2026-12-26';
    plan.events[5].time = '18:00';
    plan.activities[2].done = true;
    plan.activities[3].cost = 2_000_000;
    plan.categories[1].items[0].paid = 3_000_000;

    const code = await encodePlan(plan);
    expect(code).toMatch(/^2\.[A-Za-z0-9_-]+$/);
    const back = await decodePlan(code);

    expect(back.id).toBe(plan.id);
    expect(pack(back)).toEqual(pack(plan));
    const [a, b] = [computeTotals(back), computeTotals(plan)];
    expect([a.estimated, a.paid, a.remaining, a.income]).toEqual([b.estimated, b.paid, b.remaining, b.income]);
    expect(back.events[5].hint).toBe(plan.events[5].hint);
    expect(back.primaryEventId).toBe(back.events[5].id);
    console.log(`share code for default wedding plan: ${code.length} chars`);
  });

  it('rejects broken codes', async () => {
    await expect(decodePlan('not-a-real-code')).rejects.toThrow();
  });

  it('keeps links short enough for chat apps and a scannable QR', async () => {
    const plan = createPlanFromTemplate(weddingTemplate);
    expect((await encodePlan(plan)).length).toBeLessThan(160);

    // a realistically edited plan: renamed, dated, re-priced, items added/removed
    plan.name = 'Đám cưới Minh & Lan';
    plan.events[5].date = '2027-01-16';
    plan.events[5].location = 'Trung tâm tiệc cưới White Palace';
    plan.categories.forEach((c, ci) => c.items.forEach((it, ii) => (it.unitPrice += (ci + ii) * 100_000)));
    plan.categories[3].items.push({ ...plan.categories[3].items[0], id: 'x1', name: 'Xe hoa thêm cho nhà gái', unitPrice: 2_500_000 });
    plan.categories[0].items.splice(1, 1);
    plan.activities.slice(0, 6).forEach((a) => (a.done = true));
    const code = await encodePlan(plan);
    expect(code.length).toBeLessThan(900);
    expect(pack(await decodePlan(code))).toEqual(pack(plan));
  });

  it('still opens links made by the first version (raw deflate, no dictionary)', async () => {
    const plan = createPlanFromTemplate(weddingTemplate);
    const legacy = toBase64Url(deflateSync(strToU8(JSON.stringify(pack(plan)))));
    expect(pack(await decodePlan(legacy))).toEqual(pack(plan));
  });

  it('rejects a link cut short by a chat app', async () => {
    const plan = createPlanFromTemplate(weddingTemplate);
    plan.name = 'Một cái tên khá dài để link không quá ngắn';
    const code = await encodePlan(plan);
    await expect(decodePlan(code.slice(0, Math.floor(code.length * 0.6)))).rejects.toThrow();
  });
});

describe('share url', () => {
  it('reads the code from the hash or, as a fallback, the query', () => {
    expect(readShareCode('#p=2.abc', '')).toBe('2.abc');
    expect(readShareCode('', '?p=2.abc&x=1')).toBe('2.abc');
    expect(readShareCode('', '')).toBeNull();
  });

  it('builds the link from origin + path only, dropping any query string', () => {
    const loc = { origin: 'https://x.github.io', pathname: '/cost-planner/' };
    expect(buildShareUrl('2.abc', loc)).toBe('https://x.github.io/cost-planner/#p=2.abc');
    // tracking params (fbclid, Zalo…) and an old ?p= code must not ride along
    expect(buildShareUrl('2.abc', { ...loc, search: '?fbclid=XYZ&p=2.old' } as typeof loc)).toBe(
      'https://x.github.io/cost-planner/#p=2.abc',
    );
  });
});

describe('reorder', () => {
  const l = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  const ids = (x: { id: string }[]) => x.map((i) => i.id).join('');
  it('moves an entry down or up to the target position', () => {
    expect(ids(moveById(l, 'a', 'c'))).toBe('bcad');
    expect(ids(moveById(l, 'd', 'b'))).toBe('adbc');
  });
  it('returns the same array for an unknown or identical id', () => {
    expect(moveById(l, 'a', 'zz')).toBe(l);
    expect(moveById(l, 'zz', 'a')).toBe(l);
    expect(moveById(l, 'b', 'b')).toBe(l);
  });
  it('keeps the new category order through a share link', async () => {
    const p = createPlanFromTemplate(weddingTemplate);
    const last = p.categories.at(-1)!.id;
    p.categories = moveById(p.categories, last, p.categories[1].id);
    const back = await decodePlan(await encodePlan(p));
    expect(back.categories.map((c) => c.name)).toEqual(p.categories.map((c) => c.name));
    expect(back.categories[1].name).toBe(weddingTemplate.categories.at(-1)!.name);
  });
});

describe('closestVerticalSpan', () => {
  const rect = (top: number, height: number) => ({ top, left: 0, width: 100, height, bottom: top + height, right: 100 });
  const droppableRects = new Map([
    ['a', rect(0, 100)],
    ['b', rect(200, 100)],
  ]);
  const droppableContainers = [{ id: 'a' }, { id: 'b' }];
  const run = (pointerCoordinates: { x: number; y: number } | null, collisionRect = rect(0, 10)) =>
    closestVerticalSpan({
      active: {},
      collisionRect,
      droppableRects,
      droppableContainers,
      pointerCoordinates,
    } as unknown as Parameters<typeof closestVerticalSpan>[0]);

  it('puts the rect under the pointer first with value 0', () => {
    const hits = run({ x: 5, y: 250 });
    expect(hits[0].id).toBe('b');
    expect(hits[0].data?.value).toBe(0);
  });

  it('picks the nearer rect when the pointer is in the gap', () => {
    expect(run({ x: 5, y: 130 })[0].id).toBe('a');
    expect(run({ x: 5, y: 170 })[0].id).toBe('b');
  });

  it('uses the collisionRect centre without pointer coordinates', () => {
    expect(run(null, rect(180, 40))[0].id).toBe('b');
    expect(run(null, rect(0, 40))[0].id).toBe('a');
  });
});
