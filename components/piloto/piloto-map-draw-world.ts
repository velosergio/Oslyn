import { Container, Graphics } from "pixi.js";
import { CELL_PIXELS, MAP_SIZE } from "@/lib/piloto/constants";
import type { GameState } from "@/lib/piloto/types";
import type { BuildPlacementMode } from "./piloto-build-mode";
import { BUILDING_COLORS } from "./piloto-map-styles";

export type PilotoMapDrawOpts = {
  zoom: number;
  showGrid: boolean;
  selectedIds: readonly string[];
  buildMode: BuildPlacementMode;
  hoverCell: { cx: number; cy: number } | null;
};

/** Contenido del mundo (fondo, rejilla, edificios, unidades, ghost). */
export function redrawPilotoWorld(
  world: Container,
  state: GameState,
  opts: PilotoMapDrawOpts,
): void {
  world.removeChildren();
  const W = MAP_SIZE * CELL_PIXELS;
  const H = MAP_SIZE * CELL_PIXELS;
  const back = new Graphics();
  back.rect(0, 0, W, H).fill({ color: 0x12141a }).stroke({ width: 1, color: 0x2a2f3d });
  world.addChild(back);

  const { zoom, showGrid, selectedIds, buildMode, hoverCell } = opts;

  if (showGrid) {
    const g = new Graphics();
    const step = CELL_PIXELS;
    const wLine = Math.max(0.5, 1 / zoom);
    for (let x = 0; x <= MAP_SIZE; x++) {
      const px = x * step;
      g.moveTo(px, 0).lineTo(px, H).stroke({ width: wLine, color: 0x2a3142, alpha: 0.4 });
    }
    for (let y = 0; y <= MAP_SIZE; y++) {
      const py = y * step;
      g.moveTo(0, py).lineTo(W, py).stroke({ width: wLine, color: 0x2a3142, alpha: 0.4 });
    }
    world.addChild(g);
  }

  for (const b of state.buildings) {
    const gr = new Graphics();
    const x = b.x * CELL_PIXELS;
    const y = b.y * CELL_PIXELS;
    const inset = 2;
    const underConstruction = b.pendingBuild !== null;
    const fillAlpha = underConstruction ? 0.5 : 0.88;
    gr.rect(x + inset, y + inset, CELL_PIXELS - inset * 2, CELL_PIXELS - inset * 2)
      .fill({ color: BUILDING_COLORS[b.type], alpha: fillAlpha })
      .stroke({ width: 1, color: 0xffffff, alpha: 0.12 });
    if (b.pendingBuild !== null || b.pendingUpgrade !== null) {
      gr.rect(x + inset, y + inset, CELL_PIXELS - inset * 2, CELL_PIXELS - inset * 2).stroke({
        width: 2,
        color: 0xffb300,
        alpha: 0.95,
      });
    }
    world.addChild(gr);
  }

  for (const u of state.units) {
    const gr = new Graphics();
    const cx = u.x * CELL_PIXELS + CELL_PIXELS / 2;
    const cy = u.y * CELL_PIXELS + CELL_PIXELS / 2;
    const r = Math.max(4, CELL_PIXELS * 0.22);
    const on = selectedIds.includes(u.id);
    gr.circle(cx, cy, r)
      .fill({ color: on ? 0xffffff : 0xb197fc, alpha: 0.95 })
      .stroke({ width: on ? 2 : 1, color: on ? 0x7950f2 : 0x5f3dc4 });
    world.addChild(gr);
  }

  if (
    buildMode &&
    hoverCell &&
    hoverCell.cx >= 0 &&
    hoverCell.cy >= 0 &&
    hoverCell.cx < MAP_SIZE &&
    hoverCell.cy < MAP_SIZE
  ) {
    const ghost = new Graphics();
    const c =
      buildMode === "farm" ? 0x40c057 : buildMode === "mine" ? 0xfcc419 : 0xfa5252;
    ghost
      .rect(hoverCell.cx * CELL_PIXELS, hoverCell.cy * CELL_PIXELS, CELL_PIXELS, CELL_PIXELS)
      .fill({ color: c, alpha: 0.2 })
      .stroke({ width: 1, color: c, alpha: 0.5 });
    world.addChild(ghost);
  }
}
