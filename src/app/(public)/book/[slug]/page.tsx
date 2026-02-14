"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { createPublicBooking } from "@/actions/bookings";
import { cn } from "@/lib/utils";
import {
  Loader2,
  CheckCircle2,
  MapPin,
  Clock,
  CalendarDays,
  Download,
} from "lucide-react";

interface BookingType {
  id: string;
  name: string;
  duration_minutes: number;
  location: string | null;
  description: string | null;
}

interface AvailabilitySlot {
  day_of_week: number;
  start_time: string;
  end_time: string;
}

const detailsSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Please enter a valid email"),
  phone: z.string().optional(),
});

type DetailsFormData = z.infer<typeof detailsSchema>;

export default function PublicBookingPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [workspace, setWorkspace] = useState<{
    id: string;
    name: string;
    address: string | null;
  } | null>(null);
  const [bookingTypes, setBookingTypes] = useState<BookingType[]>([]);
  const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);

  // Booking flow state
  const [selectedType, setSelectedType] = useState<BookingType | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [bookingId, setBookingId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DetailsFormData>({
    resolver: zodResolver(detailsSchema),
    defaultValues: { name: "", email: "", phone: "" },
  });

  useEffect(() => {
    async function load() {
      const supabase = getSupabaseBrowserClient();

      const { data: ws } = await supabase
        .from("workspaces")
        .select("id, name, address")
        .eq("slug", slug)
        .eq("is_active", true)
        .single();

      if (!ws) {
        setLoading(false);
        return;
      }
      setWorkspace(ws);

      const [btRes, avRes] = await Promise.all([
        supabase
          .from("booking_types")
          .select("*")
          .eq("workspace_id", ws.id)
          .eq("is_active", true),
        supabase
          .from("availability")
          .select("*")
          .eq("workspace_id", ws.id),
      ]);

      setBookingTypes(btRes.data ?? []);
      setAvailability(avRes.data ?? []);
      setLoading(false);
    }
    load();
  }, [slug]);

  // Generate available time slots for selected date
  const timeSlots = useMemo(() => {
    if (!selectedDate || !selectedType) return [];

    const date = new Date(selectedDate);
    const dayOfWeek = date.getDay();
    const daySlots = availability.filter((a) => a.day_of_week === dayOfWeek);

    const slots: string[] = [];
    daySlots.forEach((slot) => {
      const [startH, startM] = slot.start_time.split(":").map(Number);
      const [endH, endM] = slot.end_time.split(":").map(Number);
      const startMinutes = startH * 60 + startM;
      const endMinutes = endH * 60 + endM;

      for (
        let t = startMinutes;
        t + selectedType.duration_minutes <= endMinutes;
        t += 30
      ) {
        const h = Math.floor(t / 60);
        const m = t % 60;
        slots.push(`${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`);
      }
    });

    return slots;
  }, [selectedDate, selectedType, availability]);

  async function onSubmit(data: DetailsFormData) {
    if (!workspace || !selectedType || !selectedDate || !selectedTime) return;

    const [h, m] = selectedTime.split(":").map(Number);
    const endMinutes = h * 60 + m + selectedType.duration_minutes;
    const endH = Math.floor(endMinutes / 60);
    const endM = endMinutes % 60;
    const endTime = `${endH.toString().padStart(2, "0")}:${endM.toString().padStart(2, "0")}`;

    const result = await createPublicBooking({
      workspace_id: workspace.id,
      booking_type_id: selectedType.id,
      name: data.name,
      email: data.email,
      phone: data.phone,
      date: selectedDate,
      start_time: selectedTime,
      end_time: endTime,
    });

    if (result.error) {
      toast.error(result.error);
      return;
    }

    if (result.bookingId) setBookingId(result.bookingId);
    setSubmitted(true);
  }

  const inputClass = (hasError: boolean) =>
    cn(
      "flex h-11 w-full rounded-lg border bg-zinc-900/80 px-4 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors focus:ring-2 focus:ring-white/20",
      hasError
        ? "border-red-500/70 focus:ring-red-500/30"
        : "border-zinc-800 hover:border-zinc-700"
    );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-8 animate-spin text-zinc-500" />
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="text-center">
        <p className="text-zinc-400">Business not found or not active.</p>
      </div>
    );
  }

  if (submitted) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001";
    return (
      <div className="text-center space-y-4">
        <CheckCircle2 className="mx-auto size-16 text-green-500" />
        <h2 className="text-2xl font-bold text-white">Booking Confirmed!</h2>
        <p className="text-zinc-400">
          Your appointment with {workspace.name} has been confirmed for{" "}
          {selectedDate} at {selectedTime}.
        </p>
        {selectedType?.location && (
          <div className="flex items-center justify-center gap-2 text-sm text-zinc-400">
            <MapPin className="size-4" />
            {selectedType.location}
          </div>
        )}
        {bookingId && (
          <a
            href={`${appUrl}/api/calendar/${bookingId}`}
            download="appointment.ics"
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800/80 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700"
          >
            <Download className="size-4" />
            Add to Calendar
          </a>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-white font-bold text-lg text-black">
          {workspace.name.charAt(0).toUpperCase()}
        </div>
        <h1 className="text-2xl font-bold text-white flex items-center justify-center gap-2">
          <CalendarDays className="size-6" />
          {workspace.name}
        </h1>
        <p className="mt-1 text-sm text-zinc-400">Book an appointment</p>
      </div>

      <div className="space-y-6">
        {/* Step 1: Select service */}
        <div className="space-y-3">
          <label className="text-sm font-medium text-zinc-300">Select a service</label>
          <div className="grid gap-2">
            {bookingTypes.map((bt) => (
              <button
                key={bt.id}
                type="button"
                onClick={() => {
                  setSelectedType(bt);
                  setSelectedTime("");
                }}
                className={cn(
                  "flex items-center justify-between rounded-lg border p-3 text-left transition-colors",
                  selectedType?.id === bt.id
                    ? "border-white/40 bg-white/10"
                    : "border-zinc-800 hover:border-zinc-700 bg-zinc-900/80"
                )}
              >
                <div>
                  <p className="font-medium text-white">{bt.name}</p>
                  {bt.description && (
                    <p className="text-sm text-zinc-400">{bt.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-1 rounded-md bg-zinc-800 px-2 py-1 text-xs text-zinc-300">
                  <Clock className="size-3" />
                  {bt.duration_minutes} min
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Select date */}
        {selectedType && (
          <div className="space-y-1.5">
            <label htmlFor="date" className="text-sm font-medium text-zinc-300">
              Pick a date
            </label>
            <input
              id="date"
              type="date"
              value={selectedDate}
              min={new Date().toISOString().split("T")[0]}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setSelectedTime("");
              }}
              className={inputClass(false)}
            />
          </div>
        )}

        {/* Step 3: Select time */}
        {selectedDate && timeSlots.length > 0 && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-zinc-300">Available times</label>
            <div className="flex flex-wrap gap-2">
              {timeSlots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setSelectedTime(slot)}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-sm transition-colors",
                    selectedTime === slot
                      ? "border-white/40 bg-white text-black font-medium"
                      : "border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:border-zinc-700"
                  )}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>
        )}

        {selectedDate && timeSlots.length === 0 && (
          <p className="text-sm text-zinc-400">
            No available slots for this date. Try another day.
          </p>
        )}

        {/* Step 4: Contact details */}
        {selectedTime && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-lg border border-zinc-800 p-4">
            <label className="text-sm font-medium text-zinc-300">Your details</label>

            <div className="space-y-1.5">
              <label htmlFor="name" className="text-sm font-medium text-zinc-300">
                Full Name <span className="text-red-400">*</span>
              </label>
              <input
                id="name"
                placeholder="John Doe"
                className={inputClass(!!errors.name)}
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs text-red-400">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium text-zinc-300">
                Email <span className="text-red-400">*</span>
              </label>
              <input
                id="email"
                type="email"
                placeholder="john@example.com"
                className={inputClass(!!errors.email)}
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-red-400">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="phone" className="text-sm font-medium text-zinc-300">
                Phone
              </label>
              <input
                id="phone"
                placeholder="+1 (555) 000-0000"
                className={inputClass(false)}
                {...register("phone")}
              />
            </div>

            {selectedType?.location && (
              <div className="flex items-center gap-2 rounded-md bg-zinc-800/50 p-2 text-sm text-zinc-300">
                <MapPin className="size-4 text-zinc-400" />
                <span>{selectedType.location}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-11 w-full items-center justify-center rounded-lg bg-white font-medium text-sm text-black transition-colors hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <CalendarDays className="mr-2 size-4" />
              )}
              Confirm Booking
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
