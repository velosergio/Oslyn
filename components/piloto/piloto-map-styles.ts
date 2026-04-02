import type { BuildingType } from "@/lib/piloto/types";

export const BUILDING_COLORS: Record<BuildingType, number> = {
  base: 0x5c7cfa,
  farm: 0x40c057,
  mine: 0xfcc419,
  barracks: 0xfa5252,
};

export function buildingLabel(type: BuildingType): string {
  switch (type) {
    case "base":
      return "Base";
    case "farm":
      return "Granja";
    case "mine":
      return "Mina";
    case "barracks":
      return "Cuartel";
  }
}
