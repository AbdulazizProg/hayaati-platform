"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dumbbell, Plus, Edit2, Trash2, Play, Clock, Flame, MapPin,
  TrendingUp, Home, Route, X, Save, Settings2, Sparkles, Youtube,
  Check, RotateCcw,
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
import {
  Tabs, TabsList, TabsTrigger, TabsContent,
} from "@/components/ui/tabs";
import {
  EXERCISE_TYPES, getExerciseTypeLabel, getExerciseTypeIcon,
  getExerciseTypeColor, formatDate, formatNumber,
} from "@/lib/helpers";
import { toast } from "sonner";
import { exercisesApi, exercisePlanApi } from "@/lib/firestore-data";

// Default 3-day plan (Sat, Mon, Wed) used by handleSeed
const DEFAULT_PLAN = [
  // Saturday - Push day (home)
  { day: 0, type: "pushup", title: "تمرين الضغط", targetSets: 3, targetReps: 15, targetDurationMin: null, targetDistanceKm: null, notes: "حافظ على استقامة الجسم", location: "home", equipment: "بدون أدوات", order: 0 },
  { day: 0, type: "plank", title: "البلانك", targetSets: 3, targetReps: null, targetDurationMin: 1, targetDistanceKm: null, notes: "ثبات الجسم في وضع مستقيم", location: "home", equipment: "بدون أدوات", order: 1 },
  { day: 0, type: "situp", title: "تمرين البطن", targetSets: 3, targetReps: 20, targetDurationMin: null, targetDistanceKm: null, notes: "ارفع الكتفين ببطء", location: "home", equipment: "بدون أدوات", order: 2 },
  // Monday - Legs day (home)
  { day: 2, type: "squat", title: "القرفصاء", targetSets: 3, targetReps: 20, targetDurationMin: null, targetDistanceKm: null, notes: "انزل ببطء حتى يصبح الفخذ موازيًا للأرض", location: "home", equipment: "بدون أدوات", order: 0 },
  { day: 2, type: "plank", title: "البلانك الجانبي", targetSets: 2, targetReps: null, targetDurationMin: 1, targetDistanceKm: null, notes: "ثبات على جانب واحد", location: "home", equipment: "بدون أدوات", order: 1 },
  // Wednesday - Running in the street
  { day: 4, type: "running", title: "الجري في الشارع", targetSets: null, targetReps: null, targetDurationMin: 30, targetDistanceKm: 4, notes: "إحماء 5 دقائق ثم جري منتظم", location: "street", equipment: "حذاء رياضي", order: 0 },
];

// Normalize plan item form data for Firestore
function normalizePlanFormData(formData: any) {
  return {
    dayOfWeek: parseInt(formData.dayOfWeek),
    order: formData.order || 0,
    type: formData.type || "other",
    title: formData.title,
    targetReps: formData.targetReps ? parseInt(formData.targetReps) : null,
    targetSets: formData.targetSets ? parseInt(formData.targetSets) : null,
    targetDurationMin: formData.targetDurationMin ? parseInt(formData.targetDurationMin) : null,
    targetDistanceKm: formData.targetDistanceKm ? parseFloat(formData.targetDistanceKm) : null,
    notes: formData.notes || null,
    videoUrl: formData.videoUrl || null,
    videoTitle: formData.videoTitle || null,
    location: formData.location || "home",
    equipment: formData.equipment || "بدون أدوات",
  };
}

// Helper: convert any date value (Firestore Timestamp, ISO string, number) to Date
function toDate(d: any): Date | null {
  if (!d) return null;
  try {
    if (d instanceof Date) return d;
    if (typeof d === "number") return new Date(d);
    if (typeof d === "string") return new Date(d);
    if (typeof d === "object" && "toDate" in d && typeof d.toDate === "function") return d.toDate();
    if (typeof d === "object" && "seconds" in d) return new Date(d.seconds * 1000);
    return new Date(d);
  } catch { return null; }
}

