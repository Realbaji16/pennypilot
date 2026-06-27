import type { AccountType, BillingCycle, TransactionType } from "@prisma/client";

export const APP_NAME = "PennyPilot";
export const APP_DESCRIPTION = "Your AI-powered financial operating system.";

/** Default categories seeded for every new user. */
export const DEFAULT_CATEGORIES: {
  name: string;
  icon: string;
  color: string;
}[] = [
  { name: "Housing", icon: "Home", color: "#6366f1" },
  { name: "Food", icon: "UtensilsCrossed", color: "#f97316" },
  { name: "Transportation", icon: "Car", color: "#06b6d4" },
  { name: "Entertainment", icon: "Clapperboard", color: "#ec4899" },
  { name: "Shopping", icon: "ShoppingBag", color: "#a855f7" },
  { name: "Healthcare", icon: "HeartPulse", color: "#ef4444" },
  { name: "Education", icon: "GraduationCap", color: "#14b8a6" },
  { name: "Utilities", icon: "Plug", color: "#eab308" },
  { name: "Savings", icon: "PiggyBank", color: "#10b981" },
  { name: "Income", icon: "Banknote", color: "#22c55e" },
];

export const ACCOUNT_TYPE_META: Record<
  AccountType,
  { label: string; icon: string; color: string }
> = {
  CHECKING: { label: "Checking", icon: "Landmark", color: "#6366f1" },
  SAVINGS: { label: "Savings", icon: "PiggyBank", color: "#10b981" },
  CREDIT: { label: "Credit", icon: "CreditCard", color: "#f97316" },
  CASH: { label: "Cash", icon: "Wallet", color: "#22c55e" },
  INVESTMENT: { label: "Investment", icon: "TrendingUp", color: "#a855f7" },
};

export const TRANSACTION_TYPE_META: Record<
  TransactionType,
  { label: string; color: string }
> = {
  INCOME: { label: "Income", color: "#22c55e" },
  EXPENSE: { label: "Expense", color: "#ef4444" },
  TRANSFER: { label: "Transfer", color: "#6366f1" },
};

export const BILLING_CYCLE_META: Record<
  BillingCycle,
  { label: string; months: number }
> = {
  WEEKLY: { label: "Weekly", months: 0.25 },
  MONTHLY: { label: "Monthly", months: 1 },
  QUARTERLY: { label: "Quarterly", months: 3 },
  YEARLY: { label: "Yearly", months: 12 },
};

export const CURRENCIES = [
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "CAD", symbol: "$", name: "Canadian Dollar" },
  { code: "AUD", symbol: "$", name: "Australian Dollar" },
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen" },
];

/** Chart palette used across analytics. */
export const CHART_COLORS = [
  "#6366f1",
  "#f97316",
  "#06b6d4",
  "#ec4899",
  "#a855f7",
  "#ef4444",
  "#14b8a6",
  "#eab308",
  "#10b981",
  "#22c55e",
];
