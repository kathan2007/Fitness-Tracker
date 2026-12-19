/**
 * Asset layer: centralizes placeholder paths for hero images, food photos, and exercise GIFs.
 * All files are served statically from /public/assets/... so they load offline in the PWA.
 */

export const HERO_THEMES = [
  {
    id: 'goku',
    name: 'Goku',
    subtitle: 'Ultra Instinct Discipline',
    quote: 'Power comes in response to a need, not a desire. Push past your limits!',
    dashboardLine: 'Train like a Saiyan — every extra rep unlocks a new level.',
    reportLine: 'Goku says: Your consistency this week broke through another limit!',
    accent: '#F59E0B',
    secondary: '#F97316',
    glow: 'rgba(245, 158, 11, 0.35)',
    image: '/assets/heroes/goku.svg',
  },
  {
    id: 'thor',
    name: 'Thor',
    subtitle: 'Asgardian Thunder',
    quote: 'Strike the iron with thunderous willpower and never drop the hammer.',
    dashboardLine: 'Bring the thunder to every set and recover like a warrior.',
    reportLine: 'Thor says: A worthy week of iron and discipline — Asgard salutes you!',
    accent: '#EF4444',
    secondary: '#38BDF8',
    glow: 'rgba(239, 68, 68, 0.35)',
    image: '/assets/heroes/thor.svg',
  },
  {
    id: 'toji',
    name: 'Toji',
    subtitle: 'Heavenly Restriction',
    quote: 'Zero excuses, pure physical conditioning, razor-sharp execution.',
    dashboardLine: 'Pure physical mastery is forged one calculated session at a time.',
    reportLine: 'Toji says: Precision numbers, clean execution. Keep the pace lethal.',
    accent: '#94A3B8',
    secondary: '#2563EB',
    glow: 'rgba(148, 163, 184, 0.32)',
    image: '/assets/heroes/toji.svg',
  },
  {
    id: 'hulk',
    name: 'Hulk',
    subtitle: 'Unstoppable Gamma Force',
    quote: 'Channel every ounce of rage into raw strength and unstoppable volume.',
    dashboardLine: 'Stay locked in, smash your targets, and feed the muscle.',
    reportLine: 'Hulk says: You crushed the iron and fueled up strong all week!',
    accent: '#22C55E',
    secondary: '#16A34A',
    glow: 'rgba(34, 197, 94, 0.35)',
    image: '/assets/heroes/hulk.svg',
  },
  {
    id: 'ironman',
    name: 'Iron Man',
    subtitle: 'Stark Precision Systems',
    quote: 'Track the data, upgrade the armor, and engineer peak human performance.',
    dashboardLine: 'All biometrics online. Precision nutrition powers peak output.',
    reportLine: 'Iron Man says: Telemetry looks sharp — armor efficiency is climbing.',
    accent: '#DC2626',
    secondary: '#F59E0B',
    glow: 'rgba(220, 38, 38, 0.35)',
    image: '/assets/heroes/ironman.svg',
  },
  {
    id: 'saitama',
    name: 'Saitama',
    subtitle: 'Daily Relentless Habit',
    quote: 'Do the basics every single day until the impossible feels effortless.',
    dashboardLine: 'Show up today, finish the checklist, and stay ridiculously consistent.',
    reportLine: 'Saitama says: Ordinary daily discipline is the secret to serious strength.',
    accent: '#EAB308',
    secondary: '#F97316',
    glow: 'rgba(234, 179, 8, 0.35)',
    image: '/assets/heroes/saitama.svg',
  },
];

export function getHeroById(heroId) {
  return HERO_THEMES.find((h) => h.id === heroId) || HERO_THEMES[0];
}

export const getFoodAssetPath = (slug) => `/assets/foods/${slug}.svg`;
export const getExerciseGifPath = (slug) => `/assets/exercises/${slug}.gif`;
