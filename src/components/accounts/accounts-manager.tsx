"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DynamicIcon } from "@/components/dynamic-icon";
import { EmptyState } from "@/components/empty-state";
import { AccountDialog, type AccountDialogData } from "@/components/accounts/account-dialog";
import { ACCOUNT_TYPE_META } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import { deleteAccount } from "@/actions/account";
import type { AccountType } from "@prisma/client";

interface AccountView extends AccountDialogData {
  transactionCount: number;
}

export function AccountsManager({ accounts, currency }: { accounts: AccountView[]; currency: string }) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AccountDialogData | null>(null);
  const [, startTransition] = useTransition();

  function openNew() {
    setEditing(null);
    setDialogOpen(true);
  }
  function openEdit(a: AccountDialogData) {
    setEditing(a);
    setDialogOpen(true);
  }

  function onDelete(id: string) {
    startTransition(async () => {
      const res = await deleteAccount(id);
      if (res.success) {
        toast.success("Account deleted");
        router.refresh();
      } else toast.error(res.message ?? "Couldn't delete");
    });
  }

  return (
    <>
      <div className="flex justify-end">
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> Add account
        </Button>
      </div>

      {accounts.length === 0 ? (
        <EmptyState
          icon="Wallet"
          title="No accounts yet"
          description="Add your bank accounts, cards, and cash to start tracking."
          action={
            <Button onClick={openNew}>
              <Plus className="h-4 w-4" /> Add your first account
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((a) => {
            const meta = ACCOUNT_TYPE_META[a.type as AccountType];
            return (
              <Card key={a.id} className="relative overflow-hidden">
                <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: meta.color }} />
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${meta.color}1a`, color: meta.color }}
                    >
                      <DynamicIcon name={meta.icon} className="h-5 w-5" />
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(a)}>
                          <Pencil /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => onDelete(a.id)}
                        >
                          <Trash2 /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <p className="mt-3 font-semibold">{a.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {a.institution ? `${a.institution} · ` : ""}
                    {meta.label}
                  </p>
                  <p className="mt-3 text-2xl font-bold tracking-tight">
                    {formatCurrency(a.balance, a.currency || currency)}
                  </p>
                  <Badge variant="secondary" className="mt-2">
                    {a.transactionCount} transaction{a.transactionCount === 1 ? "" : "s"}
                  </Badge>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <AccountDialog open={dialogOpen} onOpenChange={setDialogOpen} initial={editing} />
    </>
  );
}
