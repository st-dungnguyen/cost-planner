import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Plan, Theme } from './types';
import { usePlannerStore } from './store';
import { getTemplate } from './templates';
import { computeTotals, createPlanFromTemplate, normalizePlan } from './lib/plan';
import { clearShareHash, decodePlan, readShareCode } from './lib/share';
import { uid } from './lib/id';
import { TopBar } from './components/TopBar';
import { Hero } from './components/Hero';
import { BudgetView } from './components/BudgetView';
import { EventsView } from './components/EventsView';
import { ActivitiesView } from './components/ActivitiesView';
import { SummaryPanel } from './components/SummaryPanel';
import { NewPlanDialog } from './components/NewPlanDialog';
import { ShareDialog } from './components/ShareDialog';
import { ImportBanner } from './components/ImportBanner';

type Tab = 'budget' | 'events' | 'activities';

const themeStyle = (t: Theme) =>
  ({
    '--accent': t.accent,
    '--accent-deep': t.accentDeep,
    '--accent-soft': t.accentSoft,
    '--gold': t.gold,
    '--bg': t.bg,
  }) as CSSProperties;

const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase() || 'ke-hoach';

export default function App() {
  const store = usePlannerStore();
  const { plan, plans, update } = store;
  const template = getTemplate(plan.templateId);
  const totals = useMemo(() => computeTotals(plan), [plan]);

  const [tab, setTab] = useState<Tab>('budget');
  const [dialog, setDialog] = useState<null | 'new' | 'share'>(null);
  const [incoming, setIncoming] = useState<Plan | null>(null);
  const [toast, setToast] = useState<{ id: number; msg: string; out: boolean } | null>(null);
  const toastTimer = useRef<number>(undefined);

  const notify = useCallback((msg: string) => {
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), msg, out: false });
    // fade out first, then unmount
    toastTimer.current = window.setTimeout(() => {
      setToast((t) => t && { ...t, out: true });
      toastTimer.current = window.setTimeout(() => setToast(null), 200);
    }, 2600);
  }, []);

  // A shared link (#p=…) opened on this device → offer to save it.
  useEffect(() => {
    const handle = () => {
      const code = readShareCode();
      if (!code) return;
      decodePlan(code)
        .then(setIncoming)
        .catch(() => {
          clearShareHash();
          notify('Link chia sẻ không hợp lệ hoặc đã bị cắt mất một phần.');
        });
    };
    handle();
    window.addEventListener('hashchange', handle);
    return () => window.removeEventListener('hashchange', handle);
  }, [notify]);

  useEffect(() => {
    document.title = `${plan.name || 'Kế hoạch'} · Sổ Chi Tiêu`;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', template.theme.accent);
  }, [plan.name, template]);

  const finishImport = (msg: string) => {
    setIncoming(null);
    clearShareHash();
    setTab('budget');
    notify(msg);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${slugify(plan.name)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const importFile = async (file: File) => {
    try {
      const p = normalizePlan(JSON.parse(await file.text()));
      if (!p) throw new Error('invalid');
      setIncoming(p);
    } catch {
      notify('File không đúng định dạng sao lưu của Sổ Chi Tiêu.');
    }
  };

  const tabs: { id: Tab; label: string; count: string }[] = [
    { id: 'budget', label: 'Ngân sách', count: `${totals.includedCount}` },
    { id: 'events', label: 'Sự kiện', count: `${plan.events.length}` },
    { id: 'activities', label: 'Hoạt động', count: `${plan.activities.filter((a) => a.done).length}/${plan.activities.length}` },
  ];

  return (
    <div className="app" style={themeStyle(template.theme)}>
      <TopBar
        plans={plans}
        plan={plan}
        onSelect={store.selectPlan}
        onNew={() => setDialog('new')}
        onShare={() => setDialog('share')}
        onExport={exportJson}
        onImportFile={importFile}
        onDelete={() => {
          if (confirm(`Xóa kế hoạch “${plan.name}”? Thao tác này không hoàn tác được.`)) {
            store.deletePlan(plan.id);
            notify('Đã xóa kế hoạch');
          }
        }}
      />

      {incoming && (
        <ImportBanner
          incoming={incoming}
          exists={plans.some((p) => p.id === incoming.id)}
          onOverwrite={() => {
            store.replacePlan(incoming);
            finishImport('Đã cập nhật kế hoạch từ link');
          }}
          onSaveNew={() => {
            const exists = plans.some((p) => p.id === incoming.id);
            store.addPlan(exists ? { ...incoming, id: uid(), name: `${incoming.name} (bản sao)` } : incoming, true);
            finishImport('Đã lưu kế hoạch vào máy này');
          }}
          onDismiss={() => {
            setIncoming(null);
            clearShareHash();
          }}
        />
      )}

      <Hero plan={plan} template={template} update={update} onOpenEvents={() => setTab('events')} />

      <div className="layout">
        <main className="main">
          <nav className="tabs" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                className={`tab${tab === t.id ? ' on' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
                <span className="count">{t.count}</span>
              </button>
            ))}
          </nav>
          <div className="panel" key={tab} role="tabpanel">
            {tab === 'budget' && <BudgetView plan={plan} template={template} totals={totals} update={update} />}
            {tab === 'events' && <EventsView plan={plan} update={update} />}
            {tab === 'activities' && <ActivitiesView plan={plan} update={update} />}
          </div>
        </main>
        <aside className="side">
          <SummaryPanel plan={plan} template={template} totals={totals} update={update} />
        </aside>
      </div>

      <footer className="foot muted small">
        Dữ liệu chỉ lưu trên trình duyệt này (localStorage) — không gửi lên máy chủ nào. Dùng “Chia sẻ” để mở trên thiết bị khác.
      </footer>

      {dialog === 'new' && (
        <NewPlanDialog
          onClose={() => setDialog(null)}
          onCreate={(t, name) => {
            store.addPlan(createPlanFromTemplate(t, name));
            setDialog(null);
            setTab('budget');
            notify(`Đã tạo kế hoạch “${name.trim() || t.defaultName}”`);
          }}
        />
      )}
      {dialog === 'share' && <ShareDialog plan={plan} onClose={() => setDialog(null)} notify={notify} />}
      {toast && (
        <div key={toast.id} className={`toast${toast.out ? ' out' : ''}`} role="status">
          {toast.msg}
        </div>
      )}
    </div>
  );
}
