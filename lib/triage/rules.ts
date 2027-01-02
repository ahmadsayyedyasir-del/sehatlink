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
    "naqabil e bardasht, naqabile bardasht, na qabil e bardasht, excruciating, شدید, برداشت نہیں, برداشت سے باہر, ناقابل برداشت",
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
const pregnant = words(
  "pregnan*, hamal, hamla, haamla, hamila, haamila, umeed se, ummeed se, expecting a baby, حمل, حاملہ, امید سے",
);
const limb = words(
  "hath, haath, bazu, bazoo, tang, taang, paon, arm, leg, hand, ہاتھ, بازو, ٹانگ, پاوں, پاؤں",
);
const notMoving = words(
  "cannot move, cant move, can not move, unable to move, not moving, wont move, kaam nahi, kam nahi, hil nahi, " +
    "nahi hil*, hila nahi, nahi hila*, harkat nahi, کام نہیں, ہل نہیں, نہیں ہل*, ہلا نہیں, حرکت نہیں",
);
const bitten = words(
  "bit, bite*, bitten, stung, sting*, kaat*, kata, kati, dasa, das liya, dank, کاٹ*, ڈس*, ڈنک",
);
const drop = words("fell, fall*, gir*, slipped, گر*");
const manyCount = words(
  "8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 24, 25, 30, 40, 50, 60, 100, das, bees, pachas, ten, twenty, thirty, fifty, دس, بیس, پچاس",
);
const pillWords = words("goli, tablet*, pill, pills, capsule*, panadol, paracetamol, dawai, dawa, medicine, syrup, گولی, گولیاں, دوا, دوائی, کیپسول, شربت");
const ate = words(
  "took, taken, ate, eaten, swallow*, drank, kha, khaa, khali, nigal*, pi, pee, pi li, pee li, کھا, کھالی, نگل*, پی",
);
const neck = words("neck, gardan, گردن");
const stiff = words("stiff*, akar*, akr*, nahi mur*, mur nahi*, اکڑ*, نہیں مڑ*, مڑ نہیں*");
const confused = words(
  "confus*, delirious, not making sense, talking nonsense, behki, bahki, ulti seedhi, ulta seedha, ulti sidhi, " +
    "ajeeb batein, ajeeb baatein, pehchan nahi, not recognising, not recognizing, بہکی, الٹی سیدھی, الٹا سیدھا, پہچان نہیں",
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
            "cant breath, cannot breath, gasping, choking, choked, choke, suffocat*, struggling for air, fighting for air, " +
            "turning blue, turned blue, blue lips, lips are blue, hont neel, lips neel, sans nahi ban, sans nahi li*, " +
            "inhaler not working, pump kaam nahi, inhaler kaam nahi, asthma attack, dama ka attack, ہونٹ نیل*, neel par*, neel ho*, " +
            "sans nahi aati, sans nahi ati, sans band, dum ghut*, dum ghot*, " +
            "sans nahi aa raha, sans nahi aa rahi, sans nahi a raha, sans nahi a rahi, sans nahi le, " +
            "dam ghut*, نیلا پڑ*, نیلا ہو*, نیلے پڑ*, سانس بند, سانس نہیں آ رہا, سانس نہیں آ رہی, سانس نہیں لے, دم گھٹ*",
        ),
      ),
      within(
        4,
        breath,
        words(
          "takleef, mushkil, dushwari, dikkat, diqqat, diqat, dikat, ruk*, band, ukhar*, ghut*, " +
            "تکلیف, مشکل, دشواری, دقت, رک*, بند, اکھڑ*, گھٹ*",
        ),
      ),
      all(words("cant catch, cannot catch, can not catch, can barely, barely, hardly"), words("breath, breathe")),
      within(4, words("oxygen, saturation, آکسیجن"), words("kam, low, gir*, drop*, کم, گر*")),
      within(4, words("throat, gala, گلا, گلے, حلق, halaq"), words("stuck, phans*, phas*, atak*, پھنس*, اٹک*")),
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
      within(4, chest, words("jakr*, jakar*, جکڑ*")),
      all(words("heart pain, heart attack, dil mein dard, dil me dard, دل میں درد, دل کا دورہ, dil ka dora, dil ka daura, dil ka hamla, dil ka attack, dil ka atak, heart ka attack, heart fail*, dil band ho*")),
    ],
    watch: [within(5, chest, words("heav*, burning, discomfort, bojh, bhari*, bhaari*, bharipan, wazan, jalan, ghutan, chubh*, chubhan, ghabrahat, بوجھ, بھاری*, وزن, جلن, گھٹن, چبھن, گھبراہٹ"))],
  },
  unconscious: {
    full: [
      all(
        words(
          "unconscious*, passed out, fainted, fainting, blacked out, not waking, wont wake, not responding, " +
            "collapsed, lost consciousness, not opening his eyes, not opening her eyes, not responding, no response, not responding properly, " +
            "unresponsive, ankhein upar charh*, ankhein oopar charh*, aankhein upar charh*, aankhein oopar charh*, آنکھیں اوپر چڑھ*, " +
            "jawab nahi de, ankh nahi khol, ankhen nahi khol, ankhein nahi khol, aankhen nahi khol, aankhein nahi khol, جواب نہیں دے, آنکھ نہیں کھول, آنکھیں نہیں کھول, fits, seizure*, convulsion*, having a fit, had a fit, behosh*, be hosh, bay hosh, hosh mein nahi, hosh me nahi, hosh kho*, " +
            "jhatke lag*, jhatkay lag*, jhatke aa*, jhatkay aa*, ghashi, ghash, hosh nahi, " +
            "jag nahi raha, jag nahi rahi, daura par*, daure par*, mirgi, " +
            "بے ہوش, بیہوش, بے ہوشی, بیہوشی, غشی, ہوش نہیں, ہوش میں نہیں, ہوش کھو*, جاگ نہیں, دورہ پڑ*, دورے پڑ*, مرگی, جھٹکے",
        ),
      ),
    ],
    watch: [
      all(drop, notMoving),
      within(3, words("jism, body, badan, جسم"), words("akar gaya, akar gya, akar gai, akar raha, akar rahi, akar rha, stiff, اکڑ گیا, اکڑ رہا")),
      all(words("faint, blackout*, black out, آنکھوں کے آگے اندھیرا, ankhon ke agay andhera")),
    ],
  },
  stroke: {
    full: [
      all(
        words(
          "stroke, paralys*, paralyz*, falij, slurred, slurring, cannot speak, cant speak, unable to speak, " +
            "trouble speaking, lost sight, lost my sight, lost vision, lost my vision, " +
            "bol nahi pa*, bol nahi sak*, baat nahi kar pa*, baat nahi kar sak*, bolna band, zuban band, zuban larkhar*, " +
            "nazar aana band, nazar ana band, dikhna band, dikhai dena band, andha ho gaya, andhi ho gayi, بات نہیں کر پا*, بولنا بند, زبان بند, نظر آنا بند, دکھائی دینا بند, nazar chali gayi, dikhai nahi de raha, " +
            "فالج, بول نہیں پا*, بول نہیں سک*, زبان لڑکھڑا*, نظر چلی گئی, دکھائی نہیں دے رہا",
        ),
      ),
      within(
        4,
        words("face, mouth, munh, chehra, chehre, منہ, چہرہ, چہرے"),
        words("droop*, terh*, tedh*, tirch*, tera, latak*, ٹیڑھ*, ترچھ*, لٹک*"),
      ),
      all(sudden, words("weak*, numb*, kamzor*, sun, کمزور*, سن")),
      all(sudden, words("sight, vision, blind*, nazar, نظر, دکھائی")),
      all(sudden, limb, notMoving),
      all(sudden, words("cannot lift, cant lift, unable to lift, utha nahi, nahi utha*, nahi uth*, اٹھا نہیں, نہیں اٹھا*, نہیں اٹھ*"), limb),
      within(5, words("zuban, زبان"), words("lar, larkhar*, larhkhar*, لڑکھڑا*, موٹی")),
      all(words("munh ek taraf, munh aik taraf, chehra ek taraf, chehra aik taraf, face to one side, mouth to one side, face on one side, منہ ایک طرف, چہرہ ایک طرف")),
      within(5, words("aik hissa, ek hissa, adha jism, aadha jism, half of my body, half of his body, half of her body, ایک حصہ, آدھا جسم"), words("weak*, numb*, kamzor*, sun, kaam nahi, کمزور*, سن, کام نہیں")),
      within(5, words("one side, ek taraf, aik taraf, ایک طرف"), words("weak*, numb*, kamzor*, sun, کمزور*, سن")),
    ],
    watch: [
      within(4, words("bolne, بولنے"), words("takleef, mushkil, dikkat, diqqat, تکلیف, مشکل, دشواری, دقت")),
      within(4, limb, notMoving),
      all(words("cannot lift, cant lift, unable to lift, utha nahi, nahi utha*, nahi uth*, اٹھا نہیں, نہیں اٹھا*, نہیں اٹھ*"), limb),
    ],
  },
  bleeding: {
    full: [
      all(
        words(
          "heavy bleeding, bleeding heavily, bleeding a lot, bleeding badly, a lot of blood, lot of bleeding, " +
            "wont stop bleeding, bleeding wont stop, bleeding will not stop, bleeding not stopping, " +
            "bohat bleeding, zyada bleeding, bleeding bohat, bleeding zyada, bleeding ruk nahi, bleeding nahi ruk*, bleeding band nahi, " +
            "blood is not stopping, blood not stopping, blood wont stop, khoon beh raha, khoon beh rha, khoon nikal raha, خون بہہ رہا, خون نکل رہا, " +
            "khoon ruk nahi, khoon nahi ruk*, khoon rukta nahi, khoon ruk hi nahi, khoon band nahi, khoon band hi nahi, bohat khoon, zyada khoon, خون بند نہیں, خون رک نہیں, خون نہیں رک*, خون بند ہی نہیں, بہت بلیڈنگ, زیادہ بلیڈنگ, بہت خون, زیادہ خون, بہت زیادہ خون",
        ),
      ),
      within(4, words("munh, mouth, منہ"), blood),
      within(5, blood, words("vomit*, cough*, ulti*, khansi, balgham, thook, الٹی*, کھانسی, بلغم, تھوک")),
    ],
    watch: [all(words("blood, bleed*, khoon, خون"))],
  },
  belly: {
    full: [all(belly, severe, pain)],
    watch: [
      within(6, belly, words("sakht, pathar, hard, rigid, سخت, پتھر")),
      all(belly, pain, much),
      all(belly, pain, sudden),
      all(belly, pain, words("itna, itni, seedha nahi, seedhi nahi, khara nahi, اتنا, سیدھا نہیں, سیدھی نہیں, کھڑا نہیں")),
    ],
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
      all(
        words("swell*, swollen, sooj*, soj*, suj*, سوج*"),
        words("face, chehra, چہرہ, munh, منہ"),
        words("injection*, teeka, tika, medicine, dawai, dawa, allergy, khane ke baad, انجکشن, ٹیکہ, دوا, دوائی, الرجی"),
      ),
    ],
    watch: [],
  },
  snakeBite: {
    full: [
      all(words("snakebite*")),
      all(words("snake*, sanp, سانپ, cobra*, viper*, naag, kobra, ناگ, scorpion*, bichu, bichhu, bichoo, bichhoo, بچھو"), bitten),
    ],
    watch: [all(words("snake*, sanp, سانپ"))],
  },
  poisoning: {
    full: [
      all(
        words(
          "marne wali dawa*, marne wali dawai, marne ki dawa*, maarne wali dawa*, maarne wali dawai, مارنے والی دوا*, pesticide*, insecticide*, weedkiller, rat kill*, chuhe mar, chuhay mar, chuha mar, choohe mar, choohay mar, " +
            "chuhe maar, chuhay maar, choohe maar, choohay maar, kire maar, keere maar, keeray maar, keray maar, kiray maar, " +
            "gandum ki goli, gandum wali goli, wheat pill*, چوہے مار, کیڑے مار, گندم کی گولی, گندم والی گولی",
        ),
      ),
      all(words("poison*, zeher, zehreel*, overdose*, too many tablets, too many pills, too much medicine, زہر*")),
      all(
        words("tezab, mitti ka tel, kerosene, acid, bleach, phenyl, harpic, petrol, diesel, detergent, floor cleaner, تیزاب, مٹی کا تیل, فنائل, ہارپک, پیٹرول"),
        words("pi, pee, drank, drunk, swallow*, پی"),
      ),
      all(
        words("goli, tablet*, pills, dawai, گولی, گولیاں, دوائی, دوائیاں"),
        words("zyada, bohat sari, bohat si, bohat saari, dher sari, poori botal, sari goli, too many, a lot of, زیادہ, بہت ساری, بہت سی, ساری گولیاں, پوری بوتل"),
        words("kha li*, kha lee, kha gaya, kha gayi, nigal*, took, swallow*, کھا لی*, کھا لیں, کھا گیا, کھا گئی, نگل*"),
      ),
      all(
        childWords,
        words("goli, tablet*, pills, dawai, medicine, گولی, گولیاں, دوائی"),
        words("kha li*, kha gaya, kha gayi, nigal*, swallow*, کھا لی*, کھا گیا, کھا گئی, نگل لی*"),
      ),
    ],
    watch: [
      all(manyCount, pillWords, ate),
      all(words("sheesi, botal, bottle, poora patta, poori strip, شیشی, بوتل, پتا"), pillWords, ate),
      all(words("gandum, wheat, گندم"), words("goli, tablet*, pills, گولی, گولیاں"), ate),
      all(childWords, words("washing powder, surf, sabun, battery, cell, coin, sikka, button, magnet, shampoo, perfume, naphthalene, صابن, سرف, سکہ, بیٹری, بٹن"), ate),
      all(words("swallowed, nigal liya, nigal li, نگل لی, نگل لیا")),
    ],
  },
  injury: {
    full: [
      all(
        words(
          "serious injury, seriously injured, badly injured, badly hurt, head injury, road accident, car accident, " +
            "bike accident, major burn, severe burn*, big burn, badly burnt, badly burned, burnt badly, burned badly, " +
            "electric shock, electrocut*, bijli lag*, bijli ka jhatka, bijli ka jhatkay, gunshot*, been shot, was shot, bullet*, stabbed, " +
            "takkar ho*, takkar mar*, takkar lag*, hit by a car, hit by car, hit by a bike, ٹکر ہو*, ٹکر مار*, ٹکر لگ*, acid on, tezab gir*, acid gir*, tezab phenk*, تیزاب گر*, تیزاب پھینک*, " +
            "goli lag*, goli mar*, chaku lag*, chaku mar*, chaqu lag*, chaqu mar*, broken bone, bone is broken, haddi toot*, sar par chot, sar pe chot, sar mein chot, " +
            "shadeed chot, gehri chot, bari chot, jal gaya, jal gayi, jal gaye, jhulas*, current lag*, " +
            "ہڈی ٹوٹ*, سر پر چوٹ, سر میں چوٹ, شدید چوٹ, گہری چوٹ, بڑی چوٹ, جل گیا, جل گئی, جل گئے, جھلس*, کرنٹ لگ*, بجلی لگ*, بجلی کا جھٹکا, گولی لگ*, گولی مار*, چاقو لگ*, چاقو مار*",
        ),
      ),
      within(
        4,
        words("roof, balcony, building, height, tree, chat, chhat, balkoni, darakht, unchai, oonchai, چھت, بالکونی, درخت, اونچائی"),
        words("fell, fall*, gir*, گر*"),
      ),
      // head split open, clothes on fire, scalds, cut off finger, bone showing
      within(3, words("sar, head, سر"), words("phat gaya, phat gya, phat gia, phoot gaya, khul gaya, split open, cracked, پھٹ گیا")),
      all(words("aag lag*, on fire, caught fire, آگ لگ*")),
      all(words("ubalta, ubalte, khaulta, khaulte, boiling, hot water, hot oil, garam pani, garam tel, garam chai, گرم پانی, گرم تیل, گرم چائے, ابلتا, کھولتا"), words("gir*, spill*, fell, burn*, par gir*, گر*")),
      within(6, words("ungli, unglian, finger*, hath, haath, angutha, toe, انگلی, انگوٹھا, ہاتھ"), words("cut off, kat kar alag, kat ke alag, alag ho*, کٹ کر الگ, الگ ہو*")),
      all(words("ungli, unglian, finger*, hath, haath, angutha, toe, انگلی, انگوٹھا, ہاتھ"), words("kat gaya, kat gayi, kat gai, kat gaye, کٹ گ*"), words("machine, mashin, ara, saw, grinder, toka, مشین, ٹوکا")),
      within(5, words("bone*, haddi, ہڈی"), words("sticking, stick*, bahar, showing, visible, باہر")),
      within(4, words("floor, storey, manzil, manzila, منزل"), drop),
      within(3, words("hath, haath, bazu, bazoo, tang, taang, paon, arm, leg, ہاتھ, بازو, ٹانگ, پاؤں"), words("toot*, tut*, broken, broke, ٹوٹ*")),
      within(5, words("acid, tezab, تیزاب"), words("chehra, chehre, face, ankh*, aankh*, gir*, skin, چہر*, آنکھ*, گر*")),
    ],
    watch: [
      within(4, words("motorcycle, motorbike, bike, seerhi, seerhiyan, seerhiyon, stairs, موٹر سائیکل, بائیک, سیڑھی, سیڑھیوں"), drop),
      within(4, words("ungli, unglian, finger*, hath, haath, angutha, toe, انگلی, انگوٹھا, ہاتھ"), words("kat gaya, kat gayi, kat gai, kat gaye, کٹ گ*")),
      all(words("accident*, burnt, burned, a burn, hadsa, chot, حادثہ, حادثے, چوٹ")),
    ],
  },
  pregnancy: {
    full: [
      all(words("labour pain*, labor pain*, delivery ka dard, delivery pain*, delivery ke dard, delivery shuru, baby is coming, bacha ho raha hai, ڈیلیوری کا درد, in labour, in labor, water broke, waters broke, thaili phat*, theli phat*, thaili phut*, dard e zeh, درد زہ, پانی کی تھیلی پھٹ*, تھیلی پھٹ*")),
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
      within(8, words("baby, bacha, بچہ"), belly, words("hil nahi, nahi hil*, harkat nahi, not moving, ہل نہیں, حرکت نہیں, نہیں ہل*")),
      within(15, pregnant, words("fits, seizure*, daura*, daure, jhatke, دورہ, دورے, جھٹکے")),
      within(15, pregnant, words("not moving, stopped moving, no movement, hil nahi, hilna band, harkat nahi, movement nahi, ہل نہیں, حرکت نہیں, ہلنا بند")),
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
      "refusing feeds, doodh chor*, doodh chhor*, دودھ چھوڑ*, ankhein andar dhans*, aankhein andar dhans*, sunken eyes, آنکھیں اندر دھنس*, soya rehta, soyi rehti, sota rehta, soti rehti, jagta nahi, jagti nahi, rota nahi, roti nahi, سویا رہتا, سوئی رہتی, روتا نہیں, روتی نہیں, will not feed, wont feed, not breastfeeding, floppy, is limp, gone limp, went limp, going limp, become limp, became limp, very limp, all limp, looks limp, feels limp, limp baby, limp and, bohat so, bohat neend, uth nahi, jag nahi, doodh nahi pi raha, doodh nahi pi rahi, doodh nahi pee, " +
      "pani nahi pi raha, pani nahi pi rahi, غنودگی, بہت سو, اٹھ نہیں, جاگ نہیں, دودھ نہیں پی, پانی نہیں پی",
  ),
  watch: [
    all(words("sleepy, sust, susst, dheela, سست, ڈھیلا, not eating, cold to touch, unusually cold, thanda, ٹھنڈا, ٹھنڈی")),
    within(5, words("doodh, دودھ"), words("nahi, نہیں")),
  ] satisfies Combo[],
  coldOrFever: words(
    "fever*, bukhar, unusually cold, very cold, feels cold, cold to touch, thanda, thandi, thande, بخار, ٹھنڈا, ٹھنڈی",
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
    "roti nahi kha*, roti nahi le*, roti nahi mang*, roti nahi chab*, roti nahi pasand, roti nahi pak*, roti nahi bana*, roti nahi deti, roti nahi deta, " +
    "khoon ka test, khoon ka group, khoon ki report, khoon group, khoon report, khoon mein iron, khoon patla, baal jal, " +
    "خون کا گروپ, خون کی رپورٹ, خون کی کمی, خون کا ٹیسٹ, خون ٹیسٹ",
);

// "gala beth gaya, bol nahi pa raha" is a lost voice. The other signs of a stroke still count.
export const lostVoice = {
  when: words("gala beth*, gala baith*, awaz beth*, awaz baith*, hoarse, lost my voice, گلا بیٹھ*, آواز بیٹھ*"),
  ignore: words(
    "bol nahi pa, bol nahi pa raha, bol nahi pa rahi, bol nahi pata, bol nahi pati, bol nahi sakta, bol nahi sakti, bol nahi sak raha, bol nahi sak rahi, " +
      "baat nahi kar pa raha, baat nahi kar pa rahi, baat nahi kar sakta, baat nahi kar sakti, cannot speak, cant speak, " +
      "بول نہیں پا رہا, بول نہیں پا رہی, بول نہیں سکتا, بول نہیں سکتی, بات نہیں کر پا رہا, بات نہیں کر پا رہی",
  ),
};

// "pichle saal haddi tooti thi" is an old break. Without a word that says so, or with a word for
// today or yesterday beside it, a break is an alert: a needless alert is the safer mistake.
export const oldBreak = {
  when: words(
    "pichle saal, pichlay saal, saal pehle, saal pehlay, saal purani, saal purana, pichle mahine, pichlay mahine, mahine pehle, mahine pehlay, bachpan, " +
      "last year, years ago, year ago, years back, last month, months ago, months back, in childhood, " +
      "پچھلے سال, سال پہلے, پچھلے مہینے, مہینے پہلے, بچپن",
  ),
  unless: words(
    "aaj, abhi, kal, today, yesterday, tonight, last night, this morning, just now, " +
      "آج, ابھی, کل",
  ),
  ignore: words(
    "tooti thi, toot gayi thi, toot gai thi, tuti thi, tut gayi thi, tut gai thi, toota tha, toot gaya tha, tut gaya tha, broke, was broken, " +
      "ٹوٹی تھی, ٹوٹ گئی تھی, ٹوٹا تھا, ٹوٹ گیا تھا",
  ),
};

const life = words("zindagi, life, زندگی");
const taking = words(
  "dena, dene, de dun, de doon, dedun, dedoon, de du, lena, lene, le lun, le loon, lelun, leloon, le lu, khatam, khatm, " +
    "دینا, دینے, دے دوں, لینا, لینے, لے لوں, ختم",
);

export const selfHarm: Combo[] = [
  // "zindagi se thak gaya", "apni jaan lena", "khud ko khatam".
  within(4, life, words("khatam, nahi chah*, bekar lag*, ختم")),
  within(
    4,
    words("zindagi se, زندگی سے"),
    words("tang, thak gaya, thak gayi, thak gai, thak chuka, thak chuki, nafrat, bezar, تنگ, تھک گیا, تھک گئی, تھک چکا, تھک چکی, نفرت, بیزار"),
  ),
  // "allah utha le" and "is dunya mein nahi rehna", but not "wazan utha le" or "is ghar mein nahi rehna".
  within(5, words("allah, khuda, rab, maut, اللہ, خدا, موت"), words("utha le, utha lay, utha lo, utha de, اٹھا لے, اٹھا لو")),
  all(words("dunya, duniya, mere baghair, mere bagair, دنیا, میرے بغیر"), words("nahi rehna, rehna nahi, jana chah*, نہیں رہنا, رہنا نہیں, جانا چاہ*")),
  within(3, words("apni jan, apni jaan, meri jan, meri jaan, اپنی جان"), taking),
  within(4, words("sab, sab kuch, سب, سب کچھ"), words("khatam, ختم"), words("karna chah*, kar dena chah*, kar du, kar dun, kar doon, karne ka dil, کرنا چاہ*, کر دینا چاہ*, کر دوں")),
  all(words("mere marne, mere mar jane, mere baghair, mere bagair, میرے مرنے, میرے بغیر"), words("sab, log, ghar, family, سب, لوگ, گھر"), words("khush, sukoon, behtar, acha, asani, خوش, سکون, بہتر, آسانی")),
  all(words("hamesha ke liye, hamesha, forever, ہمیشہ"), words("so jana, so jaon, so jaun, sona, sleep, سو جانا, سو جاؤں, سو جاوں")),
  all(words("jan dena, jaan dena, jan de, jaan de, جان دینا, جان دے")),
  within(
    4,
    words("khud ko, apne ap ko, apny ap ko, خود کو, اپنے آپ کو"),
    words("khatam, khatm, mar*, maar*, nuqsan, kaat*, jala*, ختم, مار*, نقصان, کاٹ*, جلا*"),
  ),
  all(
    words(
      "suicid*, kill myself, killing myself, end my life, ending my life, take my life, taking my life, want to die, " +
        "wanna die, better off dead, hurt myself on purpose, want to hurt myself, harm myself, harming myself, " +
        "self harm, cutting myself, dont want to live, do not want to live, no reason to live, no point in living, " +
        "cut myself, cut my wrist*, cutting my wrist*, burn myself, reason to go on, reason to keep going, cant go on, cannot go on, " +
        "never born, want to disappear, rather be dead, not want to wake up, dont want to wake up, everyone would be better without me, better without me, " +
        "khudkhushi, khudkashi, khud khushi, suside, sucide, " +
        "jee nahi sak*, nahi jee sak*, jeena hi nahi, ab bas khatam, jeene se tang, " +
        "end it all, ending it all, want to be dead, wish i was dead, wish i were dead, dont want to be alive, " +
        "do not want to be alive, not want to be here anymore, dont want to exist, tired of living, " +
        "marna hai, mar jaon, mar jaun, mar jaoon, mar jana, mar hi ja*, mout chah*, maut chah*, maut aa ja*, " +
        "jeene ko dil nahi, jeene ko ji nahi, jeene ka man nahi, jeena nahi, jeene ki khwahish nahi, jee kar kya, " +
        "khudkushi, khud kushi, marna chahta, marna chahti, marna chahte, mar jana chah*, marne ka dil, " +
        "jeene ka dil nahi, jeena nahi chah*, zindagi khatam, zindagi se tang, jan de dun, jan de doon, " +
        "zinda rehne ka koi, zinda rehne ka kya, zinda rehne ka dil, zinda nahi, zinda rehna nahi, phansi, phanda, nas kaat*, nabz kaat*, kalai kaat*, " +
        "ending things, end things, end everything, want it to be over, want it all to be over, want it to stop forever, miss me, when i am gone, if i was gone, if i were gone, " +
        "take my own life, taking my own life, hate my life, hate being alive, marne ka khayal, marne ke khayal, marne ka soch*, marne ki soch*, hamesha ke liye so, hamesha ki neend, " +
        "زندہ رہنے کا دل, زندہ رہنے کا کوئی, زندہ نہیں رہنا, پھانسی, نس کاٹ*, مرنے کا خیال, مرنے کے خیال, سب ختم کر دوں, ہمیشہ کے لیے سو, " +
        "apni jan le, khud ko nuqsan, ap ko nuqsan, khud ko mar, " +
        "موت چاہیے, جینا ہی نہیں, جی نہیں سک*, تھک گیا ہوں زندگی, جینے کو دل نہیں, جینا نہیں, جینے کی خواہش نہیں, مرنا ہے, مر جاوں, مر جاؤں, مر جانا, موت چاہ*, موت آ جا*, خودکشی, خود کشی, مرنا چاہت*, مر جانا چاہت*, مرنے کا دل, جینے کا دل نہیں, جینا نہیں چاہت*, " +
        "زندگی ختم, زندگی سے تنگ, جان دے دوں, اپنی جان لے, خود کو نقصان, آپ کو نقصان, خود کو مار",
    ),
  ),
];
