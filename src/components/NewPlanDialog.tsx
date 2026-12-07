import { useState } from 'react';
import { Button, Group, Modal, Radio, SimpleGrid, Stack, Text, TextInput } from '@mantine/core';
import type { PlannerTemplate } from '../types';
import { DEFAULT_TEMPLATE_ID, TEMPLATES, getTemplate } from '../templates';

interface Props {
  opened: boolean;
  onClose: () => void;
  onCreate: (t: PlannerTemplate, name: string) => void;
}

export function NewPlanDialog({ opened, onClose, onCreate }: Props) {
  const [tid, setTid] = useState(DEFAULT_TEMPLATE_ID);
  const [name, setName] = useState('');
  const chosen = getTemplate(tid);

  return (
    <Modal opened={opened} onClose={onClose} title={<Text fw={700}>Tạo kế hoạch chi tiêu mới</Text>} size="xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onCreate(chosen, name);
          setName('');
        }}
      >
        <Text size="sm" c="dimmed">
          Chọn một mẫu để bắt đầu — mọi hạng mục, sự kiện và hoạt động đều sửa được sau.
        </Text>
        <Radio.Group value={tid} onChange={setTid} mt="md" aria-label="Mẫu kế hoạch">
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
            {TEMPLATES.map((t) => {
              const items = t.categories.reduce((s, c) => s + c.items.length, 0);
              return (
                <Radio.Card key={t.id} value={t.id} radius="lg" p="md" className="tpl-card" style={{ '--tpl': t.theme.accent } as React.CSSProperties}>
                  <Group wrap="nowrap" align="flex-start" gap="sm">
                    <Radio.Indicator color={t.theme.accent} mt={4} />
                    <Stack gap={2}>
                      <Text fz={26} lh={1.1} aria-hidden>
                        {t.icon}
                      </Text>
                      <Text fw={700}>{t.name}</Text>
                      <Text size="sm" c="dimmed">
                        {t.description}
                      </Text>
                      <Text size="xs" c="dimmed" mt={4}>
                        {t.categories.length} hạng mục · {items} khoản · {t.events.length} sự kiện
                      </Text>
                    </Stack>
                  </Group>
                </Radio.Card>
              );
            })}
          </SimpleGrid>
        </Radio.Group>
        <TextInput mt="md" label="Tên kế hoạch" value={name} placeholder={chosen.defaultName} onChange={(e) => setName(e.target.value)} />
        <Group justify="flex-end" mt="lg">
          <Button variant="default" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" color={chosen.theme.accent}>
            Tạo kế hoạch
          </Button>
        </Group>
      </form>
    </Modal>
  );
}
