import { queryOptions } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";

export const conversationQueries = {
  all: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["conversations"],
      queryFn: async () => {
        const { data, error } = await client
          .from("conversations")
          .select("*, contact:contacts(*)")
          .order("last_message_at", { ascending: false });
        if (error) throw error;
        return data;
      },
    }),

  detail: (client: SupabaseClient, id: string) =>
    queryOptions({
      queryKey: ["conversations", id],
      queryFn: async () => {
        const { data, error } = await client
          .from("conversations")
          .select("*, contact:contacts(*)")
          .eq("id", id)
          .single();
        if (error) throw error;
        return data;
      },
    }),

  messages: (client: SupabaseClient, conversationId: string) =>
    queryOptions({
      queryKey: ["conversations", conversationId, "messages"],
      queryFn: async () => {
        const { data, error } = await client
          .from("messages")
          .select("*")
          .eq("conversation_id", conversationId)
          .order("created_at", { ascending: true });
        if (error) throw error;
        return data;
      },
      staleTime: 10_000,
    }),

  unreadCount: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["conversations", "unread"],
      queryFn: async () => {
        const { count, error } = await client
          .from("conversations")
          .select("*", { count: "exact", head: true })
          .eq("status", "open");
        if (error) throw error;
        return count ?? 0;
      },
      staleTime: 15_000,
    }),
};
