import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getSession } from "@/auth/session";

export const Route = createFileRoute("/_auth")({
  ssr: false,
  beforeLoad: () => {
    if (!getSession()) throw redirect({ to: "/connexion" });
  },
  component: () => <Outlet />,
});
