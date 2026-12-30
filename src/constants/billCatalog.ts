// Catalogue + area templates seeded from the owner's real bill sheet (migration 9 + repository seedDefaults).
// Deterministic ids keep seeding idempotent.
export type BillLineKind = "point" | "foot";

export const normaliseBillName = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// First-cut generic starter rows (migration 8). Migration 9 removes them when untouched.
export const LEGACY_BILL_CATALOG_IDS: readonly string[] = [
  "Wire", "Switch", "Socket", "MCB", "Fan point", "Light point", "Labour",
].map((n) => `bill-catalog-${n.toLowerCase().replace(/\s+/g, "-")}`);

const POINT_NAMES = [
  "Ceiling Light", "Profile Light", "Fan", "Fan Point", "A.C Point", "Balcony Ceiling Light",
  "Dressing Table Light", "Foot Light", "Side Table Plug Point", "Diwali Light", "Curtain Point",
  "Curtain Point (2 way)", "Wi-Fi Point Cat 6", "Passage Light", "Wardrobe Point", "Bracket Light",
  "C.C.T.V Point", "Hanging Light", "Wall Light", "Duct Light", "Exhaust Fan", "Geyser Point",
  "Online Geyser Point", "Pressure Pump", "Aquaguard Point", "Fridge Point", "Chimney Point",
  "Gas Stove Point", "Ghar Ghanti Point", "Bell Point", "Massager Point", "Window Centre Point",
  "Entrance Lobby Ceiling Light", "Sandilar Point", "Plug Point", "6 Amp Plug Point",
  "Distributor Board", "Video Door Camera",
];
const FOOT_NAMES = [
  "Lighting Circuit 2.5mm", "Lighting Circuit 4mm", "A.C Circuit 4mm", "A.C Circuit", "T.V Circuit 2.5mm",
  "T.V Internet Circuit", "T.V Lighting Circuit", "T.V Net Circuit Cat 6", "Side Table Circuit 2.5mm",
  "Wi-Fi Lighting Circuit", "Wi-Fi Circuit", "Automation Circuit", "Automation Circuit Cat 6",
  "Geyser Circuit 6mm", "Online Geyser Circuit 6mm", "4mm Circuit", "Aquaguard Circuit 4mm",
  "Fridge Circuit", "Chimney Circuit", "Gas Stove Circuit", "Ghar Ghanti Circuit", "Bell Circuit",
  "Window Centre Circuit", "Dining Area Lighting Circuit",
];

export const DEFAULT_BILL_CATALOG: readonly { id: string; name: string; kind: BillLineKind }[] = [
  ...POINT_NAMES.map((name) => ({ name, kind: "point" as const })),
  ...FOOT_NAMES.map((name) => ({ name, kind: "foot" as const })),
].map((i) => ({ id: `bill-catalog-v2-${slug(i.name)}`, ...i }));

