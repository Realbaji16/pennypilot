"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, RefreshCw, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { refreshInsightsAction } from "@/actions/assistant";

interface Insight {
  id: string;
  title: string;
  content: string;
  type: string;
}

export function InsightsPanel({ insights }: { insights: Insight[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [items] = useState(insights);

  return (
    <Card className="border-none bg-primary text-primary-foreground">
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-base text-primary-foreground">
          <Sparkles className="h-4 w-4 text-sage" /> AI Coach
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          disabled={isPending}
          className="text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground"
          onClick={() =>
            startTransition(async () => {
              const res = await refreshInsightsAction();
              if (res.success) {
                toast.success("Insights refreshed");
                router.refresh();
              } else {
                toast.error(res.message ?? "Couldn't refresh");
              }
            })
          }
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isPending ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-primary-foreground/70">
            <Lightbulb className="h-6 w-6 text-sage" />
            <p>Add transactions and refresh to generate personalized insights.</p>
          </div>
        ) : (
          items.map((insight) => (
            <div
              key={insight.id}
              className="rounded-xl border border-primary-foreground/10 bg-primary-foreground/5 p-3"
            >
              <p className="text-sm font-medium text-primary-foreground">{insight.title}</p>
              <p className="mt-1 text-sm text-primary-foreground/70">{insight.content}</p>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
