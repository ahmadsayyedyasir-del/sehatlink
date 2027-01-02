// Urdu names the part of the day where English writes AM and PM.
export function urduDayPart(hour: number): string {
  if (hour >= 5 && hour < 12) return "صبح";
  if (hour >= 12 && hour < 16) return "دوپہر";
  if (hour >= 16 && hour < 19) return "شام";
  return "رات";
}
