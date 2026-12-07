import { useEffect, useMemo, useState } from 'react';
import { AppShell, Badge, Box, Container, Grid, Group, MantineProvider, Paper, Stack, Tabs, Text, UnstyledButton } from '@mantine/core';
import { DatesProvider } from '@mantine/dates';
import { useMediaQuery } from '@mantine/hooks';
import { ModalsProvider, modals } from '@mantine/modals';
import { Notifications, notifications } from '@mantine/notifications';
import { IconCalendarEvent, IconChartPie, IconChecklist, IconWallet } from '@tabler/icons-react';
import type { Plan, PlannerTemplate } from './types';
import { usePlannerStore } from './store';
import { getTemplate } from './templates';
import { buildTheme } from './theme';
import { computeTotals, createPlanFromTemplate, normalizePlan } from './lib/plan';
import { clearShareHash, decodePlan, readShareCode } from './lib/share';
import { formatShort, formatVND } from './lib/money';
import { uid } from './lib/id';
import { TopBar } from './components/TopBar';
import { Hero } from './components/Hero';
import { BudgetView } from './components/BudgetView';
import { EventsView } from './components/EventsView';
import { ActivitiesView } from './components/ActivitiesView';
import { SummaryPanel } from './components/SummaryPanel';
import { NewPlanDialog } from './components/NewPlanDialog';
import { ShareDialog } from './components/ShareDialog';
import { ImportDialog } from './components/ImportDialog';

export default function App() {
  const store = usePlannerStore();
  const template = getTemplate(store.plan.templateId);
  const theme = useMemo(() => buildTheme(template.theme), [template]);

  return (
    <MantineProvider theme={theme} defaultColorScheme="light">
      <DatesProvider settings={{ locale: 'vi', firstDayOfWeek: 1 }}>
        <ModalsProvider labels={{ confirm: 'Đồng ý', cancel: 'Hủy' }}>
          <Notifications position="bottom-center" limit={3} />
          <Planner store={store} template={template} />
        </ModalsProvider>
      </DatesProvider>
    </MantineProvider>
  );
}

type Tab = 'budget' | 'events' | 'activities' | 'summary';

const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase() || 'ke-hoach';

const notify = (message: string, color?: string) => notifications.show({ message, color, autoClose: 2600 });

