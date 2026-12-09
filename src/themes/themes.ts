import type {BackgroundPreset, ThemeId} from '../types/rental';
import bgNordicApartment from '../assets/images/bg_nordic_apartment_1796670083968.jpg';
import bgPenthouseNight from '../assets/images/bg_penthouse_night_1796670084077.jpg';
import bgVillaTerrace from '../assets/images/bg_villa_terrace_1796670083653.jpg';
import bgCoastalLoft from '../assets/images/bg_coastal_loft_1796670084946.jpg';
import bgBrickTownhouse from '../assets/images/bg_brick_townhouse_1796670084807.jpg';
import bgBotanicalConservatory from '../assets/images/bg_botanical_conservatory_1796670085167.jpg';

export {bgNordicApartment};

const LEGACY_BG_ASSET_MAP: Record<string, string> = {
  '/src/assets/images/bg_nordic_apartment_1796670083968.jpg': bgNordicApartment,
  '/src/assets/images/bg_penthouse_night_1796670084077.jpg': bgPenthouseNight,
  '/src/assets/images/bg_villa_terrace_1796670083653.jpg': bgVillaTerrace,
  '/src/assets/images/bg_coastal_loft_1796670084946.jpg': bgCoastalLoft,
  '/src/assets/images/bg_brick_townhouse_1796670084807.jpg': bgBrickTownhouse,
  '/src/assets/images/bg_botanical_conservatory_1796670085167.jpg':
    bgBotanicalConservatory,
};

export function resolveBackgroundImage(url: string | undefined): string {
  if (!url) return '';
  return LEGACY_BG_ASSET_MAP[url] ?? url;
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'nordic-apartment',
    label: 'Nordic Daylight Living',
    url: bgNordicApartment,
  },
  {
    id: 'penthouse-night',
    label: 'Skyline Penthouse',
    url: bgPenthouseNight,
  },
  {
    id: 'villa-terrace',
    label: 'Mediterranean Terrace',
    url: bgVillaTerrace,
  },
  {
    id: 'coastal-loft',
    label: 'Coastal Horizon Loft',
    url: bgCoastalLoft,
  },
  {
    id: 'brick-townhouse',
    label: 'Classic Brick Townhouse',
    url: bgBrickTownhouse,
  },
  {
    id: 'botanical-conservatory',
    label: 'Botanical Conservatory',
    url: bgBotanicalConservatory,
  },
];

export type BoxMotionVariant =
  | 'rise'
  | 'scale-fade'
  | 'slide-left'
  | 'slide-right'
  | 'curtain'
  | 'spring-drop'
  | 'snap-grid'
  | 'float-in'
  | 'tilt-rise'
  | 'cascade';

export type LiveTextMode =
  | 'slide-up'
  | 'typewriter'
  | 'fade-blur'
  | 'ticker-scroll'
  | 'flip-line';

export type ClickEffectMode = 'ripple' | 'spring' | 'snap' | 'glow';

export type ButtonEffectMode = 'shimmer' | 'press' | 'slide-fill' | 'lift';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  isDark: boolean;
  defaultBackground: string;
  fallbackGradient: string;
  scrimClass: string;
  displayFont: string;
  bodyFont: string;
  // Color tokens
  pageBg: string;
  cardBg: string;
  cardBorder: string;
  cardRadius: string;
  cardShadow: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  inputBg: string;
  inputBorder: string;
  inputFocusBorder: string;
  inputText: string;
  accentBg: string;
  accentText: string;
  accentHoverBg: string;
  accentRing: string;
  optionActiveBg: string;
  optionActiveBorder: string;
  optionActiveText: string;
  optionIdleBg: string;
  optionIdleBorder: string;
  dividerColor: string;
  progressBarColor: string;
  popupBg: string;
  popupBorder: string;
  // Animation signatures (distinct across all 10!)
  boxMotion: BoxMotionVariant;
  liveTextMode: LiveTextMode;
  clickEffect: ClickEffectMode;
  buttonEffect: ButtonEffectMode;
  scrollDirection: 'vertical' | 'horizontal-left' | 'horizontal-right' | 'zoom';
  previewSwatch: [string, string, string];
}

