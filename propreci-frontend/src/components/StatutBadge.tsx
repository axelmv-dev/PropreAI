import { STATUTS } from "@/lib/statuts";
import type { Statut } from "@/types";
export function StatutBadge({ statut }: { statut: Statut }) {
  const s = STATUTS[statut];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${s.className}`}
    >
      {s.label}
    </span>
  );
}
