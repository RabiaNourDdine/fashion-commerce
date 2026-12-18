/** Proposed visual directions (Phase 3). Removed down to one after the owner chooses. */
export const DIRECTIONS = ['casbah', 'karakou'] as const;
export type Direction = (typeof DIRECTIONS)[number];

export function isDirection(value: unknown): value is Direction {
  return typeof value === 'string' && (DIRECTIONS as readonly string[]).includes(value);
}

export const DIRECTION_INFO: Record<
  Direction,
  { ar: string; en: string; summaryAr: string; summaryEn: string }
> = {
  casbah: {
    ar: 'القصبة',
    en: 'Casbah',
    summaryAr: 'فاتح وهادئ: جدران الجير البيضاء، أزرق المتوسط، وأقواس أبواب القصبة.',
    summaryEn:
      'Light and calm: limewashed walls, Mediterranean blue and the arched doorways of the Casbah.',
  },
  karakou: {
    ar: 'الكاراكو',
    en: 'Karakou',
    summaryAr: 'داكن وفاخر: مخمل عنابي وتطريز الفتلة الذهبي.',
    summaryEn: 'Dark and rich: garnet velvet and gold fetla embroidery.',
  },
};
