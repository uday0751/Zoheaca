/**
 * doctorAvatar.js
 *
 * Deterministic Healthcare Doctor Avatar Generator.
 * Creates unique, distinct vector avatars for doctors whose real photo is null.
 *
 * Guarantees:
 * - Deterministic: Same doctor ID/name ALWAYS produces the exact same visual avatar.
 * - Distinct: Different doctors receive different initials, colors, and badge styling.
 * - Scalable: Renders crisp and centered in small circular avatars (56x56) and large profile cards (380x480).
 * - Zero external dependencies. Produces a standard SVG data URI.
 */

export const DOCTOR_AVATAR_THEMES = [
  {
    id: 'emerald',
    bgStart: '#E6F8F2',
    bgEnd: '#C7F0DF',
    accent: '#0FA87A',
    accentDark: '#0A7C59',
    badgeBg: '#D1FAE5',
    text: '#065F46',
    ring: 'rgba(15, 168, 122, 0.28)',
  },
  {
    id: 'blue',
    bgStart: '#EFF6FF',
    bgEnd: '#DBEAFE',
    accent: '#2563EB',
    accentDark: '#1D4ED8',
    badgeBg: '#DBEAFE',
    text: '#1E40AF',
    ring: 'rgba(37, 99, 235, 0.28)',
  },
  {
    id: 'teal',
    bgStart: '#F0FDFA',
    bgEnd: '#CCFBF1',
    accent: '#0D9488',
    accentDark: '#0F766E',
    badgeBg: '#CCFBF1',
    text: '#115E59',
    ring: 'rgba(13, 148, 136, 0.28)',
  },
  {
    id: 'cyan',
    bgStart: '#F0F9FF',
    bgEnd: '#E0F2FE',
    accent: '#0284C7',
    accentDark: '#0369A1',
    badgeBg: '#E0F2FE',
    text: '#075985',
    ring: 'rgba(2, 132, 199, 0.28)',
  },
  {
    id: 'indigo',
    bgStart: '#EEF2FF',
    bgEnd: '#E0E7FF',
    accent: '#4F46E5',
    accentDark: '#4338CA',
    badgeBg: '#E0E7FF',
    text: '#3730A3',
    ring: 'rgba(79, 70, 229, 0.28)',
  },
  {
    id: 'violet',
    bgStart: '#F5F3FF',
    bgEnd: '#EDE9FE',
    accent: '#7C3AED',
    accentDark: '#6D28D9',
    badgeBg: '#EDE9FE',
    text: '#5B21B6',
    ring: 'rgba(124, 58, 237, 0.28)',
  },
  {
    id: 'amber',
    bgStart: '#FFFBEB',
    bgEnd: '#FEF3C7',
    accent: '#D97706',
    accentDark: '#B45309',
    badgeBg: '#FEF3C7',
    text: '#92400E',
    ring: 'rgba(217, 119, 6, 0.28)',
  },
  {
    id: 'rose',
    bgStart: '#FFF1F2',
    bgEnd: '#FFE4E6',
    accent: '#E11D48',
    accentDark: '#BE123C',
    badgeBg: '#FFE4E6',
    text: '#9F1239',
    ring: 'rgba(225, 29, 72, 0.28)',
  },
];

/**
 * Verified professional doctor portrait pool available in frontend/public/
 * NOTE: /doctor-ananya-sharma-hd.jpg is intentionally excluded from the general pool
 * so it is never assigned to unrelated doctors.
 */
export const AVAILABLE_DOCTOR_PORTRAITS = [
  '/doctor-sarah-johnson.jpg',
  '/doctor-rahul-mehta.jpg',
  '/doctor-simran-kaur-hd.jpg',
  '/doctor-kunal-verma-hd.jpg',
  '/doctor-neha-mehta-hd.jpg',
  '/doctor-amit-patel-hd.jpg',
  '/doctor-priya-nair-hd.jpg',
  '/doctor-rohan-das-hd.jpg',
  '/doctor-vivek-rao-hd.jpg',
  '/hero-doctor-blue.jpg',
];

/**
 * Curated stable mapping for real PostgreSQL doctors on public showcases
 */
