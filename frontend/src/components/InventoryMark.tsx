export function InventoryMark({ mode = "login" }: { mode?: "login" | "signup" }) {
  const accent = mode === "login" ? "#17C7B4" : "#FF6452";
  const cols = 6;
  const rows = 6;
  const cell = 34;
  const gap = 6;
  const offset = 20;

  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = offset + c * (cell + gap);
      const y = offset + r * (cell + gap);
      const isHighlighted = (r + c) % 7 === (mode === "login" ? 2 : 4);
      cells.push({ x, y, isHighlighted, delay: (r * cols + c) * 0.04 });
    }
  }

  return (
    <svg viewBox="0 0 320 320" className="w-full h-full" role="img" aria-label="Inventory mark">
      <defs>
        <linearGradient id="cellFade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5F7F4" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#F5F7F4" stopOpacity="0.04" />
        </linearGradient>
      </defs>

      {cells.map((c, i) => (
        <rect
          key={i}
          x={c.x}
          y={c.y}
          width={cell}
          height={cell}
          rx={6}
          fill={c.isHighlighted ? accent : "url(#cellFade)"}
          fillOpacity={c.isHighlighted ? 0.85 : 1}
          className={c.isHighlighted ? "animate-pulse" : undefined}
          style={c.isHighlighted ? { animationDelay: `${c.delay}s`, animationDuration: "2.4s" } : undefined}
        />
      ))}
    </svg>
  );
}
