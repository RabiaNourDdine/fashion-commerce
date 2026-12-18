/**
 * Placeholder artwork for sample pages, drawn in the product's colour. Real product
 * photography replaces it in Phase 4; nothing here pretends to be a photo.
 */
export type GarmentKind = 'shirt' | 'tee' | 'coat' | 'dress' | 'trousers' | 'loafer' | 'jacket';

const SHAPES: Record<GarmentKind, { body: string; details: string }> = {
  shirt: {
    body: 'M105 70 L150 85 L195 70 L250 105 L235 168 L210 158 L210 332 L90 332 L90 158 L65 168 L50 105 Z',
    details: 'M128 73 L150 102 L172 73 M150 102 L150 332 M210 158 L210 120 M90 158 L90 120',
  },
  tee: {
    body: 'M112 78 Q150 98 188 78 L245 108 L228 152 L205 142 L205 322 L95 322 L95 142 L72 152 L55 108 Z',
    details: 'M112 78 Q150 108 188 78',
  },
  coat: {
    body: 'M110 55 L150 75 L190 55 L240 90 L256 305 L226 310 L215 178 L215 372 L85 372 L85 178 L74 310 L44 305 L60 90 Z',
    details: 'M128 58 L150 145 L172 58 M150 145 L150 372 M100 250 L125 250 M175 250 L200 250',
  },
  dress: {
    body: 'M125 60 Q150 78 175 60 L192 92 L182 150 L232 362 L68 362 L118 150 L108 92 Z',
    details: 'M118 150 Q150 160 182 150 M150 160 L140 362 M150 160 L165 362',
  },
  trousers: {
    body: 'M95 50 L205 50 L222 372 L166 372 L150 152 L134 372 L78 372 Z',
    details: 'M95 72 L205 72 M150 72 L150 152 M120 72 L112 110 M180 72 L188 110',
  },
  loafer: {
    body: 'M40 252 Q44 206 100 200 L170 195 Q216 190 246 216 Q272 236 262 262 L40 262 Z M38 262 L264 262 L262 276 L40 276 Z',
    details: 'M150 212 Q190 208 222 222 M160 222 L212 230',
  },
  jacket: {
    body: 'M110 65 L150 82 L190 65 L240 100 L252 292 L223 296 L213 182 L213 322 L87 322 L87 182 L77 296 L48 292 L60 100 Z',
    details: 'M130 68 L150 140 L170 68 M150 140 L150 322 M104 300 Q150 286 196 300',
  },
};

export function GarmentArt({
  kind,
  colour,
  label,
}: {
  kind: GarmentKind;
  colour: string;
  label: string;
}) {
  const shape = SHAPES[kind];
  return (
    <svg
      viewBox="0 0 300 400"
      // An empty label marks a decorative copy (thumbnails next to a named product).
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      className="block h-full w-full"
    >
      <rect width="300" height="400" fill={colour} opacity="0.14" />
      <path d={shape.body} fill={colour} />
      <path
        d={shape.details}
        fill="none"
        stroke="#000"
        strokeOpacity="0.28"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
