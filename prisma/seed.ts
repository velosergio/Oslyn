import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../app/generated/prisma/client";
import {
  PilotoEventScope,
  PilotoEventTrigger,
} from "../app/generated/prisma/enums";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL no definida para seed.");
}

const prisma = new PrismaClient({ adapter: new PrismaMariaDb(url) });

async function main() {
  await prisma.pilotoGameEvent.upsert({
    where: { slug: "foundation_festivals" },
    create: {
      slug: "foundation_festivals",
      title: "Fiestas de la Fundación",
      bodyTemplate:
        "Los habitantes de {nationName} celebran con alegría el nacimiento de la nación. " +
        "Plazas llenas, mesas compartidas y cantos a la esperanza marcan este día memorable. " +
        "El ánimo colectivo impulsa por un tiempo la actividad económica.",
      effectsSummary:
        "+10% ingresos de oro y +10% ingresos de comida (producción) — 2 min",
      imageSrc: null,
      iconKey: "🎉",
      durationMs: 120_000,
      startProbability: 100,
      trigger: PilotoEventTrigger.ON_NEW_GAME,
      once: true,
      isActive: true,
      scope: PilotoEventScope.NATION,
      targetBuildingType: null,
      modifiers: { goldIncome: 1.1, foodGrossIncome: 1.1 },
      sortOrder: 0,
    },
    update: {
      title: "Fiestas de la Fundación",
      bodyTemplate:
        "Los habitantes de {nationName} celebran con alegría el nacimiento de la nación. " +
        "Plazas llenas, mesas compartidas y cantos a la esperanza marcan este día memorable. " +
        "El ánimo colectivo impulsa por un tiempo la actividad económica.",
      effectsSummary:
        "+10% ingresos de oro y +10% ingresos de comida (producción) — 2 min",
      iconKey: "🎉",
      durationMs: 120_000,
      startProbability: 100,
      trigger: PilotoEventTrigger.ON_NEW_GAME,
      once: true,
      isActive: true,
      scope: PilotoEventScope.NATION,
      targetBuildingType: null,
      modifiers: { goldIncome: 1.1, foodGrossIncome: 1.1 },
      sortOrder: 0,
    },
  });

  await prisma.pilotoGameEvent.upsert({
    where: { slug: "developer_blessing" },
    create: {
      slug: "developer_blessing",
      title: "Bendición de los Desarrolladores:",
      bodyTemplate:
        "Hola Amig@: te escribe Sergio Veloza, creador del juego. Gracias por jugarlo. " +
        "Esta partida será especial: recibirás +20% de ingreso en oro y en producción de comida. " +
        "Si te gusta el juego, ayúdanos dejando una estrellita en GitHub: https://github.com/velosergio/",
      effectsSummary: "+20% oro y comida bruta — 2 min",
      imageSrc: null,
      iconKey: "⭐",
      durationMs: 120_000,
      startProbability: 15,
      trigger: PilotoEventTrigger.ON_NEW_GAME,
      once: true,
      isActive: true,
      scope: PilotoEventScope.NATION,
      targetBuildingType: null,
      modifiers: { goldIncome: 1.2, foodGrossIncome: 1.2 },
      sortOrder: 1,
    },
    update: {
      title: "Bendición de los Desarrolladores:",
      bodyTemplate:
        "Hola Amig@: te escribe Sergio Veloza, creador del juego. Gracias por jugarlo. " +
        "Esta partida será especial: recibirás +20% de ingreso en oro y en producción de comida. " +
        "Si te gusta el juego, ayúdanos dejando una estrellita en GitHub: https://github.com/velosergio/",
      effectsSummary: "+20% oro y comida bruta — 2 min",
      iconKey: "⭐",
      durationMs: 120_000,
      startProbability: 15,
      trigger: PilotoEventTrigger.ON_NEW_GAME,
      once: true,
      isActive: true,
      scope: PilotoEventScope.NATION,
      targetBuildingType: null,
      modifiers: { goldIncome: 1.2, foodGrossIncome: 1.2 },
      sortOrder: 1,
    },
  });

  await prisma.pilotoGameEvent.upsert({
    where: { slug: "hambruna" },
    create: {
      slug: "hambruna",
      title: "Hambruna",
      bodyTemplate:
        "Las cosechas fallan y los graneros vacíos pesan sobre {nationName}. " +
        "La gente debilitada emigra o perece; solo cuando la tierra vuelva a dar " +
        "de comer más de lo que se consume habrá tregua.",
      effectsSummary:
        "−10% población al inicio; pérdida extra progresiva hasta que el balance de comida/s sea positivo",
      imageSrc: null,
      iconKey: "🌾",
      durationMs: 1,
      startProbability: 20,
      trigger: PilotoEventTrigger.ON_NEW_GAME,
      once: true,
      isActive: true,
      scope: PilotoEventScope.NATION,
      targetBuildingType: null,
      modifiers: { goldIncome: 1, foodGrossIncome: 1 },
      sortOrder: 2,
    },
    update: {
      title: "Hambruna",
      bodyTemplate:
        "Las cosechas fallan y los graneros vacíos pesan sobre {nationName}. " +
        "La gente debilitada emigra o perece; solo cuando la tierra vuelva a dar " +
        "de comer más de lo que se consume habrá tregua.",
      effectsSummary:
        "−10% población al inicio; pérdida extra progresiva hasta que el balance de comida/s sea positivo",
      iconKey: "🌾",
      durationMs: 1,
      startProbability: 20,
      trigger: PilotoEventTrigger.ON_NEW_GAME,
      once: true,
      isActive: true,
      scope: PilotoEventScope.NATION,
      targetBuildingType: null,
      modifiers: { goldIncome: 1, foodGrossIncome: 1 },
      sortOrder: 2,
    },
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => void prisma.$disconnect());
