import { queryOptions } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";

export const formQueries = {
  templates: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["form_templates"],
      queryFn: async () => {
        const { data, error } = await client
          .from("form_templates")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) throw error;
        return data;
      },
      staleTime: 5 * 60_000,
    }),

  submissions: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["form_submissions"],
      queryFn: async () => {
        const { data, error } = await client
          .from("form_submissions")
          .select("*, template:form_templates(*), contact:contacts(*)")
          .order("created_at", { ascending: false });
        if (error) throw error;
        return data;
      },
    }),

  pendingSubmissions: (client: SupabaseClient) =>
    queryOptions({
      queryKey: ["form_submissions", "pending"],
      queryFn: async () => {
        const { data, error } = await client
          .from("form_submissions")
          .select("*, template:form_templates(*), contact:contacts(*)")
          .in("status", ["pending", "overdue"])
          .order("created_at", { ascending: false });
        if (error) throw error;
        return data;
      },
      staleTime: 30_000,
    }),

  byToken: (client: SupabaseClient, token: string) =>
    queryOptions({
      queryKey: ["form_submissions", "token", token],
      queryFn: async () => {
        const { data, error } = await client
          .from("form_submissions")
          .select("*, template:form_templates(*)")
          .eq("token", token)
          .single();
        if (error) throw error;
        return data;
      },
    }),
};
