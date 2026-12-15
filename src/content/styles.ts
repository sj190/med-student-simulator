// The looks the character art can draw (src/art/character). Content files may only use these ids;
// scripts/validate.ts checks them. Adding an id here also needs a drawing for it in the art code.

export const HAIR_STYLES = ['short', 'long', 'bun', 'buzz', 'ponytail', 'curly', 'afro', 'braids', 'locs', 'bob', 'pixie', 'side-part', 'wavy', 'bald'] as const;
export const COAT_STYLES = ['short', 'long', 'none'] as const;
export const HEADWEAR_STYLES = ['none', 'hijab', 'turban', 'scrub-cap', 'headband'] as const;
export const GLASSES_STYLES = ['none', 'round', 'square'] as const;
export const FACIAL_HAIR_STYLES = ['none', 'stubble', 'mustache', 'beard', 'goatee'] as const;
export const OUTFIT_STYLES = ['tee', 'scrubs', 'shirt-tie', 'blouse', 'sweater', 'polo', 'dress', 'skirt'] as const;
