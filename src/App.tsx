import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Palette,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlarmItem, AlarmPanel } from './components/AlarmPanel';
import { AlarmRingingModal } from './components/AlarmRingingModal';
import { AnalogClockStage, MovementMode } from './components/AnalogClockStage';
import {
  BackgroundConfig,
  BackgroundSettingsDrawer,
} from './components/BackgroundSettingsDrawer';
import {
  BACKGROUND_PRESETS,
  CLOCK_DESIGNS,
  ClockDesign,
} from './data/clocks';
import { startAlarmLoop, unlockAlarmAudio } from './utils/alarmSounds';
import { isColorDark } from './utils/colorUtils';
import {
  formatDigitalIndonesia,
  formatTanggalIndonesia,
  speakIndonesianTime,
} from './utils/indonesianTime';

const STORAGE_KEY = 'horologi-istana-prefs-v1';
const ALARMS_STORAGE_KEY = 'horologi-istana-alarms-v1';

const DEFAULT_BG_CONFIG: BackgroundConfig = {
  mode: 'preset',
  presetId: 'obsidian-malam',
  customColor: '#1E242B',
  customImageUrl: null,
  spotlightEnabled: true,
  textureEnabled: true,
  imageDim: 0.35,
};

interface SavedPrefs {
  clockId: string;
  bgConfig: BackgroundConfig;
  movementMode: MovementMode;
  tickSoundEnabled: boolean;
  use24HourSpeech: boolean;
  clockScale: number;
}

function loadPrefs(): Partial<SavedPrefs> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<SavedPrefs>;
  } catch {
    return {};
  }
}

