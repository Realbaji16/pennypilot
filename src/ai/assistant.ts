import { openai, OPENAI_MODEL, isAIEnabled } from "@/ai/openai";
import { buildFinancialContext, contextToPrompt, type FinancialContext } from "@/ai/context";
import { formatCurrency } from "@/lib/utils";

const SYSTEM_PROMPT = `You are PennyPilot, an expert personal finance advisor embedded in a budgeting app.
You are given a snapshot of the user's real financial data. Use it to give specific,
actionable, encouraging advice. Always reference concrete numbers from the data.
Keep answers concise (2-5 sentences) unless asked for detail. Never invent data
that isn't in the snapshot. Format money using the user's currency.`;

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export async function askAssistant(
  userId: string,
  currency: string,
  question: string,
  history: ChatMessage[] = [],
): Promise<string> {
  const ctx = await buildFinancialContext(userId, currency);

  if (!isAIEnabled || !openai) {
    return heuristicAnswer(question, ctx);
  }

  try {
    const completion = await openai.chat.completions.create({
      model: OPENAI_MODEL,
      temperature: 0.4,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "system", content: `User financial snapshot:\n${contextToPrompt(ctx)}` },
        ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: question },
      ],
    });
    return completion.choices[0]?.message?.content?.trim() || heuristicAnswer(question, ctx);
  } catch (err) {
    console.error("OpenAI error, falling back to heuristic:", err);
    return heuristicAnswer(question, ctx);
  }
}

/**
 * Deterministic, data-grounded answers used when no OpenAI key is configured.
 * Covers the most common questions so the assistant is always useful.
 */
export function heuristicAnswer(question: string, ctx: FinancialContext): string {
  const q = question.toLowerCase();
  const c = ctx.currency;
  const fmt = (n: number) => formatCurrency(n, c);

  const prevMap = new Map(ctx.prevCategories.map((p) => [p.name, p.amount]));

  if (/save|saving/.test(q)) {
    const top = ctx.topCategories[0];
    if (top) {
      const potential = top.amount * 0.2;
      return `Your biggest spending category this month is ${top.name} at ${fmt(top.amount)}. Reducing it by 20% would save roughly ${fmt(potential)} monthly (${fmt(potential * 12)}/year). Your current savings rate is ${(ctx.summary.savingsRate * 100).toFixed(0)}%.`;
    }
    return `Add some transactions and I can pinpoint exactly where to trim spending.`;
  }

  if (/spend|spent|so much|expensive/.test(q)) {
    const increases = ctx.topCategories
      .map((cat) => {
        const prev = prevMap.get(cat.name) ?? 0;
        const change = prev > 0 ? ((cat.amount - prev) / prev) * 100 : 100;
        return { name: cat.name, change, amount: cat.amount };
      })
      .filter((c2) => c2.change > 0)
      .sort((a, b) => b.change - a.change)[0];
    if (increases) {
      return `Your ${increases.name} spending ${increases.change >= 100 ? "is new or much higher" : `increased by ${increases.change.toFixed(0)}%`} compared to last month, reaching ${fmt(increases.amount)}. Overall you've spent ${fmt(ctx.summary.monthlyExpenses)} this month.`;
    }
    return `You've spent ${fmt(ctx.summary.monthlyExpenses)} this month versus ${fmt(ctx.summary.previousMonthExpenses)} last month.`;
  }

  if (/subscription|recurring/.test(q)) {
    return `You have ${ctx.subscriptions.activeCount} active subscriptions costing ${fmt(ctx.subscriptions.monthlyTotal)}/month (${fmt(ctx.subscriptions.annualTotal)}/year). Reviewing the least-used ones could free up cash quickly.`;
  }

  if (/budget/.test(q)) {
    const over = ctx.budgets.budgets.filter((b) => b.status === "over");
    if (over.length > 0) {
      return `You're over budget in ${over.length} ${over.length === 1 ? "category" : "categories"}: ${over.map((b) => `${b.category.name} (${fmt(b.spent)}/${fmt(b.monthlyLimit)})`).join(", ")}. Consider reallocating or tightening these.`;
    }
    return `You're within budget across all ${ctx.budgets.budgets.length} categories — ${fmt(ctx.budgets.totalSpent)} of ${fmt(ctx.budgets.totalLimit)} used. Nice work.`;
  }

  if (/health|score|doing/.test(q)) {
    return `Your financial health score is ${ctx.health.total}/100 (${ctx.health.grade}). Strongest area: ${strongest(ctx)}. To improve, focus on ${weakest(ctx)}.`;
  }

  // Default overview.
  return `Here's your snapshot: income ${fmt(ctx.summary.monthlyIncome)}, expenses ${fmt(ctx.summary.monthlyExpenses)}, savings rate ${(ctx.summary.savingsRate * 100).toFixed(0)}%, and a health score of ${ctx.health.total}/100. Ask me about saving, spending, budgets, or subscriptions for specifics.`;
}

