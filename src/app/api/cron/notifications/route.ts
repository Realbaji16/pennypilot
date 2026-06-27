import { NextResponse } from "next/server";
import { runScheduledChecks } from "@/services/notification-service";

export const dynamic = "force-dynamic";

/**
 * Scheduled notification checks. Configure as a Vercel Cron job and protect
 * with the CRON_SECRET environment variable.
 *
 *   vercel.json:
 *   { "crons": [{ "path": "/api/cron/notifications", "schedule": "0 9 * * *" }] }
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const result = await runScheduledChecks();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("Cron error:", err);
    return NextResponse.json({ ok: false, error: "Internal error" }, { status: 500 });
  }
}
