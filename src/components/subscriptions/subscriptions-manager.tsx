"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2, Power, ScanSearch, CreditCard, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/empty-state";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { BILLING_CYCLE_META } from "@/lib/constants";
import { createSubscription, deleteSubscription, toggleSubscription } from "@/actions/subscription";
import { detectRecurringAction } from "@/actions/subscription-detect";
import type { BillingCycle } from "@prisma/client";

interface SubView {
  id: string;
  service: string;
  amount: number;
  billingCycle: BillingCycle;
  nextBillingDate: Date;
  monthlyCost: number;
  annualCost: number;
  daysUntil: number;
  dueSoon: boolean;
  active: boolean;
}

export function SubscriptionsManager({ subscriptions, currency }: { subscriptions: SubView[]; currency: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [cycle, setCycle] = useState<BillingCycle>("MONTHLY");
  const [isPending, startTransition] = useTransition();
  const [detected, setDetected] = useState<{ merchant: string; amount: number; occurrences: number }[]>([]);
  const [detecting, setDetecting] = useState(false);

  function createNew(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await createSubscription({
        service: form.get("service"),
        amount: Number(form.get("amount")),
        billingCycle: cycle,
        nextBillingDate: new Date(form.get("nextBillingDate") as string),
      });
      if (res.success) {
        toast.success("Subscription added");
        setOpen(false);
        router.refresh();
      } else toast.error(res.message ?? "Couldn't add");
    });
  }

  async function detect() {
    setDetecting(true);
    const res = await detectRecurringAction();
    setDetecting(false);
    if (res.success && res.data) {
      setDetected(res.data);
      if (res.data.length === 0) toast.info("No untracked recurring payments found.");
    }
  }

  return (
    <>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={detect} disabled={detecting}>
          {detecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanSearch className="h-4 w-4" />}
          Detect recurring
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" /> Add subscription
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add a subscription</DialogTitle>
            </DialogHeader>
            <form onSubmit={createNew} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="service">Service</Label>
                <Input id="service" name="service" placeholder="e.g. Netflix" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="amount">Amount</Label>
                  <Input id="amount" name="amount" type="number" step="0.01" placeholder="15.99" required />
                </div>
                <div className="space-y-2">
                  <Label>Billing cycle</Label>
                  <Select value={cycle} onValueChange={(v) => setCycle(v as BillingCycle)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(BILLING_CYCLE_META) as BillingCycle[]).map((c) => (
                        <SelectItem key={c} value={c}>
                          {BILLING_CYCLE_META[c].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="nextBillingDate">Next billing date</Label>
                <Input id="nextBillingDate" name="nextBillingDate" type="date" required />
              </div>
              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Add subscription
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {detected.length > 0 && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertCircle className="h-4 w-4 text-primary" /> Detected recurring payments
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            {detected.map((d) => (
              <div key={d.merchant} className="flex items-center justify-between rounded-lg border bg-card p-3">
                <div>
                  <p className="text-sm font-medium capitalize">{d.merchant}</p>
                  <p className="text-xs text-muted-foreground">
                    {d.occurrences}× · ~{formatCurrency(d.amount, currency)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    startTransition(async () => {
                      const next = new Date();
                      next.setMonth(next.getMonth() + 1);
                      await createSubscription({
                        service: d.merchant,
                        amount: d.amount,
                        billingCycle: "MONTHLY",
                        nextBillingDate: next,
                      });
                      toast.success(`Tracking ${d.merchant}`);
                      setDetected((prev) => prev.filter((x) => x.merchant !== d.merchant));
                      router.refresh();
                    })
                  }
                >
                  Track
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {subscriptions.length === 0 ? (
        <EmptyState
          icon="CreditCard"
          title="No subscriptions tracked"
          description="Add Netflix, Spotify, ChatGPT, AWS and more to monitor recurring costs."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subscriptions.map((s) => (
            <Card key={s.id} className={cn(!s.active && "opacity-60")}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <CreditCard className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold">{s.service}</p>
                      <p className="text-xs text-muted-foreground">
                        {BILLING_CYCLE_META[s.billingCycle].label}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() =>
                        startTransition(async () => {
                          await toggleSubscription(s.id);
                          router.refresh();
                        })
                      }
                    >
                      <Power className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() =>
                        startTransition(async () => {
                          await deleteSubscription(s.id);
                          toast.success("Removed");
                          router.refresh();
                        })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold">{formatCurrency(s.amount, currency)}</p>
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(s.monthlyCost, currency)}/mo · {formatCurrency(s.annualCost, currency)}/yr
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Next: {formatDate(s.nextBillingDate)}</span>
                  {s.dueSoon && s.active && <Badge variant="warning">in {s.daysUntil}d</Badge>}
                  {!s.active && <Badge variant="secondary">Inactive</Badge>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
