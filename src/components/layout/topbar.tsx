"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  LayoutDashboard,
  MessageSquare,
  Users,
  CalendarDays,
  FileText,
  Package,
  UserPlus,
  Settings,
  LogOut,
  Bell,
  Search,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ModeToggle } from "@/components/layout/mode-toggle";
import { signOut } from "@/actions/auth";
import { useProfile } from "@/hooks/use-profile";

const allNavItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/inbox", label: "Inbox", icon: MessageSquare },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/bookings", label: "Bookings", icon: CalendarDays },
  { href: "/forms", label: "Forms", icon: FileText },
  { href: "/inventory", label: "Inventory", icon: Package },
  { href: "/staff", label: "Staff", icon: UserPlus },
  { href: "/settings", label: "Settings", icon: Settings },
];

const pageDescriptions: Record<string, string> = {
  "/dashboard": "Overview of your business operations",
  "/inbox": "Messages from clients, leads, and team members",
  "/contacts": "Manage your clients, leads, and contact directory",
  "/bookings": "View and manage upcoming appointments and schedules",
  "/forms": "Create and manage intake forms, waivers, and questionnaires",
  "/inventory": "Track supplies, products, and equipment stock levels",
  "/staff": "Manage team members, roles, and permissions",
  "/settings": "Configure your business profile and preferences",
};

