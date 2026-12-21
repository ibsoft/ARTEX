import { screenCatalogGrPartA } from "./screen-catalog.gr.a";
import { screenCatalogGrPartB } from "./screen-catalog.gr.b";

// Greek translations of screen-catalog.json, split in two parts so that they
// can be translated in parallel.
//
// The English catalog stays the source of truth: a key whose Greek value is
// still empty falls back to the English string.
export const screenCatalogGr: Record<string, string> = {
  ...screenCatalogGrPartA,
  ...screenCatalogGrPartB,
};
