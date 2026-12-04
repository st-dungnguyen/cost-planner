import type { PlannerTemplate } from '../types';

/**
 * Đám cưới kiểu Việt: dạm ngõ → ăn hỏi → vu quy / thành hôn → tiệc cưới → lại mặt.
 * Giá tham khảo mức trung bình ở thành phố lớn (2026), người dùng tự chỉnh.
 */
export const weddingTemplate: PlannerTemplate = {
  id: 'wedding',
  name: 'Đám cưới',
  icon: '💍',
  description: 'Đủ các lễ dạm ngõ, ăn hỏi, vu quy, thành hôn, tiệc cưới, lại mặt — chia theo nhà trai, nhà gái.',
  theme: {
    accent: '#b71c2c',
    accentDeep: '#7a0f1b',
    accentSoft: '#fbe9e7',
    gold: '#c9a24a',
    bg: '#faf4ec',
    motif: '囍',
  },
  defaultName: 'Đám cưới của chúng mình',
  defaultSubtitle: 'Chú rể ♥ Cô dâu',
  labels: {
    incomeTitle: 'Dự thu tiền mừng',
    incomeHint: 'Ước tính tiền mừng để biết hai bạn cần tự chuẩn bị bao nhiêu.',
    payerTitle: 'Bên chi',
  },
  budget: 450_000_000,
  payers: [
    { id: 'groom', name: 'Nhà trai' },
    { id: 'bride', name: 'Nhà gái' },
    { id: 'couple', name: 'Hai bạn' },
  ],
  categories: [
    {
      name: 'Lễ dạm ngõ',
      icon: '🍵',
      items: [
        { name: 'Lễ vật dạm ngõ (trầu cau, chè, rượu, bánh)', unitPrice: 2_500_000, payer: 'groom' },
        { name: 'Phong bì thắp hương gia tiên', unitPrice: 1_000_000, payer: 'groom' },
        { name: 'Tiếp đón: nước trà, bánh kẹo, hoa quả', unitPrice: 1_500_000, payer: 'bride' },
      ],
    },
    {
      name: 'Lễ ăn hỏi',
      icon: '🎁',
      items: [
        { name: 'Tráp ăn hỏi trọn gói', quantity: 7, unit: 'tráp', unitPrice: 1_000_000, payer: 'groom', note: 'Thường 5, 7 hoặc 9 tráp (số lẻ)' },
        { name: 'Tiền lễ đen (nạp tài)', unitPrice: 10_000_000, payer: 'groom' },
        { name: 'Thuê trang phục đội bê tráp', unitPrice: 2_000_000, payer: 'groom' },
        { name: 'Lì xì đội bê tráp', quantity: 14, unit: 'người', unitPrice: 200_000, payer: 'couple', note: 'Nhà gái lì xì đội nam, nhà trai lì xì đội nữ' },
        { name: 'Rạp, cổng hoa, bàn ghế lễ ăn hỏi', unitPrice: 6_000_000, payer: 'bride' },
        { name: 'Cỗ / tiệc ngọt đón nhà trai', unitPrice: 5_000_000, payer: 'bride' },
      ],
    },
    {
      name: 'Lễ vu quy & thành hôn',
      icon: '🏮',
      items: [
        { name: 'Rạp cưới, cổng hoa nhà gái', unitPrice: 10_000_000, payer: 'bride' },
        { name: 'Rạp cưới, cổng hoa nhà trai', unitPrice: 10_000_000, payer: 'groom' },
        { name: 'Cỗ tiếp khách tại nhà gái', quantity: 10, unit: 'mâm', unitPrice: 1_500_000, payer: 'bride' },
        { name: 'Cỗ tiếp khách tại nhà trai', quantity: 10, unit: 'mâm', unitPrice: 1_500_000, payer: 'groom' },
        { name: 'Lễ vật rước dâu (trầu cau, rượu, nhang đèn)', unitPrice: 2_000_000, payer: 'groom' },
        { name: 'Trang trí phòng tân hôn', unitPrice: 3_000_000, payer: 'groom' },
      ],
    },
    {
      name: 'Tiệc cưới',
      icon: '🥂',
      items: [
        { name: 'Tiệc nhà hàng', quantity: 30, unit: 'bàn', unitPrice: 4_500_000, payer: 'couple', note: 'Bàn 10 người, nên đặt dư 5–10%' },
        { name: 'Bia, nước ngọt', quantity: 30, unit: 'bàn', unitPrice: 700_000, payer: 'couple' },
        { name: 'Phí phục vụ & VAT', unitPrice: 12_000_000, payer: 'couple' },
        { name: 'Trang trí sảnh, backdrop, hoa bàn', unitPrice: 12_000_000, payer: 'couple' },
        { name: 'MC, ca sĩ, ban nhạc', unitPrice: 6_000_000, payer: 'couple' },
        { name: 'Bánh cưới, tháp ly, champagne', unitPrice: 2_500_000, payer: 'couple' },
      ],
    },
    {
      name: 'Trang phục & làm đẹp',
      icon: '👗',
      items: [
        { name: 'Váy cưới (thuê / may)', unitPrice: 8_000_000, payer: 'couple' },
        { name: 'Vest chú rể', unitPrice: 5_000_000, payer: 'couple' },
        { name: 'Áo dài cô dâu, chú rể (lễ gia tiên)', unitPrice: 4_000_000, payer: 'couple' },
        { name: 'Trang điểm cô dâu', quantity: 2, unit: 'lần', unitPrice: 2_500_000, payer: 'couple', note: 'Ăn hỏi + ngày cưới' },
        { name: 'Giày, phụ kiện, hoa cầm tay', unitPrice: 2_500_000, payer: 'couple' },
        { name: 'Áo dài bố mẹ hai bên', quantity: 4, unit: 'bộ', unitPrice: 1_200_000, payer: 'couple' },
      ],
    },
    {
      name: 'Chụp ảnh & quay phim',
      icon: '📸',
      items: [
        { name: 'Album ảnh cưới (pre-wedding)', unitPrice: 15_000_000, payer: 'couple' },
        { name: 'Chụp phóng sự ngày cưới', unitPrice: 6_000_000, payer: 'couple' },
        { name: 'Quay phim phóng sự, highlight', unitPrice: 8_000_000, payer: 'couple' },
        { name: 'In ảnh cổng, ảnh để bàn', unitPrice: 1_500_000, payer: 'couple' },
      ],
    },
    {
      name: 'Nhẫn cưới & trang sức',
      icon: '💍',
      items: [
        { name: 'Nhẫn cưới (1 đôi)', unitPrice: 10_000_000, payer: 'couple' },
        { name: 'Nhẫn cầu hôn', unitPrice: 15_000_000, payer: 'couple', included: false, note: 'Bỏ chọn nếu đã cầu hôn xong' },
        { name: 'Trang sức cô dâu (kiềng, bông tai, lắc)', unitPrice: 20_000_000, payer: 'groom', note: 'Mẹ chồng thường trao trong lễ thành hôn' },
      ],
    },
    {
      name: 'Thiệp mời & quà',
      icon: '💌',
      items: [
        { name: 'Thiệp cưới in', quantity: 350, unit: 'thiệp', unitPrice: 5_000, payer: 'couple' },
        { name: 'Thiệp / website cưới online', unitPrice: 500_000, payer: 'couple' },
        { name: 'Quà cảm ơn khách', quantity: 300, unit: 'phần', unitPrice: 10_000, payer: 'couple', included: false },
      ],
    },
    {
      name: 'Xe cưới & đi lại',
      icon: '🚗',
      items: [
        { name: 'Xe hoa rước dâu', unitPrice: 3_000_000, payer: 'groom' },
        { name: 'Xe đưa đón họ hàng (29–45 chỗ)', quantity: 2, unit: 'xe', unitPrice: 3_500_000, payer: 'groom' },
        { name: 'Đi lại, lưu trú cho họ hàng ở xa', unitPrice: 5_000_000, payer: 'couple' },
      ],
    },
    {
      name: 'Phong bì & lì xì',
      icon: '🧧',
      items: [
        { name: 'Lì xì phù dâu, phù rể', quantity: 4, unit: 'người', unitPrice: 500_000, payer: 'couple' },
        { name: 'Phong bì cảm ơn MC, tài xế, thợ', unitPrice: 2_000_000, payer: 'couple' },
        { name: 'Lễ nhà thờ họ, gia tiên', unitPrice: 1_000_000, payer: 'groom' },
      ],
    },
    {
      name: 'Tuần trăng mật',
      icon: '✈️',
      items: [
        { name: 'Vé máy bay', quantity: 2, unit: 'vé', unitPrice: 3_500_000, payer: 'couple' },
        { name: 'Khách sạn / resort', quantity: 4, unit: 'đêm', unitPrice: 2_500_000, payer: 'couple' },
        { name: 'Ăn uống, vui chơi', unitPrice: 6_000_000, payer: 'couple' },
      ],
    },
    {
      name: 'Dự phòng phát sinh',
      icon: '🛟',
      items: [{ name: 'Chi phí phát sinh', unitPrice: 20_000_000, payer: 'couple', note: 'Nên để 5–10% tổng ngân sách' }],
    },
  ],
  events: [
    { key: 'dam-ngo', name: 'Lễ dạm ngõ', icon: '🍵', hint: 'Nhà trai sang thưa chuyện, thường trước cưới 2–3 tháng' },
    { key: 'chup-anh', name: 'Chụp ảnh cưới', icon: '📸', hint: 'Nên chụp trước cưới 1–2 tháng để kịp in ảnh' },
    { key: 'an-hoi', name: 'Lễ ăn hỏi', icon: '🎁', hint: 'Lễ đính hôn, thường trước cưới vài ngày đến 1 tháng' },
    { key: 'vu-quy', name: 'Lễ vu quy (nhà gái)', icon: '🏮', hint: 'Lễ xuất giá tại nhà gái' },
    { key: 'thanh-hon', name: 'Lễ thành hôn (rước dâu)', icon: '💒', hint: 'Nhà trai đón dâu về làm lễ gia tiên' },
    { key: 'tiec-cuoi', name: 'Tiệc cưới', icon: '🥂', hint: 'Tiệc đãi khách tại nhà hàng hoặc tại nhà' },
    { key: 'lai-mat', name: 'Lễ lại mặt', icon: '🏡', hint: 'Vợ chồng về thăm nhà gái 2–4 ngày sau cưới' },
  ],
  primaryEventKey: 'tiec-cuoi',
  activities: [
    { title: 'Xem tuổi, chọn ngày lành tháng tốt', offsetDays: 180 },
    { title: 'Thống nhất ngân sách & phân chia chi phí hai bên', offsetDays: 170 },
    { title: 'Lên danh sách khách mời sơ bộ', offsetDays: 150 },
    { title: 'Khảo sát & đặt cọc nhà hàng', offsetDays: 150, event: 'tiec-cuoi' },
    { title: 'Đặt lịch chụp ảnh cưới', offsetDays: 120, event: 'chup-anh' },
    { title: 'Chọn & đặt nhẫn cưới', offsetDays: 90 },
    { title: 'Khám sức khỏe tiền hôn nhân, đăng ký kết hôn', offsetDays: 60 },
    { title: 'Đặt tráp ăn hỏi, đội bê tráp', offsetDays: 45, event: 'an-hoi' },
    { title: 'Thuê / may váy cưới, áo dài, vest', offsetDays: 45 },
    { title: 'Đặt MC, ban nhạc, trang trí', offsetDays: 45, event: 'tiec-cuoi' },
    { title: 'In thiệp cưới', offsetDays: 35 },
    { title: 'Gửi thiệp mời (trước 2–3 tuần)', offsetDays: 21 },
    { title: 'Đặt xe hoa, xe đưa đón họ hàng', offsetDays: 21, event: 'thanh-hon' },
    { title: 'Chốt số bàn với nhà hàng', offsetDays: 7, event: 'tiec-cuoi' },
    { title: 'Chuẩn bị phong bì, lì xì', offsetDays: 3 },
    { title: 'Tổng duyệt chương trình lễ', offsetDays: 1 },
  ],
  incomes: [
    { name: 'Tiền mừng cưới (ước tính)', quantity: 300, unit: 'khách', unitPrice: 500_000, note: 'Số khách × mức mừng trung bình' },
    { name: 'Gia đình hỗ trợ', unitPrice: 0 },
  ],
};
