"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Wallet, TrendingUp, Edit2, Trash2, X, Check, XCircle,
  Banknote, Briefcase, AlertTriangle, CheckCircle2, Clock,
  Filter, Search, Send, RotateCcw,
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
  Tabs, TabsList, TabsTrigger, TabsContent,
} from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { CategoriesManager } from "@/components/categories-manager";
import { formatCurrency, formatDate, daysUntil, INCOME_CATEGORIES, relativeDay, openWhatsappWithMessage } from "@/lib/helpers";
import { toast } from "sonner";
import { incomesApi, categoriesApi, getUser } from "@/lib/firestore-data";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// Normalize form data for Firestore (parse numbers, keep dates as ISO strings)
function normalizeIncomeFormData(formData: any) {
  return {
    type: formData.type || "salary",
    title: String(formData.title || ""),
    clientName: formData.clientName || null,
    clientPhone: formData.clientPhone || null,
    serviceDescription: formData.serviceDescription || null,
    amount: parseFloat(formData.amount) || 0,
    currency: formData.currency || "EGP",
    categoryId: formData.categoryId || null,
    category: formData.category || "general",
    deliveryStatus: formData.deliveryStatus || "not_delivered",
    deliveryDate: formData.deliveryDate || null,
    paymentStatus: formData.paymentStatus || "unpaid",
    paidAmount: parseFloat(formData.paidAmount) || 0,
    paidDate: formData.paidDate || null,
    isRecurring: !!formData.isRecurring,
    recurrenceRule: formData.recurrenceRule || null,
    notes: formData.notes || null,
    dueDate: formData.dueDate || null,
  };
}

interface Income {
  id: string;
  type: string;
  title: string;
  clientName: string | null;
  amount: number;
  currency?: string;
  category: string;
  deliveryStatus: string;
  deliveryDate: string | null;
  paymentStatus: string;
  paidAmount: number;
  paidDate: string | null;
  isRecurring: boolean;
  recurrenceRule: string | null;
  notes: string | null;
  dueDate: string | null;
  createdAt: string;
}

