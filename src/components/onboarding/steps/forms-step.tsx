"use client";

import { useState } from "react";
import { toast } from "sonner";
import { saveIntakeForm, updateOnboardingStep } from "@/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Loader2, Plus, Trash2, GripVertical } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

interface FormField {
  label: string;
  type: "text" | "email" | "phone" | "textarea" | "select" | "checkbox" | "file";
  required: boolean;
}

interface FormsStepProps {
  onNext: () => void;
  onBack: () => void;
}

export function FormsStep({ onNext, onBack }: FormsStepProps) {
  const [formName, setFormName] = useState("Patient Intake Form");
  const [fields, setFields] = useState<FormField[]>([
    { label: "Medical History", type: "textarea", required: true },
    { label: "Current Medications", type: "textarea", required: false },
    { label: "Allergies", type: "text", required: true },
  ]);
  const [saving, setSaving] = useState(false);

  function addField() {
    setFields((prev) => [
      ...prev,
      { label: "", type: "text", required: false },
    ]);
  }

  function removeField(index: number) {
    setFields((prev) => prev.filter((_, i) => i !== index));
  }

  function updateField(index: number, updates: Partial<FormField>) {
    setFields((prev) =>
      prev.map((f, i) => (i === index ? { ...f, ...updates } : f))
    );
  }

  async function handleSave() {
    if (fields.length === 0) {
      toast.error("Add at least one field");
      return;
    }

    const emptyLabels = fields.some((f) => !f.label.trim());
    if (emptyLabels) {
      toast.error("All fields must have a label");
      return;
    }

    setSaving(true);
    const result = await saveIntakeForm({
      form_name: formName,
      fields,
    });

    if (result.error) {
      toast.error(result.error);
      setSaving(false);
      return;
    }

    toast.success("Intake form created!");
    setSaving(false);
    onNext();
  }

  async function handleSkip() {
    setSaving(true);
    await updateOnboardingStep(6);
    setSaving(false);
    onNext();
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <p className="text-sm text-muted-foreground">
          Create an intake form that is automatically sent to customers after
          they book an appointment. You can skip this step and add forms later.
        </p>

        <div className="space-y-2">
          <Label htmlFor="intake-name">Form Name</Label>
          <Input
            id="intake-name"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            placeholder="Patient Intake Form"
          />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Form Fields</Label>
            <Button type="button" variant="outline" size="sm" onClick={addField}>
              <Plus className="mr-2 size-4" />
              Add Field
            </Button>
          </div>

          {fields.map((field, index) => (
            <div
              key={index}
              className="flex items-start gap-2 rounded-lg border p-3"
            >
              <GripVertical className="mt-2.5 size-4 text-muted-foreground/50" />
              <div className="flex-1 space-y-2">
                <Input
                  placeholder="Field label"
                  value={field.label}
                  onChange={(e) =>
                    updateField(index, { label: e.target.value })
                  }
                />
                <div className="flex items-center gap-3">
                  <Select
                    value={field.type}
                    onValueChange={(v) =>
                      updateField(index, {
                        type: v as FormField["type"],
                      })
                    }
                  >
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">Text</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="phone">Phone</SelectItem>
                      <SelectItem value="textarea">Long Text</SelectItem>
                      <SelectItem value="checkbox">Checkbox</SelectItem>
                      <SelectItem value="file">File Upload</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={field.required}
                      onCheckedChange={(checked) =>
                        updateField(index, { required: !!checked })
                      }
                    />
                    <span className="text-sm">Required</span>
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => removeField(index)}
              >
                <Trash2 className="size-4 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
      <CardFooter className="justify-between">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="mr-2 size-4" />
          Back
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleSkip} disabled={saving}>
            Skip
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
            Next Step
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
