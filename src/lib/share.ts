/**
 * Share a plan without any server: the whole plan is packed into short keys,
 * deflate-compressed (with a template dictionary) and base64url-encoded into the URL hash (#p=…).
 * The hash never reaches a server, so the data stays between the two devices.
 */
import type { Plan } from '../types';
import { getTemplate } from '../templates';
import { normalizePlan } from './plan';
import { uid } from './id';
import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
import { SHARE_DICT_V2 } from './share-dict';

export const SHARE_PREFIX = '#p=';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Obj = Record<string, any>;

function clean<T extends Obj>(o: T): T {
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (v === undefined || v === null || v === '' || v === false || (Array.isArray(v) && v.length === 0)) delete o[k];
  }
  return o;
}

export function pack(plan: Plan): Obj {
  const evIndex = new Map(plan.events.map((e, i) => [e.id, i]));
  return clean({
    v: 1,
    id: plan.id,
    tp: plan.templateId,
    n: plan.name,
    s: plan.subtitle,
    b: plan.budget || undefined,
    py: plan.payers.map((p) => [p.id, p.name]),
    c: plan.categories.map((c) =>
      clean({
        n: c.name,
        i: c.icon,
        it: c.items.map((i) =>
          clean({
            n: i.name,
            q: i.quantity === 1 ? undefined : i.quantity,
            u: i.unit,
            p: i.unitPrice || undefined,
            d: i.paid || undefined,
            w: i.payerId,
            t: i.note,
            x: i.included ? undefined : 1,
          }),
        ),
      }),
    ),
    e: plan.events.map((e) => clean({ n: e.name, i: e.icon, d: e.date, tm: e.time, l: e.location, t: e.note })),
    pe: plan.primaryEventId ? evIndex.get(plan.primaryEventId) : undefined,
    a: plan.activities.map((a) =>
      clean({
        n: a.title,
        d: a.dueDate,
        o: a.offsetDays,
        e: a.eventId ? evIndex.get(a.eventId) : undefined,
        c: a.cost || undefined,
        k: a.done ? 1 : undefined,
      }),
    ),
    in: plan.incomes.map((i) =>
      clean({ n: i.name, q: i.quantity === 1 ? undefined : i.quantity, u: i.unit, p: i.unitPrice || undefined, t: i.note }),
    ),
    ua: plan.updatedAt,
  });
}

const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);

export function unpack(o: Obj): Plan | null {
  if (!o || o.v !== 1) return null;
  const tpl = getTemplate(String(o.tp));
  const events = list(o.e).map((e) => ({
    id: uid(),
    name: e.n,
    icon: e.i,
    date: e.d,
    time: e.tm,
    location: e.l,
    note: e.t,
    // hints are not shipped in the link; restore them from the template
    hint: tpl.events.find((t) => t.name === e.n)?.hint,
  }));
  return normalizePlan({
    id: o.id,
    templateId: o.tp,
    name: o.n,
    subtitle: o.s,
    budget: o.b ?? 0,
    payers: list(o.py).map(([id, name]) => ({ id, name })),
    categories: list(o.c).map((c) => ({
      name: c.n,
      icon: c.i,
      items: list(c.it).map((i) => ({
        name: i.n,
        quantity: i.q ?? 1,
        unit: i.u,
        unitPrice: i.p ?? 0,
        paid: i.d ?? 0,
        payerId: i.w,
        note: i.t,
        included: !i.x,
      })),
    })),
    events,
    primaryEventId: typeof o.pe === 'number' ? events[o.pe]?.id : undefined,
    activities: list(o.a).map((a) => ({
      title: a.n,
      dueDate: a.d,
      offsetDays: a.o,
      eventId: typeof a.e === 'number' ? events[a.e]?.id : undefined,
      cost: a.c ?? 0,
      done: !!a.k,
    })),
    incomes: list(o.in).map((i) => ({ name: i.n, quantity: i.q ?? 1, unit: i.u, unitPrice: i.p ?? 0, note: i.t })),
    updatedAt: o.ua,
  });
}

/* ---------- bytes <-> base64url, deflate ---------- */

export function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/**
 * Format "2.": raw deflate primed with a frozen dictionary of the built-in templates, so
 * an untouched plan costs a few dozen bytes and edits cost roughly what changed. Pure JS
 * (fflate), so it does not depend on CompressionStream support in the receiving browser.
 * Codes without the "2." prefix are first-version links: raw deflate, no dictionary.
 */
const V2 = '2.';
let dictBytes: Uint8Array | undefined;
const dictionary = () => (dictBytes ??= strToU8(SHARE_DICT_V2));

export async function encodePlan(plan: Plan): Promise<string> {
  const json = strToU8(JSON.stringify(pack(plan)));
  return V2 + toBase64Url(deflateSync(json, { level: 9, dictionary: dictionary() }));
}

export async function decodePlan(code: string): Promise<Plan> {
  // chat apps sometimes wrap long links onto several lines
  const c = code.replace(/\s+/g, '');
  const bytes = c.startsWith(V2) ? inflateSync(fromBase64Url(c.slice(V2.length)), { dictionary: dictionary() }) : inflateSync(fromBase64Url(c));
  const plan = unpack(JSON.parse(strFromU8(bytes)));
  if (!plan) throw new Error('Invalid share code');
  return plan;
}

/** Origin + path only: a query string (fbclid, Zalo tracking, an old ?p= code) would only lengthen the link. */
export function buildShareUrl(code: string, loc: Pick<Location, 'origin' | 'pathname'> = window.location): string {
  return `${loc.origin}${loc.pathname}${SHARE_PREFIX}${code}`;
}

/** The code lives in the hash (never sent to a server); `?p=` is accepted as a fallback. */
export function readShareCode(hash: string = window.location.hash, search: string = window.location.search): string | null {
  if (hash.startsWith(SHARE_PREFIX)) return hash.slice(SHARE_PREFIX.length) || null;
  return new URLSearchParams(search).get('p') || null;
}

export function clearShareHash(): void {
  const params = new URLSearchParams(window.location.search);
  params.delete('p');
  const q = params.toString();
  history.replaceState(null, '', window.location.pathname + (q ? `?${q}` : ''));
}
