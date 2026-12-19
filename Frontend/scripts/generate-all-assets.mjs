import fs from 'fs';
import path from 'path';

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

// ── Pure JS Animated GIF89a Encoder (Uncompressed LZW blocks for 100% spec compliance) ──
function encodeAnimatedGif(width, height, frames, palette, delayCs = 28) {
  // palette: array of [r, g, b], power of 2 length (16 colors -> colorTableSize = 3 -> 2^(3+1) = 16)
  const out = [];
  const pushBytes = (...bytes) => out.push(...bytes);
  const pushStr = (s) => {
    for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
  };
  const pushU16 = (v) => {
    out.push(v & 0xff, (v >> 8) & 0xff);
  };

  // Header
  pushStr('GIF89a');
  // Logical Screen Descriptor
  pushU16(width);
  pushU16(height);
  // Global Color Table Flag (1) + Color Res (3 -> 4bit) + Sort (0) + Size of GCT (3 -> 16 colors)
  pushBytes(0x80 | (3 << 4) | 3);
  pushBytes(0); // Background color index
  pushBytes(0); // Pixel aspect ratio

  // Global Color Table (16 RGB triplets = 48 bytes)
  for (let i = 0; i < 16; i++) {
    const c = palette[i] || [0, 0, 0];
    pushBytes(c[0], c[1], c[2]);
  }

  // Netscape 2.0 Application Extension for infinite looping
  pushBytes(0x21, 0xff, 0x0b);
  pushStr('NETSCAPE2.0');
  pushBytes(0x03, 0x01);
  pushU16(0); // Loop forever
  pushBytes(0x00);

  // Encode each frame
  const minCodeSize = 4; // 16 colors -> 4 bits -> clear=16, eoi=17
  const clearCode = 16;
  const eoiCode = 17;

  for (const pixels of frames) {
    // Graphic Control Extension
    pushBytes(0x21, 0xf9, 0x04);
    pushBytes(0x04); // Dispose: do not dispose
    pushU16(delayCs);
    pushBytes(0x00); // Transparent index (unused)
    pushBytes(0x00);

    // Image Descriptor
    pushBytes(0x2c);
    pushU16(0);
    pushU16(0);
    pushU16(width);
    pushU16(height);
    pushBytes(0x00); // No local color table

    // Image Data
    pushBytes(minCodeSize);

    // Pack 5-bit codes cleanly with periodic Clear codes so dictionary never overflows 5 bits
    const codeBits = 5;
    let bitBuf = 0;
    let bitCount = 0;
    const lzwBytes = [];

    const writeCode = (code) => {
      bitBuf |= code << bitCount;
      bitCount += codeBits;
      while (bitCount >= 8) {
        lzwBytes.push(bitBuf & 0xff);
        bitBuf >>= 8;
        bitCount -= 8;
      }
    };

    writeCode(clearCode);
    let countSinceClear = 0;
    for (let i = 0; i < pixels.length; i++) {
      writeCode(pixels[i] & 0x0f);
      countSinceClear++;
      // Reset every 12 pixels so 5-bit dictionary (slots 18..31) never needs 6-bit codes
      if (countSinceClear === 12 && i + 1 < pixels.length) {
        writeCode(clearCode);
        countSinceClear = 0;
      }
    }
    writeCode(eoiCode);
    if (bitCount > 0) {
      lzwBytes.push(bitBuf & 0xff);
    }

    // Write sub-blocks of max 255 bytes
    for (let i = 0; i < lzwBytes.length; i += 255) {
      const chunk = lzwBytes.slice(i, i + 255);
      pushBytes(chunk.length, ...chunk);
    }
    pushBytes(0x00); // Block terminator
  }

  pushBytes(0x3b); // GIF Trailer
  return Buffer.from(out);
}

// Rasterizer helpers for 160x120 exercise demo frames
const PALETTE = [
  [15, 23, 42],    // 0: #0F172A Dark Navy bg
  [30, 41, 59],    // 1: #1E293B Card Navy
  [51, 65, 85],    // 2: #334155 Slate floor/bench
  [249, 115, 22],  // 3: #F97316 Brand Orange (barbell/weight)
  [37, 99, 235],   // 4: #2563EB Electric Blue (head/core)
  [248, 250, 252], // 5: #F8FAFC White (body/limbs)
  [234, 179, 8],   // 6: #EAB308 Gold (plates)
  [34, 197, 94],   // 7: #22C55E Green (accent)
  [148, 163, 184], // 8: #94A3B8 Light Slate
  [220, 38, 38],   // 9: #DC2626 Red
  [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0],
];

