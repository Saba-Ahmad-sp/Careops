import { queryOptions } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";

export const dashboardQueries = {
  stats: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["dashboard", "stats"],
      queryFn: async () => {
        const today = new Date().toISOString().split("T")[0];
        const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();

        const [
          todayBookingsRes,
          upcomingRes,
          completedRes,
          noShowRes,
          leadsRes,
          formsRes,
          inventoryRes,
          openConvsRes,
        ] = await Promise.all([
          client
            .from("bookings")
            .select("*", { count: "exact", head: true })
            .eq("date", today),
          client
            .from("bookings")
            .select("*", { count: "exact", head: true })
            .gte("date", today)
            .eq("status", "confirmed"),
          client
            .from("bookings")
            .select("*", { count: "exact", head: true })
            .gte("date", weekAgo)
            .eq("status", "completed"),
          client
            .from("bookings")
            .select("*", { count: "exact", head: true })
            .gte("date", weekAgo)
            .eq("status", "no_show"),
          client
            .from("contacts")
            .select("*", { count: "exact", head: true })
            .gte("created_at", weekAgo),
          client
            .from("form_submissions")
            .select("*", { count: "exact", head: true })
            .in("status", ["pending", "overdue"]),
          client.from("inventory_items").select("quantity, low_threshold"),
          client
            .from("conversations")
            .select("*", { count: "exact", head: true })
            .eq("status", "open"),
        ]);

        const lowStockCount =
          inventoryRes.data?.filter(
            (item: { quantity: number; low_threshold: number }) =>
              item.quantity <= item.low_threshold
          ).length ?? 0;

        return {
          todayBookings: todayBookingsRes.count ?? 0,
          upcomingBookings: upcomingRes.count ?? 0,
          completedBookings: completedRes.count ?? 0,
          noShowCount: noShowRes.count ?? 0,
          newLeads: leadsRes.count ?? 0,
          pendingForms: formsRes.count ?? 0,
          lowStockItems: lowStockCount,
          openConversations: openConvsRes.count ?? 0,
        };
      },
      staleTime: 30_000,
      refetchInterval: 60_000,
    }),

  alerts: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["dashboard", "alerts"],
      queryFn: async () => {
        const { data, error } = await client
          .from("alerts")
          .select("*")
          .eq("is_read", false)
          .order("created_at", { ascending: false })
          .limit(10);
        if (error) throw error;
        return data;
      },
      staleTime: 15_000,
      refetchInterval: 30_000,
    }),
};
