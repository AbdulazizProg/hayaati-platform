"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Wallet,
  TrendingDown,
  Bell,
  BookOpen,
  Dumbbell,
  BarChart3,
  FileText,
  Settings,
  Menu,
  X,
  Moon,
  Sun,
  LogOut,
  Sparkles,
  Lock,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { getDashboard } from "@/lib/firestore-data";

import { DashboardSection } from "@/components/sections/dashboard";
import { IncomesSection } from "@/components/sections/incomes";
import { ExpensesSection } from "@/components/sections/expenses";
import { NotificationsSection } from "@/components/sections/notifications";
import { QuranSection } from "@/components/sections/quran";
import { ExercisesSection } from "@/components/sections/exercises";
import { AnalyticsSection } from "@/components/sections/analytics";
import { ReportsSection } from "@/components/sections/reports";
import { SettingsSection } from "@/components/sections/settings";
import { VaultSection } from "@/components/sections/vault";

type SectionKey =
  | "dashboard"
  | "incomes"
  | "expenses"
  | "notifications"
  | "quran"
  | "exercises"
  | "analytics"
  | "reports"
  | "vault"
  | "settings";

interface NavItem {
  key: SectionKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

const NAV_ITEMS: NavItem[] = [
  { key: "dashboard", label: "الرئيسية", icon: LayoutDashboard, color: "text-emerald-600" },
  { key: "incomes", label: "الإيرادات", icon: Wallet, color: "text-emerald-600" },
  { key: "expenses", label: "المصروفات", icon: TrendingDown, color: "text-red-500" },
  { key: "notifications", label: "التنبيهات", icon: Bell, color: "text-amber-500" },
  { key: "quran", label: "القرآن الكريم", icon: BookOpen, color: "text-emerald-700" },
  { key: "exercises", label: "التمارين", icon: Dumbbell, color: "text-purple-600" },
  { key: "analytics", label: "التحليلات", icon: BarChart3, color: "text-teal-600" },
  { key: "reports", label: "التقارير", icon: FileText, color: "text-stone-600" },
  { key: "vault", label: "الخزنة الآمنة", icon: Lock, color: "text-amber-700" },
  { key: "settings", label: "الإعدادات", icon: Settings, color: "text-muted-foreground" },
];

export function AppShell({ onLogout }: { onLogout: () => void }) {
  const [active, setActive] = useState<SectionKey>("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [overdueCount, setOverdueCount] = useState(0);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const refreshBadges = useCallback(async () => {
    try {
      const data = await getDashboard();
      if (data.summary) {
        setUnreadCount(data.summary.unreadNotifications || 0);
        setOverdueCount(data.summary.overdueExpensesCount || 0);
      }
    } catch {}

    // Also check for due browser notifications
    try {
      const { settingsApi, notificationsApi } = await import("@/lib/firestore-data");
      const { checkAndShowDueNotifications } = await import("@/lib/notification-utils");
      const settings = await settingsApi.getAll();
      await checkAndShowDueNotifications(notificationsApi, settings);
    } catch {}
  }, []);

  useEffect(() => {
    refreshBadges();
    // Check every 60 seconds for badges and due notifications
    const interval = setInterval(refreshBadges, 60000);
    return () => clearInterval(interval);
     
  }, [refreshBadges, active]);

  const handleNav = (key: SectionKey) => {
    setActive(key);
    setMobileOpen(false);
  };

