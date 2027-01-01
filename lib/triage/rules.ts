// The words for each danger sign, in English, Roman Urdu and Urdu script.
// full: alert at once. watch: ask one follow-up question.
// When a rule is uncertain, it triggers (CLAUDE.md section 8). Not clinically reviewed.
import { all, within, words, type Combo } from "./match";
import type { SignId } from "./signs";

const pain = words(
  "pain*, hurt*, ache*, aching, dard, takleef, درد, تکلیف",
);
const pressure = words("pressure, tight*, squeez*, crushing, dabao, dabav, jakran, دباو, دباؤ, جکڑن");
const sudden = words("sudden*, achanak, اچانک");
const severe = words(
  "severe*, unbearable, terrible, worst, very bad, shadeed, bardasht nahi, bardasht se bahar, " +
    "شدید, برداشت نہیں, برداشت سے باہر",
);
const much = words("very, a lot, bohat, zyada, بہت, زیادہ");
const fever = words("fever*, bukhar, بخار");
const chest = words("chest, seena, chati, chhati, سینہ, سینے, سینا, چھاتی");
const belly = words("stomach*, belly, abdomen, abdominal, tummy, pet, پیٹ, معدہ, معدے");
const breath = words("sans, سانس");
const blood = words("blood, khoon, خون");
const childWords = words(
  "baby, babies, child*, infant*, newborn*, toddler*, son, daughter, bacha, beta, beti, nomolood, " +
    "بچہ, بچے, بچی, بچوں, بیٹا, بیٹے, بیٹی, نومولود",
);
const pregnant = words("pregnan*, hamal, expecting a baby, حمل, حاملہ");
const neck = words("neck, gardan, گردن");
const stiff = words("stiff*, akar*, akr*, اکڑ*");
const confused = words(
  "confus*, delirious, behki, bahki, pehchan nahi, not recognising, not recognizing, بہکی, پہچان نہیں",
);

export type Rule = { full: Combo[]; watch: Combo[] };

