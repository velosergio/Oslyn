---
name: pixijs-next-game-ui
description: >-
  PixiJS v8 con React y Next.js (canvas en cliente), patrones de HUD y menús
  de videojuego minimalistas o futuristas, capas DOM sobre el lienzo y rendimiento.
  Usar al integrar pixi.js, game UI, canvas fullscreen, o diseño sci‑fi / limpio en Oslyn.
license: MIT
metadata:
  author: project
  version: "1.0.0"
---

# PixiJS + Next.js + UI de juego (minimal / futurista)

## Cuándo aplicar

- Montar o refactorizar `Application` de PixiJS dentro de React.
- Diseñar barras de vida, inventario, menús, tooltips o overlays encima del juego.
- Pedir estética **minimalista** (poco ruido, tipografía clara) o **futurista** (neón, HUD, scanlines sutiles).

## Next.js y el canvas

- El canvas de PixiJS solo en **cliente**: componentes con `"use client"` y carga del módulo que crea la app con `dynamic(..., { ssr: false })` si hace falta evitar ejecución en servidor.
- En el `useEffect` de montaje: crear `Application`, adjuntar `view`/`canvas` al contenedor, iniciar resize; en cleanup: `destroy(true)`, cancelar listeners y ticker.
- Contenedor con tamaño definido (`width`/`height` o `aspect-ratio`) para evitar saltos de layout.

## PixiJS v8 (esencial)

- Usar la API actual del paquete `pixi.js` del proyecto; no asumir snippets obsoletos de v5/v7 sin contrastar con la documentación en `node_modules` o la web oficial.
- **Resize**: escuchar `resize` de ventana o `ResizeObserver` del contenedor; actualizar `renderer.resolution` / `resize()` según `devicePixelRatio` si se busca nitidez en pantallas HiDPI.
- **Ticker**: lógica de juego y animaciones en `app.ticker.add`; no hacer `setState` de React en cada frame salvo casos puntuales (preferir refs o batching muy espaciado).
- **Texturas y assets**: cargar con el sistema de assets de Pixi; liberar texturas que ya no se usen en escenas largas.

## Capas: lienzo + React (HUD)

- **Pixi**: mundo del juego, sprites, partículas, escena 2D.
- **DOM encima** (posición absoluta, `pointer-events: none` en el contenedor global del HUD y `pointer-events: auto` en botones): ideal para formularios, accesibilidad y tipografía CSS.
- Mantener una sola fuente de verdad para el estado del juego: store ligero, contexto o `useRef` + eventos, no duplicar estado entre Pixi y React sin necesidad.

## Estilo minimalista (HUD)

- Paleta reducida (2–4 colores); fondos planos o degradados muy suaves.
- Tipografía sans geométrica; mucho espacio en blanco; iconos simples (línea fina).
- Barras: líneas finas o píxeles discretos; evitar bordes pesados y sombras múltiples.

## Estilo futurista (HUD)

- Acento neón (cian, magenta, ámbar) sobre base oscura; bordes con brillo en esquinas (“corner brackets”).
- Monoespaciado para datos numéricos; scanlines o rejilla muy sutil con opacidad baja (no competir con el gameplay).
- Microanimaciones: `requestAnimationFrame` o tween ligero en UI DOM; en Pixi, animaciones cortas en el ticker.

## Accesibilidad y UX

- Controles y lectura de texto en capa DOM cuando sea posible; si todo es canvas, documentar foco y atajos.
- Evitar parpadeos fuertes; respetar `prefers-reduced-motion` en animaciones de UI.

## Comprobación rápida

- ¿Se destruye la app Pixi al desmontar el componente?
- ¿El canvas no corre en SSR?
- ¿El HUD no fuerza re-renders de React a 60 fps?
- ¿Las texturas grandes se cargan una vez y se reutilizan?
