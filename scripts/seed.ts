import fs from "node:fs";
import path from "node:path";
import { loadCatalog, loadColorMatch, loadGameConfigs, loadPlayableLevels } from "../lib/content/load";
import { stepsForAge } from "../lib/content/level-steps";
import { assertSprint1Content } from "../lib/content/sprint1-checks";

async function main() {
  const catalog = loadCatalog();
  const levels = loadPlayableLevels();
  const level = levels.find((item) => item.id === "eng-starter-01");
  if (!level) throw new Error("缺少英语第 1 关");
  const game = loadColorMatch();

  const fixtures = new Map(levels.map((item) => [item.id, item]));
  const playableOutlines = catalog.levels.filter((item) => item.playable);
  if (playableOutlines.length < 20) {
    throw new Error("四科启蒙至少要有 20 关可玩大纲");
  }
  for (const outline of playableOutlines) {
    const item = fixtures.get(outline.id);
    if (!item) throw new Error(`${outline.id} 标了可玩，但没有夹具`);
    if (item.steps.filter((step) => step.type !== "speak").length < 2) {
      throw new Error(`${item.id} 至少要有两道可点的题`);
    }
  }
  for (const item of levels) {
    if (!catalog.levels.some((row) => row.id === item.id)) throw new Error(`目录里没有 ${item.id}`);
  }
  const gameConfigs = loadGameConfigs();
  const gamesById = new Map(gameConfigs.map((item) => [item.gameId, item]));
  const playableGames = catalog.games.filter((item) => item.playable);
  if (playableGames.length < 5) throw new Error("游戏乐园需要 5 个可玩游戏");
  for (const outline of playableGames) {
    const config = gamesById.get(outline.gameId);
    if (!config) throw new Error(`${outline.gameId} 标了可玩，但没有夹具`);
    if (config.dailyFree !== outline.dailyFree || config.dailyFree < 1) {
      throw new Error(`${outline.gameId} 的每日免费次数不一致`);
    }
  }
  if (!gamesById.has(game.gameId)) throw new Error("目录里没有可玩的颜色配对");
  const tapSteps = level.steps.filter((step) => step.type === "tap");
  if (tapSteps.length < 2 || !level.introScript.includes("Hello")) {
    throw new Error("英语第 1 关需要听讲稿和至少两道点选题");
  }
  const packCounts = new Map<string, number>();
  for (const item of catalog.levels) {
    packCounts.set(item.packId, (packCounts.get(item.packId) ?? 0) + 1);
  }
  for (const pack of catalog.packs) {
    if (packCounts.get(pack.id) !== pack.levelCount) {
      throw new Error(`${pack.id} 的关卡数和目录不一致`);
    }
  }
  const publicRoot = path.join(import.meta.dirname, "..", "public");
  for (const item of levels) {
    if (!item.rewardSticker) throw new Error(`${item.id} 没有结算贴纸`);
    if (!item.aDiff || !item.bDiff || !item.cDiff) throw new Error(`${item.id} 的年龄差异没写全`);
    if (item.steps.some((step) => !step.ages || step.ages.length === 0)) {
      throw new Error(`${item.id} 还有步骤没标年龄`);
    }
    const bands = (["A", "B", "C"] as const).map((age) => stepsForAge(item, age).map((step) => step.id).join(","));
    if (new Set(bands).size < 3) throw new Error(`${item.id} 三个年龄段看到的题目还一样`);
    const refs = JSON.stringify(item).match(/\/(?:art\/[a-z0-9-]+\.svg|audio\/[a-z0-9./-]+\.mp3)/g) ?? [];
    for (const ref of refs) {
      if (!fs.existsSync(path.join(publicRoot, ref.slice(1)))) throw new Error(`${item.id} 缺少文件 ${ref}`);
    }
  }
  for (const outline of catalog.games) {
    const config = gamesById.get(outline.gameId);
    if (config && config.howTo !== outline.howTo) {
      throw new Error(`${outline.gameId} 的玩法说明和目录不一致`);
    }
  }
  const gameRefs = JSON.stringify(gameConfigs).match(/\/(?:art\/[a-z0-9-]+\.svg|audio\/[a-z0-9./-]+\.mp3)/g) ?? [];
  for (const ref of gameRefs) {
    if (!fs.existsSync(path.join(publicRoot, ref.slice(1)))) throw new Error(`游戏缺少文件 ${ref}`);
  }

  const layout = fs.readFileSync(path.join(import.meta.dirname, "..", "app/layout.tsx"), "utf8");
  if (layout.includes("next/font/google") || layout.includes("fonts.googleapis.com") || layout.includes("fonts.gstatic.com")) {
    throw new Error("页面仍在运行时加载 Google Fonts");
  }
  const fontFiles = fs.readdirSync(path.join(publicRoot, "fonts")).filter((name) => name.endsWith(".woff2"));
  if (!fontFiles.some((name) => name.includes("nunito")) || !fontFiles.some((name) => name.includes("noto-sans-sc"))) {
    throw new Error("Nunito 和 Noto Sans SC 要放在 public/fonts");
  }
  if (!fs.existsSync(path.join(publicRoot, "audio/music/bgm-soft.mp3"))) throw new Error("缺少背景音乐");
  for (const animal of ["cat", "dog", "bird", "fish"]) {
    if (!fs.existsSync(path.join(publicRoot, "audio/animals", `${animal}.mp3`))) throw new Error(`缺少${animal}叫声`);
  }
  assertSprint1Content();
  console.log("夹具校验通过");
  console.log(`学科 ${catalog.subjects.length} · 课包 ${catalog.packs.length} · 关卡大纲 ${catalog.levels.length} · 游戏 ${catalog.games.length}`);
  console.log(`可玩关卡 ${levels.map((item) => item.id).join(", ")}`);
  console.log(`可玩游戏 ${gameConfigs.map((item) => item.gameId).join(", ")}`);

  if (process.env.SEED_DATABASE !== "1") {
    console.log("未设置 SEED_DATABASE=1，跳过写入 PostgreSQL。");
    return;
  }

  const { PrismaClient } = await import("@prisma/client");
  const { ensureDemoFamily, syncCatalog } = await import("../lib/api/catalog-sync");
  const prisma = new PrismaClient();
  try {
    await prisma.$connect();
    await syncCatalog(prisma);
    await ensureDemoFamily(prisma);
    console.log("已写入 PostgreSQL（课程目录、占位或哈希家长锁，以及小芽档案）。");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
