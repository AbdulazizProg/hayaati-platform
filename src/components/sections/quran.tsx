"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen, CheckCircle2, Clock, X, RefreshCw, BookCheck,
  Bookmark, Eye, ChevronDown, ChevronLeft, Sparkles, TrendingUp,
  Calendar, Wand2, Trophy, Star, PartyPopper, Award, Target,
} from "lucide-react";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { MEMORIZATION_SURAHS, groupByJuz, JUZ_NAMES, type SurahInfo } from "@/lib/quran-data";
import { toast } from "sonner";
import { quranApi, quranScheduleApi, notificationsApi } from "@/lib/firestore-data";

interface QuranRecord {
  id?: string;
  surahNumber: number;
  surahName: string;
  juz: number;
  totalPages: number;
  memStatus: string;
  readStatus: string;
  pagesMemorized: number;
  reviewCount: number;
  lastReviewDate: string | null;
  notes: string | null;
}

const MEM_STATUS = {
  not_started: { label: "لم يبدأ", color: "bg-muted text-muted-foreground", icon: Clock },
  in_progress: { label: "قيد الحفظ", color: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300", icon: BookOpen },
  memorized: { label: "محفوظة", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300", icon: CheckCircle2 },
  reviewed: { label: "مُراجعة", color: "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300", icon: BookCheck },
};

const READ_STATUS = {
  not_read: { label: "غير مقروءة", color: "bg-muted text-muted-foreground" },
  reading: { label: "قيد القراءة", color: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" },
  read: { label: "مقروءة", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" },
};

export function QuranSection() {
  const [mainTab, setMainTab] = useState<"schedule" | "tracker">("schedule");
  const [records, setRecords] = useState<QuranRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<SurahInfo | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [expandedJuz, setExpandedJuz] = useState<number | null>(12);
  const [view, setView] = useState<"all" | "juz30" | "memorized" | "pending">("all");

  const load = useCallback(async () => {
    try {
      const recordsData = await quranApi.list();
      const recMap: Record<number, QuranRecord> = {};
      for (const r of (recordsData || [])) {
        recMap[r.surahNumber] = r;
      }
      // Build complete records from surahs list
      const all: QuranRecord[] = MEMORIZATION_SURAHS.map(s => {
        const r = recMap[s.number];
        return r || {
          surahNumber: s.number,
          surahName: s.name,
          juz: s.juz,
          totalPages: s.endPage - s.startPage + 1,
          memStatus: "not_started",
          readStatus: "not_read",
          pagesMemorized: 0,
          reviewCount: 0,
          lastReviewDate: null,
          notes: null,
        };
      });
      setRecords(all);
    } catch (e: any) {
      toast.error("تعذّر تحميل بيانات القرآن");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateRecord = async (surah: SurahInfo, data: Partial<QuranRecord>) => {
    try {
      await quranApi.upsert(surah.number, {
        surahNumber: surah.number,
        surahName: surah.name,
        juz: surah.juz,
        totalPages: surah.endPage - surah.startPage + 1,
        ...data,
      });
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const quickAction = async (surah: SurahInfo, action: "memorize_done" | "review" | "read_done") => {
    const existing = records.find(r => r.surahNumber === surah.number);
    if (action === "memorize_done") {
      await updateRecord(surah, {
        memStatus: "memorized",
        pagesMemorized: surah.endPage - surah.startPage + 1,
      });
      toast.success(`تم تسجيل حفظ سورة ${surah.name} 🎉`);
    } else if (action === "review") {
      await updateRecord(surah, {
        memStatus: "reviewed",
        reviewCount: (existing?.reviewCount || 0) + 1,
        lastReviewDate: new Date().toISOString(),
      });
      toast.success(`تم تسجيل مراجعة سورة ${surah.name}`);
    } else if (action === "read_done") {
      await updateRecord(surah, { readStatus: "read" });
      toast.success(`تم تسجيل قراءة سورة ${surah.name}`);
    }
  };

  const resetAll = async () => {
    if (!confirm("هل أنت متأكد من إعادة ضبط جميع بيانات الحفظ؟ لا يمكن التراجع.")) return;
    try {
      await quranApi.clearAll();
      toast.success("تمت إعادة الضبط");
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  // Stats
  const memorized = records.filter(r => r.memStatus === "memorized" || r.memStatus === "reviewed").length;
  const inProgress = records.filter(r => r.memStatus === "in_progress").length;
  const read = records.filter(r => r.readStatus === "read").length;
  const totalReviews = records.reduce((s, r) => s + (r.reviewCount || 0), 0);

  // Filtered records
  const filtered = records.filter(r => {
    if (view === "juz30") return r.juz === 30;
    if (view === "memorized") return r.memStatus === "memorized" || r.memStatus === "reviewed";
    if (view === "pending") return r.memStatus === "not_started" || r.memStatus === "in_progress";
    return true;
  });

  // Group by juz
  const surahsByNumber: Record<number, SurahInfo> = {};
  for (const s of MEMORIZATION_SURAHS) surahsByNumber[s.number] = s;
  const filteredSurahs = filtered.map(r => surahsByNumber[r.surahNumber]).filter(Boolean);
  const byJuz = groupByJuz(filteredSurahs);
  const juzs = Object.keys(byJuz).map(Number).sort((a, b) => a - b);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <BookOpen className="w-8 h-8 text-emerald-700" />
            القرآن الكريم
          </h1>
          <p className="text-muted-foreground mt-1">
            متابعة حفظ وقراءة القرآن الكريم من سورة يوسف إلى جزء عمّ
          </p>
        </div>
        <Button variant="outline" onClick={resetAll}>
          <RefreshCw className="w-4 h-4 ml-2" />
          إعادة ضبط
        </Button>
      </div>

      {/* Inspirational banner */}
      <Card className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white border-0 overflow-hidden relative">
        <div className="absolute top-0 left-0 w-32 h-32 bg-white/10 rounded-full -translate-y-16 -translate-x-16" />
        <div className="absolute bottom-0 right-0 w-48 h-48 bg-white/5 rounded-full translate-y-24 translate-x-24" />
        <CardContent className="p-6 relative z-10">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-5 h-5" />
            <span className="text-sm text-emerald-50">قال النبي ﷺ</span>
          </div>
          <p className="font-quran text-2xl leading-loose">
            «خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ»
          </p>
          <p className="text-xs text-emerald-100 mt-2">رواه البخاري</p>
        </CardContent>
      </Card>

      {/* Main tabs: Schedule vs Tracker */}
      <Tabs value={mainTab} onValueChange={(v) => setMainTab(v as any)}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="schedule">
            <Calendar className="w-4 h-4 ml-2" />
            جدول الحفظ الأسبوعي
          </TabsTrigger>
          <TabsTrigger value="tracker">
            <BookOpen className="w-4 h-4 ml-2" />
            تتبع السور
          </TabsTrigger>
        </TabsList>

        <TabsContent value="schedule" className="mt-4">
          <QuranScheduleTab />
        </TabsContent>

        <TabsContent value="tracker" className="mt-4 space-y-4">
          {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-950/30 dark:to-emerald-900/20 border-emerald-200 dark:border-emerald-800">
          <CardContent className="p-4">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 mb-2" />
            <div className="text-2xl font-bold">{memorized}</div>
            <div className="text-xs text-muted-foreground">سورة محفوظة</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <Clock className="w-5 h-5 text-amber-500 mb-2" />
            <div className="text-2xl font-bold">{inProgress}</div>
            <div className="text-xs text-muted-foreground">قيد الحفظ</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <Eye className="w-5 h-5 text-teal-500 mb-2" />
            <div className="text-2xl font-bold">{read}</div>
            <div className="text-xs text-muted-foreground">سورة مقروءة</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <TrendingUp className="w-5 h-5 text-purple-500 mb-2" />
            <div className="text-2xl font-bold">{totalReviews}</div>
            <div className="text-xs text-muted-foreground">إجمالي المراجعات</div>
          </CardContent>
        </Card>
      </div>

      {/* Progress bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">تقدم الحفظ الكلي</span>
            <span className="text-sm text-muted-foreground">
              {memorized} / {records.length} سورة ({Math.round((memorized / records.length) * 100)}%)
            </span>
          </div>
          <Progress value={(memorized / records.length) * 100} className="h-3" indicatorClassName="bg-gradient-to-r from-emerald-500 to-teal-500" />
        </CardContent>
      </Card>

      {/* View tabs */}
      <Tabs value={view} onValueChange={(v) => setView(v as any)}>
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
          <TabsTrigger value="all">الكل</TabsTrigger>
          <TabsTrigger value="juz30">جزء عمّ</TabsTrigger>
          <TabsTrigger value="memorized">محفوظة</TabsTrigger>
          <TabsTrigger value="pending">قيد الحفظ</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Surah list by Juz */}
      <div className="space-y-4">
        {juzs.map(juz => {
          const surahs = byJuz[juz];
          const isExpanded = expandedJuz === juz || view === "juz30" || view === "memorized";
          const juzMemorized = surahs.filter(s => {
            const r = records.find(r => r.surahNumber === s.number);
            return r && (r.memStatus === "memorized" || r.memStatus === "reviewed");
          }).length;
          return (
            <Card key={juz}>
              <CardHeader
                className="cursor-pointer pb-3"
                onClick={() => setExpandedJuz(isExpanded ? null : juz)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-bold text-sm">
                      {juz}
                    </div>
                    <div>
                      <CardTitle className="text-lg">الجزء {juz}</CardTitle>
                      <CardDescription className="text-xs">
                        {JUZ_NAMES[juz]} • {surahs.length} سورة • {juzMemorized} محفوظة
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={(juzMemorized / surahs.length) * 100} className="w-16 h-2" indicatorClassName="bg-emerald-500" />
                    {isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
                  </div>
                </div>
              </CardHeader>
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <CardContent className="pt-0">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                        {surahs.map(s => {
                          const r = records.find(r => r.surahNumber === s.number)!;
                          const memCfg = MEM_STATUS[r.memStatus as keyof typeof MEM_STATUS] || MEM_STATUS.not_started;
                          const MemIcon = memCfg.icon;
                          const readCfg = READ_STATUS[r.readStatus as keyof typeof READ_STATUS] || READ_STATUS.not_read;
                          return (
                            <div
                              key={s.number}
                              className="p-3 rounded-xl border bg-card hover:shadow-md transition-all"
                            >
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-700 dark:text-emerald-300 font-bold text-xs shrink-0">
                                    {s.number}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-semibold text-sm font-quran">{s.name}</div>
                                    <div className="text-xs text-muted-foreground">
                                      {s.ayahCount} آية • {s.revelationType === "Meccan" ? "مكية" : "مدنية"}
                                    </div>
                                  </div>
                                </div>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7 shrink-0"
                                  onClick={(e) => { e.stopPropagation(); setEditing(s); setDialogOpen(true); }}
                                >
                                  <BookOpen className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                              <div className="flex flex-wrap gap-1 mb-2">
                                <Badge className={`${memCfg.color} border-0 text-xs`}>
                                  <MemIcon className="w-3 h-3 ml-1" />
                                  {memCfg.label}
                                </Badge>
                                <Badge className={`${readCfg.color} border-0 text-xs`}>
                                  {readCfg.label}
                                </Badge>
                              </div>
                              {r.memStatus === "in_progress" && r.totalPages > 0 && (
                                <div className="mb-2">
                                  <Progress value={(r.pagesMemorized / r.totalPages) * 100} className="h-1.5" indicatorClassName="bg-amber-500" />
                                  <div className="text-xs text-muted-foreground mt-1">{r.pagesMemorized}/{r.totalPages} صفحة</div>
                                </div>
                              )}
                              <div className="flex flex-wrap gap-1 pt-1 border-t">
                                {r.memStatus !== "memorized" && r.memStatus !== "reviewed" && (
                                  <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => quickAction(s, "memorize_done")}>
                                    <CheckCircle2 className="w-3 h-3 ml-1" />
                                    حفظت
                                  </Button>
                                )}
                                {(r.memStatus === "memorized" || r.memStatus === "reviewed") && (
                                  <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => quickAction(s, "review")}>
                                    <RefreshCw className="w-3 h-3 ml-1" />
                                    مراجعة
                                  </Button>
                                )}
                                {r.readStatus !== "read" && (
                                  <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => quickAction(s, "read_done")}>
                                    <Eye className="w-3 h-3 ml-1" />
                                    قرأت
                                  </Button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          );
        })}
      </div>

      <QuranDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        surah={editing}
        record={editing ? records.find(r => r.surahNumber === editing.number) : null}
        onSave={async (data) => {
          if (editing) {
            await updateRecord(editing, data);
            toast.success("تم الحفظ");
            setDialogOpen(false);
          }
        }}
      />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ============== Quran Schedule Tab (Smart weekly plan) ============== */

const SCHEDULE_DAYS = [
  { value: 0, label: "السبت", short: "سبت" },
  { value: 1, label: "الأحد", short: "أحد" },
  { value: 2, label: "الإثنين", short: "إثنين" },
  { value: 3, label: "الثلاثاء", short: "ثلاثاء" },
  { value: 4, label: "الأربعاء", short: "أربعاء" },
  { value: 5, label: "الخميس", short: "خميس" },
  { value: 6, label: "الجمعة", short: "جمعة" },
];

interface ScheduleEntry {
  id: string;
  weekNumber: number;
  dayOfWeek: number;
  dayType: string;
  range: string;
  surahNumber: number | null;
  surahName: string | null;
  startRef: string | null;
  endRef: string | null;
  status: string;
  completedAt: string | null;
  rewardPoints: number;
  notes: string | null;
}

function QuranScheduleTab() {
  const [schedule, setSchedule] = useState<ScheduleEntry[]>([]);
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [celebration, setCelebration] = useState<string | null>(null);

  // Config form
  const [startSurah, setStartSurah] = useState("12");
  const [endSurah, setEndSurah] = useState("114");
  const [memorizeDays, setMemorizeDays] = useState<number[]>([0, 1, 2, 3, 4]);
  const [reviewDays, setReviewDays] = useState<number[]>([5, 6]);
  const [rateType, setRateType] = useState<"ayahs" | "pages">("ayahs");
  const [rateValue, setRateValue] = useState("10");

  const load = useCallback(async () => {
    try {
      const [scheduleData, configData] = await Promise.all([
        quranScheduleApi.list(),
        quranScheduleApi.getConfig(),
      ]);
      setSchedule(scheduleData || []);
      setConfig(configData);
      if (configData) {
        setStartSurah(String(configData.startSurah));
        setEndSurah(String(configData.endSurah));
        setMemorizeDays(configData.memorizeDays || [0, 1, 2, 3, 4]);
        setReviewDays(configData.reviewDays || [5, 6]);
        setRateType(configData.rateType || "ayahs");
        setRateValue(String(configData.rateValue || "10"));
      }
    } catch (e: any) {
      toast.error("تعذّر تحميل الجدول");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleGenerate() {
    setGenerating(true);
    try {
      const cfg = {
        startSurah: parseInt(startSurah),
        endSurah: parseInt(endSurah),
        memorizeDays,
        reviewDays,
        rateType,
        rateValue: parseInt(rateValue),
        startDate: new Date().toISOString(),
      };
      // Validate
      if (!cfg.startSurah || !cfg.endSurah || cfg.startSurah > cfg.endSurah) {
        toast.error("نطاق السور غير صالح");
        setGenerating(false);
        return;
      }
      if (!cfg.rateValue || cfg.rateValue < 1) {
        toast.error("معدل الحفظ غير صالح");
        setGenerating(false);
        return;
      }
      if (!cfg.memorizeDays || cfg.memorizeDays.length === 0) {
        toast.error("اختر أيام الحفظ");
        setGenerating(false);
        return;
      }

      // Get surahs in range
      const surahs = MEMORIZATION_SURAHS.filter(s => s.number >= cfg.startSurah && s.number <= cfg.endSurah);
      // Build memorization units (port of API algorithm)
      const units: { surahNumber: number; surahName: string; startRef: string; endRef: string; range: string }[] = [];
      for (const surah of surahs) {
        if (cfg.rateType === "ayahs") {
          const ayahsPerDay = cfg.rateValue;
          if (surah.ayahCount <= ayahsPerDay) {
            units.push({
              surahNumber: surah.number,
              surahName: surah.name,
              startRef: "1",
              endRef: String(surah.ayahCount),
              range: `${surah.name} (الآيات 1-${surah.ayahCount})`,
            });
          } else {
            for (let start = 1; start <= surah.ayahCount; start += ayahsPerDay) {
              const end = Math.min(start + ayahsPerDay - 1, surah.ayahCount);
              units.push({
                surahNumber: surah.number,
                surahName: surah.name,
                startRef: String(start),
                endRef: String(end),
                range: `${surah.name} (الآيات ${start}-${end})`,
              });
            }
          }
        } else {
          const pagesPerDay = cfg.rateValue;
          const surahPages = surah.endPage - surah.startPage + 1;
          if (surahPages <= pagesPerDay) {
            units.push({
              surahNumber: surah.number,
              surahName: surah.name,
              startRef: `صفحة ${surah.startPage}`,
              endRef: `صفحة ${surah.endPage}`,
              range: `${surah.name} (الصفحات ${surah.startPage}-${surah.endPage})`,
            });
          } else {
            for (let p = surah.startPage; p <= surah.endPage; p += pagesPerDay) {
              const endP = Math.min(p + pagesPerDay - 1, surah.endPage);
              units.push({
                surahNumber: surah.number,
                surahName: surah.name,
                startRef: `صفحة ${p}`,
                endRef: `صفحة ${endP}`,
                range: `${surah.name} (الصفحات ${p}-${endP})`,
              });
            }
          }
        }
      }
      // Distribute across memorize days week by week
      const memDays = [...cfg.memorizeDays].sort((a, b) => a - b);
      const revDays = [...(cfg.reviewDays || [])].sort((a, b) => a - b);
      // Clear existing schedule
      await quranScheduleApi.clearAll();
      let unitIndex = 0;
      let weekNumber = 1;
      const maxWeeks = 200;
      const entries: any[] = [];
      while (unitIndex < units.length && weekNumber <= maxWeeks) {
        const weeklyMemorized: any[] = [];
        for (const day of memDays) {
          if (unitIndex >= units.length) break;
          const unit = units[unitIndex];
          const entry = {
            weekNumber,
            dayOfWeek: day,
            dayType: "memorize",
            range: unit.range,
            surahNumber: unit.surahNumber,
            surahName: unit.surahName,
            startRef: unit.startRef,
            endRef: unit.endRef,
            status: "pending",
            rewardPoints: 10,
          };
          weeklyMemorized.push(entry);
          entries.push(entry);
          unitIndex++;
        }
        if (revDays.length > 0 && weeklyMemorized.length > 0) {
          const reviewRange = weeklyMemorized.map(m => m.range).join("، ");
          for (const day of revDays) {
            entries.push({
              weekNumber,
              dayOfWeek: day,
              dayType: "review",
              range: `مراجعة: ${reviewRange}`,
              status: "pending",
              rewardPoints: 5,
            });
          }
        }
        weekNumber++;
      }
      // Bulk create
      for (const entry of entries) {
        await quranScheduleApi.create(entry);
      }
      // Save config
      await quranScheduleApi.setConfig(cfg);
      toast.success(`تم توزيع الجدول: ${units.length} وحدة في ${weekNumber - 1} أسبوع`);
      load();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleClear() {
    if (!confirm("حذف الجدول بالكامل؟")) return;
    try {
      await quranScheduleApi.clearAll();
      toast.success("تم الحذف");
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  }

  async function toggleDone(entry: ScheduleEntry) {
    try {
      const newStatus = entry.status === "done" ? "pending" : "done";
      if (newStatus === "done") {
        await quranScheduleApi.update(entry.id, { status: "done", completedAt: new Date().toISOString() });
        // Create a celebration notification
        await notificationsApi.create({
          type: "quran_review",
          title: "🎉 أحسنت! تم إنجاز مهمة الحفظ",
          message: `أكملت ${entry.range}. Reward: +${entry.rewardPoints} نقطة. بارك الله فيك!`,
          relatedId: entry.id,
          relatedType: "quran",
          scheduledFor: new Date().toISOString(),
          channel: "in_app",
          status: "sent",
          sentAt: new Date().toISOString(),
        });
        // Celebration
        const messages = [
          "🎉 أحسنت! بارك الله فيك",
          "🌟 ما شاء الله، تابع تألقك",
          "🏆 رائع! نلت +10 نقاط",
          "✨ عمل طيب، جعله الله في ميزان حسناتك",
          "👏 ممتاز! استمر على هذا النحو",
        ];
        setCelebration(messages[Math.floor(Math.random() * messages.length)]);
        setTimeout(() => setCelebration(null), 3000);
      } else {
        await quranScheduleApi.update(entry.id, { status: "pending", completedAt: null });
      }
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  }

  function toggleDay(day: number, isReview: boolean) {
    if (isReview) {
      setReviewDays(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]);
    } else {
      // Don't allow a day to be both memorize and review
      setMemorizeDays(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]);
      setReviewDays(prev => prev.filter(d => d !== day));
    }
  }

  // Group schedule by week
  const byWeek: Record<number, ScheduleEntry[]> = {};
  for (const e of schedule) {
    if (!byWeek[e.weekNumber]) byWeek[e.weekNumber] = [];
    byWeek[e.weekNumber].push(e);
  }
  for (const k of Object.keys(byWeek)) {
    byWeek[Number(k)].sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  }
  const weekNumbers = Object.keys(byWeek).map(Number).sort((a, b) => a - b);

  // Stats
  const totalEntries = schedule.length;
  const doneEntries = schedule.filter(e => e.status === "done").length;
  const totalPoints = schedule.filter(e => e.status === "done").reduce((s, e) => s + (e.rewardPoints || 0), 0);
  const progressPercent = totalEntries > 0 ? (doneEntries / totalEntries) * 100 : 0;

  if (loading) return <div className="h-32 bg-muted rounded animate-pulse" />;

  return (
    <div className="space-y-6">
      {/* Celebration toast */}
      <AnimatePresence>
        {celebration && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-emerald-500 to-amber-500 text-white px-6 py-3 rounded-2xl shadow-2xl text-lg font-bold"
          >
            <PartyPopper className="w-5 h-5 inline ml-2" />
            {celebration}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Config / Generator */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-emerald-600" />
            مولّد الجدول الذكي
          </CardTitle>
          <CardDescription>
            اختر نطاق السور والأيام والمعدل، ثم اضغط "توزيع" ليتم توزيع الحفظ تلقائيًا
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Surah range */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>من سورة</Label>
              <Select value={startSurah} onValueChange={setStartSurah}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {MEMORIZATION_SURAHS.map(s => (
                    <SelectItem key={s.number} value={String(s.number)}>
                      {s.number}. {s.name} ({s.ayahCount} آية)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>إلى سورة</Label>
              <Select value={endSurah} onValueChange={setEndSurah}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {MEMORIZATION_SURAHS.map(s => (
                    <SelectItem key={s.number} value={String(s.number)}>
                      {s.number}. {s.name} ({s.ayahCount} آية)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Days selection */}
          <div>
            <Label className="mb-2 block">أيام الأسبوع</Label>
            <div className="grid grid-cols-7 gap-2">
              {SCHEDULE_DAYS.map(d => {
                const isMem = memorizeDays.includes(d.value);
                const isRev = reviewDays.includes(d.value);
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleDay(d.value, false)}
                    className={`p-2 rounded-xl border-2 text-xs font-medium transition-all ${
                      isMem ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300"
                      : isRev ? "border-amber-500 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300"
                      : "border-border text-muted-foreground"
                    }`}
                  >
                    {d.short}
                    <div className="text-[10px] mt-0.5">
                      {isMem ? "حفظ" : isRev ? "مراجعة" : "—"}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-3 mt-2 text-xs">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-emerald-500" /> حفظ جديد
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-amber-500" /> مراجعة
              </span>
              <span className="text-muted-foreground mr-auto">
                الخميس والجمعة مراجعة تلقائية لما حُفظ في الأسبوع
              </span>
            </div>
          </div>

          {/* Quick day presets */}
          <div className="flex gap-2 flex-wrap">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setMemorizeDays([0, 1, 2, 3, 4]);
                setReviewDays([5, 6]);
              }}
            >
              السبت → الأربعاء (حفظ) + الخميس والجمعة (مراجعة)
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setMemorizeDays([0, 2, 4]);
                setReviewDays([5, 6]);
              }}
            >
              3 أيام فقط (سبت، إثنين، أربعاء)
            </Button>
          </div>

          {/* Rate */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>المعدل بـ</Label>
              <Select value={rateType} onValueChange={(v) => setRateType(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ayahs">عدد الآيات يوميًا</SelectItem>
                  <SelectItem value="pages">عدد الأوجه يوميًا</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>القيمة</Label>
              <Input
                type="number"
                min="1"
                value={rateValue}
                onChange={e => setRateValue(e.target.value)}
                placeholder="10"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {rateType === "ayahs" ? "مثال: 10 آيات يوميًا" : "مثال: 1 وجه يوميًا (≈ 2 صفحة)"}
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            <Button
              onClick={handleGenerate}
              disabled={generating}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700"
            >
              <Wand2 className="w-4 h-4 ml-2" />
              {generating ? "جاري التوزيع..." : "توزيع الجدول تلقائيًا"}
            </Button>
            {schedule.length > 0 && (
              <Button variant="outline" onClick={handleClear} className="text-red-500">
                <RefreshCw className="w-4 h-4 ml-2" />
                حذف الجدول
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Progress & Stats */}
      {schedule.length > 0 && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-950/30 dark:to-emerald-900/20 border-emerald-200 dark:border-emerald-800">
              <CardContent className="p-4">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 mb-2" />
                <div className="text-2xl font-bold">{doneEntries}</div>
                <div className="text-xs text-muted-foreground">من {totalEntries} مهمة</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <Calendar className="w-5 h-5 text-blue-500 mb-2" />
                <div className="text-2xl font-bold">{weekNumbers.length}</div>
                <div className="text-xs text-muted-foreground">أسبوع</div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950/30 dark:to-amber-900/20 border-amber-200 dark:border-amber-800">
              <CardContent className="p-4">
                <Trophy className="w-5 h-5 text-amber-500 mb-2" />
                <div className="text-2xl font-bold">{totalPoints}</div>
                <div className="text-xs text-muted-foreground">نقطة مكافأة</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <Target className="w-5 h-5 text-purple-500 mb-2" />
                <div className="text-2xl font-bold">{Math.round(progressPercent)}%</div>
                <div className="text-xs text-muted-foreground">نسبة الإنجاز</div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">تقدمك الكلي</span>
                <span className="text-sm text-muted-foreground">{doneEntries}/{totalEntries}</span>
              </div>
              <Progress value={progressPercent} className="h-3" indicatorClassName="bg-gradient-to-r from-emerald-500 to-amber-500" />
              {progressPercent === 100 && (
                <div className="mt-3 p-3 rounded-lg bg-gradient-to-r from-emerald-100 to-amber-100 dark:from-emerald-950 dark:to-amber-950 border border-emerald-300 dark:border-emerald-800 text-center">
                  <PartyPopper className="w-6 h-6 mx-auto mb-1 text-amber-500" />
                  <p className="font-bold text-emerald-700 dark:text-emerald-300">
                    🎉 ما شاء الله! أكملت الجدول كاملاً
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    جمعت {totalPoints} نقطة. جعله الله في ميزان حسناتك
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Schedule by week */}
      {schedule.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            <Calendar className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="mb-1">لم يتم توزيع جدول بعد</p>
            <p className="text-sm">اضبط الإعدادات أعلاه ثم اضغط "توزيع الجدول تلقائيًا"</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {weekNumbers.map(weekNum => {
            const weekEntries = byWeek[weekNum];
            const weekDone = weekEntries.filter(e => e.status === "done").length;
            const weekProgress = (weekDone / weekEntries.length) * 100;
            const isCurrent = weekNum === Math.ceil((doneEntries + 1) / 5) || (weekNum === 1 && doneEntries === 0);
            return (
              <Card key={weekNum} className={isCurrent ? "border-emerald-400 dark:border-emerald-700 shadow-md" : ""}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-bold text-sm">
                        {weekNum}
                      </div>
                      الأسبوع {weekNum}
                      {isCurrent && <Badge className="bg-emerald-500 text-xs">الحالي</Badge>}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">{weekDone}/{weekEntries.length}</Badge>
                      <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${weekProgress}%` }} />
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {weekEntries.map(entry => {
                    const day = SCHEDULE_DAYS[entry.dayOfWeek];
                    const isDone = entry.status === "done";
                    const isReview = entry.dayType === "review";
                    return (
                      <motion.div
                        key={entry.id}
                        layout
                        className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                          isDone
                            ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800"
                            : isReview
                            ? "bg-amber-50/50 dark:bg-amber-950/10 border-amber-200 dark:border-amber-800"
                            : "bg-card border-border"
                        }`}
                      >
                        <button
                          onClick={() => toggleDone(entry)}
                          className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                            isDone
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : "border-muted-foreground hover:border-emerald-500"
                          }`}
                        >
                          {isDone && <CheckCircle2 className="w-4 h-4" />}
                        </button>
                        <div className="w-16 text-center shrink-0">
                          <div className={`text-sm font-bold ${isReview ? "text-amber-600" : "text-emerald-600"}`}>
                            {day?.short}
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            {isReview ? "مراجعة" : "حفظ"}
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className={`font-medium text-sm ${isDone ? "line-through opacity-60" : ""}`}>
                            {entry.range}
                          </div>
                          {entry.surahName && (
                            <div className="text-xs text-muted-foreground font-quran">{entry.surahName}</div>
                          )}
                        </div>
                        {isDone && (
                          <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 text-xs shrink-0">
                            <Star className="w-3 h-3 ml-1" />
                            +{entry.rewardPoints}
                          </Badge>
                        )}
                      </motion.div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function QuranDialog({
  open, onOpenChange, surah, record, onSave,
}: any) {
  const [memStatus, setMemStatus] = useState("not_started");
  const [readStatus, setReadStatus] = useState("not_read");
  const [pagesMemorized, setPagesMemorized] = useState("0");
  const [reviewCount, setReviewCount] = useState("0");
  const [notes, setNotes] = useState("");

   
  useEffect(() => {
    if (record) {
      setMemStatus(record.memStatus);
      setReadStatus(record.readStatus);
      setPagesMemorized(String(record.pagesMemorized || 0));
      setReviewCount(String(record.reviewCount || 0));
      setNotes(record.notes || "");
    } else {
      setMemStatus("not_started"); setReadStatus("not_read");
      setPagesMemorized("0"); setReviewCount("0"); setNotes("");
    }
  }, [record, open]);

  if (!surah) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-quran text-xl">سورة {surah.name}</DialogTitle>
          <DialogDescription>
            {surah.ayahCount} آية • {surah.revelationType === "Meccan" ? "مكية" : "مدنية"} • الجزء {surah.juz}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>حالة الحفظ</Label>
            <Select value={memStatus} onValueChange={setMemStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="not_started">لم يبدأ</SelectItem>
                <SelectItem value="in_progress">قيد الحفظ</SelectItem>
                <SelectItem value="memorized">محفوظة</SelectItem>
                <SelectItem value="reviewed">مُراجعة</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {memStatus === "in_progress" && (
            <div>
              <Label>عدد الصفحات المحفوظة (من {surah.endPage - surah.startPage + 1})</Label>
              <Input
                type="number"
                min="0"
                max={surah.endPage - surah.startPage + 1}
                value={pagesMemorized}
                onChange={e => setPagesMemorized(e.target.value)}
              />
            </div>
          )}
          <div>
            <Label>حالة القراءة</Label>
            <Select value={readStatus} onValueChange={setReadStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="not_read">غير مقروءة</SelectItem>
                <SelectItem value="reading">قيد القراءة</SelectItem>
                <SelectItem value="read">مقروءة</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>عدد المراجعات</Label>
            <Input
              type="number"
              min="0"
              value={reviewCount}
              onChange={e => setReviewCount(e.target.value)}
            />
          </div>
          <div>
            <Label>ملاحظات</Label>
            <Textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="ملاحظاتك حول الحفظ أو الصعوبات..."
              rows={2}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button
            className="bg-emerald-600 hover:bg-emerald-700"
            onClick={() => onSave({ memStatus, readStatus, pagesMemorized, reviewCount, notes })}
          >
            حفظ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
