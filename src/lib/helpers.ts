/// Currency formatting and helpers

export const CURRENCIES: Record<string, { name: string; symbol: string; ar: string }> = {
  EGP: { name: "Egyptian Pound", symbol: "ج.م", ar: "جنيه مصري" },
  SAR: { name: "Saudi Riyal", symbol: "ر.س", ar: "ريال سعودي" },
  AED: { name: "UAE Dirham", symbol: "د.إ", ar: "درهم إماراتي" },
  USD: { name: "US Dollar", symbol: "$", ar: "دولار أمريكي" },
  EUR: { name: "Euro", symbol: "€", ar: "يورو" },
  KWD: { name: "Kuwaiti Dinar", symbol: "د.ك", ar: "دينار كويتي" },
  QAR: { name: "Qatari Riyal", symbol: "ر.ق", ar: "ريال قطري" },
  TRY: { name: "Turkish Lira", symbol: "₺", ar: "ليرة تركية" },
  MAD: { name: "Moroccan Dirham", symbol: "د.م", ar: "درهم مغربي" },
  DZD: { name: "Algerian Dinar", symbol: "د.ج", ar: "دينار جزائري" },
  TND: { name: "Tunisian Dinar", symbol: "د.ت", ar: "دينار تونسي" },
  JOD: { name: "Jordanian Dinar", symbol: "د.أ", ar: "دينار أردني" },
  LBP: { name: "Lebanese Pound", symbol: "ل.ل", ar: "ليرة لبنانية" },
  IQD: { name: "Iraqi Dinar", symbol: "د.ع", ar: "دينار عراقي" },
  LYD: { name: "Libyan Dinar", symbol: "د.ل", ar: "دينار ليبي" },
  SDG: { name: "Sudanese Pound", symbol: "ج.س", ar: "جنيه سوداني" },
  YER: { name: "Yemeni Rial", symbol: "ر.ي", ar: "ريال يمني" },
  SYP: { name: "Syrian Pound", symbol: "ل.س", ar: "ليرة سورية" },
  BHD: { name: "Bahraini Dinar", symbol: "د.ب", ar: "دينار بحريني" },
  OMR: { name: "Omani Rial", symbol: "ر.ع", ar: "ريال عماني" },
};

export function formatCurrency(amount: number, currencyCode: string = "EGP"): string {
  const c = CURRENCIES[currencyCode] || CURRENCIES.EGP;
  const formatted = new Intl.NumberFormat("ar-EG", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount || 0);
  return `${formatted} ${c.symbol}`;
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("ar-EG").format(n || 0);
}

/**
 * Normalize a Saudi/local phone number to international format without "+".
 * - "0590237828" → "966590237828"
 * - "590237828" → "966590237828"
 * - "+966590237828" → "966590237828"
 * - "966590237828" → "966590237828" (already correct)
 * If number starts with other country code, keep as-is.
 */
export function normalizePhoneForWhatsapp(phone: string): string {
  if (!phone) return "";
  let p = phone.trim().replace(/[\s\-()]/g, "").replace(/^\+/, "");
  // Saudi local: 05XXXXXXXX → 9665XXXXXXXX
  if (/^05\d{8}$/.test(p)) return "966" + p.slice(1);
  // Saudi without leading 0: 5XXXXXXXX → 9665XXXXXXXX
  if (/^5\d{8}$/.test(p)) return "966" + p;
  // Egyptian local: 01XXXXXXXXX → 201XXXXXXXXX
  if (/^01\d{9}$/.test(p)) return "20" + p.slice(1);
  // Already international
  if (/^\d{10,15}$/.test(p)) return p;
  return p;
}

/**
 * Build a WhatsApp click-to-chat URL (wa.me) that opens WhatsApp Web or the
 * WhatsApp mobile app with the message pre-filled.
 * Works from a static site (no server needed) - it just opens WhatsApp.
 */