function Planner({ store, template }: { store: ReturnType<typeof usePlannerStore>; template: PlannerTemplate }) {
  const { plan, plans, update } = store;
  const totals = useMemo(() => computeTotals(plan), [plan]);
  const wide = useMediaQuery('(min-width: 75em)', true, { getInitialValueInEffect: false });

  const [tab, setTab] = useState<Tab>('budget');
  const [dialog, setDialog] = useState<null | 'new' | 'share'>(null);
  const [incoming, setIncoming] = useState<Plan | null>(null);

  // On wide screens the summary is a sidebar, not a tab.
  useEffect(() => {
    if (wide && tab === 'summary') setTab('budget');
  }, [wide, tab]);

  // A shared link (#p=…) opened on this device → offer to save it.
  useEffect(() => {
    const handle = () => {
      const code = readShareCode();
      if (!code) return;
      decodePlan(code)
        .then(setIncoming)
        .catch(() => {
          clearShareHash();
          notifications.show({
            color: 'red',
            title: 'Không mở được link chia sẻ',
            message: 'Link bị thiếu hoặc hỏng — có thể ứng dụng chat đã cắt bớt. Hãy nhờ người gửi bấm “Sao chép link” lại, hoặc quét mã QR.',
            autoClose: false,
          });
        });
    };
    handle();
    window.addEventListener('hashchange', handle);
    return () => window.removeEventListener('hashchange', handle);
  }, []);

  useEffect(() => {
    document.title = `${plan.name || 'Kế hoạch'} · Sổ Chi Tiêu`;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', template.theme.accent);
  }, [plan.name, template]);

  const finishImport = (msg: string) => {
    setIncoming(null);
    clearShareHash();
    setTab('budget');
    notify(msg, 'green');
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
      notify('File không đúng định dạng sao lưu của Sổ Chi Tiêu.', 'red');
    }
  };

  const deletePlan = () =>
    modals.openConfirmModal({
      title: 'Xóa kế hoạch?',
      children: <Text size="sm">Xóa “{plan.name}” khỏi máy này. Thao tác này không hoàn tác được — hãy tải file sao lưu trước nếu cần.</Text>,
      labels: { confirm: 'Xóa kế hoạch', cancel: 'Hủy' },
      confirmProps: { color: 'red' },
      onConfirm: () => {
        store.deletePlan(plan.id);
        notify('Đã xóa kế hoạch');
      },
    });

  const tabs: { id: Tab; label: string; icon: typeof IconWallet; count?: string }[] = [
    { id: 'budget', label: 'Ngân sách', icon: IconWallet, count: `${totals.includedCount}` },
    { id: 'events', label: 'Sự kiện', icon: IconCalendarEvent, count: `${plan.events.length}` },
    { id: 'activities', label: 'Việc cần làm', icon: IconChecklist, count: `${plan.activities.filter((a) => a.done).length}/${plan.activities.length}` },
    ...(wide ? [] : [{ id: 'summary' as const, label: 'Tổng kết', icon: IconChartPie }]),
  ];
  const summary = <SummaryPanel plan={plan} template={template} totals={totals} update={update} />;
  const overBudget = plan.budget > 0 && totals.estimated > plan.budget;

  return (
    <AppShell header={{ height: 60 }} padding={0}>
      <AppShell.Header className="topbar">
        <TopBar
          plans={plans}
          plan={plan}
          onSelect={store.selectPlan}
          onNew={() => setDialog('new')}
          onShare={() => setDialog('share')}
          onExport={exportJson}
          onImportFile={importFile}
          onDelete={deletePlan}
        />
      </AppShell.Header>

      <AppShell.Main className="main" style={{ '--app-bg': template.theme.bg } as React.CSSProperties}>
        <Container size="xl" px={{ base: 'sm', sm: 'md' }} py="md">
          <Hero plan={plan} template={template} update={update} onOpenEvents={() => setTab('events')} />

          <Grid gap="lg" mt="md">
            <Grid.Col span={{ base: 12, lg: 8 }}>
              {!wide && tab !== 'summary' && (
                <UnstyledButton w="100%" mb="sm" onClick={() => setTab('summary')} aria-label="Xem tổng kết">
                  <Paper withBorder p="sm" shadow="xs">
                    <Group justify="space-between" wrap="nowrap" gap="xs">
                      <div>
                        <Text size="xs" c="dimmed">
                          Tổng chi cần chuẩn bị
                        </Text>
                        <Text fw={700} size="lg" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {formatVND(totals.estimated)}
                        </Text>
                      </div>
                      {plan.budget > 0 && (
                        <Badge variant="light" color={overBudget ? 'red' : 'green'} size="lg" style={{ flex: 'none' }}>
                          {overBudget
                            ? `Vượt ${formatShort(totals.estimated - plan.budget)}`
                            : `Dư ${formatShort(plan.budget - totals.estimated)}`}
                        </Badge>
                      )}
                    </Group>
                  </Paper>
                </UnstyledButton>
              )}

              <Tabs value={tab} onChange={(v) => v && setTab(v as Tab)} variant="pills" radius="md" keepMounted={false}>
                <Paper withBorder p={4} shadow="xs">
                  <Tabs.List grow>
                    {tabs.map((t) => (
                      <Tabs.Tab key={t.id} value={t.id} px={{ base: 4, sm: 'md' }} py={{ base: 6, sm: 8 }}>
                        {/* phones: icon over a short label, like a bottom tab bar */}
                        <Stack gap={2} align="center" hiddenFrom="sm">
                          <t.icon size={18} />
                          <Text span fz={11} fw={600} lh={1.2}>
                            {t.label}
                          </Text>
                        </Stack>
                        <Group gap={6} wrap="nowrap" justify="center" visibleFrom="sm">
                          <t.icon size={16} />
                          <Text span size="sm" fw={600}>
                            {t.label}
                          </Text>
                          {t.count && (
                            <Badge component="span" size="xs" variant="light" color={tab === t.id ? 'white' : 'gray'} tt="none">
                              {t.count}
                            </Badge>
                          )}
                        </Group>
                      </Tabs.Tab>
                    ))}
                  </Tabs.List>
                </Paper>
                <Tabs.Panel value="budget" pt="md">
                  <BudgetView plan={plan} template={template} totals={totals} update={update} />
                </Tabs.Panel>
                <Tabs.Panel value="events" pt="md">
                  <EventsView plan={plan} update={update} />
                </Tabs.Panel>
                <Tabs.Panel value="activities" pt="md">
                  <ActivitiesView plan={plan} update={update} />
                </Tabs.Panel>
                {!wide && (
                  <Tabs.Panel value="summary" pt="md">
                    {summary}
                  </Tabs.Panel>
                )}
              </Tabs>
            </Grid.Col>

            {wide && (
              <Grid.Col span={4}>
                <Box pos="sticky" top={76}>
                  {summary}
                </Box>
              </Grid.Col>
            )}
          </Grid>

          <Text size="xs" c="dimmed" ta="center" mt="xl" mb="md">
            Dữ liệu chỉ lưu trên trình duyệt này (localStorage) — không gửi lên máy chủ nào. Dùng “Chia sẻ” để mở trên thiết bị khác.
          </Text>
        </Container>
      </AppShell.Main>

      <NewPlanDialog
        opened={dialog === 'new'}
        onClose={() => setDialog(null)}
        onCreate={(t, name) => {
          store.addPlan(createPlanFromTemplate(t, name));
          setDialog(null);
          setTab('budget');
          notify(`Đã tạo kế hoạch “${name.trim() || t.defaultName}”`, 'green');
        }}
      />
      <ShareDialog opened={dialog === 'share'} plan={plan} onClose={() => setDialog(null)} />
      <ImportDialog
        incoming={incoming}
        exists={!!incoming && plans.some((p) => p.id === incoming.id)}
        onOverwrite={() => {
          if (!incoming) return;
          store.replacePlan(incoming);
          finishImport('Đã cập nhật kế hoạch từ link');
        }}
        onSaveNew={() => {
          if (!incoming) return;
          const exists = plans.some((p) => p.id === incoming.id);
          store.addPlan(exists ? { ...incoming, id: uid(), name: `${incoming.name} (bản sao)` } : incoming, true);
          finishImport('Đã lưu kế hoạch vào máy này');
        }}
        onDismiss={() => {
          setIncoming(null);
          clearShareHash();
        }}
      />
    </AppShell>
  );
}
