import { useState } from 'react';
import { CONTRASTS, SOUND, SOUND_GROUPS, SOUNDS, type Sound } from '../content/articulation';
import { ArticulationPlayer } from './MouthDiagram';

const ytSearch = (s: Sound) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`cách phát âm ${s.label.split(' ')[0]} pinyin tiếng Trung`)}`;

function SoundInfo({ s }: { s: Sound }) {
  return (
    <div className="text-sm space-y-2">
      <div><span className="text-stone-500">Ví dụ: </span><span className="han text-xl">{s.ex}</span> <span className="font-semibold">{s.py}</span></div>
      <div><span className="text-stone-500">Vị trí: </span>{s.place}</div>
      <div><span className="text-stone-500">Cách phát âm: </span>{s.manner}</div>
      <div className="rounded-lg bg-sky-50 border border-sky-100 px-3 py-2"><b>🇻🇳 So với tiếng Việt:</b> {s.vi}</div>
      {s.mistake && <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2"><b>⚠️ Lỗi hay gặp:</b> {s.mistake}</div>}
      <a href={ytSearch(s)} target="_blank" rel="noopener noreferrer" className="inline-block text-xs text-stone-500 hover:text-brand underline">▶ Tìm thêm video người thật trên YouTube (cần mạng)</a>
    </div>
  );
}

/** Sound picker + animated mouth diagram + notes; optional side-by-side comparison of the same sounds. */
export function ArticulationBox({ ids, title = '👄 Khẩu hình & vị trí lưỡi' }: { ids: string[]; title?: string }) {
  const list = ids.map(id => SOUND[id]).filter(Boolean);
  const [sel, setSel] = useState(list[0]?.id);
  const [compare, setCompare] = useState(false);
  if (!list.length) return null;
  const s = SOUND[sel] || list[0];
  return (
    <div className="mt-4 rounded-2xl border border-rose-100 bg-rose-50/40 p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <div className="font-semibold mr-1">{title}</div>
        {!compare && list.map(x => (
          <button key={x.id} onClick={() => setSel(x.id)} className={`btn !py-1 !px-2.5 text-sm ${x.id === s.id ? 'btn-primary' : 'btn-ghost'}`}>{x.label}</button>
        ))}
        {list.length > 1 && list.length <= 4 && (
          <button onClick={() => setCompare(c => !c)} className={`btn !py-1 !px-2.5 text-sm ml-auto ${compare ? 'btn-soft' : 'btn-ghost'}`}>{compare ? '◀ Xem từng âm' : '⇆ Đặt cạnh nhau'}</button>
        )}
      </div>
      {compare ? <CompareGrid sounds={list} /> : (
        <div className="grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-4">
          <ArticulationPlayer key={s.id} steps={s.steps} still={s.still} say={s.ex} />
          <SoundInfo s={s} />
        </div>
      )}
    </div>
  );
}

function CompareGrid({ sounds }: { sounds: Sound[] }) {
  return (
    <div className={`grid gap-3 ${sounds.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
      {sounds.map(x => (
        <div key={x.id} className="rounded-xl bg-white border border-stone-200 p-2">
          <div className="flex items-baseline gap-2 mb-1"><span className="font-bold text-lg">{x.label}</span><span className="han text-lg">{x.ex}</span><span className="text-sm text-stone-500">{x.py}</span></div>
          <ArticulationPlayer steps={x.steps} still={x.still} say={x.ex} compact />
          <div className="text-xs text-stone-600 mt-2">{x.place}. {x.manner}.</div>
        </div>
      ))}
    </div>
  );
}

/** Every sound grouped, plus ready-made comparisons of easily confused sounds. */
export function ArticulationAtlas() {
  const tabs = [...SOUND_GROUPS, 'Cặp dễ nhầm'];
  const [tab, setTab] = useState(tabs[0]);
  const [pair, setPair] = useState(0);
  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-1">
        {tabs.map(t => <button key={t} onClick={() => setTab(t)} className={`btn !py-1 !px-3 text-sm ${tab === t ? 'btn-soft ring-2 ring-brand/30' : 'btn-ghost'}`}>{t}</button>)}
      </div>
      {tab === 'Cặp dễ nhầm' ? (
        <div className="mt-3">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {CONTRASTS.map((c, i) => <button key={c.title} onClick={() => setPair(i)} className={`btn !py-1 !px-2.5 text-sm ${pair === i ? 'btn-primary' : 'btn-ghost'}`}>{c.title}</button>)}
          </div>
          <CompareGrid key={pair} sounds={CONTRASTS[pair].ids.map(id => SOUND[id])} />
        </div>
      ) : <ArticulationBox key={tab} ids={SOUNDS.filter(s => s.group === tab).map(s => s.id)} title={tab} />}
    </div>
  );
}
