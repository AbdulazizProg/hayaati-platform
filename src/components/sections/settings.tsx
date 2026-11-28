"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Settings as SettingsIcon, User, Phone, Lock, DollarSign,
  MessageCircle, Shield, Save, LogOut, AlertTriangle, Info, Trash2,
  Volume2, Music, Upload, Play, Square, Bell, BellOff, CheckCircle2,
} from "lucide-react";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CURRENCIES } from "@/lib/helpers";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  getUser, updateUser, settingsApi,
  incomesApi, expensesApi, notificationsApi, quranApi, quranScheduleApi,
  exercisesApi, exercisePlanApi, vaultApi, categoriesApi,
} from "@/lib/firestore-data";
import { hashPin, verifyPin } from "@/lib/auth";

export function SettingsSection({ onLogout }: { onLogout: () => void }) {
  const [user, setUser] = useState<any>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pinDialog, setPinDialog] = useState(false);
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  // Reset PIN (emergency) state
  const [resetDialog, setResetDialog] = useState(false);
  const [resetNewPin, setResetNewPin] = useState("");
  const [resetConfirmPin, setResetConfirmPin] = useState("");
  const [resetting, setResetting] = useState(false);

  // Wipe all data state
  const [wipeDialog, setWipeDialog] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<"default" | "granted" | "denied" | "unsupported">("default");
  const [wipeConfirmText, setWipeConfirmText] = useState("");
  const [wiping, setWiping] = useState(false);

  const load = useCallback(async () => {
    try {
      const [u, settingsMap] = await Promise.all([getUser(), settingsApi.getAll()]);
      setUser(u ? {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        currency: u.currency,
        monthlyBudget: u.monthlyBudget,
      } : null);
      setSettings(settingsMap || {});
    } catch (e: any) {
      toast.error("تعذّر تحميل الإعدادات");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Check browser notification permission on mount
  useEffect(() => {
    import("@/lib/notification-utils").then(({ getNotificationPermission }) => {
      setNotificationPermission(getNotificationPermission());
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateUser({
        name: user.name,
        email: user.email,
        phone: user.phone,
        currency: user.currency,
        monthlyBudget: parseFloat(user.monthlyBudget) || 0,
      });
      // Save each setting key
      for (const [key, value] of Object.entries(settings)) {
        await settingsApi.set(key, value);
      }
      toast.success("تم حفظ الإعدادات");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const changePin = async () => {
    if (newPin.length < 4) {
      toast.error("الرمز الجديد قصير جدًا");
      return;
    }
    if (newPin !== confirmPin) {
      toast.error("الرمز الجديد غير متطابق");
      return;
    }
    try {
      const u = await getUser();
      if (!u) throw new Error("لا يوجد مستخدم");
      if (!verifyPin(currentPin, u.pinHash)) {
        throw new Error("الرمز الحالي غير صحيح");
      }
      await updateUser({ pinHash: hashPin(newPin) });
      toast.success("تم تغيير الرمز بنجاح");
      setPinDialog(false);
      setCurrentPin(""); setNewPin(""); setConfirmPin("");
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleResetPin = async () => {
    if (resetNewPin.length < 4) {
      toast.error("الرمز الجديد يجب أن يكون 4 أرقام على الأقل");
      return;
    }
    if (resetNewPin !== resetConfirmPin) {
      toast.error("الرمزان غير متطابقين");
      return;
    }
    setResetting(true);
    try {
      await updateUser({ pinHash: hashPin(resetNewPin) });
      toast.success("تم إعادة ضبط الرمز السري بنجاح ✨");
      setResetDialog(false);
      setResetNewPin(""); setResetConfirmPin("");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setResetting(false);
    }
  };

  const handleWipeAll = async () => {
    if (wipeConfirmText !== "حذف") {
      toast.error("اكتب كلمة 'حذف' للتأكيد");
      return;
    }
    setWiping(true);
    try {
      // Clear all collections via list+remove or clearAll
      await Promise.all([
        quranApi.clearAll(),
        quranScheduleApi.clearAll(),
        exercisePlanApi.clearAll(),
      ]);
      const [incomes, expenses, notifications, exercises, vaultEntries, incomeCats, expenseCats] = await Promise.all([
        incomesApi.list(),
        expensesApi.list(),
        notificationsApi.list(),
        exercisesApi.list(),
        vaultApi.list(),
        categoriesApi.list("income"),
        categoriesApi.list("expense"),
      ]);
      await Promise.all([
        ...incomes.map(i => incomesApi.remove(i.id)),
        ...expenses.map(e => expensesApi.remove(e.id)),
        ...notifications.map(n => notificationsApi.remove(n.id)),
        ...exercises.map(e => exercisesApi.remove(e.id)),
        ...vaultEntries.map(v => vaultApi.remove(v.id)),
        ...incomeCats.map(c => categoriesApi.remove("income", c.id)),
        ...expenseCats.map(c => categoriesApi.remove("expense", c.id)),
      ]);
      toast.success("تم حذف جميع البيانات");
      // Reload page after short delay
      setTimeout(() => {
        sessionStorage.removeItem("hayaati_authed");
        window.location.href = "/";
      }, 1000);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setWiping(false);
    }
  };

  if (loading || !user) {
    return <div className="h-32 bg-muted rounded animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <SettingsIcon className="w-8 h-8 text-muted-foreground" />
          الإعدادات
        </h1>
        <p className="text-muted-foreground mt-1">
          إدارة حسابك وأمانك وربط واتساب
        </p>
      </div>

      {/* Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            الملف الشخصي
          </CardTitle>
          <CardDescription>معلوماتك الأساسية وصورتك الشخصية</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Profile image with effects */}
          <div className="flex flex-col sm:flex-row items-center gap-5 p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-amber-50 dark:from-emerald-950/30 dark:to-amber-950/30 border border-emerald-200 dark:border-emerald-800">
            <div className="relative group shrink-0">
              {/* Rotating gradient ring */}
              <motion.div
                className="absolute -inset-1.5 rounded-full opacity-70 group-hover:opacity-100 transition-opacity duration-500"
                style={{ background: "conic-gradient(from 0deg, #0d9488, #ca8a04, #0d9488, #65a30d, #0d9488)" }}
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
              />
              <div className="relative w-24 h-24 rounded-full overflow-hidden border-4 border-background shadow-xl">
                <img src="profile.png" alt="profile" className="w-full h-full object-cover" />
              </div>
              {/* Verified badge */}
              <div className="absolute -bottom-1 -left-1 bg-emerald-500 rounded-full p-1.5 border-2 border-background shadow-lg">
                <Shield className="w-3 h-3 text-white" />
              </div>
            </div>
            <div className="text-center sm:text-right flex-1">
              <h3 className="text-xl font-bold text-foreground">{user.name || "صاحب الحساب"}</h3>
              <p className="text-sm text-muted-foreground mt-1">{user.email}</p>
              {user.phone && (
                <p className="text-xs text-muted-foreground mt-1" dir="ltr">{user.phone}</p>
              )}
              <Badge className="mt-2 bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border-0">
                <Shield className="w-3 h-3 ml-1" />
                حساب موثّق
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">الاسم</Label>
              <Input
                id="name"
                value={user.name || ""}
                onChange={e => setUser({ ...user, name: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="email">البريد الإلكتروني</Label>
              <Input
                id="email"
                type="email"
                value={user.email || ""}
                onChange={e => setUser({ ...user, email: e.target.value })}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Currency & Budget */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-600" />
            العملة والميزانية
          </CardTitle>
          <CardDescription>اختر عملتك وحدد ميزانيتك الشهرية</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>العملة</Label>
            <Select value={user.currency} onValueChange={v => setUser({ ...user, currency: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(CURRENCIES).map(([code, c]) => (
                  <SelectItem key={code} value={code}>
                    {c.ar} ({c.symbol})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="budget">الميزانية الشهرية</Label>
            <Input
              id="budget"
              type="number"
              step="0.01"
              value={user.monthlyBudget || ""}
              onChange={e => setUser({ ...user, monthlyBudget: e.target.value })}
              placeholder="0"
            />
            <p className="text-xs text-muted-foreground mt-1">اتركها 0 لتعطيل تنبيهات الميزانية</p>
          </div>
        </CardContent>
      </Card>

      {/* Login sound */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Music className="w-5 h-5 text-purple-600" />
            صوت الدخول
          </CardTitle>
          <CardDescription>ملف MP3 يُشغّل تلقائيًا عند تسجيل الدخول بنجاح</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>رابط ملف MP3</Label>
            <Input
              type="url"
              dir="ltr"
              value={settings.login_sound_url || ""}
              onChange={e => setSettings({ ...settings, login_sound_url: e.target.value })}
              placeholder="https://example.com/welcome.mp3"
              className="text-left font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground mt-1">الصق رابط ملف MP3 مستضاف على الإنترنت</p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">أو</span>
            <div className="flex-1 border-t border-dashed border-border" />
          </div>

          <div>
            <Label>رفع ملف MP3 من جهازك</Label>
            <div className="flex gap-2 mt-1">
              <input
                type="file"
                accept="audio/mpeg,audio/mp3,audio/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 2 * 1024 * 1024) {
                    toast.error("الملف كبير جدًا (الحد الأقصى 2MB)");
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = () => {
                    const base64 = reader.result as string;
                    // Store in localStorage (not Firestore due to size limits)
                    localStorage.setItem("hayaati_login_sound", base64);
                    toast.success("تم حفظ ملف الصوت");
                  };
                  reader.readAsDataURL(file);
                }}
                className="hidden"
                id="sound-file-input"
              />
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => document.getElementById("sound-file-input")?.click()}
              >
                <Upload className="w-4 h-4 ml-2" />
                اختيار ملف MP3
              </Button>
              {localStorage.getItem("hayaati_login_sound") && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    localStorage.removeItem("hayaati_login_sound");
                    toast.success("تم حذف ملف الصوت المحلي");
                  }}
                  className="text-red-500"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              يُحفظ محليًا في المتصفح (حتى 2MB). ملفك من الإنترنت أو من الجهاز سيُشغّل عند الدخول.
            </p>
          </div>

          {/* Test sound */}
          <div className="flex items-center gap-2 p-3 rounded-lg bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800">
            <Volume2 className="w-4 h-4 text-purple-600" />
            <span className="text-sm flex-1">جرّب الصوت الحالي</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                const url = settings.login_sound_url || localStorage.getItem("hayaati_login_sound");
                if (!url) {
                  toast.error("لم يتم ضبط صوت بعد");
                  return;
                }
                const audio = new Audio(url);
                audio.play().catch(() => toast.error("تعذّر تشغيل الصوت"));
              }}
            >
              <Play className="w-3 h-3 ml-1" />
              تشغيل تجريبي
            </Button>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
            <Switch
              checked={settings.login_sound_enabled === "true"}
              onCheckedChange={(v) => setSettings({ ...settings, login_sound_enabled: v ? "true" : "false" })}
            />
            <div className="flex-1">
              <Label className="cursor-pointer">تفعيل صوت الدخول</Label>
              <p className="text-xs text-muted-foreground">يُشغّل الصوت عند تسجيل الدخول بنجاح</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Browser Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-amber-500" />
            إشعارات المتصفح
          </CardTitle>
          <CardDescription>
            إشعارات تظهر على نظام التشغيل (Windows/Mac/Android) حتى لو المتصفح في tab آخر
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Permission status */}
          <div className={`p-4 rounded-xl border ${
            notificationPermission === "granted"
              ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800"
              : notificationPermission === "denied"
              ? "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800"
              : "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800"
          }`}>
            <div className="flex items-start gap-3">
              {notificationPermission === "granted" ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
              ) : notificationPermission === "denied" ? (
                <BellOff className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />
              ) : (
                <Bell className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
              )}
              <div className="flex-1">
                <p className="font-semibold text-sm">
                  {notificationPermission === "granted"
                    ? "✅ الإشعارات مفعّلة"
                    : notificationPermission === "denied"
                    ? "❌ الإشعارات محظورة"
                    : notificationPermission === "unsupported"
                    ? "⚠️ المتصفح لا يدعم الإشعارات"
                    : "⏳ الإشعارات بانتظار الإذن"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {notificationPermission === "granted"
                    ? "ستصلك إشعارات على نظام التشغيل عند استحقاق أي مصروف أو إيراد."
                    : notificationPermission === "denied"
                    ? "لإعادة التفعيل: افتح إعدادات المتصفح → Site settings → Notifications → السماح"
                    : "اضغط الزر أدناه للسماح بإظهار الإشعارات."
                  }
                </p>
              </div>
            </div>
          </div>

          {/* Request permission button */}
          {notificationPermission !== "granted" && notificationPermission !== "unsupported" && (
            <Button
              onClick={async () => {
                const { requestNotificationPermission } = await import("@/lib/notification-utils");
                const result = await requestNotificationPermission();
                setNotificationPermission(result);
                if (result === "granted") {
                  setSettings({ ...settings, browser_notifications_enabled: "true" });
                  toast.success("تم تفعيل إشعارات المتصفح بنجاح");
                  // Show test notification
                  const { showBrowserNotification } = await import("@/lib/notification-utils");
                  showBrowserNotification("🎉 تم التفعيل بنجاح", {
                    body: "ستصلك تنبيهات الاستحقاق هنا من الآن",
                  });
                } else if (result === "denied") {
                  toast.error("تم رفض الإذن. يمكنك تغييره من إعدادات المتصفح لاحقًا");
                }
              }}
              className="w-full bg-amber-500 hover:bg-amber-600"
              disabled={notificationPermission === "denied"}
            >
              <Bell className="w-4 h-4 ml-2" />
              {notificationPermission === "denied" ? "محظور - راجع إعدادات المتصفح" : "تفعيل إشعارات المتصفح"}
            </Button>
          )}

          {/* Test notification */}
          {notificationPermission === "granted" && (
            <Button
              variant="outline"
              className="w-full"
              onClick={async () => {
                const { showBrowserNotification } = await import("@/lib/notification-utils");
                const ok = showBrowserNotification("🔔 تنبيه تجريبي", {
                  body: "هذه رسالة تجريبية - الإشعارات تعمل بشكل صحيح!",
                  requireInteraction: false,
                });
                if (!ok) toast.error("تعذّر إظهار الإشعار");
              }}
            >
              <Bell className="w-4 h-4 ml-2" />
              إرسال إشعار تجريبي
            </Button>
          )}

          {/* Enable/disable toggle */}
          {notificationPermission === "granted" && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
              <Switch
                checked={settings.browser_notifications_enabled === "true"}
                onCheckedChange={(v) => setSettings({ ...settings, browser_notifications_enabled: v ? "true" : "false" })}
              />
              <div className="flex-1">
                <Label className="cursor-pointer">تفعيل إشعارات الاستحقاق</Label>
                <p className="text-xs text-muted-foreground">يُفحص كل دقيقة عن تنبيهات مستحقة ويظهرها</p>
              </div>
            </div>
          )}

          {/* Info note */}
          <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 flex items-start gap-2">
            <Info className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
            <div className="text-xs text-blue-800 dark:text-blue-200">
              <p className="font-semibold mb-1">كيف تعمل؟</p>
              <ul className="space-y-0.5 list-disc list-inside">
                <li>عند إضافة مصروف، يُنشئ النظام تنبيهًا تلقائيًا قبل موعد الاستحقاق</li>
                <li>كل دقيقة، يفحص الموقع التنبيهات المستحقة ويظهرها</li>
                <li>الإشعارات تظهر حتى لو المتصفح في tab آخر (لكن لازم المتصفح مفتوح)</li>
                <li>عند الضغط على الإشعار، يُفتح الموقع ويُعلّم كـ "مقروء"</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* WhatsApp integration */}
      <Card className="bg-gradient-to-br from-emerald-50 to-amber-50 dark:from-emerald-950/30 dark:to-amber-950/30 border-emerald-200 dark:border-emerald-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-emerald-600" />
            تكامل واتساب للتنبيهات
          </CardTitle>
          <CardDescription>
            اضبط رقمك لاستقبال تنبيهات الاستحقاق على واتساب
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="phone">رقم الواتساب (مع رمز الدولة)</Label>
            <Input
              id="phone"
              type="tel"
              dir="ltr"
              value={user.phone || ""}
              onChange={e => setUser({ ...user, phone: e.target.value })}
              placeholder="201234567890"
              className="text-left"
            />
            <p className="text-xs text-muted-foreground mt-1">
              مثال: 201234567890 (بدون + أو مسافات)
            </p>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-background/50 border">
            <div>
              <Label className="cursor-pointer">تفعيل تنبيهات واتساب</Label>
              <p className="text-xs text-muted-foreground">إرسال التذكيرات قبل الاستحقاق</p>
            </div>
            <Switch
              checked={settings.whatsapp_enabled === "true"}
              onCheckedChange={(v) => setSettings({ ...settings, whatsapp_enabled: v ? "true" : "false" })}
            />
          </div>

          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
              <div className="text-xs text-amber-800 dark:text-amber-200 space-y-1">
                <p className="font-semibold">حول تكامل واتساب</p>
                <p>
                  لتفعيل الإرسال الفعلي على واتساب، تحتاج إلى:
                </p>
                <ul className="list-disc list-inside space-y-0.5 mr-2">
                  <li>حساب WhatsApp Business API (عبر Meta أو Twilio)</li>
                  <li>رقم مسجّل وموثّق على واتساب بزنس</li>
                  <li>قوالب رسائل معتمدة من Meta</li>
                </ul>
                <p className="mt-1">
                  في الوضع الحالي، تعمل التنبيهات في <strong>وضع المحاكاة</strong> - تُسجَّل في قاعدة البيانات وتظهر في مركز التنبيهات.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Security */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-600" />
            الأمان
          </CardTitle>
          <CardDescription>حماية حسابك وبياناتك</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div>
              <Label className="cursor-pointer">تغيير الرمز السري</Label>
              <p className="text-xs text-muted-foreground">رمزك الحالي مطلوب للتغيير</p>
            </div>
            <Button variant="outline" onClick={() => setPinDialog(true)}>
              <Lock className="w-4 h-4 ml-2" />
              تغيير
            </Button>
          </div>

          {/* Reset PIN without current PIN (admin recovery) */}
          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <Label className="cursor-pointer text-amber-800 dark:text-amber-200 flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4" />
                  إعادة ضبط الرمز السري (طوارئ)
                </Label>
                <p className="text-xs text-muted-foreground mt-1">
                  استخدم هذا الخيار إذا نسيت رمزك الحالي. سيتم تعيين رمز جديد مباشرة دون فقدان أي بيانات.
                </p>
              </div>
              <Button variant="outline" className="border-amber-400 text-amber-700 hover:bg-amber-100 dark:text-amber-300" onClick={() => setResetDialog(true)}>
                <Lock className="w-4 h-4 ml-2" />
                إعادة ضبط
              </Button>
            </div>
          </div>

          {/* Emergency wipe all data */}
          <div className="p-3 rounded-lg bg-red-50/50 dark:bg-red-950/10 border border-red-200 dark:border-red-800">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <Label className="cursor-pointer text-red-700 dark:text-red-300 flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4" />
                  حذف كل البيانات (خطير)
                </Label>
                <p className="text-xs text-muted-foreground mt-1">
                  يحذف جميع الإيرادات والمصروفات وبيانات القرآن والتمارين والإعدادات ويبدأ من جديد.
                </p>
              </div>
              <Button variant="outline" className="border-red-400 text-red-600 hover:bg-red-100" onClick={() => setWipeDialog(true)}>
                <Trash2 className="w-4 h-4 ml-2" />
                حذف الكل
              </Button>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800">
            <div className="flex items-start gap-2">
              <Shield className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
              <div className="text-xs text-emerald-800 dark:text-emerald-200">
                <p className="font-semibold mb-1">مستوى الحماية</p>
                <ul className="space-y-0.5">
                  <li>✓ بياناتك محفوظة محليًا على جهازك فقط</li>
                  <li>✓ الرمز السري مشفّر بـ PBKDF2 (10000 تكرار)</li>
                  <li>✓ لا يوجد اتصال بأي خادم خارجي</li>
                  <li>✓ الجلسة محمية برمز ولا تُحفظ كـ cookie دائم</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50/50 dark:bg-red-950/20">
            <div>
              <Label className="cursor-pointer text-red-700 dark:text-red-300">قفل التطبيق</Label>
              <p className="text-xs text-muted-foreground">الخروج يتطلب إعادة إدخال الرمز</p>
            </div>
            <Button variant="outline" className="text-red-600 border-red-300 hover:bg-red-100" onClick={onLogout}>
              <LogOut className="w-4 h-4 ml-2" />
              قفل الآن
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Save button */}
      <div className="sticky bottom-4 z-10">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-6 text-lg shadow-lg bg-emerald-600 hover:bg-emerald-700"
        >
          {saving ? "جاري الحفظ..." : <><Save className="w-5 h-5 ml-2" />حفظ الإعدادات</>}
        </Button>
      </div>

      {/* Change PIN dialog */}
      <AlertDialog open={pinDialog} onOpenChange={setPinDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تغيير الرمز السري</AlertDialogTitle>
            <AlertDialogDescription>
              أدخل رمزك الحالي ثم الرمز الجديد
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>الرمز الحالي</Label>
              <Input
                type="password"
                inputMode="numeric"
                dir="ltr"
                value={currentPin}
                onChange={e => setCurrentPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                className="text-center text-xl tracking-widest"
                placeholder="••••"
              />
            </div>
            <div>
              <Label>الرمز الجديد</Label>
              <Input
                type="password"
                inputMode="numeric"
                dir="ltr"
                value={newPin}
                onChange={e => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                className="text-center text-xl tracking-widest"
                placeholder="••••"
              />
            </div>
            <div>
              <Label>تأكيد الرمز الجديد</Label>
              <Input
                type="password"
                inputMode="numeric"
                dir="ltr"
                value={confirmPin}
                onChange={e => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                className="text-center text-xl tracking-widest"
                placeholder="••••"
              />
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={changePin} className="bg-emerald-600 hover:bg-emerald-700">
              تغيير الرمز
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reset PIN dialog (emergency - no current PIN needed) */}
      <AlertDialog open={resetDialog} onOpenChange={setResetDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              إعادة ضبط الرمز السري
            </AlertDialogTitle>
            <AlertDialogDescription>
              عيّن رمزًا سريًا جديدًا. لن يتم حذف أي بيانات. هذه الميزة للحالات الطارئة عندما تنسى رمزك الحالي.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>الرمز الجديد (4-8 أرقام)</Label>
              <Input
                type="password"
                inputMode="numeric"
                dir="ltr"
                value={resetNewPin}
                onChange={e => setResetNewPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                className="text-center text-xl tracking-widest"
                placeholder="••••"
                autoFocus
              />
            </div>
            <div>
              <Label>تأكيد الرمز الجديد</Label>
              <Input
                type="password"
                inputMode="numeric"
                dir="ltr"
                value={resetConfirmPin}
                onChange={e => setResetConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                className="text-center text-xl tracking-widest"
                placeholder="••••"
              />
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleResetPin}
              disabled={resetting}
              className="bg-amber-500 hover:bg-amber-600"
            >
              {resetting ? "جاري إعادة الضبط..." : "إعادة ضبط الرمز"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Wipe all data dialog (danger zone) */}
      <AlertDialog open={wipeDialog} onOpenChange={setWipeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              تحذير: حذف كل البيانات
            </AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف جميع الإيرادات والمصروفات والتنبيهات وبيانات القرآن والتمارين والإعدادات نهائيًا. لا يمكن التراجع عن هذا الإجراء.
              <br />
              <strong>للتأكيد، اكتب كلمة "حذف" في الحقل أدناه:</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-2">
            <Input
              value={wipeConfirmText}
              onChange={e => setWipeConfirmText(e.target.value)}
              placeholder="اكتب: حذف"
              className="text-center"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setWipeConfirmText("")}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleWipeAll}
              disabled={wiping || wipeConfirmText !== "حذف"}
              className="bg-red-600 hover:bg-red-700"
            >
              {wiping ? "جاري الحذف..." : "حذف كل شيء نهائيًا"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
