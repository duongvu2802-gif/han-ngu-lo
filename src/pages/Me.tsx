import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { exportProgress, importProgress, resetProgress, streak, totalXp, update, useProgress } from '../lib/store';
import { chineseVoices, speak } from '../lib/speech';
import { PageTitle } from '../components/Layout';
import PronunciationTrainer from '../components/Pronunciation';

export default function Me() {
  const p = useProgress();
  const [voices, setVoices] = useState(chineseVoices());
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { const t = setTimeout(() => setVoices(chineseVoices()), 500); return () => clearTimeout(t); }, []);
  const s = p.settings;
  const set = (fn: (st: typeof s) => void) => update(d => fn(d.settings));
  const download = () => {
    const blob = new Blob([exportProgress()], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `han-ngu-lo-tien-do-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };
  const lessonsDone = Object.values(p.lessons).filter(x => x >= 80).length;
  return (
    <div className="max-w-3xl">
      <PageTitle title="Cá nhân" sub="Thống kê, cài đặt, kiểm tra micro và sao lưu tiến độ." />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[['🔥', streak(p), 'ngày liên tiếp'], ['⭐', totalXp(p), 'XP tổng'], ['📘', lessonsDone, 'bài hoàn thành'], ['🗂️', Object.keys(p.cards).length, 'thẻ từ vựng']].map(([i, n, l]) => (
          <div key={String(l)} className="card p-4"><div className="text-2xl font-bold">{i} {n}</div><div className="text-sm text-stone-500">{l}</div></div>
        ))}
      </div>

      {(() => { const n = Object.values(p.attempts).reduce((a, x) => a + x.length, 0); return (
        <Link to="/results" className="card p-4 mb-6 flex items-center gap-3 hover:border-brand transition">
          <span className="text-2xl">📈</span>
          <span className="flex-1"><b>Lịch sử kết quả kiểm tra</b><br /><span className="text-sm text-stone-500">{n ? `${n} lần làm bài đã lưu — xem biểu đồ tiến bộ` : 'Chưa có — làm bài thi thử để bắt đầu theo dõi'}</span></span>
          <span className="text-brand">›</span>
        </Link>); })()}
      <section className="card p-5 mb-6 space-y-4">
        <h2 className="font-bold text-lg">Cài đặt hiển thị & âm thanh</h2>
        {([['showPinyin', 'Hiện pinyin trên chữ Hán'], ['showHv', 'Hiện âm Hán Việt'], ['toneColors', 'Tô màu theo thanh điệu']] as const).map(([k, l]) => (
          <label key={k} className="flex items-center gap-3"><input type="checkbox" className="w-5 h-5 accent-brand" checked={s[k]} onChange={e => set(st => { st[k] = e.target.checked; })} />{l}</label>
        ))}
        <label className="block">Tốc độ đọc: <b>{s.rate.toFixed(2)}×</b>
          <input type="range" min={0.5} max={1.2} step={0.05} value={s.rate} onChange={e => set(st => { st.rate = Number(e.target.value); })} className="w-full accent-brand" />
        </label>
        <label className="block">Giọng đọc tiếng Trung
          <div className="flex gap-2 mt-1">
            <select className="input" value={s.voice || ''} onChange={e => set(st => { st.voice = e.target.value || undefined; })}>
              <option value="">Tự động chọn giọng tốt nhất</option>
              {voices.map(v => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
            </select>
            <button className="btn btn-ghost" onClick={() => speak('你好，欢迎学习汉语！')}>Thử</button>
          </div>
          {!voices.length && <div className="text-sm text-amber-700 mt-1">Không tìm thấy giọng tiếng Trung. Hãy dùng Edge/Chrome hoặc cài gói giọng nói "Chinese (Simplified)" cho hệ điều hành.</div>}
        </label>
        <label className="block">Mục tiêu mỗi ngày: <b>{s.dailyGoal} XP</b>
          <input type="range" min={20} max={200} step={10} value={s.dailyGoal} onChange={e => set(st => { st.dailyGoal = Number(e.target.value); })} className="w-full accent-brand" />
        </label>
      </section>

      <section className="card p-5 mb-6">
        <h2 className="font-bold text-lg mb-2">Kiểm tra micro & phát âm</h2>
        <p className="text-sm text-stone-600 mb-3">Cho phép micro, ghi âm thử và xem máy chấm phát âm của bạn.</p>
        <PronunciationTrainer text="你好" />
      </section>

      <section className="card p-5 space-y-3">
        <h2 className="font-bold text-lg">Sao lưu tiến độ</h2>
        <p className="text-sm text-stone-600">Tiến độ chỉ lưu trên trình duyệt này. Hãy tải file sao lưu để chuyển sang máy khác hoặc phòng khi xóa dữ liệu trình duyệt.</p>
        <div className="flex gap-2 flex-wrap">
          <button className="btn btn-primary" onClick={download}>⬇ Tải file sao lưu</button>
          <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>⬆ Nhập file sao lưu</button>
          <button className="btn btn-ghost text-red-700" onClick={() => { if (confirm('Xóa toàn bộ tiến độ học? Thao tác không thể hoàn tác.')) { resetProgress(); setMsg('Đã xóa tiến độ.'); } }}>Xóa tiến độ</button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={async e => {
            const f = e.target.files?.[0]; if (!f) return;
            try { importProgress(await f.text()); setMsg('Đã nhập tiến độ thành công.'); } catch (err) { setMsg(`Lỗi: ${(err as Error).message}`); }
          }} />
        </div>
        {msg && <div className="text-sm text-emerald-700">{msg}</div>}
      </section>
    </div>
  );
}
