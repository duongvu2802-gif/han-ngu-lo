import { useEffect, useState } from 'react';
import { getDict } from '../lib/data';
import type { DictEntry } from '../lib/types';
import { Pinyin, SpeakButton } from './Han';

/** Longest dictionary match starting at index i of text. */
export async function lookupAt(text: string, i: number) {
  const d = await getDict();
  for (let len = Math.min(d.maxLen, text.length - i); len >= 1; len--) {
    const w = text.slice(i, i + len); const e = d.bySimp.get(w);
    if (e) return { word: w, entries: e };
  }
  return null;
}

/** Forward maximum matching segmentation with the full dictionary. */
export async function segmentText(text: string) {
  const d = await getDict();
  const out: { w: string; e?: DictEntry[] }[] = [];
  for (let i = 0; i < text.length;) {
    let found = false;
    if (/\p{Script=Han}/u.test(text[i])) {
      for (let len = Math.min(d.maxLen, text.length - i); len >= 1; len--) {
        const w = text.slice(i, i + len); const e = d.bySimp.get(w);
        if (e) { out.push({ w, e }); i += len; found = true; break; }
      }
    }
    if (!found) { out.push({ w: text[i] }); i++; }
  }
  return out;
}

export function EntryList({ entries, max = 4 }: { entries: DictEntry[]; max?: number }) {
  return (
    <div className="space-y-2">
      {entries.slice(0, max).map((e, i) => (
        <div key={i}>
          <div className="flex items-center gap-2"><span className="han text-2xl">{e.s}</span>{e.t !== e.s && <span className="han text-stone-400">{e.t}</span>}<Pinyin py={e.py.replace(/ /g, '')} /><SpeakButton text={e.s} size="sm" /></div>
          <div className="text-sm text-stone-700">{e.vi.split(' / ').slice(0, 6).join('; ')}</div>
        </div>
      ))}
    </div>
  );
}

/** Floating popup showing the dictionary entry for the word at a clicked position. */
export function LookupPopup({ text, index, onClose }: { text: string; index: number; onClose: () => void }) {
  const [res, setRes] = useState<{ word: string; entries: DictEntry[] } | null | undefined>(undefined);
  useEffect(() => { setRes(undefined); lookupAt(text, index).then(setRes); }, [text, index]);
  return (
    <div className="fixed inset-x-0 bottom-0 sm:bottom-6 sm:right-6 sm:left-auto sm:w-96 z-40 card p-4 shadow-2xl pop max-h-[60vh] overflow-auto" role="dialog">
      <div className="flex items-start"><div className="text-xs text-stone-400 flex-1">Tra từ (CVDICT)</div><button className="text-stone-400 hover:text-ink" onClick={onClose} aria-label="Đóng">✕</button></div>
      {res === undefined ? <div className="text-stone-500 text-sm py-3">Đang tải từ điển…</div>
        : res === null ? <div className="text-stone-500 text-sm py-3">Không tìm thấy.</div>
          : <EntryList entries={res.entries} />}
    </div>
  );
}
