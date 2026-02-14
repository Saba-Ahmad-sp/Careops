import { queryOptions } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";

export const inventoryQueries = {
  all: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["inventory"],
      queryFn: async () => {
        const { data, error } = await client
          .from("inventory_items")
          .select("*")
          .order("name");
        if (error) throw error;
        return data;
      },
    }),

  lowStock: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["inventory", "low_stock"],
      queryFn: async () => {
        const { data, error } = await client.rpc("get_low_stock_items");
        // Fallback if RPC doesn't exist
        if (error) {
          const { data: items, error: fallbackError } = await client
            .from("inventory_items")
            .select("*")
            .order("name");
          if (fallbackError) throw fallbackError;
          return (items ?? []).filter(
            (item: { quantity: number; low_threshold: number }) =>
              item.quantity <= item.low_threshold
          );
        }
        return data;
      },
      staleTime: 60_000,
    }),
};