export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, canAccess } = useProfile();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Filter nav items by permissions
  const navItems = useMemo(
    () => allNavItems.filter((item) => canAccess(item.href)),
    [profile] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const currentPage = allNavItems.find((item) => pathname === item.href);
  const displayName = profile?.fullName ?? "User";

  // Focus search input when modal opens
  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    } else {
      setSearchQuery("");
    }
  }, [searchOpen]);

  // Filter visible nav items based on search query
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return navItems;
    const q = searchQuery.toLowerCase();
    return navItems.filter((item) => item.label.toLowerCase().includes(q));
  }, [searchQuery, navItems]);

  function handleSearchNavigate(href: string) {
    setSearchOpen(false);
    setSearchQuery("");
    router.push(href);
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center border-b border-white/[0.08] bg-[#050505]/95 backdrop-blur-xl px-4 md:px-6">
        {/* Left side: mobile menu + page title */}
        <div className="flex items-center gap-3 min-w-0">
          {/* Mobile menu */}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden text-gray-400 shrink-0">
                <Menu className="size-5" />
                <span className="sr-only">Toggle menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0 bg-[#080808] border-white/[0.08]">
              <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
              <div className="flex h-14 items-center border-b border-white/[0.08] px-4">
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2"
                  onClick={() => setOpen(false)}
                >
                  <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal to-blue-500 font-bold text-sm text-white">
                    C
                  </div>
                  <span className="font-semibold text-white">CareOps</span>
                </Link>
              </div>
              <nav className="flex flex-col gap-1 px-3 py-4">
                {navItems.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                    >
                      <div
                        className={cn(
                          "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all",
                          isActive
                            ? "bg-white/[0.06] border border-white/[0.08] text-teal"
                            : "text-gray-400 hover:text-white hover:bg-white/[0.03]"
                        )}
                      >
                        <item.icon className={cn("size-4", isActive ? "text-teal" : "")} />
                        <span className="font-medium text-sm">{item.label}</span>
                      </div>
                    </Link>
                  );
                })}
              </nav>
              <div className="mt-auto border-t border-white/[0.08] p-3">
                <form action={signOut}>
                  <button
                    type="submit"
                    className="flex items-center gap-3 w-full px-3 py-2.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/[0.03] transition-all"
                  >
                    <LogOut className="size-4" />
                    <span className="font-medium text-sm">Sign Out</span>
                  </button>
                </form>
              </div>
            </SheetContent>
          </Sheet>

          {/* Page title */}
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-white truncate">
              {currentPage?.label ?? "CareOps"}
            </h1>
            {currentPage && pageDescriptions[currentPage.href] && (
              <p className="text-xs text-gray-400 truncate hidden sm:block">
                {pageDescriptions[currentPage.href]}
              </p>
            )}
          </div>
        </div>

        {/* Center search bar — only visible on large screens */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md px-4 hidden lg:block pointer-events-none">
          <div className="relative pointer-events-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search..."
              className="w-full h-9 rounded-lg bg-white/[0.06] border border-white/[0.08] pl-10 pr-4 text-sm text-white placeholder:text-gray-500 outline-none focus:border-teal/40 focus:ring-1 focus:ring-teal/20 transition-colors"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchOpen(true)}
            />
          </div>
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-2 ml-auto">
          {/* Search icon for mobile & tablet */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden text-gray-400 hover:text-white"
            onClick={() => setSearchOpen(true)}
          >
            <Search className="size-4" />
            <span className="sr-only">Search</span>
          </Button>

          <Button variant="ghost" size="icon" className="relative text-gray-400 hover:text-white">
            <Bell className="size-4" />
            <span className="sr-only">Notifications</span>
          </Button>
          <ModeToggle />
          {/* User avatar */}
          <div className="hidden sm:flex items-center gap-2 ml-2">
            <div className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-teal/30 to-blue-500/30 text-xs font-bold text-white">
              {displayName
                .split(" ")
                .map((n: string) => n[0])
                .join("")
                .toUpperCase()
                .slice(0, 2)}
            </div>
            <div className="hidden lg:block">
              <p className="text-sm font-medium text-white leading-none">
                {displayName}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile & tablet search modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
          />
          {/* Modal */}
          <div className="relative mx-4 mt-4">
            <div className="rounded-xl bg-[#111111] border border-white/[0.08] overflow-hidden shadow-2xl">
              {/* Search input */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.08]">
                <Search className="size-4 text-gray-500 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search pages..."
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-gray-500 outline-none"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="text-gray-500 hover:text-white transition-colors"
                >
                  <X className="size-4" />
                </button>
              </div>
              {/* Results */}
              <div className="max-h-80 overflow-y-auto py-2">
                {searchResults.length === 0 ? (
                  <p className="px-4 py-6 text-center text-sm text-gray-500">
                    No results found
                  </p>
                ) : (
                  searchResults.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <button
                        key={item.href}
                        type="button"
                        onClick={() => handleSearchNavigate(item.href)}
                        className={cn(
                          "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.04]",
                          isActive && "bg-white/[0.04]"
                        )}
                      >
                        <div className={cn(
                          "flex size-8 items-center justify-center rounded-lg",
                          isActive ? "bg-teal/20 text-teal" : "bg-white/[0.06] text-gray-400"
                        )}>
                          <item.icon className="size-4" />
                        </div>
                        <div>
                          <p className={cn(
                            "text-sm font-medium",
                            isActive ? "text-teal" : "text-white"
                          )}>
                            {item.label}
                          </p>
                          <p className="text-xs text-gray-500">{item.href}</p>
                        </div>
                        {isActive && (
                          <span className="ml-auto text-[10px] text-teal bg-teal/10 px-2 py-0.5 rounded-full">
                            Current
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Desktop search dropdown */}
      {searchOpen && searchQuery.trim() && (
        <div className="hidden lg:block fixed z-50" style={{ left: "50%", top: "60px", transform: "translateX(-50%)", width: "100%", maxWidth: "448px" }}>
          <div
            className="fixed inset-0 z-[-1]"
            onClick={() => setSearchOpen(false)}
          />
          <div className="rounded-xl bg-[#111111] border border-white/[0.08] overflow-hidden shadow-2xl mx-4">
            <div className="max-h-80 overflow-y-auto py-2">
              {searchResults.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-gray-500">
                  No results found
                </p>
              ) : (
                searchResults.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => handleSearchNavigate(item.href)}
                      className={cn(
                        "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.04]",
                        isActive && "bg-white/[0.04]"
                      )}
                    >
                      <div className={cn(
                        "flex size-8 items-center justify-center rounded-lg",
                        isActive ? "bg-teal/20 text-teal" : "bg-white/[0.06] text-gray-400"
                      )}>
                        <item.icon className="size-4" />
                      </div>
                      <div>
                        <p className={cn(
                          "text-sm font-medium",
                          isActive ? "text-teal" : "text-white"
                        )}>
                          {item.label}
                        </p>
                      </div>
                      {isActive && (
                        <span className="ml-auto text-[10px] text-teal bg-teal/10 px-2 py-0.5 rounded-full">
                          Current
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
