import type { CSSProperties, ReactNode } from 'react';
import {
  DndContext,
  KeyboardSensor,
  MeasuringStrategy,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { CSS } from '@dnd-kit/utilities';
import { ActionIcon, type MantineSpacing } from '@mantine/core';
import { IconGripVertical } from '@tabler/icons-react';

// closestCenter is not used: a tall expanded category's centre is far below its header, so swaps would trigger far too late.
export const closestVerticalSpan: CollisionDetection = ({ collisionRect, droppableRects, droppableContainers, pointerCoordinates }) => {
  const y = pointerCoordinates ? pointerCoordinates.y : collisionRect.top + collisionRect.height / 2;
  const hits = [];
  for (const droppableContainer of droppableContainers) {
    const rect = droppableRects.get(droppableContainer.id);
    if (!rect) continue;
    const value = Math.max(rect.top - y, 0, y - (rect.top + rect.height));
    hits.push({ id: droppableContainer.id, data: { droppableContainer, value } });
  }
  return hits.sort((a, b) => a.data.value - b.data.value);
};

interface ListProps {
  ids: string[];
  /** Names an entry for screen readers. */
  label: (id: string) => string;
  onMove: (activeId: string, overId: string) => void;
  children: ReactNode;
}

export function SortableList({ ids, label, onMove, children }: ListProps) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const pos = (id: string | number) => ids.indexOf(String(id)) + 1;
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Đã nhấc ${label(String(active.id))}.`,
    onDragOver: ({ active, over }) =>
      over ? `${label(String(active.id))} đang ở vị trí ${pos(over.id)} trên ${ids.length}.` : undefined,
    onDragEnd: ({ active, over }) => `Đã thả ${label(String(active.id))} ở vị trí ${pos(over?.id ?? active.id)}.`,
    onDragCancel: ({ active }) => `Đã hủy, ${label(String(active.id))} về chỗ cũ.`,
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && over.id !== active.id) onMove(String(active.id), String(over.id));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestVerticalSpan}
      modifiers={[restrictToVerticalAxis]}
      // The dragged card collapses to its header, so the others must be re-measured.
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragEnd={onDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: 'Nhấn Space hoặc Enter để nhấc lên. Dùng phím mũi tên lên/xuống để di chuyển, Space để thả, Esc để hủy.',
        },
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

export function useSortableRow(id: string) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, attributes: { roleDescription: 'mục sắp xếp được' } });
  const style: CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    ...(isDragging ? { position: 'relative', zIndex: 2 } : null),
  };
  const handleProps: Record<string, unknown> = { ...attributes, ...listeners, ref: setActivatorNodeRef };
  return { setNodeRef, style, handleProps, isDragging };
}

interface HandleProps {
  handleProps: Record<string, unknown>;
  label: string;
  mt?: MantineSpacing;
}

export function DragHandle({ handleProps, label, mt }: HandleProps) {
  return (
    <ActionIcon
      variant="subtle"
      color="gray"
      mt={mt}
      style={{ cursor: 'grab', touchAction: 'manipulation' }}
      {...handleProps}
      aria-label={`Kéo để sắp xếp ${label}`}
    >
      <IconGripVertical size={16} />
    </ActionIcon>
  );
}
