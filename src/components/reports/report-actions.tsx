"use client";

import { Download, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface ReportActionsProps {
  csv: string;
  filename: string;
}

export function ReportActions({ csv, filename }: ReportActionsProps) {
  function downloadCsv() {
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report exported");
  }

  return (
    <>
      <Button variant="outline" onClick={() => window.print()}>
        <Printer className="h-4 w-4" /> PDF
      </Button>
      <Button variant="outline" onClick={downloadCsv}>
        <Download className="h-4 w-4" /> CSV
      </Button>
    </>
  );
}
