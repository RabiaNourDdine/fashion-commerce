/**
 * Visual direction. The owner chose Casbah on 2026-12-18 (Phase 3 gate); the alternative
 * (Karakou) was removed. Kept as a list so preview routes and tests stay data-driven.
 */
export const DIRECTIONS = ['casbah'] as const;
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
};
