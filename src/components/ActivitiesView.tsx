import { useState, type FormEvent } from 'react';
import { ActionIcon, Alert, Badge, Box, Button, Card, Checkbox, Flex, Group, NativeSelect, Progress, SegmentedControl, Stack, Text, TextInput, Textarea, Tooltip } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconBulb, IconCalendar, IconPlus, IconX } from '@tabler/icons-react';
import type { Activity, Plan } from '../types';
import type { UpdatePlan } from '../store';
import { MoneyInput } from './MoneyInput';
import { STATUS_COLOR } from './EventsView';
import { useNow } from '../lib/hooks';
import { daysFromToday, formatShortDate, offsetLabel, relativeLabel } from '../lib/dates';
import { activityDue, primaryDate } from '../lib/plan';
import { uid } from '../lib/id';

interface Props {
  plan: Plan;
  update: UpdatePlan;
}

type Filter = 'all' | 'todo' | 'done';

export function ActivitiesView({ plan, update }: Props) {
  const now = useNow(60_000);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');

  const primary = primaryDate(plan);
  const primaryEvent = plan.events.find((e) => e.id === plan.primaryEventId);
  const done = plan.activities.filter((a) => a.done).length;
  const total = plan.activities.length;

  const rows = plan.activities
    .map((a, idx) => ({ a, idx, due: activityDue(a, primary) }))
    .filter(({ a }) => filter === 'all' || (filter === 'done' ? a.done : !a.done))
    .sort((x, y) => {
      if (x.due.date && y.due.date) return x.due.date.localeCompare(y.due.date) || x.idx - y.idx;
      if (x.due.date) return -1;
      if (y.due.date) return 1;
      return x.idx - y.idx;
    });

  const add = (e: FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    update((d) => void d.activities.push({ id: uid(), title: t, dueDate: date || undefined, cost: 0, done: false }));
    setTitle('');
    setDate(null);
  };

  const edit = (id: string) => (fn: (a: Activity) => void) =>
    update((d) => {
      const a = d.activities.find((x) => x.id === id);
      if (a) fn(a);
    });

  return (
    <Stack gap="md">
      <Card padding="md">
        <Flex gap="md" align={{ base: 'stretch', sm: 'center' }} direction={{ base: 'column', sm: 'row' }}>
          <Box style={{ flex: 1 }}>
            <Text size="sm">
              <b>
                {done}/{total}
              </b>{' '}
              việc đã xong
            </Text>
            <Progress mt={6} radius="xl" value={total ? (done / total) * 100 : 0} aria-label="Tiến độ" />
          </Box>
          <SegmentedControl
            value={filter}
            onChange={(v) => setFilter(v as Filter)}
            data={[
              { value: 'all', label: 'Tất cả' },
              { value: 'todo', label: 'Chưa xong' },
              { value: 'done', label: 'Đã xong' },
            ]}
            size="xs"
          />
        </Flex>
      </Card>

      <Card padding="sm" component="form" onSubmit={add}>
        <Flex gap="xs" direction={{ base: 'column', sm: 'row' }}>
          <TextInput
            style={{ flex: 1 }}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Thêm hoạt động, ví dụ: Đi xem nhẫn cưới"
            aria-label="Tên hoạt động"
          />
          <Group gap="xs" wrap="nowrap">
            <DatePickerInput
              style={{ flex: 1 }}
              miw={150}
              placeholder="Ngày thực hiện"
              valueFormat="DD/MM/YYYY"
              clearable
              leftSection={<IconCalendar size={16} />}
              value={date}
              onChange={setDate}
              aria-label="Ngày thực hiện"
            />
            <Button type="submit" leftSection={<IconPlus size={16} />} disabled={!title.trim()}>
              Thêm
            </Button>
          </Group>
        </Flex>
      </Card>

      {!primary && plan.activities.some((a) => a.offsetDays != null) && (
        <Alert variant="light" color="yellow" icon={<IconBulb size={18} />} p="sm">
          Nhập ngày cho <b>{primaryEvent?.name ?? 'sự kiện chính'}</b> ở tab Sự kiện để xem ngày gợi ý cho từng việc.
        </Alert>
      )}

      <Card padding={0}>
        {rows.map(({ a, due }) => (
          <ActivityRow
            key={a.id}
            a={a}
            due={due}
            now={now}
            plan={plan}
            edit={edit(a.id)}
            onRemove={() => update((d) => void (d.activities = d.activities.filter((x) => x.id !== a.id)))}
          />
        ))}
        {rows.length === 0 && (
          <Text c="dimmed" ta="center" p="lg">
            Không có hoạt động nào.
          </Text>
        )}
      </Card>
    </Stack>
  );
}

