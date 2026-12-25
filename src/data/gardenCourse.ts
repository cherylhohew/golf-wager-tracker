export type TeeBox = 'black' | 'blue' | 'white' | 'red';

export type CoursePresetId =
  | 'tmcc-garden-18'
  | 'tmcc-garden-front9'
  | 'tmcc-garden-back9'
  | 'tmcc-tampines-18'
  | 'tmcc-tampines-front9'
  | 'tmcc-tampines-back9'
  | 'custom';

export type TmccCourseKey = 'garden' | 'tampines';

export interface CourseHoleInfo {
  hole: number;
  par: number;
  indexMen: number;
  indexLadies?: number;
  distances: Record<TeeBox, number>; // meters
  description: string;
  photoUrl: string;
  strokeSaverUrl: string;
}

export const TMCC_ASSETS = {
  logoUrl: 'https://www.tmcc.org.sg/wp-content/themes/tmcc2021/images/tmcc-logo.webp',
  garden: {
    name: 'TMCC Garden Course',
    shortName: 'Garden Course',
    designer: 'Robert Trent Jones II',
    par: 71,
    heroBannerUrl:
      'https://www.tmcc.org.sg/wp-content/uploads/2021/07/garden_course_header_background-1.jpg',
    overviewMapUrl:
      'https://www.tmcc.org.sg/wp-content/uploads/2025/10/FINAL-ARTWORK_2025_GARDEN-COURSE-LAYOUT.jpg',
    scorecardPdfUrl:
      'https://www.tmcc.org.sg/wp-content/uploads/2025/11/GARDEN-COURSE-SCORECARD-2025-1.pdf',
  },
  tampines: {
    name: 'TMCC Tampines Course',
    shortName: 'Tampines Course',
    designer: 'Phil Jacobs Design',
    par: 72,
    heroBannerUrl:
      'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-course-header-background.jpg',
    overviewMapUrl:
      'https://www.tmcc.org.sg/wp-content/uploads/2025/04/TMCC-Latest-Tampines-Course-Layout.jpg',
    scorecardPdfUrl:
      'https://www.tmcc.org.sg/wp-content/uploads/2025/12/TAMPINES-COURSE-SCORECARD-2025-8.pdf',
  },
  // Legacy aliases
  heroBannerUrl:
    'https://www.tmcc.org.sg/wp-content/uploads/2021/07/garden_course_header_background-1.jpg',
  overviewMapUrl:
    'https://www.tmcc.org.sg/wp-content/uploads/2025/10/FINAL-ARTWORK_2025_GARDEN-COURSE-LAYOUT.jpg',
} as const;

export const TEE_BOX_META: Record<
  TeeBox,
  { label: string; color: string; border?: string }
> = {
  black: { label: 'Black', color: '#111111' },
  blue: { label: 'Blue', color: '#198fcd' },
  white: { label: 'White', color: '#ffffff', border: '#11346e' },
  red: { label: 'Red', color: '#eb222d' },
};

