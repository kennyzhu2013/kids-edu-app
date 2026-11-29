import type { LevelDocument } from "@/lib/content/schemas";

export type StickerCard = {
  levelId: string;
  packId: string;
  title: string;
  src: string;
  earned: boolean;
};

export function stickerBook(levels: LevelDocument[], completed: Set<string>): StickerCard[] {
  return [...levels]
    .sort((a, b) => a.packId.localeCompare(b.packId) || a.order - b.order || a.id.localeCompare(b.id))
    .map((level) => ({
      levelId: level.id,
      packId: level.packId,
      title: level.title,
      src: level.rewardSticker ?? "",
      earned: completed.has(level.id),
    }));
}