export const RENTAL_THEMES: ThemeDefinition[] = [
  {
    id: 'nordic-daylight',
    name: 'Nordic Daylight',
    tagline: 'Bright Scandinavian oak & emerald clarity',
    isDark: false,
    defaultBackground: bgNordicApartment,
    fallbackGradient: 'linear-gradient(135deg, #F5F5F0 0%, #E7ECE8 100%)',
    scrimClass: 'bg-gradient-to-b from-stone-950/60 via-stone-900/45 to-stone-950/75',
    displayFont: "'Plus Jakarta Sans', sans-serif",
    bodyFont: "'DM Sans', sans-serif",
    pageBg: 'bg-stone-100',
    cardBg: 'bg-white/95 backdrop-blur-md',
    cardBorder: 'border border-stone-200/90',
    cardRadius: 'rounded-2xl',
    cardShadow: 'shadow-xl shadow-stone-950/10',
    textPrimary: 'text-stone-900',
    textSecondary: 'text-stone-700',
    textMuted: 'text-stone-500',
    inputBg: 'bg-stone-50',
    inputBorder: 'border-stone-300',
    inputFocusBorder: 'focus:border-emerald-700 focus:ring-emerald-700/20',
    inputText: 'text-stone-900 placeholder:text-stone-400',
    accentBg: 'bg-emerald-800',
    accentText: 'text-white',
    accentHoverBg: 'hover:bg-emerald-900',
    accentRing: 'ring-emerald-700',
    optionActiveBg: 'bg-emerald-50',
    optionActiveBorder: 'border-emerald-700',
    optionActiveText: 'text-emerald-950',
    optionIdleBg: 'bg-white',
    optionIdleBorder: 'border-stone-200 hover:border-stone-300',
    dividerColor: 'border-stone-200',
    progressBarColor: 'bg-emerald-700',
    popupBg: 'bg-white',
    popupBorder: 'border border-stone-200',
    boxMotion: 'rise',
    liveTextMode: 'slide-up',
    clickEffect: 'ripple',
    buttonEffect: 'shimmer',
    scrollDirection: 'vertical',
    previewSwatch: ['#F5F5F4', '#FFFFFF', '#065F46'],
  },
  {
    id: 'obsidian-penthouse',
    name: 'Obsidian Penthouse',
    tagline: 'Deep twilight slate with warm champagne brass',
    isDark: true,
    defaultBackground: bgPenthouseNight,
    fallbackGradient: 'linear-gradient(135deg, #0B0F17 0%, #1B2230 100%)',
    scrimClass: 'bg-gradient-to-b from-slate-950/75 via-slate-950/65 to-black/85',
    displayFont: "'Outfit', sans-serif",
    bodyFont: "'Manrope', sans-serif",
    pageBg: 'bg-slate-950',
    cardBg: 'bg-slate-900/92 backdrop-blur-xl',
    cardBorder: 'border border-amber-400/25',
    cardRadius: 'rounded-xl',
    cardShadow: 'shadow-2xl shadow-black/60',
    textPrimary: 'text-slate-50',
    textSecondary: 'text-slate-300',
    textMuted: 'text-slate-400',
    inputBg: 'bg-slate-950/80',
    inputBorder: 'border-slate-700',
    inputFocusBorder: 'focus:border-amber-400 focus:ring-amber-400/25',
    inputText: 'text-slate-100 placeholder:text-slate-500',
    accentBg: 'bg-amber-400',
    accentText: 'text-slate-950',
    accentHoverBg: 'hover:bg-amber-300',
    accentRing: 'ring-amber-400',
    optionActiveBg: 'bg-amber-400/15',
    optionActiveBorder: 'border-amber-400',
    optionActiveText: 'text-amber-200',
    optionIdleBg: 'bg-slate-950/50',
    optionIdleBorder: 'border-slate-800 hover:border-slate-600',
    dividerColor: 'border-slate-800',
    progressBarColor: 'bg-amber-400',
    popupBg: 'bg-slate-900',
    popupBorder: 'border border-amber-400/35',
    boxMotion: 'scale-fade',
    liveTextMode: 'typewriter',
    clickEffect: 'glow',
    buttonEffect: 'shimmer',
    scrollDirection: 'zoom',
    previewSwatch: ['#0B0F17', '#1E293B', '#FBBF24'],
  },
  {
    id: 'mediterranean-villa',
    name: 'Mediterranean Villa',
    tagline: 'Warm limestone serif & sunlit terracotta',
    isDark: false,
    defaultBackground: bgVillaTerrace,
    fallbackGradient: 'linear-gradient(135deg, #FBF6EE 0%, #EFE2CE 100%)',
    scrimClass: 'bg-gradient-to-b from-stone-950/55 via-amber-950/40 to-stone-950/75',
    displayFont: "'Playfair Display', serif",
    bodyFont: "'DM Sans', sans-serif",
    pageBg: 'bg-amber-50',
    cardBg: 'bg-[#FFFDF9]/95 backdrop-blur-md',
    cardBorder: 'border border-amber-900/15',
    cardRadius: 'rounded-2xl',
    cardShadow: 'shadow-xl shadow-amber-950/15',
    textPrimary: 'text-stone-900',
    textSecondary: 'text-stone-700',
    textMuted: 'text-stone-500',
    inputBg: 'bg-amber-50/50',
    inputBorder: 'border-stone-300',
    inputFocusBorder: 'focus:border-orange-800 focus:ring-orange-800/20',
    inputText: 'text-stone-900 placeholder:text-stone-400',
    accentBg: 'bg-orange-800',
    accentText: 'text-white',
    accentHoverBg: 'hover:bg-orange-900',
    accentRing: 'ring-orange-800',
    optionActiveBg: 'bg-orange-50',
    optionActiveBorder: 'border-orange-800',
    optionActiveText: 'text-orange-950',
    optionIdleBg: 'bg-white',
    optionIdleBorder: 'border-stone-200 hover:border-orange-300',
    dividerColor: 'border-amber-900/10',
    progressBarColor: 'bg-orange-800',
    popupBg: 'bg-[#FFFDF9]',
    popupBorder: 'border border-amber-900/20',
    boxMotion: 'slide-right',
    liveTextMode: 'fade-blur',
    clickEffect: 'spring',
    buttonEffect: 'lift',
    scrollDirection: 'horizontal-right',
    previewSwatch: ['#FFFDF9', '#F5E6D3', '#9A3412'],
  },
  {
    id: 'coastal-glass',
    name: 'Coastal Glass',
    tagline: 'Ocean horizon translucency & crisp marine navy',
    isDark: false,
    defaultBackground: bgCoastalLoft,
    fallbackGradient: 'linear-gradient(135deg, #ECFEFF 0%, #CFFAFE 100%)',
    scrimClass: 'bg-gradient-to-b from-sky-950/60 via-cyan-950/40 to-slate-950/75',
    displayFont: "'Bricolage Grotesque', sans-serif",
    bodyFont: "'Plus Jakarta Sans', sans-serif",
    pageBg: 'bg-sky-50',
    cardBg: 'bg-white/88 backdrop-blur-xl',
    cardBorder: 'border border-sky-200/80',
    cardRadius: 'rounded-3xl',
    cardShadow: 'shadow-xl shadow-sky-950/10',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-700',
    textMuted: 'text-slate-500',
    inputBg: 'bg-white/90',
    inputBorder: 'border-sky-200',
    inputFocusBorder: 'focus:border-sky-700 focus:ring-sky-700/20',
    inputText: 'text-slate-900 placeholder:text-slate-400',
    accentBg: 'bg-sky-800',
    accentText: 'text-white',
    accentHoverBg: 'hover:bg-sky-900',
    accentRing: 'ring-sky-700',
    optionActiveBg: 'bg-sky-50',
    optionActiveBorder: 'border-sky-700',
    optionActiveText: 'text-sky-950',
    optionIdleBg: 'bg-white/80',
    optionIdleBorder: 'border-sky-100 hover:border-sky-300',
    dividerColor: 'border-sky-100',
    progressBarColor: 'bg-sky-700',
    popupBg: 'bg-white/95 backdrop-blur-xl',
    popupBorder: 'border border-sky-200',
    boxMotion: 'float-in',
    liveTextMode: 'flip-line',
    clickEffect: 'ripple',
    buttonEffect: 'slide-fill',
    scrollDirection: 'vertical',
    previewSwatch: ['#F0F9FF', '#FFFFFF', '#075985'],
  },
  {
    id: 'bauhaus-grid',
    name: 'Bauhaus Grid',
    tagline: 'Sharp Swiss geometry with bold cobalt & vermilion',
    isDark: false,
    defaultBackground: bgBrickTownhouse,
    fallbackGradient: 'linear-gradient(135deg, #FAFAFA 0%, #E5E7EB 100%)',
    scrimClass: 'bg-gradient-to-b from-neutral-950/65 via-neutral-900/50 to-neutral-950/80',
    displayFont: "'Archivo', sans-serif",
    bodyFont: "'DM Sans', sans-serif",
    pageBg: 'bg-neutral-100',
    cardBg: 'bg-[#FCFCFA]',
    cardBorder: 'border-2 border-neutral-900',
    cardRadius: 'rounded-none',
    cardShadow: 'shadow-[8px_8px_0px_0px_rgba(23,23,23,0.92)]',
    textPrimary: 'text-neutral-950',
    textSecondary: 'text-neutral-700',
    textMuted: 'text-neutral-500',
    inputBg: 'bg-white',
    inputBorder: 'border-2 border-neutral-900',
    inputFocusBorder: 'focus:border-blue-700 focus:ring-blue-700/20',
    inputText: 'text-neutral-950 placeholder:text-neutral-400',
    accentBg: 'bg-blue-700',
    accentText: 'text-white',
    accentHoverBg: 'hover:bg-blue-800',
    accentRing: 'ring-blue-700',
    optionActiveBg: 'bg-blue-50',
    optionActiveBorder: 'border-2 border-blue-700',
    optionActiveText: 'text-blue-950',
    optionIdleBg: 'bg-white',
    optionIdleBorder: 'border-2 border-neutral-300 hover:border-neutral-900',
    dividerColor: 'border-neutral-900/20',
    progressBarColor: 'bg-red-600',
    popupBg: 'bg-[#FCFCFA]',
    popupBorder: 'border-2 border-neutral-900 shadow-[10px_10px_0px_0px_rgba(23,23,23,0.95)]',
    boxMotion: 'snap-grid',
    liveTextMode: 'ticker-scroll',
    clickEffect: 'snap',
    buttonEffect: 'press',
    scrollDirection: 'horizontal-left',
    previewSwatch: ['#FCFCFA', '#171717', '#1D4ED8'],
  },
  {
    id: 'botanical-conservatory',
    name: 'Botanical Conservatory',
    tagline: 'Deep cedar forest green & editorial Fraunces serif',
    isDark: true,
    defaultBackground: bgBotanicalConservatory,
    fallbackGradient: 'linear-gradient(135deg, #0D1F17 0%, #163024 100%)',
    scrimClass: 'bg-gradient-to-b from-emerald-950/70 via-stone-950/55 to-emerald-950/85',
    displayFont: "'Fraunces', serif",
    bodyFont: "'Plus Jakarta Sans', sans-serif",
    pageBg: 'bg-[#0D1C15]',
    cardBg: 'bg-[#12261D]/94 backdrop-blur-lg',
    cardBorder: 'border border-emerald-300/20',
    cardRadius: 'rounded-2xl',
    cardShadow: 'shadow-2xl shadow-black/50',
    textPrimary: 'text-emerald-50',
    textSecondary: 'text-emerald-100/80',
    textMuted: 'text-emerald-200/60',
    inputBg: 'bg-[#0B1712]',
    inputBorder: 'border-emerald-700/60',
    inputFocusBorder: 'focus:border-lime-400 focus:ring-lime-400/20',
    inputText: 'text-emerald-50 placeholder:text-emerald-400/50',
    accentBg: 'bg-lime-400',
    accentText: 'text-emerald-950',
    accentHoverBg: 'hover:bg-lime-300',
    accentRing: 'ring-lime-400',
    optionActiveBg: 'bg-lime-400/15',
    optionActiveBorder: 'border-lime-400',
    optionActiveText: 'text-lime-200',
    optionIdleBg: 'bg-[#0D1E16]',
    optionIdleBorder: 'border-emerald-800/70 hover:border-emerald-600',
    dividerColor: 'border-emerald-800/70',
    progressBarColor: 'bg-lime-400',
    popupBg: 'bg-[#12261D]',
    popupBorder: 'border border-lime-400/30',
    boxMotion: 'curtain',
    liveTextMode: 'fade-blur',
    clickEffect: 'spring',
    buttonEffect: 'lift',
    scrollDirection: 'vertical',
    previewSwatch: ['#0D1C15', '#163024', '#A3E635'],
  },
  {
    id: 'midnight-loft',
    name: 'Midnight Loft',
    tagline: 'Industrial graphite & warm amber studio rail',
    isDark: true,
    defaultBackground: '',
    fallbackGradient:
      'radial-gradient(circle at 20% 20%, #292524 0%, #141416 55%, #09090B 100%)',
    scrimClass: 'bg-gradient-to-b from-zinc-950/75 via-zinc-950/60 to-black/85',
    displayFont: "'Outfit', sans-serif",
    bodyFont: "'DM Sans', sans-serif",
    pageBg: 'bg-zinc-950',
    cardBg: 'bg-zinc-900/95 backdrop-blur-md',
    cardBorder: 'border border-zinc-700/80',
    cardRadius: 'rounded-xl',
    cardShadow: 'shadow-2xl shadow-black/70',
    textPrimary: 'text-zinc-50',
    textSecondary: 'text-zinc-300',
    textMuted: 'text-zinc-400',
    inputBg: 'bg-zinc-950',
    inputBorder: 'border-zinc-700',
    inputFocusBorder: 'focus:border-orange-500 focus:ring-orange-500/25',
    inputText: 'text-zinc-100 placeholder:text-zinc-500',
    accentBg: 'bg-orange-500',
    accentText: 'text-zinc-950',
    accentHoverBg: 'hover:bg-orange-400',
    accentRing: 'ring-orange-500',
    optionActiveBg: 'bg-orange-500/15',
    optionActiveBorder: 'border-orange-500',
    optionActiveText: 'text-orange-200',
    optionIdleBg: 'bg-zinc-950/70',
    optionIdleBorder: 'border-zinc-800 hover:border-zinc-600',
    dividerColor: 'border-zinc-800',
    progressBarColor: 'bg-orange-500',
    popupBg: 'bg-zinc-900',
    popupBorder: 'border border-orange-500/40',
    boxMotion: 'slide-left',
    liveTextMode: 'typewriter',
    clickEffect: 'snap',
    buttonEffect: 'press',
    scrollDirection: 'horizontal-left',
    previewSwatch: ['#09090B', '#27272A', '#F97316'],
  },
  {
    id: 'minimalist-gallery',
    name: 'Minimalist Gallery',
    tagline: 'Museum parchment & ink-black editorial poise',
    isDark: false,
    defaultBackground: '',
    fallbackGradient: 'linear-gradient(160deg, #FAF9F6 0%, #EFECE6 100%)',
    scrimClass: 'bg-gradient-to-b from-stone-950/55 via-stone-900/45 to-stone-950/70',
    displayFont: "'Cormorant Garamond', serif",
    bodyFont: "'Manrope', sans-serif",
    pageBg: 'bg-[#FAF9F6]',
    cardBg: 'bg-white/95',
    cardBorder: 'border border-stone-300',
    cardRadius: 'rounded-lg',
    cardShadow: 'shadow-lg shadow-stone-900/5',
    textPrimary: 'text-stone-950',
    textSecondary: 'text-stone-700',
    textMuted: 'text-stone-500',
    inputBg: 'bg-[#FAF9F6]',
    inputBorder: 'border-stone-300',
    inputFocusBorder: 'focus:border-stone-950 focus:ring-stone-950/15',
    inputText: 'text-stone-950 placeholder:text-stone-400',
    accentBg: 'bg-stone-950',
    accentText: 'text-stone-50',
    accentHoverBg: 'hover:bg-stone-800',
    accentRing: 'ring-stone-950',
    optionActiveBg: 'bg-stone-950',
    optionActiveBorder: 'border-stone-950',
    optionActiveText: 'text-white',
    optionIdleBg: 'bg-white',
    optionIdleBorder: 'border-stone-300 hover:border-stone-500',
    dividerColor: 'border-stone-200',
    progressBarColor: 'bg-stone-950',
    popupBg: 'bg-[#FAF9F6]',
    popupBorder: 'border border-stone-400',
    boxMotion: 'curtain',
    liveTextMode: 'slide-up',
    clickEffect: 'ripple',
    buttonEffect: 'slide-fill',
    scrollDirection: 'vertical',
    previewSwatch: ['#FAF9F6', '#FFFFFF', '#0C0A09'],
  },
  {
    id: 'sunset-terrace',
    name: 'Sunset Terrace',
    tagline: 'Warm dusk sandstone & sienna twilight',
    isDark: false,
    defaultBackground: '',
    fallbackGradient:
      'linear-gradient(135deg, #431407 0%, #9A3412 45%, #FDBA74 100%)',
    scrimClass: 'bg-gradient-to-b from-orange-950/65 via-stone-950/50 to-orange-950/80',
    displayFont: "'Fraunces', serif",
    bodyFont: "'DM Sans', sans-serif",
    pageBg: 'bg-orange-50',
    cardBg: 'bg-[#FFFBF7]/95 backdrop-blur-md',
    cardBorder: 'border border-orange-200',
    cardRadius: 'rounded-2xl',
    cardShadow: 'shadow-2xl shadow-orange-950/20',
    textPrimary: 'text-stone-900',
    textSecondary: 'text-stone-700',
    textMuted: 'text-stone-500',
    inputBg: 'bg-white',
    inputBorder: 'border-orange-200',
    inputFocusBorder: 'focus:border-rose-700 focus:ring-rose-700/20',
    inputText: 'text-stone-900 placeholder:text-stone-400',
    accentBg: 'bg-rose-800',
    accentText: 'text-white',
    accentHoverBg: 'hover:bg-rose-900',
    accentRing: 'ring-rose-700',
    optionActiveBg: 'bg-rose-50',
    optionActiveBorder: 'border-rose-700',
    optionActiveText: 'text-rose-950',
    optionIdleBg: 'bg-white',
    optionIdleBorder: 'border-orange-100 hover:border-orange-300',
    dividerColor: 'border-orange-100',
    progressBarColor: 'bg-rose-700',
    popupBg: 'bg-[#FFFBF7]',
    popupBorder: 'border border-orange-200',
    boxMotion: 'tilt-rise',
    liveTextMode: 'flip-line',
    clickEffect: 'glow',
    buttonEffect: 'shimmer',
    scrollDirection: 'horizontal-right',
    previewSwatch: ['#9A3412', '#FFFBF7', '#9F1239'],
  },
  {
    id: 'urban-metro',
    name: 'Urban Metro',
    tagline: 'Crisp civic navy & kinetic slate transit grid',
    isDark: false,
    defaultBackground: '',
    fallbackGradient:
      'linear-gradient(135deg, #0F172A 0%, #1E3A8A 55%, #334155 100%)',
    scrimClass: 'bg-gradient-to-b from-slate-950/65 via-blue-950/45 to-slate-950/80',
    displayFont: "'Bricolage Grotesque', sans-serif",
    bodyFont: "'Manrope', sans-serif",
    pageBg: 'bg-slate-100',
    cardBg: 'bg-white/96 backdrop-blur-md',
    cardBorder: 'border border-slate-200',
    cardRadius: 'rounded-2xl',
    cardShadow: 'shadow-xl shadow-slate-900/15',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-700',
    textMuted: 'text-slate-500',
    inputBg: 'bg-slate-50',
    inputBorder: 'border-slate-300',
    inputFocusBorder: 'focus:border-blue-800 focus:ring-blue-800/20',
    inputText: 'text-slate-900 placeholder:text-slate-400',
    accentBg: 'bg-blue-900',
    accentText: 'text-white',
    accentHoverBg: 'hover:bg-blue-950',
    accentRing: 'ring-blue-800',
    optionActiveBg: 'bg-blue-50',
    optionActiveBorder: 'border-blue-800',
    optionActiveText: 'text-blue-950',
    optionIdleBg: 'bg-white',
    optionIdleBorder: 'border-slate-200 hover:border-slate-400',
    dividerColor: 'border-slate-200',
    progressBarColor: 'bg-blue-800',
    popupBg: 'bg-white',
    popupBorder: 'border border-slate-200',
    boxMotion: 'cascade',
    liveTextMode: 'ticker-scroll',
    clickEffect: 'spring',
    buttonEffect: 'press',
    scrollDirection: 'zoom',
    previewSwatch: ['#1E3A8A', '#F8FAFC', '#0F172A'],
  },
];

export function getThemeById(id: ThemeId | string | undefined): ThemeDefinition {
  return RENTAL_THEMES.find((t) => t.id === id) ?? RENTAL_THEMES[0];
}
