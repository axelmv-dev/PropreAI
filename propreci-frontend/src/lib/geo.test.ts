import { describe, expect, it } from "vitest";
import { trouverDoublons } from "./geo";

const base = { latitude: 5.36, longitude: -3.98 };
describe("détection des doublons", () => {
  it("signale un dépôt ouvert à moins de 50 m", () => {
    expect(trouverDoublons([{ ...base, statut: "SIGNALE" }], 5.3603, -3.98)).toHaveLength(1);
  });
  it("ignore un dépôt à plus de 50 m", () => {
    expect(trouverDoublons([{ ...base, statut: "SIGNALE" }], 5.361, -3.98)).toHaveLength(0);
  });
  it("ignore un dépôt déjà résolu au même endroit", () => {
    expect(trouverDoublons([{ ...base, statut: "RESOLU" }], 5.36, -3.98)).toHaveLength(0);
  });
});
