function pick<T>(xs: readonly T[]): T {
  return xs[Math.floor(Math.random() * xs.length)]!;
}

const KINDS = [
  "Reino",
  "República",
  "Confederación",
  "Principado",
  "Marca",
  "Ducado",
  "Unión",
  "Liga",
  "Imperio",
  "Federación",
  "Protectorado",
  "Estado",
] as const;

const PLACES = [
  "Aldoria",
  "Torvall",
  "Silmaren",
  "Kharos",
  "Vestrund",
  "Ostravia",
  "Ithilmar",
  "Drakensang",
  "Calabrin",
  "Melnor",
  "Zefir",
  "Solmar",
  "Umbral",
  "Norveth",
  "Esteldor",
  "Pyrenis",
  "Marcland",
  "Veridian",
  "Rubicon",
  "Casparia",
  "Lunaris",
  "Sturmhall",
  "Frostgard",
  "Emberfall",
  "Thornwick",
  "Bellmere",
  "Ashford",
  "Highfen",
  "Duskmire",
  "Goldcrest",
  "Veloza",
] as const;

const ALT_PREFIX = ["Gran", "Nueva", "Alta", "Libre", "Unida", "Serena"] as const;

/** Nombre de nación procedural para la pantalla de nueva partida. */
export function randomNationName(): string {
  if (Math.random() < 0.35) {
    return `${pick(ALT_PREFIX)} ${pick(PLACES)}`;
  }
  return `${pick(KINDS)} de ${pick(PLACES)}`;
}
