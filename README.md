# EduZota — Nền tảng tạo đề, giao bài & chấm thi thông minh

Ứng dụng web tương tự **Azota.vn**, viết bằng HTML/CSS/JavaScript thuần (Vanilla ES Modules, không cần bước build phức tạp), tối ưu tiếng Việt với font **Be Vietnam Pro** & **JetBrains Mono**.

## Tính năng chính

### Chế độ Giáo viên
- **Tổng quan**: Thống kê đề thi, học sinh, bài tự luận chờ chấm, điểm trung bình và lối tắt thao tác nhanh.
- **Tạo đề nhanh từ văn bản (Smart Parser)**: Dán đề trực tiếp từ Word/Docs, tự động tách câu theo thời gian thực:
  - Trắc nghiệm 4 lựa chọn (`A. B. C. D.`, đánh dấu `*` trước đáp án đúng hoặc ghi bảng `ĐÁP ÁN:` cuối đề).
  - Đúng / Sai 4 mệnh đề (`[Đ/S]`, chuẩn cấu trúc THPT 2025, tự tính điểm bậc thang 10%/25%/50%/100%).
  - Trả lời ngắn (`[TLN]`, tự chấm chính xác).
  - Tự luận (`[TL]`, kèm thang điểm/rubric).
  - Tự động tách `Lời giải:` / `Giải thích:`.
- **Soạn thảo trực quan**: Chỉnh sửa câu hỏi, đổi đáp án đúng, sắp xếp lên/xuống, lưu vào Kho câu hỏi.
- **Đề thi & Bài tập**: Tìm kiếm không dấu, lọc theo trạng thái/loại, sao chép mã đề, nhân bản, chuyển nháp/xuất bản, **xem trước & in đề chuẩn A4 / PDF** (có tùy chọn kèm đáp án giáo viên).
- **Lớp học & Học sinh**: Tạo lớp, dán danh sách học sinh hàng loạt (`Họ tên - Mã HS`), xem lịch sử và điểm trung bình từng học sinh.
- **Chấm bài & Thống kê điểm**:
  - Biểu đồ phổ điểm SVG & tỷ lệ làm đúng từng câu hỏi.
  - **Chấm tự luận đóng dấu (Stamp Grading)** trực tiếp lên ảnh chụp bài làm viết tay (`✓` Đúng, `✕` Sai, `!` Lưu ý).
  - Nhập điểm nhanh, mẫu lời phê, tự động cộng điểm trắc nghiệm + tự luận về thang điểm 10.
  - **Xuất bảng điểm CSV tương thích Microsoft Excel** (UTF-8 BOM giữ nguyên dấu tiếng Việt).
- **Kho câu hỏi**: Lưu trữ câu hỏi theo môn học & độ khó, tick chọn nhiều câu để ráp thành đề thi mới.

### Chế độ Học sinh
- **Nhập mã đề nhanh** (mã mẫu có sẵn: `TOAN12`, `ENG15P`, `LY11DC`).
- **Phòng thi tối giản, tập trung**: Đồng hồ đếm ngược (đổi màu cảnh báo khi sắp hết giờ), chế độ xem *Tất cả câu hỏi* / *Từng câu một*, tăng giảm cỡ chữ (`A-`/`A+`).
- **Phiếu trả lời thông minh**: Nhảy nhanh đến từng câu, đánh dấu câu cần xem lại, tự động lưu nháp vào `localStorage`.
- **Hỗ trợ ảnh bài làm tự luận**: Chụp/chọn ảnh bài giải viết tay (tự động nén gọn).
- **Giám sát chống gian lận**: Phát hiện và ghi nhận số lần chuyển tab trình duyệt cho giáo viên.
- **Chấm điểm & xem lại ngay**: Vòng tròn điểm thang 10, xếp loại học lực, hiển thị đáp án đúng/sai và lời giải chi tiết.

## Chạy cục bộ

Chỉ cần mở thư mục bằng bất kỳ static HTTP server nào:

```bash
python3 -m http.server 8080
```

Sau đó truy cập `http://localhost:8080`. Dữ liệu được lưu hoàn toàn trên trình duyệt (`localStorage`) và có thể sao lưu/khôi phục dưới dạng tệp JSON từ biểu tượng cơ sở dữ liệu trên thanh công cụ.