export function buildWhatsappUrl(phone: string, message: string): string {
  const normalized = normalizePhoneForWhatsapp(phone);
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${normalized}?text=${encoded}`;
}

/**
 * Open WhatsApp with a pre-filled message in a new tab.
 * Returns true if successful, false if no phone number.
 */
export function openWhatsappWithMessage(phone: string, message: string): boolean {
  if (!phone) return false;
  const url = buildWhatsappUrl(phone, message);
  window.open(url, "_blank", "noopener,noreferrer");
  return true;
}

export function formatDate(date: Date | string | object | null | undefined): string {
  if (!date) return "—";
  let d: Date;
  if (date instanceof Date) {
    d = date;
  } else if (typeof date === "string") {
    d = new Date(date);
  } else if (typeof date === "number") {
    d = new Date(date);
  } else if (typeof date === "object" && date !== null) {
    // Firestore Timestamp object: { seconds, nanoseconds } or { toDate() }
    const anyDate = date as any;
    if (typeof anyDate.toDate === "function") {
      d = anyDate.toDate();
    } else if ("seconds" in anyDate) {
      d = new Date(anyDate.seconds * 1000);
    } else {
      d = new Date(anyDate as any);
    }
  } else {
    return "—";
  }
  if (isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(d);
}

export function formatDateShort(date: Date | string | object | null | undefined): string {
  if (!date) return "—";
  let d: Date;
  if (date instanceof Date) {
    d = date;
  } else if (typeof date === "string") {
    d = new Date(date);
  } else if (typeof date === "number") {
    d = new Date(date);
  } else if (typeof date === "object" && date !== null) {
    const anyDate = date as any;
    if (typeof anyDate.toDate === "function") {
      d = anyDate.toDate();
    } else if ("seconds" in anyDate) {
      d = new Date(anyDate.seconds * 1000);
    } else {
      d = new Date(anyDate as any);
    }
  } else {
    return "—";
  }
  if (isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function daysUntil(date: Date | string | object | null | undefined): number {
  if (!date) return 0;
  let d: Date;
  if (date instanceof Date) {
    d = date;
  } else if (typeof date === "string") {
    d = new Date(date);
  } else if (typeof date === "number") {
    d = new Date(date);
  } else if (typeof date === "object" && date !== null) {
    const anyDate = date as any;
    if (typeof anyDate.toDate === "function") {
      d = anyDate.toDate();
    } else if ("seconds" in anyDate) {
      d = new Date(anyDate.seconds * 1000);
    } else {
      d = new Date(anyDate as any);
    }
  } else {
    return 0;
  }
  if (isNaN(d.getTime())) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function relativeDay(date: Date | string): string {
  const days = daysUntil(date);
  if (days === 0) return "اليوم";
  if (days === 1) return "غداً";
  if (days === -1) return "أمس";
  if (days > 0 && days <= 7) return `بعد ${days} أيام`;
  if (days < 0 && days >= -7) return `منذ ${Math.abs(days)} أيام`;
  if (days > 7) return `بعد ${Math.floor(days / 7)} أسابيع`;
  return `منذ ${Math.floor(Math.abs(days) / 7)} أسابيع`;
}

export const EXPENSE_CATEGORIES: { value: string; label: string; icon: string; color: string }[] = [
  { value: "rent", label: "إيجار", icon: "🏠", color: "#0d9488" },
  { value: "tax", label: "ضرائب", icon: "📋", color: "#dc2626" },
  { value: "bill", label: "فواتير", icon: "💡", color: "#ea580c" },
  { value: "subscription", label: "اشتراكات", icon: "🔄", color: "#7c3aed" },
  { value: "food", label: "طعام", icon: "🍽️", color: "#16a34a" },
  { value: "transport", label: "مواصلات", icon: "🚗", color: "#0891b2" },
  { value: "health", label: "صحة", icon: "💊", color: "#db2777" },
  { value: "education", label: "تعليم", icon: "📚", color: "#9333ea" },
  { value: "family", label: "عائلة", icon: "👨‍👩‍👧", color: "#ca8a04" },
  { value: "agriculture", label: "زراعة", icon: "🌾", color: "#65a30d" },
  { value: "other", label: "أخرى", icon: "📦", color: "#6b7280" },
];

export function getCategoryLabel(value: string): string {
  return EXPENSE_CATEGORIES.find(c => c.value === value)?.label || value;
}

export function getCategoryIcon(value: string): string {
  return EXPENSE_CATEGORIES.find(c => c.value === value)?.icon || "📦";
}

export function getCategoryColor(value: string): string {
  return EXPENSE_CATEGORIES.find(c => c.value === value)?.color || "#6b7280";
}

export const INCOME_CATEGORIES = [
  { value: "general", label: "عام" },
  { value: "salary", label: "راتب" },
  { value: "web_dev", label: "تطوير ويب" },
  { value: "design", label: "تصميم" },
  { value: "consulting", label: "استشارات" },
  { value: "agriculture", label: "أعمال زراعية" },
  { value: "commerce", label: "تجارة" },
  { value: "other", label: "أخرى" },
];

export const EXERCISE_TYPES = [
  { value: "running", label: "جري", icon: "🏃", color: "#dc2626" },
  { value: "walking", label: "مشي", icon: "🚶", color: "#16a34a" },
  { value: "pushup", label: "ضغط", icon: "💪", color: "#0891b2" },
  { value: "situp", label: "بطن", icon: "🔥", color: "#ea580c" },
  { value: "squat", label: "قرفصاء", icon: "🦵", color: "#7c3aed" },
  { value: "plank", label: "بلانك", icon: "🧘", color: "#0d9488" },
  { value: "weight", label: "أوزان", icon: "🏋️", color: "#9333ea" },
  { value: "yoga", label: "يوغا", icon: "🧘‍♂️", color: "#65a30d" },
  { value: "cycling", label: "دراجة", icon: "🚴", color: "#0891b2" },
  { value: "swimming", label: "سباحة", icon: "🏊", color: "#0284c7" },
  { value: "other", label: "أخرى", icon: "⭐", color: "#6b7280" },
];

export function getExerciseTypeLabel(value: string): string {
  return EXERCISE_TYPES.find(t => t.value === value)?.label || value;
}

export function getExerciseTypeIcon(value: string): string {
  return EXERCISE_TYPES.find(t => t.value === value)?.icon || "⭐";
}

export function getExerciseTypeColor(value: string): string {
  return EXERCISE_TYPES.find(t => t.value === value)?.color || "#6b7280";
}

/// Curated exercise videos for common workout types
export const EXERCISE_VIDEOS: Record<string, { title: string; url: string; duration: string; level: string }[]> = {
  running: [
    { title: "تمارين إحماء قبل الجري (5 دقائق)", url: "https://www.youtube.com/embed/wvS1ZXwN3Xg", duration: "5:00", level: "مبتدئ" },
    { title: "طريقة الجري الصحيحة للمبتدئين", url: "https://www.youtube.com/embed/brFHyJRRrXo", duration: "8:30", level: "مبتدئ" },
    { title: "تمارين تمدد بعد الجري", url: "https://www.youtube.com/embed/QXw0AN5JHwY", duration: "6:00", level: "جميع المستويات" },
  ],
  pushup: [
    { title: "تمارين الضغط للمبتدئين - الطريقة الصحيحة", url: "https://www.youtube.com/embed/IODxDxX7oiM", duration: "5:20", level: "مبتدئ" },
    { title: "30 يوم تحدي الضغط - من الصفر للاحتراف", url: "https://www.youtube.com/embed/Ay3ZjUzKjRA", duration: "10:00", level: "متوسط" },
    { title: "5 أنواع تمارين ضغط لعضلات الصدر", url: "https://www.youtube.com/embed/_l3ySDckyxE", duration: "7:45", level: "متقدم" },
  ],
  situp: [
    { title: "تمارين البطن الأكثر فعالية في 10 دقائق", url: "https://www.youtube.com/embed/44ZSKdHJ7TM", duration: "10:00", level: "متوسط" },
    { title: "تمارين بطن بدون معدات في البيت", url: "https://www.youtube.com/embed/Xa3CIf1L14M", duration: "8:00", level: "مبتدئ" },
  ],
  squat: [
    { title: "تمرين القرفصاء الصحيح للمبتدئين", url: "https://www.youtube.com/embed/aclHkVaku9U", duration: "4:30", level: "مبتدئ" },
    { title: "تحدي 30 يوم قرفصاء", url: "https://www.youtube.com/embed/QIdM2yqKqT0", duration: "12:00", level: "متوسط" },
  ],
  plank: [
    { title: "تمرين البلانك الصحيح - 5 دقائق", url: "https://www.youtube.com/embed/ASdvN_XEl_c", duration: "5:00", level: "مبتدئ" },
    { title: "تحدي البلانك 30 يوم", url: "https://www.youtube.com/embed/yQmAEGxnv7s", duration: "8:00", level: "متوسط" },
  ],
  weight: [
    { title: "تمارين الأوزان في البيت للمبتدئين", url: "https://www.youtube.com/embed/8kqUIIhR_yg", duration: "15:00", level: "مبتدئ" },
    { title: "برنامج 12 أسبوع لبناء العضلات", url: "https://www.youtube.com/embed/2oU5gL5sN7w", duration: "20:00", level: "متقدم" },
  ],
  yoga: [
    { title: "يوغا صباحية للمبتدئين - 10 دقائق", url: "https://www.youtube.com/embed/v7AYKMP6rOE", duration: "10:00", level: "مبتدئ" },
    { title: "يوغا للاسترخاء قبل النوم", url: "https://www.youtube.com/embed/Y-Ex5ZYr9Ms", duration: "15:00", level: "جميع المستويات" },
  ],
  walking: [
    { title: "تمارين مشي منزلية فعالة", url: "https://www.youtube.com/embed/BB9qUhT2Kq8", duration: "15:00", level: "مبتدئ" },
  ],
  cycling: [
    { title: "تمارين دراجة ثابتة للمبتدئين", url: "https://www.youtube.com/embed/-hS6n1Ad5jM", duration: "20:00", level: "متوسط" },
  ],
  swimming: [
    { title: "تعلم السباحة من الصفر", url: "https://www.youtube.com/embed/ZKxm5xkPzpc", duration: "12:00", level: "مبتدئ" },
  ],
  other: [
    { title: "تمرين كامل للجسم في البيت - 20 دقيقة", url: "https://www.youtube.com/embed/ml6cT4AZdqI", duration: "20:00", level: "متوسط" },
  ],
};
