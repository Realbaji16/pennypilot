import { Plus } from "lucide-react";
import { MobileNav } from "@/components/layout/mobile-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { NotificationsMenu } from "@/components/layout/notifications-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { QuickAddButton } from "@/components/transactions/quick-add-button";
import { getNotifications, getUnreadCount } from "@/services/notification-service";
import { requireUser } from "@/lib/session";

export async function Topbar() {
  const user = await requireUser();
  const [notifications, unread] = await Promise.all([
    getNotifications(user.id, 12),
    getUnreadCount(user.id),
  ]);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b bg-background/80 px-4 backdrop-blur md:px-6">
      <div className="flex items-center gap-2">
        <MobileNav />
      </div>
      <div className="flex items-center gap-1.5">
        <QuickAddButton>
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Add transaction</span>
        </QuickAddButton>
        <NotificationsMenu notifications={notifications} unreadCount={unread} />
        <ThemeToggle />
        <UserMenu name={user.name} email={user.email} image={user.image} />
      </div>
    </header>
  );
}
