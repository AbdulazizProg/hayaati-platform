"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Plus, TrendingDown, Edit2, Trash2, Check, AlertTriangle,
  Clock, Search, Calendar, Filter, Bell, MessageCircle, X, Send,
} from "lucide-react";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  Tabs, TabsList, TabsTrigger, TabsContent,
} from "@/components/ui/tabs";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  formatCurrency, formatDate, daysUntil, relativeDay, EXPENSE_CATEGORIES,
  getCategoryIcon, getCategoryLabel, getCategoryColor,
} from "@/lib/helpers";
import { CategoriesManager } from "@/components/categories-manager";
import { toast } from "sonner";
import { expensesApi, categoriesApi, getUser } from "@/lib/firestore-data";

// Normalize form data for Firestore
function normalizeExpenseFormData(formData: any) {
  // Always ensure notifyDaysBefore is a valid integer (default 7)
  let notifyDays = 7;
  if (formData.notifyDaysBefore !== undefined && formData.notifyDaysBefore !== null && formData.notifyDaysBefore !== "") {
    const parsed = parseInt(String(formData.notifyDaysBefore), 10);
    if (!isNaN(parsed) && parsed > 0) notifyDays = parsed;
  }
  return {
    title: String(formData.title || ""),
    categoryId: formData.categoryId || null,
    category: formData.category || "other",
    amount: parseFloat(formData.amount) || 0,
    currency: formData.currency || "EGP",
    isRecurring: !!formData.isRecurring,
    recurrenceRule: formData.recurrenceRule || null,
    dueDate: formData.dueDate,
    paidDate: formData.paidDate || null,
    status: formData.status || "pending",
    notifyDaysBefore: notifyDays,
    notifyWhatsapp: formData.notifyWhatsapp ?? true,
    notifyInApp: formData.notifyInApp ?? true,
    notes: formData.notes || null,
  };
}

interface Expense {
  id: string;
  title: string;
  category: string;
  amount: number;
  currency?: string;
  isRecurring: boolean;
  recurrenceRule: string | null;
  dueDate: string;
  paidDate: string | null;
  status: string;
  notifyDaysBefore: number;
  notifyWhatsapp: boolean;
  notifyInApp: boolean;
  notes: string | null;
  createdAt: string;
}

