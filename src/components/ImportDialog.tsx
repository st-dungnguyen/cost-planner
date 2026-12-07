import { Alert, Button, Group, Modal, Paper, SimpleGrid, Stack, Text } from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';
import type { Plan } from '../types';
import { computeTotals } from '../lib/plan';
import { formatShort } from '../lib/money';
import { formatDateVi } from '../lib/dates';
import { getTemplate } from '../templates';

interface Props {
  incoming: Plan | null;
  exists: boolean;
  onSaveNew: () => void;
  onOverwrite: () => void;
  onDismiss: () => void;
}

/** Shown when a share link or backup file is opened: what is in it, and where to put it. */
export function ImportDialog({ incoming, exists, onSaveNew, onOverwrite, onDismiss }: Props) {
  const t = incoming ? computeTotals(incoming) : null;
  const tpl = incoming ? getTemplate(incoming.templateId) : null;
  const primary = incoming?.events.find((e) => e.id === incoming.primaryEventId);

  return (
    <Modal opened={!!incoming} onClose={onDismiss} title={<Text fw={700}>📩 Bạn nhận được một kế hoạch</Text>} size="md">
      {incoming && t && tpl && (
        <Stack gap="sm">
          <Paper withBorder p="md">
            <Text size="xs" c="dimmed">
              {tpl.icon} {tpl.name}
            </Text>
            <Text fw={700} size="lg">
              {incoming.name}
            </Text>
            {incoming.subtitle && (
              <Text size="sm" c="dimmed" fs="italic">
                {incoming.subtitle}
              </Text>
            )}
            <SimpleGrid cols={3} spacing="xs" mt="sm">
              <Stat label="Tổng chi" value={formatShort(t.estimated, true)} />
              <Stat label="Khoản chi" value={`${t.includedCount}`} />
              <Stat label="Sự kiện" value={`${incoming.events.length}`} />
            </SimpleGrid>
            {primary?.date && (
              <Text size="sm" mt="sm">
                {primary.icon} {primary.name}: <b>{formatDateVi(primary.date)}</b>
              </Text>
            )}
          </Paper>

          {exists && (
            <Alert variant="light" icon={<IconInfoCircle size={18} />} p="sm">
              Máy này đã có kế hoạch này. Bạn có thể cập nhật bản đang có hoặc giữ cả hai.
            </Alert>
          )}

          <Group justify="flex-end" gap="xs" mt="xs">
            <Button variant="subtle" color="gray" onClick={onDismiss}>
              Bỏ qua
            </Button>
            {exists ? (
              <>
                <Button variant="default" onClick={onSaveNew}>
                  Lưu thành bản mới
                </Button>
                <Button onClick={onOverwrite}>Cập nhật bản trên máy</Button>
              </>
            ) : (
              <Button onClick={onSaveNew}>Lưu vào máy này</Button>
            )}
          </Group>
        </Stack>
      )}
    </Modal>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text fw={700}>{value}</Text>
    </div>
  );
}
