import { queryOptions } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";

export const contactQueries = {
  all: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["contacts"],
      queryFn: async () => {
        const { data, error } = await client
          .from("contacts")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) throw error;
        return data;
      },
    }),

  detail: (client: SupabaseClient, id: string) =>
    queryOptions({
      queryKey: ["contacts", id],
      queryFn: async () => {
        const { data, error } = await client
          .from("contacts")
          .select("*")
          .eq("id", id)
          .single();
        if (error) throw error;
        return data;
      },
    }),

  recent: (client: SupabaseClient, limit = 5) =>
    queryOptions({
      queryKey: ["contacts", "recent", limit],
      queryFn: async () => {
        const { data, error } = await client
          .from("contacts")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(limit);
        if (error) throw error;
        return data;
      },
      staleTime: 30_000,
    }),

  count: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["contacts", "count"],
      queryFn: async () => {
        const { count, error } = await client
          .from("contacts")
          .select("*", { count: "exact", head: true });
        if (error) throw error;
        return count ?? 0;
      },
    }),
};
