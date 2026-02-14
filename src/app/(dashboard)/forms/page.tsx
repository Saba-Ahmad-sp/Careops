"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSupabase } from "@/hooks/use-supabase";
import { formQueries } from "@/lib/queries/forms";
import { createFormTemplate, deleteFormTemplate, updateFormTemplate } from "@/actions/forms";
import type { FormTemplate, FormField, FormSubmission } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import {
  FileText,
  ClipboardList,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileCheck,
  Plus,
  Trash2,
  Loader2,
  X,
  Pencil,
} from "lucide-react";
import { useState, useMemo } from "react";
import { toast } from "sonner";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const typeColors: Record<string, string> = {
  contact: "bg-blue-500/20 text-blue-400 border border-blue-500/30",
  intake: "bg-purple-500/20 text-purple-400 border border-purple-500/30",
  waiver: "bg-amber-500/20 text-amber-400 border border-amber-500/30",
  feedback: "bg-green-500/20 text-green-400 border border-green-500/30",
  consent: "bg-pink-500/20 text-pink-400 border border-pink-500/30",
  questionnaire: "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30",
  registration: "bg-teal/20 text-teal border border-teal/30",
};

function typeBadge(type: string) {
  const colors = typeColors[type] ?? "bg-gray-500/20 text-gray-400 border border-gray-500/30";
  return (
    <Badge className={colors}>
      {type.charAt(0).toUpperCase() + type.slice(1)}
    </Badge>
  );
}

function statusBadge(status: FormSubmission["status"]) {
  switch (status) {
    case "pending":
      return (
        <Badge className="bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
          <Clock className="mr-1 size-3" />
          Pending
        </Badge>
      );
    case "completed":
      return (
        <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">
          <CheckCircle2 className="mr-1 size-3" />
          Completed
        </Badge>
      );
    case "overdue":
      return (
        <Badge className="bg-red-500/20 text-red-400 border border-red-500/30">
          <AlertTriangle className="mr-1 size-3" />
          Overdue
        </Badge>
      );
  }
}

const fieldTypes: { value: FormField["type"]; label: string }[] = [
  { value: "text", label: "Text" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "textarea", label: "Text Area" },
  { value: "select", label: "Dropdown" },
  { value: "checkbox", label: "Checkbox" },
  { value: "file", label: "File Upload" },
];

