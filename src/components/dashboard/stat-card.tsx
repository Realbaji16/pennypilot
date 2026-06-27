"use client";

import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { DynamicIcon } from "@/components/dynamic-icon";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  /** Lucide icon name (string) — kept serializable across the RSC boundary. */
  icon: string;
  change?: number;
  changeLabel?: string;
  accent?: string;
  index?: number;
  invertChange?: boolean;
}

export function StatCard({
  title,
  value,
  icon,
  change,
  changeLabel,
  accent = "#6366f1",
  index = 0,
  invertChange = false,
}: StatCardProps) {
  const hasChange = typeof change === "number" && Number.isFinite(change);
  const positive = invertChange ? (change ?? 0) < 0 : (change ?? 0) >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06 }}
    >
      <Card className="overflow-hidden">
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">{title}</span>
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg"
              style={{ backgroundColor: `${accent}1a`, color: accent }}
            >
              <DynamicIcon name={icon} className="h-4.5 w-4.5" />
            </div>
          </div>
          <div className="mt-3 font-serif text-3xl font-medium tracking-tight">{value}</div>
          {hasChange && (
            <div className="mt-1 flex items-center gap-1 text-xs">
              <span
                className={cn(
                  "flex items-center gap-0.5 font-medium",
                  positive ? "text-success" : "text-destructive",
                )}
              >
                {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                {Math.abs(change!).toFixed(1)}%
              </span>
              {changeLabel && <span className="text-muted-foreground">{changeLabel}</span>}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
