"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSupabase } from "@/hooks/use-supabase";
import { inventoryQueries } from "@/lib/queries/inventory";
import {
  addInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
} from "@/actions/inventory";
import type { InventoryItem } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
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
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Package,
  Plus,
  MoreHorizontal,
  Pencil,
  Trash2,
  AlertTriangle,
  Layers,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { useMemo } from "react";

function StatCards({ items }: { items: InventoryItem[] }) {
  const lowStockCount = items.filter((i) => i.quantity <= i.low_threshold).length;
  const categories = new Set(items.map((i) => i.unit)).size;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="glass-card backdrop-blur-xl p-5 space-y-2">
        <div className="flex items-center gap-2">
          <Package className="size-4 text-teal" />
          <p className="text-sm text-gray-400">Total Items</p>
        </div>
        <p className="text-3xl font-bold text-white">{items.length}</p>
        <p className="text-xs text-gray-500">In inventory</p>
      </div>
      <div className="glass-card backdrop-blur-xl p-5 space-y-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-4 text-yellow-400" />
          <p className="text-sm text-gray-400">Low Stock</p>
        </div>
        <p className="text-3xl font-bold text-white">{lowStockCount}</p>
        <p className="text-xs text-yellow-500">Needs attention</p>
      </div>
      <div className="glass-card backdrop-blur-xl p-5 space-y-2">
        <div className="flex items-center gap-2">
          <Layers className="size-4 text-purple-400" />
          <p className="text-sm text-gray-400">Categories</p>
        </div>
        <p className="text-3xl font-bold text-white">{categories}</p>
        <p className="text-xs text-gray-500">Unit types</p>
      </div>
      <div className="glass-card backdrop-blur-xl p-5 space-y-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="size-4 text-green-400" />
          <p className="text-sm text-gray-400">Total Quantity</p>
        </div>
        <p className="text-3xl font-bold text-white">
          {items.reduce((sum, i) => sum + i.quantity, 0).toLocaleString()}
        </p>
        <p className="text-xs text-teal">All items</p>
      </div>
    </div>
  );
}

export default function InventoryPage() {
  const supabase = useSupabase();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("");
  const [quantity, setQuantity] = useState("");
  const [lowThreshold, setLowThreshold] = useState("");

  const { data: items, isLoading } = useQuery(inventoryQueries.all(supabase));

  const itemsList = (items ?? []) as InventoryItem[];

  function resetForm() {
    setName("");
    setUnit("");
    setQuantity("");
    setLowThreshold("");
    setEditingItem(null);
  }

  function openAddDialog() {
    resetForm();
    setDialogOpen(true);
  }

  function openEditDialog(item: InventoryItem) {
    setEditingItem(item);
    setName(item.name);
    setUnit(item.unit);
    setQuantity(String(item.quantity));
    setLowThreshold(String(item.low_threshold));
    setDialogOpen(true);
  }

  const addMutation = useMutation({
    mutationFn: async () => {
      const result = await addInventoryItem({
        name,
        unit,
        quantity: Number(quantity),
        low_threshold: Number(lowThreshold),
      });
      if ("error" in result && result.error) throw new Error(result.error);
      return result;
    },
    onSuccess: () => {
      toast.success("Item added");
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      setDialogOpen(false);
      resetForm();
    },
    onError: () => toast.error("Failed to add item"),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editingItem) throw new Error("No item selected");
      const result = await updateInventoryItem(editingItem.id, {
        name,
        unit,
        quantity: Number(quantity),
        low_threshold: Number(lowThreshold),
      });
      if ("error" in result && result.error) throw new Error(result.error);
      return result;
    },
    onSuccess: () => {
      toast.success("Item updated");
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      setDialogOpen(false);
      resetForm();
    },
    onError: () => toast.error("Failed to update item"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const result = await deleteInventoryItem(itemId);
      if ("error" in result && result.error) throw new Error(result.error);
      return result;
    },
    onSuccess: () => {
      toast.success("Item deleted");
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
    onError: () => toast.error("Failed to delete item"),
  });

  function handleSubmit() {
    if (!name.trim() || !unit.trim() || !quantity || !lowThreshold) {
      toast.error("All fields are required");
      return;
    }
    if (editingItem) {
      updateMutation.mutate();
    } else {
      addMutation.mutate();
    }
  }

  const isSubmitting = addMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button className="bg-teal text-black hover:bg-teal-dark" onClick={openAddDialog}>
          <Plus className="mr-2 size-4" />
          Add Item
        </Button>
      </div>

      {/* Stat cards */}
      {!isLoading && (
        <StatCards items={itemsList} />
      )}

      {/* Loading */}
      {isLoading && (
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-5 w-16" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty */}
      {!isLoading && itemsList.length === 0 && (
        <Card>
          <CardContent className="flex h-64 items-center justify-center">
            <div className="text-center">
              <Package className="mx-auto size-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">
                No inventory items yet. Add products and supplies to start
                tracking stock levels.
              </p>
              <Button className="mt-4" onClick={openAddDialog}>
                <Plus className="mr-2 size-4" />
                Add First Item
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Table */}
      {!isLoading && itemsList.length > 0 && (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Threshold</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[70px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {itemsList.map((item) => {
                  const isLow = item.quantity <= item.low_threshold;
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {item.unit}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {item.low_threshold}
                      </TableCell>
                      <TableCell>
                        {isLow ? (
                          <Badge className="bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                            <AlertTriangle className="mr-1 size-3" />
                            Low Stock
                          </Badge>
                        ) : (
                          <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">
                            In Stock
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                            >
                              <MoreHorizontal className="size-4" />
                              <span className="sr-only">Actions</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => openEditDialog(item)}
                            >
                              <Pencil className="size-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => deleteMutation.mutate(item.id)}
                            >
                              <Trash2 className="size-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Add/Edit Dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDialogOpen(false);
            resetForm();
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingItem ? "Edit Item" : "Add Inventory Item"}
            </DialogTitle>
            <DialogDescription>
              {editingItem
                ? "Update the item details below."
                : "Enter the details of the new inventory item."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="item-name">Name</Label>
              <Input
                id="item-name"
                placeholder="e.g. Gloves, Bandages"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="item-quantity">Quantity</Label>
                <Input
                  id="item-quantity"
                  type="number"
                  min={0}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="item-unit">Unit</Label>
                <Input
                  id="item-unit"
                  placeholder="e.g. boxes, pcs"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-threshold">Low Stock Threshold</Label>
              <Input
                id="item-threshold"
                type="number"
                min={0}
                value={lowThreshold}
                onChange={(e) => setLowThreshold(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                You&apos;ll get an alert when quantity falls to or below this number.
              </p>
            </div>
            <Button
              className="w-full"
              onClick={handleSubmit}
              disabled={isSubmitting}
            >
              {editingItem ? "Save Changes" : "Add Item"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
