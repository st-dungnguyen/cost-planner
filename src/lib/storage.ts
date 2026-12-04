import type { Plan } from '../types';
import { normalizePlan } from './plan';

export const STORAGE_KEY = 'cost-planner/v1';

export interface AppState {
  activePlanId: string;
  plans: Plan[];
}

export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    const plans = (Array.isArray(data?.plans) ? data.plans : []).map(normalizePlan).filter(Boolean) as Plan[];
    if (!plans.length) return null;
    const activePlanId = plans.some((p) => p.id === data.activePlanId) ? data.activePlanId : plans[0].id;
    return { activePlanId, plans };
  } catch {
    return null;
  }
}

export function saveState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...state }));
    return true;
  } catch {
    return false;
  }
}
