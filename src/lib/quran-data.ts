/// Quran data: Surahs from Yusuf (12) to An-Nas (114), with Juz info
/// This covers the user's request: from Surah Yusuf to Juz Amma (which starts at Surah An-Naba, #78)

export interface SurahInfo {
  number: number;
  name: string;       // Arabic name
  nameEn: string;
  englishName: string;
  ayahCount: number;
  juz: number;        // Primary juz (where it starts)
  revelationType: "Meccan" | "Medinan";
  startPage: number;  // In standard Madinah mushaf
  endPage: number;
}

// Quran data - all 114 surahs, but our memorization focus is from #12 to #114
// Juz 30 (Juz Amma) starts at Surah 78 (An-Naba)
export const SURAHS: SurahInfo[] = [
  { number: 1, name: "الفاتحة", nameEn: "Al-Fatihah", englishName: "The Opening", ayahCount: 7, juz: 1, revelationType: "Meccan", startPage: 1, endPage: 1 },
  { number: 2, name: "البقرة", nameEn: "Al-Baqarah", englishName: "The Cow", ayahCount: 286, juz: 1, revelationType: "Medinan", startPage: 2, endPage: 49 },
  { number: 3, name: "آل عمران", nameEn: "Aal-i-Imran", englishName: "The Family of Imran", ayahCount: 200, juz: 3, revelationType: "Medinan", startPage: 50, endPage: 76 },
  { number: 4, name: "النساء", nameEn: "An-Nisa", englishName: "The Women", ayahCount: 176, juz: 4, revelationType: "Medinan", startPage: 77, endPage: 106 },
  { number: 5, name: "المائدة", nameEn: "Al-Maidah", englishName: "The Table Spread", ayahCount: 120, juz: 6, revelationType: "Medinan", startPage: 106, endPage: 127 },
  { number: 6, name: "الأنعام", nameEn: "Al-Anam", englishName: "The Cattle", ayahCount: 165, juz: 7, revelationType: "Meccan", startPage: 128, endPage: 150 },
  { number: 7, name: "الأعراف", nameEn: "Al-Araf", englishName: "The Heights", ayahCount: 206, juz: 8, revelationType: "Meccan", startPage: 151, endPage: 176 },
  { number: 8, name: "الأنفال", nameEn: "Al-Anfal", englishName: "The Spoils of War", ayahCount: 75, juz: 9, revelationType: "Medinan", startPage: 177, endPage: 186 },
  { number: 9, name: "التوبة", nameEn: "At-Tawbah", englishName: "The Repentance", ayahCount: 129, juz: 10, revelationType: "Medinan", startPage: 187, endPage: 207 },
  { number: 10, name: "يونس", nameEn: "Yunus", englishName: "Jonah", ayahCount: 109, juz: 11, revelationType: "Meccan", startPage: 208, endPage: 221 },
  { number: 11, name: "هود", nameEn: "Hud", englishName: "Hud", ayahCount: 123, juz: 11, revelationType: "Meccan", startPage: 221, endPage: 235 },
  { number: 12, name: "يوسف", nameEn: "Yusuf", englishName: "Joseph", ayahCount: 111, juz: 12, revelationType: "Meccan", startPage: 235, endPage: 248 },
  { number: 13, name: "الرعد", nameEn: "Ar-Rad", englishName: "The Thunder", ayahCount: 43, juz: 13, revelationType: "Medinan", startPage: 249, endPage: 255 },
  { number: 14, name: "إبراهيم", nameEn: "Ibrahim", englishName: "Abraham", ayahCount: 52, juz: 13, revelationType: "Meccan", startPage: 255, endPage: 261 },
  { number: 15, name: "الحجر", nameEn: "Al-Hijr", englishName: "The Rocky Tract", ayahCount: 99, juz: 14, revelationType: "Meccan", startPage: 262, endPage: 267 },
  { number: 16, name: "النحل", nameEn: "An-Nahl", englishName: "The Bee", ayahCount: 128, juz: 14, revelationType: "Meccan", startPage: 267, endPage: 281 },
  { number: 17, name: "الإسراء", nameEn: "Al-Isra", englishName: "The Night Journey", ayahCount: 111, juz: 15, revelationType: "Meccan", startPage: 282, endPage: 293 },
  { number: 18, name: "الكهف", nameEn: "Al-Kahf", englishName: "The Cave", ayahCount: 110, juz: 15, revelationType: "Meccan", startPage: 293, endPage: 304 },
  { number: 19, name: "مريم", nameEn: "Maryam", englishName: "Mary", ayahCount: 98, juz: 16, revelationType: "Meccan", startPage: 305, endPage: 312 },
  { number: 20, name: "طه", nameEn: "Ta-Ha", englishName: "Ta-Ha", ayahCount: 135, juz: 16, revelationType: "Meccan", startPage: 312, endPage: 321 },
  { number: 21, name: "الأنبياء", nameEn: "Al-Anbiya", englishName: "The Prophets", ayahCount: 112, juz: 17, revelationType: "Meccan", startPage: 322, endPage: 331 },
  { number: 22, name: "الحج", nameEn: "Al-Hajj", englishName: "The Pilgrimage", ayahCount: 78, juz: 17, revelationType: "Medinan", startPage: 332, endPage: 341 },
  { number: 23, name: "المؤمنون", nameEn: "Al-Muminun", englishName: "The Believers", ayahCount: 118, juz: 18, revelationType: "Meccan", startPage: 342, endPage: 349 },
  { number: 24, name: "النور", nameEn: "An-Nur", englishName: "The Light", ayahCount: 64, juz: 18, revelationType: "Medinan", startPage: 350, endPage: 359 },
  { number: 25, name: "الفرقان", nameEn: "Al-Furqan", englishName: "The Criterion", ayahCount: 77, juz: 18, revelationType: "Meccan", startPage: 359, endPage: 366 },
  { number: 26, name: "الشعراء", nameEn: "Ash-Shuara", englishName: "The Poets", ayahCount: 227, juz: 19, revelationType: "Meccan", startPage: 367, endPage: 376 },
  { number: 27, name: "النمل", nameEn: "An-Naml", englishName: "The Ant", ayahCount: 93, juz: 19, revelationType: "Meccan", startPage: 377, endPage: 385 },
  { number: 28, name: "القصص", nameEn: "Al-Qasas", englishName: "The Stories", ayahCount: 88, juz: 20, revelationType: "Meccan", startPage: 385, endPage: 395 },
  { number: 29, name: "العنكبوت", nameEn: "Al-Ankabut", englishName: "The Spider", ayahCount: 69, juz: 20, revelationType: "Meccan", startPage: 396, endPage: 403 },
  { number: 30, name: "الروم", nameEn: "Ar-Rum", englishName: "The Romans", ayahCount: 60, juz: 21, revelationType: "Meccan", startPage: 404, endPage: 410 },
  { number: 31, name: "لقمان", nameEn: "Luqman", englishName: "Luqman", ayahCount: 34, juz: 21, revelationType: "Meccan", startPage: 411, endPage: 414 },
  { number: 32, name: "السجدة", nameEn: "As-Sajdah", englishName: "The Prostration", ayahCount: 30, juz: 21, revelationType: "Meccan", startPage: 415, endPage: 417 },
  { number: 33, name: "الأحزاب", nameEn: "Al-Ahzab", englishName: "The Combined Forces", ayahCount: 73, juz: 21, revelationType: "Medinan", startPage: 418, endPage: 427 },
  { number: 34, name: "سبأ", nameEn: "Saba", englishName: "Sheba", ayahCount: 54, juz: 22, revelationType: "Meccan", startPage: 428, endPage: 433 },
  { number: 35, name: "فاطر", nameEn: "Fatir", englishName: "The Originator", ayahCount: 45, juz: 22, revelationType: "Meccan", startPage: 434, endPage: 439 },
  { number: 36, name: "يس", nameEn: "Ya-Sin", englishName: "Ya Sin", ayahCount: 83, juz: 22, revelationType: "Meccan", startPage: 440, endPage: 444 },
  { number: 37, name: "الصافات", nameEn: "As-Saffat", englishName: "Those Who Set The Ranks", ayahCount: 182, juz: 23, revelationType: "Meccan", startPage: 445, endPage: 451 },
  { number: 38, name: "ص", nameEn: "Sad", englishName: "The Letter Saad", ayahCount: 88, juz: 23, revelationType: "Meccan", startPage: 452, endPage: 457 },
  { number: 39, name: "الزمر", nameEn: "Az-Zumar", englishName: "The Troops", ayahCount: 75, juz: 23, revelationType: "Meccan", startPage: 458, endPage: 466 },
  { number: 40, name: "غافر", nameEn: "Ghafir", englishName: "The Forgiver", ayahCount: 85, juz: 24, revelationType: "Meccan", startPage: 467, endPage: 475 },
  { number: 41, name: "فصلت", nameEn: "Fussilat", englishName: "Explained In Detail", ayahCount: 54, juz: 24, revelationType: "Meccan", startPage: 476, endPage: 482 },
  { number: 42, name: "الشورى", nameEn: "Ash-Shuraa", englishName: "The Consultation", ayahCount: 53, juz: 25, revelationType: "Meccan", startPage: 483, endPage: 489 },
  { number: 43, name: "الزخرف", nameEn: "Az-Zukhruf", englishName: "The Ornaments of Gold", ayahCount: 89, juz: 25, revelationType: "Meccan", startPage: 489, endPage: 495 },
  { number: 44, name: "الدخان", nameEn: "Ad-Dukhan", englishName: "The Smoke", ayahCount: 59, juz: 25, revelationType: "Meccan", startPage: 496, endPage: 498 },
  { number: 45, name: "الجاثية", nameEn: "Al-Jathiyah", englishName: "The Crouching", ayahCount: 37, juz: 25, revelationType: "Meccan", startPage: 499, endPage: 501 },
  { number: 46, name: "الأحقاف", nameEn: "Al-Ahqaf", englishName: "The Wind-Curved Sandhills", ayahCount: 35, juz: 26, revelationType: "Meccan", startPage: 502, endPage: 505 },
  { number: 47, name: "محمد", nameEn: "Muhammad", englishName: "Muhammad", ayahCount: 38, juz: 26, revelationType: "Medinan", startPage: 506, endPage: 509 },
  { number: 48, name: "الفتح", nameEn: "Al-Fath", englishName: "The Victory", ayahCount: 29, juz: 26, revelationType: "Medinan", startPage: 510, endPage: 512 },
  { number: 49, name: "الحجرات", nameEn: "Al-Hujurat", englishName: "The Rooms", ayahCount: 18, juz: 26, revelationType: "Medinan", startPage: 513, endPage: 514 },
  { number: 50, name: "ق", nameEn: "Qaf", englishName: "The Letter Qaf", ayahCount: 45, juz: 26, revelationType: "Meccan", startPage: 515, endPage: 516 },
  { number: 51, name: "الذاريات", nameEn: "Adh-Dhariyat", englishName: "The Winnowing Winds", ayahCount: 60, juz: 26, revelationType: "Meccan", startPage: 517, endPage: 518 },
  { number: 52, name: "الطور", nameEn: "At-Tur", englishName: "The Mount", ayahCount: 49, juz: 27, revelationType: "Meccan", startPage: 519, endPage: 520 },
  { number: 53, name: "النجم", nameEn: "An-Najm", englishName: "The Star", ayahCount: 62, juz: 27, revelationType: "Meccan", startPage: 521, endPage: 522 },
  { number: 54, name: "القمر", nameEn: "Al-Qamar", englishName: "The Moon", ayahCount: 55, juz: 27, revelationType: "Meccan", startPage: 523, endPage: 525 },
  { number: 55, name: "الرحمن", nameEn: "Ar-Rahman", englishName: "The Beneficent", ayahCount: 78, juz: 27, revelationType: "Medinan", startPage: 526, endPage: 527 },
  { number: 56, name: "الواقعة", nameEn: "Al-Waqiah", englishName: "The Inevitable", ayahCount: 96, juz: 27, revelationType: "Meccan", startPage: 528, endPage: 530 },
  { number: 57, name: "الحديد", nameEn: "Al-Hadid", englishName: "The Iron", ayahCount: 29, juz: 27, revelationType: "Medinan", startPage: 531, endPage: 533 },
  { number: 58, name: "المجادلة", nameEn: "Al-Mujadila", englishName: "The Pleading Woman", ayahCount: 22, juz: 28, revelationType: "Medinan", startPage: 534, endPage: 535 },
  { number: 59, name: "الحشر", nameEn: "Al-Hashr", englishName: "The Exile", ayahCount: 24, juz: 28, revelationType: "Medinan", startPage: 536, endPage: 537 },
  { number: 60, name: "الممتحنة", nameEn: "Al-Mumtahanah", englishName: "She That Is To Be Examined", ayahCount: 13, juz: 28, revelationType: "Medinan", startPage: 538, endPage: 539 },
  { number: 61, name: "الصف", nameEn: "As-Saff", englishName: "The Ranks", ayahCount: 14, juz: 28, revelationType: "Medinan", startPage: 540, endPage: 540 },
  { number: 62, name: "الجمعة", nameEn: "Al-Jumuah", englishName: "The Congregation, Friday", ayahCount: 11, juz: 28, revelationType: "Medinan", startPage: 541, endPage: 541 },
  { number: 63, name: "المنافقون", nameEn: "Al-Munafiqun", englishName: "The Hypocrites", ayahCount: 11, juz: 28, revelationType: "Medinan", startPage: 542, endPage: 542 },
  { number: 64, name: "التغابن", nameEn: "At-Taghabun", englishName: "The Mutual Disillusion", ayahCount: 18, juz: 28, revelationType: "Medinan", startPage: 543, endPage: 543 },
  { number: 65, name: "الطلاق", nameEn: "At-Talaq", englishName: "The Divorce", ayahCount: 12, juz: 28, revelationType: "Medinan", startPage: 544, endPage: 544 },
  { number: 66, name: "التحريم", nameEn: "At-Tahrim", englishName: "The Prohibition", ayahCount: 12, juz: 28, revelationType: "Medinan", startPage: 545, endPage: 545 },
  { number: 67, name: "الملك", nameEn: "Al-Mulk", englishName: "The Sovereignty", ayahCount: 30, juz: 29, revelationType: "Meccan", startPage: 546, endPage: 547 },
  { number: 68, name: "القلم", nameEn: "Al-Qalam", englishName: "The Pen", ayahCount: 52, juz: 29, revelationType: "Meccan", startPage: 548, endPage: 549 },
  { number: 69, name: "الحاقة", nameEn: "Al-Haqqah", englishName: "The Reality", ayahCount: 52, juz: 29, revelationType: "Meccan", startPage: 550, endPage: 551 },
  { number: 70, name: "المعارج", nameEn: "Al-Maarij", englishName: "The Ascending Stairways", ayahCount: 44, juz: 29, revelationType: "Meccan", startPage: 552, endPage: 552 },
  { number: 71, name: "نوح", nameEn: "Nuh", englishName: "Noah", ayahCount: 28, juz: 29, revelationType: "Meccan", startPage: 553, endPage: 553 },
  { number: 72, name: "الجن", nameEn: "Al-Jinn", englishName: "The Jinn", ayahCount: 28, juz: 29, revelationType: "Meccan", startPage: 554, endPage: 554 },
  { number: 73, name: "المزمل", nameEn: "Al-Muzzammil", englishName: "The Enshrouded One", ayahCount: 20, juz: 29, revelationType: "Meccan", startPage: 555, endPage: 555 },
  { number: 74, name: "المدثر", nameEn: "Al-Muddaththir", englishName: "The Cloaked One", ayahCount: 56, juz: 29, revelationType: "Meccan", startPage: 556, endPage: 556 },
  { number: 75, name: "القيامة", nameEn: "Al-Qiyamah", englishName: "The Resurrection", ayahCount: 40, juz: 29, revelationType: "Meccan", startPage: 557, endPage: 557 },
  { number: 76, name: "الإنسان", nameEn: "Al-Insan", englishName: "The Man", ayahCount: 31, juz: 29, revelationType: "Medinan", startPage: 558, endPage: 558 },
  { number: 77, name: "المرسلات", nameEn: "Al-Mursalat", englishName: "The Emissaries", ayahCount: 50, juz: 29, revelationType: "Meccan", startPage: 559, endPage: 559 },
  { number: 78, name: "النبأ", nameEn: "An-Naba", englishName: "The Tidings", ayahCount: 40, juz: 30, revelationType: "Meccan", startPage: 562, endPage: 562 },
  { number: 79, name: "النازعات", nameEn: "An-Naziat", englishName: "Those Who Drag Forth", ayahCount: 46, juz: 30, revelationType: "Meccan", startPage: 563, endPage: 563 },
  { number: 80, name: "عبس", nameEn: "Abasa", englishName: "He Frowned", ayahCount: 42, juz: 30, revelationType: "Meccan", startPage: 564, endPage: 564 },
  { number: 81, name: "التكوير", nameEn: "At-Takwir", englishName: "The Overthrowing", ayahCount: 29, juz: 30, revelationType: "Meccan", startPage: 565, endPage: 565 },
  { number: 82, name: "الانفطار", nameEn: "Al-Infitar", englishName: "The Cleaving", ayahCount: 19, juz: 30, revelationType: "Meccan", startPage: 566, endPage: 566 },
  { number: 83, name: "المطففين", nameEn: "Al-Mutaffifin", englishName: "The Defrauding", ayahCount: 36, juz: 30, revelationType: "Meccan", startPage: 567, endPage: 568 },
  { number: 84, name: "الانشقاق", nameEn: "Al-Inshiqaq", englishName: "The Sundering", ayahCount: 25, juz: 30, revelationType: "Meccan", startPage: 569, endPage: 569 },
  { number: 85, name: "البروج", nameEn: "Al-Buruj", englishName: "The Mansions of the Stars", ayahCount: 22, juz: 30, revelationType: "Meccan", startPage: 570, endPage: 570 },
  { number: 86, name: "الطارق", nameEn: "At-Tariq", englishName: "The Morning Star", ayahCount: 17, juz: 30, revelationType: "Meccan", startPage: 571, endPage: 571 },
  { number: 87, name: "الأعلى", nameEn: "Al-Ala", englishName: "The Most High", ayahCount: 19, juz: 30, revelationType: "Meccan", startPage: 572, endPage: 572 },
  { number: 88, name: "الغاشية", nameEn: "Al-Ghashiyah", englishName: "The Overwhelming", ayahCount: 26, juz: 30, revelationType: "Meccan", startPage: 573, endPage: 573 },
  { number: 89, name: "الفجر", nameEn: "Al-Fajr", englishName: "The Dawn", ayahCount: 30, juz: 30, revelationType: "Meccan", startPage: 574, endPage: 574 },
  { number: 90, name: "البلد", nameEn: "Al-Balad", englishName: "The City", ayahCount: 20, juz: 30, revelationType: "Meccan", startPage: 575, endPage: 575 },
  { number: 91, name: "الشمس", nameEn: "Ash-Shams", englishName: "The Sun", ayahCount: 15, juz: 30, revelationType: "Meccan", startPage: 576, endPage: 576 },
  { number: 92, name: "الليل", nameEn: "Al-Lail", englishName: "The Night", ayahCount: 21, juz: 30, revelationType: "Meccan", startPage: 577, endPage: 577 },
  { number: 93, name: "الضحى", nameEn: "Ad-Duha", englishName: "The Morning Hours", ayahCount: 11, juz: 30, revelationType: "Meccan", startPage: 578, endPage: 578 },
  { number: 94, name: "الشرح", nameEn: "Ash-Sharh", englishName: "The Relief", ayahCount: 8, juz: 30, revelationType: "Meccan", startPage: 578, endPage: 578 },
  { number: 95, name: "التين", nameEn: "At-Tin", englishName: "The Fig", ayahCount: 8, juz: 30, revelationType: "Meccan", startPage: 579, endPage: 579 },
  { number: 96, name: "العلق", nameEn: "Al-Alaq", englishName: "The Clot", ayahCount: 19, juz: 30, revelationType: "Meccan", startPage: 579, endPage: 580 },
  { number: 97, name: "القدر", nameEn: "Al-Qadr", englishName: "The Power", ayahCount: 5, juz: 30, revelationType: "Meccan", startPage: 580, endPage: 580 },
  { number: 98, name: "البينة", nameEn: "Al-Bayyinah", englishName: "The Clear Proof", ayahCount: 8, juz: 30, revelationType: "Medinan", startPage: 581, endPage: 581 },
  { number: 99, name: "الزلزلة", nameEn: "Az-Zalzalah", englishName: "The Earthquake", ayahCount: 8, juz: 30, revelationType: "Medinan", startPage: 581, endPage: 581 },
  { number: 100, name: "العاديات", nameEn: "Al-Adiyat", englishName: "The Courser", ayahCount: 11, juz: 30, revelationType: "Meccan", startPage: 582, endPage: 582 },
  { number: 101, name: "القارعة", nameEn: "Al-Qariah", englishName: "The Calamity", ayahCount: 11, juz: 30, revelationType: "Meccan", startPage: 582, endPage: 582 },
  { number: 102, name: "التكاثر", nameEn: "At-Takathur", englishName: "The Rivalry in World Increase", ayahCount: 8, juz: 30, revelationType: "Meccan", startPage: 583, endPage: 583 },
  { number: 103, name: "العصر", nameEn: "Al-Asr", englishName: "The Declining Day", ayahCount: 3, juz: 30, revelationType: "Meccan", startPage: 583, endPage: 583 },
  { number: 104, name: "الهمزة", nameEn: "Al-Humazah", englishName: "The Traducer", ayahCount: 9, juz: 30, revelationType: "Meccan", startPage: 584, endPage: 584 },
  { number: 105, name: "الفيل", nameEn: "Al-Fil", englishName: "The Elephant", ayahCount: 5, juz: 30, revelationType: "Meccan", startPage: 584, endPage: 584 },
  { number: 106, name: "قريش", nameEn: "Quraysh", englishName: "Quraysh", ayahCount: 4, juz: 30, revelationType: "Meccan", startPage: 585, endPage: 585 },
  { number: 107, name: "الماعون", nameEn: "Al-Maun", englishName: "The Small Kindnesses", ayahCount: 7, juz: 30, revelationType: "Meccan", startPage: 585, endPage: 585 },
  { number: 108, name: "الكوثر", nameEn: "Al-Kawthar", englishName: "The Abundance", ayahCount: 3, juz: 30, revelationType: "Meccan", startPage: 586, endPage: 586 },
  { number: 109, name: "الكافرون", nameEn: "Al-Kafirun", englishName: "The Disbelievers", ayahCount: 6, juz: 30, revelationType: "Meccan", startPage: 586, endPage: 586 },
  { number: 110, name: "النصر", nameEn: "An-Nasr", englishName: "The Divine Support", ayahCount: 3, juz: 30, revelationType: "Medinan", startPage: 587, endPage: 587 },
  { number: 111, name: "المسد", nameEn: "Al-Masad", englishName: "The Palm Fiber", ayahCount: 5, juz: 30, revelationType: "Meccan", startPage: 587, endPage: 587 },
  { number: 112, name: "الإخلاص", nameEn: "Al-Ikhlas", englishName: "The Sincerity", ayahCount: 4, juz: 30, revelationType: "Meccan", startPage: 587, endPage: 587 },
  { number: 113, name: "الفلق", nameEn: "Al-Falaq", englishName: "The Daybreak", ayahCount: 5, juz: 30, revelationType: "Meccan", startPage: 588, endPage: 588 },
  { number: 114, name: "الناس", nameEn: "An-Nas", englishName: "Mankind", ayahCount: 6, juz: 30, revelationType: "Meccan", startPage: 588, endPage: 588 },
];