function createCanvas(w, h) {
  const buf = new Uint8Array(w * h);
  // Subtle gradient/border background
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      buf[y * w + x] = y < h * 0.78 ? 1 : 0;
    }
  }
  return {
    w,
    h,
    buf,
    dot(cx, cy, r, c) {
      const r2 = r * r;
      for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)); y++) {
        for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, Math.ceil(cx + r)); x++) {
          if ((x - cx) ** 2 + (y - cy) ** 2 <= r2) buf[y * w + x] = c;
        }
      }
    },
    rect(x0, y0, rw, rh, c) {
      for (let y = Math.max(0, Math.floor(y0)); y < Math.min(h, Math.ceil(y0 + rh)); y++) {
        for (let x = Math.max(0, Math.floor(x0)); x < Math.min(w, Math.ceil(x0 + rw)); x++) {
          buf[y * w + x] = c;
        }
      }
    },
    line(x0, y0, x1, y1, r, c) {
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        this.dot(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, c);
      }
    },
  };
}

function renderExerciseGif(type) {
  const W = 160;
  const H = 120;
  const phases = [0, 0.5, 1, 0.5];
  const frames = phases.map((p) => {
    const c = createCanvas(W, H);
    // Floor line
    c.rect(14, 96, 132, 3, 2);

    if (type === 'bench' || type === 'chest') {
      // Bench
      c.rect(38, 76, 84, 7, 2);
      c.rect(48, 83, 7, 13, 8);
      c.rect(105, 83, 7, 13, 8);
      // Athlete lying
      c.dot(46, 68, 7, 4);
      c.line(53, 71, 108, 71, 4, 5);
      c.line(108, 71, 122, 92, 3, 8);
      // Moving bar
      const barY = 62 - p * 26;
      c.line(74, 71, 74, barY, 2.5, 5);
      c.line(48, barY, 112, barY, 2.5, 3);
      c.rect(42, barY - 10, 7, 20, 6);
      c.rect(111, barY - 10, 7, 20, 6);
    } else if (type === 'pushup') {
      const drop = p * 16;
      c.dot(118, 56 + drop, 7, 4);
      c.line(42, 86, 112, 62 + drop, 4, 5);
      c.line(106, 66 + drop, 106, 94, 3, 3);
      c.line(42, 86, 36, 95, 3, 8);
    } else if (type === 'squat' || type === 'legs') {
      const dip = p * 22;
      c.dot(80, 28 + dip, 7, 4);
      c.line(80, 35 + dip, 80, 62 + dip, 4, 5);
      // Barbell across shoulders
      c.line(52, 38 + dip, 108, 38 + dip, 2.5, 3);
      c.rect(46, 30 + dip, 6, 16, 6);
      c.rect(108, 30 + dip, 6, 16, 6);
      // Knees bending out
      c.line(80, 62 + dip, 66 - p * 6, 78 + dip * 0.4, 3.5, 8);
      c.line(66 - p * 6, 78 + dip * 0.4, 68, 95, 3.5, 8);
      c.line(80, 62 + dip, 94 + p * 6, 78 + dip * 0.4, 3.5, 8);
      c.line(94 + p * 6, 78 + dip * 0.4, 92, 95, 3.5, 8);
    } else if (type === 'pullup' || type === 'back') {
      // Pullup bar
      c.rect(34, 18, 92, 4, 8);
      const lift = p * 22;
      const headY = 50 - lift;
      c.dot(80, headY, 7, 4);
      c.line(80, headY + 7, 80, headY + 34, 4, 5);
      c.line(60, 20, 74, headY + 12, 2.5, 3);
      c.line(100, 20, 86, headY + 12, 2.5, 3);
      c.line(80, headY + 34, 73, headY + 52, 3, 8);
      c.line(80, headY + 34, 87, headY + 52, 3, 8);
    } else if (type === 'shoulder') {
      c.dot(80, 34, 7, 4);
      c.line(80, 41, 80, 70, 4, 5);
      c.line(80, 70, 70, 95, 3.5, 8);
      c.line(80, 70, 90, 95, 3.5, 8);
      const pressY = 44 - p * 24;
      c.line(54, pressY, 106, pressY, 2.5, 3);
      c.rect(48, pressY - 8, 6, 16, 6);
      c.rect(106, pressY - 8, 6, 16, 6);
      c.line(66, 46, 62, pressY, 2.5, 5);
      c.line(94, 46, 98, pressY, 2.5, 5);
    } else if (type === 'curl' || type === 'arms') {
      c.dot(76, 30, 7, 4);
      c.line(76, 37, 76, 68, 4, 5);
      c.line(76, 68, 68, 95, 3.5, 8);
      c.line(76, 68, 84, 95, 3.5, 8);
      c.line(80, 42, 88, 58, 3, 5);
      const angle = 0.7 - p * 1.9;
      const hx = 88 + Math.cos(angle) * 20;
      const hy = 58 + Math.sin(angle) * 20;
      c.line(88, 58, hx, hy, 3, 3);
      c.dot(hx, hy, 5.5, 6);
    } else if (type === 'deadlift') {
      const hinge = (1 - p) * 0.65;
      const hipX = 76;
      const hipY = 66;
      const shX = hipX + Math.sin(hinge) * 28;
      const shY = hipY - Math.cos(hinge) * 28;
      c.dot(shX + 4, shY - 6, 7, 4);
      c.line(hipX, hipY, shX, shY, 4, 5);
      c.line(hipX, hipY, 72, 95, 3.5, 8);
      c.line(hipX, hipY, 82, 95, 3.5, 8);
      const barY = shY + 24;
      c.line(shX, shY + 3, shX + 4, barY, 2.5, 5);
      c.line(shX - 18, barY, shX + 26, barY, 2.5, 3);
      c.dot(shX - 18, barY, 7, 6);
      c.dot(shX + 26, barY, 7, 6);
    } else {
      // Core / Plank / Mountain climber
      const lift = p * 5;
      c.dot(120, 66 - lift, 7, 4);
      c.line(42, 82, 114, 70 - lift, 4, 5);
      c.line(108, 74 - lift, 108, 94, 3, 3);
      c.line(42, 82, 36, 95, 3, 8);
    }
    return c.buf;
  });

  return encodeAnimatedGif(W, H, frames, PALETTE, 28);
}

