import { z } from "zod";

const accountTypes = ["CHECKING", "SAVINGS", "CREDIT", "CASH", "INVESTMENT"] as const;
const transactionTypes = ["INCOME", "EXPENSE", "TRANSFER"] as const;
const billingCycles = ["WEEKLY", "MONTHLY", "QUARTERLY", "YEARLY"] as const;

export const accountSchema = z.object({
  name: z.string().min(1, "Name is required").max(80),
  type: z.enum(accountTypes),
  institution: z.string().max(80).optional().or(z.literal("")),
  balance: z.coerce.number().finite(),
  currency: z.string().length(3).default("USD"),
});

export const transactionSchema = z
  .object({
    accountId: z.string().min(1, "Select an account"),
    transferAccountId: z.string().optional().or(z.literal("")),
    categoryId: z.string().optional().or(z.literal("")),
    amount: z.coerce.number().positive("Amount must be greater than 0"),
    description: z.string().min(1, "Description is required").max(140),
    type: z.enum(transactionTypes),
    merchant: z.string().max(80).optional().or(z.literal("")),
    notes: z.string().max(500).optional().or(z.literal("")),
    date: z.coerce.date(),
    recurring: z.boolean().default(false),
  })
  .refine(
    (d) => d.type !== "TRANSFER" || (!!d.transferAccountId && d.transferAccountId !== d.accountId),
    { message: "Choose a destination account different from the source", path: ["transferAccountId"] },
  );

export const categorySchema = z.object({
  name: z.string().min(1, "Name is required").max(40),
  icon: z.string().default("Wallet"),
  color: z
    .string()
    .regex(/^#([0-9a-fA-F]{6})$/, "Enter a valid hex color")
    .default("#6366f1"),
});

export const budgetSchema = z.object({
  categoryId: z.string().min(1, "Select a category"),
  monthlyLimit: z.coerce.number().positive("Limit must be greater than 0"),
  rollover: z.boolean().default(false),
  month: z.coerce.date().optional(),
});

export const savingsGoalSchema = z.object({
  title: z.string().min(1, "Title is required").max(80),
  description: z.string().max(300).optional().or(z.literal("")),
  targetAmount: z.coerce.number().positive("Target must be greater than 0"),
  currentAmount: z.coerce.number().min(0).default(0),
  deadline: z.coerce.date().optional(),
  icon: z.string().default("Target"),
  color: z.string().default("#10b981"),
});

export const goalContributionSchema = z.object({
  goalId: z.string().min(1),
  amount: z.coerce.number().refine((n) => n !== 0, "Enter a non-zero amount"),
});

export const subscriptionSchema = z.object({
  service: z.string().min(1, "Service name is required").max(80),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  billingCycle: z.enum(billingCycles),
  nextBillingDate: z.coerce.date(),
  categoryId: z.string().optional().or(z.literal("")),
  icon: z.string().default("CreditCard"),
});

export const transactionFilterSchema = z.object({
  search: z.string().optional(),
  type: z.enum(transactionTypes).optional(),
  categoryId: z.string().optional(),
  accountId: z.string().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).default(25),
});

export const profileSchema = z.object({
  name: z.string().min(2).max(60),
  currency: z.string().length(3),
  timezone: z.string().min(1),
});

export type AccountInput = z.infer<typeof accountSchema>;
export type TransactionInput = z.infer<typeof transactionSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
export type BudgetInput = z.infer<typeof budgetSchema>;
export type SavingsGoalInput = z.infer<typeof savingsGoalSchema>;
export type SubscriptionInput = z.infer<typeof subscriptionSchema>;
export type TransactionFilterInput = z.infer<typeof transactionFilterSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
