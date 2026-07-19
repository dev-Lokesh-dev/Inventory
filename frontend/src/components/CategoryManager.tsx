import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Pencil, Trash2, Layers, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryModal } from "@/components/CategoryModal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { api, ApiError, type Category } from "@/lib/api";

export function CategoryManager({
  categories,
  onMutated,
}: {
  categories: Category[];
  onMutated: () => Promise<void> | void;
}) {
  const [modalCategory, setModalCategory] = useState<Category | null | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [listError, setListError] = useState("");

  const openCreate = () => setModalCategory(null);
  const openEdit = (c: Category) => setModalCategory(c);
  const closeModal = () => setModalCategory(undefined);

  const handleCreate = async (name: string) => {
    await api.createCategory(name);
    await onMutated();
  };

  const handleRename = async (name: string) => {
    if (!modalCategory) return;
    await api.renameCategory(modalCategory.id, name);
    await onMutated();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteCategory(deleteTarget.id);
      await onMutated();
      setListError("");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Couldn't delete category.";
      setListError(message);
      throw new Error(message);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-white">Categories</h2>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New category
        </Button>
      </div>

      {listError && (
        <div role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-3.5 py-2.5 mb-4">
          {listError}
        </div>
      )}

      {categories.length === 0 ? (
        <div className="glass-card p-8 text-center text-white/50 text-sm">
          No categories yet. Create your first one to start organizing inventory.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.03 }}
              className="glass-card glass-card-interactive p-5 group"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="h-9 w-9 rounded-lg bg-brand-violet/15 flex items-center justify-center text-brand-violet">
                  <Layers className="h-4.5 w-4.5" />
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => openEdit(c)}
                    aria-label={`Rename ${c.name}`}
                    className="h-7 w-7 rounded-md flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(c)}
                    aria-label={`Delete ${c.name}`}
                    className="h-7 w-7 rounded-md flex items-center justify-center text-white/50 hover:text-red-300 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 mb-1">
                <p className="font-semibold text-white text-sm truncate">{c.name}</p>
                {c.isDefault && (
                  <Star className="h-3 w-3 text-brand-violet shrink-0" fill="currentColor" />
                )}
              </div>
              <p className="text-xs text-white/45">
                {c.itemCount} item{c.itemCount === 1 ? "" : "s"} · {c.totalStock} in stock
              </p>
            </motion.div>
          ))}
        </div>
      )}

      <CategoryModal
        key={modalCategory === undefined ? "closed" : modalCategory?.id ?? "new"}
        open={modalCategory !== undefined}
        onClose={closeModal}
        onSubmit={modalCategory ? handleRename : handleCreate}
        category={modalCategory}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete category"
        description={`Delete "${deleteTarget?.name}"? This can't be undone.`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
