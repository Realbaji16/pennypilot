"use client";

import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  TransactionForm,
  type AccountOption,
  type CategoryOption,
} from "@/components/transactions/transaction-form";
import { useUIStore } from "@/store/ui-store";

export function GlobalTransactionDialog({
  accounts,
  categories,
}: {
  accounts: AccountOption[];
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const { transactionDialogOpen, closeTransactionDialog } = useUIStore();

  return (
    <Dialog open={transactionDialogOpen} onOpenChange={(o) => !o && closeTransactionDialog()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New transaction</DialogTitle>
          <DialogDescription>Record income, an expense, or a transfer.</DialogDescription>
        </DialogHeader>
        <TransactionForm
          accounts={accounts}
          categories={categories}
          onSuccess={() => {
            closeTransactionDialog();
            router.refresh();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
