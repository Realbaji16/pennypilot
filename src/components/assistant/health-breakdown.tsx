import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { HealthScoreBreakdown } from "@/lib/finance";
import { cn } from "@/lib/utils";

const ITEMS: { key: keyof Omit<HealthScoreBreakdown, "total" | "grade">; label: string; max: number }[] = [
  { key: "savingsRate", label: "Savings Rate", max: 30 },
  { key: "debtRatio", label: "Debt Ratio", max: 20 },
  { key: "budgetAdherence", label: "Budget Adherence", max: 18 },
  { key: "emergencyFund", label: "Emergency Fund", max: 32 },
];

export function HealthBreakdown({ health }: { health: HealthScoreBreakdown }) {
  const color =
    health.total >= 80
      ? "text-success"
      : health.total >= 65
        ? "text-primary"
        : health.total >= 45
          ? "text-warning"
          : "text-destructive";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Financial Health Score</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-4 text-center">
          <div className={cn("font-serif text-6xl font-medium tracking-tight", color)}>{health.total}</div>
          <p className="text-sm text-muted-foreground">out of 100 · {health.grade}</p>
        </div>
        <div className="space-y-3">
          {ITEMS.map((item) => {
            const value = health[item.key];
            return (
              <div key={item.key}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span>{item.label}</span>
                  <span className="text-muted-foreground">
                    +{value}/{item.max}
                  </span>
                </div>
                <Progress value={(value / item.max) * 100} />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
