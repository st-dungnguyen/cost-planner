import { useRef } from 'react';
import { ActionIcon, Button, Container, Group, Menu, NativeSelect, Text, ThemeIcon, Tooltip } from '@mantine/core';
import { IconDots, IconDownload, IconPlus, IconShare3, IconTrash, IconUpload } from '@tabler/icons-react';
import type { Plan } from '../types';
import { getTemplate } from '../templates';

interface Props {
  plans: Plan[];
  plan: Plan;
  onSelect: (id: string) => void;
  onNew: () => void;
  onShare: () => void;
  onExport: () => void;
  onImportFile: (file: File) => void;
  onDelete: () => void;
}

export function TopBar({ plans, plan, onSelect, onNew, onShare, onExport, onImportFile, onDelete }: Props) {
  // Kept outside the menu: the dropdown unmounts on click, which would drop the file picker's result.
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <Container size="xl" h="100%" px={{ base: 'sm', sm: 'md' }}>
      <Group h="100%" gap="sm" wrap="nowrap">
        <Group gap={8} wrap="nowrap" style={{ flex: 'none' }}>
          <ThemeIcon size={34} radius="md" color="brand" c="#ffe7a8" fw={700} aria-hidden>
            ₫
          </ThemeIcon>
          <Text fw={700} visibleFrom="md" style={{ whiteSpace: 'nowrap' }}>
            Sổ Chi Tiêu
          </Text>
        </Group>

        <NativeSelect
          aria-label="Chọn kế hoạch"
          value={plan.id}
          onChange={(e) => onSelect(e.target.value)}
          data={plans.map((p) => ({ value: p.id, label: `${getTemplate(p.templateId).icon} ${p.name || 'Chưa đặt tên'}` }))}
          style={{ flex: 1, minWidth: 0, maxWidth: 360 }}
          styles={{ input: { fontWeight: 600 } }}
        />

        <Group gap={6} wrap="nowrap" ml="auto" style={{ flex: 'none' }}>
          <Button variant="subtle" leftSection={<IconPlus size={16} />} onClick={onNew} visibleFrom="sm">
            Kế hoạch mới
          </Button>
          <Tooltip label="Kế hoạch mới">
            <ActionIcon variant="subtle" size="lg" onClick={onNew} hiddenFrom="sm" aria-label="Kế hoạch mới">
              <IconPlus size={18} />
            </ActionIcon>
          </Tooltip>
          <Button leftSection={<IconShare3 size={16} />} onClick={onShare} visibleFrom="xs">
            Chia sẻ
          </Button>
          <ActionIcon size="lg" onClick={onShare} hiddenFrom="xs" aria-label="Chia sẻ">
            <IconShare3 size={18} />
          </ActionIcon>
          <Menu position="bottom-end" width={250} shadow="md">
            <Menu.Target>
              <ActionIcon variant="subtle" color="gray" size="lg" aria-label="Tùy chọn khác">
                <IconDots size={18} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item leftSection={<IconDownload size={16} />} onClick={onExport}>
                Tải file sao lưu (.json)
              </Menu.Item>
              <Menu.Item leftSection={<IconUpload size={16} />} onClick={() => fileRef.current?.click()}>
                Mở file sao lưu…
              </Menu.Item>
              <Menu.Divider />
              <Menu.Item color="red" leftSection={<IconTrash size={16} />} onClick={onDelete}>
                Xóa kế hoạch này
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </Group>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportFile(f);
          e.target.value = '';
        }}
      />
    </Container>
  );
}
