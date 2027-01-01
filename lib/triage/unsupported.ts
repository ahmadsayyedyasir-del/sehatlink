// Things the training data does not cover: teeth and gums, sick animals, and text that is
// not about health. Urine, sleep and anxiety are left to the General Physician. Pure.
import { all, matchesAny, positions, within, words, type Combo } from "./match";
import { tokenise } from "./normalise";

const dental: Combo[] = [
  all(words("toothache, dentist, dental, دندان, ڈینٹسٹ")),
  within(
    4,
    words("tooth, teeth, gum, gums, dant, daant, masoor*, مسوڑ*, دانت, دانتوں, داڑھ, darh"),
    words(
      "pain*, ache*, hurt*, bleed*, cavity, decay*, broken, loose, sensitive, dard, khoon, kira, keera, sooj*, " +
        "درد, خون, کیڑا, سوج*, ٹوٹ*, ہلتا",
    ),
  ),
];

const animals: Combo[] = [
  all(
    words(
      "my dog, my cat, my goat, my cow, my buffalo, my parrot, my pet, veterinary, vet doctor, " +
        "mera kutta, meri billi, meri bakri, meri gaye, meri bhains, meri bhens, " +
        "میرا کتا, میری بلی, میری بکری, میری گائے, میری بھینس, جانوروں کا ڈاکٹر",
    ),
  ),
];

const notHealth: Combo[] = [
  all(
    words(
      "weather today, cricket score, match score, recipe, movie*, song*, password, bank account, loan, visa, " +
        "admission, homework, mausam kaisa, موسم کیسا, ترکیب, فلم, گانا, پاس ورڈ, بینک اکاؤنٹ, قرض, ویزا, داخلہ",
    ),
  ),
];

// A bite is a health problem even when it names a pet.
const bite = words("bit, bite*, bitten, scratch*, kata, kaat*, kat liya, کاٹ*, خراش");
const health = words(
  "pain*, ache*, hurt*, fever, cough, sick, ill, vomit*, rash, itch*, headache, dizzy, dard, bukhar, khansi, " +
    "takleef, kharish, درد, بخار, کھانسی, تکلیف, خارش, چکر",
);

export function isUnsupported(text: string): boolean {
  // Nothing to read, such as only numbers or signs.
  if (!/\p{L}/u.test(text)) return true;
  const tokens = tokenise(text);
  const has = (group: Parameters<typeof positions>[1]) => positions(tokens, group).length > 0;
  if (matchesAny(tokens, dental)) return true;
  if (matchesAny(tokens, animals)) return !has(bite);
  // A film or a song that gives someone a headache is still a health question.
  return matchesAny(tokens, notHealth) && !has(health);
}
