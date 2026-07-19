import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  Layers,
  Archive,
  AlertTriangle,
  Search,
  Truck,
  ArrowUpRight,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { StatCard } from "@/components/StatCard";
import { CategoryManager } from "@/components/CategoryManager";
import { AppShell } from "@/components/AppShell";
import { api, ApiError, type DashboardSummary } from "@/lib/api";

export default function Dashboard() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  // Single source of truth: any mutation anywhere on this page re-fetches
  // the whole summary from the server, so every derived count (total
  // categories, total items, total stock, low stock, category cards) stays
  // in sync automatically instead of being patched by hand in several places.
  const refresh = useCallback(async () => {
    try {
      const res = await api.getDashboard();
      setData(res);
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't load the dashboard.");
    }
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  const filteredCategories = useMemo(() => {
    if (!data) return [];
    if (!search.trim()) return data.categoryCards;
    return data.categoryCards.filter((c) =>
      c.name.toLowerCase().includes(search.trim().toLowerCase())
    );
  }, [data, search]);

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-8">
        {loading && (
          <div className="flex items-center gap-2 text-white/50 text-sm py-10 justify-center">
            <Spinner className="h-4 w-4" />
            Loading dashboard…
          </div>
        )}

        {error && !loading && (
          <div role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        {data && !loading && (
          <>
            <div>
              <h1 className="heading-gradient text-2xl sm:text-3xl font-extrabold mb-1.5">Dashboard</h1>
              <p className="text-sm text-white/50">
                Here's what's happening across your inventory.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link to="/inventory" className="block">
                <StatCard label="Total items" value={data.totalItems} icon={Package} tone="violet" delay={0} clickable />
              </Link>
              <StatCard label="Categories" value={data.totalCategories} icon={Layers} tone="blue" delay={0.05} />
              <Link to="/inventory" className="block">
                <StatCard label="Total stock" value={data.totalStock} icon={Archive} tone="fuchsia" delay={0.1} clickable />
              </Link>
              <StatCard
                label={`Low stock (≤ ${data.lowStockThreshold})`}
                value={data.lowStockItems.length}
                icon={AlertTriangle}
                tone="amber"
                delay={0.15}
              />
            </div>

            <div className="relative max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/35" />
              <Input
                placeholder="Search categories…"
                className="pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <CategoryManager categories={filteredCategories} onMutated={refresh} />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  Low stock items
                </h2>
                {data.lowStockItems.length === 0 ? (
                  <div className="glass-card p-6 text-center text-white/45 text-sm">
                    Nothing low on stock right now.
                  </div>
                ) : (
                  <div className="glass-card divide-y divide-white/10 overflow-hidden">
                    {data.lowStockItems.map((item) => (
                      <div key={item.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-white/[0.03] transition-colors">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{item.name}</p>
                          <p className="text-xs text-white/40">{item.category?.name ?? "Uncategorized"}</p>
                        </div>
                        <span className="text-sm font-semibold text-amber-400 shrink-0 ml-3">
                          {item.quantity} {item.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Truck className="h-4 w-4 text-brand-blue" />
                  Recent dispatches
                </h2>
                {data.recentDispatches.length === 0 ? (
                  <div className="glass-card p-6 text-center text-white/45 text-sm">
                    No dispatches yet. They'll show up here once you start shipping items out.
                  </div>
                ) : (
                  <div className="glass-card divide-y divide-white/10 overflow-hidden">
                    {data.recentDispatches.map((d) => (
                      <div key={d.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-white/[0.03] transition-colors">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{d.itemName}</p>
                          <p className="text-xs text-white/40">
                            {d.partyName} · Bill #{d.billNumber}
                          </p>
                        </div>
                        <span className="text-sm font-semibold text-white/70 shrink-0 ml-3">
                          {d.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-5">
              <Link
                to="/inventory"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-violet hover:text-white transition-colors"
              >
                Go to inventory
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                to="/dispatch"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:text-white transition-colors"
              >
                Go to dispatch
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                to="/reports"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-fuchsia hover:text-white transition-colors"
              >
                Go to reports
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
