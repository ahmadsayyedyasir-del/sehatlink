// Invented demo data. No real doctor or clinic. Ids are fixed so a second run changes nothing.
import { KARACHI_OFFSET_MS } from "../lib/time";

export const specialties = [
  { id: "general-physician", name_en: "General Physician", name_ur: "جنرل فزیشن" },
  { id: "cardiology", name_en: "Cardiology", name_ur: "امراضِ قلب" },
  { id: "dermatology", name_en: "Dermatology", name_ur: "امراضِ جلد" },
  { id: "gastroenterology", name_en: "Gastroenterology", name_ur: "امراضِ معدہ و جگر" },
  { id: "orthopedics", name_en: "Orthopedics", name_ur: "ہڈی اور جوڑ" },
  { id: "ent", name_en: "ENT", name_ur: "کان، ناک اور گلا" },
  { id: "ophthalmology", name_en: "Ophthalmology", name_ur: "امراضِ چشم" },
  { id: "neurology", name_en: "Neurology", name_ur: "امراضِ اعصاب" },
  { id: "gynecology", name_en: "Gynecology", name_ur: "امراضِ نسواں" },
  { id: "pediatrics", name_en: "Pediatrics", name_ur: "امراضِ اطفال" },
];

const clinicRows: [string, string, string, number, number][] = [
  ["Gulberg", "ڈیمو کلینک گلبرگ", "Gulberg", 31.5102, 74.3441],
  ["Johar Town", "ڈیمو کلینک جوہر ٹاؤن", "Johar Town", 31.4697, 74.2728],
  ["Model Town", "ڈیمو کلینک ماڈل ٹاؤن", "Model Town", 31.4834, 74.3256],
  ["DHA", "ڈیمو کلینک ڈی ایچ اے", "DHA", 31.4722, 74.4087],
  ["Iqbal Town", "ڈیمو کلینک اقبال ٹاؤن", "Allama Iqbal Town", 31.5129, 74.2866],
  ["Garden Town", "ڈیمو کلینک گارڈن ٹاؤن", "Garden Town", 31.5009, 74.3220],
];

export const clinics = clinicRows.map(([label, name_ur, area, latitude, longitude], index) => ({
  id: `c1000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
  name_en: `Demo Clinic ${label}`,
  name_ur,
  city: "Lahore",
  area,
  latitude,
  longitude,
}));

type Gender = "female" | "male";
// name_en, name_ur, gender, experience in years, fee in rupees. Three per specialty, in order.
const doctorRows: [string, string, Gender, number, number][] = [
  ["Sana Rafiq", "ثنا رفیق", "female", 8, 1200],
  ["Bilal Nadeem", "بلال ندیم", "male", 14, 1500],
  ["Hira Aslam", "حرا اسلم", "female", 4, 800],
  ["Usman Tariq", "عثمان طارق", "male", 18, 3000],
  ["Mehwish Iqbal", "مہوش اقبال", "female", 11, 2500],
  ["Faisal Qamar", "فیصل قمر", "male", 7, 2000],
  ["Rabia Saleem", "رابعہ سلیم", "female", 9, 2000],
  ["Hamza Javed", "حمزہ جاوید", "male", 6, 1500],
  ["Nida Farooq", "ندا فاروق", "female", 13, 2500],
  ["Kamran Shahid", "کامران شاہد", "male", 16, 2800],
  ["Adeel Mushtaq", "عدیل مشتاق", "male", 10, 2200],
  ["Sadia Anwar", "سعدیہ انور", "female", 8, 2000],
  ["Imran Yousaf", "عمران یوسف", "male", 20, 3000],
  ["Zainab Riaz", "زینب ریاض", "female", 7, 1800],
  ["Waqas Hanif", "وقاص حنیف", "male", 12, 2200],
  ["Maryam Sohail", "مریم سہیل", "female", 10, 1800],
  ["Asad Mehmood", "اسد محمود", "male", 15, 2500],
  ["Komal Zafar", "کومل ظفر", "female", 5, 1200],
  ["Tahir Bashir", "طاہر بشیر", "male", 19, 2800],
  ["Amna Khalid", "آمنہ خالد", "female", 9, 2000],
  ["Noman Akhtar", "نعمان اختر", "male", 6, 1500],
  ["Shahzad Munir", "شہزاد منیر", "male", 17, 3500],
  ["Iqra Waheed", "اقرا وحید", "female", 8, 2500],
  ["Fahad Latif", "فہد لطیف", "male", 12, 3000],
  ["Ayesha Karim", "عائشہ کریم", "female", 15, 3000],
  ["Saima Nawaz", "صائمہ نواز", "female", 11, 2500],
  ["Farah Siddiqui", "فرح صدیقی", "female", 6, 1800],
  ["Junaid Ashraf", "جنید اشرف", "male", 13, 2000],
  ["Lubna Arshad", "لبنیٰ ارشد", "female", 16, 2500],
  ["Rizwan Sabir", "رضوان صابر", "male", 5, 1200],
];

// The last doctor waits for approval, so the admin screen has something to do.
export const doctors = doctorRows.map(([name, nameUr, gender, experience_years, fee_pkr], index) => {
  const specialty = specialties[Math.floor(index / 3)];
  return {
    id: `d0c00000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    clinic_id: clinics[index % clinics.length].id,
    specialty_id: specialty.id,
    name_en: `Dr. ${name}`,
    name_ur: `ڈاکٹر ${nameUr}`,
    qualifications: specialty.id === "general-physician" ? "MBBS" : `MBBS, FCPS (${specialty.name_en})`,
    experience_years,
    fee_pkr,
    gender,
    // Clearly invented. No medical council issues numbers like this.
    licence_no: `DEMO-${String(index + 1).padStart(4, "0")}`,
    status: index === doctorRows.length - 1 ? ("pending" as const) : ("approved" as const),
    is_demo: true,
  };
});

export const demoUsers = [
  { email: "demo.admin@example.com", role: "admin", fullName: "Demo Admin", doctorId: null },
  { email: "demo.doctor1@example.com", role: "doctor", fullName: doctors[0].name_en, doctorId: doctors[0].id },
  { email: "demo.doctor2@example.com", role: "doctor", fullName: doctors[24].name_en, doctorId: doctors[24].id },
  { email: "demo.patient1@example.com", role: "patient", fullName: "Demo Patient One", doctorId: null },
  { email: "demo.patient2@example.com", role: "patient", fullName: "Demo Patient Two", doctorId: null },
] as const;

const SLOT_MS = 30 * 60_000;
const SESSIONS = [
  [10, 13],
  [17, 20],
];

/** Future 30 minute slots for today and the next 13 days in Karachi, without Sundays. */
export function slotTimes(now: Date): { starts_at: string; ends_at: string }[] {
  const local = new Date(now.getTime() + KARACHI_OFFSET_MS);
  const slots: { starts_at: string; ends_at: string }[] = [];
  for (let offset = 0; offset < 14; offset++) {
    const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + offset);
    if (new Date(midnight).getUTCDay() === 0) continue;
    for (const [from, to] of SESSIONS) {
      const end = midnight + to * 3_600_000 - KARACHI_OFFSET_MS;
      for (let start = midnight + from * 3_600_000 - KARACHI_OFFSET_MS; start < end; start += SLOT_MS) {
        if (start > now.getTime()) {
          slots.push({
            starts_at: new Date(start).toISOString(),
            ends_at: new Date(start + SLOT_MS).toISOString(),
          });
        }
      }
    }
  }
  return slots;
}
