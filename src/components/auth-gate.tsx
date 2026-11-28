"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, ShieldCheck, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { hashPin, verifyPin } from "@/lib/auth";
import { getUser, createUser, updateUser, settingsApi } from "@/lib/firestore-data";

// Play login sound if configured
async function playLoginSound() {
  try {
    const settings = await settingsApi.getAll();
    if (settings.login_sound_enabled !== "true") return;
    const localSound = localStorage.getItem("hayaati_login_sound");
    const url = settings.login_sound_url || localSound;
    if (!url) return;
    const audio = new Audio(url);
    audio.volume = 0.5;
    audio.play().catch(() => {/* ignore autoplay errors */});
  } catch {/* ignore */}
}

export function AuthGate({ onAuthed }: { onAuthed: () => void }) {
  const [hasAccount, setHasAccount] = useState<boolean | null>(null);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getUser()
      .then(u => setHasAccount(!!u))
      .catch(() => setHasAccount(false));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pin.length < 4) {
      toast.error("الرمز يجب أن يكون 4 أرقام على الأقل");
      return;
    }
    setLoading(true);
    try {
      // Test Firebase connection first
      const { getFirebase } = await import("@/lib/firebase");
      try {
        getFirebase();
      } catch (fbErr: any) {
        toast.error("⚠️ Firebase غير مُعد بشكل صحيح. تحقق من ملف .env.local ومفاتيح Firebase");
        setLoading(false);
        return;
      }

      if (hasAccount) {
        // Login mode
        const user = await getUser();
        if (!user) {
          toast.error("لا يوجد حساب. أعد تحميل الصفحة لإنشاء حساب جديد");
          setLoading(false);
          return;
        }
        if (!verifyPin(pin, user.pinHash)) {
          toast.error("الرمز غير صحيح");
          setLoading(false);
          return;
        }
        toast.success("أهلاً بك من جديد");
      } else {
        // Setup mode - create new account
        if (pin !== confirmPin) {
          toast.error("الرمزان غير متطابقين");
          setLoading(false);
          return;
        }
        // Hash the PIN (this is the step that was failing before with Node.js crypto)
        let pinHash: string;
        try {
          pinHash = hashPin(pin);
        } catch (hashErr: any) {
          toast.error("⚠️ خطأ في تشفير الرمز: " + (hashErr.message || "خطأ غير معروف"));
          setLoading(false);
          return;
        }
        await createUser({ pinHash });
        toast.success("تم إنشاء الحساب بنجاح");
      }
      playLoginSound();
      setTimeout(() => onAuthed(), 400);
    } catch (err: any) {
      console.error("Auth error:", err);
      const msg = err?.message || "خطأ غير معروف";
      toast.error(msg, { duration: 8000 });
      setLoading(false);
    }
  }

  if (hasAccount === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-amber-50 to-emerald-100 dark:from-emerald-950 dark:via-emerald-900 dark:to-stone-900 p-4 relative overflow-hidden">
      {/* Animated background blobs */}
      <motion.div
        className="absolute top-1/4 right-1/4 w-96 h-96 rounded-full bg-emerald-400/20 blur-3xl"
        animate={{ scale: [1, 1.2, 1], x: [0, 30, 0], y: [0, -20, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-1/4 left-1/4 w-80 h-80 rounded-full bg-amber-400/20 blur-3xl"
        animate={{ scale: [1, 1.3, 1], x: [0, -30, 0], y: [0, 30, 0] }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center relative z-10"
      >
        {/* Left: Profile image with effects */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="hidden lg:flex flex-col items-center justify-center"
        >
          <div className="relative">
            <motion.div
              className="absolute -inset-4 rounded-full"
              style={{ background: "conic-gradient(from 0deg, #0d9488, #ca8a04, #0d9488, #65a30d, #0d9488)" }}
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
            />
            <div className="absolute -inset-8 rounded-full bg-emerald-500/20 blur-2xl animate-pulse" />
            <motion.div
              className="relative w-72 h-72 rounded-full overflow-hidden border-4 border-background shadow-2xl"
              whileHover={{ scale: 1.05 }}
              transition={{ type: "spring", stiffness: 200 }}
            >
              <img src="profile.png" alt="صاحب المنصة" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-tr from-emerald-900/30 via-transparent to-amber-500/20" />
            </motion.div>
            <motion.div
              className="absolute -top-2 -right-2 bg-card rounded-2xl p-3 shadow-xl border border-emerald-200 dark:border-emerald-800"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            >
              <Sparkles className="w-6 h-6 text-amber-500" />
            </motion.div>
            <motion.div
              className="absolute -bottom-2 -left-2 bg-card rounded-2xl p-3 shadow-xl border border-emerald-200 dark:border-emerald-800"
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
            >
              <ShieldCheck className="w-6 h-6 text-emerald-600" />
            </motion.div>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mt-8 text-center"
          >
            <h2 className="text-2xl font-bold bg-gradient-to-r from-emerald-700 to-amber-600 bg-clip-text text-transparent">
              منصة حياتي
            </h2>
            <p className="text-muted-foreground mt-2 text-sm max-w-xs">
              رحلتك نحو إدارة متكاملة لشؤونك المالية والروحية والجسدية
            </p>
          </motion.div>
        </motion.div>

        {/* Right: Auth form */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="bg-card/80 backdrop-blur-xl border border-primary/20 rounded-3xl p-8 shadow-2xl">
            <div className="lg:hidden text-center mb-6">
              <div className="relative inline-block">
                <motion.div
                  className="absolute -inset-2 rounded-full"
                  style={{ background: "conic-gradient(from 0deg, #0d9488, #ca8a04, #0d9488, #65a30d, #0d9488)" }}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                />
                <div className="relative w-24 h-24 rounded-full overflow-hidden border-4 border-background">
                  <img src="profile.png" alt="profile" className="w-full h-full object-cover" />
                </div>
              </div>
            </div>
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 mb-4 shadow-lg shadow-emerald-500/30 lg:hidden">
                <ShieldCheck className="w-7 h-7 text-white" />
              </div>
              <h1 className="text-3xl font-bold text-foreground">أهلاً بك</h1>
              <p className="text-muted-foreground mt-2 text-sm">
                {hasAccount ? "أدخل رمزك السري للوصول إلى منصتك" : "أنشئ رمزًا سريًا لبدء رحلتك"}
              </p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-foreground">
                  {hasAccount ? "الرمز السري" : "الرمز السري (4-8 أرقام)"}
                </label>
                <div className="relative">
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    type="password"
                    inputMode="numeric"
                    value={pin}
                    onChange={e => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                    placeholder="••••"
                    className="text-center text-2xl tracking-[0.5em] pr-12 py-6 font-mono"
                    autoFocus
                    dir="ltr"
                  />
                </div>
              </div>
              <AnimatePresence>
                {!hasAccount && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <label className="block text-sm font-medium mb-2 text-foreground">تأكيد الرمز السري</label>
                    <div className="relative">
                      <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input
                        type="password"
                        inputMode="numeric"
                        value={confirmPin}
                        onChange={e => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                        placeholder="••••"
                        className="text-center text-2xl tracking-[0.5em] pr-12 py-6 font-mono"
                        dir="ltr"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <Button
                type="submit"
                disabled={loading}
                className="w-full py-6 text-lg font-semibold bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 shadow-lg shadow-emerald-500/30"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin ml-2" /> : null}
                {hasAccount ? "دخول" : "إنشاء الحساب"}
              </Button>
            </form>
            <div className="mt-6 text-center">
              <p className="text-xs text-muted-foreground">
                🔒 بياناتك محفوظة على Firebase Firestore بشكل آمن
              </p>
            </div>
            {!hasAccount && (
              <div className="mt-4 p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl text-sm text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <p className="font-semibold mb-1">مرحباً بك في منصتك الشخصية</p>
                <p className="text-xs leading-relaxed">
                  ستتمكن من إدارة إيراداتك ومصروفاتك، التنبيهات عبر واتساب، متابعة حفظ القرآن الكريم، وتتبع تمارينك الرياضية - كل ذلك في مكان واحد آمن.
                </p>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

