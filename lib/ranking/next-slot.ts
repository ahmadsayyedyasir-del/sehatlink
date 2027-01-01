// Until the ranking score exists, the doctor with the earliest free slot comes first.

export function sortByNextSlot<T extends { nameEn: string; nextSlot: string | null }>(doctors: T[]): T[] {
  const time = (doctor: T) => (doctor.nextSlot ? Date.parse(doctor.nextSlot) : Infinity);
  return [...doctors].sort((a, b) => {
    const difference = time(a) - time(b);
    // Infinity minus Infinity is not a number, so equal times fall back to the name.
    return difference || a.nameEn.localeCompare(b.nameEn);
  });
}
