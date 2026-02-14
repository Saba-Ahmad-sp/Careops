"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { contactFormSchema, type ContactFormSetupData } from "@/lib/schemas/onboarding";
import { saveContactForm } from "@/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Loader2 } from "lucide-react";

interface ContactFormStepProps {
  onNext: () => void;
  onBack: () => void;
}

export function ContactFormStep({ onNext, onBack }: ContactFormStepProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormSetupData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      form_name: "Contact Form",
      welcome_message:
        "Thank you for reaching out! We've received your inquiry and will get back to you shortly.",
    },
  });

  async function onSubmit(data: ContactFormSetupData) {
    const result = await saveContactForm(data);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success("Contact form created!");
    onNext();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card>
        <CardContent className="space-y-4 pt-6">
          <p className="text-sm text-muted-foreground">
            Create a public contact form for leads to reach you. When someone
            submits this form, they become a contact and receive an automatic
            welcome message.
          </p>

          <div className="space-y-2">
            <Label htmlFor="form_name">Form Name</Label>
            <Input
              id="form_name"
              placeholder="Contact Form"
              {...register("form_name")}
            />
            {errors.form_name && (
              <p className="text-sm text-destructive">
                {errors.form_name.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="welcome_message">Auto Welcome Message</Label>
            <Textarea
              id="welcome_message"
              rows={3}
              placeholder="Thank you for reaching out..."
              {...register("welcome_message")}
            />
            {errors.welcome_message && (
              <p className="text-sm text-destructive">
                {errors.welcome_message.message}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              This message is automatically sent when someone submits the form.
            </p>
          </div>

          <div className="rounded-lg border bg-muted/50 p-4">
            <p className="text-sm font-medium mb-2">Default form fields:</p>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>- Full Name (required)</li>
              <li>- Email (required)</li>
              <li>- Phone (optional)</li>
              <li>- Message (optional)</li>
            </ul>
          </div>
        </CardContent>
        <CardFooter className="justify-between">
          <Button type="button" variant="ghost" onClick={onBack}>
            <ArrowLeft className="mr-2 size-4" />
            Back
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
            Next Step
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
