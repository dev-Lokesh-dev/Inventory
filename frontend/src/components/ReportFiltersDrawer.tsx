import { AnimatePresence, motion } from "framer-motion";
import { SlidersHorizontal, X, Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import type { Category, ReportFilters } from "@/lib/api";

export function ReportFiltersDrawer({
  open,
  onClose,
  categories,
  draft,
  onDraftChange,
  onApply,
  onReset,
}: {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  draft: ReportFilters;
  onDraftChange: (next: ReportFilters) => void;
  onApply: () => void;
  onReset: () => void;
}) {
  const selectedCategories = draft.categories ?? [];
  const allSelected = selectedCategories.length === 0;

  const toggleCategory = (id: string) => {
    if (selectedCategories.includes(id)) {
      onDraftChange({ ...draft, categories: selectedCategories.filter((c) => c !== id) });
    } else {
      onDraftChange({ ...draft, categories: [...selectedCategories, id] });
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: 320 }}
            animate={{ x: 0 }}
            exit={{ x: 320 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="h-full w-full max-w-xs bg-base-950 border-l border-white/[0.08] flex flex-col"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4.5 w-4.5 text-brand-violet" />
                <h2 className="font-bold text-white">Report Filters</h2>
              </div>
              <button
                onClick={onClose}
                aria-label="Close filters"
                className="h-8 w-8 rounded-lg flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-7">
              {/* Categories */}
              <div>
                <p className="text-xs font-semibold text-white/40 uppercase tracking-wide mb-3">
                  Categories
                </p>
                <button
                  type="button"
                  onClick={() => onDraftChange({ ...draft, categories: [] })}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium mb-2 transition-colors ${
                    allSelected
                      ? "bg-gradient-to-r from-brand-indigo/25 to-brand-violet/25 text-white border border-brand-violet/30"
                      : "text-white/60 hover:bg-white/[0.06] border border-transparent"
                  }`}
                >
                  All Categories
                  {allSelected && <Check className="h-4 w-4 text-brand-violet" />}
                </button>

                <div className="space-y-1">
                  {categories.map((c) => (
                    <label
                      key={c.id}
                      className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg hover:bg-white/[0.05] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCategories.includes(c.id)}
                        onChange={() => toggleCategory(c.id)}
                        className="h-4 w-4 rounded border-white/20 bg-white/5 text-brand-violet accent-brand-violet"
                      />
                      <span className="text-sm text-white/75">{c.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Quantity range */}
              <div>
                <p className="text-xs font-semibold text-white/40 uppercase tracking-wide mb-3">
                  Quantity Range
                </p>
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="minQuantity">Minimum Quantity</Label>
                    <Input
                      id="minQuantity"
                      type="number"
                      min="0"
                      placeholder="e.g. 0"
                      value={draft.minQuantity ?? ""}
                      onChange={(e) => onDraftChange({ ...draft, minQuantity: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="maxQuantity">Maximum Quantity</Label>
                    <Input
                      id="maxQuantity"
                      type="number"
                      min="0"
                      placeholder="e.g. 1000"
                      value={draft.maxQuantity ?? ""}
                      onChange={(e) => onDraftChange({ ...draft, maxQuantity: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Date range */}
              <div>
                <p className="text-xs font-semibold text-white/40 uppercase tracking-wide mb-3">
                  Date Range
                </p>
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="fromDate">From</Label>
                    <Input
                      id="fromDate"
                      type="date"
                      value={draft.from ?? ""}
                      onChange={(e) => onDraftChange({ ...draft, from: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="toDate">To</Label>
                    <Input
                      id="toDate"
                      type="date"
                      value={draft.to ?? ""}
                      onChange={(e) => onDraftChange({ ...draft, to: e.target.value })}
                    />
                  </div>
                </div>
                <p className="text-xs text-white/30 mt-2">
                  Applies to item updates and dispatch dates.
                </p>
              </div>

              {/* Additional filters */}
              <div>
                <p className="text-xs font-semibold text-white/40 uppercase tracking-wide mb-3">
                  Additional Filters
                </p>
                <label className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg hover:bg-white/[0.05] cursor-pointer mb-3">
                  <input
                    type="checkbox"
                    checked={!!draft.lowStockOnly}
                    onChange={(e) => onDraftChange({ ...draft, lowStockOnly: e.target.checked })}
                    className="h-4 w-4 rounded border-white/20 bg-white/5 accent-brand-violet"
                  />
                  <span className="text-sm text-white/75">Low stock items only</span>
                </label>
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="partyNameFilter">Party Name (dispatch)</Label>
                    <Input
                      id="partyNameFilter"
                      placeholder="Optional"
                      value={draft.partyName ?? ""}
                      onChange={(e) => onDraftChange({ ...draft, partyName: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="billNumberFilter">Bill Number (dispatch)</Label>
                    <Input
                      id="billNumberFilter"
                      placeholder="Optional"
                      value={draft.billNumber ?? ""}
                      onChange={(e) => onDraftChange({ ...draft, billNumber: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-4 border-t border-white/[0.08] space-y-2">
              <Button onClick={onApply} className="w-full">
                <Check className="h-4 w-4" />
                Apply Filters
              </Button>
              <Button variant="ghost" onClick={onReset} className="w-full">
                <RotateCcw className="h-4 w-4" />
                Reset Filters
              </Button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
