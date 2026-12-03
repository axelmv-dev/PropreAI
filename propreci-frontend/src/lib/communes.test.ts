import { beforeEach, describe, expect, it } from "vitest";
import { COMMUNES_ABIDJAN, CLE_COMMUNE, enregistrerCommune, lireCommune } from "./communes";

describe("communes d'Abidjan", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("propose les 13 communes du district", () => {
    expect(COMMUNES_ABIDJAN).toHaveLength(13);
    expect(COMMUNES_ABIDJAN).toContain("Cocody");
    expect(COMMUNES_ABIDJAN).toContain("Anyama");
    expect(COMMUNES_ABIDJAN).toContain("Songon");
  });

  it("retrouve la commune enregistrée", () => {
    enregistrerCommune("Yopougon");
    expect(sessionStorage.getItem(CLE_COMMUNE)).toBe("Yopougon");
    expect(lireCommune()).toBe("Yopougon");
  });

  it("ignore une valeur qui n'est pas une commune d'Abidjan", () => {
    sessionStorage.setItem(CLE_COMMUNE, "Paris");
    expect(lireCommune()).toBe("");
  });

  it("permet d'effacer la commune", () => {
    enregistrerCommune("Cocody");
    enregistrerCommune("");
    expect(sessionStorage.getItem(CLE_COMMUNE)).toBeNull();
    expect(lireCommune()).toBe("");
  });
});
