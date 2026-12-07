import { ActionIcon, Badge, Card, Group, SimpleGrid, Stack, Text, TextInput, Tooltip, UnstyledButton } from '@mantine/core';
import { DatePickerInput, TimeInput } from '@mantine/dates';
import { modals } from '@mantine/modals';
import { IconCalendar, IconClock, IconMapPin, IconPlus, IconStar, IconStarFilled, IconX } from '@tabler/icons-react';
import type { Plan, PlanEvent } from '../types';
import type { UpdatePlan } from '../store';
import { useNow } from '../lib/hooks';
import { daysFromToday, formatDateVi, relativeLabel } from '../lib/dates';
import { formatLunar } from '../lib/lunar';
import { uid } from '../lib/id';

interface Props {
  plan: Plan;
  update: UpdatePlan;
}

/** Status is always shown as text; colour only reinforces it. */
export const STATUS_COLOR = { none: 'gray', past: 'gray', soon: 'yellow', ok: 'brand', overdue: 'red', done: 'green' } as const;

export function EventsView({ plan, update }: Props) {
  const now = useNow(60_000);
  const edit = (id: string) => (fn: (e: PlanEvent) => void) =>
    update((d) => {
      const ev = d.events.find((x) => x.id === id);
      if (ev) fn(ev);
    });

  const remove = (ev: PlanEvent) =>
    modals.openConfirmModal({
      title: 'Xóa sự kiện?',
      children: <Text size="sm">Xóa “{ev.name}”. Các hoạt động gắn với sự kiện này sẽ được giữ lại.</Text>,
      labels: { confirm: 'Xóa sự kiện', cancel: 'Hủy' },
      confirmProps: { color: 'red' },
      onConfirm: () =>
        update((d) => {
          d.events = d.events.filter((x) => x.id !== ev.id);
          d.activities.forEach((a) => a.eventId === ev.id && (a.eventId = undefined));
          if (d.primaryEventId === ev.id) d.primaryEventId = d.events[0]?.id;
        }),
    });

  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        Nhập ngày cho từng lễ để xem đếm ngược và ngày âm lịch. Bấm ☆ để chọn sự kiện đếm ngược ở đầu trang.
      </Text>
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        {plan.events.map((ev) => (
          <EventCard
            key={ev.id}
            ev={ev}
            now={now}
            isPrimary={ev.id === plan.primaryEventId}
            edit={edit(ev.id)}
            onPrimary={() => update((d) => void (d.primaryEventId = ev.id))}
            onRemove={() => remove(ev)}
          />
        ))}
        <UnstyledButton
          className="add-card"
          onClick={() =>
            update((d) => {
              const id = uid();
              d.events.push({ id, name: 'Sự kiện mới', icon: '📅' });
              if (!d.primaryEventId) d.primaryEventId = id;
            })
          }
        >
          <Group gap={6} justify="center">
            <IconPlus size={18} />
            <Text fw={600} inherit>
              Thêm sự kiện
            </Text>
          </Group>
        </UnstyledButton>
      </SimpleGrid>
    </Stack>
  );
}

interface CardProps {
  ev: PlanEvent;
  now: Date;
  isPrimary: boolean;
  edit: (fn: (e: PlanEvent) => void) => void;
  onPrimary: () => void;
  onRemove: () => void;
}

function EventCard({ ev, now, isPrimary, edit, onPrimary, onRemove }: CardProps) {
  const days = ev.date ? daysFromToday(ev.date, now) : null;
  const lunar = ev.date ? formatLunar(ev.date) : null;
  const status = days == null ? 'none' : days < 0 ? 'past' : days <= 7 ? 'soon' : 'ok';

  return (
    <Card padding="md" className={isPrimary ? 'event-primary' : undefined} style={status === 'past' ? { opacity: 0.75 } : undefined}>
      <Group wrap="nowrap" gap={4}>
        <TextInput
          variant="unstyled"
          w={40}
          value={ev.icon}
          onChange={(e) => edit((x) => void (x.icon = e.target.value))}
          aria-label="Biểu tượng"
          classNames={{ input: 'inline-edit emoji-input' }}
        />
        <TextInput
          variant="unstyled"
          style={{ flex: 1, minWidth: 0 }}
          value={ev.name}
          onChange={(e) => edit((x) => void (x.name = e.target.value))}
          aria-label="Tên sự kiện"
          classNames={{ input: 'inline-edit cat-name' }}
        />
        <Tooltip label={isPrimary ? 'Đang đếm ngược ở đầu trang' : 'Đặt làm sự kiện chính (đếm ngược ở đầu trang)'}>
          <ActionIcon variant="subtle" color="gold" onClick={onPrimary} aria-pressed={isPrimary} aria-label="Sự kiện chính">
            {isPrimary ? <IconStarFilled size={18} /> : <IconStar size={18} />}
          </ActionIcon>
        </Tooltip>
        <Tooltip label="Xóa sự kiện">
          <ActionIcon variant="subtle" color="gray" onClick={onRemove} aria-label={`Xóa ${ev.name}`}>
            <IconX size={16} />
          </ActionIcon>
        </Tooltip>
      </Group>
      {ev.hint && (
        <Text size="xs" c="dimmed" mt={2} mb={6} pl={6}>
          {ev.hint}
        </Text>
      )}

      <SimpleGrid cols={2} spacing="xs" mt={4}>
        <DatePickerInput
          label="Ngày"
          placeholder="Chọn ngày"
          valueFormat="DD/MM/YYYY"
          clearable
          leftSection={<IconCalendar size={16} />}
          value={ev.date ?? null}
          onChange={(v) => edit((x) => void (x.date = v || undefined))}
        />
        <TimeInput
          label="Giờ"
          leftSection={<IconClock size={16} />}
          value={ev.time ?? ''}
          onChange={(e) => edit((x) => void (x.time = e.target.value || undefined))}
        />
      </SimpleGrid>
      <TextInput
        mt="xs"
        label="Địa điểm"
        placeholder="Nhà hàng, tư gia…"
        leftSection={<IconMapPin size={16} />}
        value={ev.location ?? ''}
        onChange={(e) => edit((x) => void (x.location = e.target.value))}
      />
      <TextInput
        mt="xs"
        label="Ghi chú"
        placeholder="…"
        value={ev.note ?? ''}
        onChange={(e) => edit((x) => void (x.note = e.target.value))}
      />

      <Group gap="xs" mt="sm" wrap="wrap">
        <Badge variant="light" color={STATUS_COLOR[status]}>
          {days == null ? 'Chưa chọn ngày' : relativeLabel(days)}
        </Badge>
        {ev.date && (
          <Text size="xs" c="dimmed">
            {formatDateVi(ev.date)}
            {ev.time ? ` · ${ev.time}` : ''}
            {lunar && ` · Âm lịch ${lunar}`}
          </Text>
        )}
      </Group>
    </Card>
  );
}
