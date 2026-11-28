import { Bell, Plus, Trash2, Volume2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import {
  ALARM_SOUND_OPTIONS,
  AlarmSoundId,
  previewAlarmSound,
  unlockAlarmAudio,
} from '../utils/alarmSounds';

export interface AlarmItem {
  id: string;
  time: string; // "HH:MM"
  label: string;
  soundId: AlarmSoundId;
  enabled: boolean;
}

interface AlarmPanelProps {
  alarms: AlarmItem[];
  onAddAlarm: (alarm: Omit<AlarmItem, 'id' | 'enabled'>) => void;
  onToggleAlarm: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
  isDarkBg: boolean;
}

function getDefaultNextMinuteTime(): string {
  const d = new Date(Date.now() + 60_000);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function AlarmPanel({
  alarms,
  onAddAlarm,
  onToggleAlarm,
  onDeleteAlarm,
  isDarkBg,
}: AlarmPanelProps) {
  const [timeInput, setTimeInput] = useState<string>(() => getDefaultNextMinuteTime());
  const [labelInput, setLabelInput] = useState<string>('');
  const [soundId, setSoundId] = useState<AlarmSoundId>('lonceng-istana');

  const textSecondary = isDarkBg ? 'text-stone-300' : 'text-stone-600';
  const textMuted = isDarkBg ? 'text-stone-400' : 'text-stone-500';
  const borderHairline = isDarkBg ? 'border-white/12' : 'border-stone-900/12';
  const inputBg = isDarkBg
    ? 'bg-black/35 border-white/15 text-stone-100 placeholder:text-stone-500'
    : 'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400';
  const itemBg = isDarkBg
    ? 'bg-white/5 border-white/10'
    : 'bg-stone-50/90 border-stone-200';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!timeInput) return;
    unlockAlarmAudio();
    onAddAlarm({
      time: timeInput,
      label: labelInput.trim() || 'Pengingat Waktu',
      soundId,
    });
    setLabelInput('');
  };

  const handlePreview = () => {
    unlockAlarmAudio();
    previewAlarmSound(soundId);
  };

  return (
    <div className="space-y-5">
      {/* Form Tambah Alarm */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="alarm-time-input"
              className={`block text-xs font-medium mb-1.5 ${textSecondary}`}
            >
              Waktu Pengingat
            </label>
            <input
              id="alarm-time-input"
              type="time"
              required
              value={timeInput}
              onChange={(e) => setTimeInput(e.target.value)}
              className={`w-full h-11 px-3 rounded-lg border font-mono text-sm tabular-nums focus:outline-2 focus:outline-amber-500 ${inputBg}`}
            />
          </div>

          <div>
            <label
              htmlFor="alarm-label-input"
              className={`block text-xs font-medium mb-1.5 ${textSecondary}`}
            >
              Catatan (Opsional)
            </label>
            <input
              id="alarm-label-input"
              type="text"
              maxLength={40}
              placeholder="Mis. Waktunya Istirahat"
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              className={`w-full h-11 px-3 rounded-lg border text-sm focus:outline-2 focus:outline-amber-500 ${inputBg}`}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="alarm-sound-select"
              className={`text-xs font-medium ${textSecondary}`}
            >
              Suara Notifikasi
            </label>
            <button
              type="button"
              onClick={handlePreview}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-500 hover:text-amber-400 transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Coba Suara</span>
            </button>
          </div>
          <select
            id="alarm-sound-select"
            value={soundId}
            onChange={(e) => setSoundId(e.target.value as AlarmSoundId)}
            className={`w-full h-11 px-3 rounded-lg border text-sm focus:outline-2 focus:outline-amber-500 ${inputBg}`}
          >
            {ALARM_SOUND_OPTIONS.map((opt) => (
              <option
                key={opt.id}
                value={opt.id}
                className={isDarkBg ? 'bg-zinc-900 text-stone-100' : 'bg-white text-stone-900'}
              >
                {opt.name} — {opt.description}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <Plus className="w-4 h-4" />
          <span>Pasang Alarm</span>
        </button>
      </form>

      {/* Daftar Alarm Tersimpan */}
      <div className={`pt-3 border-t ${borderHairline}`}>
        <div className="flex items-center justify-between mb-2.5">
          <span className={`text-xs font-semibold ${textSecondary}`}>
            Daftar Pengingat
          </span>
          <span className={`text-xs tabular-nums ${textMuted}`}>
            {alarms.filter((a) => a.enabled).length} aktif
          </span>
        </div>

        {alarms.length === 0 ? (
          <div className={`p-4 rounded-xl border text-center text-xs ${itemBg} ${textMuted}`}>
            Belum ada alarm yang dipasang. Atur waktu pengingat di atas.
          </div>
        ) : (
          <div className="space-y-2 max-h-52 overflow-y-auto pr-0.5">
            {alarms.map((alarm) => {
              const soundName =
                ALARM_SOUND_OPTIONS.find((s) => s.id === alarm.soundId)?.name ??
                'Lonceng Istana';
              return (
                <div
                  key={alarm.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-opacity ${itemBg} ${
                    alarm.enabled ? 'opacity-100' : 'opacity-60'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-lg font-semibold tabular-nums">
                        {alarm.time}
                      </span>
                      <span className="text-xs font-medium truncate">
                        {alarm.label}
                      </span>
                    </div>
                    <div className={`text-[11px] mt-0.5 flex items-center gap-1.5 ${textMuted}`}>
                      <Bell className="w-3 h-3 shrink-0" />
                      <span className="truncate">{soundName}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={alarm.enabled}
                      aria-label={`Aktifkan alarm ${alarm.time}`}
                      onClick={() => {
                        unlockAlarmAudio();
                        onToggleAlarm(alarm.id);
                      }}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center ${
                        alarm.enabled
                          ? 'bg-amber-600 justify-end'
                          : isDarkBg
                          ? 'bg-white/15 justify-start'
                          : 'bg-stone-300 justify-start'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                    </button>

                    <button
                      type="button"
                      aria-label={`Hapus alarm ${alarm.time}`}
                      onClick={() => onDeleteAlarm(alarm.id)}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                        isDarkBg
                          ? 'hover:bg-red-500/20 text-stone-400 hover:text-red-300'
                          : 'hover:bg-red-50 text-stone-500 hover:text-red-600'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
