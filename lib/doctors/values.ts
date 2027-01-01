// The only values the doctor filters accept. Areas are written as they are stored.
export const specialtyIds = [
  "general-physician",
  "cardiology",
  "dermatology",
  "gastroenterology",
  "orthopedics",
  "ent",
  "ophthalmology",
  "neurology",
  "gynecology",
  "pediatrics",
] as const;

export const areas = [
  "Gulberg",
  "Johar Town",
  "Model Town",
  "DHA",
  "Allama Iqbal Town",
  "Garden Town",
] as const;

export const genders = ["female", "male"] as const;

export type SpecialtyId = (typeof specialtyIds)[number];
export type Area = (typeof areas)[number];
export type Gender = (typeof genders)[number];
