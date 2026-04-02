"use client";

import { Application, Container, FederatedPointerEvent, Point, Rectangle } from "pixi.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { CELL_PIXELS, MAP_SIZE } from "@/lib/piloto/constants";
import type { GameState } from "@/lib/piloto/types";
import type { BuildPlacementMode } from "./piloto-build-mode";
import { redrawPilotoWorld } from "./piloto-map-draw-world";

export type { BuildPlacementMode } from "./piloto-build-mode";
export type CellBounds = { minCx: number; maxCx: number; minCy: number; maxCy: number };

const CLICK_PX = 8;
const BOX_PX = 6;

export { buildingLabel } from "./piloto-map-styles";

export function PilotoGameCanvas({
  gameRef,
  showGrid,
  buildMode,
  selectedUnitIds,
  onCellPointerUp,
  onMoveOrder,
  onUnitsInRectSelect,
  onBuildZone,
}: {
  gameRef: React.MutableRefObject<GameState | null>;
  showGrid: boolean;
  buildMode: BuildPlacementMode;
  selectedUnitIds: readonly string[];
  onCellPointerUp: (
    cx: number,
    cy: number,
    meta: { shiftKey: boolean; button: number },
  ) => void;
  onMoveOrder?: (cx: number, cy: number) => void;
  onUnitsInRectSelect?: (bounds: CellBounds, meta: { shiftKey: boolean }) => void;
  /** Con `buildMode` activo: rectángulo con LMB para colocar en bloque. */
  onBuildZone?: (bounds: CellBounds) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const showGridRef = useRef(showGrid);
  const buildModeRef = useRef(buildMode);
  const selectedRef = useRef(selectedUnitIds);
  const onCellRef = useRef(onCellPointerUp);
  const onMoveOrderRef = useRef(onMoveOrder);
  const onRectRef = useRef(onUnitsInRectSelect);
  const onBuildZoneRef = useRef(onBuildZone);
  const hoverCellRef = useRef<{ cx: number; cy: number } | null>(null);

  const appHolderRef = useRef<{ app: Application | null; world: Container | null }>({
    app: null,
    world: null,
  });
  const camRef = useRef({ x: 0, y: 0, zoom: 1 });
  const dragRef = useRef<{
    active: boolean;
    button: number;
    sx: number;
    sy: number;
    cx: number;
    cy: number;
    rmbStartX?: number;
    rmbStartY?: number;
  } | null>(null);

  const lmbRef = useRef<{
    down: boolean;
    sx: number;
    sy: number;
    shiftKey: boolean;
    isBox: boolean;
    mode: "select" | "build";
  } | null>(null);

  const [boxRect, setBoxRect] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);

  useEffect(() => {
    showGridRef.current = showGrid;
    buildModeRef.current = buildMode;
    selectedRef.current = selectedUnitIds;
    onCellRef.current = onCellPointerUp;
    onMoveOrderRef.current = onMoveOrder;
    onRectRef.current = onUnitsInRectSelect;
    onBuildZoneRef.current = onBuildZone;
  });

  const drawScene = useCallback(() => {
    const app = appHolderRef.current.app;
    const world = appHolderRef.current.world;
    const state = gameRef.current;
    if (!app || !world || !state) return;

    const zoom = camRef.current.zoom;
    world.scale.set(zoom);
    world.position.set(camRef.current.x, camRef.current.y);

    redrawPilotoWorld(world, state, {
      zoom,
      showGrid: showGridRef.current,
      selectedIds: selectedRef.current,
      buildMode: buildModeRef.current,
      hoverCell: hoverCellRef.current,
    });
  }, [gameRef]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let destroyed = false;
    const app = new Application();

    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = host.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const z = camRef.current.zoom;
      const factor = e.deltaY > 0 ? 0.9 : 1.11;
      const nz = Math.min(2.5, Math.max(0.35, z * factor));
      const worldX = (mx - camRef.current.x) / z;
      const worldY = (my - camRef.current.y) / z;
      camRef.current.zoom = nz;
      camRef.current.x = mx - worldX * nz;
      camRef.current.y = my - worldY * nz;
    };

    void (async () => {
      await app.init({
        width: host.clientWidth || 800,
        height: host.clientHeight || 520,
        backgroundColor: 0x0a0a0b,
        antialias: true,
        preference: "webgl",
      });
      if (destroyed) {
        app.destroy(true);
        return;
      }

      host.appendChild(app.canvas as HTMLCanvasElement);
      host.addEventListener("contextmenu", (e) => e.preventDefault());
      host.addEventListener("wheel", wheel, { passive: false });
      app.stage.eventMode = "static";
      app.stage.hitArea = new Rectangle(0, 0, app.renderer.width, app.renderer.height);

      const world = new Container();
      app.stage.addChild(world);
      appHolderRef.current = { app, world };
      camRef.current.zoom = 1;
      const baseCx = 50;
      const baseCy = 50;
      camRef.current.x =
        app.renderer.width / 2 - (baseCx + 0.5) * CELL_PIXELS * camRef.current.zoom;
      camRef.current.y =
        app.renderer.height / 2 - (baseCy + 0.5) * CELL_PIXELS * camRef.current.zoom;

      const hostXY = (e: FederatedPointerEvent) => {
        const rect = host.getBoundingClientRect();
        return { lx: e.clientX - rect.left, ly: e.clientY - rect.top };
      };

      const toCell = (ev: FederatedPointerEvent) => {
        const { lx, ly } = hostXY(ev);
        const lp = world.toLocal(new Point(lx, ly));
        return {
          cx: Math.floor(lp.x / CELL_PIXELS),
          cy: Math.floor(lp.y / CELL_PIXELS),
        };
      };

      const screenToWorldLocal = (lx: number, ly: number) => {
        return world.toLocal(new Point(lx, ly));
      };

      app.stage.on("pointerdown", (e: FederatedPointerEvent) => {
        const { lx, ly } = hostXY(e);
        if (e.button === 1 || e.button === 2) {
          dragRef.current = {
            active: true,
            button: e.button,
            sx: e.global.x,
            sy: e.global.y,
            cx: camRef.current.x,
            cy: camRef.current.y,
            rmbStartX: e.button === 2 ? lx : undefined,
            rmbStartY: e.button === 2 ? ly : undefined,
          };
        }
        if (e.button === 0) {
          lmbRef.current = {
            down: true,
            sx: lx,
            sy: ly,
            shiftKey: e.shiftKey,
            isBox: false,
            mode: buildModeRef.current ? "build" : "select",
          };
        }
      });

      app.stage.on("pointermove", (e: FederatedPointerEvent) => {
        const { lx, ly } = hostXY(e);
        const lmb = lmbRef.current;
        if (lmb?.down) {
          const d = Math.hypot(lx - lmb.sx, ly - lmb.sy);
          if (d > BOX_PX) {
            lmb.isBox = true;
            const x = Math.min(lmb.sx, lx);
            const y = Math.min(lmb.sy, ly);
            const w = Math.abs(lx - lmb.sx);
            const h = Math.abs(ly - lmb.sy);
            setBoxRect({ x, y, w, h });
          }
        }

        const d = dragRef.current;
        if (d?.active) {
          camRef.current.x = d.cx + (e.global.x - d.sx);
          camRef.current.y = d.cy + (e.global.y - d.sy);
          return;
        }
        hoverCellRef.current = toCell(e);
      });

      app.stage.on("pointerup", (e: FederatedPointerEvent) => {
        const dr = dragRef.current;
        if (dr?.active && dr.button === e.button) {
          if (
            e.button === 2 &&
            dr.rmbStartX !== undefined &&
            dr.rmbStartY !== undefined
          ) {
            const { lx, ly } = hostXY(e);
            const dist = Math.hypot(lx - dr.rmbStartX, ly - dr.rmbStartY);
            if (dist < CLICK_PX) {
              const { cx, cy } = toCell(e);
              if (cx >= 0 && cy >= 0 && cx < MAP_SIZE && cy < MAP_SIZE) {
                onMoveOrderRef.current?.(cx, cy);
              }
            }
          }
          dragRef.current = null;
          return;
        }

        if (e.button !== 0) return;

        const { lx, ly } = hostXY(e);
        const lmb = lmbRef.current;
        lmbRef.current = null;

        if (lmb?.isBox) {
          const x1 = Math.min(lmb.sx, lx);
          const y1 = Math.min(lmb.sy, ly);
          const x2 = Math.max(lmb.sx, lx);
          const y2 = Math.max(lmb.sy, ly);
          const c1 = screenToWorldLocal(x1, y1);
          const c2 = screenToWorldLocal(x2, y2);
          const minWx = Math.min(c1.x, c2.x);
          const maxWx = Math.max(c1.x, c2.x);
          const minWy = Math.min(c1.y, c2.y);
          const maxWy = Math.max(c1.y, c2.y);
          let minCx = Math.floor(minWx / CELL_PIXELS);
          let maxCx = Math.floor(maxWx / CELL_PIXELS);
          let minCy = Math.floor(minWy / CELL_PIXELS);
          let maxCy = Math.floor(maxWy / CELL_PIXELS);
          minCx = Math.max(0, minCx);
          maxCx = Math.min(MAP_SIZE - 1, maxCx);
          minCy = Math.max(0, minCy);
          maxCy = Math.min(MAP_SIZE - 1, maxCy);
          const bounds = { minCx, maxCx, minCy, maxCy };
          setBoxRect(null);
          if (lmb.mode === "build" && onBuildZoneRef.current) {
            onBuildZoneRef.current(bounds);
            return;
          }
          if (lmb.mode === "select" && onRectRef.current) {
            onRectRef.current(bounds, { shiftKey: e.shiftKey });
            return;
          }
          return;
        }
        setBoxRect(null);

        const { cx, cy } = toCell(e);
        if (cx < 0 || cy < 0 || cx >= MAP_SIZE || cy >= MAP_SIZE) return;
        onCellRef.current(cx, cy, { shiftKey: e.shiftKey, button: e.button });
      });

      app.stage.on("pointerupoutside", () => {
        dragRef.current = null;
        lmbRef.current = null;
        setBoxRect(null);
      });

      app.ticker.add(drawScene);
    })();

    const ro = new ResizeObserver(() => {
      const a = appHolderRef.current.app;
      if (!a || !host) return;
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w > 0 && h > 0) {
        a.renderer.resize(w, h);
        a.stage.hitArea = new Rectangle(0, 0, w, h);
      }
    });
    ro.observe(host);

    return () => {
      destroyed = true;
      ro.disconnect();
      host.removeEventListener("wheel", wheel);
      const a = appHolderRef.current.app;
      a?.ticker.remove(drawScene);
      a?.destroy(true, { children: true });
      appHolderRef.current = { app: null, world: null };
    };
  }, [drawScene]);

  useEffect(() => {
    drawScene();
  }, [drawScene, showGrid, buildMode, selectedUnitIds]);

  return (
    <div
      ref={hostRef}
      className="relative min-h-[min(60vh,520px)] w-full flex-1 rounded-lg border border-white/10 bg-black/40"
      style={{ touchAction: "none" }}
    >
      {boxRect ? (
        <div
          className={
            buildMode
              ? "pointer-events-none absolute z-10 border border-dashed border-amber-400/85 bg-amber-500/12"
              : "pointer-events-none absolute z-10 border border-dashed border-violet-400/80 bg-violet-500/10"
          }
          style={{
            left: boxRect.x,
            top: boxRect.y,
            width: boxRect.w,
            height: boxRect.h,
          }}
        />
      ) : null}
    </div>
  );
}
