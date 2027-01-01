// أيام الكورس في الباك رقم واحد مجمّع (bit flags) حسب CourseDays:
// Friday=1, Saturday=2, Sunday=4, Monday=8, Tuesday=16, Wednesday=32, Thursday=64
// مثال: الأحد + الثلاثاء = 4 + 16 = 20

export const COURSE_DAYS = [
  // مرتبة حسب أسبوع المعهد (يبدأ السبت)
  { key: 'saturday', flag: 2 },
  { key: 'sunday', flag: 4 },
  { key: 'monday', flag: 8 },
  { key: 'tuesday', flag: 16 },
  { key: 'wednesday', flag: 32 },
  { key: 'thursday', flag: 64 },
  { key: 'friday', flag: 1 },
] as const

export type CourseDayKey = (typeof COURSE_DAYS)[number]['key']

/** أكبر قيمة صحيحة: كل الأيام السبعة (127) */
export const ALL_DAYS_MASK = COURSE_DAYS.reduce((mask, day) => mask | day.flag, 0)

/** رقم الباك → مفاتيح الأيام بترتيب الأسبوع. يتجاهل أي بت غير معروف */
export function daysFromMask(mask: number | null | undefined): CourseDayKey[] {
  if (!mask || mask < 0) return []
  return COURSE_DAYS.filter((day) => (mask & day.flag) !== 0).map((day) => day.key)
}

/** مفاتيح الأيام → رقم الباك */
export function maskFromDays(days: readonly string[]): number {
  return COURSE_DAYS.reduce((mask, day) => (days.includes(day.key) ? mask | day.flag : mask), 0)
}
