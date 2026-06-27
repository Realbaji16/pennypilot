"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Pencil, Trash2, Search, Loader2, Repeat } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DynamicIcon } from "@/components/dynamic-icon";
import { EmptyState } from "@/components/empty-state";
import { TransactionForm } from "@/components/transactions/transaction-form";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { loadTransactions, type ClientTransaction } from "@/actions/transaction-query";
import { deleteTransaction } from "@/actions/transaction";
import type { AccountOption, CategoryOption } from "@/components/transactions/transaction-form";

interface Props {
  currency: string;
  accounts: (AccountOption & { type?: string })[];
  categories: CategoryOption[];
  initialItems: ClientTransaction[];
  initialCursor: string | null;
}

const TYPES = ["INCOME", "EXPENSE", "TRANSFER"] as const;

export function TransactionsTable({ currency, accounts, categories, initialItems, initialCursor }: Props) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [editing, setEditing] = useState<ClientTransaction | null>(null);
  const [, startTransition] = useTransition();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const buildFilter = useCallback(
    (extra?: Record<string, unknown>) => ({
      search: search || undefined,
      type: typeFilter !== "all" ? typeFilter : undefined,
      categoryId: categoryFilter !== "all" ? categoryFilter : undefined,
      limit: 25,
      ...extra,
    }),
    [search, typeFilter, categoryFilter],
  );

  const refetch = useCallback(async () => {
    setLoading(true);
    const res = await loadTransactions(buildFilter());
    setItems(res.items);
    setCursor(res.nextCursor);
    setLoading(false);
  }, [buildFilter]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(refetch, 300);
    return () => clearTimeout(debounceRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, typeFilter, categoryFilter]);

  async function loadMore() {
    if (!cursor || loading) return;
    setLoading(true);
    const res = await loadTransactions(buildFilter({ cursor }));
    setItems((prev) => [...prev, ...res.items]);
    setCursor(res.nextCursor);
    setLoading(false);
  }

  function onDelete(id: string) {
    startTransition(async () => {
      const res = await deleteTransaction(id);
      if (res.success) {
        setItems((prev) => prev.filter((t) => t.id !== id));
        toast.success("Transaction deleted");
        router.refresh();
      } else {
        toast.error(res.message ?? "Couldn't delete");
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search transactions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-36">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {t.charAt(0) + t.slice(1).toLowerCase()}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {items.length === 0 && !loading ? (
        <EmptyState
          icon="Receipt"
          title="No transactions found"
          description="Try adjusting your filters or add a new transaction."
        />
      ) : (
        <div className="rounded-xl border">
          <div className="divide-y">
            {items.map((t) => {
              const isIncome = t.type === "INCOME";
              const isTransfer = t.type === "TRANSFER";
              const color = t.category?.color ?? "#94a3b8";
              return (
                <div key={t.id} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/40">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${color}1a`, color }}
                  >
                    <DynamicIcon name={t.category?.icon ?? "Wallet"} className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                      {t.description}
                      {t.recurring && <Repeat className="h-3 w-3 text-muted-foreground" />}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {isTransfer
                        ? `${t.account?.name} → ${t.transferAccount?.name ?? "?"} · ${formatDate(t.date)}`
                        : `${t.category?.name ?? "Uncategorized"} · ${t.account?.name} · ${formatDate(t.date)}`}
                    </p>
                  </div>
                  <Badge variant={isIncome ? "success" : isTransfer ? "secondary" : "outline"}>
                    {t.type.toLowerCase()}
                  </Badge>
                  <span
                    className={cn(
                      "w-28 text-right text-sm font-semibold tabular-nums",
                      isIncome ? "text-success" : isTransfer ? "text-muted-foreground" : "text-foreground",
                    )}
                  >
                    {isIncome ? "+" : isTransfer ? "" : "-"}
                    {formatCurrency(t.amount, currency)}
                  </span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setEditing(t)}>
                        <Pencil /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => onDelete(t.id)}
                      >
                        <Trash2 /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {cursor && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={loadMore} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Load more
          </Button>
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit transaction</DialogTitle>
          </DialogHeader>
          {editing && (
            <TransactionForm
              accounts={accounts}
              categories={categories}
              initial={{
                id: editing.id,
                accountId: editing.accountId,
                transferAccountId: editing.transferAccountId ?? "",
                categoryId: editing.categoryId ?? "",
                amount: editing.amount,
                description: editing.description,
                type: editing.type as never,
                merchant: editing.merchant ?? "",
                notes: editing.notes ?? "",
                date: new Date(editing.date),
                recurring: editing.recurring,
              }}
              onSuccess={() => {
                setEditing(null);
                refetch();
                router.refresh();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
