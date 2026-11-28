import { formatWaktuSuara } from './indonesianTime';

export type AlarmSoundId =
  | 'lonceng-istana'
  | 'dentang-klasik'
  | 'kristal-lembut'
  | 'suara-indonesia';

export interface AlarmSoundOption {
  id: AlarmSoundId;
  name: string;
  description: string;
}

export const ALARM_SOUND_OPTIONS: AlarmSoundOption[] = [
  {
    id: 'lonceng-istana',
    name: 'Lonceng Istana',
    description: 'Melodi lonceng Westminster bernada hangat',
  },
  {
    id: 'dentang-klasik',
    name: 'Dentang Jam Klasik',
    description: 'Ketukan lonceng kuningan jam dinding antik',
  },
  {
    id: 'kristal-lembut',
    name: 'Melodi Kristal Lembut',
    description: 'Dentingan kristal ringan dan menenangkan',
  },
  {
    id: 'suara-indonesia',
    name: 'Pengingat Suara Indonesia',
    description: 'Lonceng singkat diikuti suara waktu dan pengingat',
  },
];

let alarmAudioCtx: AudioContext | null = null;

function getAlarmAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!alarmAudioCtx) {
    alarmAudioCtx = new Ctx();
  }
  if (alarmAudioCtx.state === 'suspended') {
    alarmAudioCtx.resume().catch(() => {});
  }
  return alarmAudioCtx;
}

export function unlockAlarmAudio(): void {
  getAlarmAudioContext();
}

function playBellTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  volume: number,
  type: OscillatorType = 'sine'
) {
  const start = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();
  const harmonicGain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  harmonic.type = 'sine';
  harmonic.frequency.setValueAtTime(freq * 2, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  harmonicGain.gain.setValueAtTime(0.0001, start);
  harmonicGain.gain.linearRampToValueAtTime(volume * 0.25, start + 0.01);
  harmonicGain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec * 0.55);

  osc.connect(gain);
  harmonic.connect(harmonicGain);
  gain.connect(ctx.destination);
  harmonicGain.connect(ctx.destination);

  osc.start(start);
  harmonic.start(start);
  osc.stop(start + durationSec + 0.05);
  harmonic.stop(start + durationSec + 0.05);
}

function playSingleBurst(soundId: AlarmSoundId, label?: string, use24Hour = false): void {
  const ctx = getAlarmAudioContext();

  if (soundId === 'lonceng-istana') {
    if (!ctx) return;
    // Westminster chime motif: E5 - C5 - D5 - G4
    playBellTone(ctx, 659.25, 0.0, 0.75, 0.16, 'triangle');
    playBellTone(ctx, 523.25, 0.38, 0.75, 0.15, 'triangle');
    playBellTone(ctx, 587.33, 0.76, 0.75, 0.15, 'triangle');
    playBellTone(ctx, 392.0, 1.14, 1.25, 0.18, 'triangle');
    return;
  }

  if (soundId === 'dentang-klasik') {
    if (!ctx) return;
    // Deep antique pendulum strike double chime
    playBellTone(ctx, 329.63, 0.0, 1.1, 0.22, 'triangle');
    playBellTone(ctx, 493.88, 0.0, 0.65, 0.09, 'sine');
    playBellTone(ctx, 329.63, 0.65, 1.2, 0.2, 'triangle');
    playBellTone(ctx, 493.88, 0.65, 0.7, 0.08, 'sine');
    return;
  }

  if (soundId === 'kristal-lembut') {
    if (!ctx) return;
    // Gentle ascending crystal arpeggio
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((n, idx) => {
      playBellTone(ctx, n, idx * 0.18, 0.85, 0.12, 'sine');
    });
    return;
  }

  // suara-indonesia
  if (ctx) {
    playBellTone(ctx, 659.25, 0.0, 0.45, 0.13, 'sine');
    playBellTone(ctx, 880.0, 0.16, 0.55, 0.14, 'sine');
  }
  if (typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined') {
    try {
      window.speechSynthesis.cancel();
      const timeSentence = formatWaktuSuara(new Date(), use24Hour);
      const cleanLabel = label?.trim() ? `Pengingat: ${label.trim()}. ` : 'Alarm berbunyi. ';
      const utterance = new SpeechSynthesisUtterance(`${cleanLabel}${timeSentence}`);
      utterance.lang = 'id-ID';
      utterance.rate = 0.95;
      const voices = window.speechSynthesis.getVoices();
      const idVoice =
        voices.find((v) => v.lang.toLowerCase() === 'id-id') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('id'));
      if (idVoice) utterance.voice = idVoice;
      globalThis.setTimeout(() => {
        window.speechSynthesis.speak(utterance);
      }, 260);
    } catch {
      // Ignore speech fallback errors
    }
  }
}

export function previewAlarmSound(soundId: AlarmSoundId): void {
  playSingleBurst(soundId, 'Contoh suara pengingat');
}

export function startAlarmLoop(
  soundId: AlarmSoundId,
  label: string,
  use24Hour: boolean
): () => void {
  let stopped = false;

  playSingleBurst(soundId, label, use24Hour);

  const intervalMs = soundId === 'suara-indonesia' ? 6000 : 2800;
  const intervalId = globalThis.setInterval(() => {
    if (!stopped) {
      playSingleBurst(soundId, label, use24Hour);
    }
  }, intervalMs);

  return () => {
    stopped = true;
    globalThis.clearInterval(intervalId);
    if (typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined') {
      window.speechSynthesis.cancel();
    }
  };
}