export const TMCC_GARDEN_HOLES: CourseHoleInfo[] = [
  {
    hole: 1,
    par: 4,
    indexMen: 1,
    indexLadies: 5,
    distances: { black: 384, blue: 384, white: 364, red: 345 },
    description:
      'Strong opening par 4 with a wide landing area that narrows down the fairway. Approach shots to the elevated green favour left-to-right; use the left and back contours to take the front bunker out of play.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-1.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/GARDEN-HOLE-01.jpg',
  },
  {
    hole: 2,
    par: 3,
    indexMen: 5,
    indexLadies: 13,
    distances: { black: 200, blue: 185, white: 155, red: 140 },
    description:
      'Downhill par 3 from one of the highest points on the course with panoramic views. Appears surrounded by sand, but hidden safe bail-out areas sit to the right and front left.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-2.jpg',
    strokeSaverUrl:
      'https://www.tmcc.org.sg/wp-content/uploads/2025/10/STROKESAVER_GARDEN-FLAT-DRAWING-HOLE-BY-HOLE-02.png',
  },
  {
    hole: 3,
    par: 5,
    indexMen: 13,
    indexLadies: 1,
    distances: { black: 498, blue: 498, white: 478, red: 450 },
    description:
      'A long serpentine par 5 punctuated by a central "decision" bunker. The best angle into the green comes from taking on the central bunker and approaching from the right side of the fairway.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-3.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/GARDEN-HOLE-03.jpg',
  },
  {
    hole: 4,
    par: 4,
    indexMen: 7,
    indexLadies: 9,
    distances: { black: 320, blue: 300, white: 280, red: 275 },
    description:
      'Shorter par 4 to a wide fairway tilted left-to-right. Aim toward the left side of the fairway for the best angle into the elevated green.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-4.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/GARDEN-HOLE-04.png',
  },
  {
    hole: 5,
    par: 4,
    indexMen: 3,
    indexLadies: 11,
    distances: { black: 339, blue: 320, white: 310, red: 302 },
    description:
      'Straightaway par 4 with two strategic aiming bunkers. Best approach is close to the far-left fairway bunker; beware the front-left green contour that collects balls away.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-5.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/GARDEN-HOLE-05.png',
  },
  {
    hole: 6,
    par: 4,
    indexMen: 11,
    indexLadies: 7,
    distances: { black: 312, blue: 300, white: 290, red: 278 },
    description:
      'The only bunker-less par 4 on the course. Best line off the tee is the safe right side of the fairway to roll shots into the multifaceted green guarded by a lake on the left.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-6.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/GARDEN-HOLE-06.png',
  },
  {
    hole: 7,
    par: 3,
    indexMen: 17,
    indexLadies: 17,
    distances: { black: 151, blue: 141, white: 131, red: 121 },
    description:
      'Highlighted by a small pot bunker on the left and a collection hollow beyond. Take an extra club for back pins; the front half tilts back-to-front while the back half feeds toward the hollow.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-7.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/GARDEN-HOLE-07.png',
  },
  {
    hole: 8,
    par: 4,
    indexMen: 15,
    indexLadies: 15,
    distances: { black: 294, blue: 280, white: 265, red: 255 },
    description:
      'Short slight dogleg right demanding precise tee placement. The green is fortified by rear bunkers—members tip: a hidden fairway hollow on the front left is the smart miss.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-8.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/GARDEN-HOLE-08.jpg',
  },
  {
    hole: 9,
    par: 5,
    indexMen: 9,
    indexLadies: 3,
    distances: { black: 510, blue: 490, white: 450, red: 437 },
    description:
      'Long straightaway par 5 closing the front nine around three indented fairway bunkers. Favor the right side to avoid the menacing left greenside bunker and roll onto the peninsula green.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-9.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/GARDEN-HOLE-09.jpg',
  },
  {
    hole: 10,
    par: 4,
    indexMen: 6,
    indexLadies: 6,
    distances: { black: 340, blue: 320, white: 300, red: 280 },
    description:
      'Opens the back nine over a horizon-line fairway into a sheltered low-point green protected by a right bunker. The fairway hollow to the left is a forgiving miss.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-10.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/GARDEN-HOLE-10.png',
  },
  {
    hole: 11,
    par: 3,
    indexMen: 16,
    indexLadies: 18,
    distances: { black: 126, blue: 126, white: 110, red: 100 },
    description:
      "Accepts shots shaped left-to-right. RTJ II's tip: take one extra club and play off the left bank to clear the small greenside bunker and take the pond completely out of play.",
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-11.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/GARDEN-HOLE-11.jpg',
  },
  {
    hole: 12,
    par: 4,
    indexMen: 18,
    indexLadies: 14,
    distances: { black: 291, blue: 291, white: 271, red: 250 },
    description:
      'Shortish par 4 requiring accuracy off the tee into a half-punchbowl green sloping high-left to low-right, with a hidden hollow gathering aggressive shots to back-right pins.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-12.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/GARDEN-HOLE-12.jpg',
  },
  {
    hole: 13,
    par: 5,
    indexMen: 14,
    indexLadies: 10,
    distances: { black: 472, blue: 452, white: 442, red: 432 },
    description:
      'Boomerang par 5 playing downhill out of a chute of mature trees through a valley. Approach to the bunker-less green tests your nerve with a lake lurking directly behind.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-13.jpg',
    strokeSaverUrl:
      'https://www.tmcc.org.sg/wp-content/uploads/2025/10/STROKESAVER_GARDEN-FLAT-DRAWING-HOLE-BY-HOLE-13.png',
  },
  {
    hole: 14,
    par: 3,
    indexMen: 2,
    indexLadies: 8,
    distances: { black: 174, blue: 155, white: 135, red: 118 },
    description:
      'Signature island green reimagined from the original design. Large green surface that demands precision, nerve, and clean club selection.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-14.jpg',
    strokeSaverUrl:
      'https://www.tmcc.org.sg/wp-content/uploads/2025/10/STROKESAVER_GARDEN-FLAT-DRAWING-HOLE-BY-HOLE-14.png',
  },
  {
    hole: 15,
    par: 4,
    indexMen: 4,
    indexLadies: 2,
    distances: { black: 381, blue: 365, white: 340, red: 320 },
    description:
      'Straightaway par 4 highlighted by a unique "Principal\'s Nose" bunker. The best open view and angle into the green comes from playing left of Principal\'s Nose.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-15.jpg',
    strokeSaverUrl:
      'https://www.tmcc.org.sg/wp-content/uploads/2025/10/STROKESAVER_GARDEN-FLAT-DRAWING-HOLE-BY-HOLE-15.png',
  },
  {
    hole: 16,
    par: 4,
    indexMen: 8,
    indexLadies: 12,
    distances: { black: 300, blue: 280, white: 259, red: 250 },
    description:
      "Slightly uphill right-to-left par 4 best approached from the right fairway. RTJ II's advice: take an extra club and use the forgiving uphill right backstop to feed balls onto the green.",
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-16.jpg',
    strokeSaverUrl:
      'https://www.tmcc.org.sg/wp-content/uploads/2025/10/STROKESAVER_GARDEN-FLAT-DRAWING-HOLE-BY-HOLE-16-1.png',
  },
  {
    hole: 17,
    par: 3,
    indexMen: 12,
    indexLadies: 16,
    distances: { black: 138, blue: 128, white: 122, red: 103 },
    description:
      'The shortest and sweetest hole on the course—slightly downhill to a small valley green surrounded by menacing bunkers. Watch the swirling wind here.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-17.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/GARDEN-HOLE-17-1.png',
  },
  {
    hole: 18,
    par: 5,
    indexMen: 10,
    indexLadies: 4,
    distances: { black: 476, blue: 461, white: 442, red: 430 },
    description:
      'Risk-reward finishing par 5. Hug the left fairway bunker off the tee for the best line over the ridgeline, leaving a slightly downhill shot to a cape-inspired green accepting right-to-left shots.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-18.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/GARDEN-HOLE-18.jpg',
  },
];

