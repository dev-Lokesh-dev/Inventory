import { useEffect, useRef, useState } from "react";
import { Search, ChevronDown } from "lucide-react";
import { api, type InventoryItem } from "@/lib/api";

export function ItemPicker({
  value,
  onChange,
}: {
  value: InventoryItem | null;
  onChange: (item: InventoryItem) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<InventoryItem[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    const t = setTimeout(() => {
      api
        .listInventory({ search: query, limit: 8 })
        .then((res) => setResults(res.items))
        .finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(t);
  }, [query, open]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="glass-input flex items-center justify-between text-left"
      >
        <span className={value ? "text-white" : "text-white/35"}>
          {value ? value.name : "Search and select an item…"}
        </span>
        <ChevronDown className="h-4 w-4 text-white/35 shrink-0" />
      </button>

      {value && (
        <p className="text-xs text-white/40 mt-1.5">
          {value.quantity} {value.unit} available in {value.category?.name ?? "—"}
        </p>
      )}

      {open && (
        <div className="absolute z-30 mt-2 w-full max-h-64 overflow-y-auto rounded-xl border border-white/[0.12] bg-[#0F1E22] shadow-glass p-2">
          <div className="relative mb-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/35" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type to search…"
              className="w-full rounded-lg bg-white/[0.06] border border-white/[0.1] pl-9 pr-3 py-2 text-sm text-white placeholder:text-white/35 outline-none"
            />
          </div>

          {loading ? (
            <p className="text-xs text-white/35 px-2 py-3">Searching…</p>
          ) : results.length === 0 ? (
            <p className="text-xs text-white/35 px-2 py-3">No items found.</p>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onChange(item);
                  setOpen(false);
                  setQuery("");
                }}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.08] transition-colors"
              >
                <p className="text-sm text-white font-medium">{item.name}</p>
                <p className="text-xs text-white/40">
                  {item.category?.name ?? "—"} · {item.quantity} {item.unit} available
                </p>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
