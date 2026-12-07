import { memo } from 'react';
import {
  ActionIcon,
  Box,
  Button,
  Card,
  Checkbox,
  Collapse,
  Grid,
  Group,
  Kbd,
  NativeSelect,
  Stack,
  Text,
  TextInput,
  Textarea,
  Tooltip,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { modals } from '@mantine/modals';
import { IconCheck, IconChevronDown, IconChevronsDown, IconChevronsUp, IconPlus, IconTrash, IconX } from '@tabler/icons-react';
import type { BudgetItem, Category, IncomeItem, Payer, Plan, PlannerTemplate } from '../types';
import type { UpdatePlan } from '../store';
import { MoneyInput } from './MoneyInput';
import { formatVND } from '../lib/money';
import { lineTotal, newItem, type CategoryTotal, type Totals } from '../lib/plan';
import { uid } from '../lib/id';
import { moveById } from '../lib/reorder';
import { DragHandle, SortableList, useSortableRow } from './Sortable';

interface Props {
  plan: Plan;
  template: PlannerTemplate;
  totals: Totals;
  update: UpdatePlan;
}

/** Wide screens get one line per item with a column header; narrow ones get labelled fields. */
const useWide = () => useMediaQuery('(min-width: 62em)', true, { getInitialValueInEffect: false });

export function BudgetView({ plan, template, totals, update }: Props) {
  const allCollapsed = plan.categories.length > 0 && plan.categories.every((c) => c.collapsed);

  const addCategory = () =>
    update((d) => {
      d.categories.push({ id: uid(), name: 'Hạng mục mới', icon: '📦', items: [newItem()] });
    });

  return (
    <Stack gap="md">
      <Group justify="space-between" gap="xs">
        <Text size="sm" c="dimmed">
          {plan.categories.length} hạng mục · {totals.includedCount}/{totals.itemCount} khoản đang tính
          <Text span inherit visibleFrom="sm">
            {' '}
            · Gõ tắt: <Kbd size="xs">500k</Kbd> <Kbd size="xs">5tr</Kbd> <Kbd size="xs">1,2 tỷ</Kbd>
          </Text>
        </Text>
        <Group gap="xs">
          {plan.categories.length > 0 && (
            <Button
              variant="subtle"
              size="xs"
              color="gray"
              leftSection={allCollapsed ? <IconChevronsDown size={14} /> : <IconChevronsUp size={14} />}
              onClick={() => update((d) => d.categories.forEach((c) => (c.collapsed = !allCollapsed)))}
            >
              {allCollapsed ? 'Mở tất cả' : 'Thu gọn tất cả'}
            </Button>
          )}
          <Button variant="light" size="xs" leftSection={<IconPlus size={14} />} onClick={addCategory}>
            Thêm hạng mục
          </Button>
        </Group>
      </Group>

      <SortableList
        ids={plan.categories.map((c) => c.id)}
        label={(id) => plan.categories.find((c) => c.id === id)?.name || 'hạng mục'}
        onMove={(a, o) => update((d) => void (d.categories = moveById(d.categories, a, o)))}
      >
        {plan.categories.map((c, idx) => (
          <CategoryCard
            key={c.id}
            cat={c}
            total={totals.byCategory[idx]}
            payers={plan.payers}
            payerTitle={template.labels.payerTitle}
            update={update}
          />
        ))}
      </SortableList>

      {plan.categories.length === 0 && (
        <Card padding="xl">
          <Stack align="center" gap="sm">
            <Text c="dimmed">Chưa có hạng mục nào.</Text>
            <Button leftSection={<IconPlus size={16} />} onClick={addCategory}>
              Thêm hạng mục đầu tiên
            </Button>
          </Stack>
        </Card>
      )}

      <IncomeCard plan={plan} template={template} totals={totals} update={update} />
    </Stack>
  );
}

/* ---------- category ---------- */

interface CategoryProps {
  cat: Category;
  total: CategoryTotal;
  payers: Payer[];
  payerTitle: string;
  update: UpdatePlan;
}

function CategoryCard({ cat, total, payers, payerTitle, update }: CategoryProps) {
  const wide = useWide();
  const { setNodeRef, style, handleProps, isDragging } = useSortableRow(cat.id);
  const edit = useCategoryEdit(update, cat.id);
  const paidPct = total.total > 0 ? Math.min(total.paid / total.total, 1) : 0;
  const open = !cat.collapsed;

  const confirmDelete = () =>
    modals.openConfirmModal({
      title: 'Xóa hạng mục?',
      children: (
        <Text size="sm">
          Xóa “{cat.name}” cùng {cat.items.length} khoản chi bên trong. Thao tác này không hoàn tác được.
        </Text>
      ),
      labels: { confirm: 'Xóa hạng mục', cancel: 'Hủy' },
      confirmProps: { color: 'red' },
      onConfirm: () => update((d) => void (d.categories = d.categories.filter((c) => c.id !== cat.id))),
    });

  return (
    <Card padding={0} ref={setNodeRef} style={style} shadow={isDragging ? 'md' : undefined}>
      <Group wrap="nowrap" gap={6} px="xs" py={8} className="cat-head">
        <DragHandle handleProps={handleProps} label={cat.name || 'hạng mục'} />
        <ActionIcon
          variant="subtle"
          color="gray"
          onClick={() => edit((c) => void (c.collapsed = !c.collapsed))}
          aria-expanded={open}
          aria-label={open ? 'Thu gọn' : 'Mở rộng'}
        >
          <IconChevronDown size={18} className="chevron" data-open={open || undefined} />
        </ActionIcon>
        <TextInput
          variant="unstyled"
          w={40}
          value={cat.icon}
          onChange={(e) => edit((c) => void (c.icon = e.target.value))}
          aria-label="Biểu tượng"
          classNames={{ input: 'inline-edit emoji-input' }}
        />
        <Box style={{ flex: 1, minWidth: 0 }}>
          <TextInput
            variant="unstyled"
            value={cat.name}
            onChange={(e) => edit((c) => void (c.name = e.target.value))}
            aria-label="Tên hạng mục"
            classNames={{ input: 'inline-edit cat-name' }}
          />
          <Text size="xs" c="dimmed" pl={6}>
            {total.includedCount}/{total.count} khoản
            {total.paid > 0 && <> · đã chi {Math.round(paidPct * 100)}%</>}
            <Text span inherit hiddenFrom="sm" fw={700} c="var(--mantine-color-text)">
              {' '}
              · {formatVND(total.total)}
            </Text>
          </Text>
        </Box>
        <Text fw={700} visibleFrom="sm" style={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
          {formatVND(total.total)}
        </Text>
        <Tooltip label="Xóa hạng mục">
          <ActionIcon variant="subtle" color="red" onClick={confirmDelete} aria-label={`Xóa hạng mục ${cat.name}`}>
            <IconTrash size={16} />
          </ActionIcon>
        </Tooltip>
      </Group>

      <Collapse expanded={open}>
        <CategoryBody cat={cat} wide={wide} payers={payers} payerTitle={payerTitle} update={update} hidden={isDragging} />
      </Collapse>
    </Card>
  );
}

/** Edits one category inside the plan by id. */
function useCategoryEdit(update: UpdatePlan, catId: string) {
  return (fn: (c: Category) => void) =>
    update((d) => {
      const c = d.categories.find((x) => x.id === catId);
      if (c) fn(c);
    });
}

interface BodyProps {
  cat: Category;
  wide: boolean;
  payers: Payer[];
  payerTitle: string;
  update: UpdatePlan;
  /** True while the category is being dragged: only the header shows. */
  hidden: boolean;
}

/** Memoised so pointer moves during a category drag do not re-render every item row. */
const CategoryBody = memo(function CategoryBody({ cat, wide, payers, payerTitle, update, hidden }: BodyProps) {
  const edit = useCategoryEdit(update, cat.id);
  const editItem = (id: string) => (fn: (i: BudgetItem) => void) =>
    edit((c) => {
      const i = c.items.find((x) => x.id === id);
      if (i) fn(i);
    });
  const hasPayers = payers.length > 0;

  return (
    <Box style={hidden ? { display: 'none' } : undefined}>
      {wide && (
        <Grid columns={24} gap="xs" px="sm" py={6} className="items-head" aria-hidden>
          <Grid.Col span={hasPayers ? 9 : 10} pl={70}>
            Khoản chi
          </Grid.Col>
          <Grid.Col span={hasPayers ? 3 : 4}>Số lượng</Grid.Col>
          <Grid.Col span={hasPayers ? 4 : 5} ta="right">
            Đơn giá (₫)
          </Grid.Col>
          {hasPayers && <Grid.Col span={4}>{payerTitle}</Grid.Col>}
          <Grid.Col span={hasPayers ? 4 : 5} ta="right">
            Đã chi / cọc
          </Grid.Col>
        </Grid>
      )}
      <SortableList
        ids={cat.items.map((i) => i.id)}
        label={(id) => cat.items.find((i) => i.id === id)?.name || 'khoản chi'}
        onMove={(a, o) => edit((c) => void (c.items = moveById(c.items, a, o)))}
      >
        {cat.items.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            wide={wide}
            payers={payers}
            payerTitle={payerTitle}
            edit={editItem(item.id)}
            onRemove={() => edit((c) => void (c.items = c.items.filter((x) => x.id !== item.id)))}
          />
        ))}
      </SortableList>
      <Box px="sm" py={8} className="row-sep">
        <Button variant="subtle" size="xs" leftSection={<IconPlus size={14} />} onClick={() => edit((c) => void c.items.push(newItem()))}>
          Thêm khoản chi
        </Button>
      </Box>
    </Box>
  );
});

