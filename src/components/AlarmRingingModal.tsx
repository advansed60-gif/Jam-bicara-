import { BellRing, Clock, VolumeX } from 'lucide-react';
import { ALARM_SOUND_OPTIONS } from '../utils/alarmSounds';
import { AlarmItem } from './AlarmPanel';

interface AlarmRingingModalProps {
  alarm: AlarmItem | null;
  onDismiss: () => void;
  onSnooze: () => void;
  isDarkBg: boolean;
}

export function AlarmRingingModal({
  alarm,
  onDismiss,
  onSnooze,
  isDarkBg,
}: AlarmRingingModalProps) {
  if (!alarm) return null;

  const soundName =
    ALARM_SOUND_OPTIONS.find((s) => s.id === alarm.soundId)?.name ?? 'Lonceng Istana';

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="ringing-alarm-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
    >
      <div
        className={`w-full max-w-sm rounded-2xl border p-6 sm:p-7 shadow-2xl text-center space-y-5 ${
          isDarkBg
            ? 'bg-zinc-900 border-amber-400/40 text-stone-100'
            : 'bg-white border-amber-600/35 text-stone-900'
        }`}
      >
        <div className="mx-auto w-14 h-14 rounded-full bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-500">
          <BellRing className="w-7 h-7 animate-bounce" />
        </div>

        <div className="space-y-1">
          <div className="text-xs font-medium text-amber-500">
            Alarm Pengingat · {soundName}
          </div>
          <div className="font-mono text-4xl font-semibold tabular-nums">
            {alarm.time}
          </div>
          <h2 id="ringing-alarm-title" className="font-serif text-2xl font-semibold pt-1">
            {alarm.label}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onSnooze}
            className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
              isDarkBg
                ? 'border-white/15 bg-white/5 hover:bg-white/10 text-stone-100'
                : 'border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-900'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Tunda 5 Menit</span>
          </button>

          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <VolumeX className="w-4 h-4" />
            <span>Matikan</span>
          </button>
        </div>
      </div>
    </div>
  );
}
