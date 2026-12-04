import type { PlannerTemplate } from '../types';

export const blankTemplate: PlannerTemplate = {
  id: 'blank',
  name: 'Kế hoạch trống',
  icon: '📝',
  description: 'Tự tạo hạng mục, sự kiện và việc cần làm cho bất kỳ dịp nào.',
  theme: {
    accent: '#3a4a6b',
    accentDeep: '#232f48',
    accentSoft: '#e9edf5',
    gold: '#b9975b',
    bg: '#f5f5f2',
    motif: '₫',
  },
  defaultName: 'Kế hoạch chi tiêu',
  labels: {
    incomeTitle: 'Khoản thu dự kiến',
    incomeHint: 'Các khoản thu bù lại chi phí (nếu có).',
    payerTitle: 'Bên chi',
  },
  payers: [],
  categories: [{ name: 'Chi phí chung', icon: '📦', items: [] }],
  events: [{ key: 'main', name: 'Sự kiện chính', icon: '📅' }],
  primaryEventKey: 'main',
  activities: [],
  incomes: [],
};