export const TMCC_TAMPINES_HOLES: CourseHoleInfo[] = [
  {
    hole: 1,
    par: 4,
    indexMen: 13,
    distances: { black: 352, blue: 336, white: 312, red: 288 },
    description:
      'Plays slightly downhill with two left fairway bunkers challenging long hitters. A small lake guards the right of the kidney-shaped green; conservative play is to the front.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-1-1.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole01.jpg',
  },
  {
    hole: 2,
    par: 4,
    indexMen: 3,
    distances: { black: 469, blue: 440, white: 407, red: 371 },
    description:
      'Very long par 4 framed tightly by trees on both sides. A right-front bunker guards the softly undulating green, with a forgiving bailout area to the left.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/05/Hole-2.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole02.jpg',
  },
  {
    hole: 3,
    par: 4,
    indexMen: 7,
    distances: { black: 406, blue: 378, white: 354, red: 312 },
    description:
      'Dogleg left with a lake from tee to green and no fairway bunkers. Note the optical illusion: the left greenside bunker sits 15m short of the green edge.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-3-1.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole03.jpg',
  },
  {
    hole: 4,
    par: 3,
    indexMen: 11,
    distances: { black: 232, blue: 190, white: 176, red: 154 },
    description:
      'Longest par 3 on the course with a Redan-style green angled at 45 degrees. A front-left bunker hides back-left pins—par here is always a great score.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tmcc-tampines-course_hole04-image01.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole04.jpg',
  },
  {
    hole: 5,
    par: 5,
    indexMen: 1,
    distances: { black: 581, blue: 545, white: 512, red: 451 },
    description:
      'Index 1 championship par 5 crossing a canal between the first and second landing areas. Stay sharp around the fairway bunkers and a narrow left bunker on the second shot.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/10/Hole-5-1.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole05.jpg',
  },
  {
    hole: 6,
    par: 3,
    indexMen: 15,
    distances: { black: 158, blue: 137, white: 122, red: 104 },
    description:
      'Elevated green sitting 6m above the tee so the base of the flag is hidden. A pronounced central valley splits the left and right sides of the putting surface.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/05/Hole-6.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole06.jpg',
  },
  {
    hole: 7,
    par: 4,
    indexMen: 5,
    distances: { black: 392, blue: 377, white: 320, red: 295 },
    description:
      'Framed by a large left fairway bunker and lake on the right. A central fairway mound rewards playing left or right for a clear view into the subtle two-level green.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/05/Hole-7.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole07.jpg',
  },
  {
    hole: 8,
    par: 5,
    indexMen: 9,
    distances: { black: 520, blue: 501, white: 475, red: 440 },
    description:
      'Soft dogleg left where the right side gives the best angle—watch the water on the right. Decide whether to lay up short of or carry the cross bunkers on shot two.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/05/Hole-8.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole08.jpg',
  },
  {
    hole: 9,
    par: 4,
    indexMen: 17,
    distances: { black: 305, blue: 286, white: 272, red: 229 },
    description:
      'Risk-reward short par 4 with a double-tier green and signature "church pew" bunker shared with the 18th. Long hitters can drive it, but misses leave a tricky pitch.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tmcc-tampines-course_hole09-image01.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole09.jpg',
  },
  {
    hole: 10,
    par: 5,
    indexMen: 4,
    distances: { black: 547, blue: 532, white: 504, red: 476 },
    description:
      'Elevated tees overlook a wide fairway with a lake hugging the entire left side to the elongated green. Reachable in two downwind if you clear the front-right bunkers.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tmcc-tampines-course_hole10-image01.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole10.jpg',
  },
  {
    hole: 11,
    par: 4,
    indexMen: 12,
    distances: { black: 384, blue: 361, white: 338, red: 302 },
    description:
      'Slight dogleg right playing uphill to the landing area then downhill to the green. A steep slope fronts the green, and a central ridge separates front and back pins.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/05/Hole-11.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole11.jpg',
  },
  {
    hole: 12,
    par: 4,
    indexMen: 14,
    distances: { black: 398, blue: 368, white: 357, red: 324 },
    description:
      'Fairway drops away toward a green framed by a stone wall behind. Watch for the blind center-left bunker at 300m and subtle swales running across the green.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/05/Hole-12.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole12.jpg',
  },
  {
    hole: 13,
    par: 4,
    indexMen: 8,
    distances: { black: 390, blue: 361, white: 343, red: 314 },
    description:
      'Dogleg right around a lake. Downwind, bold hitters can cut the corner for a short wedge; into the wind, favor the left side while avoiding the fairway bunkers.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tmcc-tampines-course_hole13-image01.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole13.jpg',
  },
  {
    hole: 14,
    par: 3,
    indexMen: 16,
    distances: { black: 178, blue: 157, white: 151, red: 112 },
    description:
      'Inspired by the old 14th green at TMCC Garden. A soft mound sits center-left while the right slopes gently away; shots hit long tumble into a rear collection area.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/05/Hole-14.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole14.jpg',
  },
  {
    hole: 15,
    par: 4,
    indexMen: 2,
    distances: { black: 463, blue: 420, white: 395, red: 343 },
    description:
      'Index 2 long par 4 with water left and a right bunker off the tee. Plays up to a raised two-tier green overlooking the clubhouse and waterfall island green.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/05/Hole-15-1.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole15.jpg',
  },
  {
    hole: 16,
    par: 3,
    indexMen: 18,
    distances: { black: 126, blue: 112, white: 88, red: 88 },
    description:
      'Signature island green framed by rocks harvested from the old Tampines course with a waterfall backdrop. Largest green on the course with subtle pin-testing contours.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/05/Hole-16.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole16.jpg',
  },
  {
    hole: 17,
    par: 4,
    indexMen: 10,
    distances: { black: 397, blue: 370, white: 344, red: 307 },
    description:
      'Water left and a dramatic "church pew" bunker right off the tee. Two-tier green with water on the right and a front-left bunker guarding the toughest pin.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tmcc-tampines-course_hole17-image01.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2021/06/tampines-hole17.jpg',
  },
  {
    hole: 18,
    par: 5,
    indexMen: 6,
    distances: { black: 572, blue: 538, white: 514, red: 443 },
    description:
      'Championship finishing par 5 dogleg left around a lake with a right-to-left sloping fairway. Watch the cross bunker on shot two before attacking the sloped 18th green.',
    photoUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/05/Hole-18.jpg',
    strokeSaverUrl: 'https://www.tmcc.org.sg/wp-content/uploads/2025/04/Tampines-hole18-1.jpg',
  },
];