/// Get surahs from Yusuf (12) to the end (114) - this is the user's memorization range
export const MEMORIZATION_SURAHS = SURAHS.filter(s => s.number >= 12);

/// Juz Amma (Juz 30) surahs: starts at Surah 78 (An-Naba)
export const JUZ_AMMA_SURAHS = SURAHS.filter(s => s.juz === 30);

/// Helper to group surahs by juz
export function groupByJuz(surahs: SurahInfo[]): Record<number, SurahInfo[]> {
  const groups: Record<number, SurahInfo[]> = {};
  for (const s of surahs) {
    if (!groups[s.juz]) groups[s.juz] = [];
    groups[s.juz].push(s);
  }
  return groups;
}

export const JUZ_NAMES: Record<number, string> = {
  1: "آلم",
  2: "سيقول السفهاء",
  3: "تلك الرسل",
  4: "لن تنالوا البر",
  5: "والمحصنات",
  6: "لا يحب الله",
  7: "وإذا سمعوا",
  8: "ولو أننا نزلنا",
  9: "قال الملأ",
  10: "واعلموا",
  11: "يعتذرون",
  12: "وما من دابة",
  13: "وما أبرئ",
  14: "ربما",
  15: "سبحان الذي",
  16: "قال ألم",
  17: "اقترب للناس",
  18: "قد أفلح",
  19: "وقال الذين",
  20: "أمن خلق",
  21: "اتلو ما أوحي",
  22: "ومن يقنت",
  23: "وما لي",
  24: "فمن أظلم",
  25: "إليه يرد",
  26: "حم",
  27: "قال فما خطبكم",
  28: "قد سمع الله",
  29: "تبارك الذي",
  30: "عمّ",
};
