// Photos are linked from shop listings, not copied. Most are styled scenes, so each one
// carries the traced edge of its pack in the photo's own 1000 x 1000 space. Pack.svelte
// zooms to `box` and clips to `outline`, which leaves just the can or bottle.
// Never infer volume or nutrition from a photo.
type Link = { source: string; src: string };
function blinkit(product: number, file: string): Link {
  return {
    source: `https://blinkit.com/prn/x/prid/${product}`,
    src: `https://cdn.grofers.com/da/cms-assets/cms/product/${file}`,
  };
}
function cutout(link: Link, edge: string) {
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
    box: [x, y, Math.max(...xs) - x, Math.max(...ys) - y],
    outline:
      `M${middle(points.length - 1)}` +
      points.map(([px, py], i) => `Q${px} ${py} ${middle(i)}`).join('') +
      'Z',
  };
}
export const photos: Record<string, ReturnType<typeof cutout>> = {
  white: cutout(
    {
      source: 'https://www.flipkart.com/monster-ultra-energy-drink/p/itmf002de950bced',
      src: 'https://rukmini1.flixcart.com/image/1500/1500/xif0q/energy-sport-drink-mix/o/u/r/-enriched-transparent-1-original-imahqnhez3dkz9vf.png?q=90',
    },
    // Already transparent, so the edge is its bounding box.
    '346,69 346,69 655,69 655,69 655,931 655,931 346,931 346,931',
  ),
  'white-xl': cutout(
    blinkit(710409, '4bc283b4-4ef6-4584-a762-5b8c948c3840.jpg'),
    '316,66 350,53 431,49 515,54 548,67 554,90 566,112 578,135 584,160 583,788 562,804 520,812 431,808 360,801 300,793 281,783 279,160 285,135 298,112 310,90',
  ),
  black: cutout(
    blinkit(403174, 'f78399a1-786a-4a03-8164-c98ba1fa2e0c.jpg'),
    '376,146 390,143 500,141 610,143 622,146 620,158 632,195 632,830 614,848 600,855 500,859 400,855 385,848 367,830 367,195 380,158',
  ),
  // Already transparent, so the edge is its bounding box.
  pink: cutout(
    blinkit(736741, '0be894c4-e2c5-45d1-805b-caa0e5340813.png'),
    '368,132 368,132 651,132 651,132 651,885 651,885 368,885 368,885',
  ),
  'pink-xl': cutout(
    blinkit(516699, 'rc-upload-1775574782073-298.png'),
    '588,238 620,235 690,234 755,235 785,238 789,250 801,290 804,320 803,810 792,830 765,842 690,847 612,842 583,830 571,810 570,320 573,290 584,250',
  ),
  mango: cutout(
    blinkit(516698, 'rc-upload-1776257268034-112.png'),
    '600,176 640,168 705,166 770,168 812,176 816,190 824,205 835,233 834,801 818,826 775,849 703,861 632,849 589,827 571,801 571,233 584,205 595,190',
  ),
  berry: cutout(
    blinkit(746850, 'cce3f627-0c40-49a3-85d2-171f9936088f.png'),
    '381,149 387,143 415,137 500,134 585,137 613,143 619,149 616,162 627,185 637,215 639,240 638,804 615,827 598,838 570,848 500,853 430,848 400,838 385,827 362,804 361,240 363,215 373,185 384,162',
  ),
  peach: cutout(
    blinkit(697726, '453c20f7-bdd0-4a00-927e-156de238313f.png'),
    '377,151 384,143 420,135 500,132 580,135 615,143 622,151 619,164 632,190 642,225 643,820 628,838 606,853 580,862 500,868 420,862 395,853 372,838 357,820 357,225 367,190 381,164',
  ),
  red: cutout(
    blinkit(17678, '851df3cc-3022-40c8-a436-6c6c65491deb.png'),
    '389,206 396,188 412,171 440,158 500,150 560,160 590,176 610,196 623,222 631,260 643,400 653,700 654,815 648,832 630,838 510,840 390,837 373,832 367,815 368,700 375,420 384,260',
  ),
  zero: cutout(
    blinkit(15286, '32e823bd-3181-4ede-af24-21b245bc833e.png'),
    '383,203 392,180 410,158 447,142 507,136 565,142 604,159 620,180 628,202 634,260 644,400 654,540 659,700 658,832 648,848 620,853 510,854 395,853 370,848 360,832 361,760 364,600 372,400 379,260',
  ),
  diet: cutout(
    blinkit(206598, '83b37878-5b24-469f-819c-3e1390cad7f2.png'),
    '380,176 386,163 400,149 420,141 450,135 498,132 540,135 575,143 597,153 611,167 615,178 613,190 622,208 628,225 630,250 636,500 639,800 638,835 630,850 621,857 560,852 498,846 440,850 380,857 372,856 362,845 358,830 359,790 363,500 366,250 370,225 376,208 383,192',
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