interface ItemProps {
  item: BudgetItem;
  wide: boolean;
  payers: Payer[];
  payerTitle: string;
  edit: (fn: (i: BudgetItem) => void) => void;
  onRemove: () => void;
}

function ItemRow({ item, wide, payers, payerTitle, edit, onRemove }: ItemProps) {
  const total = lineTotal(item);
  const fullyPaid = total > 0 && item.paid >= total;
  const hasPayers = payers.length > 0;
  const size = wide ? 'xs' : 'sm';
  const label = (s: string) => (wide ? undefined : s);
  const { setNodeRef, style, handleProps } = useSortableRow(item.id);

  return (
    <Box ref={setNodeRef} style={style} px="sm" py={8} className={`row-sep item-row${item.included ? '' : ' is-off'}`}>
      <Grid columns={24} gap="xs" align="flex-start">
        <Grid.Col span={{ base: 24, md: hasPayers ? 9 : 10 }}>
          <Group wrap="nowrap" align="flex-start" gap={8}>
            <DragHandle handleProps={handleProps} label={item.name || 'khoản chi'} mt={wide ? 2 : 5} />
            <Tooltip label={item.included ? 'Đang tính vào tổng — bỏ chọn để loại ra' : 'Đang loại ra — chọn để tính lại'} openDelay={400}>
              <Checkbox
                mt={wide ? 6 : 9}
                checked={item.included}
                onChange={(e) => edit((i) => void (i.included = e.target.checked))}
                aria-label="Tính vào tổng"
              />
            </Tooltip>
            <Box style={{ flex: 1, minWidth: 0 }}>
              <Textarea
                variant="unstyled"
                autosize
                minRows={1}
                size={size}
                value={item.name}
                placeholder="Tên khoản chi"
                aria-label="Tên khoản chi"
                autoFocus={item.name === '' && total === 0}
                classNames={{ input: 'inline-edit item-name' }}
                onChange={(e) => edit((i) => void (i.name = e.target.value.replace(/\n/g, ' ')))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    e.currentTarget.blur();
                  }
                }}
              />
              <TextInput
                variant="unstyled"
                size="xs"
                value={item.note ?? ''}
                placeholder="Ghi chú…"
                aria-label="Ghi chú"
                classNames={{ input: 'inline-edit item-note' }}
                onChange={(e) => edit((i) => void (i.note = e.target.value))}
              />
              <Text size="xs" c="dimmed" pl={6} className="item-total">
                Thành tiền: <b>{formatVND(total)}</b>
              </Text>
            </Box>
            <Tooltip label="Xóa khoản chi" openDelay={400}>
              <ActionIcon variant="subtle" color="gray" onClick={onRemove} aria-label={`Xóa ${item.name}`} mt={wide ? 2 : 4}>
                <IconX size={16} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: hasPayers ? 3 : 4 }}>
          <Group gap={4} wrap="nowrap" align="flex-end">
            <MoneyInput
              size={size}
              label={label('Số lượng')}
              aria-label="Số lượng"
              value={item.quantity}
              onChange={(v) => edit((i) => void (i.quantity = v))}
              style={{ flex: 1, minWidth: 0 }}
            />
            <TextInput
              size={size}
              w={wide ? 52 : 64}
              label={label('Đơn vị')}
              aria-label="Đơn vị"
              placeholder="đv"
              value={item.unit ?? ''}
              onChange={(e) => edit((i) => void (i.unit = e.target.value))}
            />
          </Group>
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: hasPayers ? 4 : 5 }}>
          <MoneyInput
            size={size}
            label={label('Đơn giá (₫)')}
            aria-label="Đơn giá"
            value={item.unitPrice}
            onChange={(v) => edit((i) => void (i.unitPrice = v))}
          />
        </Grid.Col>

        {hasPayers && (
          <Grid.Col span={{ base: 12, md: 4 }}>
            <NativeSelect
              size={size}
              label={label(payerTitle)}
              aria-label={payerTitle}
              value={item.payerId ?? ''}
              onChange={(e) => edit((i) => void (i.payerId = e.target.value || undefined))}
              data={[{ value: '', label: '—' }, ...payers.map((p) => ({ value: p.id, label: p.name }))]}
            />
          </Grid.Col>
        )}

        <Grid.Col span={{ base: hasPayers ? 12 : 24, md: hasPayers ? 4 : 5 }}>
          <MoneyInput
            size={size}
            label={label('Đã chi / cọc')}
            aria-label="Đã chi / đặt cọc"
            value={item.paid}
            onChange={(v) => edit((i) => void (i.paid = v))}
            inputStyle={fullyPaid ? { color: 'var(--mantine-color-green-8)', fontWeight: 600 } : undefined}
            rightSectionPointerEvents="all"
            rightSection={
              <Tooltip label={fullyPaid ? 'Đã chi đủ — bấm để đặt lại 0' : 'Đánh dấu đã chi đủ'}>
                <ActionIcon
                  size={wide ? 'sm' : 'md'}
                  radius="xl"
                  variant={fullyPaid ? 'filled' : 'subtle'}
                  color={fullyPaid ? 'green' : 'gray'}
                  disabled={total === 0}
                  onClick={() => edit((i) => void (i.paid = fullyPaid ? 0 : lineTotal(i)))}
                  aria-label={fullyPaid ? 'Đặt lại đã chi' : 'Đánh dấu đã chi đủ'}
                >
                  <IconCheck size={14} />
                </ActionIcon>
              </Tooltip>
            }
          />
        </Grid.Col>
      </Grid>
    </Box>
  );
}

