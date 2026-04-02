# Oslyn — Especificación del piloto (juego de estrategia)

Documento de diseño para la primera iteración jugable. El proyecto web vive en **Next.js** (`/piloto` protegida por sesión; implementación del juego pendiente).

---

## 1. Visión y alcance

### 1.1 Visión general

Juego de estrategia con inspiración en **grandes estrategias** (Civilization, Europa Universalis, Victoria) y en **RTS** (StarCraft, Warcraft, Age of Empires): recursos visibles, mapa en cuadrícula, base central, edificios y unidades de infantería.

### 1.2 Alcance del piloto (MVP)

| Incluido en el piloto | Fuera del piloto (reservado) |
|----------------------|------------------------------|
| Nación con nombre y bandera personalizable | Resto de estadísticas de nación (economía, cultura, ciencia, etc.) |
| 5 estadísticas activas (ver §3) | Sistema completo de estadísticas de nación |
| Mapa 100×100, Base, Granja, Mina, Cuartel | Más tipos de edificio / unidades aéreas o navales |
| Infantería: representación, selección, agrupación, movimiento | **Combate** (daño, proyectiles, destrucción, IA enemiga) |

### 1.3 Combate (fuera de alcance en esta fase)

**No se implementa** el sistema de combate en el piloto: no hay cálculo de daño, no hay destrucción de edificios ni unidades, no hay facción enemiga atacando. Los valores de ataque/vida/defensa/rango de unidades y de la Base permanecen como **referencia para una fase posterior**; la partida no puede perderse por Base destruida hasta que exista combate.

---

## 2. Inicio de partida: nación y bandera

Al comenzar el piloto el jugador debe:

1. **Asignar un nombre** a la nación.
2. **Crear una bandera** mediante un **editor de bandera**: el usuario elige colores, formas y disposición de franjas (sistema dedicado en UI).

---

## 3. Estadísticas de nación

### 3.1 Modelo completo (referencia futura)

**Topes de crecimiento (categorías):**

- Nivel de economía, cultura, agricultura, militar, sociedad, ciencia, exploración, infraestructura, almacén.

**Estadísticas clave (derivadas / operativas):**

- Poder militar base, velocidad de entrenamiento, mano de obra, moral, logística, velocidad de investigación, estabilidad, influencia, corrupción.
- Infantería, armada, fuerza aérea (conteos de tropas).
- Población y **crecimiento de población** (puede ser negativo).

**Consumo:**

- Oro por segundo (ingreso y egreso).
- Comida por segundo (ingreso y egreso).

### 3.2 Piloto: solo cinco estadísticas

En el piloto solo se modelan y muestran:

| # | Estadística | Notas |
|---|-------------|--------|
| 1 | Oro por segundo | Ingreso y consumo |
| 2 | Comida por segundo | Ingreso y consumo |
| 3 | Infantería | Número de tropas |
| 4 | Crecimiento de población | Puede ser positivo o negativo |
| 5 | Población | **Una sola variable**: total habitante/disponible; ver §4.3 |

### 3.3 Puntos de desarrollo (bonus compuesto)

- El jugador reparte **3 puntos de desarrollo** entre esas 5 estadísticas.
- Cada punto en una misma estadística suma **+10% compuesto** sobre la base (no aditivo): si los 3 puntos van a la misma magnitud, el multiplicador es **1.1³ = 1.331** (≈ +33.1% sobre la estadística base).
- Fórmula: `valor_final = valor_base × 1.1^(puntos_en_esa_estadística)` (máximo 3 puntos en una sola estadística si el jugador así lo elige).

---

## 4. Valores iniciales y reglas de recursos

### 4.1 Estado inicial (alineado con Base nivel 1)

| Recurso / ritmo | Valor inicial |
|-----------------|----------------|
| Oro | 500 |
| Ingreso pasivo de oro | 0.1 /s |
| Ingreso pasivo de comida (Base) | 2 /s |
| Población | 100 |
| Crecimiento de población | +1 /s |
| Consumo de comida por habitante | 0.01 /s por unidad de población |

### 4.2 Oro

- Moneda base: compras, mejoras, entrenamiento, construcción.

### 4.3 Población (una sola variable)

