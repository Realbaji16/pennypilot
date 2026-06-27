"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/empty-state";
import { formatCurrency } from "@/lib/utils";
import { upsertBudget, deleteBudget, getBudgetRecommendations } from "@/actions/budget";

interface BudgetView {
  id: string;
  categoryId: string;
  monthlyLimit: number;
  baseLimit: number;
  rolloverAmount: number;
  spent: number;
  remaining: number;
  percent: number;
  status: string;
  rollover: boolean;
  category: { name: string; color: string; icon: string };
}

interface CategoryOption {
  id: string;
  name: string;
}

export function BudgetManager({
  budgets,
  categories,
  currency,
}: {
  budgets: BudgetView[];
  categories: CategoryOption[];
  currency: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [limit, setLimit] = useState("");
  const [rollover, setRollover] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [recs, setRecs] = useState<{ categoryId: string; name: string; recommended: number; avg: number }[]>([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  function save() {
    if (!categoryId || !limit) return toast.error("Pick a category and limit");
    startTransition(async () => {
      const res = await upsertBudget({ categoryId, monthlyLimit: Number(limit), rollover });
      if (res.success) {
        toast.success(res.message ?? "Saved");
        setOpen(false);
        setLimit("");
        router.refresh();
      } else toast.error(res.message ?? "Couldn't save");
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const res = await deleteBudget(id);
      if (res.success) {
        toast.success("Budget removed");
        router.refresh();
      } else toast.error(res.message ?? "Couldn't remove");
    });
  }

  async function loadRecs() {
    setLoadingRecs(true);
    const res = await getBudgetRecommendations();
    setLoadingRecs(false);
    if (res.success && res.data) {
      setRecs(res.data);
      if (res.data.length === 0) toast.info("Not enough history yet for recommendations.");
    }
  }

  return (
    <>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={loadRecs} disabled={loadingRecs}>
          {loadingRecs ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Recommendations
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" /> Set budget
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Set a category budget</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Monthly limit</Label>
                <Input type="number" step="0.01" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="500" />
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <Label>Rollover</Label>
                  <p className="text-xs text-muted-foreground">Carry unused budget to next month</p>
                </div>
                <Switch checked={rollover} onCheckedChange={setRollover} />
              </div>
              <Button className="w-full" onClick={save} disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Save budget
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {recs.length > 0 && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" /> Recommended budgets
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            {recs.map((r) => (
              <div key={r.categoryId} className="flex items-center justify-between rounded-lg border bg-card p-3">
                <div>
                  <p className="text-sm font-medium">{r.name}</p>
                  <p className="text-xs text-muted-foreground">
                    avg {formatCurrency(r.avg, currency)}/mo
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    startTransition(async () => {
                      await upsertBudget({ categoryId: r.categoryId, monthlyLimit: r.recommended, rollover: false });
                      toast.success(`Set ${r.name} to ${formatCurrency(r.recommended, currency)}`);
                      router.refresh();
                    })
                  }
                >
                  Use {formatCurrency(r.recommended, currency)}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {budgets.length === 0 ? (
        <EmptyState
          icon="PieChart"
          title="No budgets yet"
          description="Set monthly limits per category to keep spending in check."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {budgets.map((b) => (
            <Card key={b.id}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: b.category.color }} />
                    <span className="font-medium">{b.category.name}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {b.status === "over" && <Badge variant="destructive">Over</Badge>}
                    {b.status === "warning" && <Badge variant="warning">Close</Badge>}
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => remove(b.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <div className="mt-4">
                  <Progress
                    value={b.percent}
                    indicatorClassName={
                      b.status === "over" ? "bg-destructive" : b.status === "warning" ? "bg-warning" : "bg-primary"
                    }
                  />
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {formatCurrency(b.spent, currency)} spent
                  </span>
                  <span className="font-medium">
                    {b.remaining >= 0
                      ? `${formatCurrency(b.remaining, currency)} left`
                      : `${formatCurrency(Math.abs(b.remaining), currency)} over`}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Limit {formatCurrency(b.monthlyLimit, currency)}
                  {b.rolloverAmount > 0
                    ? ` (${formatCurrency(b.baseLimit, currency)} + ${formatCurrency(b.rolloverAmount, currency)} rollover)`
                    : b.rollover
                      ? " · rollover on"
                      : ""}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
