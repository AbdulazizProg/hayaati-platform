# منصة حياتي - إدارة شخصية متكاملة

منصة عربية متكاملة لإدارة الإيرادات والمصروفات، التنبيهات، حفظ القرآن الكريم، التمارين الرياضية، وخزنة آمنة للحسابات.

## المميزات

- **لوحة تحكم شاملة** - ملخص مالي يومي + مدفوعات قادمة + تتبع الميزانية
- **إدارة الإيرادات** - راتب + أعمال خاصة مع تتبع التسليم والاستلام والمديونيات
- **إدارة المصروفات** - فئات مخصصة + تكرار شهري/سنوي + تنبيهات قبل الاستحقاق
- **دعم تعدد العملات** - كل إيراد/مصروف يحدد عملته (ريال سعودي، جنيه مصري، دولار...)
- **مركز التنبيهات** - إشعارات داخل التطبيق + تكامل واتساب (قابل للتفعيل)
- **القرآن الكريم** - جدول حفظ أسبوعي ذكي + تتبع السور من يوسف إلى الناس
- **التمارين الرياضية** - جدول 3 أيام أسبوعي + فيديوهات مخصصة
- **التحليلات** - رسوم بيانية واتجاهات شهرية
- **التقارير** - تصدير PDF و Word بدعم عربي كامل
- **الخزنة الآمنة** - حفظ كلمات المرور والحسابات البنكية برمز إضافي
- **صوت الدخول** - ملف MP3 يُشغّل عند الدخول (رفع من الجهاز أو رابط)

## التقنيات

- **Frontend**: Next.js 16 + TypeScript + Tailwind CSS 4 + shadcn/ui
- **Backend**: Firebase Firestore (مباشر من المتصفح)
- **الخطوط**: Cairo + Tajawal + Amiri (للقرآن)
- **النشر**: GitHub Pages (Static Export)

## الإعداد السريع

### 1) إنشاء مشروع Firebase

1. اذهب إلى https://console.firebase.google.com
2. اضغط **"Add project"** وأعطه اسمًا (مثلاً `hayaati-platform`)
3. اتبع الخطوات (يمكن تعطيل Google Analytics)
4. بعد إنشاء المشروع، اضغط أيقونة **`</>`** (Web) لإضافة تطبيق ويب
5. أعط التطبيق اسمًا (مثلاً `hayaati-web`) وسجّله
6. **انسخ الإعدادات** التي تظهر (apiKey, authDomain, projectId, ...) - ستحتاجها في الخطوة التالية

### 2) تفعيل Firestore

1. في لوحة Firebase، اذهب إلى **Firestore Database** من القائمة الجانبية
2. اضغط **"Create database"**
3. اختر **"Start in production mode"** (الأنسب للأمان)
4. اختر أقرب منطقة جغرافيًا (مثلاً `eur3` لأوروبا أو `us-central` لأمريكا)

### 3) ضبط قواعد الأمان (مهم!)