- No hay reparto entre “población trabajadora” y “población militar”: existe **un único contador de población**.
- Al **comprar o entrenar una unidad**, se descuentan en el mismo instante **oro**, **comida** y **población** según la tabla del Cuartel (§7.5); no se mantiene otra reserva de población paralela.
- Los **umbrales de población** para niveles de Granja/Mina (§7.3 y §7.4) se comparan con **esa misma** población total (requisito de desbloqueo del nivel del edificio, no asignación de mano de obra).
- Más población **aumenta** el consumo de comida (0.01/s por habitante en reglas base).
- Si la comida está en **déficit**, la población se **estanca** o **disminuye** (crecimiento negativo o freno al crecimiento).

---

## 5. Interfaz (UI/UX)

- Estilo **minimalista**.
- **Barra superior fija** con recursos clave siempre visibles (oro, comida, población, infantería, indicadores de ritmo si aplica).

---

## 6. Mapa

- Cuadrícula **100 × 100** celdas.
- Cada edificio u ocupación de estructura consume **1 celda**.
- **Base**: estructura inicial; la derrota por destrucción queda **sin implementar** mientras no exista combate (§1.3).
- En la Base se **construyen** edificios y se **mejora la Base** (sube ingreso de oro /s, comida pasiva /s y crecimiento de población /s según nivel).
- Opción en menú de juego: **mostrar u ocultar** la cuadrícula.
- Fondo: cuadrícula legible; sensación de mapa táctico (inspiración RTS clásicos).

---

## 7. Mejoras, costes y tiempos

### 7.0 Reglas comunes

**Tiempo de mejora (subir un nivel: `n-1` → `n`, con `n` de 2 a 5)**

- Sea `T_ref` el tiempo de referencia (en segundos) del **primer salto** (1→2) para ese tipo de edificio.
- El tiempo del salto al nivel `n` es:

  `T(n) = T_ref × 1.25^(n-2)`

  Es decir, cada salto respecto al anterior es **25% más largo** (progresión geométrica).

| Salto | Fórmula | Factor sobre `T_ref` |
|-------|---------|----------------------|
| 1 → 2 | `T_ref × 1.25^0` | ×1 |
| 2 → 3 | `T_ref × 1.25^1` | ×1.25 |
| 3 → 4 | `T_ref × 1.25^2` | ×1.5625 |
| 4 → 5 | `T_ref × 1.25^3` | ×1.953125 |

**Construcción inicial** (colocar en el mapa una **Granja**, **Mina** o **Cuartel** en nivel 1): misma lógica con el `T_ref` de ese tipo; se paga el coste de la fila “Nivel 1” de §7.3–7.5 (construcción) y el tiempo es **`T_ref × 1.25^0` = `T_ref`**.

**Pagos:** todos los costes de oro y comida se **descuentan al iniciar** la mejora o la construcción (no al completar).

---

### 7.1 Base

| Atributo | Valor (piloto sin combate) |
|----------|----------------------------|
| Niveles | 1–5 (mejorable) |
| Vida / daño / rango | Reservado para fase con combate |

`T_ref` (Base) = **48 s** para el salto 1→2.

| Salto | Oro | Comida | Tiempo (s) `48×1.25^(n-2)` |
|-------|-----|--------|----------------------------|
| 1 → 2 | 400 | 80 | 48 |
| 2 → 3 | 900 | 200 | 60 |
| 3 → 4 | 2000 | 500 | 75 |
| 4 → 5 | 4500 | 1200 | 94 |

**Efectos por nivel (pasivos de la Base):**

| Nivel | Oro /s | Comida /s | Crecimiento población /s |
|-------|--------|-----------|----------------------------|
| 1 | 0.1 | 2 | 1 |
| 2 | 0.2 | 2.4 | 10 |
| 3 | 0.5 | 2.88 | 100 |
| 4 | 1.0 | 3.46 | 200 |
| 5 | 1.5 | 4.15 | 300 |

La **comida pasiva** de la Base parte de **2 /s** en nivel 1; cada nivel superior aplica **+20% compuesto** (×1.2) sobre ese valor.

*(Los valores iniciales del §4 coinciden con Base nivel 1.)*

---

### 7.2 Requisito general

- Para construir **Granja**, **Mina** y **Cuartel** debe existir una **Base** en el mapa.

---

### 7.3 Granja

