import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Center, Group, Loader, Modal, QRCode, Stack, Text, Textarea } from '@mantine/core';
import { IconAlertTriangle, IconCheck, IconCopy, IconInfoCircle, IconShare } from '@tabler/icons-react';
import type { Plan } from '../types';
import { buildShareUrl, encodePlan } from '../lib/share';
import { copyText } from '../lib/clipboard';
import { computeTotals } from '../lib/plan';
import { formatShort } from '../lib/money';

interface Props {
  opened: boolean;
  plan: Plan;
  onClose: () => void;
}

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]', ''];

export function ShareDialog({ opened, plan, onClose }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [copy, setCopy] = useState<'idle' | 'done' | 'failed'>('idle');
  const textRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!opened) return;
    let alive = true;
    setUrl(null);
    setCopy('idle');
    encodePlan(plan).then((code) => alive && setUrl(buildShareUrl(code)));
    return () => {
      alive = false;
    };
  }, [opened, plan]);

  const isLocal = LOCAL_HOSTS.includes(location.hostname) || location.protocol === 'file:';
  const totals = computeTotals(plan);
  const canNativeShare = typeof navigator.share === 'function';

  const doCopy = async () => {
    if (!url) return;
    const ok = await copyText(url);
    setCopy(ok ? 'done' : 'failed');
    if (ok) window.setTimeout(() => setCopy((c) => (c === 'done' ? 'idle' : c)), 2500);
    else textRef.current?.select();
  };

  return (
    <Modal opened={opened} onClose={onClose} title={<Text fw={700}>Mở trên thiết bị khác</Text>} size="md">
      <Stack gap="sm">
        <Text size="sm">
          Toàn bộ kế hoạch “<b>{plan.name}</b>” ({plan.categories.length} hạng mục, tổng {formatShort(totals.estimated, true)}) được{' '}
          <b>nén ngay trong link</b> — không cần máy chủ hay tài khoản. Mở link hoặc quét mã trên máy kia rồi bấm <b>Lưu</b>.
        </Text>

        {isLocal && (
          <Alert color="yellow" variant="light" icon={<IconAlertTriangle size={18} />} p="sm">
            Bạn đang mở app ở <b>{location.host || 'file'}</b> nên máy khác không vào được link này. Hãy dùng bản online hoặc địa chỉ IP
            của máy trong cùng Wi‑Fi.
          </Alert>
        )}

        <Center py="xs">
          {url ? (
            <div className="qr-frame">
              <QRCode value={url} size={220} errorCorrectionLevel="M" aria-label="Mã QR chứa link chia sẻ" />
            </div>
          ) : (
            <Loader size="sm" />
          )}
        </Center>
        <Text size="xs" c="dimmed" ta="center" mt={-6}>
          Quét bằng camera điện thoại
        </Text>

        <Textarea
          ref={textRef}
          readOnly
          autosize
          minRows={2}
          maxRows={4}
          value={url ?? ''}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Link chia sẻ"
          styles={{ input: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12, wordBreak: 'break-all' } }}
          description={url ? `${url.length.toLocaleString('vi-VN')} ký tự` : 'Đang nén dữ liệu…'}
          inputWrapperOrder={['input', 'description']}
        />

        {copy === 'failed' && (
          <Alert color="red" variant="light" icon={<IconInfoCircle size={18} />} p="sm">
            Trình duyệt này chặn sao chép tự động. Link ở trên đã được bôi đen — hãy nhấn <b>Ctrl/⌘ + C</b>, hoặc trên điện thoại chạm giữ vào
            link và chọn <b>Sao chép</b>.
          </Alert>
        )}

        <Group justify="flex-end" gap="xs" mt="xs">
          {canNativeShare && url && (
            <Button variant="default" leftSection={<IconShare size={16} />} onClick={() => navigator.share({ title: plan.name, url }).catch(() => {})}>
              Gửi qua ứng dụng…
            </Button>
          )}
          <Button
            leftSection={copy === 'done' ? <IconCheck size={16} /> : <IconCopy size={16} />}
            color={copy === 'done' ? 'green' : undefined}
            onClick={doCopy}
            disabled={!url}
          >
            {copy === 'done' ? 'Đã sao chép' : 'Sao chép link'}
          </Button>
        </Group>
        <Text size="xs" c="dimmed">
          Link là bản chụp tại thời điểm tạo: thay đổi sau đó không tự đồng bộ — hãy gửi lại link mới khi cập nhật. Ai có link đều xem được
          nội dung kế hoạch.
        </Text>
      </Stack>
    </Modal>
  );
}
