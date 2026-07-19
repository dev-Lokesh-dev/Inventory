import { useEffect, useState, type FormEvent } from "react";
import { Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { api, ApiError } from "@/lib/api";

export function CompanyPreferences() {
  const [companyName, setCompanyName] = useState("");
  const [lowStockThreshold, setLowStockThreshold] = useState("10");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api
      .getSettings()
      .then((res) => {
        setCompanyName(res.settings.companyName);
        setLowStockThreshold(String(res.settings.lowStockThreshold));
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Couldn't load settings."))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const threshold = Number(lowStockThreshold);
    if (Number.isNaN(threshold) || threshold < 0) {
      setError("Low stock threshold must be a number of 0 or more.");
      return;
    }

    setSaving(true);
    try {
      await api.updateSettings({ companyName: companyName.trim(), lowStockThreshold: threshold });
      setSuccess("Saved.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="glass-card p-6 sm:p-7 max-w-md">
      <div className="flex items-center gap-2 mb-1">
        <Building2 className="h-4.5 w-4.5 text-brand-blue" />
        <h2 className="text-lg font-bold text-white">Company & preferences</h2>
      </div>
      <p className="text-sm text-white/50 mb-6">
        Your company name appears as the header on every PDF report. The low
        stock threshold controls which items show up as "low stock" on the
        dashboard and in reports.
      </p>

      {loading ? (
        <div className="flex items-center gap-2 text-white/50 text-sm py-4">
          <Spinner className="h-4 w-4" />
          Loading…
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <Label htmlFor="companyName">Company name</Label>
            <Input
              id="companyName"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Your company name"
              maxLength={120}
            />
          </div>
          <div>
            <Label htmlFor="lowStockThreshold">Low stock threshold</Label>
            <Input
              id="lowStockThreshold"
              type="number"
              min="0"
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(e.target.value)}
            />
            <p className="text-xs text-white/35 mt-1.5">
              Items at or below this quantity are flagged as low stock.
            </p>
          </div>

          {error && (
            <div role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}
          {success && (
            <div role="status" className="text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3.5 py-2.5">
              {success}
            </div>
          )}

          <Button type="submit" disabled={saving}>
            {saving && <Spinner className="h-4 w-4" />}
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </form>
      )}
    </div>
  );
}
