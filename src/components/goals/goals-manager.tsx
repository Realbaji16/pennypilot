"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2, Target, CheckCircle2, CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/empty-state";
import { formatCurrency, formatDate } from "@/lib/utils";
import { createGoal, contributeToGoal, deleteGoal } from "@/actions/goal";

interface GoalView {
  id: string;
  title: string;
  description: string | null;
  targetAmount: number;
  currentAmount: number;
  percent: number;
  remaining: number;
  isComplete: boolean;
  deadline: Date | null;
  color: string;
  projection: { monthsRemaining: number | null; projectedDate: Date | null };
}

export function GoalsManager({ goals, currency }: { goals: GoalView[]; currency: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [contributeId, setContributeId] = useState<string | null>(null);
  const [contributeAmount, setContributeAmount] = useState("");

  function createNew(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const deadline = form.get("deadline") as string;
    startTransition(async () => {
      const res = await createGoal({
        title: form.get("title"),
        description: form.get("description"),
        targetAmount: Number(form.get("targetAmount")),
        currentAmount: Number(form.get("currentAmount") || 0),
        deadline: deadline ? new Date(deadline) : undefined,
      });
      if (res.success) {
        toast.success("Goal created");
        setOpen(false);
        router.refresh();
      } else toast.error(res.message ?? "Couldn't create");
    });
  }

  function contribute() {
    if (!contributeId || !contributeAmount) return;
    startTransition(async () => {
      const res = await contributeToGoal({ goalId: contributeId, amount: Number(contributeAmount) });
      if (res.success) {
        toast.success(res.message ?? "Added");
        setContributeId(null);
        setContributeAmount("");
        router.refresh();
      } else toast.error(res.message ?? "Couldn't contribute");
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const res = await deleteGoal(id);
      if (res.success) {
        toast.success("Goal deleted");
        router.refresh();
      } else toast.error(res.message ?? "Couldn't delete");
    });
  }

  return (
    <>
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" /> New goal
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create a savings goal</DialogTitle>
            </DialogHeader>
            <form onSubmit={createNew} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" name="title" placeholder="e.g. Emergency fund" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description (optional)</Label>
                <Input id="description" name="description" placeholder="6 months of expenses" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="targetAmount">Target</Label>
                  <Input id="targetAmount" name="targetAmount" type="number" step="0.01" placeholder="10000" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currentAmount">Starting amount</Label>
                  <Input id="currentAmount" name="currentAmount" type="number" step="0.01" placeholder="0" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="deadline">Target date (optional)</Label>
                <Input id="deadline" name="deadline" type="date" />
              </div>
              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Create goal
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {goals.length === 0 ? (
        <EmptyState
          icon="Target"
          title="No goals yet"
          description="Set a savings goal — a house, a trip, an emergency fund — and track your progress."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((g) => (
            <Card key={g.id} className="relative overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: g.color }} />
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${g.color}1a`, color: g.color }}
                    >
                      {g.isComplete ? <CheckCircle2 className="h-5 w-5" /> : <Target className="h-5 w-5" />}
                    </div>
                    <div>
                      <p className="font-semibold">{g.title}</p>
                      {g.description && <p className="text-xs text-muted-foreground">{g.description}</p>}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => remove(g.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="mt-4">
                  <Progress value={g.percent} indicatorClassName={g.isComplete ? "bg-success" : "bg-primary"} />
                </div>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="font-medium">{formatCurrency(g.currentAmount, currency)}</span>
                  <span className="text-muted-foreground">{formatCurrency(g.targetAmount, currency)}</span>
                </div>

                {g.isComplete ? (
                  <Badge variant="success" className="mt-3">
                    <CheckCircle2 className="mr-1 h-3 w-3" /> Completed
                  </Badge>
                ) : (
                  <>
                    {g.projection.projectedDate && (
                      <p className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
                        <CalendarClock className="h-3 w-3" />
                        Est. {formatDate(g.projection.projectedDate)}
                        {g.deadline ? ` · target ${formatDate(g.deadline)}` : ""}
                      </p>
                    )}
                    <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => setContributeId(g.id)}>
                      <Plus className="h-3.5 w-3.5" /> Add funds
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!contributeId} onOpenChange={(o) => !o && setContributeId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add funds</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Amount</Label>
              <Input
                type="number"
                step="0.01"
                value={contributeAmount}
                onChange={(e) => setContributeAmount(e.target.value)}
                placeholder="100"
                autoFocus
              />
              <p className="text-xs text-muted-foreground">Use a negative value to withdraw.</p>
            </div>
            <Button className="w-full" onClick={contribute} disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Add contribution
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
