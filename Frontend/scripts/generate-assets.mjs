import fs from 'fs';
import path from 'path';

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

// 1. Motivation Avatars (Anime & Avengers)
const avatarsDir = path.resolve('public/avatars');
ensureDir(avatarsDir);

const avatars = [
  {
    id: 'goku',
    bg1: '#FF6B00',
    bg2: '#1E1B4B',
    ring: '#FFB800',
    badge: 'SAIYAN',
    symbol: `<path d="M100 32 L116 74 L160 66 L128 96 L154 134 L104 114 L96 168 L84 116 L40 132 L68 94 L38 62 L84 74 Z" fill="#FFB800" stroke="#FFF" stroke-width="3"/>`,
    initials: 'SG',
  },
  {
    id: 'ironman',
    bg1: '#DC2626',
    bg2: '#450A0A',
    ring: '#00E5FF',
    badge: 'STARK',
    symbol: `<polygon points="100,44 146,72 132,146 100,162 68,146 54,72" fill="#F59E0B" stroke="#FFF" stroke-width="3"/><circle cx="100" cy="105" r="18" fill="#00E5FF" stroke="#FFF" stroke-width="3"/>`,
    initials: 'IM',
  },
  {
    id: 'thor',
    bg1: '#0284C7',
    bg2: '#0F172A',
    ring: '#38BDF8',
    badge: 'ASGARD',
    symbol: `<rect x="64" y="54" width="72" height="44" rx="8" fill="#CBD5E1" stroke="#FFF" stroke-width="3"/><rect x="92" y="98" width="16" height="58" rx="4" fill="#92400E" stroke="#FFF" stroke-width="2"/><path d="M52 50 L72 78 L60 78 L78 106" fill="none" stroke="#00E5FF" stroke-width="4" stroke-linecap="round"/>`,
    initials: 'TH',
  },
  {
    id: 'vegeta',
    bg1: '#2563EB',
    bg2: '#1E1B4B',
    ring: '#FACC15',
    badge: 'PRINCE',
    symbol: `<path d="M58 145 L75 56 L100 84 L125 56 L142 145 Z" fill="#FACC15" stroke="#FFF" stroke-width="3"/><circle cx="100" cy="112" r="14" fill="#1D4ED8" stroke="#FFF" stroke-width="2"/>`,
    initials: 'VG',
  },
  {
    id: 'captain-america',
    bg1: '#1D4ED8',
    bg2: '#1E293B',
    ring: '#EF4444',
    badge: 'CAPTAIN',
    symbol: `<circle cx="100" cy="100" r="52" fill="#DC2626" stroke="#FFF" stroke-width="3"/><circle cx="100" cy="100" r="38" fill="#FFF"/><circle cx="100" cy="100" r="26" fill="#1D4ED8"/><polygon points="100,78 106,94 123,94 109,104 114,120 100,110 86,120 91,104 77,94 94,94" fill="#FFF"/>`,
    initials: 'CA',
  },
  {
    id: 'saitama',
    bg1: '#EAB308',
    bg2: '#7F1D1D',
    ring: '#FF4D2E',
    badge: 'HERO',
    symbol: `<circle cx="100" cy="95" r="40" fill="#FDE68A" stroke="#FFF" stroke-width="3"/><path d="M78 88 L92 92 M122 88 L108 92" stroke="#111" stroke-width="4" stroke-linecap="round"/><path d="M88 115 Q100 124 112 115" fill="none" stroke="#111" stroke-width="3" stroke-linecap="round"/><path d="M58 142 Q100 120 142 142 L150 175 L50 175 Z" fill="#DC2626"/>`,
    initials: 'OP',
  },
];

for (const a of avatars) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <defs>
    <radialGradient id="g-${a.id}" cx="50%" cy="35%" r="70%">
      <stop offset="0%" stop-color="${a.bg1}"/>
      <stop offset="100%" stop-color="${a.bg2}"/>
    </radialGradient>
  </defs>
  <rect width="200" height="200" rx="32" fill="url(#g-${a.id})"/>
  <circle cx="100" cy="100" r="82" fill="none" stroke="${a.ring}" stroke-width="2" stroke-opacity="0.45"/>
  ${a.symbol}
  <rect x="46" y="164" width="108" height="24" rx="12" fill="rgba(8,10,15,0.85)" stroke="${a.ring}" stroke-width="1.5"/>
  <text x="100" y="180" font-family="Arial, sans-serif" font-weight="800" font-size="11" letter-spacing="2" fill="#FFFFFF" text-anchor="middle">${a.badge}</text>
