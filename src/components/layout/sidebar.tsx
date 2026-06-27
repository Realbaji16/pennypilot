import Link from "next/link";
import { Logo } from "@/components/logo";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { HealthScoreBadge } from "@/components/layout/health-score-badge";

export async function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r bg-card/50 px-4 py-5 lg:flex">
      <Link href="/dashboard" className="mb-6 px-2">
        <Logo />
      </Link>
      <SidebarNav />
      <div className="mt-4">
        <HealthScoreBadge />
      </div>
    </aside>
  );
}
