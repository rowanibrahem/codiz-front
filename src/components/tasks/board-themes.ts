import type React from "react";

export type BoardThemeId = "starry" | "aurora" | "emerald" | "sunset" | "light";

export interface BoardTheme {
  id: BoardThemeId;
  labelEn: string;
  labelAr: string;
  swatch: string;
  isDark: boolean;
  canvasStyle: React.CSSProperties;
}

// Painterly swirling Starry Night SVG artwork (smooth organic strokes, zero dots/grid)
const STARRY_SVG = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMid slice'>
    <defs>
      <linearGradient id='sky' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0%' stop-color='#0a193f'/>
        <stop offset='45%' stop-color='#15357a'/>
        <stop offset='100%' stop-color='#0d1b4c'/>
      </linearGradient>
      <radialGradient id='moonGlow' cx='84%' cy='20%' r='26%'>
        <stop offset='0%' stop-color='#fde047' stop-opacity='0.75'/>
        <stop offset='35%' stop-color='#f59e0b' stop-opacity='0.32'/>
        <stop offset='100%' stop-color='#15357a' stop-opacity='0'/>
      </radialGradient>
      <radialGradient id='swirlGlow1' cx='32%' cy='34%' r='32%'>
        <stop offset='0%' stop-color='#38bdf8' stop-opacity='0.45'/>
        <stop offset='60%' stop-color='#1d4ed8' stop-opacity='0.18'/>
        <stop offset='100%' stop-color='#0a193f' stop-opacity='0'/>
      </radialGradient>
      <radialGradient id='swirlGlow2' cx='62%' cy='66%' r='34%'>
        <stop offset='0%' stop-color='#818cf8' stop-opacity='0.38'/>
        <stop offset='100%' stop-color='#0a193f' stop-opacity='0'/>
      </radialGradient>
      <radialGradient id='starGlow' cx='16%' cy='24%' r='16%'>
        <stop offset='0%' stop-color='#fef08a' stop-opacity='0.55'/>
        <stop offset='100%' stop-color='#0a193f' stop-opacity='0'/>
      </radialGradient>
    </defs>
    <rect width='1600' height='900' fill='url(#sky)'/>
    <rect width='1600' height='900' fill='url(#swirlGlow1)'/>
    <rect width='1600' height='900' fill='url(#swirlGlow2)'/>
    <rect width='1600' height='900' fill='url(#moonGlow)'/>
    <rect width='1600' height='900' fill='url(#starGlow)'/>
    <g fill='none' stroke-linecap='round' opacity='0.32'>
      <path d='M-80 340 C 180 220, 420 470, 720 310 C 980 170, 1260 390, 1680 240' stroke='#60a5fa' stroke-width='44'/>
      <path d='M-60 400 C 220 270, 460 520, 760 360 C 1020 220, 1300 440, 1680 300' stroke='#93c5fd' stroke-width='18'/>
      <path d='M-100 560 C 240 430, 560 680, 920 510 C 1200 380, 1420 540, 1700 460' stroke='#38bdf8' stroke-width='34'/>
      <path d='M-40 620 C 280 510, 620 730, 980 570 C 1260 450, 1460 600, 1700 530' stroke='#fbbf24' stroke-width='10' opacity='0.55'/>
      <path d='M120 180 C 340 90, 520 250, 740 160 C 960 70, 1180 210, 1420 120' stroke='#bae6fd' stroke-width='14'/>
      <circle cx='510' cy='310' r='92' stroke='#93c5fd' stroke-width='16' stroke-dasharray='70 36'/>
      <circle cx='510' cy='310' r='56' stroke='#fef08a' stroke-width='10' stroke-dasharray='42 28'/>
      <circle cx='1340' cy='180' r='68' stroke='#fde047' stroke-width='14' stroke-dasharray='54 24'/>
      <circle cx='255' cy='215' r='44' stroke='#fde047' stroke-width='10' stroke-dasharray='32 22'/>
    </g>
    <path d='M0 780 Q 320 700, 680 765 T 1600 720 L 1600 900 L 0 900 Z' fill='#071029' opacity='0.78'/>
    <path d='M0 830 Q 420 770, 880 825 T 1600 785 L 1600 900 L 0 900 Z' fill='#050b1d' opacity='0.88'/>
  </svg>`
)}")`;

