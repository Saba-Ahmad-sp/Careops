"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { ONBOARDING_STEPS } from "@/lib/constants";
import { WorkspaceStep } from "./steps/workspace-step";
import { ChannelsStep } from "./steps/channels-step";
import { ContactFormStep } from "./steps/contact-form-step";
import { BookingsStep } from "./steps/bookings-step";
import { FormsStep } from "./steps/forms-step";
import { InventoryStep } from "./steps/inventory-step";
import { StaffStep } from "./steps/staff-step";
import { ActivateStep } from "./steps/activate-step";

interface OnboardingWizardProps {
  initialStep: number;
  workspaceId?: string;
}

export function OnboardingWizard({
  initialStep,
  workspaceId,
}: OnboardingWizardProps) {
  const [currentStep, setCurrentStep] = useState(initialStep);

  const goNext = () => setCurrentStep((s) => Math.min(s + 1, 8));
  const goBack = () => setCurrentStep((s) => Math.max(s - 1, 1));

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <WorkspaceStep onNext={goNext} />;
      case 2:
        return <ChannelsStep onNext={goNext} onBack={goBack} />;
      case 3:
        return <ContactFormStep onNext={goNext} onBack={goBack} />;
      case 4:
        return <BookingsStep onNext={goNext} onBack={goBack} />;
      case 5:
        return <FormsStep onNext={goNext} onBack={goBack} />;
      case 6:
        return <InventoryStep onNext={goNext} onBack={goBack} />;
      case 7:
        return <StaffStep onNext={goNext} onBack={goBack} />;
      case 8:
        return <ActivateStep onBack={goBack} />;
      default:
        return <WorkspaceStep onNext={goNext} />;
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      {/* Stepper */}
      <div className="flex items-center justify-center">
        <div className="flex items-center gap-1">
          {ONBOARDING_STEPS.map((step, index) => {
            const stepNum = index + 1;
            const isCompleted = stepNum < currentStep;
            const isCurrent = stepNum === currentStep;

            return (
              <div key={step.step} className="flex items-center">
                <button
                  onClick={() => {
                    if (stepNum < currentStep) setCurrentStep(stepNum);
                  }}
                  disabled={stepNum > currentStep}
                  className={cn(
                    "flex size-9 items-center justify-center rounded-full text-sm font-medium transition-colors",
                    isCompleted &&
                      "bg-primary text-primary-foreground cursor-pointer",
                    isCurrent && "bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-background",
                    !isCompleted &&
                      !isCurrent &&
                      "bg-muted text-muted-foreground cursor-not-allowed"
                  )}
                >
                  {isCompleted ? <Check className="size-4" /> : stepNum}
                </button>
                {index < ONBOARDING_STEPS.length - 1 && (
                  <div
                    className={cn(
                      "h-0.5 w-6 sm:w-10",
                      stepNum < currentStep ? "bg-primary" : "bg-muted"
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Step title */}
      <div className="text-center">
        <h2 className="text-2xl font-bold">
          {ONBOARDING_STEPS[currentStep - 1]?.title}
        </h2>
        <p className="mt-1 text-muted-foreground">
          {ONBOARDING_STEPS[currentStep - 1]?.description}
        </p>
      </div>

      {/* Step content */}
      {renderStep()}
    </div>
  );
}
