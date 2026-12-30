# Hán Ngữ Lộ — Học tiếng Trung miễn phí cho người Việt

Web học tiếng Trung từ HSK 1 đến HSK 7–9 theo chuẩn **HSK 3.0 (GF0025-2021)**, giải nghĩa tiếng Việt và âm Hán Việt. Chạy hoàn toàn trên trình duyệt, không cần tài khoản: tiến độ, lịch sử bài kiểm tra và lịch ôn tập lưu trong `localStorage` (sao lưu/khôi phục ở trang **Cá nhân**).

## Tính năng
- **Lộ trình bài học** theo cấp: Từ mới → Câu mẫu → Ngữ pháp → Luyện tập → Kiểm tra → Luyện nói.
- **Bài kiểm tra**: thi thử theo cấp, kiểm tra theo kỹ năng (Nghe, Từ vựng, Ngữ pháp, Đọc hiểu), ôn tập bài đã học, kiểm tra chương. Có đề cố định để làm lại nhiều lần và biểu đồ theo dõi tiến bộ (trang **Kết quả**).
- **Sổ lỗi sai**: câu làm sai ở mọi bài tự được gom lại; làm đúng 2 lần liên tiếp thì rời sổ.
- **Gợi ý theo điểm yếu**: trang chủ tổng hợp điểm 4 kỹ năng (Nghe, Từ vựng, Đọc, Ngữ pháp – Viết) của cấp đang học và chỉ ra phần cần luyện.
- **Cầu nối Hán Việt**: quy luật thanh điệu, phụ âm đầu, vần giữa âm Hán Việt và pinyin (tỉ lệ tính trực tiếp từ dữ liệu), từ dễ hiểu nhầm, bài luyện đoán.
- **Cài như ứng dụng & học offline** (PWA): service worker `sw/sw.js`, tải trước toàn bộ dữ liệu ở trang Cá nhân.
- **Ôn tập lặp lại ngắt quãng** (FSRS), luyện viết chữ (hanzi-writer), nghe – chép chính tả, luyện thanh điệu.
- **Chấm phát âm** bằng micro: nhận dạng giọng nói và phân tích cao độ thanh điệu.
- **Khẩu hình & vị trí lưỡi**: hình mặt cắt miệng có diễn hoạt cho 31 âm (21 thanh mẫu, nguyên âm, -n/-ng), kèm tiếng đọc, chế độ chậm và so sánh các cặp dễ nhầm (`src/lib/mouth.ts`, `src/content/articulation.ts`).
- **Pinyin trong bài kiểm tra**: lựa chọn, câu sắp xếp, câu điền từ đều hiện pinyin; bật/tắt nhanh bằng nút "拼 Pinyin" khi làm bài.
- **Từ điển** Trung – Việt, khoảng 20.700 câu ví dụ có dịch tiếng Việt.

## Chạy trên máy

```bash
npm install
npm run dev        # chế độ phát triển
npm run build      # build ra dist/
npm run preview    # xem bản build
```

Dữ liệu đã build sẵn nằm trong `public/data/`, nên không cần dựng lại dữ liệu để chạy web.

## Dựng lại dữ liệu (tùy chọn)

Các script trong `scripts/` đọc nguồn thô từ `data-raw/` (không đưa lên repo vì dung lượng lớn) cùng phần đã hiệu đính trong `content/`, rồi ghi ra `public/data/`:

```bash
node scripts/build-data.mjs
node scripts/validate-content.mjs
```

`data-raw/` cần các tệp: `hsk_hsk30*.csv` (ivankra/hsk30), `CVDICT.u8`, `cedict/cedict.u8` (CC-CEDICT), `cmn_sentences.tsv`, `vie_sentences.tsv`, `eng_sentences.tsv`, `cmn-vie_links.tsv`, `cmn-eng_links.tsv` (Tatoeba), `Unihan_Readings.txt`, `Unihan_Variants.txt` (Unicode Unihan), `mmah_dictionary.txt` (Make Me a Hanzi), `hanviet-wikt.json` (trích từ Wiktionary bằng `scripts/extract-hanviet-wiktionary.mjs`).

## Nguồn dữ liệu & giấy phép

| Nguồn | Dùng cho | Giấy phép |
|---|---|---|
| [ivankra/hsk30](https://github.com/ivankra/hsk30) | Danh sách từ, chữ, ngữ pháp HSK 3.0 | MIT |
| CVDICT | Nghĩa tiếng Việt (cơ sở, đã hiệu đính HSK 1–4) | CC BY-SA 4.0 |
| CC-CEDICT | Đối chiếu nghĩa, pinyin | CC BY-SA 4.0 |
| Wiktionary | Âm Hán Việt | CC BY-SA |
| Unicode Unihan | Âm Hán Việt bổ sung, biến thể chữ | Unicode License |
| Tatoeba | Câu ví dụ | CC BY 2.0 FR |
| Make Me a Hanzi | Bộ thủ, cấu tạo chữ | LGPL / Arphic Public License |

Phần dịch câu và hiệu đính nghĩa trong `content/` được thực hiện với sự hỗ trợ của AI và đối chiếu bản tiếng Anh; có thể còn sai sót — hoan nghênh góp ý.
