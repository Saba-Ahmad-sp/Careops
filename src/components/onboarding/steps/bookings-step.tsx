"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { bookingTypeSchema, type BookingTypeData } from "@/lib/schemas/onboarding";
import { saveBookingTypes, saveAvailability } from "@/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Loader2, Plus, Trash2, Clock, Check } from "lucide-react";
import { DAYS_OF_WEEK } from "@/lib/constants";

interface BookingsStepProps {
  onNext: () => void;
  onBack: () => void;
}

export function BookingsStep({ onNext, onBack }: BookingsStepProps) {
  const [bookingTypes, setBookingTypes] = useState<BookingTypeData[]>([]);
  const [availability, setAvailability] = useState<
    { day_of_week: number; start_time: string; end_time: string }[]
  >([
    { day_of_week: 1, start_time: "09:00", end_time: "17:00" },
    { day_of_week: 2, start_time: "09:00", end_time: "17:00" },
    { day_of_week: 3, start_time: "09:00", end_time: "17:00" },
    { day_of_week: 4, start_time: "09:00", end_time: "17:00" },
    { day_of_week: 5, start_time: "09:00", end_time: "17:00" },
  ]);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BookingTypeData>({
    resolver: zodResolver(bookingTypeSchema),
    defaultValues: { name: "", duration_minutes: 30, location: "", description: "" },
  });

  function addBookingType(data: BookingTypeData) {
    data.duration_minutes = Number(data.duration_minutes);
    setBookingTypes((prev) => [...prev, data]);
    reset();
    toast.success(`"${data.name}" added`);
  }

  function removeBookingType(index: number) {
    setBookingTypes((prev) => prev.filter((_, i) => i !== index));
  }

  function toggleDay(dayIndex: number) {
    const exists = availability.find((a) => a.day_of_week === dayIndex);
    if (exists) {
      setAvailability((prev) => prev.filter((a) => a.day_of_week !== dayIndex));
    } else {
      setAvailability((prev) => [
        ...prev,
        { day_of_week: dayIndex, start_time: "09:00", end_time: "17:00" },
      ]);
    }
  }

  function updateTime(
    dayIndex: number,
    field: "start_time" | "end_time",
    value: string
  ) {
    setAvailability((prev) =>
      prev.map((a) =>
        a.day_of_week === dayIndex ? { ...a, [field]: value } : a
      )
    );
  }

  async function handleSave() {
    if (bookingTypes.length === 0) {
      toast.error("Add at least one service/booking type");
      return;
    }
    if (availability.length === 0) {
      toast.error("Set at least one day of availability");
      return;
    }

    setSaving(true);

    const btResult = await saveBookingTypes(bookingTypes);
    if (btResult.error) {
      toast.error(btResult.error);
      setSaving(false);
      return;
    }

    const avResult = await saveAvailability(availability);
    if (avResult.error) {
      toast.error(avResult.error);
      setSaving(false);
      return;
    }

    toast.success("Booking types and availability saved!");
    setSaving(false);
    onNext();
  }

  return (
    <div className="space-y-6">
      {/* Add booking type form */}
      <Card>
        <CardContent className="space-y-4 pt-6">
          <p className="text-sm font-medium">Add Service / Booking Type</p>
          <form
            onSubmit={handleSubmit(addBookingType)}
            className="space-y-3"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="bt-name">Service Name</Label>
                <Input
                  id="bt-name"
                  placeholder="Initial Consultation"
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="bt-duration">Duration (minutes)</Label>
                <Input
                  id="bt-duration"
                  type="number"
                  placeholder="30"
                  {...register("duration_minutes")}
                />
                {errors.duration_minutes && (
                  <p className="text-xs text-destructive">
                    {errors.duration_minutes.message}
                  </p>
                )}
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="bt-location">Location (in-person address)</Label>
              <Input
                id="bt-location"
                placeholder="123 Main Street, Suite 4"
                {...register("location")}
              />
              {errors.location && (
                <p className="text-xs text-destructive">{errors.location.message}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label htmlFor="bt-desc">Description (optional)</Label>
              <Textarea
                id="bt-desc"
                rows={2}
                placeholder="Brief description of this service..."
                {...register("description")}
              />
            </div>
            <Button type="submit" variant="outline" size="sm">
              <Plus className="mr-2 size-4" />
              Add Service
            </Button>
          </form>

          {/* List of added types */}
          {bookingTypes.length > 0 && (
            <div className="space-y-2 pt-2">
              <p className="text-sm font-medium text-muted-foreground">
                Added services:
              </p>
              {bookingTypes.map((bt, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div>
                    <p className="font-medium">{bt.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {bt.duration_minutes} min — {bt.location}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeBookingType(i)}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Availability */}
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex items-center gap-2">
            <Clock className="size-4" />
            <p className="text-sm font-medium">Weekly Availability</p>
          </div>
          <div className="space-y-2">
            {DAYS_OF_WEEK.map((day, index) => {
              const slot = availability.find((a) => a.day_of_week === index);
              return (
                <div
                  key={day}
                  className="flex items-center gap-3 rounded-lg border p-3"
                >
                  <button
                    type="button"
                    onClick={() => toggleDay(index)}
                    className={`size-5 rounded border transition-colors ${
                      slot
                        ? "bg-primary border-primary"
                        : "bg-background border-input"
                    }`}
                  >
                    {slot && <Check className="size-4 text-primary-foreground mx-auto" />}
                  </button>
                  <span className="w-24 text-sm font-medium">{day}</span>
                  {slot ? (
                    <div className="flex items-center gap-2">
                      <Input
                        type="time"
                        value={slot.start_time}
                        onChange={(e) =>
                          updateTime(index, "start_time", e.target.value)
                        }
                        className="w-28"
                      />
                      <span className="text-muted-foreground">to</span>
                      <Input
                        type="time"
                        value={slot.end_time}
                        onChange={(e) =>
                          updateTime(index, "end_time", e.target.value)
                        }
                        className="w-28"
                      />
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      Unavailable
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
        <CardFooter className="justify-between">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="mr-2 size-4" />
            Back
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
            Next Step
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
