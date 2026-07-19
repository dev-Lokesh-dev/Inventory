import { useEffect, useState } from "react";
import { FileText, FileSpreadsheet, FileDown, Download, SlidersHorizontal } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ReportFiltersDrawer } from "@/components/ReportFiltersDrawer";
import { api, ApiError, type Category, type ReportFilters } from "@/lib/api";

type Job = "pdf" | "csv-inventory" | "csv-dispatch" | "excel" | null;

const EMPTY_FILTERS: ReportFilters = { categories: [] };

function countActiveFilters(f: ReportFilters): number {
  let n = 0;
  if (f.categories && f.categories.length > 0) n++;
  if (f.minQuantity) n++;
  if (f.maxQuantity) n++;
  if (f.from) n++;
  if (f.to) n++;
  if (f.lowStockOnly) n++;
  if (f.partyName) n++;
  if (f.billNumber) n++;
  return n;
}

export default function Reports() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<ReportFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<ReportFilters>(EMPTY_FILTERS);

  const [running, setRunning] = useState<Job>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.listCategories().then((res) => setCategories(res.categories)).catch(() => {});
  }, []);

  const openDrawer = () => {
    setDraftFilters(appliedFilters);
    setDrawerOpen(true);
  };

  const handleApply = () => {
    setAppliedFilters(draftFilters);
    setDrawerOpen(false);
  };

  const handleReset = () => {
    setDraftFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setDrawerOpen(false);
  };

  const run = async (job: Exclude<Job, null>, action: () => Promise<void>) => {
    setError("");
    setRunning(job);
    try {
      await action();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't generate the file.");
    } finally {
      setRunning(null);
    }
  };

  const activeCount = countActiveFilters(appliedFilters);

  const cards = [
    {
      id: "pdf" as const,
      icon: FileText,
      tone: "from-brand-indigo to-brand-violet",
      title: "PDF Report",
      description: "Company header, summary, full inventory table, and dispatch history — landscape, print-ready.",
      action: () => run("pdf", () => api.downloadPdfReport(appliedFilters)),
      buttonLabel: "Download PDF",
    },
    {
      id: "excel" as const,
      icon: FileSpreadsheet,
      tone: "from-brand-blue to-brand-fuchsia",
      title: "Excel Workbook",
      description: "One .xlsx file with Inventory and Dispatch on separate sheets.",
      action: () => run("excel", () => api.downloadExcel(appliedFilters)),
      buttonLabel: "Download Excel",
    },
    {
      id: "csv-inventory" as const,
      icon: FileDown,
      tone: "from-brand-fuchsia to-brand-indigo",
      title: "Inventory CSV",
      description: "Every item, category, quantity, unit, and serial number.",
      action: () => run("csv-inventory", () => api.downloadCsv("inventory", appliedFilters)),
      buttonLabel: "Download CSV",
    },
    {
      id: "csv-dispatch" as const,
      icon: FileDown,
      tone: "from-brand-violet to-brand-blue",
      title: "Dispatch CSV",
      description: "Full dispatch history with party, bill number, and dates.",
      action: () => run("csv-dispatch", () => api.downloadCsv("dispatch", appliedFilters)),
      buttonLabel: "Download CSV",
    },
  ];

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="heading-gradient text-2xl sm:text-3xl font-extrabold mb-1.5">Reports</h1>
            <p className="text-sm text-white/50">
              Export your data as a polished PDF report, an Excel workbook, or plain CSV.
            </p>
          </div>
          <Button variant="ghost" onClick={openDrawer}>
            <SlidersHorizontal className="h-4 w-4" />
            Filters
            {activeCount > 0 && (
              <span className="ml-1 h-5 min-w-5 px-1 rounded-full bg-brand-violet text-white text-xs font-bold flex items-center justify-center">
                {activeCount}
              </span>
            )}
          </Button>
        </div>

        {activeCount > 0 && (
          <p className="text-xs text-white/40">
            {activeCount} filter{activeCount === 1 ? "" : "s"} applied to every export below.
          </p>
        )}

        {error && (
          <div role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {cards.map((card) => (
            <div key={card.id} className="glass-card glass-card-interactive p-6 flex flex-col">
              <div
                className={`h-11 w-11 rounded-xl bg-gradient-to-br ${card.tone} flex items-center justify-center shadow-glow mb-4`}
              >
                <card.icon className="h-5 w-5 text-white" />
              </div>
              <h2 className="text-white font-bold mb-1">{card.title}</h2>
              <p className="text-sm text-white/50 mb-5 flex-1">{card.description}</p>
              <Button onClick={card.action} disabled={running !== null} className="self-start">
                {running === card.id ? <Spinner className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                {running === card.id ? "Preparing…" : card.buttonLabel}
              </Button>
            </div>
          ))}
        </div>
      </div>

      <ReportFiltersDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        categories={categories}
        draft={draftFilters}
        onDraftChange={setDraftFilters}
        onApply={handleApply}
        onReset={handleReset}
      />
    </AppShell>
  );
}
