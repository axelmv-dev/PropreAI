import { createFileRoute, Outlet } from "@tanstack/react-router";
import { exigerRole } from "@/auth/guard";

export const Route = createFileRoute("/_auth/citoyen")({
  beforeLoad: () => exigerRole("CITOYEN"),
  component: () => <Outlet />,
});
