import type { Digits } from "./digits.js";

export interface Text {
  /** Stands in for an empty name. */
  name: string;
  /** The label above the expiry date. */
  valid: string;
  /** What a screen reader says before the last four digits. */
  ending: string;
  /** What a screen reader says for a card that isn't recognized. */
  card: string;
}

const list: Record<string, [string, string, string, string, Digits?]> = {
  en: ["Full name", "Valid thru", "ending in", "Bank card"],
  ar: ["الاسم الكامل", "صالحة حتى", "تنتهي بـ", "بطاقة بنكية", "arab"],
  az: ["Ad və soyad", "Etibarlıdır", "sonu", "Bank kartı"],
  bn: ["পুরো নাম", "মেয়াদ", "শেষ চার অঙ্ক", "ব্যাংক কার্ড", "beng"],
  ckb: ["ناوی تەواو", "بەسەرچوون", "کۆتایی بە", "کارتی بانکی", "arab"],
  cs: ["Jméno a příjmení", "Platnost do", "končící na", "Platební karta"],
  da: ["Fulde navn", "Gyldig til", "slutter på", "Betalingskort"],
  de: ["Vor- und Nachname", "Gültig bis", "endet auf", "Bankkarte"],
  el: ["Ονοματεπώνυμο", "Ισχύει έως", "που λήγει σε", "Τραπεζική κάρτα"],
  es: ["Nombre completo", "Válida hasta", "terminada en", "Tarjeta bancaria"],
  fa: ["نام و نام خانوادگی", "انقضا", "با چهار رقم آخر", "کارت بانکی", "arabext"],
  fi: ["Koko nimi", "Voimassa", "päättyy", "Pankkikortti"],
  fr: ["Nom et prénom", "Expire fin", "se terminant par", "Carte bancaire"],
  he: ["שם מלא", "בתוקף עד", "מסתיים ב־", "כרטיס בנק"],
  hi: ["पूरा नाम", "वैधता", "अंतिम चार अंक", "बैंक कार्ड"],
  hu: ["Teljes név", "Érvényes", "utolsó számjegyei", "Bankkártya"],
  id: ["Nama lengkap", "Berlaku hingga", "berakhiran", "Kartu bank"],
  it: ["Nome e cognome", "Valida fino", "che termina con", "Carta bancaria"],
  ja: ["氏名", "有効期限", "末尾", "カード"],
  ko: ["이름", "유효기간", "끝자리", "카드"],
  ms: ["Nama penuh", "Sah hingga", "berakhir dengan", "Kad bank"],
  nb: ["Fullt navn", "Gyldig til", "slutter på", "Bankkort"],
  nl: ["Volledige naam", "Geldig tot", "eindigend op", "Bankpas"],
  pl: ["Imię i nazwisko", "Ważna do", "kończąca się na", "Karta płatnicza"],
  ps: ["بشپړ نوم", "د اعتبار نېټه", "وروستي څلور", "بانکي کارت", "arabext"],
  pt: ["Nome completo", "Válido até", "com final", "Cartão bancário"],
  ro: ["Nume complet", "Valabil până la", "care se termină în", "Card bancar"],
  ru: ["Имя и фамилия", "Действует до", "оканчивается на", "Банковская карта"],
  sv: ["Fullständigt namn", "Giltigt till", "som slutar på", "Bankkort"],
  th: ["ชื่อ-นามสกุล", "ใช้ได้ถึง", "ลงท้ายด้วย", "บัตรธนาคาร"],
  tr: ["Ad soyad", "Son kullanma", "son dört hanesi", "Banka kartı"],
  uk: ["Ім’я та прізвище", "Дійсна до", "закінчується на", "Банківська картка"],
  ur: ["پورا نام", "میعاد", "آخری چار ہندسے", "بینک کارڈ"],
  uz: ["Ism va familiya", "Amal qiladi", "oxirgi raqamlari", "Bank kartasi"],
  vi: ["Họ và tên", "Hiệu lực đến", "kết thúc bằng", "Thẻ ngân hàng"],
  zh: ["姓名", "有效期至", "尾号", "银行卡"],
  "zh-hant": ["姓名", "有效期限", "末四碼", "銀行卡"],
};
const traditional = /^zh-(hant|tw|hk|mo)\b/;
const rightToLeft = /^(ar|ckb|fa|he|ps|ur)\b/;

/** The languages with their own words on the card. Any other one gets English. */
export const locales: readonly string[] = Object.keys(list);

export function localeOf(tag?: string | null) {
  const lower = (tag || "en").toLowerCase().replace(/_/g, "-");
  const key = traditional.test(lower) ? "zh-hant" : lower.split("-")[0]!;
  const row = Object.hasOwn(list, key) ? list[key]! : list.en!;
  const [name, valid, ending, card, digits = "latn"] = row;
  return {
    language: key,
    dir: rightToLeft.test(lower) ? ("rtl" as const) : ("ltr" as const),
    digits,
    text: { name, valid, ending, card } satisfies Text,
  };
}