  const renderSection = () => {
    switch (active) {
      case "dashboard": return <DashboardSection onNavigate={handleNav} />;
      case "incomes": return <IncomesSection />;
      case "expenses": return <ExpensesSection />;
      case "notifications": return <NotificationsSection />;
      case "quran": return <QuranSection />;
      case "exercises": return <ExercisesSection />;
      case "analytics": return <AnalyticsSection />;
      case "reports": return <ReportsSection />;
      case "vault": return <VaultSection />;
      case "settings": return <SettingsSection onLogout={onLogout} />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden sticky top-0 z-40 flex items-center justify-between p-4 border-b bg-card/80 backdrop-blur-lg">
        <Button variant="ghost" size="icon" onClick={() => setMobileOpen(true)}>
          <Menu className="w-6 h-6" />
        </Button>
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="font-bold">منصة حياتي</span>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
          {mounted && theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </Button>
      </header>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="md:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25 }}
              className="md:hidden fixed top-0 right-0 bottom-0 z-50 w-72 bg-sidebar border-l p-4 overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <div className="relative group shrink-0">
                    <div className="relative w-10 h-10 rounded-xl overflow-hidden border-2 border-primary/20 shadow-md">
                      <img src="profile.png" alt="profile" className="w-full h-full object-cover" />
                    </div>
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-sidebar" />
                  </div>
                  <span className="font-bold text-lg">منصة حياتي</span>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
              <nav className="space-y-1">
                {NAV_ITEMS.map(item => (
                  <NavButton
                    key={item.key}
                    item={item}
                    active={active === item.key}
                    onClick={() => handleNav(item.key)}
                    unreadCount={item.key === "notifications" ? unreadCount : 0}
                    overdueCount={item.key === "expenses" ? overdueCount : 0}
                  />
                ))}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-72 lg:w-80 border-l bg-sidebar sticky top-0 h-screen">
        <div className="p-6 border-b">
          <div className="flex items-center gap-3">
            <div className="relative group shrink-0">
              {/* Rotating gradient ring on hover */}
              <div className="absolute -inset-0.5 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                   style={{ background: "conic-gradient(from 0deg, #0d9488, #ca8a04, #0d9488, #65a30d, #0d9488)" }} />
              <div className="relative w-12 h-12 rounded-2xl overflow-hidden border-2 border-primary/20 shadow-md transition-transform group-hover:scale-105">
                <img src="profile.png" alt="profile" className="w-full h-full object-cover" />
              </div>
              {/* Online indicator */}
              <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-sidebar" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-xl text-sidebar-foreground truncate">منصة حياتي</h1>
              <p className="text-xs text-muted-foreground">إدارة شخصية متكاملة</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(item => (
            <NavButton
              key={item.key}
              item={item}
              active={active === item.key}
              onClick={() => handleNav(item.key)}
              unreadCount={item.key === "notifications" ? unreadCount : 0}
              overdueCount={item.key === "expenses" ? overdueCount : 0}
            />
          ))}
        </nav>

        <div className="p-4 border-t space-y-2">
          <Button
            variant="ghost"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="w-full justify-start gap-2"
          >
            {mounted && theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {mounted ? (theme === "dark" ? "الوضع النهاري" : "الوضع الليلي") : "السمة"}
          </Button>
          <Button
            variant="ghost"
            onClick={onLogout}
            className="w-full justify-start gap-2 text-destructive hover:text-destructive"
          >
            <LogOut className="w-4 h-4" />
            قفل التطبيق
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden">
        <div className="p-4 md:p-8 max-w-7xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              {renderSection()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function NavButton({
  item,
  active,
  onClick,
  unreadCount = 0,
  overdueCount = 0,
}: {
  item: NavItem;
  active: boolean;
  onClick: () => void;
  unreadCount?: number;
  overdueCount?: number;
}) {
  const Icon = item.icon;
  const badge = unreadCount > 0 ? unreadCount : overdueCount > 0 ? overdueCount : 0;
  const badgeColor = unreadCount > 0 ? "bg-amber-500" : "bg-red-500";

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all relative group ${
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold shadow-sm"
          : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
      }`}
    >
      <Icon className={`w-5 h-5 ${active ? item.color : ""}`} />
      <span className="text-sm">{item.label}</span>
      {badge > 0 && (
        <Badge className={`absolute left-3 ${badgeColor} text-white text-xs h-5 min-w-5 flex items-center justify-center px-1`}>
          {badge > 9 ? "9+" : badge}
        </Badge>
      )}
    </button>
  );
}
