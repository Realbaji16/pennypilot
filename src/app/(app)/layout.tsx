import { Suspense } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/topbar";
import { GlobalTransactionDialog } from "@/components/transactions/global-transaction-dialog";
import { requireUserId } from "@/lib/session";
import { getAccounts } from "@/services/account-service";
import { getCategories } from "@/services/category-service";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const userId = await requireUserId();
  const [accounts, categories] = await Promise.all([getAccounts(userId), getCategories(userId)]);

  return (
    <div className="flex min-h-screen">
      <Suspense fallback={<div className="hidden w-64 border-r lg:block" />}>
        <Sidebar />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense fallback={<div className="h-16 border-b" />}>
          <Topbar />
        </Suspense>
        <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </div>
      <GlobalTransactionDialog
        accounts={accounts.map((a) => ({ id: a.id, name: a.name }))}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      />
    </div>
  );
}