export function ExpensesSection() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");

  const load = useCallback(async () => {
    try {
      const [expensesData, u] = await Promise.all([expensesApi.list(), getUser()]);
      setExpenses(expensesData || []);
      setUser(u ? { id: u.id, name: u.name, currency: u.currency } : null);
    } catch (e: any) {
      toast.error("تعذّر تحميل المصروفات");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = expenses.filter(e => {
    if (filterCategory !== "all" && e.category !== filterCategory) return false;
    if (search) {
      const q = search.toLowerCase();
      return e.title.toLowerCase().includes(q) || getCategoryLabel(e.category).includes(search);
    }
    return true;
  });

  const totalPaid = expenses.filter(e => e.status === "paid").reduce((s, e) => s + e.amount, 0);
  const totalPending = expenses.filter(e => e.status === "pending").reduce((s, e) => s + e.amount, 0);
  const totalOverdue = expenses.filter(e => e.status === "pending" && new Date(e.dueDate) < new Date()).reduce((s, e) => s + e.amount, 0);

  const handleSave = async (formData: any) => {
    try {
      const normalized = normalizeExpenseFormData(formData);
      if (editing) {
        await expensesApi.update(editing.id, normalized);
      } else {
        await expensesApi.create(normalized);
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
      await expensesApi.remove(deleteId);
      toast.success("تم الحذف");
      setDeleteId(null);
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const markPaid = async (exp: Expense) => {
    try {
      await expensesApi.update(exp.id, {
        status: "paid",
        paidDate: new Date().toISOString(),
      });
      toast.success("تم تسجيل الدفع");
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const sendWhatsappReminder = async (exp: Expense) => {
    try {
      const { getUser } = await import("@/lib/firestore-data");
      const u = await getUser();
      const phone = u?.phone || "";
      if (!phone) {
        toast.error("لا يوجد رقم واتساب. اضبط رقمك في الإعدادات أولاً");
        return;
      }
      const msg = `🔔 تذكير بمصروف مستحق\n\n` +
        `📋 المصروف: ${exp.title}\n` +
        `💰 المبلغ: ${formatCurrency(exp.amount, exp.currency || u?.currency || "SAR")}\n` +
        `📅 تاريخ الاستحقاق: ${formatDate(exp.dueDate)}\n` +
        (exp.notes ? `📝 ملاحظات: ${exp.notes}\n` : "") +
        `\nمنصة حياتي - إدارة شخصية متكاملة`;
      const { openWhatsappWithMessage } = await import("@/lib/helpers");
      const opened = openWhatsappWithMessage(phone, msg);
      if (opened) {
        toast.success("تم فتح واتساب بالرسالة الجاهزة");
      } else {
        toast.error("تعذّر فتح واتساب");
      }
    } catch (e: any) {
      toast.error(e.message || "خطأ");
    }
  };

  const currency = user?.currency || "SAR";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <TrendingDown className="w-8 h-8 text-red-500" />
            إدارة المصروفات
          </h1>
          <p className="text-muted-foreground mt-1">
            تتبع المصروفات والفواتير والإيجارات والضرائب السنوية
          </p>
        </div>
        <div className="flex gap-2">
          <CategoriesManager type="expense" onSaved={() => load()} />
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="bg-red-500 hover:bg-red-600">
            <Plus className="w-4 h-4 ml-2" />
            إضافة مصروف
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-950/30 dark:to-emerald-900/20 border-emerald-200 dark:border-emerald-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">المدفوع</span>
              <Check className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-xl font-bold">{formatCurrency(totalPaid, currency)}</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950/30 dark:to-amber-900/20 border-amber-200 dark:border-amber-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium text-amber-700 dark:text-amber-300">المعلّق</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-xl font-bold">{formatCurrency(totalPending, currency)}</div>
          </CardContent>
        </Card>
        <Card className={`bg-gradient-to-br ${totalOverdue > 0 ? "from-red-50 to-red-100 dark:from-red-950/30 dark:to-red-900/20 border-red-200 dark:border-red-800" : "from-muted to-muted/50 border-border"}`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-1">
              <span className={`text-sm font-medium ${totalOverdue > 0 ? "text-red-700 dark:text-red-300" : "text-muted-foreground"}`}>متأخر</span>
              <AlertTriangle className={`w-4 h-4 ${totalOverdue > 0 ? "text-red-500" : "text-muted-foreground"}`} />
            </div>
            <div className="text-xl font-bold">{formatCurrency(totalOverdue, currency)}</div>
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
                placeholder="ابحث في المصروفات..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pr-10"
              />
            </div>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="md:w-48"><SelectValue placeholder="الفئة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الفئات</SelectItem>
                {EXPENSE_CATEGORIES.map(c => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.icon} {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Categories quick view */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
        <Button
          variant={filterCategory === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilterCategory("all")}
          className="shrink-0"
        >
          الكل
        </Button>
        {EXPENSE_CATEGORIES.map(c => (
          <Button
            key={c.value}
            variant={filterCategory === c.value ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterCategory(c.value)}
            className="shrink-0"
          >
            {c.icon} {c.label}
          </Button>
        ))}
      </div>

      {/* Tabs */}
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4">
          <TabsTrigger value="all">الكل ({filtered.length})</TabsTrigger>
          <TabsTrigger value="pending">معلّق ({filtered.filter(e => e.status === "pending").length})</TabsTrigger>
          <TabsTrigger value="overdue">متأخر ({filtered.filter(e => e.status === "pending" && new Date(e.dueDate) < new Date()).length})</TabsTrigger>
          <TabsTrigger value="paid">مدفوع ({filtered.filter(e => e.status === "paid").length})</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4">
          <ExpenseGrid
            expenses={filtered}
            currency={currency}
            onEdit={e => { setEditing(e); setDialogOpen(true); }}
            onDelete={id => setDeleteId(id)}
            onMarkPaid={markPaid}
            onSendWhatsapp={sendWhatsappReminder}
          />
        </TabsContent>
        <TabsContent value="pending" className="mt-4">
          <ExpenseGrid
            expenses={filtered.filter(e => e.status === "pending")}
            currency={currency}
            onEdit={e => { setEditing(e); setDialogOpen(true); }}
            onDelete={id => setDeleteId(id)}
            onMarkPaid={markPaid}
            onSendWhatsapp={sendWhatsappReminder}
          />
        </TabsContent>
        <TabsContent value="overdue" className="mt-4">
          <ExpenseGrid
            expenses={filtered.filter(e => e.status === "pending" && new Date(e.dueDate) < new Date())}
            currency={currency}
            onEdit={e => { setEditing(e); setDialogOpen(true); }}
            onDelete={id => setDeleteId(id)}
            onMarkPaid={markPaid}
            onSendWhatsapp={sendWhatsappReminder}
            highlightOverdue
          />
        </TabsContent>
        <TabsContent value="paid" className="mt-4">
          <ExpenseGrid
            expenses={filtered.filter(e => e.status === "paid")}
            currency={currency}
            onEdit={e => { setEditing(e); setDialogOpen(true); }}
            onDelete={id => setDeleteId(id)}
            onMarkPaid={markPaid}
          />
        </TabsContent>
      </Tabs>

      {/* Dialog */}
      <ExpenseDialog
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
              هل أنت متأكد من حذف هذا المصروف؟ سيتم حذف التنبيهات المرتبطة به أيضًا.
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

function ExpenseGrid({
  expenses, currency, onEdit, onDelete, onMarkPaid, onSendWhatsapp, highlightOverdue,
}: {
  expenses: Expense[];
  currency: string;
  onEdit: (e: Expense) => void;
  onDelete: (id: string) => void;
  onMarkPaid: (e: Expense) => void;
  onSendWhatsapp?: (e: Expense) => void;
  highlightOverdue?: boolean;
}) {
  if (expenses.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center text-muted-foreground">
          <TrendingDown className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>لا توجد مصروفات في هذه القائمة.</p>
        </CardContent>
      </Card>
    );
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {expenses.map(exp => (
        <ExpenseCard
          key={exp.id}
          expense={exp}
          currency={currency}
          onEdit={() => onEdit(exp)}
          onDelete={() => onDelete(exp.id)}
          onMarkPaid={() => onMarkPaid(exp)}
          onSendWhatsapp={onSendWhatsapp ? () => onSendWhatsapp(exp) : undefined}
          highlight={highlightOverdue && new Date(exp.dueDate) < new Date()}
        />
      ))}
    </div>
  );
}

function ExpenseCard({
  expense, currency, onEdit, onDelete, onMarkPaid, onSendWhatsapp, highlight,
}: any) {
  const days = daysUntil(expense.dueDate);
  const isOverdue = expense.status === "pending" && days < 0;
  const isUrgent = expense.status === "pending" && days >= 0 && days <= 3;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`relative`}
    >
      <Card className={`overflow-hidden hover:shadow-md transition-all ${
        isOverdue ? "border-red-300 dark:border-red-800 bg-red-50/30 dark:bg-red-950/10"
        : isUrgent ? "border-amber-300 dark:border-amber-800 bg-amber-50/30 dark:bg-amber-950/10"
        : ""
      }`}>
        <div
          className="h-1.5"
          style={{ background: getCategoryColor(expense.category) }}
        />
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-2xl">{getCategoryIcon(expense.category)}</span>
              <div className="min-w-0">
                <h3 className="font-semibold truncate">{expense.title}</h3>
                <p className="text-xs text-muted-foreground">{getCategoryLabel(expense.category)}</p>
              </div>
            </div>
            {expense.isRecurring && (
              <Badge variant="outline" className="text-xs shrink-0">
                <Calendar className="w-3 h-3 ml-1" />
                {expense.recurrenceRule === "monthly" ? "شهري" : expense.recurrenceRule === "yearly" ? "سنوي" : "متكرر"}
              </Badge>
            )}
          </div>

          <div className="flex items-end justify-between mb-3">
            <div>
              <div className="text-2xl font-bold">{formatCurrency(expense.amount, expense.currency || currency)}</div>
            </div>
            {expense.status === "paid" ? (
              <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border-0">
                <Check className="w-3 h-3 ml-1" />
                مدفوع
              </Badge>
            ) : isOverdue ? (
              <Badge className="bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 border-0">
                <AlertTriangle className="w-3 h-3 ml-1" />
                متأخر {Math.abs(days)} يوم
              </Badge>
            ) : (
              <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 border-0">
                <Clock className="w-3 h-3 ml-1" />
                {days === 0 ? "اليوم" : days === 1 ? "غدًا" : `بعد ${days} يوم`}
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mb-3">
            <div>
              <span className="opacity-60">الاستحقاق:</span>
              <div className="font-medium text-foreground">{formatDate(expense.dueDate)}</div>
            </div>
            {expense.paidDate && (
              <div>
                <span className="opacity-60">الدفع:</span>
                <div className="font-medium text-foreground">{formatDate(expense.paidDate)}</div>
              </div>
            )}
            <div className="col-span-2 flex items-center gap-3">
              {expense.notifyInApp && (
                <span className="flex items-center gap-1"><Bell className="w-3 h-3" /> إشعار بالتطبيق</span>
              )}
              {expense.notifyWhatsapp && (
                <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3" /> واتساب</span>
              )}
              <span className="opacity-60 mr-auto">قبل {expense.notifyDaysBefore} يوم</span>
            </div>
          </div>

          {expense.notes && (
            <p className="text-xs text-muted-foreground italic mb-3 line-clamp-2 border-r-2 pr-2">{expense.notes}</p>
          )}

          <div className="flex flex-wrap gap-2 pt-2 border-t">
            {expense.status !== "paid" && (
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 h-8" onClick={onMarkPaid}>
                <Check className="w-3 h-3 ml-1" />
                تسجيل الدفع
              </Button>
            )}
            {onSendWhatsapp && expense.status !== "paid" && (
              <Button size="sm" variant="outline" className="h-8 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/30 text-emerald-700 border-emerald-200" onClick={onSendWhatsapp}>
                <Send className="w-3 h-3 ml-1" />
                واتساب
              </Button>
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
    </motion.div>
  );
}

function ExpenseDialog({
  open, onOpenChange, editing, onSave,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: Expense | null;
  onSave: (data: any) => void;
}) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("other");
  const [categoryId, setCategoryId] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceRule, setRecurrenceRule] = useState("monthly");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState("pending");
  const [paidDate, setPaidDate] = useState("");
  const [notifyDaysBefore, setNotifyDaysBefore] = useState("7");
  const [currency, setCurrency] = useState("EGP");
  const [notifyWhatsapp, setNotifyWhatsapp] = useState(true);
  const [notifyInApp, setNotifyInApp] = useState(true);
  const [notes, setNotes] = useState("");
  const [customCategories, setCustomCategories] = useState<any[]>([]);

  // Load custom categories
  useEffect(() => {
    categoriesApi.list("expense")
      .then(cats => setCustomCategories(cats || []))
      .catch(() => {});
  }, [open]);

   
  useEffect(() => {
    if (editing) {
      setTitle(editing.title);
      setCategory(editing.category);
      setCategoryId(editing.categoryId || "");
      setAmount(String(editing.amount));
      setCurrency(editing.currency || "EGP");
      setIsRecurring(editing.isRecurring);
      setRecurrenceRule(editing.recurrenceRule || "monthly");
      setDueDate(editing.dueDate.split("T")[0]);
      setStatus(editing.status);
      setPaidDate(editing.paidDate ? editing.paidDate.split("T")[0] : "");
      setNotifyDaysBefore(String(editing.notifyDaysBefore));
      setNotifyWhatsapp(editing.notifyWhatsapp);
      setNotifyInApp(editing.notifyInApp);
      setNotes(editing.notes || "");
    } else {
      setTitle(""); setCategory("other"); setCategoryId(""); setAmount(""); setCurrency("EGP");
      setIsRecurring(false); setRecurrenceRule("monthly");
      setDueDate(""); setStatus("pending"); setPaidDate("");
      setNotifyDaysBefore("7"); setNotifyWhatsapp(true); setNotifyInApp(true);
      setNotes("");
    }
  }, [editing, open]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !amount || !dueDate) {
      toast.error("الرجاء إدخال العنوان والمبلغ وتاريخ الاستحقاق");
      return;
    }
    onSave({
      title, category, categoryId, amount, currency, isRecurring, recurrenceRule,
      dueDate, status, paidDate, notifyDaysBefore, notifyWhatsapp, notifyInApp, notes,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "تعديل المصروف" : "إضافة مصروف جديد"}</DialogTitle>
          <DialogDescription>
            سجّل مصروفًا جديدًا مع تحديد موعد الاستحقاق وخيارات التنبيه
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="title">العنوان *</Label>
              <Input
                id="title"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="مثال: إيجار الشقة، ضريبة الإصلاح الزراعي"
                required
              />
            </div>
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
              <Label>التصنيف</Label>
              <Select
                value={categoryId || category}
                onValueChange={(v) => {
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
                  {EXPENSE_CATEGORIES.map(c => (
                    <SelectItem key={c.value} value={c.value}>{c.icon} {c.label}</SelectItem>
                  ))}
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
                تُدار التصنيفات المخصصة من الزر "التصنيفات" ←
              </p>
            </div>
            <div>
              <Label htmlFor="dueDate">تاريخ الاستحقاق *</Label>
              <Input
                id="dueDate"
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Recurrence */}
          <div className="flex items-center gap-3 p-4 rounded-xl border">
            <Switch checked={isRecurring} onCheckedChange={setIsRecurring} />
            <div className="flex-1">
              <Label className="cursor-pointer">مصروف متكرر</Label>
              <p className="text-xs text-muted-foreground">للإيجارات والاشتراكات والضرائب السنوية</p>
            </div>
            {isRecurring && (
              <Select value={recurrenceRule} onValueChange={setRecurrenceRule}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">شهري</SelectItem>
                  <SelectItem value="quarterly">ربع سنوي</SelectItem>
                  <SelectItem value="yearly">سنوي</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>الحالة</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">معلّق (لم يُدفع)</SelectItem>
                  <SelectItem value="paid">مدفوع</SelectItem>
                  <SelectItem value="cancelled">ملغى</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {status === "paid" && (
              <div>
                <Label htmlFor="paidDate">تاريخ الدفع</Label>
                <Input
                  id="paidDate"
                  type="date"
                  value={paidDate}
                  onChange={e => setPaidDate(e.target.value)}
                />
              </div>
            )}
          </div>

          {/* Notification settings */}
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 space-y-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-600" />
              <h4 className="font-semibold text-sm">إعدادات التنبيه</h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <Label htmlFor="notifyDays">تنبيه قبل (أيام)</Label>
                <Input
                  id="notifyDays"
                  type="number"
                  min="1"
                  max="60"
                  value={notifyDaysBefore}
                  onChange={e => setNotifyDaysBefore(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={notifyInApp} onCheckedChange={setNotifyInApp} />
                <Label className="cursor-pointer flex items-center gap-1">
                  <Bell className="w-3 h-3" />
                  إشعار بالتطبيق
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={notifyWhatsapp} onCheckedChange={setNotifyWhatsapp} />
                <Label className="cursor-pointer flex items-center gap-1">
                  <MessageCircle className="w-3 h-3" />
                  تنبيه واتساب
                </Label>
              </div>
            </div>
            {notifyWhatsapp && (
              <p className="text-xs text-amber-700 dark:text-amber-300">
                💡 سيتم إرسال تذكير على واتساب قبل {notifyDaysBefore} يوم من تاريخ الاستحقاق
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="notes">ملاحظات</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="تفاصيل إضافية، رقم الفاتورة، جهة الدفع..."
              rows={2}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button type="submit" className="bg-red-500 hover:bg-red-600">
              {editing ? "حفظ التعديلات" : "إضافة"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
