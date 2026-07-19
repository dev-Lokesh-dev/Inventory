import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Delete",
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleConfirm = async () => {
    setLoading(true);
    setError("");
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <p className="text-sm text-white/60 mb-6">{description}</p>

      {error && (
        <div role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-3.5 py-2.5 mb-4">
          {error}
        </div>
      )}

      <div className="flex gap-3">
        <Button variant="ghost" className="flex-1" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          className="flex-1 !bg-red-500/90 !shadow-none hover:!brightness-110"
          onClick={handleConfirm}
          disabled={loading}
        >
          {loading && <Spinner className="h-4 w-4" />}
          {loading ? "Deleting…" : confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
