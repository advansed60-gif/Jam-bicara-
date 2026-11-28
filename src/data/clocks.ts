export type HandStyle = 'baroque' | 'royal' | 'dauphine' | 'jeweled';

export interface StaticHandRay {
  angleDeg: number; // 0 = 12 o'clock, clockwise
  maxRadiusRatio: number; // fraction of dialRadius
  halfWidthPx: number;
  tailRadiusRatio?: number; // counterweight tail opposite direction
}

export interface ClockDesign {
  id: string;
  name: string;
  subtitle: string;
  detail: string;
  image: string;
  width: number;
  height: number;
  // Exact center & dial radius as percentage of image width/height
  cxPct: number;
  cyPct: number;
  dialRadiusPctOfWidth: number;
  handStyle: HandStyle;
  handLengthRatio: {
    hour: number;
    minute: number;
    second: number;
  };
  accentColor: string;
  centerGemColor: string;
  healMode: 'symmetrical-inner' | 'corridor' | 'solid-disc' | 'rose-delicate';
  symmetricalRadiusRatio?: number;
  symmetricalStepDeg?: number;
  staticHands: StaticHandRay[];
}

export const CLOCK_DESIGNS: ClockDesign[] = [
  {
    id: 'naga-mahkota',
    name: 'Naga Mahkota Emas',
    subtitle: 'Ukiran Naga & Mahkota Permata',
    detail: 'Angka Arab · Permata Rubi & Safir',
    image: '/assets/aistudio/1795062136424_74570fab.png',
    width: 1099,
    height: 1099,
    cxPct: 50.59,
    cyPct: 50.77,
    dialRadiusPctOfWidth: 28.75,
    handStyle: 'baroque',
    handLengthRatio: { hour: 0.56, minute: 0.80, second: 0.85 },
    accentColor: '#C59B38',
    centerGemColor: '#991B1B',
    healMode: 'symmetrical-inner',
    symmetricalRadiusRatio: 0.62,
    symmetricalStepDeg: 90,
    staticHands: [
      { angleDeg: 58.5, maxRadiusRatio: 0.83, halfWidthPx: 14, tailRadiusRatio: 0.16 },
      { angleDeg: 301.5, maxRadiusRatio: 0.60, halfWidthPx: 16, tailRadiusRatio: 0.16 },
      { angleDeg: 179.5, maxRadiusRatio: 0.88, halfWidthPx: 8, tailRadiusRatio: 0.22 },
    ],
  },
  {
    id: 'mahkota-safir',
    name: 'Mahkota Safir Kerajaan',
    subtitle: 'Bingkai Daun Emas & Mahkota Biru',
    detail: 'Angka Romawi Safir · Filigri Tengah',
    image: '/assets/aistudio/1795061525780_2526ed28.png',
    width: 1099,
    height: 1099,
    cxPct: 50.59,
    cyPct: 51.87,
    dialRadiusPctOfWidth: 27.12,
    handStyle: 'royal',
    handLengthRatio: { hour: 0.52, minute: 0.78, second: 0.84 },
    accentColor: '#1D4ED8',
    centerGemColor: '#1E40AF',
    healMode: 'symmetrical-inner',
    symmetricalRadiusRatio: 0.52,
    symmetricalStepDeg: 90,
    staticHands: [
      { angleDeg: 59.5, maxRadiusRatio: 0.80, halfWidthPx: 15, tailRadiusRatio: 0.16 },
      { angleDeg: 299.5, maxRadiusRatio: 0.58, halfWidthPx: 17, tailRadiusRatio: 0.16 },
      { angleDeg: 180, maxRadiusRatio: 0.85, halfWidthPx: 8, tailRadiusRatio: 0.20 },
    ],
  },
  {
    id: 'marmer-safir-pir',
    name: 'Marmer Hitam & Safir Pir',
    subtitle: 'Dial Marmer Hitam Urat Emas',
    detail: 'Bezel Berlian · Safir Biru Ganda',
    image: '/assets/aistudio/1795062973616_c158b1ac.png',
    width: 921,
    height: 1313,
    cxPct: 50.16,
    cyPct: 50.27,
    dialRadiusPctOfWidth: 42.78,
    handStyle: 'dauphine',
    handLengthRatio: { hour: 0.55, minute: 0.82, second: 0.86 },
    accentColor: '#3B82F6',
    centerGemColor: '#D4AF37',
    healMode: 'corridor',
    staticHands: [
      { angleDeg: 55.5, maxRadiusRatio: 0.86, halfWidthPx: 14, tailRadiusRatio: 0.15 },
      { angleDeg: 306.5, maxRadiusRatio: 0.62, halfWidthPx: 15, tailRadiusRatio: 0.15 },
      { angleDeg: 240.5, maxRadiusRatio: 0.80, halfWidthPx: 8, tailRadiusRatio: 0.18 },
    ],
  },
  {
    id: 'barok-rubi-safir',
    name: 'Barok Rubi & Safir',
    subtitle: 'Ornamen Klasik Emas Gading',
    detail: 'Angka Romawi Emas · Dial Gading',
    image: '/assets/aistudio/1795061815741_521b40c1.png',
    width: 1099,
    height: 1099,
    cxPct: 50.41,
    cyPct: 50.14,
    dialRadiusPctOfWidth: 27.12,
    handStyle: 'royal',
    handLengthRatio: { hour: 0.55, minute: 0.80, second: 0.84 },
    accentColor: '#B91C1C',
    centerGemColor: '#D4AF37',
    healMode: 'corridor',
    staticHands: [
      { angleDeg: 55, maxRadiusRatio: 0.82, halfWidthPx: 15, tailRadiusRatio: 0.18 },
      { angleDeg: 303, maxRadiusRatio: 0.60, halfWidthPx: 16, tailRadiusRatio: 0.18 },
      { angleDeg: 208.5, maxRadiusRatio: 0.80, halfWidthPx: 8, tailRadiusRatio: 0.22 },
    ],
  },
  {
    id: 'surya-zamrud-rubi',
    name: 'Surya Zamrud & Rubi',
    subtitle: 'Sinar Matahari Emas & Berlian',
    detail: 'Indeks Berlian · Zamrud & Rubi',
    image: '/assets/aistudio/1795060629115_32aaf1da.png',
    width: 1099,
    height: 1099,
    cxPct: 50.23,
    cyPct: 49.86,
    dialRadiusPctOfWidth: 16.74,
    handStyle: 'jeweled',
    handLengthRatio: { hour: 0.56, minute: 0.84, second: 0.88 },
    accentColor: '#047857',
    centerGemColor: '#059669',
    healMode: 'corridor',
    staticHands: [
      { angleDeg: 57.5, maxRadiusRatio: 0.90, halfWidthPx: 12, tailRadiusRatio: 0.18 },
      { angleDeg: 300, maxRadiusRatio: 0.65, halfWidthPx: 14, tailRadiusRatio: 0.18 },
      { angleDeg: 179, maxRadiusRatio: 0.88, halfWidthPx: 7, tailRadiusRatio: 0.22 },
    ],
  },
  {
    id: 'onyx-awan-kecubung',
    name: 'Onyx Awan & Kecubung',
    subtitle: 'Dial Hitam Onyx & Ukiran Awan',
    detail: 'Angka Berlian · Zamrud & Kecubung',
    image: '/assets/aistudio/1795061791463_313269d3.png',
    width: 1099,
    height: 1099,
    cxPct: 50.23,
    cyPct: 49.77,
    dialRadiusPctOfWidth: 25.48,
    handStyle: 'jeweled',
    handLengthRatio: { hour: 0.54, minute: 0.78, second: 0.82 },
    accentColor: '#9333EA',
    centerGemColor: '#10B981',
    healMode: 'corridor',
    staticHands: [
      { angleDeg: 58.5, maxRadiusRatio: 0.82, halfWidthPx: 14, tailRadiusRatio: 0.18 },
      { angleDeg: 303, maxRadiusRatio: 0.58, halfWidthPx: 16, tailRadiusRatio: 0.18 },
      { angleDeg: 213, maxRadiusRatio: 0.80, halfWidthPx: 8, tailRadiusRatio: 0.22 },
    ],
  },
  {
    id: 'lingkar-berlian-pelangi',
    name: 'Lingkar Berlian Pelangi',
    subtitle: 'Cincin Rangka Terbuka & Dua Belas Permata',
    detail: 'Dial Emas Satin · Bezel Berlian Penuh',
    image: '/assets/aistudio/1795059484543_468d44c4.png',
    width: 1094,
    height: 1105,
    cxPct: 50.0,
    cyPct: 51.13,
    dialRadiusPctOfWidth: 19.2,
    handStyle: 'dauphine',
    handLengthRatio: { hour: 0.62, minute: 0.94, second: 1.05 },
    accentColor: '#D4AF37',
    centerGemColor: '#E5C158',
    healMode: 'solid-disc',
    staticHands: [
      { angleDeg: 58, maxRadiusRatio: 1.05, halfWidthPx: 14, tailRadiusRatio: 0.25 },
      { angleDeg: 302, maxRadiusRatio: 0.78, halfWidthPx: 16, tailRadiusRatio: 0.25 },
    ],
  },
  {
    id: 'mawar-emas-permata',
    name: 'Mawar Emas Kelopak Permata',
    subtitle: 'Ukiran Mawar Tiga Dimensi & Kelopak Warna',
    detail: 'Angka Arab Emas · Permata Multiwarna',
    image: '/assets/aistudio/1795059711251_32bfeb66.png',
    width: 1099,
    height: 1099,
    cxPct: 50.59,
    cyPct: 49.68,
    dialRadiusPctOfWidth: 24.39,
    handStyle: 'baroque',
    handLengthRatio: { hour: 0.56, minute: 0.80, second: 0.85 },
    accentColor: '#D97706',
    centerGemColor: '#F59E0B',
    healMode: 'rose-delicate',
    staticHands: [
      { angleDeg: 59, maxRadiusRatio: 0.82, halfWidthPx: 8, tailRadiusRatio: 0.14 },
      { angleDeg: 303, maxRadiusRatio: 0.58, halfWidthPx: 9, tailRadiusRatio: 0.14 },
      { angleDeg: 181, maxRadiusRatio: 0.84, halfWidthPx: 6, tailRadiusRatio: 0.16 },
    ],
  },
];

