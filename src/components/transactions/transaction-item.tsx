import { DynamicIcon } from "@/components/dynamic-icon";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

interface TransactionItemProps {
  description: string;
  merchant?: string | null;
  amount: number;
  type: string;
  date: Date;
  currency: string;
  category?: { name: string; color: string; icon: string } | null;
  account?: { name: string } | null;
}

export function TransactionItem({
  description,
  merchant,
  amount,
  type,
  date,
  currency,
  category,
  account,
}: TransactionItemProps) {
  const isIncome = type === "INCOME";
  const isTransfer = type === "TRANSFER";
  const color = category?.color ?? "#94a3b8";

  return (
    <div className="flex items-center gap-3 py-2.5">
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
        style={{ backgroundColor: `${color}1a`, color }}
      >
        <DynamicIcon name={category?.icon ?? "Wallet"} className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{description}</p>
        <p className="truncate text-xs text-muted-foreground">
          {category?.name ?? "Uncategorized"}
          {merchant ? ` · ${merchant}` : account ? ` · ${account.name}` : ""}
        </p>
      </div>
      <div className="text-right">
        <p
          className={cn(
            "text-sm font-semibold",
            isIncome ? "text-success" : isTransfer ? "text-muted-foreground" : "text-foreground",
          )}
        >
          {isIncome ? "+" : isTransfer ? "" : "-"}
          {formatCurrency(amount, currency)}
        </p>
        <p className="text-xs text-muted-foreground">{formatDate(date)}</p>
      </div>
    </div>
  );
}
