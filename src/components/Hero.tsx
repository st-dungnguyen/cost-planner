import { Badge, Box, Button, Grid, Group, NativeSelect, Paper, ScrollArea, SimpleGrid, Stack, Text, TextInput } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendarPlus } from '@tabler/icons-react';
import type { Plan, PlannerTemplate } from '../types';
import type { UpdatePlan } from '../store';
import { useNow } from '../lib/hooks';
import { countdown, daysFromToday, eventDateTime, formatDateVi, formatShortDate, relativeLabel } from '../lib/dates';
import { formatLunar } from '../lib/lunar';

interface Props {
  plan: Plan;
  template: PlannerTemplate;
  update: UpdatePlan;
  onOpenEvents: () => void;
}

const pad = (n: number) => String(n).padStart(2, '0');
const heroField = { input: 'hero-input', label: 'hero-label', section: 'hero-section' };

export function Hero({ plan, template, update, onOpenEvents }: Props) {
  const now = useNow(1000);
  const primary = plan.events.find((e) => e.id === plan.primaryEventId) ?? plan.events[0];
  const target = primary ? eventDateTime(primary.date, primary.time) : null;
  const cd = target ? countdown(target, now) : null;
  const lunar = primary?.date ? formatLunar(primary.date) : null;

  const dated = plan.events
    .filter((e) => e.date)
    .map((e) => ({ e, at: eventDateTime(e.date, e.time)!.getTime() }))
    .sort((a, b) => a.at - b.at);

  const setPrimaryDate = (v: string | null) =>
    update((d) => {
      const ev = d.events.find((x) => x.id === primary?.id);
      if (ev) ev.date = v || undefined;
    });

  return (
    <Paper className="hero" radius="xl" p={{ base: 'md', sm: 'xl' }}>
      <div className="hero-motif" aria-hidden="true">
        {template.theme.motif}
      </div>

      <Grid gap={{ base: 'md', md: 'xl' }} align="center" className="hero-inner">
        <Grid.Col span={{ base: 12, md: 6 }}>
          <Badge className="hero-badge" variant="outline" size="lg">
            {template.icon} {template.name}
          </Badge>
          <TextInput
            variant="unstyled"
            classNames={{ input: 'hero-title' }}
            value={plan.name}
            onChange={(e) => update((d) => void (d.name = e.target.value))}
            aria-label="Tên kế hoạch"
            mt="sm"
          />
          <TextInput
            variant="unstyled"
            classNames={{ input: 'hero-sub' }}
            value={plan.subtitle ?? ''}
            placeholder="Thêm dòng mô tả…"
            onChange={(e) => update((d) => void (d.subtitle = e.target.value))}
            aria-label="Mô tả"
          />
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 6 }}>
          <Stack gap="sm">
            {!primary && (
              <Button color="gold" c="dark" leftSection={<IconCalendarPlus size={18} />} onClick={onOpenEvents}>
                Thêm sự kiện để đếm ngược
              </Button>
            )}

            {primary && !cd && (
              <DatePickerInput
                classNames={heroField}
                label={
                  <>
                    Chọn ngày <b>{primary.name}</b> để bắt đầu đếm ngược
                  </>
                }
                placeholder="Chọn ngày"
                valueFormat="DD/MM/YYYY"
                value={null}
                onChange={setPrimaryDate}
                leftSection={<IconCalendarPlus size={16} />}
                popoverProps={{ position: 'bottom-start' }}
              />
            )}

            {primary && cd && !cd.past && (
              <Box>
                <SimpleGrid cols={4} spacing="xs" role="timer" aria-label={`Còn ${cd.days} ngày đến ${primary.name}`}>
                  {(
                    [
                      [cd.days, 'Ngày'],
                      [cd.hours, 'Giờ'],
                      [cd.minutes, 'Phút'],
                      [cd.seconds, 'Giây'],
                    ] as const
                  ).map(([v, label], i) => (
                    <div className="cd-box" key={label}>
                      <span className="cd-num">{i === 0 ? v : pad(v)}</span>
                      <span className="cd-unit">{label}</span>
                    </div>
                  ))}
                </SimpleGrid>
                <Text size="sm" mt={8} className="cd-caption">
                  đến <b>{primary.name}</b> · {formatDateVi(primary.date!)}
                  {primary.time ? ` · ${primary.time}` : ''}
                  {lunar && <span className="cd-lunar"> · Âm lịch {lunar}</span>}
                </Text>
              </Box>
            )}

            {primary && cd?.past && (
              <Text size="lg">
                🎉 <b>{primary.name}</b> đã diễn ra {cd.days > 0 ? `${cd.days} ngày trước` : 'hôm nay'}
              </Text>
            )}

            {plan.events.length > 1 && (
              <NativeSelect
                size="xs"
                classNames={heroField}
                label="Đếm ngược tới"
                value={primary?.id}
                onChange={(e) => update((d) => void (d.primaryEventId = e.target.value))}
                data={plan.events.map((e) => ({ value: e.id, label: `${e.icon} ${e.name}` }))}
                maw={280}
              />
            )}
          </Stack>
        </Grid.Col>
      </Grid>

      {dated.length > 0 && (
        <ScrollArea type="never" mt="lg" className="hero-timeline">
          <Group component="ol" gap="xs" wrap="nowrap" aria-label="Lịch các sự kiện" m={0} p={0}>
            {dated.map(({ e }) => {
              const days = daysFromToday(e.date!, now)!;
              const cls = days < 0 ? 'past' : e.id === primary?.id ? 'primary' : '';
              return (
                <li key={e.id} className={`tl-item ${cls}`}>
                  <span className="tl-icon">{e.icon}</span>
                  <span>
                    <b>{e.name}</b>
                    <small>
                      {formatShortDate(e.date!)} · {relativeLabel(days)}
                    </small>
                  </span>
                </li>
              );
            })}
          </Group>
        </ScrollArea>
      )}
    </Paper>
  );
}
