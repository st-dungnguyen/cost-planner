import { Box, Card, ColorSwatch, Divider, Group, Paper, Progress, SimpleGrid, Stack, Text, Title, Tooltip } from '@mantine/core';
import { IconAlertTriangle, IconCircleCheck } from '@tabler/icons-react';
import type { Plan, PlannerTemplate } from '../types';
import type { UpdatePlan } from '../store';
import type { Totals } from '../lib/plan';
import { MoneyInput } from './MoneyInput';
import { formatNumber, formatShort, formatVND } from '../lib/money';

interface Props {
  plan: Plan;
  template: PlannerTemplate;
  totals: Totals;
  update: UpdatePlan;
}

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

export function SummaryPanel({ plan, template, totals, update }: Props) {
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

  return (
    <Card padding="lg">
      <Text size="xs" fw={700} tt="uppercase" c="dimmed" style={{ letterSpacing: '0.06em' }}>
        Tổng chi cần chuẩn bị
      </Text>
      <Title order={2} fz={{ base: 28, sm: 32 }} mt={4} style={{ fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
        {formatNumber(estimated)}{' '}
        <Text span inherit c="dimmed" fz="0.6em">
          ₫
        </Text>
      </Title>
      <Text size="sm" c="dimmed">
        ≈ {formatShort(estimated, true)} · {totals.includedCount} khoản chi
      </Text>

      <Paper withBorder p="sm" mt="md">
        <MoneyInput
          label="Ngân sách dự kiến"
          value={budget}
          onChange={(v) => update((d) => void (d.budget = v))}
          placeholder="Nhập ngân sách"
          currency
          size="md"
          inputStyle={{ fontWeight: 700 }}
        />
        {budget > 0 && (
          <>
            <Progress
              mt="sm"
              size="md"
              radius="xl"
              color={over ? 'red' : 'gold'}
              value={Math.min(estimated / budget, 1) * 100}
              aria-label="Mức dùng ngân sách"
            />
            <Group gap={6} mt={8} c={over ? 'red.8' : 'green.8'} wrap="nowrap">
              {over ? <IconAlertTriangle size={16} /> : <IconCircleCheck size={16} />}
              <Text size="sm" fw={600} c={over ? 'red.8' : 'green.8'}>
                {over
                  ? `Vượt ngân sách ${formatShort(estimated - budget, true)}`
                  : `Còn dư ${formatShort(budget - estimated, true)} · dùng ${pct(estimated, budget)}% ngân sách`}
              </Text>
            </Group>
          </>
        )}
      </Paper>

      <SimpleGrid cols={2} spacing="sm" mt="sm">
        <Paper withBorder p="sm">
          <Text size="xs" c="dimmed">
            Đã chi / đặt cọc
          </Text>
          <Text fw={700} size="lg">
            {formatShort(totals.paid, true)}
          </Text>
          <Text size="xs" c="dimmed">
            {pct(totals.paid, estimated)}% tổng chi
          </Text>
        </Paper>
        <Paper withBorder p="sm">
          <Text size="xs" c="dimmed">
            Còn phải chi
          </Text>
          <Text fw={700} size="lg">
            {formatShort(totals.remaining, true)}
          </Text>
          <Text size="xs" c="dimmed" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatVND(totals.remaining)}
          </Text>
        </Paper>
      </SimpleGrid>

      {plan.payers.length > 0 && payerSum > 0 && (
        <Box mt="lg">
          <Text size="sm" fw={700} c="dimmed" mb={8}>
            Theo {template.labels.payerTitle.toLowerCase()}
          </Text>
          <Progress.Root size={14} radius="sm" aria-label="Tỷ lệ chi theo bên" style={{ gap: 2, background: 'transparent' }}>
            {payers.map((p) => (
              <Tooltip key={p.id ?? '__none'} label={`${p.name}: ${formatVND(p.total)} (${pct(p.total, payerSum)}%)`} withArrow>
                <Progress.Section value={(p.total / payerSum) * 100} color={p.color} />
              </Tooltip>
            ))}
          </Progress.Root>
          <Stack gap={4} mt="sm">
            {payers.map((p) => (
              <Group key={p.id ?? '__none'} gap="xs" wrap="nowrap">
                <ColorSwatch color={p.color} size={10} radius={3} withShadow={false} />
                <Text size="sm" style={{ flex: 1 }}>
                  {p.name}
                </Text>
                <Text size="sm" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {formatShort(p.total)}
                </Text>
                <Text size="xs" c="dimmed" w={36} ta="right">
                  {pct(p.total, payerSum)}%
                </Text>
              </Group>
            ))}
          </Stack>
        </Box>
      )}

      {cats.length > 0 && (
        <Box mt="lg">
          <Text size="sm" fw={700} c="dimmed" mb={8}>
            Theo hạng mục
          </Text>
          <Stack gap={10}>
            {cats.map((c) => (
              <Tooltip key={c.id} label={`${c.name}: ${formatVND(c.total)} (${pct(c.total, estimated)}%)`} position="top-start" withArrow>
                <Box>
                  <Group justify="space-between" gap="xs" wrap="nowrap">
                    <Text size="sm" truncate>
                      {c.icon} {c.name}
                    </Text>
                    <Text size="sm" fw={600} style={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                      {formatShort(c.total)}
                    </Text>
                  </Group>
                  <Progress value={(c.total / maxCat) * 100} size={6} radius="xl" mt={4} aria-hidden />
                </Box>
              </Tooltip>
            ))}
          </Stack>
        </Box>
      )}

      {totals.income > 0 && (
        <>
          <Divider my="md" variant="dashed" />
          <Group justify="space-between" gap="xs" wrap="nowrap">
            <Text size="sm">{template.labels.incomeTitle}</Text>
            <Text size="sm" fw={600} c="green.8" style={{ whiteSpace: 'nowrap' }}>
              + {formatShort(totals.income, true)}
            </Text>
          </Group>
          <Group justify="space-between" gap="xs" wrap="nowrap" mt={4}>
            <Text size="sm" fw={700}>
              {totals.net > 0 ? 'Cần tự chuẩn bị (sau khi trừ dự thu)' : 'Dự kiến còn dư'}
            </Text>
            <Text fw={700} style={{ whiteSpace: 'nowrap' }}>
              {formatShort(Math.abs(totals.net), true)}
            </Text>
          </Group>
        </>
      )}
    </Card>
  );
}