</svg>`;
  fs.writeFileSync(path.join(avatarsDir, `${a.id}.svg`), svg);
}

// 2. Food Photos
const foodsDir = path.resolve('public/foods');
ensureDir(foodsDir);

const foods = [
  { id: 'oatmeal-berries', color: '#8B5CF6', accent: '#F59E0B', emoji: '🥣', label: 'Oats & Whey' },
  { id: 'paneer-bowl', color: '#10B981', accent: '#FBBF24', emoji: '🥗', label: 'Paneer Bowl' },
  { id: 'tofu-stirfry', color: '#059669', accent: '#34D399', emoji: '🥦', label: 'Tofu Stir-Fry' },
  { id: 'chickpea-quinoa', color: '#D97706', accent: '#10B981', emoji: '🍲', label: 'Chickpea Quinoa' },
  { id: 'greek-yogurt', color: '#0284C7', accent: '#38BDF8', emoji: '🫐', label: 'Yogurt & Nuts' },
  { id: 'egg-omelette', color: '#EAB308', accent: '#FDE047', emoji: '🍳', label: 'Egg Omelette' },
  { id: 'boiled-eggs-toast', color: '#F59E0B', accent: '#FBBF24', emoji: '🥚', label: 'Eggs & Toast' },
  { id: 'egg-bhurji', color: '#CA8A04', accent: '#F97316', emoji: '🥘', label: 'Egg Scramble' },
  { id: 'grilled-chicken', color: '#EF4444', accent: '#FF7A1A', emoji: '🍗', label: 'Grilled Chicken' },
  { id: 'salmon-quinoa', color: '#F97316', accent: '#FB7185', emoji: '🐟', label: 'Baked Salmon' },
  { id: 'turkey-wrap', color: '#DC2626', accent: '#FBBF24', emoji: '🌯', label: 'Turkey Wrap' },
  { id: 'tuna-salad', color: '#0EA5E9', accent: '#38BDF8', emoji: '🥗', label: 'Tuna Bowl' },
];

for (const f of foods) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200">
  <defs>
    <linearGradient id="fg-${f.id}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#181E2E"/>
      <stop offset="100%" stop-color="#0B0E17"/>
    </linearGradient>
    <radialGradient id="glow-${f.id}" cx="50%" cy="45%" r="50%">
      <stop offset="0%" stop-color="${f.color}" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="${f.color}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="320" height="200" rx="20" fill="url(#fg-${f.id})"/>
  <rect width="320" height="200" rx="20" fill="url(#glow-${f.id})"/>
  <circle cx="160" cy="92" r="56" fill="rgba(255,255,255,0.04)" stroke="${f.accent}" stroke-width="2" stroke-opacity="0.55"/>
  <circle cx="160" cy="92" r="44" fill="rgba(0,0,0,0.35)"/>
  <text x="160" y="108" font-size="48" text-anchor="middle">${f.emoji}</text>
  <rect x="65" y="158" width="190" height="26" rx="13" fill="rgba(0,0,0,0.65)" stroke="rgba(255,255,255,0.14)"/>
  <text x="160" y="175" font-family="Arial, sans-serif" font-weight="700" font-size="12" fill="#FFFFFF" text-anchor="middle">${f.label}</text>
</svg>`;
  fs.writeFileSync(path.join(foodsDir, `${f.id}.svg`), svg);
}

// 3. Animated Exercise Form Demonstrations (SMIL-animated SVGs rendered in <img> like GIFs)
const exDir = path.resolve('public/exercises');
ensureDir(exDir);

function makeExerciseSvg(title, bodyContent) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180">
  <defs>
    <linearGradient id="exbg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#171D2D"/>
      <stop offset="100%" stop-color="#090C14"/>
    </linearGradient>
  </defs>
  <rect width="240" height="180" rx="18" fill="url(#exbg)"/>
  <line x1="20" y1="146" x2="220" y2="146" stroke="rgba(255,255,255,0.16)" stroke-width="2" stroke-linecap="round"/>
  ${bodyContent}
  <rect x="12" y="10" width="64" height="20" rx="10" fill="rgba(255,77,46,0.22)" stroke="#FF4D2E" stroke-width="1"/>
  <text x="44" y="23" font-family="Arial, sans-serif" font-weight="800" font-size="9" fill="#FF6B4A" text-anchor="middle">FORM DEMO</text>
  <text x="120" y="167" font-family="Arial, sans-serif" font-weight="700" font-size="11" fill="rgba(255,255,255,0.8)" text-anchor="middle">${title}</text>