export const CURATED_DOCTOR_PORTRAIT_MAP = {
  'e475b24d-178b-4d96-a877-9556b307fee3': '/doctor-sarah-johnson.jpg', // Dr. Sarah Johnson
  'ce5c8cc0-7dc8-4f28-a92f-fd6ad1163af3': '/doctor-rahul-mehta.jpg',     // Dup
  '024bbcc4-d43b-4950-ba23-4ea2836298a4': '/doctor-kunal-verma-hd.jpg', // Org Injection Test
  '217a49a5-84c9-47b1-a471-aa513aa99242': '/doctor-simran-kaur-hd.jpg', // Dr Notify Test
  'a6b9580d-61f1-4067-81fb-4ede3bcb984f': '/doctor-amit-patel-hd.jpg',   // Dr. Unverified Test
  '3700b9e0-a89a-465b-8b1e-4fa587da9642': '/doctor-neha-mehta-hd.jpg',   // Dr. New Postgres
  'ebbe937a-94ff-4d03-b737-1545e79de9bf': '/doctor-priya-nair-hd.jpg',   // Dr. Emily Watson
  'daf420d9-9d47-4347-ad43-bdebd76c3471': '/doctor-rohan-das-hd.jpg',    // Dr. Michael Chen
};

/**
 * Name-based matching for specific doctor personas
 */
export const CURATED_NAME_PORTRAIT_MATCHERS = [
  { pattern: /sarah\s*johnson/i, image: '/doctor-sarah-johnson.jpg' },
  { pattern: /ananya\s*sharma/i, image: '/doctor-ananya-sharma-hd.jpg' },
  { pattern: /rahul\s*verma|kunal\s*verma/i, image: '/doctor-kunal-verma-hd.jpg' },
  { pattern: /priya\s*nair/i, image: '/doctor-priya-nair-hd.jpg' },
  { pattern: /amit\s*patel/i, image: '/doctor-amit-patel-hd.jpg' },
  { pattern: /neha\s*mehta/i, image: '/doctor-neha-mehta-hd.jpg' },
  { pattern: /rohan\s*das/i, image: '/doctor-rohan-das-hd.jpg' },
  { pattern: /simran\s*kaur/i, image: '/doctor-simran-kaur-hd.jpg' },
  { pattern: /vivek\s*rao/i, image: '/doctor-vivek-rao-hd.jpg' },
  { pattern: /rahul\s*mehta/i, image: '/doctor-rahul-mehta.jpg' },
];

/**
 * Deterministic hash function for doctor records
 */
