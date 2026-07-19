import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Truck, Search, ChevronLeft, ChevronRight, PackageOpen } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { ItemPicker } from "@/components/ItemPicker";
import {
  api,
  ApiError,
  type DispatchRecordItem,
  type InventoryItem,
  type Pagination,
} from "@/lib/api";

const PAGE_SIZE = 10;
const todayISO = () => new Date().toISOString().slice(0, 10);

export default function Dispatch() {
  // -- Form state --
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [partyName, setPartyName] = useState("");
  const [billNumber, setBillNumber] = useState("");
  const [dispatchDate, setDispatchDate] = useState(todayISO());
  const [checkedBy, setCheckedBy] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // -- History state --
  const [dispatches, setDispatches] = useState<DispatchRecordItem[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [page, setPage] = useState(1);

  const [filterItemName, setFilterItemName] = useState("");
  const [filterParty, setFilterParty] = useState("");
  const [filterBill, setFilterBill] = useState("");
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listDispatches({
        itemName: filterItemName,
        partyName: filterParty,
        billNumber: filterBill,
        from: filterFrom,
        to: filterTo,
        page,
        limit: PAGE_SIZE,
      });
      setDispatches(res.dispatches);
      setPagination(res.pagination);
      setListError("");
    } catch (err) {
      setListError(err instanceof ApiError ? err.message : "Couldn't load dispatch history.");
    } finally {
      setLoading(false);
    }
  }, [filterItemName, filterParty, filterBill, filterFrom, filterTo, page]);

  useEffect(() => {
    const t = setTimeout(loadHistory, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterItemName, filterParty, filterBill, filterFrom, filterTo, page]);

  useEffect(() => {
    setPage(1);
  }, [filterItemName, filterParty, filterBill, filterFrom, filterTo]);

  const resetForm = () => {
    setSelectedItem(null);
    setQuantity("1");
    setPartyName("");
    setBillNumber("");
    setDispatchDate(todayISO());
    setCheckedBy("");
    setNotes("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!selectedItem) {
      setFormError("Select an item to dispatch.");
      return;
    }
    const qty = Number(quantity);
    if (!qty || qty <= 0) {
      setFormError("Quantity must be greater than 0.");
      return;
    }
    if (qty > selectedItem.quantity) {
      setFormError(`Only ${selectedItem.quantity} ${selectedItem.unit} available.`);
      return;
    }
    if (!partyName.trim() || !billNumber.trim()) {
      setFormError("Party name and bill number are required.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createDispatch({
        item: selectedItem.id,
        quantity: qty,
        partyName: partyName.trim(),
        billNumber: billNumber.trim(),
        dispatchDate,
        checkedBy: checkedBy.trim(),
        notes: notes.trim(),
      });
      setFormSuccess(
        `Dispatched. ${res.remainingStock} ${selectedItem.unit} of ${selectedItem.name} remaining.`
      );
      resetForm();
      setPage(1);
      await loadHistory();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Couldn't record dispatch.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="heading-gradient text-2xl sm:text-3xl font-extrabold mb-1.5">Dispatch</h1>
          <p className="text-sm text-white/50">
            Ship items out and keep a permanent record of every dispatch.
          </p>
        </div>

        {/* Dispatch form */}
        <div className="glass-card p-6 sm:p-7">
          <h2 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
            <Truck className="h-4.5 w-4.5 text-brand-blue" />
            New dispatch
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Item</Label>
                <ItemPicker value={selectedItem} onChange={setSelectedItem} />
              </div>
              <div>
                <Label htmlFor="dispatchQty">Quantity</Label>
                <Input
                  id="dispatchQty"
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="partyName">Party name</Label>
                <Input
                  id="partyName"
                  value={partyName}
                  onChange={(e) => setPartyName(e.target.value)}
                  placeholder="Who's receiving this?"
                />
              </div>
              <div>
                <Label htmlFor="billNumber">Bill number</Label>
                <Input
                  id="billNumber"
                  value={billNumber}
                  onChange={(e) => setBillNumber(e.target.value)}
                  placeholder="e.g. INV-1042"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="dispatchDate">Dispatch date</Label>
                <Input
                  id="dispatchDate"
                  type="date"
                  value={dispatchDate}
                  onChange={(e) => setDispatchDate(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="checkedBy">Checked by</Label>
                <Input
                  id="checkedBy"
                  value={checkedBy}
                  onChange={(e) => setCheckedBy(e.target.value)}
                  placeholder="Optional"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="notes">Notes</Label>
              <Input
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional"
              />
            </div>

            {formError && (
              <div role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-3.5 py-2.5">
                {formError}
              </div>
            )}
            {formSuccess && (
              <div role="status" className="text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3.5 py-2.5">
                {formSuccess}
              </div>
            )}

            <Button type="submit" disabled={submitting}>
              {submitting && <Spinner className="h-4 w-4" />}
              {submitting ? "Dispatching…" : "Dispatch item"}
            </Button>
          </form>
        </div>

        {/* History */}
        <div>
          <h2 className="text-lg font-bold text-white mb-4">Dispatch history</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/35" />
              <Input
                placeholder="Item name"
                className="pl-9"
                value={filterItemName}
                onChange={(e) => setFilterItemName(e.target.value)}
              />
            </div>
            <Input
              placeholder="Party"
              value={filterParty}
              onChange={(e) => setFilterParty(e.target.value)}
            />
            <Input
              placeholder="Bill number"
              value={filterBill}
              onChange={(e) => setFilterBill(e.target.value)}
            />
            <div className="flex gap-2">
              <Input
                type="date"
                value={filterFrom}
                onChange={(e) => setFilterFrom(e.target.value)}
                aria-label="From date"
              />
              <Input
                type="date"
                value={filterTo}
                onChange={(e) => setFilterTo(e.target.value)}
                aria-label="To date"
              />
            </div>
          </div>

          {listError && (
            <div role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 mb-4">
              {listError}
            </div>
          )}

          {loading ? (
            <div className="flex items-center gap-2 text-white/50 text-sm py-16 justify-center">
              <Spinner className="h-4 w-4" />
              Loading history…
            </div>
          ) : dispatches.length === 0 ? (
            <div className="glass-card p-12 flex flex-col items-center text-center">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-brand-blue/15 to-brand-fuchsia/15 flex items-center justify-center mb-4">
                <PackageOpen className="h-7 w-7 text-brand-blue" />
              </div>
              <p className="text-white/60 text-sm mb-1">No dispatches found</p>
              <p className="text-white/35 text-xs">
                {filterItemName || filterParty || filterBill || filterFrom || filterTo
                  ? "Try different filters."
                  : "Dispatch an item above to start building history."}
              </p>
            </div>
          ) : (
            <div className="glass-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-left text-white/40 text-xs uppercase tracking-wide">
                      <th className="px-5 py-3 font-medium">Item</th>
                      <th className="px-5 py-3 font-medium">Qty</th>
                      <th className="px-5 py-3 font-medium">Party</th>
                      <th className="px-5 py-3 font-medium">Bill #</th>
                      <th className="px-5 py-3 font-medium hidden md:table-cell">Date</th>
                      <th className="px-5 py-3 font-medium hidden lg:table-cell">Checked by</th>
                      <th className="px-5 py-3 font-medium hidden lg:table-cell">Stock after</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {dispatches.map((d) => (
                      <tr key={d.id} className="hover:bg-white/[0.03] transition-colors">
                        <td className="px-5 py-3.5 font-medium text-white">{d.itemName}</td>
                        <td className="px-5 py-3.5 text-white/80">{d.quantity}</td>
                        <td className="px-5 py-3.5 text-white/60">{d.partyName}</td>
                        <td className="px-5 py-3.5 text-white/60">{d.billNumber}</td>
                        <td className="px-5 py-3.5 hidden md:table-cell text-white/40 text-xs">
                          {new Date(d.dispatchDate).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-3.5 hidden lg:table-cell text-white/40 text-xs">
                          {d.checkedBy || "—"}
                        </td>
                        <td className="px-5 py-3.5 hidden lg:table-cell text-white/60">
                          {d.stockRemainingAfter}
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
      </div>
    </AppShell>
  );
}
