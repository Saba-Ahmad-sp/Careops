"use client";

import { useState } from "react";
import { toast } from "sonner";
import { updateOnboardingStep } from "@/actions/onboarding";
import { inviteStaff } from "@/actions/staff";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Loader2, Plus, Trash2, UserPlus } from "lucide-react";

interface StaffMember {
  email: string;
  full_name: string;
  password: string;
  permissions: {
    inbox: boolean;
    bookings: boolean;
    forms: boolean;
    inventory: boolean;
  };
}

interface StaffStepProps {
  onNext: () => void;
  onBack: () => void;
}

export function StaffStep({ onNext, onBack }: StaffStepProps) {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [saving, setSaving] = useState(false);
  const [newStaff, setNewStaff] = useState<StaffMember>({
    email: "",
    full_name: "",
    password: "",
    permissions: { inbox: true, bookings: true, forms: true, inventory: false },
  });
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});

  function addStaff() {
    const newErrors: typeof errors = {};
    if (!newStaff.full_name.trim()) newErrors.name = "Name is required";
    if (!newStaff.email.trim()) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newStaff.email)) newErrors.email = "Invalid email";
    if (!newStaff.password.trim()) newErrors.password = "Password is required";
    else if (newStaff.password.length < 6) newErrors.password = "Minimum 6 characters";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    if (staff.some((s) => s.email.toLowerCase() === newStaff.email.toLowerCase())) {
      toast.error("This email is already in the invite list");
      return;
    }

    setStaff((prev) => [...prev, newStaff]);
    setNewStaff({
      email: "",
      full_name: "",
      password: "",
      permissions: { inbox: true, bookings: true, forms: true, inventory: false },
    });
    setErrors({});
    toast.success(`${newStaff.full_name} added to invite list`);
  }

  function removeStaff(index: number) {
    setStaff((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleNext() {
    setSaving(true);

    // Actually create staff accounts
    for (const member of staff) {
      const result = await inviteStaff({
        fullName: member.full_name,
        email: member.email,
        password: member.password,
        permissions: member.permissions,
      });

      if (result.error) {
        toast.error(`Failed to invite ${member.full_name}: ${result.error}`);
        setSaving(false);
        return;
      }
    }

    const result = await updateOnboardingStep(8);
    if (result.error) {
      toast.error(result.error);
      setSaving(false);
      return;
    }

    if (staff.length > 0) {
      toast.success(`${staff.length} staff member(s) invited successfully`);
    }
    setSaving(false);
    onNext();
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <p className="text-sm text-muted-foreground">
          Invite staff members to help manage your business. Staff can handle
          communication, bookings, and forms but cannot change system settings.
          You can skip this and invite staff later.
        </p>

        <div className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center gap-2">
            <UserPlus className="size-4" />
            <Label>Invite Staff Member</Label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Input
                placeholder="Full name"
                value={newStaff.full_name}
                onChange={(e) => {
                  setNewStaff((prev) => ({ ...prev, full_name: e.target.value }));
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                className={errors.name ? "border-destructive" : ""}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name}</p>
              )}
            </div>
            <div className="space-y-1">
              <Input
                type="email"
                placeholder="Email address"
                value={newStaff.email}
                onChange={(e) => {
                  setNewStaff((prev) => ({ ...prev, email: e.target.value }));
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                className={errors.email ? "border-destructive" : ""}
              />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email}</p>
              )}
            </div>
          </div>
          <div className="space-y-1">
            <Input
              type="password"
              placeholder="Password (min 6 characters)"
              value={newStaff.password}
              onChange={(e) => {
                setNewStaff((prev) => ({ ...prev, password: e.target.value }));
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              }}
              className={errors.password ? "border-destructive" : ""}
            />
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-4">
            {(
              Object.keys(newStaff.permissions) as Array<
                keyof typeof newStaff.permissions
              >
            ).map((perm) => (
              <div key={perm} className="flex items-center gap-2">
                <Checkbox
                  checked={newStaff.permissions[perm]}
                  onCheckedChange={(checked) =>
                    setNewStaff((prev) => ({
                      ...prev,
                      permissions: {
                        ...prev.permissions,
                        [perm]: !!checked,
                      },
                    }))
                  }
                />
                <span className="text-sm capitalize">{perm}</span>
              </div>
            ))}
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addStaff}>
            <Plus className="mr-2 size-4" />
            Add to List
          </Button>
        </div>

        {staff.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">
              Staff to invite ({staff.length}):
            </p>
            {staff.map((s, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div>
                  <p className="font-medium">{s.full_name}</p>
                  <p className="text-sm text-muted-foreground">{s.email}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeStaff(index)}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
      <CardFooter className="justify-between">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="mr-2 size-4" />
          Back
        </Button>
        <Button onClick={handleNext} disabled={saving}>
          {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
          {staff.length > 0 ? "Invite & Continue" : "Skip & Continue"}
        </Button>
      </CardFooter>
    </Card>
  );
}
