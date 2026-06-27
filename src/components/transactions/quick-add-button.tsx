"use client";

import { Button } from "@/components/ui/button";
import { useUIStore } from "@/store/ui-store";

export function QuickAddButton({ children }: { children: React.ReactNode }) {
  const openTransactionDialog = useUIStore((s) => s.openTransactionDialog);
  return (
    <Button size="sm" onClick={openTransactionDialog}>
      {children}
    </Button>
  );
}
