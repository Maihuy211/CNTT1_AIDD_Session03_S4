# S03-S4. Bảng tính tự kiểm báo cáo — Thiết kế (`thiet_ke.md`)

## 1. Quy ước dạng dòng được chọn

- Báo cáo đầu vào là văn bản UTF-8 (có thể có ký tự BOM `\uFEFF` ở đầu tệp), xuống dòng bằng `\n` hoặc `\r\n`.
- Chương trình tìm đúng 3 dòng khóa bắt buộc ở đầu khóa (trước dấu `:` đầu tiên, sau khi `trim()`):
  - `Tổng số việc`
  - `Đã xong`
  - `Quá hạn`
- Quy ước mỗi dòng cần đọc có dạng: `<Tên khóa>: <Giá trị>` (khoảng trắng quanh tên khóa và giá trị được bỏ qua bằng `.trim()`).
- Giá trị hợp lệ phải là **số nguyên không âm** (khớp biểu thức chính quy `/^\d+$/` và là `Number.isSafeInteger` ≥ 0).
- Các dòng khác không chứa dấu `:` (như tiêu đề `Báo cáo tuần đến 11/12/2026`) hoặc có khóa khác (như `- Nam: 2`, `Ghi chú mới: ...`) được **bỏ qua**, giúp báo cáo vẫn đọc được bình thường khi có thêm dòng hoặc thêm phần mới.

---

## 2. Các lỗi bắt được và lý do

| Nhóm lỗi | Cách phát hiện | Thông báo lỗi & Lý do |
|---|---|---|
| **Thiếu dòng bắt buộc** | Sau khi duyệt hết các dòng, khóa nào có số lần xuất hiện `=== 0` sẽ bị báo lỗi. | `"Thiếu dòng \"<Tên khóa>\""`. Lý do: bảng tính cần đủ 3 chỉ số; nếu thiếu một dòng (ví dụ dùng nhầm báo cáo cá nhân hoặc báo cáo bị cắt), bảng tính sẽ đọc thiếu/sai ô. |
| **Giá trị không phải số nguyên không âm** | Tách phần sau dấu `:` đầu tiên, kiểm tra `/^\d+$/` và `Number.isSafeInteger(n) && n >= 0`. | `"Dòng \"<Tên khóa>\" có giá trị không phải số nguyên không âm: \"<giá trị>\""`. Lý do: bắt các lỗi như `4 việc` (lỗi thực tế ở Lesson 02), để trống, `4.5`, `-1`, hay chữ cái; tránh `parseInt('4 việc')` tự cắt lấy `4` hoặc `Number('')` ra `0`. |
| **Lặp dòng bắt buộc** | Đếm số lần xuất hiện từng khóa; khi `seenCounts[key] === 2` thì ghi lỗi (các lần sau không ghi trùng thông báo). | `"Dòng \"<Tên khóa>\" xuất hiện nhiều hơn một lần"`. Lý do: nếu báo cáo vô tình có 2 dòng `Quá hạn:`, bảng tính không thể tự đoán lấy dòng đầu hay dòng cuối. |
| **Đầu vào không phải chuỗi** | Kiểm tra `typeof text !== 'string'`. | Báo thiếu cả 3 dòng để hàm `readReport` luôn trả về đúng cấu trúc `{ ok: false, values: {}, errors }`. |

---

## 3. Kết quả tự thử (8 tình huống thật)

### Chạy qua pipe từ `todo-app`:

- Lệnh: `node src/app.js 2026-12-11 | node doc_bao_cao.js`
  - Mã thoát: `0`
  - Kết quả in ra:
    ```json
    {
      "ok": true,
      "values": {
        "Tổng số việc": 7,
        "Đã xong": 1,
        "Quá hạn": 4
      },
      "errors": []
    }
    ```
- Lệnh: `node src/app.js 2026-12-11 Nam | node doc_bao_cao.js`
  - Mã thoát: `1`
  - Kết quả in ra:
    ```json
    {
      "ok": false,
      "values": {},
      "errors": [
        "Thiếu dòng \"Tổng số việc\"",
        "Thiếu dòng \"Đã xong\""
      ]
    }
    ```

### Bảng 8 tình huống gọi `readReport(text)`:

| STT | Tình huống đầu vào | `ok` | `values` | `errors` (kết quả thật) |
|---|---|---|---|---|
| 1 | Báo cáo chạy thật `node src/app.js 2026-12-11` | `true` | `{"Tổng số việc":7,"Đã xong":1,"Quá hạn":4}` | `[]` |
| 2 | Đổi `Quá hạn: 4` thành `Quá hạn: 4 việc` | `false` | `{}` | `["Dòng \"Quá hạn\" có giá trị không phải số nguyên không âm: \"4 việc\""]` |
| 3 | Đổi `Đã xong: 1` thành `Đã xong:   ` (để trống) | `false` | `{}` | `["Dòng \"Đã xong\" có giá trị không phải số nguyên không âm: \"\""]` |
| 4 | Đổi `Quá hạn: 4` thành `Quá hạn: 4.5` | `false` | `{}` | `["Dòng \"Quá hạn\" có giá trị không phải số nguyên không âm: \"4.5\""]` |
| 5 | Xóa hẳn dòng `Đã xong: 1` | `false` | `{}` | `["Thiếu dòng \"Đã xong\""]` |
| 6 | Thêm một dòng `Quá hạn: 2` (lặp 2 lần) | `false` | `{}` | `["Dòng \"Quá hạn\" xuất hiện nhiều hơn một lần"]` |
| 7 | Thêm BOM `\uFEFF` ở đầu, đổi sang `\r\n` và thêm phần `Ghi chú mới:` | `true` | `{"Tổng số việc":7,"Đã xong":1,"Quá hạn":4}` | `[]` |
| 8 | Đổi `Tổng số việc: 7` thành `Tổng số việc: -1` | `false` | `{}` | `["Dòng \"Tổng số việc\" có giá trị không phải số nguyên không âm: \"-1\""]` |
