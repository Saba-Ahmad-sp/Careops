"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { workspaceSchema, type WorkspaceFormData } from "@/lib/schemas/onboarding";
import { createWorkspace } from "@/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

interface WorkspaceStepProps {
  onNext: () => void;
}

export function WorkspaceStep({ onNext }: WorkspaceStepProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<WorkspaceFormData>({
    resolver: zodResolver(workspaceSchema),
    defaultValues: {
      name: "",
      slug: "",
      address: "",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      contact_email: "",
    },
  });

  const nameValue = watch("name");

  const generateSlug = () => {
    const slug = nameValue
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    setValue("slug", slug);
  };

  async function onSubmit(data: WorkspaceFormData) {
    const result = await createWorkspace(data);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success("Workspace created!");
    onNext();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-2">
            <Label htmlFor="name">Business Name</Label>
            <Input
              id="name"
              placeholder="Smith's Clinic"
              {...register("name")}
              onBlur={generateSlug}
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="slug">Booking URL Slug</Label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                /book/
              </span>
              <Input id="slug" placeholder="smiths-clinic" {...register("slug")} />
            </div>
            {errors.slug && (
              <p className="text-sm text-destructive">{errors.slug.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Business Address</Label>
            <Input
              id="address"
              placeholder="123 Main Street, Suite 4, City"
              {...register("address")}
            />
            {errors.address && (
              <p className="text-sm text-destructive">
                {errors.address.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="timezone">Time Zone</Label>
            <Input
              id="timezone"
              {...register("timezone")}
              readOnly
              className="bg-muted"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="contact_email">Contact Email</Label>
            <Input
              id="contact_email"
              type="email"
              placeholder="hello@smithsclinic.com"
              {...register("contact_email")}
            />
            {errors.contact_email && (
              <p className="text-sm text-destructive">
                {errors.contact_email.message}
              </p>
            )}
          </div>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
            Next Step
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