// Silky Codiz Aurora flowing waves SVG
const AURORA_SVG = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMid slice'>
    <defs>
      <linearGradient id='bg' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0%' stop-color='#19032a'/>
        <stop offset='50%' stop-color='#320856'/>
        <stop offset='100%' stop-color='#140a33'/>
      </linearGradient>
      <radialGradient id='g1' cx='20%' cy='24%' r='42%'>
        <stop offset='0%' stop-color='#e879f9' stop-opacity='0.42'/>
        <stop offset='100%' stop-color='#19032a' stop-opacity='0'/>
      </radialGradient>
      <radialGradient id='g2' cx='82%' cy='28%' r='44%'>
        <stop offset='0%' stop-color='#6366f1' stop-opacity='0.44'/>
        <stop offset='100%' stop-color='#19032a' stop-opacity='0'/>
      </radialGradient>
      <radialGradient id='g3' cx='54%' cy='86%' r='45%'>
        <stop offset='0%' stop-color='#a855f7' stop-opacity='0.36'/>
        <stop offset='100%' stop-color='#19032a' stop-opacity='0'/>
      </radialGradient>
    </defs>
    <rect width='1600' height='900' fill='url(#bg)'/>
    <rect width='1600' height='900' fill='url(#g1)'/>
    <rect width='1600' height='900' fill='url(#g2)'/>
    <rect width='1600' height='900' fill='url(#g3)'/>
    <path d='M-100 540 C 300 320, 680 680, 1140 420 C 1380 285, 1520 370, 1720 310 L 1720 920 L -100 920 Z' fill='#ffffff' opacity='0.04'/>
    <path d='M-100 680 C 380 500, 820 790, 1300 560 C 1480 480, 1600 540, 1720 510 L 1720 920 L -100 920 Z' fill='#c084fc' opacity='0.06'/>
  </svg>`
)}")`;

// Lush Emerald Lagoon waves SVG
const EMERALD_SVG = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMid slice'>
    <defs>
      <linearGradient id='bg' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0%' stop-color='#04221e'/>
        <stop offset='50%' stop-color='#0a3d35'/>
        <stop offset='100%' stop-color='#062638'/>
      </linearGradient>
      <radialGradient id='g1' cx='22%' cy='20%' r='42%'>
        <stop offset='0%' stop-color='#34d399' stop-opacity='0.34'/>
        <stop offset='100%' stop-color='#04221e' stop-opacity='0'/>
      </radialGradient>
      <radialGradient id='g2' cx='82%' cy='72%' r='44%'>
        <stop offset='0%' stop-color='#22d3ee' stop-opacity='0.30'/>
        <stop offset='100%' stop-color='#04221e' stop-opacity='0'/>
      </radialGradient>
    </defs>
    <rect width='1600' height='900' fill='url(#bg)'/>
    <rect width='1600' height='900' fill='url(#g1)'/>
    <rect width='1600' height='900' fill='url(#g2)'/>
    <path d='M-100 610 C 320 430, 740 720, 1180 490 C 1410 370, 1550 460, 1720 410 L 1720 920 L -100 920 Z' fill='#10b981' opacity='0.07'/>
    <path d='M-100 740 C 420 590, 920 820, 1400 640 L 1720 620 L 1720 920 L -100 920 Z' fill='#021311' opacity='0.35'/>
  </svg>`
)}")`;

