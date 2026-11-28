import { Check, ImagePlus, RotateCcw, Sparkles, Sun, X } from 'lucide-react';
import { ChangeEvent, useRef } from 'react';
import { BACKGROUND_PRESETS, BackgroundPreset } from '../data/clocks';

export interface BackgroundConfig {
  mode: 'preset' | 'custom-color' | 'custom-image';
  presetId: string;
  customColor: string;
  customImageUrl: string | null;
  spotlightEnabled: boolean;
  textureEnabled: boolean;
  imageDim: number; // 0 to 0.75
}

interface BackgroundSettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  config: BackgroundConfig;
  onChange: (next: BackgroundConfig) => void;
  clockScale: number;
  onClockScaleChange: (scale: number) => void;
  isDarkBg: boolean;
}

export function BackgroundSettingsDrawer({
  isOpen,
  onClose,
  config,
  onChange,
  clockScale,
  onClockScaleChange,
  isDarkBg,
}: BackgroundSettingsDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handlePresetSelect = (preset: BackgroundPreset) => {
    onChange({
      ...config,
      mode: 'preset',
      presetId: preset.id,
    });
  };

  const handleColorChange = (hex: string) => {
    onChange({
      ...config,
      mode: 'custom-color',
      customColor: hex,
    });
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({
          ...config,
          mode: 'custom-image',
          customImageUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    onChange({
      mode: 'preset',
      presetId: BACKGROUND_PRESETS[0].id,
      customColor: '#1E242B',
      customImageUrl: null,
      spotlightEnabled: true,
      textureEnabled: true,
      imageDim: 0.35,
    });
    onClockScaleChange(1);
  };

  const panelBase = isDarkBg
    ? 'bg-zinc-900/95 text-stone-100 border-white/12'
    : 'bg-white/95 text-stone-900 border-stone-900/12';

  const mutedText = isDarkBg ? 'text-stone-400' : 'text-stone-500';
  const hairline = isDarkBg ? 'border-white/10' : 'border-stone-200';
  const surfaceItem = isDarkBg
    ? 'bg-white/5 hover:bg-white/10 border-white/10'
    : 'bg-stone-50 hover:bg-stone-100 border-stone-200';

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Tutup pengaturan latar belakang"
        onClick={onClose}
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity"
      />

      {/* Slide-over drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Pengaturan Latar Belakang"
        className={`relative z-10 w-full max-w-md h-full border-l shadow-2xl backdrop-blur-xl flex flex-col ${panelBase}`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between px-6 py-5 border-b ${hairline}`}>
          <div>
            <h2 className="font-serif text-2xl font-semibold tracking-tight">
              Pengaturan Latar Belakang
            </h2>
            <p className={`text-xs mt-0.5 ${mutedText}`}>
              Sesuaikan dinding pamer, pencahayaan, dan ukuran jam
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-amber-500 ${surfaceItem}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-7">
          {/* 1. Curated Wall Presets */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold">Pilihan Dinding Galeri</h3>
              <span className={`text-xs ${mutedText}`}>{BACKGROUND_PRESETS.length} tema</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {BACKGROUND_PRESETS.map((preset) => {
                const isSelected = config.mode === 'preset' && config.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePresetSelect(preset)}
                    className={`group text-left p-3 rounded-xl border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-amber-500 ${
                      isSelected
                        ? 'border-amber-500 ring-1 ring-amber-500/60'
                        : `${hairline} hover:border-amber-500/50`
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className="w-8 h-8 rounded-lg border border-black/15 shadow-inner flex items-center justify-center"
                        style={{
                          backgroundColor: preset.bgColor,
                          backgroundImage: `radial-gradient(circle at 35% 35%, ${preset.spotlightColor}, transparent 75%)`,
                        }}
                      >
                        {isSelected && <Check className="w-4 h-4 text-amber-400 drop-shadow" />}
                      </span>
                    </div>
                    <div className="text-xs font-semibold leading-snug">{preset.name}</div>
                    <div className={`text-[11px] mt-0.5 line-clamp-2 ${mutedText}`}>
                      {preset.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <hr className={hairline} />

          {/* 2. Custom Solid Color Picker */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold">Warna Latar Kustom</h3>
              <span className={`font-mono text-xs tabular-nums ${mutedText}`}>
                {config.customColor.toUpperCase()}
              </span>
            </div>
            <div className={`flex items-center gap-3 p-3 rounded-xl border ${surfaceItem}`}>
              <label
                htmlFor="custom-bg-color"
                className="relative w-11 h-11 rounded-lg overflow-hidden border border-black/15 cursor-pointer shrink-0"
                style={{ backgroundColor: config.customColor }}
              >
                <input
                  id="custom-bg-color"
                  type="color"
                  value={config.customColor}
                  onChange={(e) => handleColorChange(e.target.value)}
                  className="opacity-0 w-full h-full cursor-pointer"
                />
              </label>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium">Pilih Warna Dinding Sendiri</div>
                <div className={`text-[11px] ${mutedText}`}>
                  Kontras teks otomatis menyesuaikan warna latar
                </div>
              </div>
              {config.mode === 'custom-color' ? (
                <span className="text-xs font-semibold text-amber-500 whitespace-nowrap">Aktif</span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleColorChange(config.customColor)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-600 text-white hover:bg-amber-500 transition-colors whitespace-nowrap"
                >
                  Terapkan
                </button>
              )}
            </div>
          </section>

          <hr className={hairline} />

          {/* 3. Custom Background Image Upload */}
          <section>
            <h3 className="text-sm font-semibold mb-3">Foto Dinding Sendiri</h3>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl border border-dashed transition-colors text-xs font-semibold focus-visible:outline-2 focus-visible:outline-amber-500 ${
                  isDarkBg
                    ? 'border-white/25 hover:border-amber-400/70 hover:bg-white/5'
                    : 'border-stone-300 hover:border-amber-600/70 hover:bg-stone-50'
                }`}
              >
                <ImagePlus className="w-4 h-4 text-amber-500" />
                <span>
                  {config.customImageUrl ? 'Ganti Gambar Latar' : 'Unggah Gambar / Foto Dinding'}
                </span>
              </button>

              {config.customImageUrl && (
                <div className={`p-3 rounded-xl border space-y-3 ${surfaceItem}`}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={config.customImageUrl}
                        alt="Pratinjau latar kustom"
                        className="w-12 h-12 rounded-lg object-cover border border-black/15 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">Gambar Latar Kustom</div>
                        <div className={`text-[11px] ${mutedText}`}>
                          {config.mode === 'custom-image' ? 'Sedang digunakan' : 'Tersimpan'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {config.mode !== 'custom-image' && (
                        <button
                          type="button"
                          onClick={() => onChange({ ...config, mode: 'custom-image' })}
                          className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-amber-600 text-white hover:bg-amber-500"
                        >
                          Pakai
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...config,
                            mode: 'preset',
                            customImageUrl: null,
                          })
                        }
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border ${hairline}`}
                      >
                        Hapus
                      </button>
                    </div>
                  </div>

                  {config.mode === 'custom-image' && (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span>Kegelapan Lapisan Latar</span>
                        <span className="font-mono tabular-nums">
                          {Math.round(config.imageDim * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={0.75}
                        step={0.05}
                        value={config.imageDim}
                        onChange={(e) =>
                          onChange({ ...config, imageDim: parseFloat(e.target.value) })
                        }
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          <hr className={hairline} />

          {/* 4. Ambient Effects & Scale */}
          <section className="space-y-4">
            <h3 className="text-sm font-semibold">Pencahayaan & Ukuran Jam</h3>

            <label
              className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${surfaceItem}`}
            >
              <div className="flex items-center gap-3">
                <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                <div>
                  <div className="text-xs font-semibold">Sorotan Lampu Galeri</div>
                  <div className={`text-[11px] ${mutedText}`}>
                    Cahaya melingkar lembut di belakang jam
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={config.spotlightEnabled}
                onChange={(e) => onChange({ ...config, spotlightEnabled: e.target.checked })}
                className="w-4 h-4 accent-amber-500 cursor-pointer"
              />
            </label>

            <label
              className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${surfaceItem}`}
            >
              <div className="flex items-center gap-3">
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                <div>
                  <div className="text-xs font-semibold">Tekstur Dinding Halus</div>
                  <div className={`text-[11px] ${mutedText}`}>
                    Sentuhan tekstur plester pada latar warna
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={config.textureEnabled}
                onChange={(e) => onChange({ ...config, textureEnabled: e.target.checked })}
                className="w-4 h-4 accent-amber-500 cursor-pointer"
              />
            </label>

            <div className={`p-3 rounded-xl border ${surfaceItem}`}>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold">Ukuran Tampilan Jam</span>
                <span className="font-mono tabular-nums">{Math.round(clockScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.2}
                step={0.05}
                value={clockScale}
                onChange={(e) => onClockScaleChange(parseFloat(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className={`px-6 py-4 border-t flex items-center justify-between gap-3 ${hairline}`}>
          <button
            type="button"
            onClick={handleReset}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${surfaceItem}`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Atur Ulang</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold rounded-lg bg-amber-600 text-white hover:bg-amber-500 transition-colors"
          >
            Selesai
          </button>
        </div>
      </aside>
    </div>
  );
}
