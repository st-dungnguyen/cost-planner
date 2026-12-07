# Sổ Chi Tiêu — planner chi tiêu (mặc định: đám cưới kiểu Việt)

Single-page app (Vite + React + TypeScript, giao diện dùng [Mantine](https://mantine.dev) v9).
Không backend, không tài khoản: dữ liệu nằm trong `localStorage` của trình duyệt.

**Bản chạy online:** https://st-dungnguyen.github.io/cost-planner/ — tự deploy lên GitHub Pages mỗi lần
push vào `main` (`.github/workflows/deploy.yml`: test → build → publish).

## Chạy

```bash
npm install
npm run dev          # http://localhost:5173 (preview trong Claude dùng cổng 5174)
npm run dev -- --host  # mở được từ điện thoại trong cùng Wi-Fi
npm test             # unit test (tiền tệ, âm lịch, tổng, link chia sẻ)
npm run build        # bản tĩnh trong dist/, host ở đâu cũng được (base: './')
```

## Tính năng

- **Ngân sách**: 12 hạng mục / 47 khoản chi đám cưới có sẵn (dạm ngõ, ăn hỏi, vu quy & thành hôn,
  tiệc cưới, trang phục, ảnh, nhẫn, thiệp, xe, lì xì, trăng mật, dự phòng). Thêm / xóa hạng mục và
  khoản chi; bỏ tick để *loại ra* mà không mất dữ liệu; `số lượng × đơn giá`; bên chi
  (nhà trai / nhà gái / hai bạn); đã chi / đặt cọc. Ô tiền hiểu cách gõ tắt `500k`, `5tr`, `1,2 tỷ`.
  Kéo ⋮⋮ để sắp xếp lại hạng mục và khoản chi.
- **Tổng quan**: tổng cần chuẩn bị, ngân sách & mức vượt/dư, đã chi, còn phải chi, tỷ lệ theo bên chi,
  theo hạng mục, dự thu tiền mừng và số tiền cần tự chuẩn bị.
- **Sự kiện**: nhập ngày giờ cho từng lễ → đếm ngược, thứ trong tuần, **ngày âm lịch** (can chi).
  Chọn ★ sự kiện chính để đếm ngược ở đầu trang.
- **Hoạt động**: checklist việc cần làm, ngày gợi ý tính ngược từ sự kiện chính, cảnh báo trễ hạn,
  chi phí riêng cộng vào tổng.
- **Nhiều kế hoạch**: tạo từ mẫu Đám cưới / Tân gia / Trống; chuyển qua lại trên thanh trên cùng.
- **Chia sẻ sang thiết bị khác không cần server**: “Chia sẻ” nén cả kế hoạch vào link
  (`#p=2.…`) kèm QR. Người nhận mở link → hộp thoại “Bạn nhận được một kế hoạch” → “Lưu vào máy này”.
  Phần sau dấu `#` không bao giờ được gửi lên máy chủ. Link là bản chụp, không tự đồng bộ.
  Ngoài ra có sao lưu / mở file `.json`.
  - Nén bằng deflate (thư viện `fflate`, không phụ thuộc trình duyệt) **kèm từ điển cố định** dựng từ
    các mẫu có sẵn (`src/lib/share-dict.ts`): kế hoạch chưa sửa chỉ ~150 ký tự, sửa cả 45 khoản
    ~470 ký tự → không bị app chat cắt, QR thưa dễ quét. **Đừng sửa / tạo lại file từ điển**: link đã
    gửi sẽ không mở được; muốn đổi thì thêm định dạng mới (`3.`). Link đời đầu (không có `2.`) vẫn mở được.
  - “Sao chép link” có đường dự phòng `execCommand('copy')` cho nơi chặn Clipboard API
    (địa chỉ `http://` trong LAN, trình duyệt trong Zalo/Messenger…); nếu vẫn không được thì báo rõ
    và bôi đen sẵn link để người dùng tự sao chép.

> Để link mở được trên máy khác, app phải ở một địa chỉ mà máy đó truy cập được: deploy `dist/`
> lên hosting tĩnh (GitHub Pages, Netlify, Vercel, Cloudflare Pages…) hoặc dùng `--host` trong LAN.

## Thêm loại planner mới

1. Tạo `src/templates/<ten>.ts` export một `PlannerTemplate` (xem `wedding.ts`, `housewarming.ts`):
   theme màu, hạng mục + khoản chi mẫu, bên chi (có thể để `[]`), sự kiện, hoạt động gợi ý
   (`offsetDays` = số ngày trước sự kiện chính), khoản thu.
2. Thêm vào mảng `TEMPLATES` trong `src/templates/index.ts`.

Không cần sửa UI: mọi màn hình đọc từ template/plan.

## Cấu trúc

```
src/
  types.ts            Plan (dữ liệu người dùng) & PlannerTemplate (mẫu)
  templates/          wedding (mặc định), housewarming, blank, registry
  lib/plan.ts         tạo plan từ template, tính tổng, validate dữ liệu
  lib/share.ts        nén/giải nén plan ↔ link (share-dict.ts: từ điển nén cố định)
  lib/clipboard.ts    sao chép có đường dự phòng
  lib/storage.ts      localStorage
  lib/lunar.ts        dương → âm lịch (thuật toán Hồ Ngọc Đức)
  lib/money.ts        định dạng & parse VND
  store.ts            state + lưu tự động + đồng bộ giữa các tab
  theme.ts            theme Mantine theo màu của từng mẫu
  components/         Hero, BudgetView, EventsView, ActivitiesView, SummaryPanel, MoneyInput, các dialog…
  styles.css          chỉ phần Mantine không có: hero, ô sửa trực tiếp, chi tiết dòng
```
