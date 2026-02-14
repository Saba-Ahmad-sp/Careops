"use client";

import { toast } from "sonner";
import { updateOnboardingStep } from "@/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Mail, MessageSquare, Check, ArrowLeft, Loader2 } from "lucide-react";
import { useState } from "react";

interface ChannelsStepProps {
  onNext: () => void;
  onBack: () => void;
}

export function ChannelsStep({ onNext, onBack }: ChannelsStepProps) {
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [loading, setLoading] = useState(false);

  async function handleNext() {
    if (!emailEnabled) {
      toast.error("At least one communication channel is required");
      return;
    }
    setLoading(true);
    const result = await updateOnboardingStep(3);
    if (result.error) {
      toast.error(result.error);
      setLoading(false);
      return;
    }
    toast.success("Communication channels configured!");
    onNext();
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <p className="text-sm text-muted-foreground">
          Connect at least one communication channel to start receiving and
          sending messages.
        </p>

        <button
          type="button"
          onClick={() => setEmailEnabled(!emailEnabled)}
          className={`flex w-full items-center gap-4 rounded-lg border p-4 transition-colors ${
            emailEnabled
              ? "border-primary bg-primary/5"
              : "border-border hover:border-muted-foreground/50"
          }`}
        >
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
            <Mail className="size-5 text-primary" />
          </div>
          <div className="flex-1 text-left">
            <p className="font-medium">Email</p>
            <p className="text-sm text-muted-foreground">
              Send confirmations, reminders, and communicate with leads
            </p>
          </div>
          {emailEnabled && <Check className="size-5 text-primary" />}
        </button>

        <button
          type="button"
          disabled
          className="flex w-full items-center gap-4 rounded-lg border border-border p-4 opacity-50"
        >
          <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
            <MessageSquare className="size-5 text-muted-foreground" />
          </div>
          <div className="flex-1 text-left">
            <p className="font-medium">SMS</p>
            <p className="text-sm text-muted-foreground">
              Coming soon — Send short updates via text message
            </p>
          </div>
        </button>
      </CardContent>
      <CardFooter className="justify-between">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="mr-2 size-4" />
          Back
        </Button>
        <Button onClick={handleNext} disabled={loading}>
          {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
          Next Step
        </Button>
      </CardFooter>
    </Card>
  );
}