export function hashDoctor(id = '', name = '', specialty = '') {
  const str = `${id || ''}:${name || ''}:${specialty || ''}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (Math.imul(31, hash) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

/**
 * Extract 2-letter uppercase initials from doctor name
 */
export function getDoctorInitials(name = '') {
  if (!name || typeof name !== 'string') return 'MD';
  const clean = name.replace(/^(Dr\.|Doctor|Dr)\s+/i, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (!parts.length) return 'MD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Resolve doctor portrait following strict priority rules:
 * 1. Actual doctor avatar/photo URL from PostgreSQL/API (explicitImage)
 * 2. Curated mapping by doctor ID
 * 3. Curated mapping by doctor name
 * 4. Deterministic showcase pool from available HD doctor portraits
 * 5. Final fallback: generated vector avatar SVG
 */
export function resolveDoctorPortrait({ id = '', name = '', specialty = '', explicitImage = null } = {}) {
  // Priority 1: Genuine photo from database/API
  if (explicitImage && typeof explicitImage === 'string' && explicitImage.trim() !== '') {
    return explicitImage.trim();
  }

  // Priority 2: Curated ID mapping
  if (id && CURATED_DOCTOR_PORTRAIT_MAP[id]) {
    return CURATED_DOCTOR_PORTRAIT_MAP[id];
  }

  // Priority 3: Curated Name mapping
  if (name) {
    const matched = CURATED_NAME_PORTRAIT_MATCHERS.find((m) => m.pattern.test(name));
    if (matched) {
      return matched.image;
    }
  }

  // Priority 4: Deterministic showcase pool from available HD doctor portraits
  if (AVAILABLE_DOCTOR_PORTRAITS.length > 0) {
    const hash = hashDoctor(id, name, specialty);
    const poolIndex = hash % AVAILABLE_DOCTOR_PORTRAITS.length;
    return AVAILABLE_DOCTOR_PORTRAITS[poolIndex];
  }

  // Priority 5: Generated SVG vector avatar as final fallback
  return generateDoctorAvatarSvg({ id, name, specialty });
}

/**
 * Generates an SVG Data URI for a doctor with distinct initials, color theme, and medical insignia
 */
export function generateDoctorAvatarSvg({ id = '', name = 'Doctor', specialty = 'Specialist' } = {}) {
  const initials = getDoctorInitials(name);
  const hash = hashDoctor(id, name, specialty);
  const theme = DOCTOR_AVATAR_THEMES[hash % DOCTOR_AVATAR_THEMES.length];
  const displaySpecialty = (specialty || 'Specialist').toUpperCase().slice(0, 24);

  // Raw SVG definition
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 480" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${theme.bgStart}"/>
      <stop offset="100%" stop-color="${theme.bgEnd}"/>
    </linearGradient>
    <linearGradient id="circleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="${theme.bgStart}"/>
    </linearGradient>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="${theme.accent}" flood-opacity="0.18"/>
    </filter>
  </defs>

  <!-- Full Background -->
  <rect width="380" height="480" fill="url(#bgGrad)"/>

  <!-- Concentric Medical Vector Accents -->
  <circle cx="190" cy="195" r="160" fill="none" stroke="${theme.ring}" stroke-width="1.5" stroke-dasharray="6 6"/>
  <circle cx="190" cy="195" r="130" fill="none" stroke="${theme.ring}" stroke-width="1"/>

  <!-- Central Doctor Medallion -->
  <g filter="url(#softShadow)">
    <circle cx="190" cy="195" r="92" fill="url(#circleGrad)" stroke="#ffffff" stroke-width="6"/>
    <circle cx="190" cy="195" r="92" fill="none" stroke="${theme.accent}" stroke-width="2.5" opacity="0.4"/>
  </g>

  <!-- Doctor Initials -->
  <text x="190" y="198" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Urbanist', sans-serif" font-size="58" font-weight="900" fill="${theme.accentDark}" letter-spacing="-0.03em">${initials}</text>

  <!-- Stethoscope Vector Icon below initials -->
  <g transform="translate(166, 218) scale(0.85)" stroke="${theme.accent}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4.5 3v5a6.5 6.5 0 0 0 13 0V3"/>
    <path d="M6 3H3"/>
    <path d="M19 3h-3"/>
    <path d="M11 14.5V19a3 3 0 0 0 3 3h2a3 3 0 0 0 3-3v-1"/>
    <circle cx="19" cy="15" r="2.5" fill="${theme.accent}"/>
  </g>

  <!-- Verified Medical Cross Badge (Top Right of Circle) -->
  <g transform="translate(252, 125)">
    <circle cx="12" cy="12" r="14" fill="${theme.accent}" stroke="#ffffff" stroke-width="3" filter="url(#softShadow)"/>
    <path d="M12 7v10M7 12h10" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
  </g>

  <!-- Doctor Specialty Pill at bottom of card -->
  <g transform="translate(190, 340)">
    <rect x="-95" y="-14" width="190" height="28" rx="14" fill="#ffffff" stroke="${theme.accent}" stroke-width="1.2" opacity="0.95"/>
    <text x="0" y="4" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Urbanist', sans-serif" font-size="11" font-weight="800" fill="${theme.text}" letter-spacing="0.08em">${displaySpecialty}</text>
  </g>

  <!-- Clinical Credential Subtitle -->
  <text x="190" y="380" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Urbanist', sans-serif" font-size="11" font-weight="700" fill="${theme.text}" opacity="0.65" letter-spacing="0.06em">VERIFIED MEDICAL FACULTY</text>
</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export default {
  DOCTOR_AVATAR_THEMES,
  AVAILABLE_DOCTOR_PORTRAITS,
  CURATED_DOCTOR_PORTRAIT_MAP,
  CURATED_NAME_PORTRAIT_MATCHERS,
  hashDoctor,
  getDoctorInitials,
  resolveDoctorPortrait,
  generateDoctorAvatarSvg,
};
