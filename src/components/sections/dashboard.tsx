"use client";

import { useState, useEffect, useCallback } from "react";
import {
  TrendingUp, TrendingDown, Wallet, AlertTriangle, Bell,
  BookOpen, Dumbbell, ArrowLeftRight, Calendar, Sparkles,
  CheckCircle2, Clock, XCircle, Target, Banknote,
} from "lucide-react";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { formatCurrency, formatDate, daysUntil, relativeDay, getCategoryIcon, getCategoryLabel, getCategoryColor } from "@/lib/helpers";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { getDashboard } from "@/lib/firestore-data";

interface DashboardData {
  user: any;
  summary: {
    totalIncomeThisMonth: number;
    totalSalaryThisMonth: number;
    totalFreelanceThisMonth: number;
    totalExpensesThisMonth: number;
    netThisMonth: number;
    totalDebts: number;
    outstandingDebtsCount: number;
    totalPendingExpenses: number;
    pendingExpensesCount: number;
    overdueExpensesCount: number;
    upcomingExpenses: any[];
    notifications: any[];
    unreadNotifications: number;
    budget: { monthly: number; used: number; remaining: number; usedPercent: number };
    quran: { memorized: number; inProgress: number; total: number };
    exercises: { countThisMonth: number; totalMinutes: number; totalCalories: number };
    year: { totalIncome: number; totalExpenses: number; net: number };
  } | null;
}

