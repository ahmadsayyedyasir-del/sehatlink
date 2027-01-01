// Brings Urdu script, Roman Urdu and English into one form before any matching.
// The rule words go through the same function, so both sides always agree.

// Urdu letters that look alike or are typed in place of each other.
const LETTERS: Record<string, string> = {
  ي: "ی", ى: "ی", ئ: "ی", ے: "ی", ۓ: "ی",
  ك: "ک",
  ه: "ہ", ة: "ہ", ۃ: "ہ", ھ: "ہ", ۂ: "ہ",
  أ: "ا", إ: "ا", آ: "ا", ٱ: "ا",
  ؤ: "و",
  ں: "ن",
  ء: "",
};

// Common Roman Urdu spellings, written as "usual: other, other".
const SPELLINGS = `
nahi: nahin nahee nai nhi nahein nahy
sans: saans saas sanss saanss
seena: seene seenay sine sinay sina
dard: dardh drd
behosh: behoosh behos bayhosh beyhosh
behoshi: behooshi bayhoshi
khoon: khun khon
bacha: bachay bache bachey bachchay bacchay bachha bachhay bachon bachi bachchi bacchi bachchon
bukhar: bukhaar bokhar
pet: pait paet
shadeed: shadid shaded
bohat: bohot bahut bhot boht buhat bht
ulti: ultee ulty
sanp: saanp
zeher: zehar zehr zahar zahr
munh: moonh muh
zuban: zaban zubaan zabaan
gala: gale galay galey galaa
takleef: taklif takliff
khatam: khatm khtm
neend: nind neind
gardan: gerdan gardun
sun: sunn sunnn
hath: haath haat hathh
tang: taang taangg
ankh: aankh
ankhein: aankhein ankhen aankhen ankhain aankhain
neel: neela neele neelay neeli
hont: honth hoant
maut: mout mot
phans: phas
achanak: achank achaanak
zyada: ziada zada zyaada jyada
goli: golian goliyan goliyaan golion goliyon
dawai: dawa dawayi dawaai dawaiyan
hafte: haftay haftey hafta
mahine: mahinay maheene mahina maheena
jeene: jine jeenay
ap: aap
raha: rha
rahi: rhi
`;

const usualSpelling = new Map<string, string>(
  SPELLINGS.trim()
    .split("\n")
    .flatMap((line) => {
      const [usual, others] = line.split(": ");
      return others.split(" ").map((other) => [other, usual] as const);
    }),
);

export function normalise(text: string): string {
  return (
    text
      .normalize("NFKC")
      .toLowerCase()
      // Urdu vowel marks, the stretching mark and invisible direction marks.
      .replace(/[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED\u200B-\u200F\u2066-\u2069]/g, "")
      .replace(/['’`]/g, "")
      .replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) & 0xf))
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .replace(/[\u0600-\u06FF]/g, (letter) => LETTERS[letter] ?? letter)
      // "bohaaat" and "painnn" become two letters at most.
      .replace(/(\p{L})\1{2,}/gu, "$1$1")
      .trim()
      .split(" ")
      .map((word) => usualSpelling.get(word) ?? word)
      .join(" ")
  );
}

export const tokenise = (text: string): string[] => normalise(text).split(" ").filter(Boolean);
