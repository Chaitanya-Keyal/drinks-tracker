// Photos come from shop listings. `bun run photos` saves a copy of each as `file` in
// static/packs; the app uses that first and the link second. Each carries the traced edge of its
// pack in the photo's own pixels. Pack.svelte zooms to `box` and clips to `outline`, which
// leaves just the can or bottle. Pick straight-on photos so the shelf shares one viewpoint;
// where a lid is seen slightly from above, trace along its front rim.
// Never infer volume or nutrition from a photo.
type Link = { source: string; src: string; size?: [number, number] };
function blinkit(product: number, file: string): Link {
  return {
    source: `https://blinkit.com/prn/x/prid/${product}`,
    src: `https://cdn.grofers.com/da/cms-assets/cms/product/${file}`,
  };
}
function flipkart(page: string, file: string, size: [number, number] = [1500, 1500]): Link {
  return {
    source: `https://www.flipkart.com/${page}`,
    src: `https://rukmini1.flixcart.com/image/1500/1500/xif0q/${file}?q=90`,
    size,
  };
}
// `flat` marks evenly lit renders, which need rounded shading. `grade` is a CSS filter for a
// dull photo. `patch` covers a blemish: an ellipse [x, y, rx, ry] is redrawn from `below` px
// further down the same photo.
type Finish = {
  flat?: boolean;
  grade?: string;
  patch?: { area: [number, number, number, number]; below: number };
};
function cutout(link: Link, edge: string, finish: Finish = {}) {
  const points = edge.split(' ').map((p) => p.split(',').map(Number));
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  // Curve between the midpoints so a hand trace has no visible corners.
  const middle = (i: number) => {
    const [a, b] = [points[i % points.length], points[(i + 1) % points.length]];
    return `${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}`;
  };
  return {
    ...link,
    ...finish,
    file: link.src.split('/').pop()!.split('?')[0],
    size: link.size ?? [1000, 1000],
    box: [x, y, Math.max(...xs) - x, Math.max(...ys) - y],
    outline:
      `M${middle(points.length - 1)}` +
      points.map(([px, py], i) => `Q${px} ${py} ${middle(i)}`).join('') +
      'Z',
  };
}
// These two are already transparent, so the edge is the bounding box.
const ultra = cutout(
  flipkart(
    'monster-ultra-energy-drink/p/itmf002de950bced',
    'energy-sport-drink-mix/o/u/r/-enriched-transparent-1-original-imahqnhez3dkz9vf.png',
  ),
  '520,104 520,104 981,104 981,104 981,1395 981,1395 520,1395 520,1395',
);
const punch = cutout(
  blinkit(736741, '0be894c4-e2c5-45d1-805b-caa0e5340813.png'),
  '368,132 368,132 651,132 651,132 651,885 651,885 368,885 368,885',
);
export const photos: Record<string, ReturnType<typeof cutout>> = {
  white: ultra,
  'white-xl': cutout(
    flipkart(
      'febora-foods-monster-energy-ultra-zero-sugar-drink/p/itm5b4829dea3257',
      'energy-sport-drink-mix/l/i/5/500-monster-energy-ultra-zero-sugar-1-febora-foods-original-imahm6bytgphsfjw.jpeg',
      [1125, 1500],
    ),
    '409,322 430,315 480,310 560,308 640,310 692,314 714,321 715,333 711,342 714,356 723,376 736,398 746,418 749,440 749,1225 745,1240 732,1250 715,1260 705,1270 701,1283 690,1290 650,1297 560,1301 470,1296 438,1290 423,1282 420,1270 412,1260 397,1250 383,1240 379,1225 380,440 383,418 393,398 405,376 413,356 415,342 410,333',
  ),
  black: cutout(
    blinkit(403174, 'f78399a1-786a-4a03-8164-c98ba1fa2e0c.jpg'),
    '376,146 390,143 500,141 610,143 622,146 620,158 632,195 632,830 614,848 600,855 500,859 400,855 385,848 367,830 367,195 380,158',
  ),
  pink: punch,
  'pink-xl': cutout(
    blinkit(516699, 'rc-upload-1775574782073-298.png'),
    '588,238 620,235 690,234 755,235 785,238 789,250 801,290 804,320 803,810 792,830 765,842 690,847 612,842 583,830 571,810 570,320 573,290 584,250',
    {
      grade: 'brightness(1.08) contrast(1.16) saturate(1.08)',
      patch: { area: [794, 307, 16, 32], below: 62 },
    },
  ),
  mango: cutout(
    blinkit(516698, 'rc-upload-1776257268034-112.png'),
    '598,183 600,182 812,182 814,183 816,192 824,205 835,233 834,801 818,826 775,849 703,861 632,849 589,827 571,801 571,233 584,205 595,192',
  ),
  berry: cutout(
    blinkit(746850, 'cce3f627-0c40-49a3-85d2-171f9936088f.png'),
    '382,157 384,156 616,156 618,157 616,165 627,185 637,215 639,240 638,804 615,827 598,838 570,848 500,853 430,848 400,838 385,827 362,804 361,240 363,215 373,185 384,165',
  ),
  peach: cutout(
    blinkit(697726, '453c20f7-bdd0-4a00-927e-156de238313f.png'),
    '378,155 380,154 619,154 621,155 619,164 632,190 642,225 643,820 628,838 606,853 580,862 500,868 420,862 395,853 372,838 357,820 357,225 367,190 381,164',
  ),
  red: cutout(
    flipkart(
      'coca-cola-original-taste-soft-drink-can/p/itm0c67cee021b1b',
      'aerated-drink/b/7/f/-original-imahst84jwwfvjcv.jpeg',
      [1500, 1340],
    ),
    '199,108 230,103 397,98 565,103 594,108 595,118 603,135 625,155 640,172 644,195 644,1256 625,1268 595,1282 586,1298 540,1308 397,1314 255,1308 207,1298 196,1282 168,1268 149,1256 149,195 153,172 168,155 190,135 199,118',
    { flat: true },
  ),
  zero: cutout(
    flipkart(
      'coca-cola-zero-sugar-no-calories-soft-drink-can/p/itm81e46ce1a64f9',
      'aerated-drink/5/8/k/-original-imahzwfkfy6y4teg.jpeg',
      [1500, 676],
    ),
    '681,4 695,1 755,0 815,1 830,4 830,9 835,15 845,24 849,34 850,45 850,442 837,449 829,458 810,462 755,466 700,462 682,458 674,449 662,442 662,45 663,34 667,25 677,15 681,9',
    { flat: true },
  ),
  diet: cutout(
    flipkart(
      'diet-coke-330ml-can-cola-sparkling-soft-drink-company/p/itm5cfd677e3643e',
      'aerated-drink/4/o/f/-original-imahrjkpnv6fedvg.jpeg',
    ),
    '185,162 205,150 260,140 400,135 560,141 595,150 607,161 608,184 611,205 621,245 628,270 629,300 628,1305 621,1325 605,1340 599,1353 575,1364 400,1370 240,1365 194,1354 188,1340 169,1322 162,1300 162,290 164,268 173,245 187,205 183,184',
    { flat: true },
  ),
  lime: cutout(
    blinkit(582163, 'd3b911b6-1215-4aa5-b7cb-9015ebf9183c.png'),
    '296,136 310,131 340,130 372,131 385,136 386,180 388,188 378,198 379,223 387,247 403,277 420,307 430,343 437,390 437,800 432,822 424,849 405,870 380,873 290,873 266,866 249,843 240,800 239,390 245,343 257,307 275,277 291,247 299,223 300,198 291,188 294,180',
  ),
  apple: cutout(
    blinkit(492255, '548400f9-7660-4c46-b40c-883315d056bb.png'),
    '314,150 326,145 358,144 390,145 403,150 404,194 406,202 394,213 396,240 406,261 418,279 435,309 450,345 456,400 455,800 447,823 438,846 415,862 385,864 305,863 287,855 269,835 260,805 257,400 266,345 281,309 299,279 313,255 320,240 319,213 311,202 313,194',
  ),
};
