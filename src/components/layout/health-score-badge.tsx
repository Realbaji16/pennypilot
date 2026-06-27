import { ShieldCheck } from "lucide-react";
import { requireUserId } from "@/lib/session";
import { getFinancialHealth } from "@/services/dashboard-service";
import { cn } from "@/lib/utils";

export async function HealthScoreBadge() {
  const userId = await requireUserId();
  const health = await getFinancialHealth(userId);

  const color =
    health.total >= 80
      ? "text-success"
      : health.total >= 65
        ? "text-primary"
        : health.total >= 45
          ? "text-warning"
          : "text-destructive";

  return (
    <div className="rounded-2xl border border-border/70 bg-gradient-to-br from-secondary/60 to-card p-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5" />
        Financial health
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className={cn("font-serif text-3xl font-medium", color)}>{health.total}</span>
        <span className="text-sm text-muted-foreground">/100</span>
      </div>
      <p className="text-xs text-muted-foreground">{health.grade}</p>
    </div>
  );
}