export default function FormsPage() {
  const supabase = useSupabase();
  const queryClient = useQueryClient();
  const [selectedTemplate, setSelectedTemplate] = useState<FormTemplate | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<FormTemplate | null>(null);

  // Create form state
  const [formName, setFormName] = useState("");
  const [formType, setFormType] = useState("intake");
  const [customType, setCustomType] = useState("");
  const [showCustomType, setShowCustomType] = useState(false);
  const [fields, setFields] = useState<FormField[]>([]);

  // Edit form state
  const [editName, setEditName] = useState("");
  const [editType, setEditType] = useState("");
  const [editCustomType, setEditCustomType] = useState("");
  const [showEditCustomType, setShowEditCustomType] = useState(false);
  const [editFields, setEditFields] = useState<FormField[]>([]);

  const { data: templates, isLoading: templatesLoading } = useQuery(
    formQueries.templates(supabase)
  );
  const { data: submissions, isLoading: submissionsLoading } = useQuery(
    formQueries.submissions(supabase)
  );

  const templatesList = (templates ?? []) as FormTemplate[];
  const submissionsList = (submissions ?? []) as FormSubmission[];

  const completedCount = useMemo(
    () => submissionsList.filter((s) => s.status === "completed").length,
    [submissionsList]
  );
  const pendingCount = useMemo(
    () => submissionsList.filter((s) => s.status === "pending").length,
    [submissionsList]
  );

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async () => {
      if (!formName.trim()) throw new Error("Name is required");
      if (fields.length === 0) throw new Error("Add at least one field");
      const finalType = showCustomType ? customType.trim().toLowerCase() : formType;
      if (!finalType) throw new Error("Form type is required");
      const result = await createFormTemplate({
        name: formName.trim(),
        type: finalType,
        fields,
      });
      if ("error" in result && result.error) throw new Error(result.error);
      return result;
    },
    onSuccess: () => {
      toast.success("Form template created");
      queryClient.invalidateQueries({ queryKey: ["form_templates"] });
      resetCreateForm();
    },
    onError: (err) => {
      toast.error(err.message || "Failed to create form");
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const result = await deleteFormTemplate(id);
      if ("error" in result && result.error) throw new Error(result.error);
      return result;
    },
    onSuccess: () => {
      toast.success("Form template deleted");
      queryClient.invalidateQueries({ queryKey: ["form_templates"] });
    },
    onError: () => {
      toast.error("Failed to delete form");
    },
  });

  // Edit mutation
  const editMutation = useMutation({
    mutationFn: async () => {
      if (!editingTemplate) throw new Error("No template selected");
      if (!editName.trim()) throw new Error("Name is required");
      if (editFields.length === 0) throw new Error("Add at least one field");
      const finalType = showEditCustomType ? editCustomType.trim().toLowerCase() : editType;
      if (!finalType) throw new Error("Form type is required");
      const result = await updateFormTemplate(editingTemplate.id, {
        name: editName.trim(),
        type: finalType,
        fields: editFields,
      });
      if ("error" in result && result.error) throw new Error(result.error);
      return result;
    },
    onSuccess: () => {
      toast.success("Form template updated");
      queryClient.invalidateQueries({ queryKey: ["form_templates"] });
      resetEditForm();
    },
    onError: (err) => {
      toast.error(err.message || "Failed to update form");
    },
  });

  function openEditDialog(template: FormTemplate) {
    setEditingTemplate(template);
    setEditName(template.name);
    const knownTypes = ["contact", "intake", "waiver", "feedback", "consent", "questionnaire", "registration"];
    if (knownTypes.includes(template.type)) {
      setEditType(template.type);
      setShowEditCustomType(false);
      setEditCustomType("");
    } else {
      setShowEditCustomType(true);
      setEditCustomType(template.type);
      setEditType("intake");
    }
    setEditFields(template.fields?.map((f) => ({ ...f })) ?? []);
    setEditOpen(true);
  }

  function resetEditForm() {
    setEditOpen(false);
    setEditingTemplate(null);
    setEditName("");
    setEditType("intake");
    setEditCustomType("");
    setShowEditCustomType(false);
    setEditFields([]);
  }

  function addEditField() {
    setEditFields((prev) => [
      ...prev,
      { id: crypto.randomUUID(), label: "", type: "text", required: false },
    ]);
  }

  function updateEditField(id: string, updates: Partial<FormField>) {
    setEditFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...updates } : f))
    );
  }

  function removeEditField(id: string) {
    setEditFields((prev) => prev.filter((f) => f.id !== id));
  }

  function resetCreateForm() {
    setCreateOpen(false);
    setFormName("");
    setFormType("intake");
    setCustomType("");
    setShowCustomType(false);
    setFields([]);
  }

  function addField() {
    setFields((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        label: "",
        type: "text",
        required: false,
      },
    ]);
  }

  function updateField(id: string, updates: Partial<FormField>) {
    setFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...updates } : f))
    );
  }

  function removeField(id: string) {
    setFields((prev) => prev.filter((f) => f.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button
          className="bg-teal text-black hover:bg-teal-dark"
          onClick={() => setCreateOpen(true)}
        >
          <Plus className="mr-2 size-4" />
          Add Form
        </Button>
      </div>

      {/* Stat cards */}
      {!templatesLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="glass-card backdrop-blur-xl p-5 space-y-2">
            <div className="flex items-center gap-2">
              <FileText className="size-4 text-teal" />
              <p className="text-sm text-gray-400">Total Templates</p>
            </div>
            <p className="text-3xl font-bold text-white">{templatesList.length}</p>
            <p className="text-xs text-gray-500">Active forms</p>
          </div>
          <div className="glass-card backdrop-blur-xl p-5 space-y-2">
            <div className="flex items-center gap-2">
              <ClipboardList className="size-4 text-blue-400" />
              <p className="text-sm text-gray-400">Total Submissions</p>
            </div>
            <p className="text-3xl font-bold text-white">{submissionsList.length}</p>
            <p className="text-xs text-gray-500">All time</p>
          </div>
          <div className="glass-card backdrop-blur-xl p-5 space-y-2">
            <div className="flex items-center gap-2">
              <FileCheck className="size-4 text-green-400" />
              <p className="text-sm text-gray-400">Completed</p>
            </div>
            <p className="text-3xl font-bold text-white">{completedCount}</p>
            <p className="text-xs text-teal">Reviewed</p>
          </div>
          <div className="glass-card backdrop-blur-xl p-5 space-y-2">
            <div className="flex items-center gap-2">
              <Clock className="size-4 text-yellow-400" />
              <p className="text-sm text-gray-400">Pending Review</p>
            </div>
            <p className="text-3xl font-bold text-white">{pendingCount}</p>
            <p className="text-xs text-yellow-500">Needs action</p>
          </div>
        </div>
      )}

      <Tabs defaultValue="templates">
        <TabsList>
          <TabsTrigger value="templates">
            Templates ({templatesList.length})
          </TabsTrigger>
          <TabsTrigger value="submissions">
            Submissions ({submissionsList.length})
          </TabsTrigger>
        </TabsList>

        {/* Templates Tab */}
        <TabsContent value="templates">
          {templatesLoading && (
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-5 w-20" />
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {!templatesLoading && templatesList.length === 0 && (
            <Card>
              <CardContent className="flex h-64 items-center justify-center">
                <div className="text-center">
                  <FileText className="mx-auto size-12 text-muted-foreground/50" />
                  <p className="mt-4 text-muted-foreground">
                    No form templates yet. Click &quot;Add Form&quot; to create one.
                  </p>
                  <Button
                    className="mt-4 bg-teal text-black hover:bg-teal-dark"
                    onClick={() => setCreateOpen(true)}
                  >
                    <Plus className="mr-2 size-4" />
                    Create First Form
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {!templatesLoading && templatesList.length > 0 && (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Fields</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="w-[100px]" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {templatesList.map((template) => (
                      <TableRow key={template.id}>
                        <TableCell>
                          <button
                            type="button"
                            className="font-medium text-foreground hover:underline focus:outline-none"
                            onClick={() => setSelectedTemplate(template)}
                          >
                            {template.name}
                          </button>
                        </TableCell>
                        <TableCell>{typeBadge(template.type)}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {template.fields?.length ?? 0} fields
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {formatDate(template.created_at)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-muted-foreground hover:text-teal size-8"
                              onClick={() => openEditDialog(template)}
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="text-muted-foreground hover:text-destructive size-8"
                                >
                                  <Trash2 className="size-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete form template?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This will permanently delete &quot;{template.name}&quot;.
                                    Existing submissions will not be affected.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => deleteMutation.mutate(template.id)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    <Trash2 className="mr-2 size-4" />
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Submissions Tab */}
        <TabsContent value="submissions">
          {submissionsLoading && (
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4">
                      <Skeleton className="h-4 w-36" />
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-5 w-20" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {!submissionsLoading && submissionsList.length === 0 && (
            <Card>
              <CardContent className="flex h-64 items-center justify-center">
                <div className="text-center">
                  <ClipboardList className="mx-auto size-12 text-muted-foreground/50" />
                  <p className="mt-4 text-muted-foreground">
                    No form submissions yet. Submissions will appear here when
                    clients fill out your forms.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {!submissionsLoading && submissionsList.length > 0 && (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Form</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Due</TableHead>
                      <TableHead>Submitted</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {submissionsList.map((sub) => (
                      <TableRow key={sub.id}>
                        <TableCell className="font-medium">
                          {sub.template?.name ?? "Unknown Form"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {sub.contact?.name ?? "Unknown"}
                        </TableCell>
                        <TableCell>{statusBadge(sub.status)}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {sub.due_at ? formatDate(sub.due_at) : "\u2014"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {sub.completed_at
                            ? formatDate(sub.completed_at)
                            : "\u2014"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Template detail sheet */}
      <Sheet
        open={!!selectedTemplate}
        onOpenChange={(open) => {
          if (!open) setSelectedTemplate(null);
        }}
      >
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{selectedTemplate?.name}</SheetTitle>
            <SheetDescription>
              {selectedTemplate?.type
                ? `${selectedTemplate.type.charAt(0).toUpperCase() + selectedTemplate.type.slice(1)} form template`
                : "Form template"}
            </SheetDescription>
          </SheetHeader>
          {selectedTemplate && (
            <div className="space-y-6 px-4">
              <Separator />
              <div>
                <p className="mb-3 text-sm font-medium">
                  Fields ({selectedTemplate.fields?.length ?? 0})
                </p>
                <div className="space-y-2">
                  {selectedTemplate.fields?.map((field) => (
                    <div
                      key={field.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">{field.label}</p>
                        <p className="text-xs text-muted-foreground capitalize">
                          {field.type}
                        </p>
                      </div>
                      {field.required && (
                        <Badge variant="secondary" className="text-xs">
                          Required
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div className="text-xs text-muted-foreground">
                Created {formatDate(selectedTemplate.created_at)}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Edit Form Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => {
        if (!open) resetEditForm();
      }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Form Template</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-form-name">Form Name</Label>
              <Input
                id="edit-form-name"
                placeholder="e.g. Patient Intake Form"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Type</Label>
              {showEditCustomType ? (
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g. Waiver, Feedback, Consent"
                    value={editCustomType}
                    onChange={(e) => setEditCustomType(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0 border-white/[0.08]"
                    onClick={() => {
                      setShowEditCustomType(false);
                      setEditCustomType("");
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Select value={editType} onValueChange={(v) => setEditType(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="contact">Contact</SelectItem>
                      <SelectItem value="intake">Intake</SelectItem>
                      <SelectItem value="waiver">Waiver</SelectItem>
                      <SelectItem value="feedback">Feedback</SelectItem>
                      <SelectItem value="consent">Consent</SelectItem>
                      <SelectItem value="questionnaire">Questionnaire</SelectItem>
                      <SelectItem value="registration">Registration</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0 border-white/[0.08]"
                    onClick={() => setShowEditCustomType(true)}
                  >
                    <Plus className="mr-1 size-3" />
                    Custom
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Fields ({editFields.length})</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addEditField}
                  className="border-white/[0.08]"
                >
                  <Plus className="mr-1 size-3" />
                  Add Field
                </Button>
              </div>

              {editFields.length === 0 && (
                <div className="rounded-lg border border-dashed border-white/[0.12] p-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    No fields yet. Click &quot;Add Field&quot; to start building your form.
                  </p>
                </div>
              )}

              <div className="space-y-3">
                {editFields.map((field, index) => (
                  <div
                    key={field.id}
                    className="rounded-lg border border-white/[0.08] bg-white/[0.02] p-3 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground font-medium">
                        Field {index + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-6 text-muted-foreground hover:text-destructive"
                        onClick={() => removeEditField(field.id)}
                      >
                        <X className="size-3" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Label</Label>
                        <Input
                          placeholder="Field label"
                          value={field.label}
                          onChange={(e) =>
                            updateEditField(field.id, { label: e.target.value })
                          }
                          className="h-8 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Type</Label>
                        <Select
                          value={field.type}
                          onValueChange={(v) =>
                            updateEditField(field.id, { type: v as FormField["type"] })
                          }
                        >
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {fieldTypes.map((ft) => (
                              <SelectItem key={ft.value} value={ft.value}>
                                {ft.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={`edit-req-${field.id}`}
                        checked={field.required}
                        onCheckedChange={(checked) =>
                          updateEditField(field.id, { required: !!checked })
                        }
                      />
                      <Label htmlFor={`edit-req-${field.id}`} className="text-xs font-normal">
                        Required
                      </Label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Button
              className="w-full bg-teal text-black hover:bg-teal-dark"
              onClick={() => editMutation.mutate()}
              disabled={editMutation.isPending}
            >
              {editMutation.isPending && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Form Dialog */}
      <Dialog open={createOpen} onOpenChange={(open) => {
        if (!open) resetCreateForm();
      }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Form Template</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Form name */}
            <div className="space-y-2">
              <Label htmlFor="form-name">Form Name</Label>
              <Input
                id="form-name"
                placeholder="e.g. Patient Intake Form"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
              />
            </div>

            {/* Form type */}
            <div className="space-y-2">
              <Label>Type</Label>
              {showCustomType ? (
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g. Waiver, Feedback, Consent"
                    value={customType}
                    onChange={(e) => setCustomType(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0 border-white/[0.08]"
                    onClick={() => {
                      setShowCustomType(false);
                      setCustomType("");
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Select value={formType} onValueChange={(v) => setFormType(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="contact">Contact</SelectItem>
                      <SelectItem value="intake">Intake</SelectItem>
                      <SelectItem value="waiver">Waiver</SelectItem>
                      <SelectItem value="feedback">Feedback</SelectItem>
                      <SelectItem value="consent">Consent</SelectItem>
                      <SelectItem value="questionnaire">Questionnaire</SelectItem>
                      <SelectItem value="registration">Registration</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0 border-white/[0.08]"
                    onClick={() => setShowCustomType(true)}
                  >
                    <Plus className="mr-1 size-3" />
                    Custom
                  </Button>
                </div>
              )}
            </div>

            {/* Fields */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Fields ({fields.length})</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addField}
                  className="border-white/[0.08]"
                >
                  <Plus className="mr-1 size-3" />
                  Add Field
                </Button>
              </div>

              {fields.length === 0 && (
                <div className="rounded-lg border border-dashed border-white/[0.12] p-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    No fields yet. Click &quot;Add Field&quot; to start building your form.
                  </p>
                </div>
              )}

              <div className="space-y-3">
                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="rounded-lg border border-white/[0.08] bg-white/[0.02] p-3 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground font-medium">
                        Field {index + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-6 text-muted-foreground hover:text-destructive"
                        onClick={() => removeField(field.id)}
                      >
                        <X className="size-3" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Label</Label>
                        <Input
                          placeholder="Field label"
                          value={field.label}
                          onChange={(e) =>
                            updateField(field.id, { label: e.target.value })
                          }
                          className="h-8 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Type</Label>
                        <Select
                          value={field.type}
                          onValueChange={(v) =>
                            updateField(field.id, { type: v as FormField["type"] })
                          }
                        >
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {fieldTypes.map((ft) => (
                              <SelectItem key={ft.value} value={ft.value}>
                                {ft.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={`req-${field.id}`}
                        checked={field.required}
                        onCheckedChange={(checked) =>
                          updateField(field.id, { required: !!checked })
                        }
                      />
                      <Label htmlFor={`req-${field.id}`} className="text-xs font-normal">
                        Required
                      </Label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Submit */}
            <Button
              className="w-full bg-teal text-black hover:bg-teal-dark"
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending}
            >
              {createMutation.isPending && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              Create Form
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
