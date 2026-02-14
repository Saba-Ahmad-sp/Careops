"use client";

import { useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSupabase } from "@/hooks/use-supabase";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { bookingQueries } from "@/lib/queries/bookings";
import { updateBookingStatus } from "@/actions/bookings";
import type { Booking } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CalendarDays,
  MoreHorizontal,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

function formatDate(dateStr: string) {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function formatTime(timeStr: string) {
  const [h, m] = timeStr.split(":");
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const display = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${display}:${m} ${ampm}`;
}

function statusBadge(status: Booking["status"]) {
  switch (status) {
    case "confirmed":
      return (
        <Badge className="bg-teal/20 text-teal border border-teal/30">
          Confirmed
        </Badge>
      );
    case "completed":
      return (
        <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">
          Completed
        </Badge>
      );
    case "no_show":
      return (
        <Badge className="bg-red-500/20 text-red-400 border border-red-500/30">
          No Show
        </Badge>
      );
    case "cancelled":
      return (
        <Badge className="bg-gray-500/20 text-gray-400 border border-gray-500/30">
          Cancelled
        </Badge>
      );
  }
}

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

export default function BookingsPage() {
  const supabase = useSupabase();
  const queryClient = useQueryClient();

  const { data: bookings, isLoading } = useQuery(bookingQueries.all(supabase));

  useRealtimeInvalidation("bookings", ["bookings"]);

  const statusMutation = useMutation({
    mutationFn: async ({
      bookingId,
      status,
    }: {
      bookingId: string;
      status: Booking["status"];
    }) => {
      const result = await updateBookingStatus(bookingId, status);
      if ("error" in result && result.error) throw new Error(result.error);
      return result;
    },
    onMutate: async ({ bookingId, status }) => {
      await queryClient.cancelQueries({ queryKey: ["bookings"] });
      const previous = queryClient.getQueryData<Booking[]>(["bookings"]);

      queryClient.setQueryData<Booking[]>(["bookings"], (old) =>
        old?.map((b) => (b.id === bookingId ? { ...b, status } : b))
      );

      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["bookings"], context.previous);
      }
      toast.error("Failed to update booking status");
    },
    onSuccess: () => {
      toast.success("Booking status updated");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
  });

  const today = todayISO();

  const { all, todayBookings, upcoming } = useMemo(() => {
    if (!bookings) return { all: [], todayBookings: [], upcoming: [] };
    const allBookings = bookings as Booking[];
    return {
      all: allBookings,
      todayBookings: allBookings.filter((b) => b.date === today),
      upcoming: allBookings.filter(
        (b) => b.date >= today && b.status === "confirmed"
      ),
    };
  }, [bookings, today]);

  function renderTable(rows: Booking[]) {
    if (rows.length === 0) {
      return (
        <Card>
          <CardContent className="flex h-48 items-center justify-center">
            <div className="text-center">
              <CalendarDays className="mx-auto size-10 text-muted-foreground/50" />
              <p className="mt-3 text-sm text-muted-foreground">
                No bookings to show.
              </p>
            </div>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Service</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[70px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((booking) => (
                <TableRow key={booking.id}>
                  <TableCell className="font-medium">
                    {formatDate(booking.date)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatTime(booking.start_time)} &ndash;{" "}
                    {formatTime(booking.end_time)}
                  </TableCell>
                  <TableCell>
                    {booking.contact?.name ?? "Unknown"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {booking.booking_type?.name ?? "\u2014"}
                  </TableCell>
                  <TableCell>{statusBadge(booking.status)}</TableCell>
                  <TableCell>
                    {booking.status === "confirmed" && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8">
                            <MoreHorizontal className="size-4" />
                            <span className="sr-only">Actions</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() =>
                              statusMutation.mutate({
                                bookingId: booking.id,
                                status: "completed",
                              })
                            }
                          >
                            <CheckCircle2 className="size-4 text-green-600" />
                            Mark Complete
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              statusMutation.mutate({
                                bookingId: booking.id,
                                status: "no_show",
                              })
                            }
                          >
                            <AlertCircle className="size-4 text-red-600" />
                            Mark No Show
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() =>
                              statusMutation.mutate({
                                bookingId: booking.id,
                                status: "cancelled",
                              })
                            }
                          >
                            <XCircle className="size-4" />
                            Cancel
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    );
  }

  const completedCount = all.filter((b) => b.status === "completed").length;
  const pendingCount = all.filter((b) => b.status === "confirmed").length;

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      {!isLoading && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="glass-card backdrop-blur-xl p-5 space-y-2">
            <div className="flex items-center gap-2">
              <CalendarDays className="size-4 text-teal" />
              <p className="text-sm text-gray-400">Appointments Today</p>
            </div>
            <p className="text-3xl font-bold text-white">{todayBookings.length}</p>
            <p className="text-xs text-teal">+2 new</p>
          </div>
          <div className="glass-card backdrop-blur-xl p-5 space-y-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 text-amber-400" />
              <p className="text-sm text-gray-400">Pending Confirmation</p>
            </div>
            <p className="text-3xl font-bold text-white">{pendingCount}</p>
            <p className="text-xs text-gray-500">Needs action</p>
          </div>
          <div className="glass-card backdrop-blur-xl p-5 space-y-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-green-400" />
              <p className="text-sm text-gray-400">Completed (Week)</p>
            </div>
            <p className="text-3xl font-bold text-white">{completedCount}</p>
            <p className="text-xs text-teal">+12% vs last week</p>
          </div>
        </div>
      )}

      {/* Loading state */}
      {isLoading && (
        <Card>
          <CardContent className="p-0">
            <div className="space-y-4 p-6">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-8 w-8 rounded" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabbed content */}
      {!isLoading && (
        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">
              All ({all.length})
            </TabsTrigger>
            <TabsTrigger value="today">
              Today ({todayBookings.length})
            </TabsTrigger>
            <TabsTrigger value="upcoming">
              Upcoming ({upcoming.length})
            </TabsTrigger>
          </TabsList>
          <TabsContent value="all">{renderTable(all)}</TabsContent>
          <TabsContent value="today">{renderTable(todayBookings)}</TabsContent>
          <TabsContent value="upcoming">{renderTable(upcoming)}</TabsContent>
        </Tabs>
      )}
    </div>
  );
}
