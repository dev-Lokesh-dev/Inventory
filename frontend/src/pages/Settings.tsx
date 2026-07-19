import { AppShell } from "@/components/AppShell";
import { CompanyPreferences } from "@/components/CompanyPreferences";
import ChangePassword from "./ChangePassword";

export default function Settings() {
  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="heading-gradient text-2xl sm:text-3xl font-extrabold mb-1.5">Account</h1>
          <p className="text-sm text-white/50">
            Manage your company details, low stock threshold, and password.
          </p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <CompanyPreferences />
          <ChangePassword />
        </div>
      </div>
    </AppShell>
  );
}
