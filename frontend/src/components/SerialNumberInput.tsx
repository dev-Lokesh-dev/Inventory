import { useState, type KeyboardEvent } from "react";
import { X } from "lucide-react";

export function SerialNumberInput({
  value,
  onChange,
}: {
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState("");

  const commit = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (!value.includes(trimmed)) {
      onChange([...value, trimmed]);
    }
    setDraft("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commit();
    } else if (e.key === "Backspace" && !draft && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div>
      <div className="glass-input flex flex-wrap gap-1.5 items-center py-2 min-h-[42px]">
        {value.map((serial) => (
          <span
            key={serial}
            className="inline-flex items-center gap-1 rounded-md bg-brand-violet/15 text-brand-violet text-xs font-medium pl-2 pr-1 py-1"
          >
            {serial}
            <button
              type="button"
              onClick={() => onChange(value.filter((s) => s !== serial))}
              aria-label={`Remove ${serial}`}
              className="hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={commit}
          placeholder={value.length === 0 ? "e.g. 1, 2, 3 or A, B, C — press Enter" : ""}
          className="flex-1 min-w-[120px] bg-transparent outline-none text-sm text-white placeholder:text-white/35"
        />
      </div>
      <p className="text-xs text-white/35 mt-1.5">
        Sorted automatically. Optional — leave blank if you don't track individual serials.
      </p>
    </div>
  );
}