// Helper: convert any date to ISO string (for input[type=date] value)
function toDateInputValue(d: any): string {
  const date = toDate(d);
  if (!date) return new Date().toISOString().split("T")[0];
  return date.toISOString().split("T")[0];
}

const DAYS = [
  { value: 0, label: "السبت", short: "سبت" },
  { value: 1, label: "الأحد", short: "أحد" },
  { value: 2, label: "الإثنين", short: "إثنين" },
  { value: 3, label: "الثلاثاء", short: "ثلاثاء" },
  { value: 4, label: "الأربعاء", short: "أربعاء" },
  { value: 5, label: "الخميس", short: "خميس" },
  { value: 6, label: "الجمعة", short: "جمعة" },
];

interface PlanItem {
  id: string;
  dayOfWeek: number;
  order: number;
  type: string;
  title: string;
  targetReps: number | null;
  targetSets: number | null;
  targetDurationMin: number | null;
  targetDistanceKm: number | null;
  notes: string | null;
  videoUrl: string | null;
  videoTitle: string | null;
  location: string;
  equipment: string;
}

interface ExerciseSession {
  id: string;
  type: string;
  title: string;
  durationMin: number | null;
  reps: number | null;
  sets: number | null;
  distanceKm: number | null;
  weightKg: number | null;
  caloriesBurned: number | null;
  notes: string | null;
  videoUrl: string | null;
  videoTitle: string | null;
  date: string;
}

