// Compartilhado entre servidor e telas (TV / Chromebook).
export const SORTEIO_MS = 7200; // roleta das duplas + 3, 2, 1
export const REVEAL_STEP_MS = 620; // cada bloco que pulsa na revelação
export const REVEAL_MS = 800 + 12 * REVEAL_STEP_MS + 1600 + 3400; // ≈ 13.2 s
export const MIN_PLAYERS = 4;
export const PICKS_PER_MEMBER = 3;
export const BOARD_SIZE = 9;

// Lado A = quente, lado B = frio. Cada integrante tem sua cor.
export const TEAM = [
  { cor: '#FF8A00', membros: ['#FF8A00', '#FF4DA6'] },
  { cor: '#00C2FF', membros: ['#00C2FF', '#9D6BFF'] },
];

export const ROUND_TIMES = [30, 45, 60, 90, 120, 180];
export const CHIP_OPTIONS = [50, 100, 200, 500];

export const AVATAR_COLORS = [
  '#FF6B6B', '#FFB347', '#FFD93D', '#6BCB77', '#4D96FF', '#9D6BFF', '#FF4DA6', '#00C2B8',
  '#F78C6B', '#A0E426', '#5BC0EB', '#C77DFF', '#FF8FAB', '#43AA8B', '#F9C74F', '#90BE6D',
];
