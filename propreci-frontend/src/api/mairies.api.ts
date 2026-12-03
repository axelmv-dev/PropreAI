import type { Mairie } from "@/types";
import { http } from "./http";

export function listerMairies(): Promise<Mairie[]> {
  return http<Mairie[]>("/api/mairies");
}
