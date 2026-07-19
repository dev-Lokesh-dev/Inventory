import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  PackageOpen,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dropdown } from "@/components/ui/dropdown";
import { Spinner } from "@/components/ui/spinner";
import { ItemModal } from "@/components/ItemModal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  api,
  ApiError,
  type Category,
  type InventoryItem,
  type Pagination,
} from "@/lib/api";

const PAGE_SIZE = 10;

export default function Inventory() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalItem, setModalItem] = useState<InventoryItem | null | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);
  const [actionError, setActionError] = useState("");

  const loadCategories = useCallback(async () => {
    try {
      const res = await api.listCategories();
      setCategories(res.categories);
    } catch {
      // Non-fatal: the item table still works without the filter dropdown populated.
    }
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listInventory({
        search,
        category: categoryFilter,
        page,
        limit: PAGE_SIZE,
      });
      setItems(res.items);
      setPagination(res.pagination);
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't load inventory.");
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, page]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Debounced search + filter/page changes.
  useEffect(() => {
    const t = setTimeout(loadItems, search ? 300 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, categoryFilter, page]);

  // Reset to page 1 whenever the search or filter changes.
  useEffect(() => {
    setPage(1);
  }, [search, categoryFilter]);

  const refreshAll = async () => {
    await Promise.all([loadItems(), loadCategories()]);
  };

  const openCreate = () => setModalItem(null);
  const openEdit = (item: InventoryItem) => setModalItem(item);
  const closeModal = () => setModalItem(undefined);

  const handleCreate = async (input: Parameters<typeof api.createInventoryItem>[0]) => {
    await api.createInventoryItem(input);
    await refreshAll();
  };

  const handleUpdate = async (input: Parameters<typeof api.createInventoryItem>[0]) => {
    if (!modalItem) return;
    await api.updateInventoryItem(modalItem.id, input);
    await refreshAll();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteInventoryItem(deleteTarget.id);
      await refreshAll();
      setActionError("");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Couldn't delete item.";
      setActionError(message);
      throw new Error(message);
    }
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="heading-gradient text-2xl sm:text-3xl font-extrabold mb-1.5">Inventory</h1>
            <p className="text-sm text-white/50">
              {pagination ? `${pagination.total} item${pagination.total === 1 ? "" : "s"} total` : "Manage your stock"}
            </p>
          </div>
          <Button onClick={openCreate} disabled={categories.length === 0}>
            <Plus className="h-4 w-4" />
            Add item
          </Button>
        </div>

        {categories.length === 0 && !loading && (
          <div className="text-sm text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg px-4 py-3">
            Create a category on the Dashboard first — items need one to belong to.
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/35" />
            <Input
              placeholder="Search by name, unit, or serial number…"
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="sm:w-56">
            <Dropdown
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={[{ value: "", label: "All categories" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
              placeholder="All categories"
            />
          </div>
        </div>

        {actionError && (
          <div role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-3.5 py-2.5">
            {actionError}
          </div>
        )}

        {error && !loading && (
          <div role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-2 text-white/50 text-sm py-16 justify-center">
            <Spinner className="h-4 w-4" />
            Loading inventory…
          </div>
        ) : items.length === 0 ? (
          <div className="glass-card p-12 flex flex-col items-center text-center">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-brand-indigo/15 to-brand-violet/15 flex items-center justify-center mb-4">
              <PackageOpen className="h-7 w-7 text-brand-violet" />
            </div>
            <p className="text-white/60 text-sm mb-1">No items found</p>
            <p className="text-white/35 text-xs">
              {search || categoryFilter ? "Try a different search or filter." : "Add your first item to get started."}
            </p>
          </div>
        ) : (
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] text-left text-white/40 text-xs uppercase tracking-wide">
                    <th className="px-5 py-3 font-medium">Item</th>
                    <th className="px-5 py-3 font-medium">Category</th>
                    <th className="px-5 py-3 font-medium">Quantity</th>
                    <th className="px-5 py-3 font-medium hidden md:table-cell">Serials</th>
                    <th className="px-5 py-3 font-medium hidden lg:table-cell">Updated</th>
                    <th className="px-5 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-white/[0.03] transition-colors">
                      <td className="px-5 py-3.5 font-medium text-white">{item.name}</td>
                      <td className="px-5 py-3.5 text-white/60">{item.category?.name ?? "—"}</td>
                      <td className="px-5 py-3.5 text-white/80">
                        {item.quantity} <span className="text-white/40">{item.unit}</span>
                      </td>
                      <td className="px-5 py-3.5 hidden md:table-cell">
                        {item.serialNumbers.length === 0 ? (
                          <span className="text-white/30">—</span>
                        ) : (
                          <span className="text-white/60 text-xs">
                            {item.serialNumbers.slice(0, 3).join(", ")}
                            {item.serialNumbers.length > 3 && ` +${item.serialNumbers.length - 3}`}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 hidden lg:table-cell text-white/40 text-xs">
                        {new Date(item.updatedAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEdit(item)}
                            aria-label={`Edit ${item.name}`}
                            className="h-7 w-7 rounded-md flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Delete ${item.name}`}
                            className="h-7 w-7 rounded-md flex items-center justify-center text-white/50 hover:text-red-300 hover:bg-red-500/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3.5 border-t border-white/[0.08]">
                <p className="text-xs text-white/40">
                  Page {pagination.page} of {pagination.totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <ItemModal
        key={modalItem === undefined ? "closed" : modalItem?.id ?? "new"}
        open={modalItem !== undefined}
        onClose={closeModal}
        onSubmit={modalItem ? handleUpdate : handleCreate}
        categories={categories}
        item={modalItem}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete item"
        description={`Delete "${deleteTarget?.name}"? This can't be undone.`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}