// ── Generate Exercise GIFs ──────────────────────────────────────────────────
const exDir = path.resolve('public/assets/exercises');
ensureDir(exDir);

const exerciseGifTypes = {
  'bench-press': 'bench',
  'incline-press': 'bench',
  'chest-fly': 'bench',
  'push-up': 'pushup',
  'diamond-pushup': 'pushup',
  'dip': 'pushup',
  'squat': 'squat',
  'goblet-squat': 'squat',
  'lunge': 'squat',
  'leg-press': 'squat',
  'calf-raise': 'squat',
  'pull-up': 'pullup',
  'lat-pulldown': 'pullup',
  'barbell-row': 'deadlift',
  'dumbbell-row': 'deadlift',
  'deadlift': 'deadlift',
  'romanian-deadlift': 'deadlift',
  'hip-thrust': 'deadlift',
  'overhead-press': 'shoulder',
  'lateral-raise': 'shoulder',
  'pike-pushup': 'shoulder',
  'bicep-curl': 'curl',
  'hammer-curl': 'curl',
  'tricep-extension': 'curl',
  'plank': 'core',
  'mountain-climber': 'core',
  'crunch': 'core',
};

for (const [slug, type] of Object.entries(exerciseGifTypes)) {
  const gifBuf = renderExerciseGif(type);
  fs.writeFileSync(path.join(exDir, `${slug}.gif`), gifBuf);
}

// ── Generate 6 Hero Portraits (SVG) ─────────────────────────────────────────
const heroesDir = path.resolve('public/assets/heroes');
ensureDir(heroesDir);

