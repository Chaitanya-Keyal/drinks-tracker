// Link to catalogue images rather than redistributing brand assets. Some sizes
// share representative flavour art. Never infer ml or nutrition from a photo.
function listing(product: number, file: string) {
  return {
    source: `https://blinkit.com/prn/x/prid/${product}`,
    src: `https://cdn.grofers.com/da/cms-assets/cms/product/${file}`,
  };
}
const white = listing(506357, 'rc-upload-1775639482125-31.jpg');
export const photos: Record<string, ReturnType<typeof listing>> = {
  white,
  'white-xl': white,
  black: listing(403174, 'f78399a1-786a-4a03-8164-c98ba1fa2e0c.jpg'),
  pink: listing(736741, '0be894c4-e2c5-45d1-805b-caa0e5340813.png'),
  'pink-xl': listing(516699, 'rc-upload-1775574782073-298.png'),
  mango: listing(516698, 'rc-upload-1776257268034-112.png'),
  berry: listing(746850, 'cce3f627-0c40-49a3-85d2-171f9936088f.png'),
  peach: listing(697726, '453c20f7-bdd0-4a00-927e-156de238313f.png'),
  red: listing(17678, '851df3cc-3022-40c8-a436-6c6c65491deb.png'),
  zero: listing(15286, '32e823bd-3181-4ede-af24-21b245bc833e.png'),
  diet: listing(15288, 'bbf86809-619d-42f3-b1bc-0c2e9a166f0c.jpg'),
  lime: listing(582163, 'd3b911b6-1215-4aa5-b7cb-9015ebf9183c.png'),
  apple: listing(492255, '548400f9-7660-4c46-b40c-883315d056bb.png'),
};
