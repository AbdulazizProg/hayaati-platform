"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lock, Shield, Plus, Edit2, Trash2, Eye, EyeOff, Copy,
  Globe, Smartphone, Building2, Mail, Star, Check, X,
  Loader2, KeyRound, AlertTriangle, RefreshCw,
} from "lucide-react";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { vaultApi, getUser, updateUser } from "@/lib/firestore-data";
import { hashPin, verifyPin } from "@/lib/auth";

interface VaultEntry {
  id: string;
  type: string;
  name: string;
  data: string; // JSON
  isFavorite: boolean;
  updatedAt: string;
}

const TYPE_CONFIG: Record<string, { label: string; icon: any; color: string; fields: string[] }> = {
  website: {
    label: "موقع إلكتروني",
    icon: Globe,
    color: "bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-300",
    fields: ["url", "username", "password", "notes"],
  },
  app: {
    label: "تطبيق",
    icon: Smartphone,
    color: "bg-purple-100 text-purple-600 dark:bg-purple-950 dark:text-purple-300",
    fields: ["username", "password", "notes"],
  },
  bank: {
    label: "حساب بنكي",
    icon: Building2,
    color: "bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300",
    fields: ["bankName", "iban", "accountNumber", "accountType", "notes"],
  },
  email: {
    label: "بريد إلكتروني",
    icon: Mail,
    color: "bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-300",
    fields: ["provider", "email", "password", "notes"],
  },
  other: {
    label: "أخرى",
    icon: KeyRound,
    color: "bg-stone-100 text-stone-600 dark:bg-stone-900 dark:text-stone-300",
    fields: ["username", "password", "notes"],
  },
};

const FIELD_LABELS: Record<string, string> = {
  url: "رابط الموقع",
  username: "اسم المستخدم",
  password: "كلمة المرور",
  notes: "ملاحظات",
  bankName: "اسم البنك",
  iban: "رقم الـ IBAN",
  accountNumber: "رقم الحساب",
  accountType: "نوع الحساب",
  provider: "مزود الخدمة",
  email: "البريد الإلكتروني",
};

