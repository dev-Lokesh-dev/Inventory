import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { ApiError, type Category } from "@/lib/api";

export function CategoryModal({
  open,
  onClose,
  onSubmit,
  category,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
  category?: Category | null;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Category name is required.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await onSubmit(name.trim());
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title={category ? "Rename category" : "New category"}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="categoryName">Name</Label>
          <Input
            id="categoryName"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Spare Parts"
          />
        </div>

        {error && (
          <div role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-3.5 py-2.5">
            {error}
          </div>
        )}

        <Button type="submit" disabled={loading} className="w-full">
          {loading && <Spinner className="h-4 w-4" />}
          {loading ? "Saving…" : category ? "Save changes" : "Create category"}
        </Button>
      </form>
    </Dialog>
  );
}
