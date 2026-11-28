const SATUAN = [
  'nol',
  'satu',
  'dua',
  'tiga',
  'empat',
  'lima',
  'enam',
  'tujuh',
  'delapan',
  'sembilan',
  'sepuluh',
  'sebelas',
];

export function angkaKeKata(n: number): string {
  const num = Math.floor(Math.max(0, Math.min(59, n)));
  if (num < 12) return SATUAN[num];
  if (num < 20) return `${SATUAN[num - 10]} belas`;
  const puluhan = Math.floor(num / 10);
  const sisa = num % 10;
  return sisa === 0 ? `${SATUAN[puluhan]} puluh` : `${SATUAN[puluhan]} puluh ${SATUAN[sisa]}`;
}

export function getPeriodeHari(hour24: number): 'pagi' | 'siang' | 'sore' | 'malam' {
  if (hour24 >= 0 && hour24 < 11) return 'pagi';
  if (hour24 >= 11 && hour24 < 15) return 'siang';
  if (hour24 >= 15 && hour24 < 19) return 'sore';
  return 'malam';
}

/**
 * Menghasilkan kalimat waktu bahasa Indonesia lengkap hingga detik.
 */
export function formatWaktuSuara(date: Date, use24Hour: boolean): string {
  const jam24 = date.getHours();
  const menit = date.getMinutes();
  const detik = date.getSeconds();

  let jamKata: string;
  let akhiranPeriode = '';

  if (use24Hour) {
    jamKata = jam24 === 0 ? 'nol nol' : angkaKeKata(jam24);
  } else {
    const jam12 = jam24 % 12 === 0 ? 12 : jam24 % 12;
    jamKata = angkaKeKata(jam12);
    akhiranPeriode = ` ${getPeriodeHari(jam24)}`;
  }

  const bagianMenit = menit === 0 ? 'tepat' : `lewat ${angkaKeKata(menit)} menit`;
  const bagianDetik = `${angkaKeKata(detik)} detik`;

  if (menit === 0) {
    return `Sekarang pukul ${jamKata}${akhiranPeriode} tepat, ${bagianDetik}.`;
  }
  return `Sekarang pukul ${jamKata} ${bagianMenit}, ${bagianDetik}${akhiranPeriode}.`;
}

export function formatTanggalIndonesia(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatDigitalIndonesia(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Suara detik jam dinding mekanik/kuarsa yang halus & realistis via Web Audio API.
 */
export function playTickSound(isTwelveMark = false): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(isTwelveMark ? 1450 : 1180, now);
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.022);

  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1600, now);
  filter.Q.setValueAtTime(2.5, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(isTwelveMark ? 0.08 : 0.048, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.032);
}

/**
 * Nada lonceng singkat lembut sebelum suara penyebut waktu.
 */
export function playChimeIntro(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const notes = [659.25, 880]; // E5 -> A5 gentle chime
  notes.forEach((freq, idx) => {
    const start = now + idx * 0.11;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.055, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.38);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.4);
  });
}

export function speakIndonesianTime(
  date: Date,
  use24Hour: boolean,
  callbacks: {
    onStart?: (spokenText: string) => void;
    onEnd?: () => void;
  }
): { text: string; cancel: () => void } {
  const text = formatWaktuSuara(date, use24Hour);
  let cancelled = false;
  let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

  callbacks.onStart?.(text);
  playChimeIntro();

  if (typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined') {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'id-ID';
      utterance.rate = 0.94;
      utterance.pitch = 1.02;

      const voices = window.speechSynthesis.getVoices();
      const indonesianVoice =
        voices.find((v) => v.lang.toLowerCase() === 'id-id') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('id')) ||
        voices.find((v) => v.name.toLowerCase().includes('indonesia'));

      if (indonesianVoice) {
        utterance.voice = indonesianVoice;
      }

      let finished = false;
      const finish = () => {
        if (finished || cancelled) return;
        finished = true;
        if (fallbackTimer !== null) globalThis.clearTimeout(fallbackTimer);
        callbacks.onEnd?.();
      };

      utterance.onend = finish;
      utterance.onerror = finish;

      // Safety fallback in case browser speech engine stalls or has no voices
      fallbackTimer = globalThis.setTimeout(finish, 6500);

      // Slight delay after chime so chime and voice don't collide
      globalThis.setTimeout(() => {
        if (!cancelled) {
          window.speechSynthesis.speak(utterance);
        }
      }, 220);
    } catch {
      fallbackTimer = globalThis.setTimeout(() => {
        if (!cancelled) callbacks.onEnd?.();
      }, 3600);
    }
  } else {
    fallbackTimer = globalThis.setTimeout(() => {
      if (!cancelled) callbacks.onEnd?.();
    }, 3600);
  }

  return {
    text,
    cancel: () => {
      cancelled = true;
      if (fallbackTimer !== null) globalThis.clearTimeout(fallbackTimer);
      if (typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined') {
        window.speechSynthesis.cancel();
      }
      callbacks.onEnd?.();
    },
  };
}