export function ExercisesSection() {
  const [tab, setTab] = useState("plan");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Dumbbell className="w-8 h-8 text-purple-600" />
          التمارين الرياضية
        </h1>
        <p className="text-muted-foreground mt-1">
          جدول أسبوعي لـ 3 أيام + سجل التمارين + فيديوهاتك المخصصة
        </p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="plan">
            <Dumbbell className="w-4 h-4 ml-2" />
            الجدول الأسبوعي
          </TabsTrigger>
          <TabsTrigger value="log">
            <Clock className="w-4 h-4 ml-2" />
            سجل التمارين
          </TabsTrigger>
        </TabsList>

        <TabsContent value="plan" className="mt-4">
          <WeeklyPlanTab />
        </TabsContent>
        <TabsContent value="log" className="mt-4">
          <SessionsLogTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* =================== Weekly Plan Tab =================== */

function WeeklyPlanTab() {
  const [items, setItems] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PlanItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await exercisePlanApi.list();
      setItems(data || []);
    } catch (e: any) {
      toast.error("تعذّر تحميل الجدول");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSeed = async () => {
    try {
      if (items.length > 0) {
        toast.info("يوجد جدول بالفعل");
        return;
      }
      for (const p of DEFAULT_PLAN) {
        await exercisePlanApi.create(p);
      }
      toast.success("تم إنشاء جدول افتراضي (3 أيام)");
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleClearAll = async () => {
    if (!confirm("حذف كل عناصر الجدول؟")) return;
    try {
      await exercisePlanApi.clearAll();
      toast.success("تم حذف الجدول");
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleSave = async (formData: any) => {
    try {
      const normalized = normalizePlanFormData(formData);
      if (editing) {
        await exercisePlanApi.update(editing.id, normalized);
      } else {
        await exercisePlanApi.create(normalized);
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
      await exercisePlanApi.remove(deleteId);
      toast.success("تم الحذف");
      setDeleteId(null);
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  // Group items by day
  const byDay: Record<number, PlanItem[]> = {};
  for (const item of items) {
    if (!item) continue;
    // Handle both "dayOfWeek" (new) and "day" (old/legacy) field names
    const rawDay = item.dayOfWeek ?? item.day;
    const dayNum = typeof rawDay === "string" ? parseInt(rawDay) : rawDay;
    if (typeof dayNum !== "number" || isNaN(dayNum)) continue;
    if (!byDay[dayNum]) byDay[dayNum] = [];
    byDay[dayNum].push(item);
  }
  // Sort within day by order (safely)
  for (const k of Object.keys(byDay)) {
    const dayItems = byDay[Number(k)];
    if (Array.isArray(dayItems)) {
      dayItems.sort((a, b) => {
        const aOrder = typeof a.order === "number" ? a.order : parseInt(a.order) || 0;
        const bOrder = typeof b.order === "number" ? b.order : parseInt(b.order) || 0;
        return aOrder - bOrder;
      });
    }
  }
  const activeDays = Object.keys(byDay).map(Number).sort((a, b) => a - b);

  if (loading) {
    return <div className="h-32 bg-muted rounded animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-sm">
            <Sparkles className="w-3 h-3 ml-1 text-amber-500" />
            {activeDays.length} أيام أسبوعيًا
          </Badge>
          <Badge variant="outline" className="text-sm">
            {items.length} تمرين
          </Badge>
        </div>
        <div className="flex gap-2">
          {items.length === 0 && (
            <Button onClick={handleSeed} variant="outline">
              <Sparkles className="w-4 h-4 ml-2" />
              جدول افتراضي
            </Button>
          )}
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="bg-purple-600 hover:bg-purple-700">
            <Plus className="w-4 h-4 ml-2" />
            إضافة تمرين
          </Button>
          {items.length > 0 && (
            <Button variant="outline" onClick={handleClearAll} className="text-red-500">
              <RotateCcw className="w-4 h-4 ml-2" />
              حذف الكل
            </Button>
          )}
        </div>
      </div>

      {/* Notice */}
      <Card className="bg-purple-50/50 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800">
        <CardContent className="p-4 flex items-start gap-3">
          <Home className="w-5 h-5 text-purple-600 mt-0.5 shrink-0" />
          <div className="text-sm">
            <p className="font-semibold mb-1">تمارين منزلية بدون أدوات + جري في الشارع</p>
            <p className="text-xs text-muted-foreground">
              تم تصميم الجدول الافتراضي ليومين منزلين (سبت + إثنين) ويوم جري في الشارع (أربعاء). يمكنك تعديل الأيام والتمارين وإضافة فيديوهاتك الخاصة لكل تمرين.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Weekly plan grid */}
      {items.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            <Dumbbell className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="mb-2">لم تُضِف أي تمارين بعد</p>
            <p className="text-sm">ابدأ بالجدول الافتراضي أو أضف تمارينك الخاصة</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DAYS.map(day => {
            const dayItems = byDay[day.value] || [];
            if (dayItems.length === 0) return null;
            return (
              <motion.div
                key={day.value}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: day.value * 0.05 }}
              >
                <Card className="h-full">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center text-white font-bold text-sm">
                          {day.short}
                        </div>
                        {day.label}
                      </CardTitle>
                      <Badge variant="outline" className="text-xs">{dayItems.length} تمارين</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {dayItems.map(item => (
                      <ExercisePlanCard
                        key={item.id}
                        item={item}
                        onEdit={() => { setEditing(item); setDialogOpen(true); }}
                        onDelete={() => setDeleteId(item.id)}
                      />
                    ))}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      <PlanItemDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSave={handleSave}
      />

      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
            <AlertDialogDescription>سيتم حذف هذا التمرين من الجدول.</AlertDialogDescription>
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

function ExercisePlanCard({ item, onEdit, onDelete }: { item: PlanItem; onEdit: () => void; onDelete: () => void }) {
  const [videoOpen, setVideoOpen] = useState(false);
  const cfg = EXERCISE_TYPES.find(t => t.value === item.type) || EXERCISE_TYPES[EXERCISE_TYPES.length - 1];
  const isHome = item.location === "home";

  // Convert YouTube URL to embed URL
  function getEmbedUrl(url: string): string | null {
    if (!url) return null;
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&?\s]+)/);
    if (match) return `https://www.youtube.com/embed/${match[1]}`;
    return url; // assume it's already an embed URL
  }

  return (
    <div className="p-3 rounded-xl border bg-card hover:shadow-sm transition-all">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xl">{cfg.icon}</span>
          <div className="min-w-0">
            <h4 className="font-medium text-sm truncate">{item.title}</h4>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              {isHome ? <Home className="w-3 h-3" /> : <Route className="w-3 h-3" />}
              {isHome ? "منزل" : "شارع"}
              <span>•</span>
              <span>{item.equipment}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-1 shrink-0">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onEdit}>
            <Edit2 className="w-3 h-3" />
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={onDelete}>
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </div>

      {/* Targets */}
      <div className="flex flex-wrap gap-1.5 mb-2">
        {item.targetSets && item.targetReps && (
          <Badge variant="outline" className="text-xs">{item.targetSets} × {item.targetReps} تكرار</Badge>
        )}
        {item.targetReps && !item.targetSets && (
          <Badge variant="outline" className="text-xs">{item.targetReps} تكرار</Badge>
        )}
        {item.targetDurationMin && (
          <Badge variant="outline" className="text-xs">
            <Clock className="w-3 h-3 ml-1" />
            {item.targetDurationMin} دقيقة
          </Badge>
        )}
        {item.targetDistanceKm && (
          <Badge variant="outline" className="text-xs">
            <MapPin className="w-3 h-3 ml-1" />
            {item.targetDistanceKm} كم
          </Badge>
        )}
      </div>

      {item.notes && (
        <p className="text-xs text-muted-foreground italic mb-2 border-r-2 pr-2">{item.notes}</p>
      )}

      {/* Video box */}
      <div className="mt-2">
        {item.videoUrl ? (
          <div>
            <button
              onClick={() => setVideoOpen(!videoOpen)}
              className="w-full aspect-video rounded-lg overflow-hidden border bg-muted relative flex items-center justify-center group hover:border-purple-400 transition-colors"
            >
              {videoOpen ? (
                <iframe
                  src={getEmbedUrl(item.videoUrl) || ""}
                  className="w-full h-full"
                  title={item.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <>
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-pink-500/10 flex flex-col items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-red-500 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                      <Play className="w-5 h-5 text-white mr-0.5" fill="white" />
                    </div>
                    <span className="text-xs mt-2 text-muted-foreground">{item.videoTitle || "اضغط للتشغيل"}</span>
                  </div>
                </>
              )}
            </button>
            <div className="flex items-center justify-between mt-1">
              <a
                href={item.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-purple-600 hover:underline flex items-center gap-1"
              >
                <Youtube className="w-3 h-3" />
                فتح على YouTube
              </a>
              <span className="text-xs text-muted-foreground">{videoOpen ? "اضغط للإخفاء" : "اضغط للعرض"}</span>
            </div>
          </div>
        ) : (
          <button
            onClick={onEdit}
            className="w-full aspect-video rounded-lg border-2 border-dashed border-purple-200 dark:border-purple-800 hover:border-purple-400 transition-colors flex flex-col items-center justify-center text-purple-400 hover:text-purple-600"
          >
            <Youtube className="w-8 h-8 mb-1" />
            <span className="text-xs">أضف فيديو YouTube</span>
          </button>
        )}
      </div>
    </div>
  );
}

function PlanItemDialog({
  open, onOpenChange, editing, onSave,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: PlanItem | null;
  onSave: (data: any) => void;
}) {
  const [dayOfWeek, setDayOfWeek] = useState("0");
  const [type, setType] = useState("pushup");
  const [title, setTitle] = useState("");
  const [targetReps, setTargetReps] = useState("");
  const [targetSets, setTargetSets] = useState("");
  const [targetDurationMin, setTargetDurationMin] = useState("");
  const [targetDistanceKm, setTargetDistanceKm] = useState("");
  const [notes, setNotes] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [location, setLocation] = useState("home");
  const [equipment, setEquipment] = useState("بدون أدوات");

  useEffect(() => {
    if (editing) {
      setDayOfWeek(String(editing.dayOfWeek));
      setType(editing.type);
      setTitle(editing.title);
      setTargetReps(editing.targetReps ? String(editing.targetReps) : "");
      setTargetSets(editing.targetSets ? String(editing.targetSets) : "");
      setTargetDurationMin(editing.targetDurationMin ? String(editing.targetDurationMin) : "");
      setTargetDistanceKm(editing.targetDistanceKm ? String(editing.targetDistanceKm) : "");
      setNotes(editing.notes || "");
      setVideoUrl(editing.videoUrl || "");
      setVideoTitle(editing.videoTitle || "");
      setLocation(editing.location);
      setEquipment(editing.equipment);
    } else {
      setDayOfWeek("0"); setType("pushup"); setTitle("");
      setTargetReps(""); setTargetSets(""); setTargetDurationMin(""); setTargetDistanceKm("");
      setNotes(""); setVideoUrl(""); setVideoTitle("");
      setLocation("home"); setEquipment("بدون أدوات");
    }
  }, [editing, open]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("أدخل عنوان التمرين");
      return;
    }
    onSave({
      dayOfWeek, type, title,
      targetReps, targetSets, targetDurationMin, targetDistanceKm,
      notes, videoUrl, videoTitle, location, equipment,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "تعديل التمرين" : "إضافة تمرين للجدول"}</DialogTitle>
          <DialogDescription>حدد اليوم والتمرين والفيديو الخاص بك</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>اليوم</Label>
              <Select value={dayOfWeek} onValueChange={setDayOfWeek}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DAYS.map(d => (
                    <SelectItem key={d.value} value={String(d.value)}>{d.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>نوع التمرين</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EXERCISE_TYPES.map(t => (
                    <SelectItem key={t.value} value={t.value}>{t.icon} {t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="title">عنوان التمرين *</Label>
            <Input
              id="title"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="مثال: تمرين الضغط - 3 جولات"
              required
            />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 rounded-xl bg-muted/50">
            <div>
              <Label>المجموعات</Label>
              <Input type="number" min="0" value={targetSets} onChange={e => setTargetSets(e.target.value)} placeholder="0" />
            </div>
            <div>
              <Label>التكرارات</Label>
              <Input type="number" min="0" value={targetReps} onChange={e => setTargetReps(e.target.value)} placeholder="0" />
            </div>
            <div>
              <Label>المدة (د)</Label>
              <Input type="number" min="0" value={targetDurationMin} onChange={e => setTargetDurationMin(e.target.value)} placeholder="0" />
            </div>
            <div>
              <Label>المسافة (كم)</Label>
              <Input type="number" step="0.1" min="0" value={targetDistanceKm} onChange={e => setTargetDistanceKm(e.target.value)} placeholder="0" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>المكان</Label>
              <Select value={location} onValueChange={setLocation}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="home">🏠 المنزل (بدون أدوات)</SelectItem>
                  <SelectItem value="street">🏃 الشارع (جري/مشي)</SelectItem>
                  <SelectItem value="gym">🏋️ الجيم</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="equipment">المعدات المطلوبة</Label>
              <Input
                id="equipment"
                value={equipment}
                onChange={e => setEquipment(e.target.value)}
                placeholder="بدون أدوات / حبل / دمبلز..."
              />
            </div>
          </div>

          {/* Video URL */}
          <div className="p-4 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800 space-y-3">
            <div className="flex items-center gap-2">
              <Youtube className="w-4 h-4 text-purple-600" />
              <h4 className="font-semibold text-sm">فيديو التمرين</h4>
            </div>
            <div>
              <Label htmlFor="videoUrl">رابط YouTube</Label>
              <Input
                id="videoUrl"
                type="url"
                dir="ltr"
                value={videoUrl}
                onChange={e => setVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="text-left font-mono text-sm"
              />
              <p className="text-xs text-muted-foreground mt-1">
                الصق رابط أي فيديو YouTube تفضّله لهذا التمرين
              </p>
            </div>
            <div>
              <Label htmlFor="videoTitle">عنوان الفيديو (اختياري)</Label>
              <Input
                id="videoTitle"
                value={videoTitle}
                onChange={e => setVideoTitle(e.target.value)}
                placeholder="مثال: طريقة الضغط الصحيحة"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="notes">ملاحظات</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="تقنية الأداء، نصائح..."
              rows={2}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button type="submit" className="bg-purple-600 hover:bg-purple-700">
              {editing ? "حفظ" : "إضافة"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* =================== Sessions Log Tab =================== */

function SessionsLogTab() {
  const [exercises, setExercises] = useState<ExerciseSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ExerciseSession | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await exercisesApi.list();
      setExercises(data || []);
    } catch (e: any) {
      toast.error("تعذّر تحميل السجل");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (formData: any) => {
    try {
      const normalized = {
        type: formData.type,
        title: formData.title,
        durationMin: formData.durationMin ? parseFloat(formData.durationMin) : null,
        reps: formData.reps ? parseInt(formData.reps) : null,
        sets: formData.sets ? parseInt(formData.sets) : null,
        distanceKm: formData.distanceKm ? parseFloat(formData.distanceKm) : null,
        weightKg: formData.weightKg ? parseFloat(formData.weightKg) : null,
        caloriesBurned: formData.caloriesBurned ? parseInt(formData.caloriesBurned) : null,
        notes: formData.notes || null,
        date: formData.date,
      };
      if (editing) {
        await exercisesApi.update(editing.id, normalized);
      } else {
        await exercisesApi.create(normalized);
      }
      toast.success(editing ? "تم التحديث" : "تم تسجيل التمرين");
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
      await exercisesApi.remove(deleteId);
      toast.success("تم الحذف");
      setDeleteId(null);
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const thisMonth = exercises.filter(e => {
    const d = toDate(e.date);
    return d && d >= startOfMonth;
  });
  const totalMinutes = thisMonth.reduce((s, e) => s + (e.durationMin || 0), 0);
  const totalCalories = thisMonth.reduce((s, e) => s + (e.caloriesBurned || 0), 0);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950/30 dark:to-purple-900/20 border-purple-200 dark:border-purple-800">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="w-4 h-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-700 dark:text-purple-300">جلسات الشهر</span>
            </div>
            <div className="text-2xl font-bold">{thisMonth.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="w-4 h-4 text-blue-500" />
              <span className="text-sm font-medium text-muted-foreground">إجمالي الدقائق</span>
            </div>
            <div className="text-2xl font-bold">{formatNumber(totalMinutes)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Flame className="w-4 h-4 text-orange-500" />
              <span className="text-sm font-medium text-muted-foreground">السعرات</span>
            </div>
            <div className="text-2xl font-bold">{formatNumber(totalCalories)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-medium text-muted-foreground">إجمالي السجل</span>
            </div>
            <div className="text-2xl font-bold">{exercises.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Add button */}
      <div className="flex justify-end">
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="bg-purple-600 hover:bg-purple-700">
          <Plus className="w-4 h-4 ml-2" />
          تسجيل جلسة
        </Button>
      </div>

      {/* Sessions list */}
      {exercises.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            <Dumbbell className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>لم تسجّل أي جلسة بعد</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-4">
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {exercises.slice(0, 30).map(ex => {
                const cfg = EXERCISE_TYPES.find(t => t.value === ex.type) || EXERCISE_TYPES[EXERCISE_TYPES.length - 1];
                return (
                  <div key={ex.id} className="flex items-start gap-3 p-3 rounded-xl border hover:shadow-sm transition-all">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center text-xl shrink-0" style={{ background: `${cfg.color}20` }}>
                      {cfg.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-medium text-sm truncate">{ex.title}</h4>
                          <p className="text-xs text-muted-foreground">{formatDate(ex.date)}</p>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setEditing(ex); setDialogOpen(true); }}>
                            <Edit2 className="w-3 h-3" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setDeleteId(ex.id)}>
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 mt-2 text-xs">
                        {ex.durationMin && <Badge variant="outline" className="text-xs">{ex.durationMin} دقيقة</Badge>}
                        {ex.reps && <Badge variant="outline" className="text-xs">{ex.sets ? `${ex.sets}×` : ""}{ex.reps} تكرار</Badge>}
                        {ex.distanceKm && <Badge variant="outline" className="text-xs">{ex.distanceKm} كم</Badge>}
                        {ex.caloriesBurned && <Badge variant="outline" className="text-xs text-orange-600">{ex.caloriesBurned} سعرة</Badge>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <SessionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editing={editing}
        onSave={handleSave}
      />

      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
            <AlertDialogDescription>سيتم حذف هذه الجلسة من السجل.</AlertDialogDescription>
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

function SessionDialog({
  open, onOpenChange, editing, onSave,
}: any) {
  const [type, setType] = useState("pushup");
  const [title, setTitle] = useState("");
  const [durationMin, setDurationMin] = useState("");
  const [reps, setReps] = useState("");
  const [sets, setSets] = useState("");
  const [distanceKm, setDistanceKm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [caloriesBurned, setCaloriesBurned] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (editing) {
      setType(editing.type); setTitle(editing.title);
      setDurationMin(editing.durationMin ? String(editing.durationMin) : "");
      setReps(editing.reps ? String(editing.reps) : "");
      setSets(editing.sets ? String(editing.sets) : "");
      setDistanceKm(editing.distanceKm ? String(editing.distanceKm) : "");
      setWeightKg(editing.weightKg ? String(editing.weightKg) : "");
      setCaloriesBurned(editing.caloriesBurned ? String(editing.caloriesBurned) : "");
      setDate(editing.date ? toDateInputValue(editing.date) : new Date().toISOString().split("T")[0]);
      setNotes(editing.notes || "");
    } else {
      setType("pushup"); setTitle(""); setDurationMin(""); setReps("");
      setSets(""); setDistanceKm(""); setWeightKg(""); setCaloriesBurned("");
      setDate(new Date().toISOString().split("T")[0]); setNotes("");
    }
  }, [editing, open]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { toast.error("أدخل عنوان الجلسة"); return; }
    onSave({ type, title, durationMin, reps, sets, distanceKm, weightKg, caloriesBurned, date, notes });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "تعديل الجلسة" : "تسجيل جلسة جديدة"}</DialogTitle>
          <DialogDescription>سجّل تفاصيل جلسة تمرينك</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>نوع التمرين</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EXERCISE_TYPES.map(t => (
                    <SelectItem key={t.value} value={t.value}>{t.icon} {t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="title">العنوان *</Label>
              <Input id="title" value={title} onChange={e => setTitle(e.target.value)} placeholder="تمرين ضغط الصباح" required />
            </div>
          </div>
          <div>
            <Label>التاريخ</Label>
            <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4 rounded-xl bg-muted/50">
            <div>
              <Label>المدة (د)</Label>
              <Input type="number" min="0" value={durationMin} onChange={e => setDurationMin(e.target.value)} />
            </div>
            <div>
              <Label>التكرارات</Label>
              <Input type="number" min="0" value={reps} onChange={e => setReps(e.target.value)} />
            </div>
            <div>
              <Label>المجموعات</Label>
              <Input type="number" min="0" value={sets} onChange={e => setSets(e.target.value)} />
            </div>
            {(type === "running" || type === "walking" || type === "cycling") && (
              <div>
                <Label>المسافة (كم)</Label>
                <Input type="number" step="0.01" min="0" value={distanceKm} onChange={e => setDistanceKm(e.target.value)} />
              </div>
            )}
            {type === "weight" && (
              <div>
                <Label>الوزن (كجم)</Label>
                <Input type="number" step="0.5" min="0" value={weightKg} onChange={e => setWeightKg(e.target.value)} />
              </div>
            )}
            <div>
              <Label>السعرات</Label>
              <Input type="number" min="0" value={caloriesBurned} onChange={e => setCaloriesBurned(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>ملاحظات</Label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="كيف شعرت؟" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button type="submit" className="bg-purple-600 hover:bg-purple-700">
              {editing ? "حفظ" : "تسجيل"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
