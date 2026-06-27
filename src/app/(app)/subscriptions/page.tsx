import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { SubscriptionsManager } from "@/components/subscriptions/subscriptions-manager";
import { Card, CardContent } from "@/components/ui/card";
import { requireUser } from "@/lib/session";
import { getSubscriptionSummary } from "@/services/subscription-service";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = { title: "Subscriptions" };

export default async function SubscriptionsPage() {
  const user = await requireUser();
  const summary = await getSubscriptionSummary(user.id);

  return (
    <div className="space-y-6">
      <PageHeader title="Subscriptions" description="Track recurring bills and never miss a renewal." />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Monthly cost</p>
            <p className="mt-1 font-serif text-3xl font-medium">{formatCurrency(summary.monthlyTotal, user.currency)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Annual cost</p>
            <p className="mt-1 font-serif text-3xl font-medium">{formatCurrency(summary.annualTotal, user.currency)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Active</p>
            <p className="mt-1 font-serif text-3xl font-medium">{summary.activeCount}</p>
          </CardContent>
        </Card>
      </div>

      <SubscriptionsManager
        subscriptions={summary.subscriptions.map((s) => ({
          id: s.id,
          service: s.service,
          amount: s.amount,
          billingCycle: s.billingCycle,
          nextBillingDate: s.nextBillingDate,
          monthlyCost: s.monthlyCost,
          annualCost: s.annualCost,
          daysUntil: s.daysUntil,
          dueSoon: s.dueSoon,
          active: s.active,
        }))}
        currency={user.currency}
      />
    </div>
  );
}
