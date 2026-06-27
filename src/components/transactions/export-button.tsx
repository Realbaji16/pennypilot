"use client";

import { useTransition } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { exportTransactionsCSV } from "@/actions/export";

export function ExportButton() {
  const [isPending, startTransition] = useTransition();

  function onExport() {
    startTransition(async () => {
      const res = await exportTransactionsCSV();
      if (!res.success || !res.data) {
        toast.error(res.message ?? "Export failed");
        return;
      }
      const blob = new Blob([res.data.csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = res.data.filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Exported");
    });
  }

  return (
    <Button variant="outline" onClick={onExport} disabled={isPending}>
      {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
      Export
    </Button>
  );
}