/* ---------- income ---------- */

function IncomeCard({ plan, template, totals, update }: Props) {
  const wide = useWide();
  const size = wide ? 'xs' : 'sm';
  const label = (s: string) => (wide ? undefined : s);
  const editIncome = (id: string, fn: (i: IncomeItem) => void) =>
    update((d) => {
      const i = d.incomes.find((x) => x.id === id);
      if (i) fn(i);
    });

  return (
    <Card padding={0}>
      <Group wrap="nowrap" gap="sm" px="md" py={10} className="cat-head income-head">
        <Text fz={22} aria-hidden>
          🧧
        </Text>
        <Box style={{ flex: 1, minWidth: 0 }}>
          <Text fw={700}>{template.labels.incomeTitle}</Text>
          <Text size="xs" c="dimmed">
            {template.labels.incomeHint}
          </Text>
        </Box>
        <Text fw={700} c="green.8" style={{ whiteSpace: 'nowrap' }}>
          + {formatVND(totals.income)}
        </Text>
      </Group>
      {plan.incomes.map((inc) => (
        <Box key={inc.id} px="sm" py={8} className="row-sep">
          <Grid columns={24} gap="xs" align="flex-start">
            <Grid.Col span={{ base: 24, md: 12 }}>
              <Group wrap="nowrap" align="flex-start" gap={8}>
                <Box style={{ flex: 1, minWidth: 0 }}>
                  <Textarea
                    variant="unstyled"
                    autosize
                    minRows={1}
                    size={size}
                    value={inc.name}
                    placeholder="Tên khoản thu"
                    aria-label="Tên khoản thu"
                    classNames={{ input: 'inline-edit item-name' }}
                    onChange={(e) => editIncome(inc.id, (i) => void (i.name = e.target.value.replace(/\n/g, ' ')))}
                  />
                  {inc.note && (
                    <Text size="xs" c="dimmed" pl={6}>
                      {inc.note}
                    </Text>
                  )}
                  <Text size="xs" c="dimmed" pl={6}>
                    Thành tiền: <b>{formatVND(lineTotal(inc))}</b>
                  </Text>
                </Box>
                <ActionIcon
                  variant="subtle"
                  color="gray"
                  mt={wide ? 2 : 4}
                  onClick={() => update((d) => void (d.incomes = d.incomes.filter((x) => x.id !== inc.id)))}
                  aria-label={`Xóa ${inc.name}`}
                >
                  <IconX size={16} />
                </ActionIcon>
              </Group>
            </Grid.Col>
            <Grid.Col span={{ base: 12, md: 6 }}>
              <Group gap={4} wrap="nowrap" align="flex-end">
                <MoneyInput
                  size={size}
                  label={label('Số lượng')}
                  aria-label="Số lượng"
                  value={inc.quantity}
                  onChange={(v) => editIncome(inc.id, (i) => void (i.quantity = v))}
                  style={{ flex: 1, minWidth: 0 }}
                />
                <TextInput
                  size={size}
                  w={wide ? 60 : 64}
                  label={label('Đơn vị')}
                  aria-label="Đơn vị"
                  placeholder="đv"
                  value={inc.unit ?? ''}
                  onChange={(e) => editIncome(inc.id, (i) => void (i.unit = e.target.value))}
                />
              </Group>
            </Grid.Col>
            <Grid.Col span={{ base: 12, md: 6 }}>
              <MoneyInput
                size={size}
                label={label('Mỗi đơn vị (₫)')}
                aria-label="Số tiền mỗi đơn vị"
                value={inc.unitPrice}
                onChange={(v) => editIncome(inc.id, (i) => void (i.unitPrice = v))}
              />
            </Grid.Col>
          </Grid>
        </Box>
      ))}
      <Box px="sm" py={8} className="row-sep">
        <Button
          variant="subtle"
          size="xs"
          color="green"
          leftSection={<IconPlus size={14} />}
          onClick={() => update((d) => void d.incomes.push({ id: uid(), name: '', quantity: 1, unitPrice: 0 }))}
        >
          Thêm khoản thu
        </Button>
      </Box>
    </Card>
  );
}
