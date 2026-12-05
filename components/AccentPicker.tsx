"use client";

const COLORS = ["#1f2937", "#059669", "#2563eb", "#7c3aed", "#db2777", "#dc2626", "#ea580c", "#0d9488"];

export default function AccentPicker({ value, onChange }: { value?: string; onChange: (c: string) => void }) {
  const current = value ?? COLORS[0];
  return (
    <div>
      <p className="text-xs font-medium text-gray-500">Brand Color</p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        {COLORS.map((c) => (
          <button key={c} title={c} onClick={() => onChange(c)} style={{ backgroundColor: c }}
            className={`h-6 w-6 rounded-full ${current === c ? "ring-2 ring-offset-2 ring-gray-400" : ""}`} />
        ))}
        <input type="color" value={current} onChange={(e) => onChange(e.target.value)}
          className="h-6 w-8 cursor-pointer rounded border border-gray-300" title="Custom color" />
      </div>
    </div>
  );
}
