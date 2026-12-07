# Kéo-thả để sắp xếp hạng mục và khoản chi

_Thiết kế ngắn, đã được duyệt ngày 2026-12-07._

## Mục đích

Hiện tại hạng mục và khoản chi ở tab Ngân sách giữ nguyên thứ tự lúc tạo, cái mới luôn nằm cuối, và không có cách nào để di chuyển chúng. Người dùng muốn **kéo một hạng mục vừa thêm để chèn vào giữa các hạng mục khác**.

## Mục tiêu

- Kéo-thả để đổi thứ tự **hạng mục** trong tab Ngân sách.
- Kéo-thả để đổi thứ tự **khoản chi trong cùng một hạng mục**. Đây là đề xuất của mình, người dùng đã đồng ý.
- Thứ tự mới được lưu ngay (localStorage) và đi theo link chia sẻ. Thứ tự chính là thứ tự trong mảng, nên `pack`/`unpack` giữ được mà không cần sửa.
- Dùng được bằng chuột, cảm ứng và bàn phím.

## Không làm

- Kéo một khoản chi sang hạng mục khác.
- Sắp xếp sự kiện, khoản thu. Việc cần làm vốn đã tự xếp theo hạn.
- Sắp xếp tự động theo tiêu chí (số tiền, đã trả…).

## Phản mục tiêu

- Kéo-thả không được làm hỏng thao tác cuộn trang trên điện thoại, cũng không cướp thao tác chọn chữ hoặc gõ trong các ô nhập.

## Các cách đã cân nhắc

| Cách | Đánh đổi | |
|---|---|---|
| **Kéo-thả bằng tay nắm (@dnd-kit)** | Thêm một thư viện nhỏ (khoảng 15 KB nén); khớp đúng điều người dùng mô tả; có sẵn hỗ trợ cảm ứng và bàn phím | **Đã chọn** |
| Nút ↑/↓ | Không cần thư viện, nhưng đưa mục cuối lên giữa danh sách 12 mục phải bấm cả chục lần | Loại |
| Nút "Chèn hạng mục vào đây" | Chỉ giúp lúc thêm mới, không sắp lại được những mục đã có | Loại |

Chọn @dnd-kit (`@dnd-kit/core` + `@dnd-kit/sortable`), không chọn `@hello-pangea/dnd`, vì @dnd-kit nhẹ hơn và hỗ trợ tay nắm, cảm ứng có độ trễ và bàn phím một cách rõ ràng. Cả hai đều hỗ trợ React 19. _(Đây là quyết định của mình.)_

## Thiết kế

- **Tay nắm** ⋮⋮ (`IconGripVertical`) nằm đầu thanh tiêu đề hạng mục, trước nút mở/thu gọn, và đầu mỗi dòng khoản chi, trước checkbox. Chỉ tay nắm khởi động được thao tác kéo.
- **Trong lúc kéo:**
  - Các mục khác dạt ra chừa chỗ, thả tay là xong. Khi thả, chạy `arrayMove` bên trong `update()` của store.
  - Hạng mục đang kéo chỉ hiện thanh tiêu đề: phần thân tạm ẩn, để kéo qua những mục dài cho dễ.
- **Cảm ứng:** giữ tay nắm khoảng 200 ms (dung sai 5 px) mới bắt đầu kéo; chạm rồi vuốt ngay thì vẫn là cuộn trang.
- **Chuột:** kéo sau khi di chuyển 4 px, để một cú bấm nhầm không thành kéo.
- **Bàn phím:**
  - Tab tới tay nắm, Space hoặc Enter để nhấc, ↑/↓ để di chuyển, Space để thả, Esc để hủy.
  - Lời đọc cho trình đọc màn hình viết bằng tiếng Việt.
- Chỉ cho kéo theo chiều dọc, và không kéo ra ngoài danh sách.

## Để lại cho người làm

- Chi tiết hiển thị bóng mờ khi kéo (DragOverlay hay transform trực tiếp).
- Cách tách component sortable trong `BudgetView.tsx`.
