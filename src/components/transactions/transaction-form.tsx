"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { transactionSchema, type TransactionInput } from "@/validators/finance";
import { createTransaction, updateTransaction } from "@/actions/transaction";
import { TRANSACTION_TYPE_META } from "@/lib/constants";
import type { TransactionType } from "@prisma/client";

export interface AccountOption {
  id: string;
  name: string;
}
export interface CategoryOption {
  id: string;
  name: string;
}

interface TransactionFormProps {
  accounts: AccountOption[];
  categories: CategoryOption[];
  initial?: Partial<TransactionInput> & { id?: string };
  onSuccess?: () => void;
}

export function TransactionForm({ accounts, categories, initial, onSuccess }: TransactionFormProps) {
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<TransactionInput>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      accountId: initial?.accountId ?? accounts[0]?.id ?? "",
      transferAccountId: initial?.transferAccountId ?? "",
      categoryId: initial?.categoryId ?? "",
      amount: initial?.amount ?? ("" as unknown as number),
      description: initial?.description ?? "",
      type: initial?.type ?? "EXPENSE",
      merchant: initial?.merchant ?? "",
      notes: initial?.notes ?? "",
      date: initial?.date ?? new Date(),
      recurring: initial?.recurring ?? false,
    },
  });

  const type = watch("type");
  const accountId = watch("accountId");
  const transferAccountId = watch("transferAccountId");
  const categoryId = watch("categoryId");
  const recurring = watch("recurring");
  const isTransfer = type === "TRANSFER";

  function onSubmit(values: TransactionInput) {
    setServerError(null);
    startTransition(async () => {
      const result = initial?.id
        ? await updateTransaction(initial.id, values)
        : await createTransaction(values);
      if (result.success) {
        toast.success(result.message ?? "Saved");
        onSuccess?.();
      } else {
        setServerError(result.message ?? "Something went wrong");
        if (result.errors) {
          for (const [k, v] of Object.entries(result.errors)) {
            toast.error(`${k}: ${v?.[0]}`);
          }
        }
      }
    });
  }

  const dateValue = (() => {
    const d = watch("date");
    const dt = d instanceof Date ? d : new Date(d);
    return Number.isNaN(dt.getTime()) ? "" : dt.toISOString().slice(0, 10);
  })();

  if (accounts.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary">
          <Wallet className="h-5 w-5" />
        </div>
        <div>
          <p className="font-medium">No accounts yet</p>
          <p className="text-sm text-muted-foreground">
            Add an account first — that&apos;s where your transactions live.
          </p>
        </div>
        <Button asChild onClick={() => onSuccess?.()}>
          <Link href="/accounts">Create your first account</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {(Object.keys(TRANSACTION_TYPE_META) as TransactionType[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setValue("type", t)}
            className={`rounded-lg border px-2 py-2 text-sm font-medium transition-colors ${
              type === t ? "border-primary bg-primary/10 text-primary" : "hover:bg-accent"
            }`}
          >
            {TRANSACTION_TYPE_META[t].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="amount">Amount</Label>
          <Input id="amount" type="number" step="0.01" placeholder="0.00" {...register("amount")} />
          {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input
            id="date"
            type="date"
            value={dateValue}
            onChange={(e) => setValue("date", new Date(e.target.value))}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Input id="description" placeholder="e.g. Groceries at Whole Foods" {...register("description")} />
        {errors.description && (
          <p className="text-xs text-destructive">{errors.description.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>{isTransfer ? "From account" : "Account"}</Label>
          <Select value={accountId} onValueChange={(v) => setValue("accountId", v)}>
            <SelectTrigger>
              <SelectValue placeholder="Select account" />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.accountId && <p className="text-xs text-destructive">{errors.accountId.message}</p>}
        </div>
        {isTransfer ? (
          <div className="space-y-2">
            <Label>To account</Label>
            <Select
              value={transferAccountId || ""}
              onValueChange={(v) => setValue("transferAccountId", v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select account" />
              </SelectTrigger>
              <SelectContent>
                {accounts
                  .filter((a) => a.id !== accountId)
                  .map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            {errors.transferAccountId && (
              <p className="text-xs text-destructive">{errors.transferAccountId.message}</p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={categoryId || "none"} onValueChange={(v) => setValue("categoryId", v === "none" ? "" : v)}>
              <SelectTrigger>
                <SelectValue placeholder="Uncategorized" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Uncategorized</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="merchant">Merchant (optional)</Label>
        <Input id="merchant" placeholder="e.g. Whole Foods" {...register("merchant")} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes (optional)</Label>
        <Textarea id="notes" rows={2} placeholder="Anything to remember?" {...register("notes")} />
      </div>

      <div className="flex items-center justify-between rounded-lg border p-3">
        <div>
          <Label htmlFor="recurring">Recurring</Label>
          <p className="text-xs text-muted-foreground">Mark as a repeating transaction</p>
        </div>
        <Switch id="recurring" checked={recurring} onCheckedChange={(v) => setValue("recurring", v)} />
      </div>

      {serverError && <p className="text-sm text-destructive">{serverError}</p>}

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        {initial?.id ? "Save changes" : "Add transaction"}
      </Button>
    </form>
  );
}