function loadAlarms(): AlarmItem[] {
  try {
    const raw = localStorage.getItem(ALARMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AlarmItem[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const initialPrefs = useMemo(() => loadPrefs(), []);

  const [selectedClockId, setSelectedClockId] = useState<string>(
    () =>
      CLOCK_DESIGNS.find((c) => c.id === initialPrefs.clockId)?.id ??
      CLOCK_DESIGNS[0].id
  );
  const [bgConfig, setBgConfig] = useState<BackgroundConfig>(() => ({
    ...DEFAULT_BG_CONFIG,
    ...(initialPrefs.bgConfig ?? {}),
  }));
  const [movementMode, setMovementMode] = useState<MovementMode>(
    () => initialPrefs.movementMode ?? 'tick'
  );
  const [tickSoundEnabled, setTickSoundEnabled] = useState<boolean>(
    () => initialPrefs.tickSoundEnabled ?? false
  );
  const [use24HourSpeech, setUse24HourSpeech] = useState<boolean>(
    () => initialPrefs.use24HourSpeech ?? false
  );
  const [clockScale, setClockScale] = useState<number>(
    () => initialPrefs.clockScale ?? 1
  );

  const [now, setNow] = useState<Date>(() => new Date());
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [spokenCaption, setSpokenCaption] = useState<string | null>(null);
  const [panelTab, setPanelTab] = useState<'kontrol' | 'alarm'>('kontrol');
  const [alarms, setAlarms] = useState<AlarmItem[]>(() => loadAlarms());
  const [ringingAlarm, setRingingAlarm] = useState<AlarmItem | null>(null);

  const speechCancelRef = useRef<(() => void) | null>(null);
  const stopAlarmAudioRef = useRef<(() => void) | null>(null);
  const triggeredMinuteRef = useRef<string>('');
  const galleryRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const controlCardRef = useRef<HTMLDivElement>(null);

  const activeClockIndex = useMemo(
    () =>
      Math.max(
        0,
        CLOCK_DESIGNS.findIndex((c) => c.id === selectedClockId)
      ),
    [selectedClockId]
  );
  const activeClock: ClockDesign = CLOCK_DESIGNS[activeClockIndex];

  // Persist user preferences
  useEffect(() => {
    try {
      const payload: SavedPrefs = {
        clockId: selectedClockId,
        bgConfig,
        movementMode,
        tickSoundEnabled,
        use24HourSpeech,
        clockScale,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors (e.g. very large uploaded wallpaper)
    }
  }, [
    selectedClockId,
    bgConfig,
    movementMode,
    tickSoundEnabled,
    use24HourSpeech,
    clockScale,
  ]);

  // Persist alarms
  useEffect(() => {
    try {
      localStorage.setItem(ALARMS_STORAGE_KEY, JSON.stringify(alarms));
    } catch {
      // Ignore storage errors
    }
  }, [alarms]);

  // Preload speech voices in Chromium browsers
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      speechCancelRef.current?.();
      stopAlarmAudioRef.current?.();
    };
  }, []);

  // Check alarms on every second update
  useEffect(() => {
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const currentHHMM = `${hh}:${mm}`;
    const minuteKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${currentHHMM}`;

    if (triggeredMinuteRef.current === minuteKey) return;

    const matched = alarms.find((a) => a.enabled && a.time === currentHHMM);
    if (!matched) return;

    triggeredMinuteRef.current = minuteKey;
    stopAlarmAudioRef.current?.();
    speechCancelRef.current?.();
    setIsSpeaking(false);

    setRingingAlarm(matched);
    stopAlarmAudioRef.current = startAlarmLoop(
      matched.soundId,
      matched.label,
      use24HourSpeech
    );

    const autoStopTimer = globalThis.setTimeout(() => {
      stopAlarmAudioRef.current?.();
      stopAlarmAudioRef.current = null;
    }, 60_000);

    return () => {
      globalThis.clearTimeout(autoStopTimer);
    };
  }, [now, alarms, use24HourSpeech]);

  const handleTimeTick = useCallback((tickDate: Date) => {
    setNow(tickDate);
  }, []);

  const handleSpeakTime = useCallback(() => {
    if (isSpeaking) {
      speechCancelRef.current?.();
      speechCancelRef.current = null;
      setIsSpeaking(false);
      return;
    }

    const currentMoment = new Date();
    setNow(currentMoment);

    const handle = speakIndonesianTime(currentMoment, use24HourSpeech, {
      onStart: (text) => {
        setIsSpeaking(true);
        setSpokenCaption(text);
      },
      onEnd: () => {
        setIsSpeaking(false);
        speechCancelRef.current = null;
      },
    });

    speechCancelRef.current = handle.cancel;
  }, [isSpeaking, use24HourSpeech]);

  const handlePrevClock = () => {
    const prevIdx =
      (activeClockIndex - 1 + CLOCK_DESIGNS.length) % CLOCK_DESIGNS.length;
    setSelectedClockId(CLOCK_DESIGNS[prevIdx].id);
  };

  const handleNextClock = () => {
    const nextIdx = (activeClockIndex + 1) % CLOCK_DESIGNS.length;
    setSelectedClockId(CLOCK_DESIGNS[nextIdx].id);
  };

  const handleAddAlarm = useCallback(
    (newAlarm: Omit<AlarmItem, 'id' | 'enabled'>) => {
      const item: AlarmItem = {
        ...newAlarm,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        enabled: true,
      };
      setAlarms((prev) =>
        [...prev, item].sort((a, b) => a.time.localeCompare(b.time))
      );
      // Allow re-triggering if user explicitly sets an alarm for the current minute
      triggeredMinuteRef.current = '';
    },
    []
  );

  const handleToggleAlarm = useCallback((id: string) => {
    setAlarms((prev) =>
      prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
  }, []);

  const handleDeleteAlarm = useCallback((id: string) => {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const handleDismissAlarm = useCallback(() => {
    stopAlarmAudioRef.current?.();
    stopAlarmAudioRef.current = null;
    setRingingAlarm(null);
  }, []);

  const handleSnoozeAlarm = useCallback(() => {
    if (!ringingAlarm) return;
    stopAlarmAudioRef.current?.();
    stopAlarmAudioRef.current = null;

    const snoozeDate = new Date(Date.now() + 5 * 60_000);
    const hh = String(snoozeDate.getHours()).padStart(2, '0');
    const mm = String(snoozeDate.getMinutes()).padStart(2, '0');
    const snoozeItem: AlarmItem = {
      id: `snooze-${Date.now()}`,
      time: `${hh}:${mm}`,
      label: `${ringingAlarm.label} (Tunda)`,
      soundId: ringingAlarm.soundId,
      enabled: true,
    };
    setAlarms((prev) =>
      [...prev, snoozeItem].sort((a, b) => a.time.localeCompare(b.time))
    );
    setRingingAlarm(null);
  }, [ringingAlarm]);

  const activeAlarms = useMemo(
    () => alarms.filter((a) => a.enabled),
    [alarms]
  );

  // Resolve current background appearance & adaptive UI contrast
  const activePreset = useMemo(
    () =>
      BACKGROUND_PRESETS.find((p) => p.id === bgConfig.presetId) ??
      BACKGROUND_PRESETS[0],
    [bgConfig.presetId]
  );

  const effectiveBgColor =
    bgConfig.mode === 'custom-color'
      ? bgConfig.customColor
      : bgConfig.mode === 'custom-image'
      ? '#121212'
      : activePreset.bgColor;

  const isDarkBg =
    bgConfig.mode === 'custom-image' ? true : isColorDark(effectiveBgColor);

  const spotlightColor =
    bgConfig.mode === 'preset'
      ? activePreset.spotlightColor
      : isDarkBg
      ? 'rgba(255, 240, 200, 0.14)'
      : 'rgba(255, 255, 255, 0.72)';

  // Adaptive design tokens
  const textPrimary = isDarkBg ? 'text-stone-100' : 'text-stone-900';
  const textSecondary = isDarkBg ? 'text-stone-300' : 'text-stone-600';
  const textMuted = isDarkBg ? 'text-stone-400' : 'text-stone-500';
  const borderHairline = isDarkBg ? 'border-white/12' : 'border-stone-900/12';
  const panelSurface = isDarkBg
    ? 'bg-zinc-900/55 border-white/12'
    : 'bg-white/65 border-stone-900/10';
  const controlSegmentedBg = isDarkBg ? 'bg-black/35' : 'bg-stone-200/75';
  const controlActiveTab = isDarkBg
    ? 'bg-zinc-800 text-amber-300 shadow-sm'
    : 'bg-white text-stone-900 shadow-sm';
  const controlInactiveTab = isDarkBg
    ? 'text-stone-400 hover:text-stone-100'
    : 'text-stone-600 hover:text-stone-900';

  return (
    <div
      className={`min-h-screen relative flex flex-col transition-colors duration-500 ${textPrimary}`}
      style={{ backgroundColor: effectiveBgColor }}
    >
      {/* Custom uploaded background image layer */}
      {bgConfig.mode === 'custom-image' && bgConfig.customImageUrl && (
        <div className="fixed inset-0 z-0 pointer-events-none">
          <img
            src={bgConfig.customImageUrl}
            alt="Latar belakang dinding kustom"
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 transition-opacity duration-300"
            style={{ backgroundColor: `rgba(0, 0, 0, ${bgConfig.imageDim})` }}
          />
        </div>
      )}

      {/* Subtle plaster wall texture */}
      {bgConfig.textureEnabled && bgConfig.mode !== 'custom-image' && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none wall-plaster-texture opacity-60"
        />
      )}

      {/* Ambient gallery spotlight behind the clock */}
      {bgConfig.spotlightEnabled && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none transition-all duration-500"
          style={{
            background: `radial-gradient(circle at 38% 42%, ${spotlightColor} 0%, transparent 58%)`,
          }}
        />
      )}

      {/* TOP BAR CONTRACT: 3 Zones (Wordmark — Nav Links — Primary Action) */}
      <header
        className={`relative z-20 border-b backdrop-blur-md transition-colors ${borderHairline} ${
          isDarkBg ? 'bg-black/20' : 'bg-white/40'
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line wordmark */}
          <a
            href="#jam-utama"
            onClick={(e) => {
              e.preventDefault();
              stageRef.current?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="font-serif text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0"
          >
            Horologi Istana
          </a>

          {/* Zone 2: Clean text navigation links */}
          <nav
            aria-label="Navigasi utama"
            className={`hidden md:flex items-center gap-7 text-sm font-medium ${textSecondary}`}
          >
            <button
              type="button"
              onClick={() =>
                stageRef.current?.scrollIntoView({ behavior: 'smooth' })
              }
              className={`hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                isDarkBg ? 'hover:text-white' : 'hover:text-stone-950'
              }`}
            >
              Jam Utama
            </button>
            <button
              type="button"
              onClick={() =>
                galleryRef.current?.scrollIntoView({ behavior: 'smooth' })
              }
              className={`hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                isDarkBg ? 'hover:text-white' : 'hover:text-stone-950'
              }`}
            >
              Koleksi Desain
            </button>
            <button
              type="button"
              onClick={() => {
                unlockAlarmAudio();
                setPanelTab('alarm');
                controlCardRef.current?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'nearest',
                });
              }}
              className={`hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                isDarkBg ? 'hover:text-white' : 'hover:text-stone-950'
              }`}
            >
              Alarm
            </button>
            <button
              type="button"
              onClick={handleSpeakTime}
              className={`hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                isDarkBg ? 'hover:text-white' : 'hover:text-stone-950'
              }`}
            >
              Suara Waktu
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500 ${
                isDarkBg
                  ? 'bg-white/10 hover:bg-white/16 text-stone-100 border-white/15'
                  : 'bg-stone-900 hover:bg-stone-800 text-white border-stone-900'
              }`}
            >
              <Palette className="w-4 h-4 text-amber-400" />
              <span>Atur Latar</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN SHOWCASE STAGE */}
      <main className="relative z-10 flex-1 flex flex-col">
        <section
          ref={stageRef}
          id="jam-utama"
          className="max-w-7xl w-full mx-auto px-5 sm:px-8 pt-6 pb-10 lg:py-10"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* LEFT / CENTER: THE REAL WORKING ANALOG CLOCK */}
            <div className="lg:col-span-7 flex flex-col items-center justify-center relative">
              <div className="w-full flex items-center justify-center min-h-[340px] sm:min-h-[460px]">
                <AnalogClockStage
                  clock={activeClock}
                  movementMode={movementMode}
                  tickSoundEnabled={tickSoundEnabled}
                  clockScale={clockScale}
                  isDarkBg={isDarkBg}
                  onTimeTick={handleTimeTick}
                />
              </div>

              {/* Quick prev/next arrows beneath clock for effortless switching */}
              <div className="mt-4 flex items-center gap-4">
                <button
                  type="button"
                  onClick={handlePrevClock}
                  aria-label="Desain jam sebelumnya"
                  className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-amber-500 ${panelSurface} ${
                    isDarkBg ? 'hover:bg-white/10' : 'hover:bg-white'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className={`text-xs font-medium tabular-nums ${textMuted}`}>
                  Desain {activeClockIndex + 1} dari {CLOCK_DESIGNS.length}
                </span>
                <button
                  type="button"
                  onClick={handleNextClock}
                  aria-label="Desain jam berikutnya"
                  className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-amber-500 ${panelSurface} ${
                    isDarkBg ? 'hover:bg-white/10' : 'hover:bg-white'
                  }`}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* RIGHT: HOROLOGY CONTROLS, INDONESIAN VOICE & ALARM */}
            <div ref={controlCardRef} className="lg:col-span-5 flex flex-col items-start">
              <div
                className={`w-full rounded-2xl border backdrop-blur-md p-6 sm:p-8 space-y-6 ${panelSurface}`}
              >
                {/* Title & clean unboxed metadata */}
                <div>
                  <div className={`text-xs font-medium ${textMuted}`}>
                    {activeClock.subtitle}
                  </div>
                  <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight mt-1 text-balance">
                    {activeClock.name}
                  </h1>
                  <div className={`mt-2 flex flex-wrap items-center gap-2 text-xs ${textMuted}`}>
                    <span>{activeClock.detail}</span>
                  </div>
                </div>

                <hr className={borderHairline} />

                {/* Live Tabular Digital Reference & Indonesian Date */}
                <div className="space-y-1">
                  <div className={`text-xs ${textMuted}`}>
                    {formatTanggalIndonesia(now)}
                  </div>
                  <div className="font-mono text-4xl sm:text-5xl font-medium tracking-tight tabular-nums">
                    {formatDigitalIndonesia(now)}
                  </div>
                  {activeAlarms.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setPanelTab('alarm')}
                      className="pt-1 inline-flex items-center gap-1.5 text-xs font-medium text-amber-500 hover:underline underline-offset-4"
                    >
                      <Bell className="w-3.5 h-3.5 shrink-0" />
                      <span className="tabular-nums">
                        Alarm aktif: {activeAlarms[0].time} · {activeAlarms[0].label}
                        {activeAlarms.length > 1
                          ? ` (+${activeAlarms.length - 1} lainnya)`
                          : ''}
                      </span>
                    </button>
                  )}
                </div>

                {/* PRIMARY ACTION: SEBUTKAN WAKTU (WITH SECONDS IN INDONESIAN) */}
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={handleSpeakTime}
                    className={`w-full min-h-[48px] px-6 py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-3 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      isSpeaking
                        ? 'bg-amber-500 text-zinc-950 hover:bg-amber-400 shadow-lg shadow-amber-500/20'
                        : 'bg-amber-600 text-white hover:bg-amber-500 shadow-md shadow-amber-900/15'
                    }`}
                  >
                    {isSpeaking ? (
                      <>
                        <Square className="w-4 h-4 fill-current shrink-0" />
                        <span>Hentikan Suara Waktu</span>
                        <span className="flex items-center gap-1 h-4 ml-1" aria-hidden="true">
                          <span className="w-0.5 h-3 bg-zinc-950 rounded-full voice-bar" />
                          <span
                            className="w-0.5 h-4 bg-zinc-950 rounded-full voice-bar"
                            style={{ animationDelay: '0.15s' }}
                          />
                          <span
                            className="w-0.5 h-2.5 bg-zinc-950 rounded-full voice-bar"
                            style={{ animationDelay: '0.3s' }}
                          />
                        </span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-5 h-5 shrink-0" />
                        <span>Sebutkan Waktu Sekarang</span>
                      </>
                    )}
                  </button>

                  {spokenCaption && (
                    <p
                      aria-live="polite"
                      className={`text-xs sm:text-sm leading-relaxed pt-1 ${
                        isSpeaking ? 'text-amber-500 font-medium' : textSecondary
                      }`}
                    >
                      “{spokenCaption}”
                    </p>
                  )}
                </div>

                <hr className={borderHairline} />

                {/* Segmented Switcher: Kontrol Jam vs Alarm */}
                <div className={`grid grid-cols-2 gap-1 p-1 rounded-xl ${controlSegmentedBg}`}>
                  <button
                    type="button"
                    onClick={() => setPanelTab('kontrol')}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      panelTab === 'kontrol' ? controlActiveTab : controlInactiveTab
                    }`}
                  >
                    Kontrol Jam
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      unlockAlarmAudio();
                      setPanelTab('alarm');
                    }}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1.5 ${
                      panelTab === 'alarm' ? controlActiveTab : controlInactiveTab
                    }`}
                  >
                    <Bell className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Alarm{activeAlarms.length > 0 ? ` (${activeAlarms.length})` : ''}
                    </span>
                  </button>
                </div>

                {panelTab === 'kontrol' ? (
                  /* Authentic Wall Clock Controls */
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className={`text-xs font-medium ${textSecondary}`}>
                        Gerak Jarum Detik
                      </span>
                      <div className={`flex items-center gap-1 p-1 rounded-lg ${controlSegmentedBg}`}>
                        <button
                          type="button"
                          onClick={() => setMovementMode('tick')}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                            movementMode === 'tick' ? controlActiveTab : controlInactiveTab
                          }`}
                        >
                          Berdetak
                        </button>
                        <button
                          type="button"
                          onClick={() => setMovementMode('smooth')}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                            movementMode === 'smooth' ? controlActiveTab : controlInactiveTab
                          }`}
                        >
                          Halus
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className={`text-xs font-medium ${textSecondary}`}>
                        Format Suara Waktu
                      </span>
                      <div className={`flex items-center gap-1 p-1 rounded-lg ${controlSegmentedBg}`}>
                        <button
                          type="button"
                          onClick={() => setUse24HourSpeech(false)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                            !use24HourSpeech ? controlActiveTab : controlInactiveTab
                          }`}
                        >
                          12 Jam
                        </button>
                        <button
                          type="button"
                          onClick={() => setUse24HourSpeech(true)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                            use24HourSpeech ? controlActiveTab : controlInactiveTab
                          }`}
                        >
                          24 Jam
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className={`text-xs font-medium ${textSecondary}`}>
                        Suara Detik Jam Dinding
                      </span>
                      <button
                        type="button"
                        onClick={() => setTickSoundEnabled((prev) => !prev)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-500 ${
                          tickSoundEnabled
                            ? 'bg-amber-600/15 border-amber-500/50 text-amber-500'
                            : `${borderHairline} ${textMuted} hover:text-current`
                        }`}
                      >
                        {tickSoundEnabled ? (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Aktif</span>
                          </>
                        ) : (
                          <>
                            <VolumeX className="w-3.5 h-3.5" />
                            <span>Mati</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <AlarmPanel
                    alarms={alarms}
                    onAddAlarm={handleAddAlarm}
                    onToggleAlarm={handleToggleAlarm}
                    onDeleteAlarm={handleDeleteAlarm}
                    isDarkBg={isDarkBg}
                  />
                )}
              </div>
            </div>
          </div>
        </section>

        {/* CLOCK DESIGN SELECTOR GALLERY (ALL 8 UPLOADED DESIGNS) */}
        <section
          ref={galleryRef}
          id="koleksi-desain"
          className={`mt-auto border-t backdrop-blur-sm py-8 sm:py-10 ${borderHairline} ${
            isDarkBg ? 'bg-black/25' : 'bg-white/35'
          }`}
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
              <div>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight">
                  Pilihan Desain Jam Dinding
                </h2>
                <p className={`text-xs sm:text-sm mt-1 ${textMuted}`}>
                  Pilih salah satu dari delapan desain jam analog untuk ditampilkan di ruang utama
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                className={`self-start sm:self-auto text-xs font-semibold underline underline-offset-4 hover:text-amber-500 transition-colors whitespace-nowrap`}
              >
                Ubah Tampilan Latar Belakang
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-4">
              {CLOCK_DESIGNS.map((clock, idx) => {
                const isSelected = clock.id === activeClock.id;
                return (
                  <button
                    key={clock.id}
                    type="button"
                    onClick={() => {
                      setSelectedClockId(clock.id);
                    }}
                    className={`group text-left rounded-xl border p-2.5 transition-all duration-150 flex flex-col focus-visible:outline-2 focus-visible:outline-amber-500 ${
                      isSelected
                        ? isDarkBg
                          ? 'bg-amber-500/12 border-amber-400 ring-1 ring-amber-400/50 -translate-y-0.5'
                          : 'bg-white border-amber-600 ring-1 ring-amber-600/40 shadow-md -translate-y-0.5'
                        : isDarkBg
                        ? 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/25 hover:-translate-y-0.5'
                        : 'bg-white/70 border-stone-900/10 hover:bg-white hover:border-stone-400 hover:-translate-y-0.5'
                    }`}
                  >
                    <div
                      className={`w-full aspect-square rounded-lg flex items-center justify-center p-2 mb-2.5 overflow-hidden ${
                        isDarkBg ? 'bg-black/30' : 'bg-stone-100/80'
                      }`}
                    >
                      <img
                        src={clock.image}
                        alt={clock.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-105"
                      />
                    </div>
                    <div className={`text-[11px] font-mono tabular-nums ${textMuted}`}>
                      {String(idx + 1).padStart(2, '0')}
                    </div>
                    <div className="text-xs font-semibold leading-snug mt-0.5 line-clamp-2">
                      {clock.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* BACKGROUND SETTINGS SLIDE-OVER DRAWER */}
      <BackgroundSettingsDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        config={bgConfig}
        onChange={setBgConfig}
        clockScale={clockScale}
        onClockScaleChange={setClockScale}
        isDarkBg={isDarkBg}
      />

      {/* RINGING ALARM DIALOG */}
      <AlarmRingingModal
        alarm={ringingAlarm}
        onDismiss={handleDismissAlarm}
        onSnooze={handleSnoozeAlarm}
        isDarkBg={isDarkBg}
      />
    </div>
  );
}
