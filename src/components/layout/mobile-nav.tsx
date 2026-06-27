"use client";

import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { useUIStore } from "@/store/ui-store";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const { sidebarOpen, setSidebarOpen, toggleSidebar } = useUIStore();

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={toggleSidebar}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </Button>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in-0"
            onClick={() => setSidebarOpen(false)}
          />
          <div
            className={cn(
              "absolute left-0 top-0 flex h-full w-72 flex-col border-r bg-card px-4 py-5 shadow-xl animate-in slide-in-from-left",
            )}
          >
            <div className="mb-6 flex items-center justify-between">
              <Logo />
              <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <SidebarNav onNavigate={() => setSidebarOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
