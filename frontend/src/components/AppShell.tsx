import { useState, type ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Boxes,
  LayoutDashboard,
  Package,
  Truck,
  FileBarChart,
  LogOut,
  Settings as SettingsIcon,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/inventory", label: "Inventory", icon: Package },
  { to: "/dispatch", label: "Dispatch", icon: Truck },
  { to: "/reports", label: "Reports", icon: FileBarChart },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-white/[0.08] bg-white/[0.02] px-4 py-6">
        <SidebarContent
          onNavigate={() => {}}
          onLogout={handleLogout}
          userEmail={user?.email}
        />
      </aside>

      {/* Mobile top bar + drawer */}
      <div className="md:hidden fixed top-0 inset-x-0 z-40 flex items-center justify-between px-4 py-3 bg-base-950/80 backdrop-blur-lg border-b border-white/[0.08]">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-brand-indigo to-brand-violet flex items-center justify-center">
            <Boxes className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold tracking-tight">Inventory</span>
        </div>
        <button
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
          className="h-9 w-9 rounded-lg flex items-center justify-center text-white/70 hover:bg-white/10"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="md:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-64 bg-base-950 border-r border-white/[0.08] px-4 py-6 flex flex-col"
            >
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="self-end mb-4 h-8 w-8 rounded-lg flex items-center justify-center text-white/60 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
              <SidebarContent
                onNavigate={() => setMobileOpen(false)}
                onLogout={handleLogout}
                userEmail={user?.email}
              />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1 min-w-0 pt-16 md:pt-0">
        <div className="px-4 sm:px-8 py-8">{children}</div>
      </main>
    </div>
  );
}

function SidebarContent({
  onNavigate,
  onLogout,
  userEmail,
}: {
  onNavigate: () => void;
  onLogout: () => void;
  userEmail?: string;
}) {
  return (
    <div className="flex flex-col h-full">
      <div className="hidden md:flex items-center gap-2.5 mb-8 px-2">
        <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-brand-indigo to-brand-violet flex items-center justify-center shadow-glow">
          <Boxes className="h-5 w-5 text-white" />
        </div>
        <span className="font-bold text-lg tracking-tight">Inventory</span>
      </div>

      <nav className="flex-1 space-y-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150",
                isActive
                  ? "bg-gradient-to-r from-brand-indigo/25 to-brand-violet/25 text-white border border-brand-violet/30 shadow-glow"
                  : "text-white/55 hover:text-white hover:bg-white/[0.06] hover:translate-x-0.5"
              )
            }
          >
            <Icon className="h-4.5 w-4.5" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="pt-4 mt-4 border-t border-white/[0.08] space-y-1">
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
              isActive
                ? "bg-white/[0.08] text-white"
                : "text-white/55 hover:text-white hover:bg-white/[0.06]"
            )
          }
        >
          <SettingsIcon className="h-4.5 w-4.5" />
          Account
        </NavLink>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/55 hover:text-red-300 hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="h-4.5 w-4.5" />
          Log out
        </button>
        {userEmail && (
          <p className="px-3 pt-2 text-xs text-white/30 truncate">{userEmail}</p>
        )}
      </div>
    </div>
  );
}
