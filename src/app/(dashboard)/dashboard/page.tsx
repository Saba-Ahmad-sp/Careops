"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useSupabase } from "@/hooks/use-supabase";
import { useUser } from "@/hooks/use-user";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { dashboardQueries } from "@/lib/queries/dashboard";
import { bookingQueries } from "@/lib/queries/bookings";
import { contactQueries } from "@/lib/queries/contacts";
import { formQueries } from "@/lib/queries/forms";
import {
  CalendarDays,
  Users,
  FileText,
  AlertTriangle,
  ArrowRight,
  Clock,
  MessageSquare,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

export default function DashboardPage() {
  const supabase = useSupabase();
  const { user } = useUser();

  const { data: stats, isLoading: statsLoading } = useQuery(
    dashboardQueries.stats(supabase)
  );
  const { data: todayBookings, isLoading: bookingsLoading } = useQuery(
    bookingQueries.today(supabase)
  );
  const { data: recentLeads } = useQuery(contactQueries.recent(supabase, 5));
  const { data: pendingForms } = useQuery(
    formQueries.pendingSubmissions(supabase)
  );
  const { data: alerts } = useQuery(dashboardQueries.alerts(supabase));

  useRealtimeInvalidation("bookings", ["bookings"]);
  useRealtimeInvalidation("contacts", ["contacts"]);
  useRealtimeInvalidation("alerts", ["dashboard", "alerts"]);

  const displayName = user?.user_metadata?.full_name ?? "there";

  const statusColors: Record<string, string> = {
    confirmed: "bg-teal/20 text-teal border-teal/30",
    completed: "bg-green-500/20 text-green-400 border-green-500/30",
    no_show: "bg-red-500/20 text-red-400 border-red-500/30",
    cancelled: "bg-gray-500/20 text-gray-400 border-gray-500/30",
    pending: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  };

  return (
    <div className="space-y-6">
      {/* Greeting header */}
      <div className="glass-card backdrop-blur-xl p-6">
        <h2 className="text-2xl font-bold text-white">
          {getGreeting()}, {displayName}
        </h2>
        <p className="text-gray-400 mt-1">
          Overview of your business operations
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Today's Bookings",
            value: stats?.todayBookings ?? 0,
            sub: stats?.upcomingBookings
              ? `${stats.upcomingBookings} upcoming confirmed`
              : "No upcoming bookings",
            icon: CalendarDays,
            accent: "text-teal",
          },
          {
            label: "New Leads (7d)",
            value: stats?.newLeads ?? 0,
            sub: stats?.newLeads ? "contacts this week" : "No new leads yet",
            icon: Users,
            accent: "text-purple-400",
          },
          {
            label: "Pending Forms",
            value: stats?.pendingForms ?? 0,
            sub: stats?.pendingForms ? "awaiting completion" : "All forms completed",
            icon: FileText,
            accent: "text-amber-400",
          },
          {
            label: "Open Conversations",
            value: stats?.openConversations ?? 0,
            sub: stats?.openConversations
              ? "active threads"
              : "No open conversations",
            icon: MessageSquare,
            accent: "text-blue-400",
          },
        ].map((card) => (
          <div
            key={card.label}
            className="glass-card backdrop-blur-xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-400">{card.label}</p>
              <div className="flex size-9 items-center justify-center rounded-lg bg-white/[0.06]">
                <card.icon className={`size-4 ${card.accent}`} />
              </div>
            </div>
            {statsLoading ? (
              <Skeleton className="h-9 w-16 bg-white/[0.06]" />
            ) : (
              <>
                <p className="text-3xl font-bold text-white">{card.value}</p>
                <p className="text-xs text-gray-500">{card.sub}</p>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Secondary Stats Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Completed (7d)",
            value: stats?.completedBookings ?? 0,
            icon: CheckCircle2,
            color: "text-green-400",
            bg: "bg-green-500/10",
          },
          {
            label: "No-Shows (7d)",
            value: stats?.noShowCount ?? 0,
            icon: XCircle,
            color: "text-red-400",
            bg: "bg-red-500/10",
          },
          {
            label: "Low Stock Items",
            value: stats?.lowStockItems ?? 0,
            icon: AlertTriangle,
            color: "text-amber-400",
            bg: "bg-amber-500/10",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="glass-card backdrop-blur-xl p-4 flex items-center gap-4"
          >
            <div className={`flex size-10 items-center justify-center rounded-lg ${item.bg}`}>
              <item.icon className={`size-5 ${item.color}`} />
            </div>
            <div>
              {statsLoading ? (
                <Skeleton className="h-6 w-10 bg-white/[0.06]" />
              ) : (
                <p className="text-xl font-bold text-white">{item.value}</p>
              )}
              <p className="text-xs text-gray-500">{item.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Today's Bookings + Recent Leads */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Today's Bookings */}
        <div className="glass-card backdrop-blur-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-white">Today&apos;s Bookings</h3>
            <Link
              href="/bookings"
              className="text-sm text-teal hover:underline flex items-center gap-1"
            >
              View all <ArrowRight className="size-3" />
            </Link>
          </div>
          {bookingsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 w-full bg-white/[0.06] rounded-lg" />
              ))}
            </div>
          ) : todayBookings && todayBookings.length > 0 ? (
            <div className="space-y-2">
              {todayBookings.map((booking: Record<string, unknown>) => (
                <div
                  key={booking.id as string}
                  className="flex items-center justify-between rounded-xl bg-white/[0.03] border border-white/[0.06] p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-full bg-teal/10">
                      <Clock className="size-4 text-teal" />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-white">
                        {(booking.contact as Record<string, string>)?.name ?? "Unknown"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {booking.start_time as string} —{" "}
                        {(booking.booking_type as Record<string, string>)?.name ?? "Service"}
                      </p>
                    </div>
                  </div>
                  <Badge
                    className={statusColors[booking.status as string] ?? "bg-white/10 text-gray-400"}
                  >
                    {booking.status as string}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-32 items-center justify-center text-gray-500 text-sm">
              No bookings for today.
            </div>
          )}
        </div>

        {/* Recent Leads */}
        <div className="glass-card backdrop-blur-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-white">Recent Leads</h3>
            <Link
              href="/contacts"
              className="text-sm text-teal hover:underline flex items-center gap-1"
            >
              View all <ArrowRight className="size-3" />
            </Link>
          </div>
          {recentLeads && recentLeads.length > 0 ? (
            <div className="space-y-2">
              {recentLeads.map((contact: Record<string, unknown>) => (
                <div
                  key={contact.id as string}
                  className="flex items-center justify-between rounded-xl bg-white/[0.03] border border-white/[0.06] p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-full bg-purple-500/10 text-xs font-bold text-purple-400">
                      {(contact.name as string)?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-sm text-white">
                        {contact.name as string}
                      </p>
                      <p className="text-xs text-gray-500">
                        {contact.email as string}
                      </p>
                    </div>
                  </div>
                  <Badge className="bg-teal/20 text-teal border-teal/30">
                    {contact.source as string}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-32 items-center justify-center text-gray-500 text-sm">
              No leads yet. Share your contact form to start.
            </div>
          )}
        </div>
      </div>

      {/* Recent Appointments table */}
      <div className="glass-card backdrop-blur-xl p-5">
        <h3 className="text-lg font-bold text-white mb-4">Recent Appointments</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/[0.08]">
                <th className="text-left text-xs font-medium text-gray-400 uppercase tracking-wider py-3 px-4">
                  Patient Name
                </th>
                <th className="text-left text-xs font-medium text-gray-400 uppercase tracking-wider py-3 px-4">
                  Service
                </th>
                <th className="text-left text-xs font-medium text-gray-400 uppercase tracking-wider py-3 px-4">
                  Date &amp; Time
                </th>
                <th className="text-left text-xs font-medium text-gray-400 uppercase tracking-wider py-3 px-4">
                  Status
                </th>
                <th className="text-left text-xs font-medium text-gray-400 uppercase tracking-wider py-3 px-4">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {todayBookings && todayBookings.length > 0 ? (
                todayBookings.map((booking: Record<string, unknown>) => (
                  <tr
                    key={booking.id as string}
                    className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-4 px-4">
                      <p className="font-medium text-sm text-white">
                        {(booking.contact as Record<string, string>)?.name ?? "Unknown"}
                      </p>
                    </td>
                    <td className="py-4 px-4 text-sm text-gray-400">
                      {(booking.booking_type as Record<string, string>)?.name ?? "Service"}
                    </td>
                    <td className="py-4 px-4 text-sm text-gray-400">
                      {booking.date as string}, {booking.start_time as string}
                    </td>
                    <td className="py-4 px-4">
                      <Badge
                        className={statusColors[booking.status as string] ?? "bg-white/10 text-gray-400"}
                      >
                        {booking.status as string}
                      </Badge>
                    </td>
                    <td className="py-4 px-4">
                      <Link
                        href="/bookings"
                        className="text-sm font-medium text-teal hover:underline"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-gray-500">
                    No recent appointments to display.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alerts + Pending Forms */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Alerts */}
        <div className="glass-card backdrop-blur-xl p-5">
          <h3 className="text-lg font-bold text-white mb-4">Alerts</h3>
          {alerts && alerts.length > 0 ? (
            <div className="space-y-2">
              {alerts.map((alert: Record<string, unknown>) => (
                <Link key={alert.id as string} href={alert.link as string}>
                  <div className="flex items-center gap-3 rounded-xl bg-white/[0.03] border border-white/[0.06] p-3 hover:bg-white/[0.05] transition-colors">
                    <AlertTriangle className="size-4 text-amber-400" />
                    <span className="text-sm text-gray-300">
                      {alert.title as string}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex h-24 items-center justify-center text-gray-500 text-sm">
              No alerts. Everything is running smoothly.
            </div>
          )}
        </div>

        {/* Pending Forms */}
        <div className="glass-card backdrop-blur-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-white">Pending Forms</h3>
            <Link
              href="/forms"
              className="text-sm text-teal hover:underline flex items-center gap-1"
            >
              View all <ArrowRight className="size-3" />
            </Link>
          </div>
          {pendingForms && pendingForms.length > 0 ? (
            <div className="space-y-2">
              {pendingForms.slice(0, 5).map((sub: Record<string, unknown>) => (
                <div
                  key={sub.id as string}
                  className="flex items-center justify-between rounded-xl bg-white/[0.03] border border-white/[0.06] p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      {(sub.template as Record<string, string>)?.name ?? "Form"}
                    </p>
                    <p className="text-xs text-gray-500">
                      {(sub.contact as Record<string, string>)?.name ?? "Unknown contact"}
                    </p>
                  </div>
                  <Badge
                    className={
                      sub.status === "overdue"
                        ? "bg-red-500/20 text-red-400 border-red-500/30"
                        : "bg-amber-500/20 text-amber-400 border-amber-500/30"
                    }
                  >
                    {sub.status as string}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-24 items-center justify-center text-gray-500 text-sm">
              No forms pending.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