export function getCourseKeyFromPreset(
  preset?: CoursePresetId
): TmccCourseKey | null {
  if (!preset || preset === 'custom') return null;
  return preset.startsWith('tmcc-tampines') ? 'tampines' : 'garden';
}

export function getCourseHolesForPreset(
  preset: CoursePresetId
): CourseHoleInfo[] {
  switch (preset) {
    case 'tmcc-garden-18':
      return TMCC_GARDEN_HOLES;
    case 'tmcc-garden-front9':
      return TMCC_GARDEN_HOLES.slice(0, 9);
    case 'tmcc-garden-back9':
      return TMCC_GARDEN_HOLES.slice(9, 18);
    case 'tmcc-tampines-18':
      return TMCC_TAMPINES_HOLES;
    case 'tmcc-tampines-front9':
      return TMCC_TAMPINES_HOLES.slice(0, 9);
    case 'tmcc-tampines-back9':
      return TMCC_TAMPINES_HOLES.slice(9, 18);
    default:
      return [];
  }
}

export function getCourseHoleByNumber(
  preset: CoursePresetId | undefined,
  holeNum: number
): CourseHoleInfo | undefined {
  const key = getCourseKeyFromPreset(preset);
  if (!key) return undefined;
  const list = key === 'tampines' ? TMCC_TAMPINES_HOLES : TMCC_GARDEN_HOLES;
  return list.find((h) => h.hole === holeNum);
}

// Keep legacy helper names exported
export const getGardenHolesForPreset = getCourseHolesForPreset;
export const getGardenHoleByNumber = (holeNum: number) =>
  TMCC_GARDEN_HOLES.find((h) => h.hole === holeNum);