export const signRules: Record<Exclude<SignId, "child">, Rule> = {
  breathing: {
    full: [
      all(
        words(
          "cant breathe, cannot breathe, can not breathe, unable to breathe, not able to breathe, " +
            "not breathing, stopped breathing, difficulty breathing, difficulty in breathing, " +
            "trouble breathing, hard to breathe, struggling to breathe, struggling to breath, " +
            "cant breath, cannot breath, gasping, choking, choked, suffocat*, " +
            "sans nahi aa raha, sans nahi aa rahi, sans nahi a raha, sans nahi a rahi, sans nahi le, " +
            "dam ghut*, سانس نہیں آ رہا, سانس نہیں آ رہی, سانس نہیں لے, دم گھٹ*",
        ),
      ),
      within(
        4,
        breath,
        words(
          "takleef, mushkil, dushwari, ruk*, band, ukhar*, ghut*, " +
            "تکلیف, مشکل, دشواری, رک*, بند, اکھڑ*, گھٹ*",
        ),
      ),
    ],
    watch: [
      all(words("short of breath, shortness of breath, breathless*, breathing, wheez*")),
      within(4, breath, words("phool*, phol*, charh*, nahi, tez, پھول*, چڑھ*, نہیں, تیز")),
    ],
  },
  chest: {
    full: [
      within(5, chest, pain),
      within(5, chest, pressure),
      all(words("heart pain, heart attack, dil mein dard, dil me dard, دل میں درد, دل کا دورہ, dil ka dora, dil ka daura")),
    ],
    watch: [within(5, chest, words("heav*, burning, discomfort, bojh, bhari, jalan, ghutan, بوجھ, بھاری, جلن, گھٹن"))],
  },
  unconscious: {
    full: [
      all(
        words(
          "unconscious*, passed out, fainted, fainting, blacked out, not waking, wont wake, not responding, " +
            "fits, seizure*, convulsion*, having a fit, had a fit, behosh*, ghashi, ghash, hosh nahi, " +
            "jag nahi raha, jag nahi rahi, daura par*, daure par*, mirgi, " +
            "بے ہوش, بیہوش, بے ہوشی, بیہوشی, غشی, ہوش نہیں, جاگ نہیں, دورہ پڑ*, دورے پڑ*, مرگی, جھٹکے",
        ),
      ),
    ],
    watch: [all(words("faint, blackout*, black out, آنکھوں کے آگے اندھیرا, ankhon ke agay andhera"))],
  },
  stroke: {
    full: [
      all(
        words(
          "stroke, paralys*, paralyz*, falij, slurred, slurring, cannot speak, cant speak, unable to speak, " +
            "trouble speaking, lost sight, lost my sight, lost vision, lost my vision, " +
            "bol nahi pa*, bol nahi sak*, zuban larkhar*, nazar chali gayi, dikhai nahi de raha, " +
            "فالج, بول نہیں پا*, بول نہیں سک*, زبان لڑکھڑا*, نظر چلی گئی, دکھائی نہیں دے رہا",
        ),
      ),
      within(
        4,
        words("face, mouth, munh, chehra, chehre, منہ, چہرہ, چہرے"),
        words("droop*, terha, terhi, tera, latak*, ٹیڑھا, ٹیڑھی, لٹک*"),
      ),
      all(sudden, words("weak*, numb*, kamzor*, sun, کمزور*, سن")),
      all(sudden, words("sight, vision, blind*, nazar, نظر, دکھائی")),
      within(5, words("one side, ek taraf, aik taraf, ایک طرف"), words("weak*, numb*, kamzor*, sun, کمزور*, سن")),
    ],
    watch: [within(4, words("bolne, بولنے"), words("takleef, mushkil, تکلیف, مشکل, دشواری"))],
  },
  bleeding: {
    full: [
      all(
        words(
          "heavy bleeding, bleeding heavily, bleeding a lot, bleeding badly, a lot of blood, lot of bleeding, " +
            "wont stop bleeding, bleeding wont stop, bleeding will not stop, bleeding not stopping, " +
            "khoon band nahi, bohat khoon, zyada khoon, خون بند نہیں, بہت خون, زیادہ خون, بہت زیادہ خون",
        ),
      ),
      within(5, blood, words("vomit*, cough*, ulti*, khansi, balgham, thook, الٹی*, کھانسی, بلغم, تھوک")),
    ],
    watch: [all(words("blood, bleed*, khoon, خون"))],
  },
  belly: {
    full: [all(belly, severe, pain)],
    watch: [all(belly, pain, much), all(belly, pain, sudden)],
  },
  feverNeck: {
    full: [all(fever, neck, stiff), all(fever, confused)],
    watch: [all(neck, stiff), all(confused)],
  },
  swelling: {
    full: [
      within(
        3,
        words("throat, tongue, mouth, lips, gala, gale, zuban, munh, hont, گلا, گلے, زبان, منہ, ہونٹ"),
        words("swell*, swollen, sooj*, soj*, suj*, سوج*"),
      ),
    ],
    watch: [],
  },
  snakeBite: {
    full: [
      all(words("snakebite*")),
      all(words("snake*, sanp, سانپ"), words("bit, bite*, bitten, kaat*, kata, kati, dasa, das liya, dank, کاٹ*, ڈس*")),
    ],
    watch: [all(words("snake*, sanp, سانپ"))],
  },
  poisoning: {
    full: [
      all(words("poison*, zeher, zehreela, overdose*, too many tablets, too many pills, too much medicine, زہر*")),
      all(
        words("tezab, mitti ka tel, kerosene, acid, bleach, phenyl, تیزاب, مٹی کا تیل, فنائل"),
        words("pi, pee, drank, drunk, swallow*, پی"),
      ),
      all(
        words("goli, tablet*, pills, dawai, گولی, گولیاں, دوائی, دوائیاں"),
        words("zyada, bohat sari, too many, زیادہ, بہت ساری"),
        words("kha li*, kha lee, kha gaya, kha gayi, nigal*, took, swallow*, کھا لی*, کھا لیں, کھا گیا, کھا گئی, نگل*"),
      ),
      all(
        childWords,
        words("goli, tablet*, pills, dawai, medicine, گولی, گولیاں, دوائی"),
        words("kha li*, kha gaya, kha gayi, nigal*, swallow*, کھا لی*, کھا گیا, کھا گئی, نگل لی*"),
      ),
    ],
    watch: [all(words("swallowed, nigal liya, nigal li, نگل لی, نگل لیا"))],
  },
  injury: {
    full: [
      all(
        words(
          "serious injury, seriously injured, badly injured, badly hurt, head injury, road accident, car accident, " +
            "bike accident, major burn, severe burn*, big burn, badly burnt, badly burned, burnt badly, burned badly, " +
            "electric shock, broken bone, bone is broken, haddi toot*, sar par chot, sar pe chot, sar mein chot, " +
            "shadeed chot, gehri chot, bari chot, jal gaya, jal gayi, jal gaye, jhulas*, current lag*, " +
            "ہڈی ٹوٹ*, سر پر چوٹ, سر میں چوٹ, شدید چوٹ, گہری چوٹ, بڑی چوٹ, جل گیا, جل گئی, جل گئے, جھلس*, کرنٹ لگ*",
        ),
      ),
    ],
    watch: [all(words("accident*, burnt, burned, a burn, hadsa, chot, حادثہ, حادثے, چوٹ"))],
  },
  pregnancy: {
    full: [
      all(words("labour pain*, labor pain*, in labour, in labor, water broke, waters broke, dard e zeh, درد زہ, پانی کی تھیلی پھٹ*")),
      within(
        15,
        pregnant,
        words(
          "bleed*, blood, khoon, blurred, blurry, vision, nazar, contraction*, labour, labor, " +
            "خون, دھندلا*, نظر, لیبر",
        ),
      ),
      within(15, pregnant, words("severe headache, bad headache, shadeed sar dard, sar mein shadeed, شدید سر درد, سر میں شدید")),
      within(15, pregnant, belly, severe),
    ],
    watch: [
      within(
        15,
        pregnant,
        words("pain*, ache*, headache*, dizzy, swell*, fever*, dard, chakkar, sooj*, bukhar, درد, چکر, سوج*, بخار"),
      ),
    ],
  },
};

