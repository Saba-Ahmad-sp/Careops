"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useSupabase } from "@/hooks/use-supabase";
import { useUser } from "@/hooks/use-user";
import { staffQueries } from "@/lib/queries/staff";
import { inviteStaff, removeStaff, updateStaffPermissions } from "@/actions/staff";
import type { Profile } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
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
  DialogTrigger,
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
  UserCog,
  Shield,
  ShieldCheck,
  UserPlus,
  Trash2,
  Loader2,
  Pencil,
} from "lucide-react";

const inviteSchema = z.object({
  fullName: z.string().min(2, "Name is required"),
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type InviteFormData = z.infer<typeof inviteSchema>;

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function roleBadge(role: Profile["role"]) {
  if (role === "owner") {
    return (
      <Badge className="bg-amber-500/20 text-amber-400 border border-amber-500/30">
        <ShieldCheck className="mr-1 size-3" />
        Owner
      </Badge>
    );
  }
  return (
    <Badge className="bg-teal/20 text-teal border border-teal/30">
      <Shield className="mr-1 size-3" />
      Staff
    </Badge>
  );
}

export default function StaffPage() {
  const supabase = useSupabase();
  const { user } = useUser();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Profile | null>(null);
  const [editPermissions, setEditPermissions] = useState({
    inbox: true,
    bookings: true,
    forms: true,
    inventory: true,
  });
  const [permissions, setPermissions] = useState({
    inbox: true,
    bookings: true,
    forms: true,
    inventory: true,
  });

  const { data: staff, isLoading } = useQuery(staffQueries.all(supabase));
  const staffList = (staff ?? []) as Profile[];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InviteFormData>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { fullName: "", email: "", password: "" },
  });

  const removeMutation = useMutation({
    mutationFn: (staffId: string) => removeStaff(staffId),
    onSuccess: (result) => {
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Staff member removed");
      queryClient.invalidateQueries({ queryKey: ["staff"] });
    },
  });

  async function onInvite(data: InviteFormData) {
    const result = await inviteStaff({
      fullName: data.fullName,
      email: data.email,
      password: data.password,
      permissions,
    });

    if (result.error) {
      toast.error(result.error);
      return;
    }

    toast.success("Staff member added successfully");
    queryClient.invalidateQueries({ queryKey: ["staff"] });
    setDialogOpen(false);
    reset();
    setPermissions({ inbox: true, bookings: true, forms: true, inventory: true });
  }

  const editMutation = useMutation({
    mutationFn: async () => {
      if (!editingMember) throw new Error("No member");
      const result = await updateStaffPermissions(editingMember.id, editPermissions);
      if ("error" in result && result.error) throw new Error(result.error);
      return result;
    },
    onSuccess: () => {
      toast.success("Permissions updated");
      queryClient.invalidateQueries({ queryKey: ["staff"] });
      setEditDialogOpen(false);
      setEditingMember(null);
    },
    onError: () => {
      toast.error("Failed to update permissions");
    },
  });

  function openEditDialog(member: Profile) {
    setEditingMember(member);
    setEditPermissions({
      inbox: member.permissions?.inbox ?? false,
      bookings: member.permissions?.bookings ?? false,
      forms: member.permissions?.forms ?? false,
      inventory: member.permissions?.inventory ?? false,
    });
    setEditDialogOpen(true);
  }

  function toggleEditPermission(key: keyof typeof editPermissions) {
    setEditPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function togglePermission(key: keyof typeof permissions) {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-teal text-black hover:bg-teal-dark">
              <UserPlus className="mr-2 size-4" />
              Add Staff
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Staff Member</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onInvite)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  placeholder="John Smith"
                  {...register("fullName")}
                />
                {errors.fullName && (
                  <p className="text-xs text-destructive">{errors.fullName.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="staff@example.com"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs text-destructive">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Minimum 6 characters"
                  {...register("password")}
                />
                {errors.password && (
                  <p className="text-xs text-destructive">{errors.password.message}</p>
                )}
              </div>

              <div className="space-y-3">
                <Label>Permissions</Label>
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      ["inbox", "Inbox"],
                      ["bookings", "Bookings"],
                      ["forms", "Forms"],
                      ["inventory", "Inventory"],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key} className="flex items-center gap-2">
                      <Checkbox
                        id={`perm-${key}`}
                        checked={permissions[key]}
                        onCheckedChange={() => togglePermission(key)}
                      />
                      <Label htmlFor={`perm-${key}`} className="font-normal">
                        {label}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                Add Staff Member
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stat cards */}
      {!isLoading && staffList.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="glass-card backdrop-blur-xl p-5 space-y-2">
            <div className="flex items-center gap-2">
              <UserCog className="size-4 text-teal" />
              <p className="text-sm text-gray-400">Total Staff</p>
            </div>
            <p className="text-3xl font-bold text-white">{staffList.length}</p>
            <p className="text-xs text-gray-500">Team members</p>
          </div>
          <div className="glass-card backdrop-blur-xl p-5 space-y-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-amber-400" />
              <p className="text-sm text-gray-400">Owners</p>
            </div>
            <p className="text-3xl font-bold text-white">
              {staffList.filter((m) => m.role === "owner").length}
            </p>
            <p className="text-xs text-gray-500">Full access</p>
          </div>
          <div className="glass-card backdrop-blur-xl p-5 space-y-2">
            <div className="flex items-center gap-2">
              <Shield className="size-4 text-teal" />
              <p className="text-sm text-gray-400">Staff Members</p>
            </div>
            <p className="text-3xl font-bold text-white">
              {staffList.filter((m) => m.role === "staff").length}
            </p>
            <p className="text-xs text-teal">Active</p>
          </div>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty */}
      {!isLoading && staffList.length === 0 && (
        <Card>
          <CardContent className="flex h-64 items-center justify-center">
            <div className="text-center">
              <UserCog className="mx-auto size-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">
                No staff members found. Click &quot;Add Staff&quot; to invite team
                members.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Table */}
      {!isLoading && staffList.length > 0 && (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Permissions</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="w-[80px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {staffList.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">
                      {member.full_name ?? "Unnamed"}
                    </TableCell>
                    <TableCell>{roleBadge(member.role)}</TableCell>
                    <TableCell>
                      {member.role === "owner" ? (
                        <span className="text-sm text-muted-foreground">
                          Full access
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {member.permissions?.inbox && (
                            <Badge variant="outline" className="text-xs">
                              Inbox
                            </Badge>
                          )}
                          {member.permissions?.bookings && (
                            <Badge variant="outline" className="text-xs">
                              Bookings
                            </Badge>
                          )}
                          {member.permissions?.forms && (
                            <Badge variant="outline" className="text-xs">
                              Forms
                            </Badge>
                          )}
                          {member.permissions?.inventory && (
                            <Badge variant="outline" className="text-xs">
                              Inventory
                            </Badge>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(member.created_at)}
                    </TableCell>
                    <TableCell>
                      {member.role !== "owner" && member.id !== user?.id && (
                        <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-teal size-8"
                          onClick={() => openEditDialog(member)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Remove staff member?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will remove {member.full_name ?? "this member"} from
                                your workspace and delete their account. This action
                                cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => removeMutation.mutate(member.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                {removeMutation.isPending ? (
                                  <Loader2 className="mr-2 size-4 animate-spin" />
                                ) : (
                                  <Trash2 className="mr-2 size-4" />
                                )}
                                Remove
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Edit Permissions Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={(open) => {
        if (!open) {
          setEditDialogOpen(false);
          setEditingMember(null);
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Permissions — {editingMember?.full_name ?? "Staff"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Select which sections this staff member can access.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["inbox", "Inbox"],
                  ["bookings", "Bookings"],
                  ["forms", "Forms"],
                  ["inventory", "Inventory"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="flex items-center gap-2">
                  <Checkbox
                    id={`edit-perm-${key}`}
                    checked={editPermissions[key]}
                    onCheckedChange={() => toggleEditPermission(key)}
                  />
                  <Label htmlFor={`edit-perm-${key}`} className="font-normal">
                    {label}
                  </Label>
                </div>
              ))}
            </div>
            <Button
              className="w-full bg-teal text-black hover:bg-teal-dark"
              onClick={() => editMutation.mutate()}
              disabled={editMutation.isPending}
            >
              {editMutation.isPending && (
                <Loader2 className="mr-2 size-4 animate-spin" />
              )}
              Save Permissions
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
