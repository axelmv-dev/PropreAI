import type { AnchorHTMLAttributes, ReactElement, ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({
    options,
    useSearch: () => ({ acces: false }),
  }),
  Link: ({
    to,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/auth/session", () => ({
  getSession: () => ({ utilisateur: { nom: "Ada Test" } }),
}));

vi.mock("@/api/signalements.api", () => ({
  listerSignalements: () => Promise.resolve([]),
}));

import { toast } from "sonner";
import { CLE_COMMUNE } from "@/lib/communes";
import { Route } from "./index";

const EspaceCitoyen = Route.options.component as () => ReactElement;

function rendre() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <EspaceCitoyen />
    </QueryClientProvider>,
  );
}

describe("Espace citoyen", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  it("demande la commune après connexion avant d'ouvrir le signalement", async () => {
    rendre();

    const select = screen.getByLabelText("Votre commune d'intervention");
    expect(select).toHaveValue("");
    expect(screen.getAllByRole("option")).toHaveLength(14);

    expect(screen.queryByRole("link", { name: /Créer un signalement/ })).not.toBeInTheDocument();
    const bouton = screen.getByRole("button", { name: /Créer un signalement/ });
    expect(bouton).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(bouton);
    expect(select).toHaveFocus();
    expect(toast.error).toHaveBeenCalledWith("Choisissez d'abord votre commune à Abidjan.");

    const boutonVide = await screen.findByRole("button", { name: /Signaler un dépôt/ });
    expect(boutonVide).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(boutonVide);
    expect(select).toHaveFocus();

    fireEvent.change(select, { target: { value: "Marcory" } });
    expect(sessionStorage.getItem(CLE_COMMUNE)).toBe("Marcory");
    expect(screen.getByRole("link", { name: /Créer un signalement/ })).toHaveAttribute(
      "href",
      "/citoyen/nouveau",
    );
  });
});
