import { PageTitle } from '../components/Layout';

interface Res { name: string; url: string; d: string; tag: string; free: 'Miễn phí' | 'Có bản miễn phí' | 'Sách có phí' }
const GROUPS: { title: string; note?: string; items: Res[] }[] = [
  {
    title: '🏛️ Chuẩn chính thức & giáo trình chuẩn',
    note: 'Từ vựng, chữ Hán và điểm ngữ pháp của trang này lấy đúng theo chuẩn GF0025-2021 (HSK 3.0). Các giáo trình dưới đây là sách có bản quyền: trang chỉ dùng để đối chiếu, không sao chép nội dung — nên học kèm sách gốc.',
    items: [
      { name: '国际中文教育中文水平等级标准 (GF0025-2021)', url: 'https://www.chinesetest.cn/', d: 'Chuẩn trình độ tiếng Trung quốc tế "3 bậc 9 cấp" do Bộ Giáo dục TQ ban hành (2021): 11.092 từ, 3.000 chữ, 572 điểm ngữ pháp — nền của HSK 3.0.', tag: 'Chuẩn quốc gia', free: 'Miễn phí' },
      { name: 'Danh mục HSK 3.0 dạng dữ liệu (ivankra/hsk30)', url: 'https://github.com/ivankra/hsk30', d: 'Bản số hóa danh mục từ, chữ, ngữ pháp của GF0025-2021 — nguồn dữ liệu trực tiếp của trang này.', tag: 'Dữ liệu mở', free: 'Miễn phí' },
      { name: 'Thi thử HSK 3.0 chính thức', url: 'https://edu.sh.gov.cn/study_en_hsk/20260107/5292266eca744a959c1db43237fbc185.html', d: 'HSK 3.0 cấp 1–6 thi thử toàn cầu từ 31/01/2026; HSK 2.0 vẫn tổ chức trong giai đoạn chuyển tiếp.', tag: 'Tin chính thức', free: 'Miễn phí' },
      { name: 'Giáo trình Hán ngữ 汉语教程 (Dương Ký Châu)', url: 'https://www.blcup.com/', d: 'Bộ 6 quyển (NXB ĐH Ngôn ngữ Bắc Kinh), phổ biến nhất ở Việt Nam, có bản dịch tiếng Việt. Gần đúng: Q1–2 ≈ HSK 1–2, Q3–4 ≈ HSK 3–4, Q5–6 ≈ HSK 5.', tag: 'Giáo trình', free: 'Sách có phí' },
      { name: 'HSK标准教程 – Giáo trình chuẩn HSK (Khương Lệ Bình)', url: 'https://www.blcup.com/', d: 'Giáo trình chính thức đi kèm kỳ thi HSK 1–6 (bản HSK 2.0), mỗi cấp 1–2 quyển, có sách bài tập và audio.', tag: 'Giáo trình', free: 'Sách có phí' },
      { name: '发展汉语 Phát triển Hán ngữ', url: 'https://www.blcup.com/', d: 'Bộ giáo trình tách kỹ năng nghe, nói, đọc, viết từ sơ cấp đến cao cấp — hợp cho HSK 4 trở lên.', tag: 'Giáo trình', free: 'Sách có phí' },
      { name: '博雅汉语 Boya Chinese', url: 'https://www.pup.cn/', d: 'Giáo trình của NXB ĐH Bắc Kinh, nhiều bài đọc dài, mạnh ở trung – cao cấp.', tag: 'Giáo trình', free: 'Sách có phí' },
      { name: '來學華語 – bản tiếng Việt', url: 'https://www.huayuworld.org/upload/eBookstore/PDF/第二語言教材/來學華語越南文版課本第一冊.pdf', d: 'Giáo trình song ngữ Hoa – Việt do Ủy ban Kiều vụ (Đài Loan) phát hành miễn phí dạng PDF (chữ phồn thể), có sách bài tập.', tag: 'Giáo trình', free: 'Miễn phí' },
      { name: 'Hán Việt từ điển (Đào Duy Anh)', url: 'https://archive.org/details/ebook-han-viet-tu-dien-phan-1-dao-duy-anh-993020', d: 'Từ điển kinh điển về từ Hán Việt; cùng với Hán Việt tự điển của Thiều Chửu là chuẩn tra âm Hán Việt.', tag: 'Hán Việt', free: 'Miễn phí' },
      { name: 'Thi Viện – Hán Việt từ điển trích dẫn', url: 'https://hvdic.thivien.net/', d: 'Tra âm Hán Việt, có trích dẫn từ Thiều Chửu, Trần Văn Chánh và nhiều từ điển khác.', tag: 'Hán Việt', free: 'Miễn phí' },
      { name: '现代汉语词典 Từ điển Hán ngữ hiện đại', url: 'https://www.cp.com.cn/', d: 'Từ điển chuẩn của tiếng phổ thông (NXB Thương vụ) — chuẩn về âm đọc, nghĩa và cách dùng.', tag: 'Từ điển chuẩn', free: 'Sách có phí' },
    ],
  },
  {
    title: '📖 Từ điển & công cụ tra cứu',
    items: [
      { name: 'Hanzii', url: 'https://hanzii.net/', d: 'Từ điển Trung – Việt phổ biến nhất với người Việt, có âm Hán Việt, ví dụ, viết tay.', tag: 'Trung – Việt', free: 'Có bản miễn phí' },
      { name: 'Pleco', url: 'https://www.pleco.com/', d: 'Ứng dụng từ điển trên điện thoại, nhận dạng chữ viết tay và camera.', tag: 'Ứng dụng', free: 'Có bản miễn phí' },
      { name: 'MDBG', url: 'https://www.mdbg.net/chinese/dictionary', d: 'Từ điển Trung – Anh dựa trên CC-CEDICT, tra nhanh, có phân tích chữ.', tag: 'Trung – Anh', free: 'Miễn phí' },
      { name: '汉典 Zdic', url: 'https://www.zdic.net/', d: 'Từ điển tiếng Trung đơn ngữ: nguồn gốc chữ, thành ngữ, nghĩa cổ.', tag: 'Đơn ngữ', free: 'Miễn phí' },
      { name: 'Dong Chinese', url: 'https://www.dong-chinese.com/', d: 'Giải thích nguồn gốc, cấu tạo chữ Hán rất trực quan.', tag: 'Chữ Hán', free: 'Có bản miễn phí' },
      { name: 'YellowBridge', url: 'https://www.yellowbridge.com/chinese/character-etymology.php', d: 'Tra cứu tự nguyên (etymology) và cây thành phần của chữ.', tag: 'Chữ Hán', free: 'Miễn phí' },
      { name: 'Arch Chinese', url: 'https://www.archchinese.com/', d: 'Hoạt ảnh thứ tự nét, phiếu tập viết in được.', tag: 'Viết chữ', free: 'Có bản miễn phí' },
      { name: 'Forvo', url: 'https://forvo.com/languages/zh/', d: 'Phát âm từ vựng do người bản ngữ thu âm.', tag: 'Phát âm', free: 'Miễn phí' },
    ],
  },
  {
    title: '📐 Ngữ pháp & phương pháp học',
    items: [
      { name: 'Chinese Grammar Wiki (AllSet Learning)', url: 'https://resources.allsetlearning.com/chinese/grammar/', d: 'Kho ngữ pháp lớn nhất, sắp xếp theo cấp độ A1 → C1, nhiều ví dụ.', tag: 'Ngữ pháp', free: 'Miễn phí' },
      { name: 'Hacking Chinese', url: 'https://www.hackingchinese.com/', d: 'Bài viết về phương pháp học: nghe, phát âm, chữ Hán, lập kế hoạch.', tag: 'Phương pháp', free: 'Miễn phí' },
      { name: 'Chinese Forums', url: 'https://www.chinese-forums.com/', d: 'Diễn đàn người học tiếng Trung, hỏi đáp kinh nghiệm.', tag: 'Cộng đồng', free: 'Miễn phí' },
    ],
  },
  {
    title: '📚 Đọc theo cấp độ',
    items: [
      { name: 'Mandarin Bean', url: 'https://www.mandarinbean.com/', d: 'Truyện, bài đọc theo cấp HSK có pinyin và dịch.', tag: 'Bài đọc', free: 'Miễn phí' },
      { name: 'Chinese Reading Practice', url: 'https://chinesereadingpractice.com/', d: 'Bài đọc ngắn theo cấp, có từ vựng và audio.', tag: 'Bài đọc', free: 'Miễn phí' },
      { name: 'Du Chinese', url: 'https://www.duchinese.net/', d: 'Ứng dụng bài đọc phân cấp có audio người thật, chạm để tra từ.', tag: 'Ứng dụng', free: 'Có bản miễn phí' },
      { name: 'Chinese Text Project', url: 'https://ctext.org/', d: 'Thư viện văn bản cổ (Luận Ngữ, Đạo Đức Kinh…) song ngữ — cho trình độ cao.', tag: 'Cổ văn', free: 'Miễn phí' },
      { name: 'Tatoeba', url: 'https://tatoeba.org/vi', d: 'Hàng trăm nghìn câu ví dụ có bản dịch, nhiều câu có audio.', tag: 'Câu ví dụ', free: 'Miễn phí' },
    ],
  },
  {
    title: '🎧 Nghe – Video – Podcast',
    items: [
      { name: 'Mandarin Corner', url: 'https://www.youtube.com/@MandarinCorner2', d: 'Video đời thực, phụ đề chữ Hán + pinyin + Anh, nhiều cấp độ.', tag: 'YouTube', free: 'Miễn phí' },
      { name: 'Chinese Zero to Hero', url: 'https://www.youtube.com/@ChineseZeroToHero', d: 'Khóa học theo HSK 1–6 trên YouTube.', tag: 'YouTube', free: 'Miễn phí' },
      { name: 'Yoyo Chinese', url: 'https://www.youtube.com/@YoyoChinese', d: 'Bài giảng phát âm, ngữ pháp dễ hiểu cho người mới.', tag: 'YouTube', free: 'Miễn phí' },
      { name: 'Mandarin Blueprint', url: 'https://www.youtube.com/@MandarinBlueprint', d: 'Phương pháp nhớ chữ Hán, phát âm.', tag: 'YouTube', free: 'Miễn phí' },
      { name: 'ChineseClass101', url: 'https://www.youtube.com/@ChineseClass101', d: 'Video bài học ngắn theo chủ đề.', tag: 'YouTube', free: 'Miễn phí' },
      { name: 'Teatime Chinese', url: 'https://teatimechinese.com/', d: 'Podcast tiếng Trung chậm, chủ đề văn hóa – đời sống.', tag: 'Podcast', free: 'Có bản miễn phí' },
      { name: 'Language Reactor', url: 'https://www.languagereactor.com/', d: 'Tiện ích trình duyệt hiện phụ đề kép + pinyin trên YouTube/Netflix.', tag: 'Công cụ', free: 'Có bản miễn phí' },
    ],
  },
  {
    title: '📝 Thi HSK & ôn tập',
    items: [
      { name: 'Chinese Testing International (CTI)', url: 'https://www.chinesetest.cn/', d: 'Trang chính thức của kỳ thi HSK: lịch thi, đăng ký, đề cương, đề mẫu.', tag: 'Chính thức', free: 'Miễn phí' },
      { name: 'Anki', url: 'https://apps.ankiweb.net/', d: 'Phần mềm thẻ nhớ lặp lại ngắt quãng (có thuật toán FSRS), nhiều bộ thẻ HSK chia sẻ.', tag: 'Ôn tập', free: 'Miễn phí' },
    ],
  },
];