export function IncomesSection() {
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Income | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    try {
      const [incomesData, u] = await Promise.all([incomesApi.list(), getUser()]);
      setIncomes(incomesData || []);
      setUser(u ? { id: u.id, name: u.name, currency: u.currency } : null);
    } catch (e: any) {
      toast.error("تعذّر تحميل الإيرادات");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = incomes.filter(i => {
    if (filterType !== "all" && i.type !== filterType) return false;
    if (filterStatus !== "all" && i.paymentStatus !== filterStatus) return false;
    if (search) {
      const q = search.toLowerCase();
      return i.title.toLowerCase().includes(q) || (i.clientName || "").toLowerCase().includes(q);
    }
    return true;
  });

  const totalSalary = incomes.filter(i => i.type === "salary" && i.paymentStatus === "paid").reduce((s, i) => s + i.amount, 0);
  const totalFreelance = incomes.filter(i => i.type === "freelance" && i.paymentStatus === "paid").reduce((s, i) => s + i.amount, 0);
  const totalDebts = incomes
    .filter(i => i.type === "freelance" && (i.paymentStatus === "unpaid" || i.paymentStatus === "partial"))
    .reduce((s, i) => s + (i.amount - i.paidAmount), 0);
  const totalPending = incomes.filter(i => i.paymentStatus === "unpaid" || i.paymentStatus === "partial").reduce((s, i) => s + i.amount, 0);

  const handleSave = async (formData: any) => {
    try {
      const normalized = normalizeIncomeFormData(formData);
      if (editing) {
        await incomesApi.update(editing.id, normalized);
      } else {
        await incomesApi.create(normalized);
      }
      toast.success(editing ? "تم التحديث" : "تمت الإضافة");
      setDialogOpen(false);
      setEditing(null);
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await incomesApi.remove(deleteId);
      toast.success("تم الحذف");
      setDeleteId(null);
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const markPaid = async (income: Income) => {
    try {
      await incomesApi.update(income.id, {
        paymentStatus: "paid",
        paidAmount: income.amount,
        paidDate: new Date().toISOString(),
      });
      toast.success("تم تسجيل الاستلام");
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const sendReminder = async (income: Income) => {
    // Use the user's phone (from settings) or the income's clientPhone
    const recipientPhone = user?.phone || income.clientPhone || "";
    if (!recipientPhone) {
      toast.error("لا يوجد رقم واتساب. اضبط رقمك في الإعدادات أو أضف رقم العميل");
      return;
    }
    const remaining = income.amount - (income.paidAmount || 0);
    const msg = `🔔 تذكير بمديونية مستحقة\n\n` +
      `📋 الخدمة: ${income.title}\n` +
      (income.clientName ? `👤 العميل: ${income.clientName}\n` : "") +
      `💰 المبلغ المتبقي: ${formatCurrency(remaining, income.currency || user?.currency || "EGP")}\n` +
      (income.dueDate ? `📅 تاريخ الاستحقاق: ${formatDate(income.dueDate)}\n` : "") +
      `\nمنصة حياتي - إدارة شخصية متكاملة`;
    const opened = openWhatsappWithMessage(recipientPhone, msg);
    if (opened) {
      toast.success("تم فتح واتساب بالرسالة الجاهزة");
    } else {
      toast.error("تعذّر فتح واتساب");
    }
  };

  const currency = user?.currency || "EGP";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Wallet className="w-8 h-8 text-primary" />
            إدارة الإيرادات
          </h1>
          <p className="text-muted-foreground mt-1">
            تتبع الراتب والأعمال الخاصة وحالة الاستلام والمديونيات
          </p>
        </div>
        <div className="flex gap-2">
          <CategoriesManager type="income" onSaved={() => load()} />
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="bg-emerald-600 hover:bg-emerald-700">
            <Plus className="w-4 h-4 ml-2" />
            إضافة إيراد
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-950/30 dark:to-emerald-900/20 border-emerald-200 dark:border-emerald-800">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 mb-1">
              <Banknote className="w-4 h-4" />
              <span className="text-sm font-medium">إجمالي الرواتب</span>
            </div>
            <div className="text-xl font-bold">{formatCurrency(totalSalary, currency)}</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-teal-50 to-teal-100 dark:from-teal-950/30 dark:to-teal-900/20 border-teal-200 dark:border-teal-800">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-teal-700 dark:text-teal-300 mb-1">
              <Briefcase className="w-4 h-4" />
              <span className="text-sm font-medium">إجمالي الأعمال</span>
            </div>
            <div className="text-xl font-bold">{formatCurrency(totalFreelance, currency)}</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950/30 dark:to-amber-900/20 border-amber-200 dark:border-amber-800">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 mb-1">
              <Clock className="w-4 h-4" />
              <span className="text-sm font-medium">معلّق</span>
            </div>
            <div className="text-xl font-bold">{formatCurrency(totalPending, currency)}</div>
          </CardContent>
        </Card>
        <Card className={`bg-gradient-to-br ${totalDebts > 0 ? "from-red-50 to-red-100 dark:from-red-950/30 dark:to-red-900/20 border-red-200 dark:border-red-800" : "from-emerald-50 to-emerald-100 dark:from-emerald-950/30 dark:to-emerald-900/20 border-emerald-200 dark:border-emerald-800"}`}>
          <CardContent className="p-4">
            <div className={`flex items-center gap-2 mb-1 ${totalDebts > 0 ? "text-red-700 dark:text-red-300" : "text-emerald-700 dark:text-emerald-300"}`}>
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm font-medium">مديونيات مستحقة</span>
            </div>
            <div className="text-xl font-bold">{formatCurrency(totalDebts, currency)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="ابحث بالعنوان أو اسم العميل..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pr-10"
              />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="md:w-44"><SelectValue placeholder="النوع" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الأنواع</SelectItem>
                <SelectItem value="salary">راتب</SelectItem>
                <SelectItem value="freelance">أعمال خاصة</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="md:w-44"><SelectValue placeholder="الحالة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الحالات</SelectItem>
                <SelectItem value="paid">تم الاستلام</SelectItem>
                <SelectItem value="unpaid">لم يُستلم بعد</SelectItem>
                <SelectItem value="partial">استلام جزئي</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Income list */}
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4">
          <TabsTrigger value="all">الكل ({incomes.length})</TabsTrigger>
          <TabsTrigger value="salary">الراتب ({incomes.filter(i => i.type === "salary").length})</TabsTrigger>
          <TabsTrigger value="freelance">الأعمال ({incomes.filter(i => i.type === "freelance").length})</TabsTrigger>
          <TabsTrigger value="debts">المديونيات ({incomes.filter(i => i.type === "freelance" && (i.paymentStatus === "unpaid" || i.paymentStatus === "partial")).length})</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4">
          <IncomeList
            incomes={filtered}
            currency={currency}
            onEdit={i => { setEditing(i); setDialogOpen(true); }}
            onDelete={id => setDeleteId(id)}
            onMarkPaid={markPaid}
            onSendReminder={sendReminder}
            onRefresh={load}
          />
        </TabsContent>
        <TabsContent value="salary" className="mt-4">
          <IncomeList
            incomes={filtered.filter(i => i.type === "salary")}
            currency={currency}
            onEdit={i => { setEditing(i); setDialogOpen(true); }}
            onDelete={id => setDeleteId(id)}
            onMarkPaid={markPaid}
            onSendReminder={sendReminder}
            onRefresh={load}
          />
        </TabsContent>
        <TabsContent value="freelance" className="mt-4">
          <IncomeList
            incomes={filtered.filter(i => i.type === "freelance")}
            currency={currency}
            onEdit={i => { setEditing(i); setDialogOpen(true); }}
            onDelete={id => setDeleteId(id)}
            onMarkPaid={markPaid}
            onSendReminder={sendReminder}
            onRefresh={load}
          />
        </TabsContent>
        <TabsContent value="debts" className="mt-4">
          <DebtsList
            incomes={filtered.filter(i => i.type === "freelance" && (i.paymentStatus === "unpaid" || i.paymentStatus === "partial"))}
            currency={currency}
            onEdit={i => { setEditing(i); setDialogOpen(true); }}
            onMarkPaid={markPaid}
            onSendReminder={sendReminder}
          />
        </TabsContent>
      </Tabs>

      {/* Add/Edit Dialog */}
      <IncomeDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSave={handleSave}
      />

      {/* Delete confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف هذا الإيراد؟ لا يمكن التراجع عن هذا الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function IncomeList({
  incomes, currency, onEdit, onDelete, onMarkPaid, onSendReminder, onRefresh,
}: any) {
  if (incomes.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center text-muted-foreground">
          <Wallet className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>لا توجد إيرادات. ابدأ بإضافة إيراد جديد.</p>
        </CardContent>
      </Card>
    );
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {incomes.map((inc: Income) => (
        <IncomeCard
          key={inc.id}
          income={inc}
          currency={currency}
          onEdit={() => onEdit(inc)}
          onDelete={() => onDelete(inc.id)}
          onMarkPaid={() => onMarkPaid(inc)}
          onSendReminder={() => onSendReminder(inc)}
        />
      ))}
    </div>
  );
}

function IncomeCard({
  income, currency, onEdit, onDelete, onMarkPaid, onSendReminder,
}: any) {
  const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
    paid: { label: "تم الاستلام", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300", icon: CheckCircle2 },
    unpaid: { label: "لم يُستلم بعد", color: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300", icon: XCircle },
    partial: { label: "استلام جزئي", color: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300", icon: Clock },
  };
  const deliveryConfig: Record<string, string> = {
    delivered: "تم التسليم",
    not_delivered: "لم يُسلّم",
    in_progress: "قيد التنفيذ",
  };
  const status = statusConfig[income.paymentStatus] || statusConfig.unpaid;
  const StatusIcon = status.icon;
  const remaining = income.amount - income.paidAmount;
  const paidPercent = income.amount > 0 ? (income.paidAmount / income.amount) * 100 : 0;

  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className={`p-2 rounded-lg ${income.type === "salary" ? "bg-emerald-100 dark:bg-emerald-950" : "bg-teal-100 dark:bg-teal-950"}`}>
              {income.type === "salary"
                ? <Banknote className="w-4 h-4 text-emerald-600" />
                : <Briefcase className="w-4 h-4 text-teal-600" />}
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold truncate">{income.title}</h3>
              <p className="text-xs text-muted-foreground">
                {income.type === "salary" ? "راتب" : "أعمال خاصة"}
                {income.clientName && ` • ${income.clientName}`}
              </p>
            </div>
          </div>
          <Badge className={`${status.color} border-0 text-xs`}>
            <StatusIcon className="w-3 h-3 ml-1" />
            {status.label}
          </Badge>
        </div>

        <div className="flex items-end justify-between mb-3">
          <div>
            <div className="text-2xl font-bold">{formatCurrency(income.amount, income.currency || currency)}</div>
            {income.paymentStatus === "partial" && (
              <div className="text-xs text-muted-foreground mt-1">
                المستلم: {formatCurrency(income.paidAmount, income.currency || currency)} • المتبقي: {formatCurrency(remaining, income.currency || currency)}
              </div>
            )}
          </div>
          {income.isRecurring && (
            <Badge variant="outline" className="text-xs">
              <RotateCcw className="w-3 h-3 ml-1" />
              {income.recurrenceRule === "monthly" ? "شهري" : income.recurrenceRule === "yearly" ? "سنوي" : "متكرر"}
            </Badge>
          )}
        </div>

        {income.paymentStatus === "partial" && (
          <div className="mb-3">
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${paidPercent}%` }} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mb-3">
          {income.type === "freelance" && (
            <>
              <div className="flex items-center gap-1">
                <span className="opacity-60">التسليم:</span>
                <span className="font-medium text-foreground">{deliveryConfig[income.deliveryStatus]}</span>
              </div>
              {income.deliveryDate && (
                <div className="flex items-center gap-1">
                  <span className="opacity-60">موعد التسليم:</span>
                  <span className="font-medium text-foreground">{formatDate(income.deliveryDate)}</span>
                </div>
              )}
            </>
          )}
          {income.paidDate && (
            <div className="flex items-center gap-1">
              <span className="opacity-60">تاريخ الاستلام:</span>
              <span className="font-medium text-foreground">{formatDate(income.paidDate)}</span>
            </div>
          )}
          {income.dueDate && income.paymentStatus !== "paid" && (
            <div className="flex items-center gap-1">
              <span className="opacity-60">الاستحقاق:</span>
              <span className={`font-medium ${daysUntil(income.dueDate) < 0 ? "text-red-500" : "text-foreground"}`}>
                {relativeDay(income.dueDate)}
              </span>
            </div>
          )}
        </div>

        {income.notes && (
          <p className="text-xs text-muted-foreground italic mb-3 line-clamp-2">{income.notes}</p>
        )}

        <div className="flex flex-wrap gap-2 pt-2 border-t">
          {income.paymentStatus !== "paid" && (
            <>
              <Button size="sm" variant="default" className="bg-emerald-600 hover:bg-emerald-700 h-8" onClick={onMarkPaid}>
                <Check className="w-3 h-3 ml-1" />
                تسجيل الاستلام
              </Button>
              {income.type === "freelance" && (
                <Button size="sm" variant="outline" className="h-8" onClick={onSendReminder}>
                  <Send className="w-3 h-3 ml-1" />
                  تذكير بالاستلام
                </Button>
              )}
            </>
          )}
          <Button size="sm" variant="ghost" className="h-8 mr-auto" onClick={onEdit}>
            <Edit2 className="w-3 h-3 ml-1" />
            تعديل
          </Button>
          <Button size="sm" variant="ghost" className="h-8 text-destructive" onClick={onDelete}>
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function DebtsList({ incomes, currency, onEdit, onMarkPaid, onSendReminder }: any) {
  if (incomes.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center text-muted-foreground">
          <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-emerald-500" />
          <p className="text-lg font-medium text-foreground">لا توجد مديونيات مستحقة 🎉</p>
          <p className="text-sm">جميع أعمالك تم استلامها</p>
        </CardContent>
      </Card>
    );
  }
  const totalRemaining = incomes.reduce((s: number, i: Income) => s + (i.amount - i.paidAmount), 0);
  return (
    <div className="space-y-3">
      <Card className="bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">إجمالي المديونيات المستحقة عليك</p>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">{formatCurrency(totalRemaining, currency)}</p>
          </div>
          <AlertTriangle className="w-10 h-10 text-red-400" />
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {incomes.map((inc: Income) => (
          <IncomeCard
            key={inc.id}
            income={inc}
            currency={currency}
            onEdit={() => onEdit(inc)}
            onMarkPaid={() => onMarkPaid(inc)}
            onSendReminder={() => onSendReminder(inc)}
            onDelete={() => {}}
          />
        ))}
      </div>
    </div>
  );
}

function IncomeDialog({
  open, onOpenChange, editing, onSave,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: Income | null;
  onSave: (data: any) => void;
}) {
  const [type, setType] = useState("salary");
  const [title, setTitle] = useState("");
  const [clientName, setClientName] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("EGP");
  const [category, setCategory] = useState("general");
  const [categoryId, setCategoryId] = useState<string>("");
  const [clientPhone, setClientPhone] = useState("");
  const [serviceDescription, setServiceDescription] = useState("");
  const [deliveryStatus, setDeliveryStatus] = useState("not_delivered");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("unpaid");
  const [paidAmount, setPaidAmount] = useState("");
  const [paidDate, setPaidDate] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceRule, setRecurrenceRule] = useState("monthly");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  // Custom categories
  const [customCategories, setCustomCategories] = useState<any[]>([]);

  // Load custom categories
  useEffect(() => {
    categoriesApi.list("income")
      .then(cats => setCustomCategories(cats || []))
      .catch(() => {});
  }, [open]);

   
  useEffect(() => {
    if (editing) {
      setType(editing.type);
      setTitle(editing.title);
      setClientName(editing.clientName || "");
      setClientPhone(editing.clientPhone || "");
      setServiceDescription(editing.serviceDescription || "");
      setAmount(String(editing.amount));
      setCurrency(editing.currency || "EGP");
      setCategory(editing.category);
      setCategoryId(editing.categoryId || "");
      setDeliveryStatus(editing.deliveryStatus);
      setDeliveryDate(editing.deliveryDate ? editing.deliveryDate.split("T")[0] : "");
      setPaymentStatus(editing.paymentStatus);
      setPaidAmount(String(editing.paidAmount || ""));
      setPaidDate(editing.paidDate ? editing.paidDate.split("T")[0] : "");
      setIsRecurring(editing.isRecurring);
      setRecurrenceRule(editing.recurrenceRule || "monthly");
      setDueDate(editing.dueDate ? editing.dueDate.split("T")[0] : "");
      setNotes(editing.notes || "");
    } else {
      setType("salary"); setTitle(""); setClientName(""); setClientPhone("");
      setServiceDescription(""); setAmount(""); setCurrency("EGP");
      setCategory("general"); setCategoryId(""); setDeliveryStatus("not_delivered"); setDeliveryDate("");
      setPaymentStatus("unpaid"); setPaidAmount(""); setPaidDate("");
      setIsRecurring(false); setRecurrenceRule("monthly"); setDueDate(""); setNotes("");
    }
  }, [editing, open]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !amount) {
      toast.error("الرجاء إدخال العنوان والمبلغ");
      return;
    }
    onSave({
      type, title, clientName, clientPhone, serviceDescription,
      amount, currency, category, categoryId,
      deliveryStatus, deliveryDate, paymentStatus, paidAmount, paidDate,
      isRecurring, recurrenceRule, dueDate, notes,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "تعديل الإيراد" : "إضافة إيراد جديد"}</DialogTitle>
          <DialogDescription>
            سجّل إيرادًا جديدًا (راتب أو عمل خاص) مع تتبع حالة الاستلام والتسليم
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {/* Type selector */}
          <div>
            <Label>نوع الإيراد</Label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              <button
                type="button"
                onClick={() => setType("salary")}
                className={`p-4 rounded-xl border-2 transition-all text-right ${
                  type === "salary" ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30" : "border-border"
                }`}
              >
                <Banknote className="w-6 h-6 mb-2 text-emerald-600" />
                <div className="font-semibold">راتب</div>
                <div className="text-xs text-muted-foreground">دخل ثابت شهري</div>
              </button>
              <button
                type="button"
                onClick={() => setType("freelance")}
                className={`p-4 rounded-xl border-2 transition-all text-right ${
                  type === "freelance" ? "border-teal-500 bg-teal-50 dark:bg-teal-950/30" : "border-border"
                }`}
              >
                <Briefcase className="w-6 h-6 mb-2 text-teal-600" />
                <div className="font-semibold">عمل خاص</div>
                <div className="text-xs text-muted-foreground">مشروع أو خدمة</div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="title">العنوان *</Label>
              <Input
                id="title"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder={type === "salary" ? "راتب شهر نوفمبر" : "تصميم موقع لشركة X"}
                required
              />
            </div>
            {type === "freelance" && (
              <div>
                <Label htmlFor="clientName">اسم العميل</Label>
                <Input
                  id="clientName"
                  value={clientName}
                  onChange={e => setClientName(e.target.value)}
                  placeholder="اسم العميل أو الشركة"
                />
              </div>
            )}
            {type === "freelance" && (
              <div>
                <Label htmlFor="clientPhone">رقم جوال العميل (واتساب)</Label>
                <Input
                  id="clientPhone"
                  type="tel"
                  dir="ltr"
                  value={clientPhone}
                  onChange={e => setClientPhone(e.target.value)}
                  placeholder="201234567890"
                  className="text-left font-mono"
                />
                <p className="text-xs text-muted-foreground mt-1">مع رمز الدولة، مثال: 201234567890</p>
              </div>
            )}
            <div>
              <Label htmlFor="amount">المبلغ *</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>
            <div>
              <Label>العملة</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SAR">ر.س - ريال سعودي</SelectItem>
                  <SelectItem value="EGP">ج.م - جنيه مصري</SelectItem>
                  <SelectItem value="USD">$ - دولار أمريكي</SelectItem>
                  <SelectItem value="EUR">€ - يورو</SelectItem>
                  <SelectItem value="AED">د.إ - درهم إماراتي</SelectItem>
                  <SelectItem value="KWD">د.ك - دينار كويتي</SelectItem>
                  <SelectItem value="QAR">ر.ق - ريال قطري</SelectItem>
                  <SelectItem value="other">أخرى</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="category">التصنيف</Label>
              <Select
                value={categoryId || category}
                onValueChange={(v) => {
                  // If v starts with "cat_" it's a custom category
                  if (v.startsWith("cat_")) {
                    const id = v.replace("cat_", "");
                    const cat = customCategories.find(c => c.id === id);
                    setCategoryId(id);
                    if (cat) setCategory(cat.builtinKey || cat.name);
                  } else {
                    setCategoryId("");
                    setCategory(v);
                  }
                }}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {/* Built-in categories */}
                  {INCOME_CATEGORIES.map(c => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                  {/* Custom categories */}
                  {customCategories.length > 0 && (
                    <>
                      <SelectItem value="__divider" disabled>── تصنيفاتي ──</SelectItem>
                      {customCategories.map(c => (
                        <SelectItem key={c.id} value={`cat_${c.id}`}>
                          {c.icon} {c.name}
                        </SelectItem>
                      ))}
                    </>
                  )}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                تُدار التصنيفات المخصصة من الجدول الجانبي ←
              </p>
            </div>
          </div>

          {type === "freelance" && (
            <div className="p-4 rounded-xl bg-muted/50 space-y-4">
              <h4 className="font-semibold text-sm">تفاصيل العمل الخاص</h4>
              <div>
                <Label htmlFor="serviceDescription">وصف الخدمة المؤداة</Label>
                <Textarea
                  id="serviceDescription"
                  value={serviceDescription}
                  onChange={e => setServiceDescription(e.target.value)}
                  placeholder="اكتب تفاصيل الخدمة التي قدّمتها للعميل... مثال: تصميم واجهة موقع إلكتروني متجاوب من 5 صفحات مع لوحة تحكم"
                  rows={3}
                />
                <p className="text-xs text-muted-foreground mt-1">نص مفتوح يصف طبيعة العمل</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>حالة التسليم</Label>
                  <Select value={deliveryStatus} onValueChange={setDeliveryStatus}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="not_delivered">لم يُسلّم</SelectItem>
                      <SelectItem value="in_progress">قيد التنفيذ</SelectItem>
                      <SelectItem value="delivered">تم التسليم</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="deliveryDate">موعد التسليم</Label>
                  <Input
                    id="deliveryDate"
                    type="date"
                    value={deliveryDate}
                    onChange={e => setDeliveryDate(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl bg-muted/50 space-y-4">
            <h4 className="font-semibold text-sm">تفاصيل الاستلام</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label>حالة الاستلام</Label>
                <Select value={paymentStatus} onValueChange={setPaymentStatus}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unpaid">لم يُستلم بعد</SelectItem>
                    <SelectItem value="partial">استلام جزئي</SelectItem>
                    <SelectItem value="paid">تم الاستلام بالكامل</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {paymentStatus === "partial" && (
                <div>
                  <Label htmlFor="paidAmount">المبلغ المستلم</Label>
                  <Input
                    id="paidAmount"
                    type="number"
                    step="0.01"
                    value={paidAmount}
                    onChange={e => setPaidAmount(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              )}
              {paymentStatus === "paid" && (
                <div>
                  <Label htmlFor="paidDate">تاريخ الاستلام</Label>
                  <Input
                    id="paidDate"
                    type="date"
                    value={paidDate}
                    onChange={e => setPaidDate(e.target.value)}
                  />
                </div>
              )}
              <div>
                <Label htmlFor="dueDate">تاريخ الاستحقاق</Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={dueDate}
                  onChange={e => setDueDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Recurrence */}
          <div className="flex items-center gap-3 p-4 rounded-xl border">
            <Switch
              checked={isRecurring}
              onCheckedChange={setIsRecurring}
            />
            <div className="flex-1">
              <Label className="cursor-pointer">إيراد متكرر</Label>
              <p className="text-xs text-muted-foreground">للرواتب الشهرية أو الإيرادات الثابتة</p>
            </div>
            {isRecurring && (
              <Select value={recurrenceRule} onValueChange={setRecurrenceRule}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">شهري</SelectItem>
                  <SelectItem value="yearly">سنوي</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>

          <div>
            <Label htmlFor="notes">ملاحظات</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="أي تفاصيل إضافية..."
              rows={2}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
              {editing ? "حفظ التعديلات" : "إضافة"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
