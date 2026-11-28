"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Settings2, Plus, Trash2, Edit2, Check, X, Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger,
} from "@/components/ui/sheet";
import { toast } from "sonner";
import { categoriesApi } from "@/lib/firestore-data";

interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  order: number;
}

const PRESET_ICONS = ["💼", "💰", "💵", "🏦", "📈", "🎨", "💻", "📱", "🛒", "🎁", "📦", "🚗", "🏠", "💡", "📋", "⭐", "🔧", "🎓", "🌿", "⚽"];
const PRESET_COLORS = ["#0d9488", "#0891b2", "#65a30d", "#ca8a04", "#dc2626", "#7c3aed", "#db2777", "#ea580c", "#16a34a", "#9333ea"];

export function CategoriesManager({ type, onSaved }: { type: "income" | "expense"; onSaved?: () => void }) {
  const [open, setOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", color: PRESET_COLORS[0], icon: PRESET_ICONS[0] });

  const load = useCallback(async () => {
    try {
      const data = await categoriesApi.list(type);
      setCategories(data || []);
    } catch (e: any) {
      toast.error("تعذّر تحميل التصنيفات");
    }
  }, [type]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  async function handleAdd() {
    if (!form.name.trim()) {
      toast.error("أدخل اسم التصنيف");
      return;
    }
    setLoading(true);
    try {
      await categoriesApi.create(type, { ...form, order: 0 });
      toast.success("تمت إضافة التصنيف");
      setForm({ name: "", color: PRESET_COLORS[0], icon: PRESET_ICONS[0] });
      load();
      onSaved?.();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdate(id: string) {
    setLoading(true);
    try {
      await categoriesApi.update(type, id, form);
      toast.success("تم التحديث");
      setEditingId(null);
      load();
      onSaved?.();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("حذف هذا التصنيف؟")) return;
    try {
      await categoriesApi.remove(type, id);
      toast.success("تم الحذف");
      load();
      onSaved?.();
    } catch (e: any) {
      toast.error(e.message);
    }
  }

  function startEdit(cat: Category) {
    setEditingId(cat.id);
    setForm({ name: cat.name, color: cat.color, icon: cat.icon });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline">
          <Settings2 className="w-4 h-4 ml-2" />
          التصنيفات
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Tag className="w-5 h-5 text-primary" />
            إدارة تصنيفات {type === "income" ? "الإيرادات" : "المصروفات"}
          </SheetTitle>
          <SheetDescription>
            أضف تصنيفات مخصصة تظهر في القائمة المنسدلة عند إضافة {type === "income" ? "إيراد" : "مصروف"}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          {/* Add new */}
          <div className="p-4 rounded-xl border bg-card space-y-3">
            <h4 className="font-semibold text-sm">إضافة تصنيف جديد</h4>
            <div>
              <Label>اسم التصنيف</Label>
              <Input
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                placeholder={type === "income" ? "مثال: استشارات برمجية" : "مثال: اشتراك نتflix"}
              />
            </div>
            <div>
              <Label>الأيقونة</Label>
              <div className="flex flex-wrap gap-1 mt-1">
                {PRESET_ICONS.map(ic => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setForm({ ...form, icon: ic })}
                    className={`w-9 h-9 rounded-lg text-lg transition-all ${
                      form.icon === ic ? "bg-primary text-primary-foreground scale-110" : "bg-muted hover:bg-muted/70"
                    }`}
                  >
                    {ic}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label>اللون</Label>
              <div className="flex flex-wrap gap-2 mt-1">
                {PRESET_COLORS.map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm({ ...form, color: c })}
                    style={{ background: c }}
                    className={`w-8 h-8 rounded-full transition-all ${
                      form.color === c ? "ring-2 ring-offset-2 ring-foreground scale-110" : ""
                    }`}
                  />
                ))}
              </div>
            </div>
            <Button onClick={editingId ? () => handleUpdate(editingId) : handleAdd} disabled={loading} className="w-full">
              {editingId ? "حفظ التعديل" : "إضافة"}
            </Button>
            {editingId && (
              <Button variant="outline" className="w-full" onClick={() => { setEditingId(null); setForm({ name: "", color: PRESET_COLORS[0], icon: PRESET_ICONS[0] }); }}>
                إلغاء التعديل
              </Button>
            )}
          </div>

          {/* Existing */}
          <div className="space-y-2">
            <h4 className="font-semibold text-sm px-1">التصنيفات الحالية ({categories.length})</h4>
            {categories.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-6">لا توجد تصنيفات مخصصة بعد</p>
            ) : (
              categories.map(cat => (
                <motion.div
                  key={cat.id}
                  layout
                  className="flex items-center gap-3 p-3 rounded-xl border bg-card hover:shadow-sm transition-shadow"
                >
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center text-lg shrink-0"
                    style={{ background: `${cat.color}20`, color: cat.color }}
                  >
                    {cat.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{cat.name}</div>
                    <div className="flex items-center gap-1 text-xs">
                      <span className="w-3 h-3 rounded-full" style={{ background: cat.color }} />
                      <span className="text-muted-foreground">{cat.color}</span>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => startEdit(cat)}>
                      <Edit2 className="w-3 h-3" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => handleDelete(cat.id)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