interface RowProps {
  a: Activity;
  due: { date?: string; suggested: boolean };
  now: Date;
  plan: Plan;
  edit: (fn: (a: Activity) => void) => void;
  onRemove: () => void;
}

function ActivityRow({ a, due, now, plan, edit, onRemove }: RowProps) {
  const days = due.date ? daysFromToday(due.date, now) : null;
  const status = a.done ? 'done' : days == null ? 'none' : days < 0 ? 'overdue' : days <= 7 ? 'soon' : 'ok';
  const costProps = {
    size: 'xs',
    currency: true,
    placeholder: 'Chi phí',
    'aria-label': 'Chi phí',
    title: 'Chi phí riêng của hoạt động (được cộng vào tổng)',
    value: a.cost,
    onChange: (v: number) => edit((x) => void (x.cost = v)),
  } as const;

  return (
    <Box px="sm" py="xs" className={`row-sep act-row${a.done ? ' is-done' : ''}`}>
      <Group wrap="nowrap" align="flex-start" gap="xs">
        <Checkbox
          mt={8}
          checked={a.done}
          onChange={(e) => edit((x) => void (x.done = e.target.checked))}
          aria-label="Đã xong"
        />
        <Box style={{ flex: 1, minWidth: 0 }}>
          <Textarea
            variant="unstyled"
            autosize
            minRows={1}
            value={a.title}
            onChange={(e) => edit((x) => void (x.title = e.target.value.replace(/\n/g, ' ')))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
            aria-label="Tên hoạt động"
            classNames={{ input: 'inline-edit act-title' }}
          />
          <Group gap={6} wrap="wrap" mt={2}>
            <DatePickerInput
              size="xs"
              w={128}
              placeholder="Chọn ngày"
              valueFormat="DD/MM/YYYY"
              clearable
              value={a.dueDate ?? null}
              onChange={(v) => edit((x) => void (x.dueDate = v || undefined))}
              aria-label="Ngày thực hiện"
            />
            {due.suggested && due.date && (
              <Tooltip label="Tính từ ngày của sự kiện chính">
                <Text size="xs" c="dimmed" fs="italic">
                  Gợi ý {formatShortDate(due.date)} ({offsetLabel(a.offsetDays!)})
                </Text>
              </Tooltip>
            )}
            {!due.date && a.offsetDays != null && (
              <Text size="xs" c="dimmed" fs="italic">
                Nên làm {offsetLabel(a.offsetDays)} sự kiện chính
              </Text>
            )}
            {days != null && !a.done && (
              <Badge variant="light" size="sm" color={STATUS_COLOR[status]}>
                {days < 0 ? `Trễ ${-days} ngày` : relativeLabel(days)}
              </Badge>
            )}
            {plan.events.length > 0 && (
              <NativeSelect
                size="xs"
                value={a.eventId ?? ''}
                onChange={(e) => edit((x) => void (x.eventId = e.target.value || undefined))}
                aria-label="Gắn với sự kiện"
                data={[{ value: '', label: 'Không gắn sự kiện' }, ...plan.events.map((ev) => ({ value: ev.id, label: `${ev.icon} ${ev.name}` }))]}
                maw={200}
              />
            )}
            {/* narrow screens: cost joins the meta line instead of squeezing the title */}
            <MoneyInput hiddenFrom="sm" w={120} {...costProps} />
          </Group>
        </Box>
        <MoneyInput visibleFrom="sm" w={140} mt={4} {...costProps} />
        <ActionIcon variant="subtle" color="gray" mt={4} onClick={onRemove} aria-label={`Xóa ${a.title}`}>
          <IconX size={16} />
        </ActionIcon>
      </Group>
    </Box>
  );
}
