"use client";

import { useState } from "react";
import { toast } from "sonner";
import { saveInventoryItems } from "@/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Loader2, Plus, Trash2 } from "lucide-react";

interface InventoryItem {
  name: string;
  quantity: number;
  low_threshold: number;
  unit: string;
}

interface InventoryStepProps {
  onNext: () => void;
  onBack: () => void;
}

export function InventoryStep({ onNext, onBack }: InventoryStepProps) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [newItem, setNewItem] = useState<InventoryItem>({
    name: "",
    quantity: 0,
    low_threshold: 5,
    unit: "pcs",
  });

  function addItem() {
    if (!newItem.name.trim()) {
      toast.error("Item name is required");
      return;
    }
    setItems((prev) => [...prev, newItem]);
    setNewItem({ name: "", quantity: 0, low_threshold: 5, unit: "pcs" });
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSave() {
    setSaving(true);
    const result = await saveInventoryItems(items);
    if (result.error) {
      toast.error(result.error);
      setSaving(false);
      return;
    }
    toast.success(
      items.length > 0 ? "Inventory items saved!" : "Step skipped"
    );
    setSaving(false);
    onNext();
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <p className="text-sm text-muted-foreground">
          Track supplies and resources used by your business. Get alerts when
          stock runs low. You can skip this step and add items later.
        </p>

        {/* Add item form */}
        <div className="space-y-3 rounded-lg border p-4">
          <Label>Add Inventory Item</Label>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              placeholder="Item name (e.g., Gloves)"
              value={newItem.name}
              onChange={(e) =>
                setNewItem((prev) => ({ ...prev, name: e.target.value }))
              }
            />
            <Input
              placeholder="Unit (e.g., pcs, boxes)"
              value={newItem.unit}
              onChange={(e) =>
                setNewItem((prev) => ({ ...prev, unit: e.target.value }))
              }
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">Current Quantity</Label>
              <Input
                type="number"
                value={newItem.quantity}
                onChange={(e) =>
                  setNewItem((prev) => ({
                    ...prev,
                    quantity: parseInt(e.target.value) || 0,
                  }))
                }
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Low Stock Threshold</Label>
              <Input
                type="number"
                value={newItem.low_threshold}
                onChange={(e) =>
                  setNewItem((prev) => ({
                    ...prev,
                    low_threshold: parseInt(e.target.value) || 0,
                  }))
                }
              />
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addItem}>
            <Plus className="mr-2 size-4" />
            Add Item
          </Button>
        </div>

        {/* Items list */}
        {items.length > 0 && (
          <div className="space-y-2">
            {items.map((item, index) => (
              <div
                key={index}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div>
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.quantity} {item.unit} — Alert below {item.low_threshold}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeItem(index)}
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
        <Button onClick={handleSave} disabled={saving}>
          {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
          {items.length > 0 ? "Next Step" : "Skip & Continue"}
        </Button>
      </CardFooter>
    </Card>
  );
}
