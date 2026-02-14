import { queryOptions } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";

export const bookingQueries = {
  all: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["bookings"],
      queryFn: async () => {
        const { data, error } = await client
          .from("bookings")
          .select("*, contact:contacts(*), booking_type:booking_types(*)")
          .order("date", { ascending: true })
          .order("start_time", { ascending: true });
        if (error) throw error;
        return data;
      },
    }),

  today: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["bookings", "today"],
      queryFn: async () => {
        const today = new Date().toISOString().split("T")[0];
        const { data, error } = await client
          .from("bookings")
          .select("*, contact:contacts(*), booking_type:booking_types(*)")
          .eq("date", today)
          .order("start_time", { ascending: true });
        if (error) throw error;
        return data;
      },
      staleTime: 30_000,
    }),

  upcoming: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["bookings", "upcoming"],
      queryFn: async () => {
        const today = new Date().toISOString().split("T")[0];
        const { data, error } = await client
          .from("bookings")
          .select("*, contact:contacts(*), booking_type:booking_types(*)")
          .gte("date", today)
          .eq("status", "confirmed")
          .order("date", { ascending: true })
          .order("start_time", { ascending: true })
          .limit(10);
        if (error) throw error;
        return data;
      },
    }),

  detail: (client: SupabaseClient, id: string) =>
    queryOptions({
      queryKey: ["bookings", id],
      queryFn: async () => {
        const { data, error } = await client
          .from("bookings")
          .select("*, contact:contacts(*), booking_type:booking_types(*)")
          .eq("id", id)
          .single();
        if (error) throw error;
        return data;
      },
    }),

  types: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["booking_types"],
      queryFn: async () => {
        const { data, error } = await client
          .from("booking_types")
          .select("*")
          .eq("is_active", true)
          .order("name");
        if (error) throw error;
        return data;
      },
      staleTime: 5 * 60_000,
    }),

  availability: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["availability"],
      queryFn: async () => {
        const { data, error } = await client
          .from("availability")
          .select("*")
          .order("day_of_week")
          .order("start_time");
        if (error) throw error;
        return data;
      },
      staleTime: 5 * 60_000,
    }),
};
