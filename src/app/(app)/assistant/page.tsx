import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { AssistantChat } from "@/components/assistant/chat";
import { HealthBreakdown } from "@/components/assistant/health-breakdown";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/session";
import { getFinancialHealth } from "@/services/dashboard-service";
import { isAIEnabled } from "@/ai/openai";

export const metadata: Metadata = { title: "AI Assistant" };

export default async function AssistantPage() {
  const user = await requireUser();
  const health = await getFinancialHealth(user.id);

  return (
    <div className="space-y-6">
      <PageHeader title="AI Financial Assistant" description="Ask anything about your money.">
        <Badge variant={isAIEnabled ? "success" : "secondary"}>
          {isAIEnabled ? "OpenAI connected" : "Offline mode"}
        </Badge>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <AssistantChat aiEnabled={isAIEnabled} />
        </div>
        <div className="space-y-6">
          <HealthBreakdown health={health} />
        </div>
      </div>
    </div>
  );
}
