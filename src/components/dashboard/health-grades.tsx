import { ArrowUpRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { letterGrade } from "@/lib/finance";
import { cn } from "@/lib/utils";
import type { HealthScoreBreakdown } from "@/lib/finance";

/** Sub-score maxes from the health algorithm, used to normalise to 0–100. */
const MAX = { savingsRate: 30, debtRatio: 20, budgetAdherence: 18, emergencyFund: 32 } as const;

function gradeColor(grade: string): string {
  if (grade.startsWith("A")) return "text-success";
  if (grade.startsWith("B")) return "text-sage";
  if (grade.startsWith("C")) return "text-warning";
  return "text-destructive";
}

export function HealthGrades({ health }: { health: HealthScoreBreakdown }) {
  const grades = [
    { label: "Saving", grade: letterGrade((health.savingsRate / MAX.savingsRate) * 100) },
    { label: "Budgeting", grade: letterGrade((health.budgetAdherence / MAX.budgetAdherence) * 100) },
    { label: "Debt", grade: letterGrade((health.debtRatio / MAX.debtRatio) * 100) },
    { label: "Emergency", grade: letterGrade((health.emergencyFund / MAX.emergencyFund) * 100) },
  ];

  return (
    <Card className="bg-gradient-to-br from-secondary/50 to-card">
      <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Financial Health</p>
          <p className="mt-1 font-serif text-5xl font-medium tracking-tight">
            {health.total}
            <span className="text-2xl text-muted-foreground">/100</span>
          </p>
          <p className="mt-1 flex items-center gap-1 text-sm text-sage">
            <ArrowUpRight className="h-4 w-4" /> {health.grade}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {grades.map((g) => (
            <div
              key={g.label}
              className="flex flex-col items-center rounded-xl border border-border/60 bg-card px-4 py-3"
            >
              <span className={cn("font-serif text-2xl font-medium", gradeColor(g.grade))}>
                {g.grade}
              </span>
              <span className="mt-0.5 text-xs text-muted-foreground">{g.label}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
