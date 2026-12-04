import { useCallback, useEffect, useRef, useState } from 'react';
import type { Plan } from './types';
import { DEFAULT_TEMPLATE_ID, getTemplate } from './templates';
import { createPlanFromTemplate } from './lib/plan';
import { STORAGE_KEY, loadState, saveState, type AppState } from './lib/storage';

function freshState(): AppState {
  const plan = createPlanFromTemplate(getTemplate(DEFAULT_TEMPLATE_ID));
  return { activePlanId: plan.id, plans: [plan] };
}

/** Copy, mutate, stamp. Plans are small, so structuredClone is fine. */
function produce(plan: Plan, fn: (draft: Plan) => void): Plan {
  const draft = structuredClone(plan);
  fn(draft);
  draft.updatedAt = new Date().toISOString();
  return draft;
}

export type UpdatePlan = (fn: (draft: Plan) => void) => void;

export function usePlannerStore() {
  const [state, setState] = useState<AppState>(() => loadState() ?? freshState());
  const fromOtherTab = useRef(false);

  // Persist every change to localStorage.
  useEffect(() => {
    if (fromOtherTab.current) {
      fromOtherTab.current = false;
      return;
    }
    saveState(state);
  }, [state]);

  // Keep several open tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const next = loadState();
      if (next) {
        fromOtherTab.current = true;
        setState(next);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const plan = state.plans.find((p) => p.id === state.activePlanId) ?? state.plans[0];

  const update: UpdatePlan = useCallback((fn) => {
    setState((s) => ({ ...s, plans: s.plans.map((p) => (p.id === s.activePlanId ? produce(p, fn) : p)) }));
  }, []);

  const selectPlan = useCallback((id: string) => setState((s) => ({ ...s, activePlanId: id })), []);

  /**
   * Add a plan and make it active. With `replacePristine`, a lone untouched starter plan
   * (fresh device opening a share link) is dropped instead of lingering next to the import.
   */
  const addPlan = useCallback(
    (p: Plan, replacePristine = false) =>
      setState((s) => {
        const lonePristine = s.plans.length === 1 && s.plans[0].createdAt === s.plans[0].updatedAt;
        const keep = replacePristine && lonePristine ? [] : s.plans;
        return { activePlanId: p.id, plans: [...keep, p] };
      }),
    [],
  );

  const replacePlan = useCallback(
    (p: Plan) => setState((s) => ({ activePlanId: p.id, plans: s.plans.map((x) => (x.id === p.id ? p : x)) })),
    [],
  );

  const deletePlan = useCallback(
    (id: string) =>
      setState((s) => {
        const plans = s.plans.filter((p) => p.id !== id);
        if (!plans.length) return freshState();
        return { activePlanId: s.activePlanId === id ? plans[0].id : s.activePlanId, plans };
      }),
    [],
  );

  return { plans: state.plans, plan, update, selectPlan, addPlan, replacePlan, deletePlan };
}
