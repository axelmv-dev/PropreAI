import type { AnchorHTMLAttributes, ReactElement, ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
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

import { Route } from "./index";

const Accueil = Route.options.component as () => ReactElement;

describe("Page d'accueil", () => {
  it("n'expose pas l'espace mairie et laisse l'accès au signalement", () => {
    render(<Accueil />);
    expect(screen.queryByText("Espace mairie")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Votre commune à Abidjan")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Je signale un dépôt" })).toHaveAttribute(
      "href",
      "/inscription",
    );
  });
});
