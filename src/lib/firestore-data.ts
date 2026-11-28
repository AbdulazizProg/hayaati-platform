// Firestore data layer - replaces all API routes for static export
// All operations are client-side using Firebase Firestore SDK
import { getFirebase } from "./firebase";
import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  addDoc, query, where, orderBy, limit, onSnapshot, serverTimestamp,
  type DocumentData, Timestamp,
} from "firebase/firestore";

// Helper: wrap async operation with a timeout (10s default)
async function withTimeout<T>(promise: Promise<T>, ms: number = 15000, label: string = "العملية"): Promise<T> {
  let timer: any;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} استغرقت وقتًا طويلاً - تحقق من اتصال الإنترنت وقواعد Firestore`)), ms);
  });
  try {
    const result = await Promise.race([promise, timeout]);
    clearTimeout(timer);
    return result;
  } catch (e) {
    clearTimeout(timer);
    throw e;
  }
}

// Better error messages for Firebase errors
function friendlyError(e: any): Error {
  const code = e?.code || "";
  const msg = e?.message || String(e);
  if (code === "permission-denied" || msg.includes("permission")) {
    return new Error("⚠️ صلاحيات Firestore: راجع قواعد الأمان في Firebase Console → Firestore → Rules. يجب أن تسمح بـ read/write.");
  }
  if (code === "unavailable" || msg.includes("offline") || msg.includes("network")) {
    return new Error("⚠️ تعذّر الاتصال بـ Firebase. تحقق من اتصال الإنترنت ومن صحة projectId في .env.local");
  }
  if (code === "not-found" || msg.includes("project")) {
    return new Error("⚠️ مشروع Firebase غير موجود. تحقق من NEXT_PUBLIC_FIREBASE_PROJECT_ID في .env.local");
  }
  if (code === "invalid-argument") {
    return new Error("⚠️ إعداد Firebase غير صحيح: " + msg);
  }
  return new Error(msg);
}
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "./helpers";

// ========== Types ==========
export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  pinHash: string;
  vaultPinHash?: string | null;
  currency: string;
  monthlyBudget: number;
  createdAt: any;
  updatedAt: any;
}

export interface Income {
  id: string;
  type: string;
  title: string;
  clientName?: string | null;
  clientPhone?: string | null;
  serviceDescription?: string | null;
  amount: number;
  currency: string; // per-entry currency (e.g. "SAR", "EGP")
  category: string;
  categoryId?: string | null;
  deliveryStatus: string;
  deliveryDate?: string | null;
  paymentStatus: string;
  paidAmount: number;
  paidDate?: string | null;
  isRecurring: boolean;
  recurrenceRule?: string | null;
  notes?: string | null;
  dueDate?: string | null;
  createdAt: any;
  updatedAt: any;
}

export interface Expense {
  id: string;
  title: string;
  category: string;
  categoryId?: string | null;
  amount: number;
  currency: string; // per-entry currency
  isRecurring: boolean;
  recurrenceRule?: string | null;
  dueDate: string;
  paidDate?: string | null;
  status: string;
  notifyDaysBefore: number;
  notifyWhatsapp: boolean;
  notifyInApp: boolean;
  notes?: string | null;
  createdAt: any;
  updatedAt: any;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  relatedId?: string | null;
  relatedType?: string | null;
  scheduledFor: string;
  sentAt?: string | null;
  status: string;
  channel: string;
  createdAt: any;
}

export interface QuranRecord {
  id?: string;
  surahNumber: number;
  surahName: string;
  juz: number;
  totalPages: number;
  memStatus: string;
  readStatus: string;
  pagesMemorized: number;
  reviewCount: number;
  lastReviewDate?: string | null;
  notes?: string | null;
  order?: number;
}

export interface ExerciseSession {
  id: string;
  type: string;
  title: string;
  durationMin?: number | null;
  reps?: number | null;
  sets?: number | null;
  distanceKm?: number | null;
  weightKg?: number | null;
  caloriesBurned?: number | null;
  notes?: string | null;
  videoUrl?: string | null;
  videoTitle?: string | null;
  date: string;
}

export interface ExercisePlanItem {
  id: string;
  dayOfWeek: number;
  order: number;
  type: string;
  title: string;
  targetReps?: number | null;
  targetSets?: number | null;
  targetDurationMin?: number | null;
  targetDistanceKm?: number | null;
  notes?: string | null;
  videoUrl?: string | null;
  videoTitle?: string | null;
  location: string;
  equipment: string;
}

export interface VaultEntry {
  id: string;
  type: string;
  name: string;
  data: string;
  isFavorite: boolean;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  builtinKey?: string | null;
  order: number;
}

export interface QuranScheduleEntry {
  id: string;
  weekNumber: number;
  dayOfWeek: number;
  dayType: string;
  range: string;
  surahNumber?: number | null;
  surahName?: string | null;
  startRef?: string | null;
  endRef?: string | null;
  status: string;
  completedAt?: string | null;
  rewardPoints: number;
  notes?: string | null;
}

// ========== Helper: convert Firestore doc to object ==========
function docToObj<T = DocumentData>(d: any): T {
  return { id: d.id, ...d.data() } as T;
}

// Single-user app: use a fixed user ID "me" (could be replaced by Firebase Auth UID later)
const USER_ID = "me";

// ========== Auth ==========
export async function getUser(): Promise<User | null> {
  const { db } = getFirebase();
  try {
    const snap = await withTimeout(getDoc(doc(db, "users", USER_ID)), 15000, "قراءة المستخدم");
    return snap.exists() ? (snap.data() as User) : null;
  } catch (e: any) {
    throw friendlyError(e);
  }
}

export async function createUser(data: Partial<User>): Promise<User> {
  const { db } = getFirebase();
  const now = Date.now();
  const user: User = {
    id: USER_ID,
    name: data.name || "صاحب الحساب",
    email: data.email || "owner@hayaati.local",
    // Default Saudi phone if none provided (user can change in settings)
    phone: data.phone ?? "0590237828",
    pinHash: data.pinHash || "",
    vaultPinHash: data.vaultPinHash ?? null,
    currency: data.currency || "SAR",
    monthlyBudget: data.monthlyBudget || 0,
    createdAt: now,
    updatedAt: now,
  };
  try {
    await withTimeout(setDoc(doc(db, "users", USER_ID), user), 15000, "إنشاء الحساب");
    return user;
  } catch (e: any) {
    throw friendlyError(e);
  }
}

export async function updateUser(updates: Partial<User>): Promise<void> {
  const { db } = getFirebase();
  try {
    await withTimeout(updateDoc(doc(db, "users", USER_ID), { ...updates, updatedAt: Date.now() }), 15000, "تحديث المستخدم");
  } catch (e: any) {
    throw friendlyError(e);
  }
}

export async function hasAccount(): Promise<boolean> {
  try {
    const u = await getUser();
    return !!u;
  } catch {
    return false;
  }
}

// ========== Collection helpers ==========
async function listCollection<T>(name: string): Promise<T[]> {
  const { db } = getFirebase();
  const q = query(collection(db, "users", USER_ID, name));
  const snap = await getDocs(q);
  return snap.docs.map(d => docToObj<T>(d));
}

async function addItem<T>(name: string, data: any): Promise<T> {
  const { db } = getFirebase();
  const now = Date.now();
  const ref = await addDoc(collection(db, "users", USER_ID, name), {
    ...data,
    createdAt: now,
    updatedAt: now,
  });
  return { id: ref.id, ...data } as T;
}

async function updateItem(name: string, id: string, data: any): Promise<void> {
  const { db } = getFirebase();
  await updateDoc(doc(db, "users", USER_ID, name, id), { ...data, updatedAt: Date.now() });
}

async function deleteItem(name: string, id: string): Promise<void> {
  const { db } = getFirebase();
  await deleteDoc(doc(db, "users", USER_ID, name, id));
}

// ========== Incomes ==========
export const incomesApi = {
  list: () => listCollection<Income>("incomes"),
  create: (data: any) => addItem<Income>("incomes", data),
  update: (id: string, data: any) => updateItem("incomes", id, data),
  remove: (id: string) => deleteItem("incomes", id),
};

// ========== Expenses ==========
export const expensesApi = {
  list: () => listCollection<Expense>("expenses"),
  create: (data: any) => addItem<Expense>("expenses", data),
  update: (id: string, data: any) => updateItem("expenses", id, data),
  remove: (id: string) => deleteItem("expenses", id),
};

// ========== Notifications ==========
export const notificationsApi = {
  list: async (status?: string) => {
    const all = await listCollection<Notification>("notifications");
    return status ? all.filter(n => n.status === status) : all;
  },
  create: (data: any) => addItem<Notification>("notifications", data),
  update: (id: string, data: any) => updateItem("notifications", id, data),
  remove: (id: string) => deleteItem("notifications", id),
};

// ========== Quran records ==========
export const quranApi = {
  list: () => listCollection<QuranRecord>("quranRecords"),
  upsert: async (surahNumber: number, data: any) => {
    const { db } = getFirebase();
    const all = await listCollection<QuranRecord>("quranRecords");
    const existing = all.find(r => r.surahNumber === surahNumber);
    if (existing?.id) {
      await updateItem("quranRecords", existing.id, data);
    } else {
      await addItem("quranRecords", { surahNumber, ...data });
    }
  },
  remove: (id: string) => deleteItem("quranRecords", id),
  clearAll: async () => {
    const all = await listCollection<QuranRecord>("quranRecords");
    await Promise.all(all.map(r => r.id && deleteItem("quranRecords", r.id)));
  },
};

// ========== Quran schedule ==========
export const quranScheduleApi = {
  list: () => listCollection<QuranScheduleEntry>("quranSchedule"),
  create: (data: any) => addItem<QuranScheduleEntry>("quranSchedule", data),
  update: (id: string, data: any) => updateItem("quranSchedule", id, data),
  remove: (id: string) => deleteItem("quranSchedule", id),
  clearAll: async () => {
    const all = await listCollection<QuranScheduleEntry>("quranSchedule");
    await Promise.all(all.map(r => r.id && deleteItem("quranSchedule", r.id)));
  },
  setConfig: async (config: any) => {
    const { db } = getFirebase();
    await setDoc(doc(db, "users", USER_ID, "settings", "quran_schedule_config"), { value: JSON.stringify(config) });
  },
  getConfig: async () => {
    const { db } = getFirebase();
    const snap = await getDoc(doc(db, "users", USER_ID, "settings", "quran_schedule_config"));
    if (!snap.exists()) return null;
    try { return JSON.parse((snap.data() as any).value); } catch { return null; }
  },
};

// ========== Exercises ==========
export const exercisesApi = {
  list: () => listCollection<ExerciseSession>("exercises"),
  create: (data: any) => addItem<ExerciseSession>("exercises", data),
  update: (id: string, data: any) => updateItem("exercises", id, data),
  remove: (id: string) => deleteItem("exercises", id),
};

// ========== Exercise plan ==========
export const exercisePlanApi = {
  list: () => listCollection<ExercisePlanItem>("exercisePlan"),
  create: (data: any) => addItem<ExercisePlanItem>("exercisePlan", data),
  update: (id: string, data: any) => updateItem("exercisePlan", id, data),
  remove: (id: string) => deleteItem("exercisePlan", id),
  clearAll: async () => {
    const all = await listCollection<ExercisePlanItem>("exercisePlan");
    await Promise.all(all.map(r => r.id && deleteItem("exercisePlan", r.id)));
  },
};

// ========== Vault ==========
export const vaultApi = {
  list: () => listCollection<VaultEntry>("vaultEntries"),
  create: (data: any) => addItem<VaultEntry>("vaultEntries", data),
  update: (id: string, data: any) => updateItem("vaultEntries", id, data),
  remove: (id: string) => deleteItem("vaultEntries", id),
};

// ========== Categories (income / expense) ==========
export const categoriesApi = {
  list: (type: "income" | "expense") => listCollection<Category>(`${type}Categories`),
  create: (type: "income" | "expense", data: any) => addItem<Category>(`${type}Categories`, data),
  update: (type: "income" | "expense", id: string, data: any) => updateItem(`${type}Categories`, id, data),
  remove: (type: "income" | "expense", id: string) => deleteItem(`${type}Categories`, id),
};

// ========== Settings ==========
export const settingsApi = {
  getAll: async (): Promise<Record<string, string>> => {
    const { db } = getFirebase();
    const snap = await getDocs(collection(db, "users", USER_ID, "settings"));
    const map: Record<string, string> = {};
    snap.forEach(d => {
      const data = d.data() as any;
      if (data.value) map[d.id] = data.value;
    });
    return map;
  },
  set: async (key: string, value: string) => {
    const { db } = getFirebase();
    await setDoc(doc(db, "users", USER_ID, "settings", key), { value, updatedAt: Date.now() });
  },
};

// ========== Dashboard ==========
export async function getDashboard() {
  const [user, incomes, expenses, notifications, quranRecords, exercises] = await Promise.all([
    getUser(),
    incomesApi.list(),
    expensesApi.list(),
    notificationsApi.list(),
    quranApi.list(),
    exercisesApi.list(),
  ]);

  if (!user) return { user: null, summary: null };

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  // Helper: get the relevant date for an income/expense (paidDate > dueDate > createdAt)
  function getEntryDate(entry: any): Date | null {
    const d = entry.paidDate || entry.dueDate || entry.createdAt;
    if (!d) return null;
    try {
      // Handle Firestore Timestamp, ISO string, or number (ms)
      if (typeof d === "number") return new Date(d);
      if (d && typeof d === "object" && "toDate" in d) return (d as any).toDate();
      return new Date(d);
    } catch { return null; }
  }

  // Filter incomes by month (using paidDate > dueDate > createdAt)
  const incomesThisMonth = incomes.filter(i => {
    const d = getEntryDate(i);
    return d && d >= startOfMonth && d <= endOfMonth;
  });

  const totalSalaryThisMonth = incomesThisMonth
    .filter(i => i.type === "salary")
    .reduce((s, i) => s + i.amount, 0);
  const totalFreelanceThisMonth = incomesThisMonth
    .filter(i => i.type === "freelance")
    .reduce((s, i) => s + i.amount, 0);
  const totalIncomeThisMonth = totalSalaryThisMonth + totalFreelanceThisMonth;

  // Received (paid) vs pending (unpaid/partial)
  const receivedIncomeThisMonth = incomesThisMonth
    .filter(i => i.paymentStatus === "paid")
    .reduce((s, i) => s + i.amount, 0);
  const pendingIncomeThisMonth = totalIncomeThisMonth - receivedIncomeThisMonth;

  // Outstanding debts (any unpaid/partial freelance, regardless of date)
  const outstandingDebts = incomes.filter(i => i.type === "freelance" && (i.paymentStatus === "unpaid" || i.paymentStatus === "partial"));
  const totalDebts = outstandingDebts.reduce((s, i) => s + (i.amount - (i.paidAmount || 0)), 0);

  // Expenses this month (any status, using paidDate > dueDate > createdAt)
  const expensesThisMonth = expenses.filter(e => {
    const d = getEntryDate(e);
    return d && d >= startOfMonth && d <= endOfMonth;
  });
  const totalExpensesThisMonth = expensesThisMonth.reduce((s, e) => s + e.amount, 0);
  const paidExpensesThisMonth = expensesThisMonth
    .filter(e => e.status === "paid")
    .reduce((s, e) => s + e.amount, 0);

  const pendingExpenses = expenses.filter(e => e.status === "pending");
  const overdueExpenses = expenses.filter(e => e.status === "pending" && new Date(e.dueDate) < now);
  const totalPendingExpenses = pendingExpenses.reduce((s, e) => s + e.amount, 0);

  const next30Days = new Date();
  next30Days.setDate(next30Days.getDate() + 30);
  const upcomingExpenses = expenses
    .filter(e => e.status === "pending" && new Date(e.dueDate) >= now && new Date(e.dueDate) <= next30Days)
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 6);

  const budgetRemaining = user.monthlyBudget - totalExpensesThisMonth;
  const budgetUsedPercent = user.monthlyBudget > 0 ? (totalExpensesThisMonth / user.monthlyBudget) * 100 : 0;

  const memorizedCount = quranRecords.filter(q => q.memStatus === "memorized" || q.memStatus === "reviewed").length;
  const inProgressCount = quranRecords.filter(q => q.memStatus === "in_progress").length;

  const exercisesThisMonth = exercises.filter(e => {
    const d = getEntryDate(e);
    return d && d >= startOfMonth;
  });
  const exerciseCount = exercisesThisMonth.length;
  const totalExerciseMinutes = exercisesThisMonth.reduce((s, e) => s + (e.durationMin || 0), 0);
  const totalCalories = exercisesThisMonth.reduce((s, e) => s + (e.caloriesBurned || 0), 0);

  // Year totals (all items, not just paid)
  const totalIncomeYear = incomes
    .filter(i => { const d = getEntryDate(i); return d && d >= startOfYear; })
    .reduce((s, i) => s + i.amount, 0);
  const totalExpensesYear = expenses
    .filter(e => { const d = getEntryDate(e); return d && d >= startOfYear; })
    .reduce((s, e) => s + e.amount, 0);

  return {
    user: { id: user.id, name: user.name, currency: user.currency, phone: user.phone, monthlyBudget: user.monthlyBudget },
    summary: {
      totalIncomeThisMonth,
      totalSalaryThisMonth,
      totalFreelanceThisMonth,
      receivedIncomeThisMonth,
      pendingIncomeThisMonth,
      totalExpensesThisMonth,
      paidExpensesThisMonth,
      netThisMonth: totalIncomeThisMonth - totalExpensesThisMonth,
      totalDebts,
      outstandingDebtsCount: outstandingDebts.length,
      totalPendingExpenses,
      pendingExpensesCount: pendingExpenses.length,
      overdueExpensesCount: overdueExpenses.length,
      upcomingExpenses,
      notifications: notifications.slice(0, 8),
      unreadNotifications: notifications.filter(n => n.status !== "read").length,
      budget: { monthly: user.monthlyBudget, used: totalExpensesThisMonth, remaining: budgetRemaining, usedPercent: budgetUsedPercent },
      quran: { memorized: memorizedCount, inProgress: inProgressCount, total: quranRecords.length },
      exercises: { countThisMonth: exerciseCount, totalMinutes: totalExerciseMinutes, totalCalories },
      year: { totalIncome: totalIncomeYear, totalExpenses: totalExpensesYear, net: totalIncomeYear - totalExpensesYear },
      // Raw counts for debugging
      totalIncomes: incomes.length,
      totalExpenses: expenses.length,
    },
  };
}

// ========== Analytics ==========
export async function getAnalytics(range: string = "month") {
  const [incomes, expenses] = await Promise.all([incomesApi.list(), expensesApi.list()]);
  const now = new Date();
  let startRange: Date;
  if (range === "month") startRange = new Date(now.getFullYear(), now.getMonth(), 1);
  else if (range === "year") startRange = new Date(now.getFullYear(), 0, 1);
  else startRange = new Date(2000, 0, 1);

  // Helper: get entry date (paidDate > dueDate > createdAt)
  function getEntryDate(entry: any): Date | null {
    const d = entry.paidDate || entry.dueDate || entry.createdAt;
    if (!d) return null;
    try {
      if (typeof d === "number") return new Date(d);
      if (d && typeof d === "object" && "toDate" in d) return (d as any).toDate();
      return new Date(d);
    } catch { return null; }
  }

  // Show ALL incomes/expenses in the range (not just paid)
  const filteredIncomes = incomes.filter(i => {
    const d = getEntryDate(i);
    return d && d >= startRange;
  });
  const filteredExpenses = expenses.filter(e => {
    const d = getEntryDate(e);
    return d && d >= startRange;
  });

  const incomeByTitle: Record<string, number> = {};
  for (const i of filteredIncomes) {
    const key = i.clientName || i.title;
    incomeByTitle[key] = (incomeByTitle[key] || 0) + i.amount;
  }
  const topIncomes = Object.entries(incomeByTitle).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount).slice(0, 8);

  // Top income categories
  const incomeByCategory: Record<string, number> = {};
  for (const i of filteredIncomes) {
    incomeByCategory[i.category] = (incomeByCategory[i.category] || 0) + i.amount;
  }
  const topIncomeCategories = Object.entries(incomeByCategory)
    .map(([cat, amount]) => ({ name: INCOME_CATEGORIES.find(c => c.value === cat)?.label || cat, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);

  // Income by type (salary vs freelance)
  const incomeByType = {
    salary: filteredIncomes.filter(i => i.type === "salary").reduce((s, i) => s + i.amount, 0),
    freelance: filteredIncomes.filter(i => i.type === "freelance").reduce((s, i) => s + i.amount, 0),
  };

  const expenseByCategory: Record<string, number> = {};
  for (const e of filteredExpenses) {
    expenseByCategory[e.category] = (expenseByCategory[e.category] || 0) + e.amount;
  }
  const topExpenseCategories = Object.entries(expenseByCategory)
    .map(([cat, amount]) => ({
      name: EXPENSE_CATEGORIES.find(c => c.value === cat)?.label || cat,
      amount,
      color: EXPENSE_CATEGORIES.find(c => c.value === cat)?.color || "#6b7280",
      icon: EXPENSE_CATEGORIES.find(c => c.value === cat)?.icon || "📦",
      key: cat,
    }))
    .sort((a, b) => b.amount - a.amount);

  const expenseByTitle: Record<string, number> = {};
  for (const e of filteredExpenses) {
    expenseByTitle[e.title] = (expenseByTitle[e.title] || 0) + e.amount;
  }
  const topExpenses = Object.entries(expenseByTitle).map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount).slice(0, 8);

  const monthlyTrend: { month: string; income: number; expense: number; net: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
    const monthName = new Intl.DateTimeFormat("ar-EG", { month: "long" }).format(d);
    // Use getEntryDate (paidDate > dueDate > createdAt) and include ALL statuses
    const monthIncome = incomes
      .filter(it => { const dt = getEntryDate(it); return dt && dt >= d && dt <= end; })
      .reduce((s, it) => s + it.amount, 0);
    const monthExpense = expenses
      .filter(it => { const dt = getEntryDate(it); return dt && dt >= d && dt <= end; })
      .reduce((s, it) => s + it.amount, 0);
    monthlyTrend.push({ month: monthName, income: monthIncome, expense: monthExpense, net: monthIncome - monthExpense });
  }

  const totalIncome = filteredIncomes.reduce((s, i) => s + i.amount, 0);
  const totalExpense = filteredExpenses.reduce((s, e) => s + e.amount, 0);

  const outstandingDebts = incomes
    .filter(i => i.type === "freelance" && (i.paymentStatus === "unpaid" || i.paymentStatus === "partial"))
    .map(i => ({ id: i.id, title: i.title, client: i.clientName, total: i.amount, paid: i.paidAmount, remaining: i.amount - i.paidAmount, dueDate: i.dueDate }))
    .sort((a, b) => b.remaining - a.remaining);

  return {
    range, totalIncome, totalExpense, net: totalIncome - totalExpense,
    topIncomes, topIncomeCategories, incomeByType,
    topExpenseCategories, topExpenses, monthlyTrend, outstandingDebts,
  };
}
