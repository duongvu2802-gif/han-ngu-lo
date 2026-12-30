import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { dueCards, streak, today, useProgress } from '../lib/store';

const NAV = [
  { to: '/', label: 'Trang chủ', icon: '🏠', end: true },
  { to: '/learn', label: 'Lộ trình', icon: '🗺️' },
  { to: '/review', label: 'Ôn tập', icon: '🔁' },
  { to: '/mistakes', label: 'Lỗi sai', icon: '🎯' },
  { to: '/grammar', label: 'Ngữ pháp', icon: '📐' },
  { to: '/listening', label: 'Luyện nghe', icon: '🎧' },
  { to: '/practice', label: 'Thực hành', icon: '🎤' },
  { to: '/reading', label: 'Đọc hiểu', icon: '📖' },
  { to: '/hanzi', label: 'Chữ Hán', icon: '✍️' },
  { to: '/hanviet', label: 'Hán Việt', icon: '🌉' },
  { to: '/dict', label: 'Tra từ', icon: '🔎' },
  { to: '/tests', label: 'Thi thử', icon: '📝' },
  { to: '/resources', label: 'Tài liệu', icon: '📚' },
  { to: '/me', label: 'Cá nhân', icon: '👤' },
];
const MOBILE = ['/', '/learn', '/review', '/dict', '/me'];
/** Desktop: these sit in the "Thêm" menu instead of the bar. */
const MORE = ['/hanviet', '/resources'];

export default function Layout() {
  const p = useProgress();
  const due = dueCards(p).length;
  const nMistakes = Object.keys(p.mistakes).length;
  const s = streak(p);
  const xpToday = p.xpByDay[today()] || 0;
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 bg-paper/90 backdrop-blur border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-4">
          <NavLink to="/" className="flex items-center gap-2 shrink-0">
            <span className="w-9 h-9 rounded-xl bg-brand text-white han text-2xl flex items-center justify-center">汉</span>
            <span className="font-bold text-lg leading-none" title="汉语路 · học tiếng Trung miễn phí">Hán Ngữ Lộ</span>
          </NavLink>
          <nav className="hidden lg:flex items-center gap-0.5 flex-1 overflow-x-auto">
            {NAV.slice(1).filter(n => n.to !== '/me' && !MORE.includes(n.to)).map(n => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => `px-2 py-1.5 rounded-lg text-[13px] whitespace-nowrap ${isActive ? 'bg-brand-soft text-brand font-semibold' : 'text-stone-600 hover:bg-stone-100'}`}>
                {n.label}{n.to === '/review' && due > 0 && <span className="ml-1 chip bg-brand text-white !px-1.5 !py-0">{due}</span>}
                {n.to === '/mistakes' && nMistakes > 0 && <span className="ml-1 chip bg-amber-500 text-white !px-1.5 !py-0">{nMistakes}</span>}
              </NavLink>
            ))}
          </nav>
          {/* Less used pages, so the bar fits in the header width. Re-mounted on navigation to close it. */}
          <details key={loc.pathname} className="hidden lg:block relative shrink-0">
            <summary className={`list-none cursor-pointer px-2 py-1.5 rounded-lg text-[13px] whitespace-nowrap ${MORE.includes(loc.pathname) ? 'bg-brand-soft text-brand font-semibold' : 'text-stone-600 hover:bg-stone-100'}`}>Thêm ▾</summary>
            <div className="absolute right-0 mt-1 w-44 card p-1 shadow-lg z-40">
              {NAV.filter(n => MORE.includes(n.to)).map(n => (
                <NavLink key={n.to} to={n.to} className={({ isActive }) => `block px-3 py-2 rounded-lg text-sm ${isActive ? 'bg-brand-soft text-brand font-semibold' : 'text-stone-700 hover:bg-stone-100'}`}>{n.icon} {n.label}</NavLink>
              ))}
            </div>
          </details>
          <div className="ml-auto flex items-center gap-2 text-sm">
            {/* Hidden at lg–xl widths so the nav bar fits; shown on Home and Me anyway. */}
            <span className="flex items-center gap-2 lg:hidden xl:flex"><span className="chip bg-orange-100 text-orange-700" title="Chuỗi ngày học liên tiếp">🔥 {s}</span>
            <span className="chip bg-amber-100 text-amber-800" title="Điểm kinh nghiệm hôm nay / mục tiêu">⭐ {xpToday}/{p.settings.dailyGoal}</span></span>
            <NavLink to="/me" title="Cá nhân & cài đặt" className="hidden lg:inline-flex w-8 h-8 rounded-full bg-white border border-stone-200 items-center justify-center hover:border-brand">👤</NavLink>
          </div>
        </div>
        <nav className="lg:hidden flex gap-1 px-3 pb-2 overflow-x-auto">
          {NAV.filter(n => !MOBILE.includes(n.to)).map(n => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `px-2.5 py-1 rounded-lg text-xs whitespace-nowrap ${isActive ? 'bg-brand-soft text-brand font-semibold' : 'text-stone-600 bg-white border border-stone-200'}`}>{n.icon} {n.label}</NavLink>
          ))}
        </nav>
      </header>
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 pb-28 lg:pb-10">
        <Outlet />
      </main>
      <footer className="hidden lg:block border-t border-stone-200 text-xs text-stone-500 py-6">
        <div className="max-w-6xl mx-auto px-4">
          Miễn phí, không quảng cáo, tiến độ lưu trên trình duyệt của bạn. Dữ liệu: HSK 3.0 (hsk30, MIT) · CVDICT (CC BY-SA 4.0) · CC-CEDICT · Wiktionary/Unihan (âm Hán Việt) · Tatoeba (CC BY 2.0 FR) · Make Me a Hanzi / Hanzi Writer · <NavLink className="underline" to="/about">Nguồn &amp; giấy phép</NavLink>
        </div>
      </footer>
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-stone-200 grid grid-cols-5">
        {NAV.filter(n => MOBILE.includes(n.to)).map(n => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `relative py-2 flex flex-col items-center text-[11px] ${isActive ? 'text-brand font-semibold' : 'text-stone-500'}`}>
            <span className="text-xl leading-none">{n.icon}</span>{n.label}
            {n.to === '/review' && due > 0 && <span className="absolute top-1 right-[22%] chip bg-brand text-white !px-1 !py-0 text-[10px]">{due}</span>}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export function PageTitle({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-end gap-4 mb-6 flex-wrap">
      <div className="flex-1 min-w-0">
        <h1 className="text-2xl sm:text-3xl font-bold">{title}</h1>
        {sub && <p className="text-stone-600 mt-1">{sub}</p>}
      </div>
      {right}
    </div>
  );
}