export function VaultSection() {
  const [vaultEnabled, setVaultEnabled] = useState<boolean | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [setupMode, setSetupMode] = useState(false);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [entries, setEntries] = useState<VaultEntry[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<VaultEntry | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Form state
  const [formType, setFormType] = useState("website");
  const [formName, setFormName] = useState("");
  const [formFields, setFormFields] = useState<Record<string, string>>({});
  const [formFavorite, setFormFavorite] = useState(false);

  const checkStatus = useCallback(async () => {
    try {
      const u = await getUser();
      setVaultEnabled(!!u?.vaultPinHash);
    } catch {
      setVaultEnabled(false);
    }
  }, []);

  useEffect(() => { checkStatus(); }, [checkStatus]);

  const loadEntries = useCallback(async () => {
    if (!unlocked) return;
    try {
      const data = await vaultApi.list();
      setEntries(data || []);
    } catch (e: any) {
      toast.error(e.message);
    }
  }, [unlocked]);

  useEffect(() => { loadEntries(); }, [loadEntries]);

  async function handleSetup() {
    if (pin.length < 4) { toast.error("الرمز يجب أن يكون 4 أرقام على الأقل"); return; }
    if (pin !== confirmPin) { toast.error("الرمزان غير متطابقين"); return; }
    setLoading(true);
    try {
      await updateUser({ vaultPinHash: hashPin(pin) });
      toast.success("تم تفعيل الخزنة بنجاح");
      sessionStorage.setItem("hayaati_vault_pin", pin);
      setUnlocked(true);
      setSetupMode(false);
      setPin(""); setConfirmPin("");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleUnlock() {
    if (pin.length < 4) { toast.error("الرمز غير صالح"); return; }
    setLoading(true);
    try {
      const u = await getUser();
      if (!u?.vaultPinHash) {
        throw new Error("الخزنة غير مُفعّلة");
      }
      if (!verifyPin(pin, u.vaultPinHash)) {
        throw new Error("رمز الخزنة غير صحيح");
      }
      sessionStorage.setItem("hayaati_vault_pin", pin);
      setUnlocked(true);
      setPin("");
      toast.success("تم فتح الخزنة");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  function handleLock() {
    sessionStorage.removeItem("hayaati_vault_pin");
    setUnlocked(false);
    setEntries([]);
    toast.info("تم قفل الخزنة");
  }

  function openCreate() {
    setEditing(null);
    setFormType("website");
    setFormName("");
    setFormFields({});
    setFormFavorite(false);
    setDialogOpen(true);
  }

  function openEdit(entry: VaultEntry) {
    setEditing(entry);
    setFormType(entry.type);
    setFormName(entry.name);
    try { setFormFields(JSON.parse(entry.data)); } catch { setFormFields({}); }
    setFormFavorite(entry.isFavorite);
    setDialogOpen(true);
  }

  async function handleSave() {
    if (!formName.trim()) { toast.error("أدخل اسمًا للحساب"); return; }
    setLoading(true);
    try {
      const payload = {
        type: formType,
        name: formName,
        data: JSON.stringify(formFields),
        isFavorite: formFavorite,
        updatedAt: new Date().toISOString(),
      };
      if (editing) {
        await vaultApi.update(editing.id, payload);
      } else {
        await vaultApi.create(payload);
      }
      toast.success(editing ? "تم التحديث" : "تمت الإضافة");
      setDialogOpen(false);
      loadEntries();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await vaultApi.remove(deleteId);
      toast.success("تم الحذف");
      setDeleteId(null);
      loadEntries();
    } catch (e: any) {
      toast.error(e.message);
    }
  }

  // Vault setup screen
  if (vaultEnabled === null) {
    return <div className="min-h-[60vh] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  if (!vaultEnabled && !setupMode) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Lock className="w-8 h-8 text-amber-600" />
            الخزنة الآمنة
          </h1>
          <p className="text-muted-foreground mt-1">
            حفظ آمن للحسابات وكلمات المرور وبيانات البنوك
          </p>
        </div>
        <Card className="border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20">
          <CardContent className="p-8 text-center">
            <Shield className="w-16 h-16 mx-auto mb-4 text-amber-500" />
            <h2 className="text-xl font-bold mb-2">الخزنة غير مُفعّلة</h2>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              فعّل الخزنة بإنشاء رمز سري خاص بها (مختلف عن رمز الدخول الرئيسي) لحماية بياناتك الحساسة بطبقة أمان إضافية.
            </p>
            <Button onClick={() => setSetupMode(true)} className="bg-amber-600 hover:bg-amber-700">
              <KeyRound className="w-4 h-4 ml-2" />
              تفعيل الخزنة الآن
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (setupMode || (!vaultEnabled && !unlocked)) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Lock className="w-8 h-8 text-amber-600" />
            تفعيل الخزنة الآمنة
          </h1>
          <p className="text-muted-foreground mt-1">أنشئ رمزًا خاصًا بالخزنة (مختلف عن رمز الدخول)</p>
        </div>
        <Card className="max-w-md mx-auto">
          <CardContent className="p-6 space-y-4">
            <div className="text-center mb-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950 mb-3">
                <KeyRound className="w-8 h-8 text-amber-600" />
              </div>
              <p className="text-sm text-muted-foreground">
                هذا الرمز سيُطلب في كل مرة تفتح فيها الخزنة. لا يمكن استعادته، احتفظ به في مكان آمن.
              </p>
            </div>
            <div>
              <Label>رمز الخزنة (4-8 أرقام)</Label>
              <Input
                type="password"
                inputMode="numeric"
                dir="ltr"
                value={pin}
                onChange={e => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                className="text-center text-2xl tracking-widest"
                placeholder="••••"
              />
            </div>
            <div>
              <Label>تأكيد الرمز</Label>
              <Input
                type="password"
                inputMode="numeric"
                dir="ltr"
                value={confirmPin}
                onChange={e => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                className="text-center text-2xl tracking-widest"
                placeholder="••••"
              />
            </div>
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
              <p className="text-xs text-amber-800 dark:text-amber-200">
                لا يمكن استرجاع رمز الخزنة إذا نسيته. ستحتاج لإعادة ضبطه مما سيحذف جميع البيانات المخزّنة.
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => { setSetupMode(false); setPin(""); setConfirmPin(""); }}>
                إلغاء
              </Button>
              <Button onClick={handleSetup} disabled={loading} className="flex-1 bg-amber-600 hover:bg-amber-700">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "تفعيل"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Lock className="w-8 h-8 text-amber-600" />
            الخزنة الآمنة
          </h1>
          <p className="text-muted-foreground mt-1">أدخل رمز الخزنة للوصول إلى بياناتك</p>
        </div>
        <Card className="max-w-md mx-auto">
          <CardContent className="p-6 space-y-4">
            <div className="text-center mb-4">
              <motion.div
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950 mb-3"
              >
                <Lock className="w-8 h-8 text-amber-600" />
              </motion.div>
              <p className="text-sm text-muted-foreground">الخزنة مقفلة</p>
            </div>
            <div>
              <Label>رمز الخزنة</Label>
              <Input
                type="password"
                inputMode="numeric"
                dir="ltr"
                value={pin}
                onChange={e => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                onKeyDown={e => e.key === "Enter" && handleUnlock()}
                className="text-center text-2xl tracking-widest"
                placeholder="••••"
                autoFocus
              />
            </div>
            <Button onClick={handleUnlock} disabled={loading} className="w-full bg-amber-600 hover:bg-amber-700">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Lock className="w-4 h-4 ml-2" />فتح الخزنة</>}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Unlocked view
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Shield className="w-8 h-8 text-emerald-600" />
            الخزنة الآمنة
          </h1>
          <p className="text-muted-foreground mt-1">محمية برمز خاص • {entries.length} عنصر</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={openCreate} className="bg-amber-600 hover:bg-amber-700">
            <Plus className="w-4 h-4 ml-2" />
            إضافة حساب
          </Button>
          <Button variant="outline" onClick={handleLock}>
            <Lock className="w-4 h-4 ml-2" />
            قفل
          </Button>
        </div>
      </div>

      {/* Quick type filter */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
        {Object.entries(TYPE_CONFIG).map(([key, cfg]) => {
          const Icon = cfg.icon;
          const count = entries.filter(e => e.type === key).length;
          return (
            <Badge key={key} variant="outline" className="shrink-0 py-2 px-3 flex items-center gap-1">
              <Icon className="w-3 h-3" />
              {cfg.label} ({count})
            </Badge>
          );
        })}
      </div>

      {/* Entries grid */}
      {entries.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            <Lock className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>الخزنة فارغة. ابدأ بإضافة حساب أو بيانات بنكية.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {entries.map(entry => {
            const cfg = TYPE_CONFIG[entry.type] || TYPE_CONFIG.other;
            const Icon = cfg.icon;
            let parsedData: any = {};
            try { parsedData = JSON.parse(entry.data); } catch {}
            return (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <Card className="hover:shadow-md transition-all h-full">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className={`p-2 rounded-lg ${cfg.color} shrink-0`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold truncate flex items-center gap-1">
                            {entry.name}
                            {entry.isFavorite && <Star className="w-3 h-3 text-amber-500 fill-amber-500" />}
                          </h3>
                          <p className="text-xs text-muted-foreground">{cfg.label}</p>
                        </div>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(entry)}>
                          <Edit2 className="w-3 h-3" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setDeleteId(entry.id)}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {cfg.fields.filter(f => parsedData[f]).slice(0, 3).map(field => (
                        <VaultField
                          key={field}
                          label={FIELD_LABELS[field] || field}
                          value={parsedData[field]}
                          isPassword={field === "password"}
                        />
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add/Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "تعديل الحساب" : "إضافة حساب جديد"}</DialogTitle>
            <DialogDescription>سجّل بياناتك الحساسة بأمان</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>النوع</Label>
              <Select value={formType} onValueChange={(v) => { setFormType(v); setFormFields({}); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(TYPE_CONFIG).map(([key, cfg]) => {
                    const Icon = cfg.icon;
                    return (
                      <SelectItem key={key} value={key}>
                        <span className="flex items-center gap-2">
                          <Icon className="w-4 h-4" />
                          {cfg.label}
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>الاسم</Label>
              <Input
                value={formName}
                onChange={e => setFormName(e.target.value)}
                placeholder="مثال: فيسبوك، بنك مصر، Gmail"
              />
            </div>
            {TYPE_CONFIG[formType]?.fields.map(field => (
              <div key={field}>
                <Label>{FIELD_LABELS[field] || field}</Label>
                {field === "notes" ? (
                  <Textarea
                    value={formFields[field] || ""}
                    onChange={e => setFormFields({ ...formFields, [field]: e.target.value })}
                    rows={2}
                  />
                ) : (
                  <Input
                    type={field === "password" ? "text" : "text"}
                    value={formFields[field] || ""}
                    onChange={e => setFormFields({ ...formFields, [field]: e.target.value })}
                    dir={field === "iban" || field === "accountNumber" || field === "password" || field === "email" || field === "url" ? "ltr" : "rtl"}
                    className={field === "iban" || field === "accountNumber" || field === "password" || field === "email" || field === "url" ? "text-left font-mono" : ""}
                  />
                )}
              </div>
            ))}
            <div className="flex items-center gap-2">
              <Button
                variant={formFavorite ? "default" : "outline"}
                size="sm"
                onClick={() => setFormFavorite(!formFavorite)}
              >
                <Star className={`w-4 h-4 ml-1 ${formFavorite ? "fill-current" : ""}`} />
                مفضّل
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>إلغاء</Button>
            <Button onClick={handleSave} disabled={loading} className="bg-amber-600 hover:bg-amber-700">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : editing ? "حفظ" : "إضافة"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
            <AlertDialogDescription>سيتم حذف هذا العنصر نهائيًا من الخزنة.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600">حذف</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function VaultField({ label, value, isPassword }: { label: string; value: string; isPassword?: boolean }) {
  const [visible, setVisible] = useState(!isPassword);
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 text-sm">
      <span className="text-xs text-muted-foreground shrink-0">{label}:</span>
      <span className="flex-1 truncate font-mono text-xs" dir="ltr">
        {isPassword && !visible ? "••••••••" : value}
      </span>
      <div className="flex gap-1 shrink-0">
        {isPassword && (
          <button onClick={() => setVisible(!visible)} className="p-1 hover:bg-muted rounded">
            {visible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
          </button>
        )}
        <button onClick={copy} className="p-1 hover:bg-muted rounded">
          {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
        </button>
      </div>
    </div>
  );
}
