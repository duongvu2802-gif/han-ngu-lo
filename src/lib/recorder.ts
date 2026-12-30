// Microphone permission + recording (MediaRecorder) + PCM decoding for pitch analysis.

export type MicState = 'unknown' | 'prompt' | 'granted' | 'denied' | 'unsupported' | 'insecure';

export async function micState(): Promise<MicState> {
  if (!window.isSecureContext) return 'insecure';
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return 'unsupported';
  try {
    const st = await navigator.permissions.query({ name: 'microphone' as PermissionName });
    return st.state as MicState;
  } catch { return 'unknown'; }
}

let stream: MediaStream | null = null;
export async function requestMic(): Promise<MediaStream> {
  if (stream && stream.getAudioTracks().some(t => t.readyState === 'live')) return stream;
  stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  return stream;
}
export function releaseMic() { stream?.getTracks().forEach(t => t.stop()); stream = null; }

export interface Recording { blob: Blob; url: string; pcm: Float32Array; sampleRate: number; duration: number }

/**
 * Records until stop() is called, maxMs elapses, or ~1.2 s of silence follows speech.
 * onLevel receives the input volume (0..1) for a live meter.
 */
export function startRecording(opts: { maxMs?: number; onLevel?: (v: number) => void; autoStop?: boolean } = {}) {
  let stopFn: () => void = () => {};
  const done = new Promise<Recording>((resolve, reject) => {
    requestMic().then(s => {
      const rec = new MediaRecorder(s);
      const chunks: BlobPart[] = [];
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(s);
      const an = ctx.createAnalyser(); an.fftSize = 1024; src.connect(an);
      const buf = new Float32Array(an.fftSize);
      let raf = 0, heard = false, silentSince = 0; const t0 = performance.now();
      const tick = () => {
        an.getFloatTimeDomainData(buf);
        let sum = 0; for (const x of buf) sum += x * x;
        const rms = Math.sqrt(sum / buf.length); const lvl = Math.min(1, rms * 8);
        opts.onLevel?.(lvl);
        const now = performance.now();
        if (lvl > 0.08) { heard = true; silentSince = 0; } else if (heard && !silentSince) silentSince = now;
        if ((opts.autoStop !== false && heard && silentSince && now - silentSince > 1200) || now - t0 > (opts.maxMs ?? 8000)) { stopFn(); return; }
        raf = requestAnimationFrame(tick);
      };
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = async () => {
        cancelAnimationFrame(raf); opts.onLevel?.(0);
        try {
          const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
          const audio = await ctx.decodeAudioData(await blob.arrayBuffer());
          const pcm = audio.getChannelData(0).slice();
          resolve({ blob, url: URL.createObjectURL(blob), pcm, sampleRate: audio.sampleRate, duration: audio.duration });
        } catch (e) { reject(e); } finally { ctx.close(); }
      };
      stopFn = () => { if (rec.state === 'recording') rec.stop(); };
      rec.start();
      raf = requestAnimationFrame(tick);
    }, reject);
  });
  return { done, stop: () => stopFn() };
}

export function micErrorMessage(e: unknown) {
  const name = (e as DOMException)?.name;
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Bạn đã chặn quyền dùng micro. Bấm vào biểu tượng ổ khóa 🔒 cạnh thanh địa chỉ → Micro → Cho phép, rồi tải lại trang.';
  if (name === 'NotFoundError') return 'Không tìm thấy micro. Hãy cắm tai nghe có micro hoặc kiểm tra cài đặt âm thanh.';
  if (name === 'NotReadableError') return 'Micro đang bị ứng dụng khác sử dụng.';
  return `Không dùng được micro: ${(e as Error)?.message || e}`;
}
