// Zoheaca Design System Colors — Extracted from DESIGN.md
export const colors = {
  // Primary
  primary: '#16A34A',        // emerald-600: CTAs, active tab, accents
  primaryHover: '#15803D',   // emerald-700
  primaryLight: '#F0FDF4',   // emerald-50: soft green tint panels
  primaryForeground: '#FFFFFF',

  // Accent
  accent: '#0EA5E9',         // sky-500: badges, charts, highlight
  accentLight: '#F0F9FF',    // sky-50
  accentForeground: '#FFFFFF',

  // Surface & Background
  background: '#FFFFFF',
  surface: '#F8FAFC',        // slate-50: cards, sections
  surfaceAlt: '#F0FDF4',     // green-50
  surfacePink: '#FFF1F2',    // rose-50
  surfaceGlass: 'rgba(255, 255, 255, 0.85)',
  surfaceGlassDark: 'rgba(15, 23, 42, 0.85)',

  // Border & Dividers
  border: '#E2E8F0',         // slate-200
  borderLight: '#F1F5F9',    // slate-100
  borderDark: '#334155',
  ring: '#16A34A',

  // Text & Content
  foreground: '#0F172A',     // slate-900: headings, body
  mutedForeground: '#64748B',// slate-500: subtitles, captions
  heading: '#0F172A',

  // Status & Feedback
  destructive: '#EF4444',    // red-500
  destructiveLight: '#FEF2F2',
  warning: '#F59E0B',        // amber-500
  warningLight: '#FFFBEB',
  success: '#16A34A',        // emerald-600
  successLight: '#ECFDF5',
  info: '#0EA5E9',           // sky-500
  infoLight: '#F0F9FF',

  // Dark Mode
  dark: {
    background: '#0A0F1C',
    surface: '#111827',
    border: '#1E293B',
    foreground: '#F1F5F9',
    muted: '#94A3B8',
  },

  // Reference Theme Custom Tokens
  brandDark: '#047857',      // Deep emerald CTA buttons
  brandEmerald: '#059669',   // Vibrant emerald badges & highlights
  brandMint: '#E6F7ED',      // Soft mint pastel card hero background
  brandMintLight: '#F0FDF4', // Very soft mint tint
  brandMintBorder: 'rgba(16, 185, 129, 0.25)',
  pageBg: '#F8FAF9',         // Crisp clean off-white background
  cardBorder: '#E5E7EB',
  pillInactiveBg: '#F3F4F6',
  pillInactiveText: '#4B5563',
} as const;

export const radii = {
  sm: 6,
  md: 12,
  lg: 20,
  xl: 24,
  xxl: 32,
  full: 9999,
} as const;
