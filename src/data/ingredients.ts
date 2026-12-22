import type { MoleculeKind } from "@/components/Molecule"

export type Ingredient = {
  id: MoleculeKind
  name: string
  aka: string
  benefit: string
  detail: string
  foundIn: string[]
}

export const ingredients: Ingredient[] = [
  {
    id: "niacinamide",
    name: "Niacinamide",
    aka: "Vitamin B3",
    benefit: "The steady all-rounder in Daily Detox.",
    detail: "Daily Detox pairs this water-soluble vitamin with BHA for a thorough daily cleanse.",
    foundIn: ["Daily Detox"],
  },
  {
    id: "bha",
    name: "BHA",
    aka: "Beta hydroxy acid",
    benefit: "The deep-cleanse partner in Daily Detox.",
    detail: "This oil-soluble acid works alongside niacinamide in the Daily Detox cleansing formula.",
    foundIn: ["Daily Detox"],
  },
  {
    id: "glutathione",
    name: "Glutathione",
    aka: "Tripeptide",
    benefit: "The glow-hero in Tan Eraser.",
    detail: "Made up of three amino acids, glutathione pairs with kojic acid in Tan Eraser for a more even-looking tone.",
    foundIn: ["Tan Eraser", "Ritual Kit"],
  },
  {
    id: "kojic",
    name: "Kojic Acid",
    aka: "Fermentation-derived",
    benefit: "Glutathione's partner for even-looking tone.",
    detail: "Fermentation produces this active. Tan Eraser combines it with glutathione for a more even-looking tone.",
    foundIn: ["Tan Eraser", "Ritual Kit"],
  },
  {
    id: "vitamin-e",
    name: "Vitamin E",
    aka: "Tocopherol",
    benefit: "A nourishing key active in Daily Detox.",
    detail: "This fat-soluble vitamin is one of the nourishing ingredients in Daily Detox Face Wash.",
    foundIn: ["Daily Detox"],
  },
  {
    id: "aloe",
    name: "Aloe Vera",
    aka: "Plant gel",
    benefit: "The botanical heart of Daily Detox.",
    detail: "The gel inside aloe leaves is the botanical ingredient in Daily Detox, alongside vitamins B3 and E.",
    foundIn: ["Daily Detox"],
  },
]
