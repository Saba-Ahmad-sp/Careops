"use client";

import { useState } from "react";
import { toast } from "sonner";
import { activateWorkspace } from "@/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  ArrowLeft,
  Loader2,
  Rocket,
  CheckCircle2,
  Mail,
  CalendarDays,
  Clock,
} from "lucide-react";

interface ActivateStepProps {
  onBack: () => void;
}

export function ActivateStep({ onBack }: ActivateStepProps) {
  const [activating, setActivating] = useState(false);

  async function handleActivate() {
    setActivating(true);
    const result = await activateWorkspace();
    if (result?.error) {
      toast.error(result.error);
      setActivating(false);
      return;
    }
    // redirect happens in the server action
  }

  const checklist = [
    { icon: Mail, label: "Communication channel connected", done: true },
    { icon: CalendarDays, label: "At least one booking type created", done: true },
    { icon: Clock, label: "Availability schedule set", done: true },
  ];

  return (
    <Card>
      <CardContent className="space-y-6 pt-6">
        <div className="flex flex-col items-center text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-primary/10">
            <Rocket className="size-8 text-primary" />
          </div>
          <h3 className="mt-4 text-lg font-semibold">
            Ready to go live!
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Your workspace is configured and ready to activate. Once activated,
            your public forms and booking links will go live.
          </p>
        </div>

        <div className="space-y-3">
          {checklist.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-3 rounded-lg border p-3"
            >
              <CheckCircle2 className="size-5 text-green-500" />
              <item.icon className="size-4 text-muted-foreground" />
              <span className="text-sm">{item.label}</span>
            </div>
          ))}
        </div>
      </CardContent>
      <CardFooter className="justify-between">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="mr-2 size-4" />
          Back
        </Button>
        <Button onClick={handleActivate} disabled={activating} size="lg">
          {activating ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <Rocket className="mr-2 size-4" />
          )}
          Activate Workspace
        </Button>
      </CardFooter>
    </Card>
  );
}
