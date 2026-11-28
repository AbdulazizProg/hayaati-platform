"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Bell, BellOff, Check, X, Send, MessageCircle, Clock,
  AlertTriangle, TrendingDown, BookOpen, Dumbbell, Target,
} from "lucide-react";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatCurrency, formatDate, relativeDay } from "@/lib/helpers";
import { toast } from "sonner";
import { notificationsApi } from "@/lib/firestore-data";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  relatedId: string | null;
  relatedType: string | null;
  scheduledFor: string;
  sentAt: string | null;
  status: string;
  channel: string;
  createdAt: string;
}

const TYPE_CONFIG: Record<string, { icon: any; color: string; label: string }> = {
  expense_due: { icon: TrendingDown, color: "text-red-500", label: "مصروف مستحق" },
  income_pending: { icon: AlertTriangle, color: "text-amber-500", label: "إيراد معلّق" },
  quran_review: { icon: BookOpen, color: "text-emerald-600", label: "مراجعة قرآن" },
  exercise: { icon: Dumbbell, color: "text-purple-600", label: "تمرين رياضي" },
  budget_alert: { icon: Target, color: "text-orange-500", label: "تنبيه ميزانية" },
  general: { icon: Bell, color: "text-muted-foreground", label: "عام" },
};

export function NotificationsSection() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    try {
      const data = await notificationsApi.list();
      setNotifications(data || []);
    } catch (e: any) {
      toast.error("تعذّر تحميل التنبيهات");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAction = async (id: string, action: string) => {
    try {
      const update: any = {};
      if (action === "read") update.status = "read";
      else if (action === "dismiss") update.status = "dismissed";
      else if (action === "send_now") {
        update.status = "sent";
        update.sentAt = new Date().toISOString();
      }
      await notificationsApi.update(id, update);
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const sendWhatsapp = async (n: NotificationItem) => {
    // Use user's phone from settings (loaded in AppShell)
    // Fallback: try to get from getUser
    try {
      const { getUser } = await import("@/lib/firestore-data");
      const user = await getUser();
      const phone = user?.phone || "";
      if (!phone) {
        toast.error("لا يوجد رقم واتساب. اضبط رقمك في الإعدادات أولاً");
        return;
      }
      const msg = `${n.title}\n\n${n.message}\n\nمنصة حياتي - إدارة شخصية متكاملة`;
      const { openWhatsappWithMessage } = await import("@/lib/helpers");
      const opened = openWhatsappWithMessage(phone, msg);
      if (opened) {
        toast.success("تم فتح واتساب بالرسالة الجاهزة");
        handleAction(n.id, "send_now");
      } else {
        toast.error("تعذّر فتح واتساب");
      }
    } catch (e: any) {
      toast.error(e.message || "خطأ");
    }
  };

  const filtered = notifications.filter(n => {
    if (filter === "all") return true;
    if (filter === "unread") return n.status === "pending" || n.status === "sent";
    if (filter === "read") return n.status === "read";
    if (filter === "dismissed") return n.status === "dismissed";
    return true;
  });

  const unreadCount = notifications.filter(n => n.status === "pending" || n.status === "sent").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Bell className="w-8 h-8 text-amber-500" />
          مركز التنبيهات
        </h1>
        <p className="text-muted-foreground mt-1">
          جميع تذكيراتك وإشعاراتك في مكان واحد - مع إمكانية الإرسال على واتساب
        </p>
      </div>

      {/* WhatsApp notice */}
      <Card className="bg-gradient-to-br from-emerald-50 to-amber-50 dark:from-emerald-950/30 dark:to-amber-950/30 border-emerald-200 dark:border-emerald-800">
        <CardContent className="p-4 flex items-start gap-3">
          <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-900">
            <MessageCircle className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-sm">تكامل واتساب للتنبيهات</h3>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              يتم إرسال تنبيهاتك على واتساب قبل موعد الاستحقاق. للتفعيل الفعلي، اضبط رقمك ورابطتك بـ WhatsApp Business API من صفحة الإعدادات.
              حاليًا، تعمل التنبيهات في وضع المحاكاة وتُسجَّل في سجل الرسائل.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-amber-500">{unreadCount}</div>
            <div className="text-xs text-muted-foreground">تنبيهات غير مقروءة</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{notifications.filter(n => n.type === "expense_due").length}</div>
            <div className="text-xs text-muted-foreground">تنبيهات مصروفات</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{notifications.filter(n => n.type === "income_pending").length}</div>
            <div className="text-xs text-muted-foreground">تنبيهات إيرادات</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{notifications.filter(n => n.channel === "whatsapp" || n.channel === "both").length}</div>
            <div className="text-xs text-muted-foreground">قناة واتساب</div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="all">الكل</TabsTrigger>
          <TabsTrigger value="unread">غير مقروء</TabsTrigger>
          <TabsTrigger value="read">مقروء</TabsTrigger>
          <TabsTrigger value="dismissed">مُلغى</TabsTrigger>
        </TabsList>

        <TabsContent value={filter} className="mt-4 space-y-2">
          {filtered.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center text-muted-foreground">
                <BellOff className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>لا توجد تنبيهات في هذا القسم</p>
              </CardContent>
            </Card>
          ) : (
            filtered.map(n => {
              const cfg = TYPE_CONFIG[n.type] || TYPE_CONFIG.general;
              const Icon = cfg.icon;
              const isPending = n.status === "pending";
              const isSent = n.status === "sent";
              return (
                <motion.div
                  key={n.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Card className={`${isPending ? "border-amber-300 dark:border-amber-800 bg-amber-50/30 dark:bg-amber-950/10" : ""}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-lg bg-muted ${cfg.color}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="font-semibold text-sm">{n.title}</h3>
                              <p className="text-xs text-muted-foreground mt-1">{n.message}</p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {isPending && (
                                <Badge variant="outline" className="text-amber-600 border-amber-300">
                                  <Clock className="w-3 h-3 ml-1" />
                                  {relativeDay(n.scheduledFor)}
                                </Badge>
                              )}
                              {isSent && (
                                <Badge variant="outline" className="text-emerald-600 border-emerald-300">
                                  <Check className="w-3 h-3 ml-1" />
                                  مُرسل
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                            <Badge variant="secondary" className="text-xs">{cfg.label}</Badge>
                            {n.channel === "whatsapp" || n.channel === "both" ? (
                              <span className="flex items-center gap-1">
                                <MessageCircle className="w-3 h-3" /> واتساب
                              </span>
                            ) : null}
                            <span>•</span>
                            <span>{formatDate(n.scheduledFor)}</span>
                          </div>
                          <div className="flex gap-2 mt-3">
                            {(isPending || isSent) && (
                              <>
                                <Button size="sm" variant="ghost" className="h-7" onClick={() => handleAction(n.id, "read")}>
                                  <Check className="w-3 h-3 ml-1" />
                                  مقروء
                                </Button>
                                <Button size="sm" variant="outline" className="h-7 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/30" onClick={() => sendWhatsapp(n)}>
                                  <Send className="w-3 h-3 ml-1" />
                                  إرسال واتساب
                                </Button>
                              </>
                            )}
                            <Button size="sm" variant="ghost" className="h-7 text-muted-foreground mr-auto" onClick={() => handleAction(n.id, "dismiss")}>
                              <X className="w-3 h-3 ml-1" />
                              تجاهل
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