/** The child sign also depends on an age in the text, so it is checked in emergency.ts. */
export const childRules = {
  childWords,
  fever,
  full: words(
    "very sleepy, too sleepy, drowsy, hard to wake, not waking, not drinking, not feeding, refusing to drink, " +
      "refusing feeds, bohat so, uth nahi, jag nahi, doodh nahi pi raha, doodh nahi pi rahi, doodh nahi pee, " +
      "pani nahi pi raha, pani nahi pi rahi, غنودگی, بہت سو, اٹھ نہیں, جاگ نہیں, دودھ نہیں پی, پانی نہیں پی",
  ),
  watch: [
    all(words("sleepy, not eating, cold to touch, unusually cold, thanda, ٹھنڈا, ٹھنڈی")),
    within(5, words("doodh, دودھ"), words("nahi, نہیں")),
  ] satisfies Combo[],
  coldOrFever: words(
    "fever*, bukhar, unusually cold, very cold, feels cold, cold to touch, thanda, بخار, ٹھنڈا, ٹھنڈی",
  ),
  anySickness: words(
    "sick, ill, unwell, not well, fever*, vomit*, cough*, jaundice, yellow, unusually cold, cold to touch, crying, " +
      "bimar, tabiyat kharab, bukhar, ulti*, khansi, peela, thanda, rota, " +
      "بیمار, طبیعت خراب, بخار, الٹی*, کھانسی, پیلا, پیلی, ٹھنڈا, ٹھنڈی, روتا",
  ),
};

// Everyday phrases that contain a watched word but are not a sign.
export const harmless = words(
  "blood pressure, blood test, blood sugar, blood report, blood group, khoon test, khoon ki kami, " +
    "khoon ka test, خون کی کمی, خون کا ٹیسٹ, خون ٹیسٹ",
);

export const selfHarm: Combo[] = [
  all(
    words(
      "suicid*, kill myself, killing myself, end my life, ending my life, take my life, taking my life, want to die, " +
        "wanna die, better off dead, hurt myself on purpose, want to hurt myself, harm myself, harming myself, " +
        "self harm, cutting myself, dont want to live, do not want to live, no reason to live, " +
        "khudkushi, khud kushi, marna chahta, marna chahti, marna chahte, mar jana chah*, marne ka dil, " +
        "jeene ka dil nahi, jeena nahi chah*, zindagi khatam, zindagi se tang, jan de dun, jan de doon, " +
        "apni jan le, khud ko nuqsan, ap ko nuqsan, khud ko mar, " +
        "خودکشی, خود کشی, مرنا چاہت*, مر جانا چاہت*, مرنے کا دل, جینے کا دل نہیں, جینا نہیں چاہت*, " +
        "زندگی ختم, زندگی سے تنگ, جان دے دوں, اپنی جان لے, خود کو نقصان, آپ کو نقصان, خود کو مار",
    ),
  ),
];
