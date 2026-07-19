import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "violet",
  delay = 0,
  clickable = false,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: "violet" | "blue" | "fuchsia" | "amber";
  delay?: number;
  clickable?: boolean;
}) {
  const toneClasses: Record<string, string> = {
    violet: "bg-brand-violet/15 text-brand-violet ring-1 ring-brand-violet/20",
    blue: "bg-brand-blue/15 text-brand-blue ring-1 ring-brand-blue/20",
    fuchsia: "bg-brand-fuchsia/15 text-brand-fuchsia ring-1 ring-brand-fuchsia/20",
    amber: "bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/20",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
      className={`glass-card p-5 flex items-center gap-4 ${clickable ? "glass-card-interactive cursor-pointer" : ""}`}
    >
      <div className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${toneClasses[tone]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-white leading-none mb-1">{value}</p>
        <p className="text-xs text-white/45 truncate">{label}</p>
      </div>
    </motion.div>
  );
}
