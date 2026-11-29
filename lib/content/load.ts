import fs from "node:fs";
import path from "node:path";
import catalogJson from "@/content/fixtures/catalog.json";
import colorMatchJson from "@/content/fixtures/games/game-color-match.json";
import countDashJson from "@/content/fixtures/games/game-count-dash.json";
import habitOrderJson from "@/content/fixtures/games/game-habit-order.json";
import shapeFitJson from "@/content/fixtures/games/game-shape-fit.json";
import spotAnimalJson from "@/content/fixtures/games/game-spot-animal.json";
import {
  catalogSchema,
  gameDocumentSchema,
  levelDocumentSchema,
  type Catalog,
  type GameDocument,
  type LevelDocument,
} from "@/lib/content/schemas";

function readLevelFiles(): unknown[] {
  const dir = path.join(process.cwd(), "content/fixtures/levels");
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => JSON.parse(fs.readFileSync(path.join(dir, name), "utf8")) as unknown);
}

const levelFiles = readLevelFiles();

function parseOrThrow<T>(name: string, result: { success: true; data: T } | { success: false; error: { issues: unknown[] } }): T {
  if (!result.success) {
    throw new Error(`${name} 校验失败：${JSON.stringify(result.error.issues)}`);
  }
  return result.data;
}

export function loadCatalog(): Catalog {
  return parseOrThrow("catalog", catalogSchema.safeParse(catalogJson));
}

export function loadPlayableLevels(): LevelDocument[] {
  return levelFiles.map((level) => {
    const parsed = parseOrThrow(
      typeof level === "object" && level && "id" in level ? String(level.id) : "level",
      levelDocumentSchema.safeParse(level),
    );
    return parsed;
  });
}

export function loadPlayableLevel(): LevelDocument {
  return loadPlayableLevels()[0];
}

const gameFiles = [colorMatchJson, spotAnimalJson, countDashJson, shapeFitJson, habitOrderJson];

export function loadGameConfigs(): GameDocument[] {
  return gameFiles.map((game) => {
    const name = typeof game === "object" && game && "gameId" in game ? String(game.gameId) : "game";
    return parseOrThrow(name, gameDocumentSchema.safeParse(game));
  });
}

export function loadColorMatch(): GameDocument {
  const game = loadGameConfigs().find((item) => item.gameId === "game-color-match");
  if (!game) throw new Error("缺少颜色配对");
  return game;
}