| Atributo | Valor |
|----------|--------|
| Vida | 100 |
| Daño / rango | 0 (sin combate en piloto) |

`T_ref` (Granja) = **40 s**.

**Construcción inicial (nivel 1 en celda vacía):** 120 oro, 80 comida, **40 s**.

| Salto | Oro | Comida | Tiempo (s) `40×1.25^(n-2)` |
|-------|-----|--------|----------------------------|
| 1 → 2 | 150 | 120 | 40 |
| 2 → 3 | 350 | 280 | 50 |
| 3 → 4 | 800 | 640 | 63 |
| 4 → 5 | 1800 | 1440 | 79 |

| Nivel | Comida /s | Población mínima (total) para este nivel |
|-------|-----------|------------------------------------------|
| 1 | 2 | 100 |
| 2 | 4 | 200 |
| 3 | 6 | 500 |
| 4 | 10 | 1000 |
| 5 | 20 | 5000 |

---

### 7.4 Mina

| Atributo | Valor |
|----------|--------|
| Vida | 100 |
| Daño / rango | 0 |

`T_ref` (Mina) = **40 s**.

**Construcción inicial (nivel 1):** 180 oro, 40 comida, **40 s**.

| Salto | Oro | Comida | Tiempo (s) `40×1.25^(n-2)` |
|-------|-----|--------|----------------------------|
| 1 → 2 | 250 | 40 | 40 |
| 2 → 3 | 600 | 100 | 50 |
| 3 → 4 | 1400 | 240 | 63 |
| 4 → 5 | 3200 | 560 | 79 |

| Nivel | Oro /s | Población mínima (total) para este nivel |
|-------|--------|------------------------------------------|
| 1 | 1 | 100 |
| 2 | 2 | 200 |
| 3 | 3 | 500 |
| 4 | 5 | 1000 |
| 5 | 10 | 5000 |

---

### 7.5 Cuartel

| Atributo | Valor |
|----------|--------|
| Vida | 200 |
| Daño / rango | 0 |
| Función | Entrenar infantería por nivel de cuartel |

`T_ref` (Cuartel) = **44 s**.

**Construcción inicial (nivel 1):** 200 oro, 60 comida, **44 s**.

| Salto | Oro | Comida | Tiempo (s) `44×1.25^(n-2)` |
|-------|-----|--------|----------------------------|
| 1 → 2 | 300 | 100 | 44 |
| 2 → 3 | 700 | 250 | 55 |
| 3 → 4 | 1600 | 600 | 69 |
| 4 → 5 | 3600 | 1400 | 86 |

**Infantería por nivel de Cuartel** (stats para fases futuras con combate; en piloto solo importan costes y consumo):

| Nivel cuartel | Ataque | Vida | Defensa | Rango | Coste población | Coste comida | Coste oro | Comida /s por tropa |
|---------------|--------|------|---------|-------|-----------------|--------------|-----------|---------------------|
| 1 | 1 | 1 | 0 | 1.0 | 1 | 10 | 10 | 0.005 |
| 2 | 2 | 2 | 1 | 1.1 | 1 | 15 | 15 | 0.01 |
| 3 | 2 | 3 | 2 | 1.5 | 2 | 20 | 20 | 0.05 |
| 4 | 3 | 5 | 3 | 2.0 | 5 | 30 | 30 | 0.1 |
| 5 | 5 | 10 | 5 | 2.0 | 10 | 50 | 50 | 0.1 |

Al **entrenar** una unidad: se aplican a la vez el descuento de **oro**, **comida** y **población** (§4.3).

---

## 8. Unidades (infantería)

- Representación: **icono de infantería** en el mapa.
- **Una unidad por celda**; al mover un grupo, el destino reparte celdas libres cercanas (formación).
- Interacción: **seleccionar**, **agrupar** y **mover** con el cursor.
- Sin combate en esta fase (§1.3).

---

## 9. Opciones de juego

- Activar / desactivar visualización de la **cuadrícula**.
- *(Ampliar en implementación: volumen, atajos, pausa, etc., según prioridad.)*

---

## 10. Referencias de diseño

- Grandes estrategias: Civilization, Europa Universalis, Victoria (HUD y recursos).
- RTS: StarCraft, Warcraft, Age of Empires (mapa, unidades, sensación táctica).