const heroes = [
  {
    id: 'goku',
    name: 'GOKU',
    bg1: '#F59E0B',
    bg2: '#1E1B4B',
    accent: '#F59E0B',
    emblem: `<path d="M100 28 L118 72 L162 62 L130 94 L156 132 L106 114 L98 164 L84 114 L42 130 L68 94 L38 60 L84 72 Z" fill="#F59E0B" stroke="#FFF" stroke-width="3"/><circle cx="100" cy="96" r="16" fill="#0F172A" stroke="#FFF" stroke-width="2"/><text x="100" y="102" font-family="Arial" font-weight="900" font-size="14" fill="#F59E0B" text-anchor="middle">悟</text>`,
  },
  {
    id: 'thor',
    name: 'THOR',
    bg1: '#EF4444',
    bg2: '#0F172A',
    accent: '#EF4444',
    emblem: `<rect x="64" y="50" width="72" height="44" rx="8" fill="#CBD5E1" stroke="#FFF" stroke-width="3"/><rect x="92" y="94" width="16" height="58" rx="4" fill="#78350F" stroke="#FFF" stroke-width="2"/><path d="M46 44 L68 74 L54 74 L76 106" fill="none" stroke="#38BDF8" stroke-width="5" stroke-linecap="round"/><path d="M154 44 L132 74 L146 74 L124 106" fill="none" stroke="#38BDF8" stroke-width="5" stroke-linecap="round"/>`,
  },
  {
    id: 'toji',
    name: 'TOJI',
    bg1: '#64748B',
    bg2: '#090D16',
    accent: '#94A3B8',
    emblem: `<path d="M52 136 L146 42 L156 52 L62 146 Z" fill="#E2E8F0" stroke="#94A3B8" stroke-width="2"/><circle cx="100" cy="94" r="34" fill="none" stroke="#94A3B8" stroke-width="4" stroke-dasharray="10 6"/><path d="M74 86 L126 106" stroke="#EF4444" stroke-width="4" stroke-linecap="round"/>`,
  },
  {
    id: 'hulk',
    name: 'HULK',
    bg1: '#22C55E',
    bg2: '#052E16',
    accent: '#22C55E',
    emblem: `<rect x="62" y="56" width="76" height="68" rx="18" fill="#22C55E" stroke="#FFF" stroke-width="3"/><line x1="81" y1="56" x2="81" y2="90" stroke="#052E16" stroke-width="4"/><line x1="100" y1="56" x2="100" y2="92" stroke="#052E16" stroke-width="4"/><line x1="119" y1="56" x2="119" y2="90" stroke="#052E16" stroke-width="4"/><path d="M62 96 Q100 112 138 96" fill="none" stroke="#052E16" stroke-width="4"/>`,
  },
  {
    id: 'ironman',
    name: 'IRON MAN',
    bg1: '#DC2626',
    bg2: '#450A0A',
    accent: '#F59E0B',
    emblem: `<polygon points="100,42 146,72 132,144 100,158 68,144 54,72" fill="#F59E0B" stroke="#FFF" stroke-width="3"/><circle cx="100" cy="102" r="20" fill="#38BDF8" stroke="#FFF" stroke-width="3"/><circle cx="100" cy="102" r="9" fill="#E0F2FE"/>`,
  },
  {
    id: 'saitama',
    name: 'SAITAMA',
    bg1: '#EAB308',
    bg2: '#451A03',
    accent: '#EAB308',
    emblem: `<circle cx="100" cy="92" r="38" fill="#FDE68A" stroke="#FFF" stroke-width="3"/><path d="M78 85 L92 89 M122 85 L108 89" stroke="#1E293B" stroke-width="4" stroke-linecap="round"/><path d="M90 112 Q100 119 110 112" fill="none" stroke="#1E293B" stroke-width="3" stroke-linecap="round"/><path d="M56 138 Q100 116 144 138 L152 168 L48 168 Z" fill="#DC2626"/>`,
  },
];

for (const h of heroes) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <defs>
    <radialGradient id="hg-${h.id}" cx="50%" cy="35%" r="70%">
      <stop offset="0%" stop-color="${h.bg1}"/>
      <stop offset="100%" stop-color="${h.bg2}"/>
    </radialGradient>
  </defs>
  <rect width="200" height="200" rx="28" fill="url(#hg-${h.id})"/>
  <circle cx="100" cy="100" r="82" fill="none" stroke="${h.accent}" stroke-width="2" stroke-opacity="0.55"/>
  ${h.emblem}
  <rect x="44" y="162" width="112" height="24" rx="12" fill="rgba(15,23,42,0.88)" stroke="${h.accent}" stroke-width="1.5"/>
  <text x="100" y="178" font-family="Arial, sans-serif" font-weight="800" font-size="11" letter-spacing="2" fill="#FFFFFF" text-anchor="middle">${h.name}</text>
