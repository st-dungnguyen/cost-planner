import type { PlannerTemplate } from '../types';

/** Ví dụ template thứ hai: tân gia / nhập trạch. Không chia "bên chi". */
export const housewarmingTemplate: PlannerTemplate = {
  id: 'housewarming',
  name: 'Tân gia',
  icon: '🏠',
  description: 'Chuyển nhà, lễ cúng nhập trạch và tiệc tân gia.',
  theme: {
    accent: '#2f7d4f',
    accentDeep: '#1b5034',
    accentSoft: '#e6f2ea',
    gold: '#c9a24a',
    bg: '#f4f6f0',
    motif: '福',
  },
  defaultName: 'Tân gia nhà mới',
  defaultSubtitle: 'An cư lạc nghiệp',
  labels: {
    incomeTitle: 'Dự thu tiền mừng',
    incomeHint: 'Tiền mừng tân gia dự kiến.',
    payerTitle: 'Bên chi',
  },
  budget: 0,
  payers: [],
  categories: [
    {
      name: 'Lễ cúng nhập trạch',
      icon: '🪔',
      items: [
        { name: 'Mâm cúng nhập trạch', unitPrice: 2_000_000 },
        { name: 'Xem ngày, giờ tốt', unitPrice: 500_000 },
        { name: 'Hoa, trái cây, nhang đèn', unitPrice: 700_000 },
      ],
    },
    {
      name: 'Tiệc tân gia',
      icon: '🍲',
      items: [
        { name: 'Đồ ăn', quantity: 5, unit: 'mâm', unitPrice: 1_500_000 },
        { name: 'Đồ uống', unitPrice: 1_500_000 },
        { name: 'Thuê bàn ghế, bát đĩa', unitPrice: 1_000_000 },
      ],
    },
    {
      name: 'Nội thất & vật dụng',
      icon: '🛋️',
      items: [
        { name: 'Bàn thờ & đồ thờ', unitPrice: 8_000_000 },
        { name: 'Rèm cửa', unitPrice: 5_000_000 },
        { name: 'Đồ gia dụng', unitPrice: 10_000_000 },
      ],
    },
    {
      name: 'Chuyển nhà',
      icon: '🚚',
      items: [
        { name: 'Thuê xe chuyển nhà', unitPrice: 2_000_000 },
        { name: 'Dọn dẹp, vệ sinh', unitPrice: 1_000_000 },
      ],
    },
  ],
  events: [
    { key: 'nhap-trach', name: 'Ngày nhập trạch', icon: '🏠', hint: 'Chọn ngày giờ hợp tuổi gia chủ' },
    { key: 'tiec', name: 'Tiệc tân gia', icon: '🎉' },
  ],
  primaryEventKey: 'nhap-trach',
  activities: [
    { title: 'Xem ngày nhập trạch', offsetDays: 30 },
    { title: 'Mời khách dự tân gia', offsetDays: 10 },
    { title: 'Dọn dẹp nhà mới', offsetDays: 7 },
    { title: 'Chuyển đồ', offsetDays: 3 },
  ],
  incomes: [{ name: 'Tiền mừng tân gia', quantity: 30, unit: 'khách', unitPrice: 300_000 }],
};
