// Which of the three writing styles a text is in. Pure.
import { tokenise } from "./normalise";

export type TextLanguage = "ur" | "roman" | "en";

const romanWords = new Set(
  tokenise(
    "hai hain ho hoon hun mein mera meri mere mujhe nahi dard aur se ka ki ke ko bhi raha rahi gaya gayi hota hoti " +
      "kya bohat zyada din bukhar sar pet",
  ),
);

export function detectLanguage(text: string): TextLanguage {
  if (/[\u0600-\u06FF]/.test(text)) return "ur";
  return tokenise(text).some((word) => romanWords.has(word)) ? "roman" : "en";
}
