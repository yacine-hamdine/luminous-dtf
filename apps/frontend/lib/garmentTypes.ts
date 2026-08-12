export const GARMENT_TYPES = [
  "t-shirt",
  "hoodie",
  "tank-top",
  "long-sleeve",
  "polo",
] as const;

export const GARMENT_TYPE_LABELS: Record<string, string> = {
  "t-shirt": "T-Shirt",
  hoodie: "Hoodie",
  "tank-top": "Tank Top",
  "long-sleeve": "Long Sleeve",
  polo: "Polo",
};

export function formatGarmentType(type: string): string {
  if (GARMENT_TYPE_LABELS[type]) return GARMENT_TYPE_LABELS[type];
  return type
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}