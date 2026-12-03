import { MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { formatDate, STATUTS } from "@/lib/statuts";
import type { Signalement } from "@/types";
import { StatutBadge } from "./StatutBadge";

export function SignalementCarte({ s, children }: { s: Signalement; children?: ReactNode }) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-surface transition-[box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-raised motion-reduce:transform-none">
      <img
        src={s.photoUrl}
        alt={`Photo du dépôt signalé le ${formatDate(s.dateCreation)}`}
        className="aspect-video w-full object-cover"
        loading="lazy"
        decoding="async"
      />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatutBadge statut={s.statut} />
          <time className="text-xs text-muted-foreground tabular-nums" dateTime={s.dateCreation}>
            {formatDate(s.dateCreation)}
          </time>
        </div>
        <p className="text-pretty text-sm leading-6">{s.description}</p>
        <a
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-primary underline-offset-4 hover:underline"
          target="_blank"
          rel="noreferrer"
          aria-label={`Voir la position sur OpenStreetMap : ${s.latitude.toFixed(5)}, ${s.longitude.toFixed(5)}`}
          href={`https://www.openstreetmap.org/?mlat=${s.latitude}&mlon=${s.longitude}#map=18/${s.latitude}/${s.longitude}`}
        >
          <MapPin className="size-3.5" aria-hidden="true" />
          <span className="tabular-nums">
            {s.latitude.toFixed(5)}, {s.longitude.toFixed(5)}
          </span>
        </a>
        {s.doublonDeId && (
          <p className="rounded-lg bg-accent-soft px-3 py-2 text-xs font-semibold text-accent-soft-foreground">
            Doublon possible du signalement n°{s.doublonDeId}
          </p>
        )}
        {s.historique.length > 0 && (
          <ol className="mt-auto space-y-2 border-t pt-3 text-xs text-muted-foreground">
            {s.historique.map((h, i) => (
              <li key={`${h.statut}-${h.date}-${i}`} className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-foreground">{STATUTS[h.statut].label}</span>
                <time className="tabular-nums" dateTime={h.date}>
                  {formatDate(h.date)}
                </time>
                {h.commentaire && <span className="text-pretty">— {h.commentaire}</span>}
              </li>
            ))}
          </ol>
        )}
        {children}
      </div>
    </article>
  );
}
