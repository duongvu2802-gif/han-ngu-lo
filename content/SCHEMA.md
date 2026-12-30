# Định dạng nội dung biên soạn (grammar + readings)

Người học: **người Việt**, học tiếng Trung giản thể theo chuẩn HSK 3.0 (9 cấp).
Mọi giải thích viết bằng **tiếng Việt** tự nhiên, ngắn gọn, chính xác. Chữ Hán dùng **giản thể**.
KHÔNG viết pinyin trong dữ liệu — pinyin được sinh tự động khi build.

## 1. Ngữ pháp — `content/grammar/<CHUNK>.json`

Một mảng JSON, mỗi phần tử ứng với **đúng một** mục trong `content/_input/grammar-<CHUNK>.json` (giữ nguyên `no`, `level`).

```json
{
  "no": 131,
  "level": 3,
  "title": "Tiền tố 第-, 老-, 小-",
  "pattern": "第 + số đếm; 老/小 + họ",
  "explain": "Giải thích 2–6 câu tiếng Việt. Được dùng **đậm**. Xuống dòng bằng \\n.",
  "tips": ["Mẹo/lỗi hay gặp của người Việt (0–3 mục, khuyến khích có)"],
  "examples": [
    { "zh": "这是我第一次来中国。", "vi": "Đây là lần đầu tiên tôi đến Trung Quốc." }
  ],
  "exercises": [
    { "type": "mcq", "q": "这是我___一次来北京。", "vi": "Đây là lần ___ tôi đến Bắc Kinh.", "options": ["第", "老", "小", "个"], "answer": 0, "explain": "第 + số đếm tạo số thứ tự." },
    { "type": "fill", "q": "他是我们的___师。", "answer": ["老"], "vi": "Ông ấy là thầy giáo của chúng tôi.", "explain": "老师 = giáo viên." },
    { "type": "order", "words": ["我", "第一次", "是", "这", "来"], "answer": "这是我第一次来", "vi": "Đây là lần đầu tôi đến." },
    { "type": "judge", "q": "我是第二个来的。", "answer": true, "explain": "Câu đúng: 第二个 = người thứ hai." }
  ]
}
```

Quy tắc:
- `examples`: **3–4** câu, tự nhiên, từ vựng nên nằm trong cấp hiện tại hoặc thấp hơn (danh sách từ: `data-raw/hsk_hsk30.csv`, cột `Level`).
- `exercises`: **4** bài, phải có ít nhất 3 loại khác nhau trong `mcq`, `fill`, `order`, `judge`.
  - `mcq`: `q` chứa `___` (hoặc là câu hỏi), `options` 3–4 lựa chọn **không trùng**, `answer` = chỉ số (0-based). Đổi vị trí đáp án đúng, đừng luôn để 0.
  - `fill`: `q` chứa đúng một `___`; `answer` = mảng các đáp án chấp nhận được (chữ Hán).
  - `order`: `words` = các mảnh đã **xáo trộn** (3–7 mảnh); `answer` = câu đúng, ghép các mảnh liền nhau (không dấu câu, không khoảng trắng). Tập ký tự của `words` phải bằng đúng tập ký tự của `answer`.
  - `judge`: câu đúng/sai ngữ pháp; `answer` true/false; `explain` bắt buộc (nếu sai thì nêu câu sửa đúng).
  - `vi` (dịch nghĩa) khuyến khích cho mcq/fill/order; `explain` khuyến khích cho mọi bài.
- Mục chỉ là danh sách từ (ví dụ lượng từ, phó từ...) → giải thích cách dùng chung + các từ quan trọng nhất trong danh sách.
- Với HSK 7–9: giải thích sắc thái văn viết/khẩu ngữ, ví dụ trình độ cao.

## 2. Bài đọc / hội thoại — `content/readings/<CHUNK>.json`

```json
{
  "id": "r3-01",
  "level": 3,
  "type": "dialogue",
  "title": "Đi khám bệnh",
  "titleZh": "去医院看病",
  "lines": [
    { "sp": "A", "zh": "你怎么了？", "vi": "Bạn bị sao vậy?" },
    { "sp": "B", "zh": "我头疼，还有点儿发烧。", "vi": "Tôi đau đầu, còn hơi sốt." }
  ],
  "questions": [
    { "q": "B怎么了？", "vi": "B bị làm sao?", "options": ["头疼", "牙疼", "腿疼", "没事"], "answer": 0 }
  ]
}
```
- `type`: `"dialogue"` (có `sp` là tên nhân vật/“A”,“B”) hoặc `"passage"` (không có `sp`; mỗi phần tử `lines` là 1–3 câu).
- Độ dài: HSK1–2: 6–10 dòng ngắn; HSK3–4: 8–14 dòng; HSK5–6: 150–350 chữ; HSK7–9: 300–600 chữ.
- `questions`: **4–5** câu hỏi đọc hiểu, đáp án nằm trong bài, `options` 3–4 lựa chọn không trùng, đổi vị trí đáp án đúng. Câu hỏi viết bằng tiếng Trung, kèm `vi`.
- Chủ đề đời sống thực tế, phù hợp cấp độ, đa dạng (không trùng chủ đề trong cùng cấp).

## Kiểm tra
Chạy: `node scripts/validate-content.mjs` — phải không còn lỗi (ERROR) với file của bạn.
