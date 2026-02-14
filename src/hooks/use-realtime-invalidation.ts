"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSupabase } from "@/hooks/use-supabase";

export function useRealtimeInvalidation(
  table: string,
  queryKey: string[]
) {
  const queryClient = useQueryClient();
  const supabase = useSupabase();

  useEffect(() => {
    const channel = supabase
      .channel(`${table}-changes`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        () => {
          queryClient.invalidateQueries({ queryKey });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, queryClient, table, JSON.stringify(queryKey)]);
}
