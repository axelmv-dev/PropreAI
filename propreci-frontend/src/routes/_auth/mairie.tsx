import { createFileRoute, Outlet } from "@tanstack/react-router";
import { exigerRole } from "@/auth/guard";

export const Route = createFileRoute("/_auth/mairie")({
  beforeLoad: () => exigerRole("RESPONSABLE_MAIRIE"),
  component: () => <Outlet />,
});