export function DashboardSection({ onNavigate }: { onNavigate: (s: any) => void }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const json = await getDashboard();
      setData(json);
    } catch (e: any) {
      toast.error("تعذّر تحميل البيانات");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading || !data || !data.summary) {
    return (
      <div className="space-y-6">
        <SkeletonHeader />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="animate-pulse"><CardContent className="p-6 h-32" /></Card>
          ))}
        </div>
      </div>
    );
  }

  const s = data.summary;
  const currency = data.user?.currency || "EGP";
  const netPositive = s.netThisMonth >= 0;

  return (
    <div className="space-y-6">
      {/* Hero greeting card with profile image */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 dark:from-emerald-800 dark:via-teal-800 dark:to-emerald-900 p-6 md:p-8 shadow-xl"
      >
        {/* Decorative shapes */}
        <div className="absolute top-0 left-0 w-64 h-64 bg-white/5 rounded-full -translate-y-32 -translate-x-32" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-amber-400/10 rounded-full translate-y-48 translate-x-48" />
        <motion.div
          className="absolute top-1/2 left-1/4 w-2 h-2 bg-amber-300/60 rounded-full"
          animate={{ y: [0, -15, 0], opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
        <motion.div
          className="absolute top-1/3 right-1/3 w-1.5 h-1.5 bg-white/40 rounded-full"
          animate={{ y: [0, 10, 0], opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 4, repeat: Infinity, delay: 1 }}
        />

        <div className="relative flex flex-col md:flex-row md:items-center gap-6">
          {/* Profile image with effects */}
          <div className="relative shrink-0 mx-auto md:mx-0">
            <motion.div
              className="absolute -inset-1.5 rounded-full"
              style={{ background: "conic-gradient(from 0deg, #fbbf24, #ffffff, #fbbf24, #ffffff, #fbbf24)" }}
              animate={{ rotate: 360 }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            />
            <div className="relative w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden border-4 border-white/40 shadow-2xl">
              <img src="profile.png" alt="profile" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-tr from-black/10 to-transparent" />
            </div>
            {/* Online badge */}
            <div className="absolute -bottom-1 -right-1 bg-emerald-400 rounded-full p-1.5 border-2 border-white shadow-lg">
              <Sparkles className="w-3 h-3 text-white" />
            </div>
          </div>

          {/* Greeting text */}
          <div className="flex-1 text-center md:text-right text-white">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <p className="text-emerald-100 text-sm mb-1">
                {new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}
              </p>
              <h1 className="text-2xl md:text-3xl font-bold mb-2">
                أهلاً بك، {data.user?.name || "صديقي"} 👋
              </h1>
              <p className="text-emerald-50 text-sm md:text-base">
                {netPositive
                  ? `أداؤك المالي هذا الشهر إيجابي - صافي ${formatCurrency(s.netThisMonth, currency)} 🌟`
                  : `ركّز على تقليل المصروفات هذا الشهر - العجز ${formatCurrency(Math.abs(s.netThisMonth), currency)}`}
              </p>
            </motion.div>
          </div>

          {/* Quick actions */}
          <div className="flex md:flex-col gap-2 shrink-0">
            <Button
              onClick={() => onNavigate("incomes")}
              className="bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white border border-white/30 shadow-lg"
              size="sm"
            >
              <Banknote className="w-4 h-4 ml-1" />
              إيراد
            </Button>
            <Button
              onClick={() => onNavigate("expenses")}
              className="bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white border border-white/30 shadow-lg"
              size="sm"
            >
              <TrendingDown className="w-4 h-4 ml-1" />
              مصروف
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatCard
          title="إيرادات الشهر"
          value={formatCurrency(s.totalIncomeThisMonth, currency)}
          icon={<TrendingUp className="w-5 h-5" />}
          accent="emerald"
          sub={`${formatCurrency(s.totalSalaryThisMonth, currency)} راتب + ${formatCurrency(s.totalFreelanceThisMonth, currency)} أعمال`}
        />
        <StatCard
          title="مصروفات الشهر"
          value={formatCurrency(s.totalExpensesThisMonth, currency)}
          icon={<TrendingDown className="w-5 h-5" />}
          accent="red"
          sub={`${s.pendingExpensesCount} مصروف معلّق`}
        />
        <StatCard
          title="صافي الشهر"
          value={formatCurrency(s.netThisMonth, currency)}
          icon={<Wallet className="w-5 h-5" />}
          accent={netPositive ? "emerald" : "red"}
          sub={netPositive ? "فائض إيجابي" : "عجز هذا الشهر"}
        />
        <StatCard
          title="مديونيات مستحقة"
          value={formatCurrency(s.totalDebts, currency)}
          icon={<AlertTriangle className="w-5 h-5" />}
          accent={s.totalDebts > 0 ? "amber" : "neutral"}
          sub={`${s.outstandingDebtsCount} عمل غير مسدد`}
          onClick={() => onNavigate("incomes")}
        />
      </div>

      {/* Budget + Year overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5 text-primary" />
                الميزانية الشهرية
              </CardTitle>
              {s.budget.monthly > 0 && (
                <Badge variant={s.budget.usedPercent >= 100 ? "destructive" : s.budget.usedPercent >= 80 ? "secondary" : "outline"}>
                  {Math.round(s.budget.usedPercent)}%
                </Badge>
              )}
            </div>
            <CardDescription>
              {s.budget.monthly > 0
                ? `المتبقي ${formatCurrency(s.budget.remaining, currency)} من ميزانية ${formatCurrency(s.budget.monthly, currency)}`
                : "لم تُحدد ميزانية بعد - يمكنك ضبطها من الإعدادات"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {s.budget.monthly > 0 ? (
              <div className="space-y-2">
                <Progress
                  value={Math.min(s.budget.usedPercent, 100)}
                  className="h-3"
                  indicatorClassName={s.budget.usedPercent >= 100 ? "bg-red-500" : s.budget.usedPercent >= 80 ? "bg-amber-500" : "bg-emerald-500"}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>المستخدم: {formatCurrency(s.budget.used, currency)}</span>
                  <span>الميزانية: {formatCurrency(s.budget.monthly, currency)}</span>
                </div>
                {s.budget.usedPercent >= 80 && (
                  <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg text-sm text-amber-700 dark:text-amber-300 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>اقتربت من حد الميزانية! يُنصح بمراجعة المصروفات القادمة.</span>
                  </div>
                )}
              </div>
            ) : (
              <Button onClick={() => onNavigate("settings")} variant="outline" className="w-full">
                ضبط الميزانية الشهرية
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="w-4 h-4 text-primary" />
              ملخص السنة
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">إجمالي الإيرادات</span>
              <span className="font-bold text-emerald-600">{formatCurrency(s.year.totalIncome, currency)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">إجمالي المصروفات</span>
              <span className="font-bold text-red-500">{formatCurrency(s.year.totalExpenses, currency)}</span>
            </div>
            <div className="border-t pt-2 flex justify-between items-center text-sm">
              <span className="text-muted-foreground font-medium">الصافي</span>
              <span className={`font-bold ${s.year.net >= 0 ? "text-emerald-600" : "text-red-500"}`}>
                {formatCurrency(s.year.net, currency)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Upcoming payments + Today's tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Upcoming payments */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-500" />
                المدفوعات القادمة
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => onNavigate("expenses")}>
                عرض الكل
              </Button>
            </div>
            <CardDescription>
              {s.overdueExpensesCount > 0 && (
                <span className="text-red-500 font-medium">⚠️ لديك {s.overdueExpensesCount} مصروف متأخر! </span>
              )}
              المدفوعات المستحقة خلال 30 يومًا القادمة
            </CardDescription>
          </CardHeader>
          <CardContent>
            {s.upcomingExpenses.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-emerald-500" />
                <p>لا توجد مدفوعات قادمة خلال 30 يومًا</p>
              </div>
            ) : (
              <div className="space-y-2">
                {s.upcomingExpenses.map(exp => {
                  const days = daysUntil(exp.dueDate);
                  const isOverdue = days < 0;
                  const isUrgent = days >= 0 && days <= 3;
                  return (
                    <motion.div
                      key={exp.id}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`flex items-center justify-between p-3 rounded-xl border ${
                        isOverdue ? "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800"
                        : isUrgent ? "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800"
                        : "bg-card border-border"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-2xl">{getCategoryIcon(exp.category)}</span>
                        <div className="min-w-0">
                          <div className="font-medium truncate">{exp.title}</div>
                          <div className="text-xs text-muted-foreground">
                            {getCategoryLabel(exp.category)} • {relativeDay(exp.dueDate)}
                          </div>
                        </div>
                      </div>
                      <div className="text-left shrink-0">
                        <div className="font-bold">{formatCurrency(exp.amount, currency)}</div>
                        <Badge variant={isOverdue ? "destructive" : isUrgent ? "secondary" : "outline"} className="text-xs">
                          {isOverdue ? `متأخر ${Math.abs(days)} يوم` : days === 0 ? "اليوم" : `${days} يوم`}
                        </Badge>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quran + Exercise summary */}
        <div className="space-y-4">
          <Card className="bg-gradient-to-br from-emerald-500 to-emerald-700 text-white border-0">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-white">
                <BookOpen className="w-5 h-5" />
                القرآن الكريم
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="text-3xl font-bold">{s.quran.memorized}</div>
              <p className="text-emerald-50 text-sm">سورة محفوظة من {s.quran.total || 103} سورة في خطتك</p>
              {s.quran.inProgress > 0 && (
                <div className="text-xs text-emerald-100 mt-2">
                  {s.quran.inProgress} سورة قيد الحفظ
                </div>
              )}
              <Button
                onClick={() => onNavigate("quran")}
                variant="secondary"
                size="sm"
                className="w-full mt-3 bg-white/20 hover:bg-white/30 text-white border-0"
              >
                متابعة الحفظ
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Dumbbell className="w-5 h-5 text-purple-600" />
                التمارين هذا الشهر
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-2xl font-bold text-purple-600">{s.exercises.countThisMonth}</div>
                  <div className="text-xs text-muted-foreground">جلسة</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-600">{s.exercises.totalMinutes}</div>
                  <div className="text-xs text-muted-foreground">دقيقة</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-purple-600">{s.exercises.totalCalories}</div>
                  <div className="text-xs text-muted-foreground">سعرة</div>
                </div>
              </div>
              <Button onClick={() => onNavigate("exercises")} variant="outline" size="sm" className="w-full mt-3">
                تسجيل تمرين
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent notifications */}
      {s.notifications.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-500" />
                آخر التنبيهات
                {s.unreadNotifications > 0 && (
                  <Badge className="bg-amber-500">{s.unreadNotifications} جديد</Badge>
                )}
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={() => onNavigate("notifications")}>
                عرض الكل
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {s.notifications.slice(0, 6).map(n => (
                <div
                  key={n.id}
                  className={`flex items-start gap-3 p-3 rounded-lg ${
                    n.status === "pending" ? "bg-amber-50 dark:bg-amber-950/20" : "bg-muted/50"
                  }`}
                >
                  <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                    n.status === "pending" ? "bg-amber-500 animate-pulse" : "bg-muted-foreground"
                  }`} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">{n.title}</div>
                    <div className="text-xs text-muted-foreground mt-1">{n.message}</div>
                  </div>
                  <div className="text-xs text-muted-foreground shrink-0">
                    {formatDate(n.scheduledFor)}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Inspirational quote */}
      <Card className="bg-gradient-to-br from-amber-50 to-emerald-50 dark:from-amber-950/30 dark:to-emerald-950/30 border-amber-200 dark:border-amber-800">
        <CardContent className="p-6 text-center">
          <Sparkles className="w-6 h-6 mx-auto text-amber-500 mb-2" />
          <p className="font-quran text-xl text-emerald-700 dark:text-emerald-300 leading-loose">
            ﴿ وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا ۝ وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ ﴾
          </p>
          <p className="text-xs text-muted-foreground mt-2">سورة الطلاق - الآيتان 2-3</p>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  title, value, icon, accent, sub, onClick,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  accent: "emerald" | "red" | "amber" | "neutral";
  sub?: string;
  onClick?: () => void;
}) {
  const colors = {
    emerald: "from-emerald-500/10 to-emerald-500/5 text-emerald-600 border-emerald-200 dark:border-emerald-800",
    red: "from-red-500/10 to-red-500/5 text-red-500 border-red-200 dark:border-red-800",
    amber: "from-amber-500/10 to-amber-500/5 text-amber-600 border-amber-200 dark:border-amber-800",
    neutral: "from-muted to-muted/50 text-muted-foreground border-border",
  };
  return (
    <motion.div
      whileHover={onClick ? { scale: 1.02 } : {}}
      onClick={onClick}
      className={`cursor-pointer`}
    >
      <Card className={`bg-gradient-to-br ${colors[accent]} border h-full`}>
        <CardContent className="p-4 md:p-5">
          <div className="flex items-start justify-between mb-2">
            <p className="text-xs md:text-sm text-muted-foreground font-medium">{title}</p>
            <div className={`p-1.5 rounded-lg bg-background/50`}>{icon}</div>
          </div>
          <div className="text-xl md:text-2xl font-bold text-foreground truncate">{value}</div>
          {sub && <p className="text-xs text-muted-foreground mt-1 truncate">{sub}</p>}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function SkeletonHeader() {
  return (
    <div className="space-y-3">
      <div className="h-10 bg-muted rounded animate-pulse w-64" />
      <div className="h-4 bg-muted rounded animate-pulse w-96" />
    </div>
  );
}