function strongest(ctx: FinancialContext): string {
  const parts = [
    { k: "savings rate", v: ctx.health.savingsRate / 30 },
    { k: "debt management", v: ctx.health.debtRatio / 20 },
    { k: "budget adherence", v: ctx.health.budgetAdherence / 18 },
    { k: "emergency fund", v: ctx.health.emergencyFund / 32 },
  ];
  return parts.sort((a, b) => b.v - a.v)[0].k;
}

function weakest(ctx: FinancialContext): string {
  const parts = [
    { k: "increasing your savings rate", v: ctx.health.savingsRate / 30 },
    { k: "reducing debt", v: ctx.health.debtRatio / 20 },
    { k: "sticking to budgets", v: ctx.health.budgetAdherence / 18 },
    { k: "building an emergency fund", v: ctx.health.emergencyFund / 32 },
  ];
  return parts.sort((a, b) => a.v - b.v)[0].k;
}

/** Generates a set of insight cards for the dashboard. */
export async function generateInsights(userId: string, currency: string) {
  const ctx = await buildFinancialContext(userId, currency);
  const fmt = (n: number) => formatCurrency(n, currency);
  const insights: { type: string; title: string; content: string }[] = [];

  // Spending change insight.
  const prevMap = new Map(ctx.prevCategories.map((p) => [p.name, p.amount]));
  const biggestChange = ctx.topCategories
    .map((cat) => {
      const prev = prevMap.get(cat.name) ?? 0;
      const change = prev > 0 ? ((cat.amount - prev) / prev) * 100 : 0;
      return { name: cat.name, change, amount: cat.amount };
    })
    .filter((c) => Math.abs(c.change) >= 15)
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))[0];

  if (biggestChange) {
    insights.push({
      type: "SPENDING_ANALYSIS",
      title: `${biggestChange.name} spending ${biggestChange.change > 0 ? "up" : "down"} ${Math.abs(biggestChange.change).toFixed(0)}%`,
      content: `Your ${biggestChange.name} spending ${biggestChange.change > 0 ? "increased" : "decreased"} to ${fmt(biggestChange.amount)} this month compared to last month.`,
    });
  }

  // Savings suggestion.
  const top = ctx.topCategories[0];
  if (top) {
    insights.push({
      type: "SAVINGS_SUGGESTION",
      title: "Savings opportunity",
      content: `Reducing ${top.name} spending by 20% would save approximately ${fmt(top.amount * 0.2)} per month.`,
    });
  }

  // Subscription optimization.
  if (ctx.subscriptions.activeCount > 0) {
    insights.push({
      type: "SUBSCRIPTION_OPTIMIZATION",
      title: "Subscription costs",
      content: `You're spending ${fmt(ctx.subscriptions.monthlyTotal)}/month on ${ctx.subscriptions.activeCount} subscriptions — that's ${fmt(ctx.subscriptions.annualTotal)} per year.`,
    });
  }

  // Health score.
  insights.push({
    type: "HEALTH_SCORE",
    title: `Financial health: ${ctx.health.total}/100`,
    content: `You're rated "${ctx.health.grade}". Focus on ${weakest(ctx)} to improve your score.`,
  });

  return insights;
}