// Warm Dusk Horizon SVG
const SUNSET_SVG = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMid slice'>
    <defs>
      <linearGradient id='bg' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0%' stop-color='#24082b'/>
        <stop offset='50%' stop-color='#581048'/>
        <stop offset='100%' stop-color='#2d0e29'/>
      </linearGradient>
      <radialGradient id='sun' cx='80%' cy='24%' r='36%'>
        <stop offset='0%' stop-color='#fbbf24' stop-opacity='0.52'/>
        <stop offset='55%' stop-color='#f43f5e' stop-opacity='0.24'/>
        <stop offset='100%' stop-color='#24082b' stop-opacity='0'/>
      </radialGradient>
      <radialGradient id='glow' cx='22%' cy='72%' r='42%'>
        <stop offset='0%' stop-color='#ec4899' stop-opacity='0.34'/>
        <stop offset='100%' stop-color='#24082b' stop-opacity='0'/>
      </radialGradient>
    </defs>
    <rect width='1600' height='900' fill='url(#bg)'/>
    <rect width='1600' height='900' fill='url(#sun)'/>
    <rect width='1600' height='900' fill='url(#glow)'/>
    <path d='M-100 660 Q 380 540, 840 650 T 1700 590 L 1700 920 L -100 920 Z' fill='#17051c' opacity='0.52'/>
  </svg>`
)}")`;

export const BOARD_THEMES: BoardTheme[] = [
  {
    id: "starry",
    labelEn: "Starry Night",
    labelAr: "ليلة مرصعة",
    swatch: "linear-gradient(135deg, #0b1636 0%, #2563eb 55%, #facc15 100%)",
    isDark: true,
    canvasStyle: {
      backgroundColor: "#0a193f",
      backgroundImage: STARRY_SVG,
      backgroundSize: "cover",
      backgroundPosition: "center",
    },
  },
  {
    id: "aurora",
    labelEn: "Codiz Aurora",
    labelAr: "شفق كوديز",
    swatch: "linear-gradient(135deg, #210035 0%, #7e22ce 55%, #ec4899 100%)",
    isDark: true,
    canvasStyle: {
      backgroundColor: "#19032a",
      backgroundImage: AURORA_SVG,
      backgroundSize: "cover",
      backgroundPosition: "center",
    },
  },
  {
    id: "emerald",
    labelEn: "Deep Forest",
    labelAr: "غابة زمردية",
    swatch: "linear-gradient(135deg, #04221e 0%, #0f766e 60%, #34d399 100%)",
    isDark: true,
    canvasStyle: {
      backgroundColor: "#04221e",
      backgroundImage: EMERALD_SVG,
      backgroundSize: "cover",
      backgroundPosition: "center",
    },
  },
  {
    id: "sunset",
    labelEn: "Warm Dusk",
    labelAr: "غروب دافئ",
    swatch: "linear-gradient(135deg, #3b0764 0%, #be185d 55%, #fbbf24 100%)",
    isDark: true,
    canvasStyle: {
      backgroundColor: "#24082b",
      backgroundImage: SUNSET_SVG,
      backgroundSize: "cover",
      backgroundPosition: "center",
    },
  },
  {
    id: "light",
    labelEn: "Soft Pastel",
    labelAr: "فاتح ناعم",
    swatch: "linear-gradient(135deg, #f8fafc 0%, #e9d5ff 55%, #bae6fd 100%)",
    isDark: false,
    canvasStyle: {
      backgroundColor: "#f4f2fa",
      backgroundImage:
        "radial-gradient(ellipse at 15% 15%, rgba(168, 85, 247, 0.14), transparent 45%), radial-gradient(ellipse at 85% 20%, rgba(56, 189, 248, 0.14), transparent 45%), radial-gradient(ellipse at 50% 90%, rgba(244, 114, 182, 0.10), transparent 45%)",
    },
  },
];

export const BOARD_THEME_STORAGE_KEY = "codiz_tasks_board_theme";

export function getBoardTheme(id: BoardThemeId): BoardTheme {
  return BOARD_THEMES.find((th) => th.id === id) ?? BOARD_THEMES[0];
}
