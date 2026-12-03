import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  Camera,
  CircleAlert,
  LocateFixed,
  Loader2,
  MapPin,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { creerSignalement, verifierDoublons } from "@/api/signalements.api";
import { AppShell } from "@/components/layout/AppShell";
import { Reveal } from "@/components/motion/Reveal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  COMMUNES_ABIDJAN,
  enregistrerCommune,
  lireCommune,
  type CommuneAbidjan,
} from "@/lib/communes";
import { motionTokens } from "@/lib/motion-tokens";
import { formatDate } from "@/lib/statuts";
import type { Signalement } from "@/types";

export const Route = createFileRoute("/_auth/citoyen/nouveau")({
  head: () => ({
    meta: [
      { title: "Nouveau signalement — PropreCI" },
      {
        name: "description",
        content: "Signalez un dépôt sauvage avec photo et GPS.",
      },
      { property: "og:title", content: "Nouveau signalement — PropreCI" },
      { property: "og:description", content: "Signaler un dépôt sauvage." },
    ],
  }),
  component: Nouveau,
});

const TAILLE_MAX = 1280;
const QUALITE_JPEG = 0.75;

type Photo = { file: File; apercu: string };
type Champ = "commune" | "description" | "photo" | "position" | "envoi";
type Erreurs = Partial<Record<Champ, string | undefined>>;

function capturer(video: HTMLVideoElement): Promise<Photo> {
  if (!video.videoWidth || !video.videoHeight) {
    throw new Error("La caméra n'est pas encore prête. Réessayez.");
  }
  const echelle = Math.min(1, TAILLE_MAX / Math.max(video.videoWidth, video.videoHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(video.videoWidth * echelle);
  canvas.height = Math.round(video.videoHeight * echelle);
  const contexte = canvas.getContext("2d");
  if (!contexte) throw new Error("Impossible de capturer l'image");
  contexte.drawImage(video, 0, 0, canvas.width, canvas.height);
  const apercu = canvas.toDataURL("image/jpeg", QUALITE_JPEG);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve({
              file: new File([blob], "photo.jpg", { type: "image/jpeg" }),
              apercu,
            })
          : reject(new Error("Image illisible")),
      "image/jpeg",
      QUALITE_JPEG,
    );
  });
}

function messageErreurCamera(err: unknown): string {
  const nom = err instanceof DOMException ? err.name : "";
  if (nom === "NotAllowedError" || nom === "PermissionDeniedError") {
    return "Autorisez l'accès à l'appareil photo dans votre navigateur.";
  }
  if (nom === "NotFoundError" || nom === "DevicesNotFoundError") {
    return "Aucun appareil photo détecté sur cet appareil.";
  }
  if (nom === "NotReadableError" || nom === "TrackStartError") {
    return "L'appareil photo est déjà utilisé par une autre application.";
  }
  return "Impossible d'ouvrir l'appareil photo. Vérifiez les autorisations et utilisez HTTPS.";
}

