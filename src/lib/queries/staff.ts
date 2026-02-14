import { queryOptions } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";

export const staffQueries = {
  all: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["staff"],
      queryFn: async () => {
        const { data, error } = await client
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: true });
        if (error) throw error;
        return data;
      },
      staleTime: 5 * 60_000,
    }),
};
