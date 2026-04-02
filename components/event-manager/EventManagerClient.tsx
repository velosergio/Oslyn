"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { PilotoGameEventDTO } from "@/lib/piloto/events/db-types";

type AdminRecord = PilotoGameEventDTO & {
  id: string;
  createdAt: string;
  updatedAt: string;
};

const emptyForm: PilotoGameEventDTO = {
  slug: "",
  title: "",
  bodyTemplate: "",
  effectsSummary: "",
  imageSrc: null,
  iconKey: null,
  durationMs: 60_000,
  startProbability: 100,
  trigger: "ON_NEW_GAME",
  once: true,
  isActive: true,
  scope: "NATION",
  targetBuildingType: null,
  modifiers: { goldIncome: 1.1, foodGrossIncome: 1.1 },
  sortOrder: 0,
};

const ICON_PRESETS: { value: string; label: string }[] = [
  { value: "", label: "Ninguno" },
  { value: "🎉", label: "🎉 Fiesta" },
  { value: "⭐", label: "⭐ Estrella" },
  { value: "✨", label: "✨ Brillo" },
  { value: "🏛️", label: "🏛️ Edificio" },
  { value: "⚔️", label: "⚔️ Militar" },
];

const inputCls =
  "mt-1 w-full rounded border border-white/15 bg-black/40 px-2 py-1.5 text-sm text-white placeholder:text-zinc-600";