function Nouveau() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [description, setDescription] = useState("");
  const [commune, setCommune] = useState<CommuneAbidjan | "">(() => lireCommune());
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [latSaisie, setLatSaisie] = useState("");
  const [lngSaisie, setLngSaisie] = useState("");
  const [erreurs, setErreurs] = useState<Erreurs>({});
  const [confirmation, setConfirmation] = useState<Signalement | null>(null);
  const [doublons, setDoublons] = useState<Signalement[]>([]);
  const [localisation, setLocalisation] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [ouvertureCamera, setOuvertureCamera] = useState(false);
  const [captureEnCours, setCaptureEnCours] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fluxRef = useRef<MediaStream | null>(null);
  const boutonCaptureRef = useRef<HTMLButtonElement>(null);
  const boutonOuvrirRef = useRef<HTMLButtonElement>(null);
  const monteRef = useRef(true);
  const ouvertureRef = useRef(false);
  const ouvertureEchecRef = useRef(false);
  const captureRef = useRef(false);
  const generationRef = useRef(0);
  const cameraEtaitActiveRef = useRef(false);

  const arreterCamera = useCallback(() => {
    generationRef.current += 1;
    fluxRef.current?.getTracks().forEach((piste) => piste.stop());
    fluxRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
  }, []);

  useEffect(() => {
    monteRef.current = true;
    return () => {
      monteRef.current = false;
      arreterCamera();
    };
  }, [arreterCamera]);

  useEffect(() => {
    if (!ouvertureCamera && ouvertureEchecRef.current) {
      ouvertureEchecRef.current = false;
      boutonOuvrirRef.current?.focus();
    }
  }, [ouvertureCamera]);

  useEffect(() => {
    if (!cameraActive) {
      if (cameraEtaitActiveRef.current) boutonOuvrirRef.current?.focus();
      cameraEtaitActiveRef.current = false;
      return;
    }
    cameraEtaitActiveRef.current = true;
    const video = videoRef.current;
    const flux = fluxRef.current;
    if (!video || !flux) return;
    video.srcObject = flux;
    const surFin = () => {
      if (!monteRef.current) return;
      toast.error("L'appareil photo s'est déconnecté. Réessayez.");
      arreterCamera();
    };
    flux.getVideoTracks().forEach((piste) => piste.addEventListener("ended", surFin));
    void video.play().catch(() => {
      toast.error("Impossible d'afficher l'appareil photo.");
      arreterCamera();
    });
    boutonCaptureRef.current?.focus();
    return () => {
      flux.getVideoTracks().forEach((piste) => piste.removeEventListener("ended", surFin));
    };
  }, [cameraActive, arreterCamera]);

  async function ouvrirCamera() {
    if (ouvertureRef.current) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      const message = "Appareil photo indisponible : utilisez un navigateur en HTTPS ou localhost.";
      setErreurs((precedent) => ({ ...precedent, photo: message }));
      toast.error(message);
      return;
    }
    ouvertureRef.current = true;
    arreterCamera();
    setOuvertureCamera(true);
    try {
      const flux = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      if (!monteRef.current) {
        flux.getTracks().forEach((piste) => piste.stop());
        return;
      }
      fluxRef.current = flux;
      setPhoto(null);
      setErreurs((precedent) => ({ ...precedent, photo: undefined }));
      setCameraActive(true);
    } catch (err) {
      ouvertureEchecRef.current = true;
      const message = messageErreurCamera(err);
      setErreurs((precedent) => ({ ...precedent, photo: message }));
      toast.error(message);
    } finally {
      ouvertureRef.current = false;
      setOuvertureCamera(false);
    }
  }

  async function prendrePhoto() {
    const video = videoRef.current;
    if (!video || captureRef.current) return;
    captureRef.current = true;
    setCaptureEnCours(true);
    const generation = generationRef.current;
    try {
      const resultat = await capturer(video);
      if (generationRef.current === generation && monteRef.current) {
        setPhoto(resultat);
        setErreurs((precedent) => ({ ...precedent, photo: undefined }));
        arreterCamera();
      }
    } catch (err) {
      const message = (err as Error).message;
      setErreurs((precedent) => ({ ...precedent, photo: message }));
      toast.error(message);
    } finally {
      captureRef.current = false;
      setCaptureEnCours(false);
    }
  }

  function localiser() {
    if (!navigator.geolocation) {
      const message = "Géolocalisation indisponible sur cet appareil.";
      setErreurs((precedent) => ({ ...precedent, position: message }));
      toast.error(message);
      return;
    }
    setLocalisation(true);
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        const lat = p.coords.latitude;
        const lng = p.coords.longitude;
        setPos({ lat, lng });
        setLatSaisie(String(lat));
        setLngSaisie(String(lng));
        setErreurs((precedent) => ({ ...precedent, position: undefined }));
        try {
          setDoublons(await verifierDoublons(lat, lng));
        } catch (err) {
          const message = (err as Error).message;
          setErreurs((precedent) => ({ ...precedent, position: message }));
          toast.error(message);
        } finally {
          setLocalisation(false);
        }
      },
      () => {
        const message = "Impossible d'obtenir votre position. Autorisez la localisation.";
        setErreurs((precedent) => ({ ...precedent, position: message }));
        toast.error(message);
        setLocalisation(false);
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  const envoi = useMutation({
    mutationFn: () =>
      creerSignalement({
        description,
        commune,
        photo: photo!.file,
        photoApercu: photo!.apercu,
        latitude: pos!.lat,
        longitude: pos!.lng,
      }),
    onSuccess: (signalement) => {
      qc.invalidateQueries({ queryKey: ["signalements"] });
      setConfirmation(signalement);
      toast.success("Signalement envoyé, merci !");
    },
    onError: (e) => {
      setErreurs((precedent) => ({ ...precedent, envoi: e.message }));
      toast.error(e.message);
    },
  });

  function mettreCoordonnee(champ: "lat" | "lng", valeur: string) {
    if (champ === "lat") setLatSaisie(valeur);
    else setLngSaisie(valeur);

    const latitude = champ === "lat" ? valeur : latSaisie;
    const longitude = champ === "lng" ? valeur : lngSaisie;
    const lat = Number(latitude);
    const lng = Number(longitude);
    const complete =
      latitude.trim() !== "" &&
      longitude.trim() !== "" &&
      Number.isFinite(lat) &&
      Number.isFinite(lng);

    setPos(complete ? { lat, lng } : null);
    setErreurs((precedent) => ({ ...precedent, position: undefined }));
  }

  function reinitialiser() {
    setConfirmation(null);
    setPhoto(null);
    setDescription("");
    setLatSaisie("");
    setLngSaisie("");
    setPos(null);
    setDoublons([]);
    setErreurs({});
  }

  function soumettre(e: FormEvent) {
    e.preventDefault();
    const suivantes: Erreurs = {};
    if (!commune) suivantes.commune = "Choisissez la commune du dépôt.";
    if (description.trim().length < 10) {
      suivantes.description = "Décrivez le dépôt en au moins 10 caractères.";
    }
    if (!photo) suivantes.photo = "Prenez une photo du dépôt avec l'appareil photo.";
    if (
      !pos ||
      !Number.isFinite(pos.lat) ||
      !Number.isFinite(pos.lng) ||
      pos.lat < 5 ||
      pos.lat > 6 ||
      pos.lng < -5 ||
      pos.lng > -3
    ) {
      suivantes.position = "Ajoutez une position GPS valide à Abidjan.";
    }
    setErreurs(suivantes);

    if (Object.keys(suivantes).length > 0) {
      const premiereCible = suivantes.commune
        ? "commune-signalement"
        : suivantes.description
          ? "desc"
          : suivantes.photo
            ? "ouvrir-camera"
            : "lat";
      document.getElementById(premiereCible)?.focus();
      toast.error("Corrigez les champs indiqués.");
      return;
    }
    envoi.mutate();
  }

  if (confirmation) {
    return (
      <AppShell
        titre="Signalement envoyé"
        description="Votre signalement est enregistré et orienté vers la mairie concernée."
      >
        <Reveal
          distance={motionTokens.distance.sm}
          className="mx-auto max-w-2xl rounded-3xl border bg-card p-6 text-center shadow-surface sm:p-8"
        >
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <ShieldCheck className="size-7" aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-balance font-display text-2xl font-extrabold">
            Merci, votre signalement est transmis.
          </h2>
          <p className="mx-auto mt-2 max-w-md text-pretty text-sm leading-6 text-muted-foreground">
            Conservez ce reçu de quartier pour retrouver votre signalement dans votre suivi.
          </p>
          <p className="mt-5 text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
            Votre reçu
          </p>
          <p className="mt-1 font-display text-3xl font-extrabold tracking-[0.08em] text-primary tabular-nums">
            SIG-{String(confirmation.id).padStart(6, "0")}
          </p>
          <p className="mt-2 text-xs text-muted-foreground tabular-nums">
            Envoyé le {formatDate(confirmation.dateCreation)}
          </p>
          <div className="mt-7 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button onClick={() => navigate({ to: "/citoyen" })} className="min-h-12 font-bold">
              Voir mon suivi <ArrowUpRight aria-hidden="true" />
            </Button>
            <Button variant="outline" onClick={reinitialiser} className="min-h-12 font-bold">
              Signaler un autre dépôt
            </Button>
          </div>
        </Reveal>
      </AppShell>
    );
  }

  return (
    <AppShell
      titre="Nouveau signalement"
      description="Une photo et la position du dépôt suffisent pour alerter la mairie concernée."
    >
      <Reveal distance={motionTokens.distance.sm}>
        <form
          onSubmit={soumettre}
          className="mx-auto max-w-2xl space-y-5"
          aria-busy={envoi.isPending}
        >
          <section className="rounded-3xl border bg-card p-5 shadow-surface sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Camera className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-bold">Photo du dépôt</h2>
                <p
                  id="photo-aide"
                  className="mt-1 text-pretty text-sm leading-6 text-muted-foreground"
                >
                  Cadrez l'ensemble des déchets : la photo est prise à l'instant avec l'appareil
                  photo, sans import depuis la galerie.
                </p>
              </div>
            </div>
            {cameraActive ? (
              <div className="mt-5 overflow-hidden rounded-2xl border bg-black/90 p-3">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  aria-label="Aperçu en direct de l'appareil photo"
                  className="aspect-video w-full rounded-xl object-cover"
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    ref={boutonCaptureRef}
                    type="button"
                    className="min-h-11 flex-1 rounded-xl font-bold"
                    onClick={prendrePhoto}
                    disabled={captureEnCours}
                  >
                    {captureEnCours ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Camera aria-hidden="true" />
                    )}
                    {captureEnCours ? "Capture…" : "Prendre la photo"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 rounded-xl"
                    onClick={arreterCamera}
                    disabled={captureEnCours}
                  >
                    Annuler
                  </Button>
                </div>
              </div>
            ) : photo ? (
              <div className="mt-5 overflow-hidden rounded-2xl border bg-muted/30">
                <img
                  src={photo.apercu}
                  alt="Photo du dépôt prise à l'instant"
                  className="aspect-video w-full object-cover"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-primary">
                    <Camera className="size-4" aria-hidden="true" /> Photo prise à l'instant
                  </span>
                  <Button
                    ref={boutonOuvrirRef}
                    id="ouvrir-camera"
                    type="button"
                    variant="outline"
                    className="rounded-xl"
                    onClick={ouvrirCamera}
                    disabled={ouvertureCamera}
                  >
                    <RotateCcw className="size-4" aria-hidden="true" /> Reprendre
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-5 flex aspect-video flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed bg-muted/30 p-5 text-center transition-colors hover:border-primary/50 hover:bg-primary/5">
                <Camera className="size-8 text-primary" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Prendre la photo du dépôt</p>
                  <p className="text-xs text-muted-foreground">
                    Capture en direct uniquement — aucun import depuis la galerie.
                  </p>
                </div>
                <Button
                  ref={boutonOuvrirRef}
                  id="ouvrir-camera"
                  type="button"
                  className="min-h-11 rounded-xl px-5 font-bold"
                  onClick={ouvrirCamera}
                  disabled={ouvertureCamera}
                  aria-describedby="photo-aide"
                >
                  {ouvertureCamera ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Camera className="size-4" aria-hidden="true" />
                  )}
                  {ouvertureCamera ? "Ouverture…" : "Ouvrir l'appareil photo"}
                </Button>
              </div>
            )}
            {erreurs.photo && (
              <p
                id="photo-erreur"
                role="alert"
                className="mt-3 text-sm font-semibold text-destructive"
              >
                {erreurs.photo}
              </p>
            )}
          </section>

          <section className="rounded-3xl border bg-card p-5 shadow-surface sm:p-6">
            <h2 className="text-lg font-bold">Détails du dépôt</h2>
            <p id="desc-aide" className="mt-1 text-pretty text-sm leading-6 text-muted-foreground">
              Type de déchets, taille approximative, repère connu dans le quartier…
            </p>
            <div className="mt-4 space-y-1.5">
              <Label htmlFor="commune-signalement">Commune à Abidjan</Label>
              <select
                id="commune-signalement"
                required
                aria-invalid={Boolean(erreurs.commune)}
                aria-describedby={
                  erreurs.commune
                    ? "commune-signalement-aide commune-signalement-erreur"
                    : "commune-signalement-aide"
                }
                value={commune}
                onChange={(e) => {
                  const valeur = e.target.value as CommuneAbidjan | "";
                  setCommune(valeur);
                  enregistrerCommune(valeur);
                  setErreurs((precedent) => ({ ...precedent, commune: undefined }));
                }}
                className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm shadow-sm"
              >
                <option value="">Choisissez votre commune</option>
                {COMMUNES_ABIDJAN.map((nom) => (
                  <option key={nom} value={nom}>
                    {nom}
                  </option>
                ))}
              </select>
              <p id="commune-signalement-aide" className="text-xs text-muted-foreground">
                Commune enregistrée depuis votre espace citoyen, modifiable ici.
              </p>
              {erreurs.commune && (
                <p
                  id="commune-signalement-erreur"
                  role="alert"
                  className="text-xs font-semibold text-destructive"
                >
                  {erreurs.commune}
                </p>
              )}
            </div>
            <div className="mt-4 space-y-1.5">
              <Label htmlFor="desc">Description</Label>
              <Textarea
                id="desc"
                required
                minLength={10}
                rows={4}
                aria-invalid={Boolean(erreurs.description)}
                aria-describedby={erreurs.description ? "desc-aide desc-erreur" : "desc-aide"}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setErreurs((precedent) => ({ ...precedent, description: undefined }));
                }}
                placeholder="Ex. : sacs de déchets ménagers au bord du marché, côté rue…"
              />
              {erreurs.description && (
                <p id="desc-erreur" role="alert" className="text-xs font-semibold text-destructive">
                  {erreurs.description}
                </p>
              )}
            </div>
          </section>

          <section className="rounded-3xl border bg-card p-5 shadow-surface sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <MapPin className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-bold">Position</h2>
                <p className="mt-1 text-pretty text-sm leading-6 text-muted-foreground">
                  La position GPS permet d'envoyer le signalement à la bonne mairie.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              className="mt-5 min-h-11 w-full rounded-xl"
              onClick={localiser}
              disabled={localisation}
            >
              <LocateFixed
                className={localisation ? "size-4 animate-spin" : "size-4"}
                aria-hidden="true"
              />
              {localisation
                ? "Localisation…"
                : pos
                  ? "Actualiser ma position"
                  : "Utiliser ma position"}
            </Button>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="lat">Latitude</Label>
                <Input
                  id="lat"
                  inputMode="decimal"
                  type="number"
                  step="any"
                  placeholder="5.36"
                  aria-invalid={Boolean(erreurs.position)}
                  aria-describedby={
                    erreurs.position ? "position-aide position-erreur" : "position-aide"
                  }
                  value={latSaisie}
                  onChange={(e) => mettreCoordonnee("lat", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lng">Longitude</Label>
                <Input
                  id="lng"
                  inputMode="decimal"
                  type="number"
                  step="any"
                  placeholder="-4.00"
                  aria-invalid={Boolean(erreurs.position)}
                  aria-describedby={
                    erreurs.position ? "position-aide position-erreur" : "position-aide"
                  }
                  value={lngSaisie}
                  onChange={(e) => mettreCoordonnee("lng", e.target.value)}
                />
              </div>
            </div>
            <p
              id="position-aide"
              role="status"
              className="mt-3 text-xs text-muted-foreground tabular-nums"
            >
              {pos
                ? `Position enregistrée : ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`
                : "Position non renseignée."}
            </p>
            {erreurs.position && (
              <p
                id="position-erreur"
                role="alert"
                className="mt-2 text-sm font-semibold text-destructive"
              >
                {erreurs.position}
              </p>
            )}
            {doublons.length > 0 && (
              <p
                role="status"
                className="mt-4 flex items-start gap-2 rounded-xl bg-warning-soft p-3 text-pretty text-sm leading-6 text-warning-soft-foreground"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                Un dépôt a déjà été signalé à moins de 50 m ({doublons.length}). Vous pouvez quand
                même envoyer : la mairie regroupera les signalements.
              </p>
            )}
          </section>

          {erreurs.envoi && (
            <p
              role="alert"
              className="rounded-xl bg-destructive-soft p-3 text-sm font-semibold text-destructive-soft-foreground"
            >
              {erreurs.envoi}
            </p>
          )}
          <Button
            type="submit"
            size="lg"
            className="min-h-12 w-full rounded-xl font-bold shadow-raised active:scale-[0.98]"
            disabled={envoi.isPending}
          >
            {envoi.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Envoi…
              </>
            ) : (
              "Envoyer le signalement"
            )}
          </Button>
        </form>
      </Reveal>
    </AppShell>
  );
}