في صفحة Firestore Database → تبويب **Rules**، استبدل المحتوى بالتالي:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow read/write only for the single-user "me" document
    // WARNING: This is for personal single-user use only.
    // For multi-user, integrate Firebase Authentication.
    match /users/{userId} {
      allow read, write: if true;
      
      match /{document=**} {
        allow read, write: if true;
      }
    }
  }
}
```

> **تنبيه أمني**: هذه القواعد تسمح لأي شخص يعرف projectId بالوصول لقاعدة بياناتك. للتطبيق الشخصي فقط. إذا أردت أمانًا أعلى، فعّل Firebase Authentication وغيّر القواعد لـ `allow read, write: if request.auth != null;`.

### 4) ضبط متغيرات البيئة

```bash
cp .env.local.example .env.local
```

افتح `.env.local` واملأ القيم من إعدادات Firebase (التي نسختها في الخطوة 1.6):

```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=hayaati-platform.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=hayaati-platform
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=hayaati-platform.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=1234567890
NEXT_PUBLIC_FIREBASE_APP_ID=1:1234567890:web:abc123def456
```

### 5) التشغيل محليًا

```bash
bun install
bun run dev
```

افتح http://localhost:3000 — أنشئ رمزك السري وابدأ الاستخدام.

## النشر على GitHub Pages

### 1) ارفع الكود إلى GitHub

```bash
git init
git add .
git commit -m "Initial commit: Hayaati platform with Firebase"
git branch -M main
git remote add origin https://github.com/<USERNAME>/hayaati-platform.git
git push -u origin main
```

> استبدل `<USERNAME>` باسم حسابك في GitHub. اسم الـ repo يجب أن يكون `hayaati-platform` (أو حدّث `repoName` في `next.config.ts`).

### 2) فعّل GitHub Pages

1. اذهب إلى repository على GitHub
2. **Settings** → **Pages** (من القائمة الجانبية)
3. تحت **"Build and deployment"**:
   - **Source**: GitHub Actions
4. أنشئ ملف `.github/workflows/deploy.yml` بالمحتوى التالي:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
      - name: Setup Bun
        uses: oven-sh/setup-bun@v1
      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: '20'
      - name: Install dependencies
        run: bun install
      - name: Create .env.local
        run: |
          echo "NEXT_PUBLIC_FIREBASE_API_KEY=${{ secrets.FIREBASE_API_KEY }}" > .env.local
          echo "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=${{ secrets.FIREBASE_AUTH_DOMAIN }}" >> .env.local
          echo "NEXT_PUBLIC_FIREBASE_PROJECT_ID=${{ secrets.FIREBASE_PROJECT_ID }}" >> .env.local
          echo "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=${{ secrets.FIREBASE_STORAGE_BUCKET }}" >> .env.local
          echo "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=${{ secrets.FIREBASE_MESSAGING_SENDER_ID }}" >> .env.local
          echo "NEXT_PUBLIC_FIREBASE_APP_ID=${{ secrets.FIREBASE_APP_ID }}" >> .env.local
      - name: Build
        run: bun run build
        env:
          GITHUB_REPOSITORY_NAME: ${{ github.event.repository.name }}
      - name: Setup Pages
        uses: actions/configure-pages@v4
      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: ./out
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

### 3) أضف Firebase Secrets إلى GitHub

في GitHub → repository → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**، أضف 6 أسرار:

- `FIREBASE_API_KEY`
- `FIREBASE_AUTH_DOMAIN`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_STORAGE_BUCKET`
- `FIREBASE_MESSAGING_SENDER_ID`
- `FIREBASE_APP_ID`

القيم هي نفسها من ملف `.env.local`.

### 4) ارفع التغييرات وشاهد النشر

```bash
git add .github/
git commit -m "Add GitHub Pages deployment workflow"
git push
```

اذهب إلى تبويب **Actions** في repository لمتابعة عملية النشر. عند الانتهاء، ستجد رابط موقعك في **Settings** → **Pages** (مثلاً `https://<USERNAME>.github.io/hayaati-platform/`).

## ملاحظات أمنية مهمة

1. **Firebase Firestore Rules**: كما هو موضح أعلاه، القواعد الافتراضية تسمح بالوصول لأي شخص يعرف projectId. للحماية الكاملة، استخدم Firebase Authentication.

2. **رمز الدخول (PIN)**: مشفّر بـ PBKDF2 (10000 تكرار) قبل تخزينه في Firestore. حتى لو سُرقت قاعدة البيانات، لا يمكن استرجاع الرمز الأصلي.

3. **الخزنة الآمنة**: محمية برمز إضافي منفصل (vaultPinHash). كلمات المرور تُخزن كـ JSON نصي في Firestore - لتحسين الأمان يمكن تشفيرها بـ AES قبل التخزين (يتطلب مكتبة إضافية).

4. **بياناتك**: تُخزَّن بالكامل في Firebase Firestore الذي تملكه أنت. لا يوجد خادم وسيط.

## هيكل المشروع

```
├── public/              # صور ثابتة (profile.png, logo.svg)
├── src/
│   ├── app/             # صفحات Next.js
│   │   ├── layout.tsx   # الإعداد العام (RTL, خطوط عربية)
│   │   ├── page.tsx     # الصفحة الرئيسية (auth gate + app shell)
│   │   └── globals.css  # الأنماط العامة
│   ├── components/
│   │   ├── ui/          # مكتبة shadcn/ui
│   │   ├── sections/    # الأقسام التسعة
│   │   ├── auth-gate.tsx
│   │   ├── app-shell.tsx
│   │   └── categories-manager.tsx
│   └── lib/
│       ├── firebase.ts       # تهيئة Firebase
│       ├── firestore-data.ts # طبقة البيانات (بدل API routes)
│       ├── auth.ts           # تشفير PIN
│       ├── helpers.ts        # دوال مساعدة
│       └── quran-data.ts     # بيانات سور القرآن
├── .env.local.example   # نموذج متغيرات البيئة
├── next.config.ts       # إعداد static export + GitHub Pages basePath
└── package.json
```

## الترخيص

هذا المشروع للاستخدام الشخصي. يمكنك تعديله وتوزيعه بحرية.