export interface BackgroundPreset {
  id: string;
  name: string;
  description: string;
  bgColor: string;
  spotlightColor: string;
  gradientCss?: string;
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'galeri-hangat',
    name: 'Galeri Kapur Hangat',
    description: 'Dinding museum klasik bernuansa terang dan bersih',
    bgColor: '#F3EFE6',
    spotlightColor: 'rgba(255, 255, 255, 0.85)',
  },
  {
    id: 'obsidian-malam',
    name: 'Obsidian Malam',
    description: 'Latar gelap elegan yang menonjolkan kilau emas dan permata',
    bgColor: '#0E1116',
    spotlightColor: 'rgba(212, 175, 55, 0.14)',
  },
  {
    id: 'marmer-zamrud',
    name: 'Dinding Zamrud Gelap',
    description: 'Nuansa ruang tamu mewah hijau zamrud tua',
    bgColor: '#0E241F',
    spotlightColor: 'rgba(110, 231, 183, 0.11)',
  },
  {
    id: 'safir-tengah-malam',
    name: 'Safir Tengah Malam',
    description: 'Biru beludru tenang untuk suasana malam hari',
    bgColor: '#0F172A',
    spotlightColor: 'rgba(147, 197, 253, 0.14)',
  },
  {
    id: 'kayu-walnut',
    name: 'Studio Kayu Walnut',
    description: 'Kehangatan ruang kerja klasik cokelat gelap',
    bgColor: '#241914',
    spotlightColor: 'rgba(251, 191, 36, 0.12)',
  },
  {
    id: 'travertine-batu',
    name: 'Batu Travertine',
    description: 'Permukaan batu arsitektural lembut dan netral',
    bgColor: '#E5DEC9',
    spotlightColor: 'rgba(255, 252, 245, 0.7)',
  },
];
