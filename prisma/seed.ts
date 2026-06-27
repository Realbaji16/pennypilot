import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_CATEGORIES } from "../src/lib/constants";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding PennyPilot…");

  const email = "demo@pennypilot.app";
  const password = await bcrypt.hash("Demo1234!", 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: "Demo User",
      password,
      emailVerified: new Date(),
      currency: "USD",
      timezone: "America/New_York",
    },
  });

  // Categories
  await prisma.category.createMany({
    data: DEFAULT_CATEGORIES.map((c) => ({
      userId: user.id,
      name: c.name,
      icon: c.icon,
      color: c.color,
      isDefault: true,
    })),
    skipDuplicates: true,
  });

  const categories = await prisma.category.findMany({ where: { userId: user.id } });
  const cat = (name: string) => categories.find((c) => c.name === name)!;

  // Accounts
  const checking = await prisma.account.upsert({
    where: { id: "seed-checking" },
    update: {},
    create: {
      id: "seed-checking",
      userId: user.id,
      name: "Everyday Checking",
      type: "CHECKING",
      institution: "Chase",
      balance: 8420.5,
    },
  });
  const savings = await prisma.account.upsert({
    where: { id: "seed-savings" },
    update: {},
    create: {
      id: "seed-savings",
      userId: user.id,
      name: "High-Yield Savings",
      type: "SAVINGS",
      institution: "Ally",
      balance: 12500,
    },
  });
  const credit = await prisma.account.upsert({
    where: { id: "seed-credit" },
    update: {},
    create: {
      id: "seed-credit",
      userId: user.id,
      name: "Rewards Card",
      type: "CREDIT",
      institution: "Amex",
      balance: 1240,
    },
  });

  // Clear existing seed transactions to keep re-runs idempotent.
  await prisma.transaction.deleteMany({ where: { userId: user.id } });

  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

  const txns = [
    { accountId: checking.id, categoryId: cat("Income").id, amount: 6500, description: "Salary", type: "INCOME" as const, date: monthStart },
    { accountId: checking.id, categoryId: cat("Housing").id, amount: 1800, description: "Rent", type: "EXPENSE" as const, merchant: "Landlord", date: new Date(monthStart.getTime() + 86400000) },
    { accountId: checking.id, categoryId: cat("Food").id, amount: 420, description: "Groceries", type: "EXPENSE" as const, merchant: "Whole Foods", date: new Date(monthStart.getTime() + 86400000 * 3) },
    { accountId: checking.id, categoryId: cat("Food").id, amount: 185, description: "Restaurants", type: "EXPENSE" as const, merchant: "DoorDash", date: new Date(monthStart.getTime() + 86400000 * 5) },
    { accountId: checking.id, categoryId: cat("Transportation").id, amount: 95, description: "Gas", type: "EXPENSE" as const, merchant: "Shell", date: new Date(monthStart.getTime() + 86400000 * 7) },
    { accountId: checking.id, categoryId: cat("Entertainment").id, amount: 15.99, description: "Netflix", type: "EXPENSE" as const, merchant: "Netflix", recurring: true, date: new Date(monthStart.getTime() + 86400000 * 2) },
    { accountId: checking.id, categoryId: cat("Utilities").id, amount: 120, description: "Electric bill", type: "EXPENSE" as const, merchant: "ConEd", date: new Date(monthStart.getTime() + 86400000 * 10) },
    { accountId: savings.id, categoryId: cat("Savings").id, amount: 500, description: "Monthly savings transfer", type: "EXPENSE" as const, date: new Date(monthStart.getTime() + 86400000 * 15) },
  ];

  for (const t of txns) {
    await prisma.transaction.create({ data: { userId: user.id, ...t } });
  }

  // Budgets
  const month = monthStart;
  await prisma.budget.deleteMany({ where: { userId: user.id } });
  await prisma.budget.createMany({
    data: [
      { userId: user.id, categoryId: cat("Food").id, monthlyLimit: 500, spent: 605, month },
      { userId: user.id, categoryId: cat("Transportation").id, monthlyLimit: 200, spent: 95, month },
      { userId: user.id, categoryId: cat("Entertainment").id, monthlyLimit: 100, spent: 15.99, month },
      { userId: user.id, categoryId: cat("Utilities").id, monthlyLimit: 150, spent: 120, month },
    ],
  });

  // Goals
  await prisma.savingsGoal.deleteMany({ where: { userId: user.id } });
  await prisma.savingsGoal.createMany({
    data: [
      { userId: user.id, title: "Emergency Fund", targetAmount: 15000, currentAmount: 12500, icon: "Shield", color: "#10b981" },
      { userId: user.id, title: "Vacation to Japan", targetAmount: 5000, currentAmount: 2200, deadline: new Date(now.getFullYear() + 1, 5, 1), icon: "Plane", color: "#6366f1" },
    ],
  });

  // Subscriptions
  await prisma.subscription.deleteMany({ where: { userId: user.id } });
  await prisma.subscription.createMany({
    data: [
      { userId: user.id, service: "Netflix", amount: 15.99, billingCycle: "MONTHLY", nextBillingDate: new Date(now.getTime() + 86400000 * 5) },
      { userId: user.id, service: "Spotify", amount: 10.99, billingCycle: "MONTHLY", nextBillingDate: new Date(now.getTime() + 86400000 * 12) },
      { userId: user.id, service: "ChatGPT Plus", amount: 20, billingCycle: "MONTHLY", nextBillingDate: new Date(now.getTime() + 86400000 * 20) },
      { userId: user.id, service: "AWS", amount: 45, billingCycle: "MONTHLY", nextBillingDate: new Date(now.getTime() + 86400000 * 8) },
    ],
  });

  console.log("✅ Seed complete!");
  console.log(`   Email:    ${email}`);
  console.log(`   Password: Demo1234!`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
