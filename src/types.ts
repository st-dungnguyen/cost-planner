export type Money = number;

/** Who pays for an item, e.g. Nhà trai / Nhà gái. Templates may define none. */
export interface Payer {
  id: string;
  name: string;
}

export interface BudgetItem {
  id: string;
  name: string;
  quantity: number;
  unit?: string;
  unitPrice: Money;
  /** Đã chi / đặt cọc */
  paid: Money;
  payerId?: string;
  note?: string;
  /** false = loại ra, không tính vào tổng (vẫn giữ lại để bật lại sau) */
  included: boolean;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  items: BudgetItem[];
  collapsed?: boolean;
}

export interface PlanEvent {
  id: string;
  name: string;
  icon: string;
  /** YYYY-MM-DD (local) */
  date?: string;
  /** HH:mm */
  time?: string;
  location?: string;
  note?: string;
  hint?: string;
}

export interface Activity {
  id: string;
  title: string;
  dueDate?: string;
  /** Suggested: do this N days before the primary event (used when dueDate is empty). */
  offsetDays?: number;
  eventId?: string;
  cost: Money;
  done: boolean;
}

export interface IncomeItem {
  id: string;
  name: string;
  quantity: number;
  unit?: string;
  unitPrice: Money;
  note?: string;
}

export interface Plan {
  id: string;
  templateId: string;
  name: string;
  subtitle?: string;
  budget: Money;
  payers: Payer[];
  categories: Category[];
  events: PlanEvent[];
  primaryEventId?: string;
  activities: Activity[];
  incomes: IncomeItem[];
  createdAt: string;
  updatedAt: string;
}

/* ---------- Templates: the seed a new plan is created from ---------- */

export interface SeedItem {
  name: string;
  unitPrice: Money;
  quantity?: number;
  unit?: string;
  /** Payer id from the template's payers */
  payer?: string;
  note?: string;
  included?: boolean;
}

export interface Theme {
  accent: string;
  accentDeep: string;
  accentSoft: string;
  gold: string;
  bg: string;
  /** Large decorative glyph in the hero, e.g. 囍 */
  motif: string;
}

export interface TemplateLabels {
  incomeTitle: string;
  incomeHint: string;
  payerTitle: string;
}

export interface PlannerTemplate {
  id: string;
  name: string;
  icon: string;
  description: string;
  theme: Theme;
  defaultName: string;
  defaultSubtitle?: string;
  labels: TemplateLabels;
  budget?: Money;
  payers: Payer[];
  categories: { name: string; icon: string; items: SeedItem[] }[];
  events: { key: string; name: string; icon: string; hint?: string }[];
  /** Event key the hero countdown targets */
  primaryEventKey?: string;
  activities: { title: string; offsetDays?: number; event?: string }[];
  incomes: SeedItem[];
}
