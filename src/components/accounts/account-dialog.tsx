"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { accountSchema, type AccountInput } from "@/validators/finance";
import { createAccount, updateAccount } from "@/actions/account";
import { ACCOUNT_TYPE_META, CURRENCIES } from "@/lib/constants";
import type { AccountType } from "@prisma/client";

export interface AccountDialogData {
  id: string;
  name: string;
  type: AccountType;
  institution: string | null;
  balance: number;
  currency: string;
}

export function AccountDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial?: AccountDialogData | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [type, setType] = useState<AccountType>(initial?.type ?? "CHECKING");
  const [currency, setCurrency] = useState(initial?.currency ?? "USD");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AccountInput>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: initial?.name ?? "",
      institution: initial?.institution ?? "",
      balance: initial?.balance ?? 0,
      type: initial?.type ?? "CHECKING",
      currency: initial?.currency ?? "USD",
    },
  });

  function onSubmit(values: AccountInput) {
    startTransition(async () => {
      const payload = { ...values, type, currency };
      const res = initial?.id
        ? await updateAccount(initial.id, payload)
        : await createAccount(payload);
      if (res.success) {
        toast.success(res.message ?? "Saved");
        onOpenChange(false);
        reset();
        router.refresh();
      } else {
        toast.error(res.message ?? "Couldn't save account");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initial ? "Edit account" : "New account"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Account name</Label>
            <Input id="name" placeholder="e.g. Everyday Checking" {...register("name")} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as AccountType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(ACCOUNT_TYPE_META) as AccountType[]).map((t) => (
                    <SelectItem key={t} value={t}>
                      {ACCOUNT_TYPE_META[t].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Currency</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="institution">Institution (optional)</Label>
            <Input id="institution" placeholder="e.g. Chase" {...register("institution")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="balance">
              {type === "CREDIT" ? "Current balance owed" : "Current balance"}
            </Label>
            <Input id="balance" type="number" step="0.01" {...register("balance")} />
            {errors.balance && <p className="text-xs text-destructive">{errors.balance.message}</p>}
          </div>
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {initial ? "Save changes" : "Create account"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
