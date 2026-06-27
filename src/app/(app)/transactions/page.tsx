import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { QuickAddButton } from "@/components/transactions/quick-add-button";
import { CsvImportDialog } from "@/components/transactions/csv-import-dialog";
import { ExportButton } from "@/components/transactions/export-button";
import { TransactionsTable } from "@/components/transactions/transactions-table";
import { EmptyState } from "@/components/empty-state";
import { requireUser } from "@/lib/session";
import { getAccounts } from "@/services/account-service";
import { getCategories } from "@/services/category-service";
import { getTransactions } from "@/services/transaction-service";

export const metadata: Metadata = { title: "Transactions" };

export default async function TransactionsPage() {
  const user = await requireUser();
  const [accounts, categories, page] = await Promise.all([
    getAccounts(user.id),
    getCategories(user.id),
    getTransactions(user.id, { limit: 25 }),
  ]);

  const accountOptions = accounts.map((a) => ({ id: a.id, name: a.name, type: a.type }));
  const categoryOptions = categories.map((c) => ({ id: c.id, name: c.name }));

  const initialItems = page.items.map((t) => ({
    id: t.id,
    description: t.description,
    merchant: t.merchant,
    amount: t.amount,
    type: t.type,
    date: t.date.toISOString(),
    accountId: t.accountId,
    transferAccountId: t.transferAccountId,
    categoryId: t.categoryId,
    notes: t.notes,
    recurring: t.recurring,
    category: t.category,
    account: t.account,
    transferAccount: t.transferAccount,
  }));

  return (
    <div className="space-y-6">
      <PageHeader title="Transactions" description="Track, categorize, and search your money movement.">
        <ExportButton />
        <CsvImportDialog accounts={accountOptions} />
        <QuickAddButton>
          <Plus className="h-4 w-4" /> Add
        </QuickAddButton>
      </PageHeader>

      {accounts.length === 0 ? (
        <EmptyState
          icon="Wallet"
          title="Create an account first"
          description="You need at least one account before adding transactions."
        />
      ) : (
        <TransactionsTable
          currency={user.currency}
          accounts={accountOptions}
          categories={categoryOptions}
          initialItems={initialItems}
          initialCursor={page.nextCursor}
        />
      )}
    </div>
  );
}