// Template line syntax: "~" prefix = running-feet line; "Group|" prefix = sub-group label.
const T: Record<string, string[]> = {
  "Mother Bedroom": [
    "Ceiling Light", "Profile Light", "Fan", "A.C Point", "Balcony Ceiling Light", "Dressing Table Light",
    "Foot Light", "Side Table Plug Point", "Diwali Light", "~Lighting Circuit 2.5mm", "~A.C Circuit 4mm",
    "~T.V Circuit 2.5mm", "Curtain Point (2 way)", "Wi-Fi Point Cat 6", "~Wi-Fi Lighting Circuit",
    "~T.V Internet Circuit", "~T.V Lighting Circuit 2.5mm", "~Side Table Circuit 2.5mm",
    "~Side Table Circuit 2.5mm (Looping)", "~Automation Circuit", "Passage Light", "Foot Light",
  ],
  Bedroom: [
    "Ceiling Light", "Fan", "Profile Light", "Diwali Light", "Wi-Fi Point Cat 6", "~Lighting Circuit 2.5mm",
    "A.C Point", "~Lighting Circuit 4mm", "~T.V Net Circuit Cat 6", "~T.V Lighting Circuit", "Curtain Point",
    "Balcony Ceiling Light", "Foot Light", "~Automation Circuit", "Wardrobe Point", "Side Table Plug Point",
    "Diwali Light",
  ],
  "Library + Mandir": [
    "Ceiling Light", "Fan Point", "Diwali Light", "Wi-Fi Cat 6 [Study Table]", "Bracket Light",
    "Wi-Fi Cat 6 [Ceiling]", "A.C Point", "~Wi-Fi Lighting Circuit", "~A.C Circuit", "Balcony Ceiling Light",
    "Curtain Point", "~Automation Circuit", "C.C.T.V", "Mandir|Ceiling Light", "Mandir|Wall Light",
    "Mandir|Plug Point", "Mandir|~Lighting Circuit", "Mandir|Distributor Board",
  ],
  Hall: [
    "Ceiling Light", "Fan", "Profile", "Diwali Light", "Wi-Fi Cat 6 [Ceiling]", "A.C Point",
    "T.V Unit Cat 6 / Lighting Circuit", "Curtain Point", "Balcony Ceiling Light", "~Wi-Fi Lighting Circuit",
    "A.C Circuit [Flat 3 & 4]", "Sandilar Point", "~Dining Area Lighting Circuit", "Hanging Light",
    "Projector Wiring (Speaker + HDMI + 3 Core light wire + Cat 6 wire)", "Wall Light",
    "Bell Point [Flat 3 & 4]", "Video Door Camera (2 camera) - Passage", "~Bell Circuit", "Window Centre Point",
    "~Window Centre Circuit", "Massager Point", "Entrance Lobby Ceiling Light", "C.C.T.V Cat 6", "~Automation",
  ],
  "Kitchen + Store Room": [
    "Ceiling Light", "Fan", "Profile Light", "Diwali Light", "Exhaust Fan", "Wi-Fi Cat 6", "A.C Point",
    "Balcony Ceiling Light", "Online Geyser Point", "Aquaguard Point", "Fridge Point", "Chimney Point",
    "Gas Stove Point", "Ghar Ghanti Point", "~Lighting Circuit 2.5mm", "~Wi-Fi Lighting Circuit",
    "~A.C Circuit 4mm", "~Geyser Circuit 6mm", "~Aquaguard Circuit 4mm", "~Fridge Circuit", "~Chimney Circuit",
    "~Gas Stove Circuit", "~Ghar Ghanti Circuit", "C.C.T.V Point", "~Automation Circuit Cat 6",
    "Store Room|Ceiling Light", "Store Room|6 Amp Plug Point",
  ],
  Passage: ["Passage Light Point", "Ceiling Light", "Duct Light", "Wall Light"],
  "Guest Room": [
    "Ceiling Light", "Fan Point", "Profile", "Diwali", "Wi-Fi Cat 6", "A.C Point", "Balcony Ceiling Light",
    "Curtain Point", "Wall Light", "Foot Light", "~Automation", "~Cat 6 T.V Circuit / Lighting",
    "~Lighting Circuit 2.5mm", "~A.C Circuit 4mm", "~Wi-Fi Circuit", "~Site Table Circuit",
  ],
  Bathroom: [
    "Exhaust Fan", "Geyser Point", "Pressure Pump", "Ceiling Light", "Duct Light", "Wall Light",
    "~Online Geyser Circuit 6mm", "~4mm Circuit",
  ],
};
// Order of the sheet's sections; Bedroom (the Children list) is the generic one.
const ORDER = ["Bedroom", "Bathroom", "Hall", "Kitchen + Store Room", "Library + Mandir", "Passage", "Guest Room", "Mother Bedroom"];

export interface BillTemplateSeed {
  id: string;
  name: string;
  sortOrder: number;
  items: { id: string; name: string; kind: "point" | "foot"; groupLabel: string | null; sortOrder: number }[];
}

export const DEFAULT_BILL_TEMPLATES: readonly BillTemplateSeed[] = ORDER.map((name, ti) => {
  const id = `bill-template-${slug(name)}`;
  return {
    id,
    name,
    sortOrder: ti,
    items: T[name].map((raw, i) => {
      const [group, line] = raw.includes("|") ? raw.split("|") : [null, raw];
      const foot = line.startsWith("~");
      return {
        id: `${id}-${i + 1}`,
        name: foot ? line.slice(1) : line,
        kind: foot ? ("foot" as const) : ("point" as const),
        groupLabel: group,
        sortOrder: i,
      };
    }),
  };
});
