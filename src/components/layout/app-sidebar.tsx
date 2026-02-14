"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard,
  MessageSquare,
  Users,
  CalendarDays,
  FileText,
  Package,
  UserPlus,
  Settings,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { signOut } from "@/actions/auth";
import { useProfile } from "@/hooks/use-profile";
import { useSupabase } from "@/hooks/use-supabase";
import { conversationQueries } from "@/lib/queries/conversations";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/inbox", label: "Inbox", icon: MessageSquare },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/bookings", label: "Bookings", icon: CalendarDays },
  { href: "/forms", label: "Forms", icon: FileText },
  { href: "/inventory", label: "Inventory", icon: Package },
  { href: "/staff", label: "Staff", icon: UserPlus },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppSidebar() {
  const pathname = usePathname();
  const { profile, canAccess } = useProfile();
  const supabase = useSupabase();
  const { data: inboxCount } = useQuery(conversationQueries.unreadCount(supabase));

  const visibleNav = navItems.filter((item) => canAccess(item.href));

  const initial = profile?.workspaceName?.charAt(0).toUpperCase() ?? "C";

  return (
    <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:flex md:w-64 md:flex-col md:z-30 bg-[#080808]/90 backdrop-blur-xl border-r border-white/[0.08]">
      {/* Workspace logo + name */}
      <div className="flex h-16 items-center px-5 border-b border-white/[0.08]">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal to-blue-500 font-bold text-sm text-white">
            {initial}
          </div>
          <span className="font-bold text-lg tracking-tight text-white truncate">
            {profile?.workspaceName ?? "CareOps"}
          </span>
        </Link>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto py-5 px-3 space-y-1">
        {visibleNav.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <div
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all group",
                  isActive
                    ? "bg-white/[0.06] border border-white/[0.08] text-teal"
                    : "text-gray-400 hover:text-white hover:bg-white/[0.03]"
                )}
              >
                <item.icon
                  className={cn(
                    "size-[18px] transition-colors",
                    isActive
                      ? "text-teal"
                      : "text-gray-500 group-hover:text-teal"
                  )}
                />
                <span className="font-medium text-sm">{item.label}</span>
                {item.label === "Inbox" && inboxCount != null && inboxCount > 0 && (
                  <span className="ml-auto bg-teal/20 text-teal text-xs px-2 py-0.5 rounded-full">
                    {inboxCount}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="border-t border-white/[0.08] p-3 space-y-3">
        {/* Upgrade Plan card */}
        <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-3">
          <p className="text-sm font-semibold text-white">Upgrade Plan</p>
          <p className="text-xs text-gray-400">
            Get more features for your clinic.
          </p>
          <button className="w-full rounded-lg bg-teal py-2 text-sm font-medium text-black hover:bg-teal-dark transition-colors">
            Upgrade Now
          </button>
        </div>

        {/* User profile + Sign Out */}
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-teal/30 to-blue-500/30 text-xs font-bold text-white">
            {profile?.fullName
              ? profile.fullName
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2)
              : "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {profile?.fullName ?? "User"}
            </p>
            <p className="text-xs text-gray-500 capitalize">
              {profile?.role === "owner" ? "Clinic Director" : "Staff"}
            </p>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="text-gray-500 hover:text-white transition-colors"
            >
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