export function EventManagerClient() {
  const [loadingList, setLoadingList] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<AdminRecord[]>([]);
  const [mode, setMode] = useState<"list" | "new">("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PilotoGameEventDTO>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [iconPreset, setIconPreset] = useState("");

  const loadList = useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/piloto-events");
      if (res.status === 403) {
        setError("No tienes permiso de administrador.");
        setItems([]);
        return;
      }
      if (!res.ok) {
        setError("No se pudo cargar la lista.");
        return;
      }
      const data: unknown = await res.json();
      setItems(Array.isArray(data) ? (data as AdminRecord[]) : []);
    } catch {
      setError("Error de red.");
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const startNew = () => {
    setMode("new");
    setEditingId(null);
    setForm({ ...emptyForm, slug: `evento_${Date.now()}` });
    setIconPreset("");
  };

  const startEdit = (row: AdminRecord) => {
    setMode("list");
    setEditingId(row.id);
    const { id: _i, createdAt: _c, updatedAt: _u, ...dto } = row;
    setForm(dto);
    const preset = ICON_PRESETS.find((p) => p.value && p.value === (dto.iconKey ?? ""));
    if (preset) setIconPreset(preset.value);
    else if (dto.iconKey) setIconPreset("custom");
    else setIconPreset("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setMode("list");
    setForm(emptyForm);
    setIconPreset("");
  };

  const submit = async () => {
    setSaving(true);
    setError(null);
    try {
      const iconKey =
        iconPreset === ""
          ? null
          : iconPreset === "custom"
            ? form.iconKey
            : iconPreset;
      const payload = { ...form, iconKey };
      const url =
        mode === "new"
          ? "/api/admin/piloto-events"
          : `/api/admin/piloto-events/${editingId}`;
      const method = mode === "new" ? "POST" : "PATCH";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof j.error === "string" ? j.error : "Error al guardar.");
        setSaving(false);
        return;
      }
      await loadList();
      setMode("list");
      setEditingId(null);
      setForm(emptyForm);
      setIconPreset("");
    } catch {
      setError("Error de red al guardar.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("¿Eliminar este evento? Las partidas guardadas pueden perder la referencia al slug.")) return;
    setError(null);
    try {
      const res = await fetch(`/api/admin/piloto-events/${id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) {
        setError("No se pudo eliminar.");
        return;
      }
      await loadList();
      if (editingId === id) cancelEdit();
    } catch {
      setError("Error de red.");
    }
  };

  const showForm = mode === "new" || editingId !== null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 text-white">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Event Manager</h1>
          <p className="mt-1 text-sm text-zinc-400">CRUD de eventos del piloto</p>
        </div>
        <Link
          href="/menu"
          className="rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/10"
        >
          Volver al menú
        </Link>
      </div>

      {error && (
        <p className="mb-4 rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200">
          {error}
        </p>
      )}

      {!showForm && (
        <div className="mb-6 flex gap-2">
          <button
            type="button"
            onClick={startNew}
            className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-100"
          >
            Nuevo evento
          </button>
          <button
            type="button"
            onClick={() => void loadList()}
            className="rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/5"
          >
            Recargar
          </button>
        </div>
      )}

      {loadingList && !showForm ? (
        <p className="text-sm text-zinc-500">Cargando…</p>
      ) : !showForm ? (
        <ul className="divide-y divide-white/10 rounded-lg border border-white/10 bg-black/30">
          {items.length === 0 && (
            <li className="p-4 text-sm text-zinc-500">No hay eventos. Crea uno o ejecuta el seed.</li>
          )}
          {items.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
              <div>
                <span className="font-medium text-violet-200">{row.title}</span>
                <span className="ml-2 text-zinc-500">({row.slug})</span>
                {!row.isActive && (
                  <span className="ml-2 rounded bg-zinc-800 px-1.5 text-xs text-zinc-400">inactivo</span>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(row)}
                  className="rounded border border-white/20 px-2 py-1 text-xs hover:bg-white/10"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => void remove(row.id)}
                  className="rounded border border-red-500/40 px-2 py-1 text-xs text-red-300 hover:bg-red-950/40"
                >
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {showForm && (
        <div className="space-y-4 rounded-lg border border-white/10 bg-black/40 p-4">
          <h2 className="text-sm font-semibold text-zinc-200">
            {mode === "new" ? "Nuevo evento" : "Editar evento"}
          </h2>

          <label className="block text-xs text-zinc-400">
            Slug
            <input
              className={inputCls}
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
              disabled={mode !== "new"}
            />
          </label>
          <label className="block text-xs text-zinc-400">
            Título
            <input
              className={inputCls}
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </label>
          <label className="block text-xs text-zinc-400">
            Cuerpo (usa {"{nationName}"})
            <textarea
              className={`${inputCls} min-h-[100px]`}
              value={form.bodyTemplate}
              onChange={(e) => setForm((f) => ({ ...f, bodyTemplate: e.target.value }))}
            />
          </label>
          <label className="block text-xs text-zinc-400">
            Resumen de efectos
            <input
              className={inputCls}
              value={form.effectsSummary}
              onChange={(e) => setForm((f) => ({ ...f, effectsSummary: e.target.value }))}
            />
          </label>
          <label className="block text-xs text-zinc-400">
            Icono / emoji
            <select
              className={inputCls}
              value={iconPreset}
              onChange={(e) => {
                const v = e.target.value;
                setIconPreset(v);
                if (v && v !== "custom") setForm((f) => ({ ...f, iconKey: v }));
              }}
            >
              {ICON_PRESETS.map((p) => (
                <option key={p.label} value={p.value}>
                  {p.label}
                </option>
              ))}
              <option value="custom">Personalizado (texto o ruta)</option>
            </select>
            {iconPreset === "custom" && (
              <input
                className={inputCls}
                placeholder="/ruta.png o emoji"
                value={form.iconKey ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, iconKey: e.target.value || null }))}
              />
            )}
          </label>
          <label className="block text-xs text-zinc-400">
            Imagen (URL o /public/…)
            <input
              className={inputCls}
              value={form.imageSrc ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, imageSrc: e.target.value || null }))}
            />
          </label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="block text-xs text-zinc-400">
              Duración (ms)
              <input
                type="number"
                className={inputCls}
                value={form.durationMs}
                onChange={(e) =>
                  setForm((f) => ({ ...f, durationMs: Number(e.target.value) || 0 }))
                }
              />
            </label>
            <label className="block text-xs text-zinc-400">
              Prob. inicio (%)
              <input
                type="number"
                className={inputCls}
                min={0}
                max={100}
                value={form.startProbability}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    startProbability: Number(e.target.value) || 0,
                  }))
                }
              />
            </label>
            <label className="block text-xs text-zinc-400">
              Orden
              <input
                type="number"
                className={inputCls}
                value={form.sortOrder}
                onChange={(e) =>
                  setForm((f) => ({ ...f, sortOrder: Number(e.target.value) || 0 }))
                }
              />
            </label>
            <label className="block text-xs text-zinc-400">
              Trigger
              <select
                className={inputCls}
                value={form.trigger}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    trigger: e.target.value as PilotoGameEventDTO["trigger"],
                  }))
                }
              >
                <option value="ON_NEW_GAME">Al iniciar partida</option>
              </select>
            </label>
          </div>
          <label className="block text-xs text-zinc-400">
            Alcance
            <select
              className={inputCls}
              value={form.scope}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  scope: e.target.value as PilotoGameEventDTO["scope"],
                  targetBuildingType:
                    e.target.value === "BUILDING_TYPE" ? f.targetBuildingType ?? "farm" : null,
                }))
              }
            >
              <option value="GLOBAL">Global (economía agregada)</option>
              <option value="NATION">Nación / jugador</option>
              <option value="BUILDING_TYPE">Tipo de edificio</option>
            </select>
          </label>
          {form.scope === "BUILDING_TYPE" && (
            <label className="block text-xs text-zinc-400">
              Tipo de edificio
              <select
                className={inputCls}
                value={form.targetBuildingType ?? "farm"}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    targetBuildingType: e.target.value as PilotoGameEventDTO["targetBuildingType"],
                  }))
                }
              >
                <option value="base">Base</option>
                <option value="farm">Granja</option>
                <option value="mine">Mina</option>
                <option value="barracks">Cuartel</option>
              </select>
            </label>
          )}
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-zinc-400">
              Mult. oro
              <input
                type="number"
                step="0.01"
                className={inputCls}
                value={form.modifiers.goldIncome ?? ""}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    modifiers: {
                      ...f.modifiers,
                      goldIncome: e.target.value === "" ? undefined : Number(e.target.value),
                    },
                  }))
                }
              />
            </label>
            <label className="block text-xs text-zinc-400">
              Mult. comida bruta
              <input
                type="number"
                step="0.01"
                className={inputCls}
                value={form.modifiers.foodGrossIncome ?? ""}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    modifiers: {
                      ...f.modifiers,
                      foodGrossIncome: e.target.value === "" ? undefined : Number(e.target.value),
                    },
                  }))
                }
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-zinc-400">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.once}
                onChange={(e) => setForm((f) => ({ ...f, once: e.target.checked }))}
              />
              Una vez por partida
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              />
              Activo
            </label>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void submit()}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {saving ? "Guardando…" : "Guardar"}
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              className="rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/5"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
