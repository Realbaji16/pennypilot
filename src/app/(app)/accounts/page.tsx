import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { AccountsManager } from "@/components/accounts/accounts-manager";
import { Card, CardContent } from "@/components/ui/card";
import { requireUser } from "@/lib/session";
import { getAccounts, getTotalBalance } from "@/services/account-service";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = { title: "Accounts" };

export default async function AccountsPage() {
  const user = await requireUser();
  const [accounts, totalBalance] = await Promise.all([
    getAccounts(user.id),
    getTotalBalance(user.id),
  ]);

  const view = accounts.map((a) => ({
    id: a.id,
    name: a.name,
    type: a.type,
    institution: a.institution,
    balance: a.balance,
    currency: a.currency,
    transactionCount: a.transactionCount,
  }));

  return (
    <div className="space-y-6">
      <PageHeader title="Accounts" description="All your balances in one place." />

      <Card className="bg-gradient-to-br from-primary/10 to-card">
        <CardContent className="p-6">
          <p className="text-sm text-muted-foreground">Net worth</p>
          <p className="mt-1 font-serif text-4xl font-medium tracking-tight">
            {formatCurrency(totalBalance, user.currency)}
          </p>
        </CardContent>
      </Card>

      <AccountsManager accounts={view} currency={user.currency} />
    </div>
  );
}
