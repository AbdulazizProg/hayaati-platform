"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  FileText, Download, FileSpreadsheet, Loader2, CheckCircle2,
  Banknote, TrendingDown, BookOpen, Dumbbell, Printer,
} from "lucide-react";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  incomesApi, expensesApi, quranApi, exercisesApi, getUser,
} from "@/lib/firestore-data";
import { formatCurrency, formatDate, EXPENSE_CATEGORIES } from "@/lib/helpers";

// Port of server-side generateReportHTML - now runs entirely client-side
function generateReportHTML(data: any): string {
  const { user, summary, range } = data;
  const rangeLabel = range === "month" ? "شهري" : range === "year" ? "سنوي" : "كامل";
  const dateStr = new Intl.DateTimeFormat("ar-EG", { dateStyle: "full" }).format(new Date());

  const incomesRows = (data.incomes || []).map((i: any, idx: number) => `
    <tr>
      <td>${idx + 1}</td>
      <td>${i.title}</td>
      <td>${i.type === "salary" ? "راتب" : "أعمال خاصة"}</td>
      <td>${i.clientName || "—"}</td>
      <td>${formatCurrency(i.amount, user.currency)}</td>
      <td>${i.paymentStatus === "paid" ? "مسدد" : i.paymentStatus === "partial" ? "جزئي" : "غير مسدد"}</td>
      <td>${formatDate(i.paidDate || i.dueDate)}</td>
    </tr>
  `).join("");

  const expensesRows = (data.expenses || []).map((e: any, idx: number) => `
    <tr>
      <td>${idx + 1}</td>
      <td>${e.title}</td>
      <td>${EXPENSE_CATEGORIES.find(c => c.value === e.category)?.label || e.category}</td>
      <td>${formatCurrency(e.amount, user.currency)}</td>
      <td>${formatDate(e.dueDate)}</td>
      <td>${e.status === "paid" ? "مدفوع" : e.status === "overdue" ? "متأخر" : "معلّق"}</td>
      <td>${e.isRecurring ? (e.recurrenceRule === "monthly" ? "شهري" : e.recurrenceRule === "yearly" ? "سنوي" : "متكرر") : "مرة واحدة"}</td>
    </tr>
  `).join("");

  const quranRows = (data.quran || []).map((q: any) => `
    <tr>
      <td>${q.surahName}</td>
      <td>الجزء ${q.juz}</td>
      <td>${q.memStatus === "memorized" ? "محفوظة" : q.memStatus === "in_progress" ? "قيد الحفظ" : q.memStatus === "reviewed" ? "مُراجعة" : "لم يبدأ"}</td>
      <td>${q.readStatus === "read" ? "مقروءة" : q.readStatus === "reading" ? "قيد القراءة" : "غير مقروءة"}</td>
      <td>${q.pagesMemorized}/${q.totalPages}</td>
      <td>${q.reviewCount}</td>
    </tr>
  `).join("");

  const exerciseRows = (data.exercises || []).map((e: any) => `
    <tr>
      <td>${formatDate(e.date)}</td>
      <td>${e.title}</td>
      <td>${e.type}</td>
      <td>${e.durationMin ? e.durationMin + " دقيقة" : "—"}</td>
      <td>${e.reps ? e.reps + " تكرار" : "—"}</td>
      <td>${e.distanceKm ? e.distanceKm + " كم" : "—"}</td>
      <td>${e.caloriesBurned ? e.caloriesBurned + " سعرة" : "—"}</td>
    </tr>
  `).join("");

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<title>تقرير ${rangeLabel} - منصة حياتي</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;600;700;800&family=Amiri:wght@400;700&display=swap');
  * { font-family: 'Cairo', 'Tahoma', sans-serif; box-sizing: border-box; }
  body { direction: rtl; padding: 32px; color: #1a2e25; line-height: 1.7; background: #fff; }
  .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #0d9488; padding-bottom: 16px; margin-bottom: 24px; }
  .header h1 { color: #0d9488; font-size: 26px; margin: 0; font-weight: 800; }
  .header .meta { text-align: left; color: #555; font-size: 13px; }
  .section { margin-bottom: 28px; page-break-inside: avoid; }
  .section-title { color: #0d9488; font-size: 18px; font-weight: 700; margin-bottom: 12px; padding-right: 10px; border-right: 4px solid #0d9488; }
  .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
  .stat-card { background: #f0fdf9; border: 1px solid #ccfbef; border-radius: 10px; padding: 14px; text-align: center; }
  .stat-card .label { color: #555; font-size: 12px; margin-bottom: 6px; }
  .stat-card .value { color: #0d9488; font-size: 18px; font-weight: 700; }
  .stat-card.danger .value { color: #dc2626; }
  .stat-card.success .value { color: #16a34a; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { background: #0d9488; color: #fff; padding: 8px 6px; text-align: right; font-weight: 600; }
  td { padding: 7px 6px; border-bottom: 1px solid #e5e7eb; }
  tr:nth-child(even) { background: #f9fafb; }
  .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #e5e7eb; text-align: center; color: #888; font-size: 11px; }
  .quran-quote { background: linear-gradient(135deg, #f0fdf9, #fef3c7); padding: 16px; border-radius: 12px; text-align: center; font-family: 'Amiri', serif; font-size: 18px; color: #0d9488; margin-bottom: 20px; }
  @media print {
    body { padding: 0; }
    .no-print { display: none; }
  }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>تقرير منصة حياتي</h1>
      <div style="color:#555; font-size: 13px;">${user.name} | تقرير ${rangeLabel}</div>
    </div>
    <div class="meta">
      <div>تاريخ الإصدار: ${dateStr}</div>
      <div>منصة الإدارة الشخصية</div>
    </div>
  </div>

  <div class="quran-quote">﴿ وَقُل رَّبِّ زِدْنِي عِلْمًا ﴾</div>

  ${summary ? `
  <div class="section">
    <div class="section-title">الملخص المالي</div>
    <div class="summary-grid">
      <div class="stat-card success"><div class="label">إجمالي الإيرادات</div><div class="value">${formatCurrency(summary.totalIncome, user.currency)}</div></div>
      <div class="stat-card danger"><div class="label">إجمالي المصروفات</div><div class="value">${formatCurrency(summary.totalExpense, user.currency)}</div></div>
      <div class="stat-card ${summary.net >= 0 ? "success" : "danger"}"><div class="label">صافي</div><div class="value">${formatCurrency(summary.net, user.currency)}</div></div>
      <div class="stat-card"><div class="label">مديونيات مستحقة</div><div class="value">${formatCurrency(summary.debts, user.currency)}</div></div>
    </div>
  </div>
  ` : ""}

  ${data.incomes && data.incomes.length > 0 ? `
  <div class="section">
    <div class="section-title">تفاصيل الإيرادات</div>
    <table>
      <thead>
        <tr><th>#</th><th>العنوان</th><th>النوع</th><th>العميل</th><th>المبلغ</th><th>حالة السداد</th><th>التاريخ</th></tr>
      </thead>
      <tbody>${incomesRows}</tbody>
    </table>
  </div>
  ` : ""}

  ${data.expenses && data.expenses.length > 0 ? `
  <div class="section">
    <div class="section-title">تفاصيل المصروفات</div>
    <table>
      <thead>
        <tr><th>#</th><th>العنوان</th><th>الفئة</th><th>المبلغ</th><th>تاريخ الاستحقاق</th><th>الحالة</th><th>التكرار</th></tr>
      </thead>
      <tbody>${expensesRows}</tbody>
    </table>
  </div>
  ` : ""}

  ${data.quran && data.quran.length > 0 ? `
  <div class="section">
    <div class="section-title">متابعة القرآن الكريم</div>
    <table>
      <thead>
        <tr><th>السورة</th><th>الجزء</th><th>الحفظ</th><th>القراءة</th><th>الصفحات</th><th>عدد المراجعات</th></tr>
      </thead>
      <tbody>${quranRows}</tbody>
    </table>
  </div>
  ` : ""}

  ${data.exercises && data.exercises.length > 0 ? `
  <div class="section">
    <div class="section-title">سجل التمارين الرياضية</div>
    <table>
      <thead>
        <tr><th>التاريخ</th><th>التمرين</th><th>النوع</th><th>المدة</th><th>التكرارات</th><th>المسافة</th><th>السعرات</th></tr>
      </thead>
      <tbody>${exerciseRows}</tbody>
    </table>
  </div>
  ` : ""}

  <div class="footer">
    تم إنشاء هذا التقرير بواسطة منصة حياتي للإدارة الشخصية | ${dateStr}
  </div>
</body>
</html>`;
}

export function ReportsSection() {
  const [format, setFormat] = useState<"pdf" | "word">("pdf");
  const [range, setRange] = useState("month");
  const [include, setInclude] = useState<string[]>(["incomes", "expenses", "quran", "exercises"]);
  const [generating, setGenerating] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);

  const toggleInclude = (key: string) => {
    setInclude(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const generate = async () => {
    if (include.length === 0) {
      toast.error("اختر على الأقل قسمًا واحدًا للتقرير");
      return;
    }
    setGenerating(true);
    try {
      const user = await getUser();
      if (!user) {
        throw new Error("لا يوجد مستخدم");
      }

      const now = new Date();
      let startRange: Date;
      if (range === "month") startRange = new Date(now.getFullYear(), now.getMonth(), 1);
      else if (range === "year") startRange = new Date(now.getFullYear(), 0, 1);
      else startRange = new Date(2000, 0, 1);

      const [allIncomes, allExpenses, quran, exercises] = await Promise.all([
        incomesApi.list(),
        expensesApi.list(),
        quranApi.list(),
        exercisesApi.list(),
      ]);

      // Sort by createdAt desc / dueDate desc / surahNumber asc / date desc (mirrors API behavior)
      const sortedIncomes = [...allIncomes].sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
      const sortedExpenses = [...allExpenses].sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime());
      const sortedQuran = [...quran].sort((a, b) => a.surahNumber - b.surahNumber);
      const sortedExercises = [...exercises].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      const filteredIncomes = sortedIncomes.filter(i => !i.paidDate || new Date(i.paidDate) >= startRange);
      const filteredExpenses = sortedExpenses.filter(e => !e.paidDate || new Date(e.paidDate) >= startRange);
      const filteredExercises = sortedExercises.filter(e => new Date(e.date) >= startRange);

      const totalIncome = filteredIncomes.filter(i => i.paymentStatus === "paid").reduce((s, i) => s + i.amount, 0);
      const totalExpense = filteredExpenses.filter(e => e.status === "paid").reduce((s, e) => s + e.amount, 0);
      const debts = sortedIncomes
        .filter(i => i.type === "freelance" && (i.paymentStatus === "unpaid" || i.paymentStatus === "partial"))
        .reduce((s, i) => s + (i.amount - i.paidAmount), 0);

      const data: any = {
        user: { name: user.name, currency: user.currency },
        range,
        summary: { totalIncome, totalExpense, net: totalIncome - totalExpense, debts },
      };

      if (include.includes("incomes")) data.incomes = filteredIncomes;
      if (include.includes("expenses")) data.expenses = filteredExpenses;
      if (include.includes("quran")) data.quran = sortedQuran;
      if (include.includes("exercises")) data.exercises = filteredExercises;

      const html = generateReportHTML(data);

      if (format === "word") {
        // Download as .doc
        const blob = new Blob([html], { type: "application/msword;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `hayaati-report-${range}.doc`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("تم تنزيل ملف Word");
      } else {
        // For PDF: open in new window for printing
        setPreviewHtml(html);
        toast.success("تم توليد التقرير - استخدم زر الطباعة لحفظه PDF");
      }
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setGenerating(false);
    }
  };

  const printReport = () => {
    if (!previewHtml) return;
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(previewHtml);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 500);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <FileText className="w-8 h-8 text-stone-600" />
          التقارير والتصدير
        </h1>
        <p className="text-muted-foreground mt-1">
          صدّر تقارير شاملة بصيغة PDF أو Word بدعم كامل للغة العربية
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Config card */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>إعدادات التقرير</CardTitle>
            <CardDescription>اختر التنسيق والفترة والأقسام</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Format */}
            <div>
              <Label className="mb-2 block">تنسيق التقرير</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormat("pdf")}
                  className={`p-4 rounded-xl border-2 transition-all text-right ${
                    format === "pdf" ? "border-red-500 bg-red-50 dark:bg-red-950/30" : "border-border"
                  }`}
                >
                  <FileText className="w-6 h-6 mb-2 text-red-500" />
                  <div className="font-semibold">PDF</div>
                  <div className="text-xs text-muted-foreground">للطباعة والمشاركة</div>
                </button>
                <button
                  type="button"
                  onClick={() => setFormat("word")}
                  className={`p-4 rounded-xl border-2 transition-all text-right ${
                    format === "word" ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30" : "border-border"
                  }`}
                >
                  <FileSpreadsheet className="w-6 h-6 mb-2 text-blue-500" />
                  <div className="font-semibold">Word</div>
                  <div className="text-xs text-muted-foreground">للتحرير والتعديل</div>
                </button>
              </div>
            </div>

            {/* Range */}
            <div>
              <Label className="mb-2 block">الفترة الزمنية</Label>
              <Tabs value={range} onValueChange={setRange}>
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="month">شهري</TabsTrigger>
                  <TabsTrigger value="year">سنوي</TabsTrigger>
                  <TabsTrigger value="all">كامل السجل</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {/* Sections */}
            <div>
              <Label className="mb-2 block">الأقسام المُضمّنة</Label>
              <div className="grid grid-cols-2 gap-2">
                <SectionToggle
                  icon={<Banknote className="w-4 h-4" />}
                  label="الإيرادات"
                  active={include.includes("incomes")}
                  onClick={() => toggleInclude("incomes")}
                  color="emerald"
                />
                <SectionToggle
                  icon={<TrendingDown className="w-4 h-4" />}
                  label="المصروفات"
                  active={include.includes("expenses")}
                  onClick={() => toggleInclude("expenses")}
                  color="red"
                />
                <SectionToggle
                  icon={<BookOpen className="w-4 h-4" />}
                  label="القرآن الكريم"
                  active={include.includes("quran")}
                  onClick={() => toggleInclude("quran")}
                  color="teal"
                />
                <SectionToggle
                  icon={<Dumbbell className="w-4 h-4" />}
                  label="التمارين"
                  active={include.includes("exercises")}
                  onClick={() => toggleInclude("exercises")}
                  color="purple"
                />
              </div>
            </div>

            <Button
              onClick={generate}
              disabled={generating}
              className="w-full py-6 text-lg bg-stone-700 hover:bg-stone-800"
            >
              {generating ? (
                <><Loader2 className="w-5 h-5 ml-2 animate-spin" />جاري التوليد...</>
              ) : (
                <><Download className="w-5 h-5 ml-2" />توليد التقرير</>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Tips card */}
        <Card className="bg-gradient-to-br from-stone-50 to-amber-50 dark:from-stone-900 dark:to-amber-950/30 border-stone-200 dark:border-stone-800">
          <CardHeader>
            <CardTitle className="text-base">معلومات عن التقارير</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
              <p className="text-muted-foreground">تقارير احترافية بخطوط عربية أنيقة (Cairo + Amiri)</p>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
              <p className="text-muted-foreground">تصدير PDF عبر نافذة الطباعة بدعم RTL</p>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
              <p className="text-muted-foreground">ملف Word قابل للتحرير في Microsoft Word</p>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
              <p className="text-muted-foreground">يضمّن ملخصًا ماليًا وجداول تفصيلية لكل قسم</p>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
              <p className="text-muted-foreground">آية قرآنية في رأس كل تقرير للبركة</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Preview / Print */}
      {previewHtml && format === "pdf" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-red-500" />
                    معاينة التقرير
                  </CardTitle>
                  <CardDescription>اضغط طباعة ثم اختر "حفظ كـ PDF"</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button onClick={printReport} className="bg-red-500 hover:bg-red-600">
                    <Printer className="w-4 h-4 ml-2" />
                    طباعة / حفظ PDF
                  </Button>
                  <Button variant="outline" onClick={() => setPreviewHtml(null)}>
                    إغلاق
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <iframe
                srcDoc={previewHtml}
                className="w-full h-[600px] rounded-lg border"
                title="معاينة التقرير"
              />
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}

function SectionToggle({
  icon, label, active, onClick, color,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  color: string;
}) {
  const colors: Record<string, string> = {
    emerald: "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300",
    red: "border-red-500 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300",
    teal: "border-teal-500 bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300",
    purple: "border-purple-500 bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`p-3 rounded-xl border-2 transition-all flex items-center gap-2 text-sm ${
        active ? colors[color] : "border-border text-muted-foreground"
      }`}
    >
      {icon}
      <span className="font-medium">{label}</span>
      {active && <CheckCircle2 className="w-4 h-4 mr-auto" />}
    </button>
  );
}