export default function Resources() {
  return (
    <div>
      <PageTitle title="Tài liệu tham khảo" sub="Các nguồn học miễn phí (hoặc có bản miễn phí) được chọn lọc để học thêm ngoài trang này. Liên kết mở sang trang khác." />
      <div className="space-y-8">
        {GROUPS.map(g => (
          <section key={g.title}>
            <h2 className="font-bold text-lg mb-1">{g.title}</h2>
            {g.note ? <p className="text-sm text-stone-600 mb-3">{g.note}</p> : <div className="mb-2" />}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {g.items.map(r => (
                <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer" className="card p-4 hover:border-brand transition block">
                  <div className="flex items-center gap-2 flex-wrap"><span className="font-semibold">{r.name}</span><span className="chip bg-stone-100 text-stone-600">{r.tag}</span></div>
                  <div className="text-sm text-stone-600 mt-1">{r.d}</div>
                  <div className={`text-xs mt-2 ${r.free === 'Miễn phí' ? 'text-emerald-700' : r.free === 'Sách có phí' ? 'text-stone-500' : 'text-amber-700'}`}>{r.free} ↗</div>
                </a>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

const SOURCES = [
  ['Danh sách từ, chữ, ngữ pháp HSK 3.0', 'ivankra/hsk30 (dựa trên đề cương GF0025-2021)', 'MIT', 'https://github.com/ivankra/hsk30'],
  ['Nghĩa tiếng Việt, từ điển tra cứu', 'CVDICT — Phong Phan (dịch từ CC-CEDICT)', 'CC BY-SA 4.0', 'https://github.com/ph0ngp/CVDICT'],
  ['Từ điển gốc Trung – Anh', 'CC-CEDICT', 'CC BY-SA 3.0', 'https://cc-cedict.org/'],
  ['Âm Hán Việt', 'Wiktionary (qua kaikki.org) + Unicode Unihan (kVietnamese) + bổ sung biên soạn', 'CC BY-SA / Unicode License', 'https://kaikki.org/dictionary/Vietnamese/'],
  ['Câu ví dụ', 'Tatoeba (bản dịch tiếng Việt do dự án biên soạn, đối chiếu bản tiếng Anh)', 'CC BY 2.0 FR', 'https://tatoeba.org/'],
  ['Thứ tự nét, bộ thủ, cấu tạo chữ', 'Make Me a Hanzi (dữ liệu nét: Arphic PL; dictionary: LGPL) qua Hanzi Writer (MIT)', 'Arphic PL / LGPL / MIT', 'https://github.com/skishore/makemeahanzi'],
  ['Pinyin tự động', 'pinyin-pro', 'MIT', 'https://github.com/zh-lx/pinyin-pro'],
  ['Thuật toán ôn tập', 'ts-fsrs (FSRS v6)', 'MIT', 'https://github.com/open-spaced-repetition/ts-fsrs'],
];

export function About() {
  return (
    <div className="max-w-3xl">
      <PageTitle title="Nguồn dữ liệu & giấy phép" sub="Hán Ngữ Lộ là dự án học tiếng Trung miễn phí, phi lợi nhuận, chạy hoàn toàn trên trình duyệt." />
      <div className="card divide-y divide-stone-100">
        {SOURCES.map(([what, who, lic, url]) => (
          <div key={what} className="p-4 grid sm:grid-cols-[12rem_1fr] gap-1">
            <div className="font-semibold">{what}</div>
            <div className="text-sm"><a className="text-brand underline" href={url} target="_blank" rel="noopener noreferrer">{who}</a> · <span className="text-stone-500">{lic}</span></div>
          </div>
        ))}
      </div>
      <div className="card p-5 mt-6 text-sm text-stone-700 space-y-2">
        <p><b>Nội dung biên soạn</b> (giải thích 573 điểm ngữ pháp, bài tập, bài đọc – hội thoại, khóa pinyin) được viết cho trang này và phát hành theo giấy phép <b>CC BY-SA 4.0</b>, phù hợp với dữ liệu nguồn.</p>
        <p><b>Âm thanh</b> được tạo bằng giọng đọc tiếng Trung có sẵn của trình duyệt/hệ điều hành. <b>Nhận diện giọng nói</b> (Chrome/Edge) do trình duyệt xử lý; phân tích cao độ thanh điệu chạy ngay trên máy bạn.</p>
        <p><b>Quyền riêng tư:</b> không cần tài khoản, không thu thập dữ liệu. Tiến độ học được lưu trong trình duyệt (localStorage); có thể xuất/nhập file sao lưu ở trang Cá nhân.</p>
        <p><b>Đối chiếu chuẩn:</b> danh mục từ (11.092), chữ (3.000) và điểm ngữ pháp được lấy đúng theo chuẩn GF0025-2021 (HSK 3.0), số lượng mỗi cấp khớp với bảng chỉ tiêu chính thức. Bản số hóa tách một mục ở cấp 2 thành hai nên trang có 573 điểm ngữ pháp (bảng chính thức ghi 572).</p>
        <p><b>Hiệu đính tiếng Việt:</b> nghĩa của toàn bộ 3.245 từ HSK 1–4 đã được biên tập lại: nghĩa đúng âm đọc và từ loại trong đề cương, bỏ nghĩa hiếm, tên riêng, nghĩa dịch máy. Âm Hán Việt của 3.000 chữ được rà theo Hán Việt tự điển (Thiều Chửu) và Hán Việt từ điển (Đào Duy Anh): loại âm Nôm lẫn vào (灯 đèn → đăng), đưa âm chính lên trước (子 tử, 好 hảo). Âm Hán Việt của 763 từ có chữ đa âm ở HSK 1–4 cũng được sửa (银行 ngân hàng, 长大 trưởng đại).</p>
        <p><b>Câu ví dụ:</b> khoảng 20.700 câu Tatoeba dùng trong bài học, bài nghe và bài kiểm tra đều đã có bản dịch tiếng Việt (dịch từ câu tiếng Trung, dùng bản tiếng Anh để đối chiếu). Câu gốc có lỗi chính tả, câu lủng củng, nội dung tục tĩu hoặc nhạy cảm đã được loại bỏ.</p>
        <p>Từ HSK 5–9 và từ điển tra cứu vẫn dùng nghĩa CVDICT (dịch bằng AI, có rà soát) nên có thể còn sai sót. Âm Hán Việt của một số chữ hiện đại hoặc chữ khẩu ngữ (咱, 掰, 蹦…) chỉ mang tính tham khảo. Thấy lỗi, hãy đối chiếu với các giáo trình và từ điển ở trang Tài liệu.</p>
      </div>
    </div>
  );
}