</svg>`;
}

const exerciseAnimations = {
  'bench-press': makeExerciseSvg(
    'BARBELL BENCH PRESS',
    `
    <rect x="62" y="114" width="116" height="10" rx="4" fill="#334155"/>
    <rect x="82" y="124" width="10" height="22" fill="#475569"/>
    <rect x="148" y="124" width="10" height="22" fill="#475569"/>
    <circle cx="75" cy="104" r="10" fill="#00E5FF"/>
    <line x1="85" y1="108" x2="148" y2="108" stroke="#E2E8F0" stroke-width="8" stroke-linecap="round"/>
    <g>
      <animateTransform attributeName="transform" type="translate" values="0,0; 0,-36; 0,0" dur="1.8s" repeatCount="indefinite"/>
      <line x1="76" y1="74" x2="164" y2="74" stroke="#FF4D2E" stroke-width="5" stroke-linecap="round"/>
      <rect x="66" y="60" width="10" height="28" rx="3" fill="#FFB800"/>
      <rect x="164" y="60" width="10" height="28" rx="3" fill="#FFB800"/>
    </g>
    `
  ),
  'pushup': makeExerciseSvg(
    'PUSH-UP',
    `
    <g>
      <animateTransform attributeName="transform" type="translate" values="0,0; 0,20; 0,0" dur="1.6s" repeatCount="indefinite"/>
      <circle cx="164" cy="92" r="10" fill="#00E5FF"/>
      <line x1="66" y1="122" x2="154" y2="96" stroke="#E2E8F0" stroke-width="8" stroke-linecap="round"/>
      <line x1="146" y1="100" x2="146" y2="126" stroke="#FF4D2E" stroke-width="6" stroke-linecap="round"/>
    </g>
    <line x1="56" y1="144" x2="66" y2="122" stroke="#94A3B8" stroke-width="6" stroke-linecap="round"/>
    `
  ),
  'squat': makeExerciseSvg(
    'SQUAT',
    `
    <g>
      <animateTransform attributeName="transform" type="translate" values="0,0; 0,26; 0,0" dur="1.9s" repeatCount="indefinite"/>
      <circle cx="120" cy="48" r="11" fill="#00E5FF"/>
      <line x1="88" y1="64" x2="152" y2="64" stroke="#FF4D2E" stroke-width="5" stroke-linecap="round"/>
      <rect x="78" y="52" width="10" height="24" rx="3" fill="#FFB800"/>
      <rect x="152" y="52" width="10" height="24" rx="3" fill="#FFB800"/>
      <line x1="120" y1="60" x2="120" y2="98" stroke="#E2E8F0" stroke-width="9" stroke-linecap="round"/>
    </g>
    <line x1="120" y1="102" x2="104" y2="144" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
    <line x1="120" y1="102" x2="136" y2="144" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
    `
  ),
  'pullup': makeExerciseSvg(
    'PULL-UP / CHIN-UP',
    `
    <line x1="54" y1="38" x2="186" y2="38" stroke="#94A3B8" stroke-width="6" stroke-linecap="round"/>
    <g>
      <animateTransform attributeName="transform" type="translate" values="0,28; 0,0; 0,28" dur="2s" repeatCount="indefinite"/>
      <circle cx="120" cy="54" r="10" fill="#00E5FF"/>
      <line x1="120" y1="64" x2="120" y2="102" stroke="#E2E8F0" stroke-width="9" stroke-linecap="round"/>
      <line x1="96" y1="40" x2="112" y2="68" stroke="#FF4D2E" stroke-width="5" stroke-linecap="round"/>
      <line x1="144" y1="40" x2="128" y2="68" stroke="#FF4D2E" stroke-width="5" stroke-linecap="round"/>
    </g>
    `
  ),
  'row': makeExerciseSvg(
    'BARBELL / DB ROW',
    `
    <circle cx="152" cy="70" r="10" fill="#00E5FF"/>
    <line x1="92" y1="96" x2="146" y2="76" stroke="#E2E8F0" stroke-width="9" stroke-linecap="round"/>
    <line x1="92" y1="96" x2="84" y2="144" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
    <line x1="98" y1="96" x2="112" y2="144" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
    <g>
      <animateTransform attributeName="transform" type="translate" values="0,24; 0,-4; 0,24" dur="1.7s" repeatCount="indefinite"/>
      <line x1="138" y1="80" x2="138" y2="110" stroke="#FF4D2E" stroke-width="5" stroke-linecap="round"/>
      <circle cx="138" cy="112" r="10" fill="#FFB800"/>
    </g>
    `
  ),
  'shoulder-press': makeExerciseSvg(
    'OVERHEAD PRESS',
    `
    <circle cx="120" cy="64" r="10" fill="#00E5FF"/>
    <line x1="120" y1="76" x2="120" y2="116" stroke="#E2E8F0" stroke-width="9" stroke-linecap="round"/>
    <line x1="120" y1="116" x2="108" y2="144" stroke="#94A3B8" stroke-width="6" stroke-linecap="round"/>
    <line x1="120" y1="116" x2="132" y2="144" stroke="#94A3B8" stroke-width="6" stroke-linecap="round"/>
    <g>
      <animateTransform attributeName="transform" type="translate" values="0,24; 0,-12; 0,24" dur="1.8s" repeatCount="indefinite"/>
      <line x1="78" y1="54" x2="162" y2="54" stroke="#FF4D2E" stroke-width="5" stroke-linecap="round"/>
      <rect x="70" y="44" width="9" height="20" rx="2" fill="#FFB800"/>
      <rect x="161" y="44" width="9" height="20" rx="2" fill="#FFB800"/>
    </g>
    `
  ),
  'deadlift': makeExerciseSvg(
    'DEADLIFT HINGE',
    `
    <line x1="114" y1="106" x2="104" y2="144" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
    <line x1="126" y1="106" x2="136" y2="144" stroke="#94A3B8" stroke-width="7" stroke-linecap="round"/>
    <g>
      <animateTransform attributeName="transform" type="rotate" values="35 120 106; 0 120 106; 35 120 106" dur="2.1s" repeatCount="indefinite"/>
      <circle cx="120" cy="54" r="10" fill="#00E5FF"/>
      <line x1="120" y1="66" x2="120" y2="106" stroke="#E2E8F0" stroke-width="9" stroke-linecap="round"/>
      <line x1="88" y1="104" x2="152" y2="104" stroke="#FF4D2E" stroke-width="5" stroke-linecap="round"/>
      <circle cx="84" cy="104" r="11" fill="#FFB800"/>
      <circle cx="156" cy="104" r="11" fill="#FFB800"/>
    </g>
    `
  ),
  'bicep-curl': makeExerciseSvg(
    'BICEP CURL',
    `
    <circle cx="120" cy="52" r="10" fill="#00E5FF"/>
    <line x1="120" y1="64" x2="120" y2="112" stroke="#E2E8F0" stroke-width="9" stroke-linecap="round"/>
    <line x1="120" y1="112" x2="110" y2="144" stroke="#94A3B8" stroke-width="6" stroke-linecap="round"/>
    <line x1="120" y1="112" x2="130" y2="144" stroke="#94A3B8" stroke-width="6" stroke-linecap="round"/>
    <line x1="126" y1="70" x2="136" y2="94" stroke="#CBD5E1" stroke-width="5" stroke-linecap="round"/>
    <g>
      <animateTransform attributeName="transform" type="rotate" values="65 136 94; -45 136 94; 65 136 94" dur="1.6s" repeatCount="indefinite"/>
      <line x1="136" y1="94" x2="162" y2="94" stroke="#FF4D2E" stroke-width="5" stroke-linecap="round"/>
      <circle cx="164" cy="94" r="7" fill="#FFB800"/>
    </g>
    `
  ),
  'plank': makeExerciseSvg(
    'CORE PLANK HOLD',
    `
    <g>
      <animateTransform attributeName="transform" type="translate" values="0,0; 0,-3; 0,0" dur="2.2s" repeatCount="indefinite"/>
      <circle cx="176" cy="94" r="10" fill="#00E5FF"/>
      <line x1="62" y1="118" x2="166" y2="100" stroke="#E2E8F0" stroke-width="9" stroke-linecap="round"/>
      <line x1="158" y1="104" x2="158" y2="142" stroke="#FF4D2E" stroke-width="6" stroke-linecap="round"/>
      <line x1="62" y1="118" x2="54" y2="142" stroke="#94A3B8" stroke-width="6" stroke-linecap="round"/>
    </g>
    `
  ),
};

for (const [name, svg] of Object.entries(exerciseAnimations)) {
  fs.writeFileSync(path.join(exDir, `${name}.svg`), svg);
}

console.log('Generated avatars, foods, and animated exercise SVGs successfully!');

