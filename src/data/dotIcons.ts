/**
 * The two dot-matrix marks set into Home's About line (Figma 809:30455 and
 * 809:30458, "image 2784" and "image 2785"), traced from their pictures into
 * dots so each can be lit one dot at a time (see DotIcon).
 *
 * Coordinates are in the pictures' own 1254 × 1254 box, which the mark is
 * drawn at whole, margins and all, so it sits in the line at Figma's 64 × 64.
 * `ground` is the pale grid behind, `lit` the navy dots that make the figure,
 * and `bars` the strokes joining two of them. The first mark is the picture
 * turned upside down, as Figma flips it.
 */
export type DotMark = {
  /** Radius of a ground dot and of a lit one. */
  r: number;
  rLit: number;
  ground: [number, number][];
  lit: [number, number][];
  bars: [number, number, number, number][];
};

/** A figure — the head on top, two feet below (809:30455). */
export const figureMark: DotMark = {
  r: 42,
  rLit: 43,
  ground: [
    [252, 1001], [466, 1001], [573, 1001], [680, 1001], [787, 1001], [1001, 1001],
    [252, 895], [359, 895], [894, 895], [1001, 895],
    [252, 788], [359, 788], [573, 788], [680, 788], [894, 788], [1001, 788],
    [252, 682], [359, 682], [573, 682], [680, 682], [894, 682], [1001, 682],
    [252, 575], [466, 575], [573, 575], [680, 575], [787, 575], [1001, 575],
    [252, 469], [359, 469], [573, 469], [680, 469], [894, 469], [1001, 469],
    [252, 363], [359, 363], [466, 363], [573, 363], [680, 363], [787, 363], [894, 363], [1001, 363],
    [252, 256], [359, 256], [466, 256], [573, 256], [680, 256], [787, 256], [894, 256], [1001, 256],
  ],
  lit: [
    [360, 1002], [893, 1002], [467, 890], [574, 890], [680, 891], [786, 889], [467, 784],
    [786, 785], [418, 677], [837, 677], [358, 571], [626, 676], [626, 464], [891, 570],
    [421, 466], [831, 465], [519, 361], [626, 360], [734, 361], [626, 257],
  ],
  bars: [
    [467, 890, 574, 890],
    [626, 676, 626, 464],
  ],
};

/** Code — "</>" (809:30458). */
export const codeMark: DotMark = {
  r: 52,
  rLit: 52,
  ground: [
    [239, 239], [368, 239], [497, 239], [626, 239], [755, 239], [884, 239], [1013, 239],
    [239, 365], [368, 365], [497, 365], [626, 365], [884, 365], [1013, 365],
    [239, 490], [368, 490], [626, 490], [1013, 490],
    [497, 616], [497, 742], [755, 742],
    [239, 868], [368, 868], [1013, 868],
    [239, 993], [368, 993], [497, 993], [755, 993], [884, 993], [1013, 993],
  ],
  lit: [
    [753, 369], [477, 493], [728, 490], [872, 494], [357, 595], [689, 606], [942, 595],
    [245, 693], [657, 724], [1014, 693], [356, 785], [610, 840], [918, 786], [453, 868],
    [818, 872], [574, 962],
  ],
  bars: [],
};

/**
 * A mark drawn on the code mark's grid, seven dots across and seven down, so
 * it reads as one family with it: X a lit dot, . the pale ground.
 */
const at = (i: number) => 239 + 129 * i;
const fromRows = (rows: string[]): DotMark => {
  const dots = (want: string) =>
    rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === want ? [[at(x), at(y)] as [number, number]] : [])));
  return { r: 52, rLit: 52, ground: dots("."), lit: dots("X"), bars: [] };
};

/** A 9, for 957 (/info's About). It rests in red, the studio's colour (DotIcon's `tone`). */
export const nineMark = fromRows([
  "..XXX..",
  ".X...X.",
  ".X...X.",
  "..XXXX.",
  ".....X.",
  ".X...X.",
  "..XXX..",
]);

/** A dollar sign, for fintech and Web3 (/info's About). */
export const dollarMark = fromRows([
  "...X...",
  ".XXXXX.",
  ".X.X...",
  ".XXXXX.",
  "...X.X.",
  ".XXXXX.",
  "...X...",
]);

/**
 * A flower, for Home's "Tech, with a little soul" (HomeServices): eight
 * petals about a heart left pale, on the same grid as the About marks.
 */
export const flowerMark = fromRows([
  "...X...",
  ".X.X.X.",
  "..XXX..",
  "XXX.XXX",
  "..XXX..",
  ".X.X.X.",
  "...X...",
]);
