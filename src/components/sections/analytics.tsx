"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  BarChart3, TrendingUp, TrendingDown, Wallet, PieChart, BarChart,
  AlertTriangle, ArrowUpRight, ArrowDownRight,
} from "lucide-react";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart as ReBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart as RePieChart, Pie, Cell, Legend, LineChart, Line, Area, AreaChart,
} from "recharts";
import { formatCurrency } from "@/lib/helpers";
import { toast } from "sonner";
import { getAnalytics } from "@/lib/firestore-data";

export function AnalyticsSection() {
  const [data, setData] = useState<any>(null);
  const [range, setRange] = useState("month");

  const load = useCallback(async () => {
    try {
      const json = await getAnalytics(range);
      setData(json);
    } catch (e: any) {
      toast.error("تعذّر تحميل التحليلات");
    }
  }, [range]);

   
  useEffect(() => { load(); }, [load]);

  if (!data) {
    return (
      <div className="space-y-6">
        <div className="h-10 bg-muted rounded animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="animate-pulse"><CardContent className="p-6 h-64" /></Card>
          ))}
        </div>
      </div>
    );
  }

  const currency = "EGP";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <BarChart3 className="w-8 h-8 text-teal-600" />
            التحليلات الإحصائية
          </h1>
          <p className="text-muted-foreground mt-1">
            تحليل تفصيلي لإيراداتك ومصروفاتك ومديونياتك
          </p>
        </div>
        <Tabs value={range} onValueChange={setRange}>
          <TabsList>
            <TabsTrigger value="month">شهري</TabsTrigger>
            <TabsTrigger value="year">سنوي</TabsTrigger>
            <TabsTrigger value="all">الكل</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="إجمالي الإيرادات"
          value={formatCurrency(data.totalIncome, currency)}
          icon={<TrendingUp className="w-5 h-5" />}
          color="emerald"
        />
        <StatCard
          title="إجمالي المصروفات"
          value={formatCurrency(data.totalExpense, currency)}
          icon={<TrendingDown className="w-5 h-5" />}
          color="red"
        />
        <StatCard
          title="الصافي"
          value={formatCurrency(data.net, currency)}
          icon={<Wallet className="w-5 h-5" />}
          color={data.net >= 0 ? "emerald" : "red"}
        />
        <StatCard
          title="مديونيات مستحقة"
          value={formatCurrency(data.outstandingDebts.reduce((s: number, d: any) => s + d.remaining, 0), currency)}
          icon={<AlertTriangle className="w-5 h-5" />}
          color="amber"
        />
      </div>

      {/* Monthly trend chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart className="w-5 h-5 text-teal-600" />
            الاتجاه الشهري (آخر 6 أشهر)
          </CardTitle>
          <CardDescription>مقارنة الإيرادات والمصروفات والصافي شهريًا</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <ReBarChart data={data.monthlyTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} />
              <YAxis stroke="var(--muted-foreground)" fontSize={12} />
              <Tooltip
                contentStyle={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: "12px",
                  direction: "rtl",
                }}
                formatter={(v: number) => formatCurrency(v, currency)}
              />
              <Legend formatter={(v) => <span style={{ color: "var(--foreground)" }}>{v}</span>} />
              <Bar dataKey="income" name="الإيرادات" fill="#0d9488" radius={[6, 6, 0, 0]} />
              <Bar dataKey="expense" name="المصروفات" fill="#dc2626" radius={[6, 6, 0, 0]} />
              <Bar dataKey="net" name="الصافي" fill="#65a30d" radius={[6, 6, 0, 0]} />
            </ReBarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Income by type */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <PieChart className="w-5 h-5 text-emerald-600" />
              توزيع الإيرادات حسب النوع
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <RePieChart>
                <Pie
                  data={[
                    { name: "راتب", value: data.incomeByType.salary },
                    { name: "أعمال خاصة", value: data.incomeByType.freelance },
                  ]}
                  dataKey="value"
                  nameKey="name"
                  cx="50%" cy="50%"
                  outerRadius={90}
                  label={(entry) => `${entry.name}: ${formatCurrency(entry.value, currency)}`}
                >
                  <Cell fill="#0d9488" />
                  <Cell fill="#65a30d" />
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v, currency)} />
              </RePieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-2 mt-4">
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30">
                <div className="text-xs text-muted-foreground">راتب</div>
                <div className="font-bold text-emerald-600">{formatCurrency(data.incomeByType.salary, currency)}</div>
              </div>
              <div className="p-3 rounded-lg bg-lime-50 dark:bg-lime-950/30">
                <div className="text-xs text-muted-foreground">أعمال خاصة</div>
                <div className="font-bold text-lime-600">{formatCurrency(data.incomeByType.freelance, currency)}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Top expense categories */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <PieChart className="w-5 h-5 text-red-500" />
              أكثر المصروفات حسب الفئة
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.topExpenseCategories.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">لا توجد بيانات</div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={250}>
                  <RePieChart>
                    <Pie
                      data={data.topExpenseCategories}
                      dataKey="amount"
                      nameKey="name"
                      cx="50%" cy="50%"
                      outerRadius={90}
                      label={(entry) => `${entry.name}`}
                    >
                      {data.topExpenseCategories.map((c: any, i: number) => (
                        <Cell key={i} fill={c.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrency(v, currency)} />
                  </RePieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5 mt-3 max-h-32 overflow-y-auto">
                  {data.topExpenseCategories.slice(0, 5).map((c: any, i: number) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <span>{c.icon}</span>
                        <span>{c.name}</span>
                      </span>
                      <span className="font-medium">{formatCurrency(c.amount, currency)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top income sources */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ArrowUpRight className="w-5 h-5 text-emerald-600" />
            أعلى مصادر الإيرادات
          </CardTitle>
          <CardDescription>العملاء أو المصادر الأكثر ربحًا</CardDescription>
        </CardHeader>
        <CardContent>
          {data.topIncomes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">لا توجد بيانات</div>
          ) : (
            <div className="space-y-3">
              {data.topIncomes.map((item: any, i: number) => {
                const max = data.topIncomes[0].amount;
                const percent = (item.amount / max) * 100;
                return (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-700 dark:text-emerald-300 font-bold text-sm shrink-0">
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-medium truncate">{item.name}</span>
                        <span className="text-sm font-bold text-emerald-600 shrink-0">{formatCurrency(item.amount, currency)}</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${percent}%` }}
                          transition={{ duration: 0.6, delay: i * 0.1 }}
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top expense items */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ArrowDownRight className="w-5 h-5 text-red-500" />
            أعلى المصروفات الفردية
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.topExpenses.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">لا توجد بيانات</div>
          ) : (
            <div className="space-y-3">
              {data.topExpenses.map((item: any, i: number) => {
                const max = data.topExpenses[0].amount;
                const percent = (item.amount / max) * 100;
                return (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-950 flex items-center justify-center text-red-700 dark:text-red-300 font-bold text-sm shrink-0">
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-medium truncate">{item.name}</span>
                        <span className="text-sm font-bold text-red-500 shrink-0">{formatCurrency(item.amount, currency)}</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${percent}%` }}
                          transition={{ duration: 0.6, delay: i * 0.1 }}
                          className="h-full bg-gradient-to-r from-red-500 to-orange-500 rounded-full"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Outstanding debts */}
      {data.outstandingDebts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              المديونيات المستحقة
            </CardTitle>
            <CardDescription>أعمال خاصة لم تُسدد بالكامل</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.outstandingDebts.map((d: any, i: number) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
                  <div>
                    <div className="font-medium text-sm">{d.title}</div>
                    <div className="text-xs text-muted-foreground">{d.client || "عميل"}</div>
                  </div>
                  <div className="text-left">
                    <div className="font-bold text-amber-700 dark:text-amber-300">{formatCurrency(d.remaining, currency)}</div>
                    <div className="text-xs text-muted-foreground">من {formatCurrency(d.total, currency)}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatCard({
  title, value, icon, color,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  color: "emerald" | "red" | "amber" | "teal";
}) {
  const colors = {
    emerald: "from-emerald-500/10 to-emerald-500/5 text-emerald-600 border-emerald-200",
    red: "from-red-500/10 to-red-500/5 text-red-500 border-red-200",
    amber: "from-amber-500/10 to-amber-500/5 text-amber-600 border-amber-200",
    teal: "from-teal-500/10 to-teal-500/5 text-teal-600 border-teal-200",
  };
  return (
    <Card className={`bg-gradient-to-br ${colors[color]} border`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <p className="text-sm text-muted-foreground font-medium">{title}</p>
          <div className="p-1.5 rounded-lg bg-background/50">{icon}</div>
        </div>
        <div className="text-xl md:text-2xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );
}
