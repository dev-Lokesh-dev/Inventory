import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Dropdown } from "@/components/ui/dropdown";
import { Spinner } from "@/components/ui/spinner";
import { SerialNumberInput } from "@/components/SerialNumberInput";
import { ApiError, type Category, type InventoryItem, type InventoryItemInput } from "@/lib/api";

export function ItemModal({
  open,
  onClose,
  onSubmit,
  categories,
  item,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: InventoryItemInput) => Promise<void>;
  categories: Category[];
  item?: InventoryItem | null;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [category, setCategory] = useState(item?.category?.id ?? categories[0]?.id ?? "");
  const [quantity, setQuantity] = useState(item ? String(item.quantity) : "0");
  const [unit, setUnit] = useState(item?.unit ?? "pcs");
  const [serialNumbers, setSerialNumbers] = useState<string[]>(item?.serialNumbers ?? []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Item name is required.");
      return;
    }
    if (!category) {
      setError("Choose a category.");
      return;
    }
    const qty = Number(quantity);
    if (Number.isNaN(qty) || qty < 0) {
      setError("Quantity must be 0 or more.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      await onSubmit({ name: name.trim(), category, quantity: qty, unit: unit.trim() || "pcs", serialNumbers });
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title={item ? "Edit item" : "Add item"}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="itemName">Item name</Label>
          <Input
            id="itemName"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. LBL Card - Blue"
          />
        </div>

        <div>
          <Label htmlFor="itemCategory">Category</Label>
          <Dropdown
            value={category}
            onChange={setCategory}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
            placeholder={categories.length === 0 ? "No categories yet" : "Select a category"}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="itemQuantity">Quantity</Label>
            <Input
              id="itemQuantity"
              type="number"
              min="0"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="itemUnit">Unit</Label>
            <Input
              id="itemUnit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="pcs, box, kg…"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="itemSerials">Serial numbers</Label>
          <SerialNumberInput value={serialNumbers} onChange={setSerialNumbers} />
        </div>

        {error && (
          <div role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-3.5 py-2.5">
            {error}
          </div>
        )}

        <Button type="submit" disabled={loading || categories.length === 0} className="w-full">
          {loading && <Spinner className="h-4 w-4" />}
          {loading ? "Saving…" : item ? "Save changes" : "Add item"}
        </Button>
      </form>
    </Dialog>
  );
}