</svg>`;
  fs.writeFileSync(path.join(heroesDir, `${h.id}.svg`), svg);
}

// ── Generate 24 Food Photos (SVG) ───────────────────────────────────────────
const foodsDir = path.resolve('public/assets/foods');
ensureDir(foodsDir);

const foodVisuals = [
  { id: 'veg-oats', emoji: '🥣', color: '#22C55E', title: 'Protein Oats' },
  { id: 'veg-paneer-bowl', emoji: '🥗', color: '#22C55E', title: 'Paneer Bowl' },
  { id: 'veg-tofu-stirfry', emoji: '🥦', color: '#22C55E', title: 'Tofu Stir-Fry' },
  { id: 'veg-chickpea-salad', emoji: '🍲', color: '#22C55E', title: 'Chickpea Salad' },
  { id: 'veg-greek-yogurt', emoji: '🫐', color: '#22C55E', title: 'Yogurt Parfait' },
  { id: 'veg-lentil-dal', emoji: '🍛', color: '#22C55E', title: 'Lentil Quinoa' },
  { id: 'veg-cottage-toast', emoji: '🥑', color: '#22C55E', title: 'Avocado Toast' },
  { id: 'veg-soya-chunks', emoji: '🥘', color: '#22C55E', title: 'Soya Rice Bowl' },
  { id: 'veg-whey-smoothie', emoji: '🥤', color: '#22C55E', title: 'Peanut Smoothie' },
  { id: 'egg-omelette', emoji: '🍳', color: '#F59E0B', title: 'Spinach Omelette' },
  { id: 'egg-boiled-toast', emoji: '🥚', color: '#F59E0B', title: 'Boiled Eggs' },
  { id: 'egg-bhurji', emoji: '🥘', color: '#F59E0B', title: 'Egg Scramble' },
  { id: 'egg-avocado-muffin', emoji: '🥯', color: '#F59E0B', title: 'Egg Muffin' },
  { id: 'egg-fried-rice', emoji: '🍚', color: '#F59E0B', title: 'Egg Brown Rice' },
  { id: 'egg-shakshuka', emoji: '🍅', color: '#F59E0B', title: 'Shakshuka' },
  { id: 'egg-salad-wrap', emoji: '🌯', color: '#F59E0B', title: 'Egg Salad Wrap' },
  { id: 'nonveg-grilled-chicken', emoji: '🍗', color: '#EF4444', title: 'Grilled Chicken' },
  { id: 'nonveg-salmon-quinoa', emoji: '🐟', color: '#EF4444', title: 'Baked Salmon' },
  { id: 'nonveg-turkey-wrap', emoji: '🌯', color: '#EF4444', title: 'Turkey Wrap' },
  { id: 'nonveg-tuna-bowl', emoji: '🥗', color: '#EF4444', title: 'Tuna Bowl' },
  { id: 'nonveg-steak-potato', emoji: '🥩', color: '#EF4444', title: 'Lean Steak' },
  { id: 'nonveg-shrimp-pasta', emoji: '🍤', color: '#EF4444', title: 'Garlic Shrimp' },
  { id: 'nonveg-chicken-curry', emoji: '🍛', color: '#EF4444', title: 'Chicken Curry' },
  { id: 'nonveg-cod-greens', emoji: '🐠', color: '#EF4444', title: 'Roasted Cod' },
];

for (const fv of foodVisuals) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200">
  <defs>
    <linearGradient id="fbg-${fv.id}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1E293B"/>
      <stop offset="100%" stop-color="#0F172A"/>
    </linearGradient>
    <radialGradient id="fgl-${fv.id}" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="${fv.color}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="${fv.color}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="320" height="200" fill="url(#fbg-${fv.id})"/>
  <rect width="320" height="200" fill="url(#fgl-${fv.id})"/>
  <circle cx="160" cy="92" r="54" fill="rgba(15,23,42,0.55)" stroke="${fv.color}" stroke-width="2" stroke-opacity="0.6"/>
  <text x="160" y="109" font-size="48" text-anchor="middle">${fv.emoji}</text>
  <rect x="65" y="156" width="190" height="26" rx="13" fill="rgba(15,23,42,0.85)" stroke="rgba(255,255,255,0.16)"/>
  <text x="160" y="173" font-family="Arial, sans-serif" font-weight="700" font-size="12" fill="#F8FAFC" text-anchor="middle">${fv.title}</text>
</svg>`;
  fs.writeFileSync(path.join(foodsDir, `${fv.id}.svg`), svg);
}

console.log('Generated', Object.keys(exerciseGifTypes).length, 'animated GIFs,', heroes.length, 'hero portraits, and', foodVisuals.length, 'food photos!');
