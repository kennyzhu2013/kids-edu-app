"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackLink, Screen } from "@/components/screen";
import { EmptyPanel } from "@/components/empty-panel";
import { LoadingScreen } from "@/components/loading-screen";
import { OfflineState } from "@/components/offline-state";
import { api, failureKind, type FailureKind } from "@/lib/client/api";
import { readChild, useChild } from "@/lib/client/store";
import type { StickerCard } from "@/lib/content/stickers";
import { cn } from "@/lib/utils";

const PACK_NAME: Record<string, string> = {
  "eng-starter": "英语",
  "lang-starter": "语文",
  "life-starter": "生活",
  "math-life": "生活数学",
  "math-starter": "数学",
  "pinyin-starter": "拼音",
  "story-zh": "绘本",
  "story-en": "英语绘本",
  "art-create": "艺术",
  "music-starter": "音乐",
};

export function StickerScreen() {
  const router = useRouter();
  const child = useChild();
  const [stickers, setStickers] = useState<StickerCard[] | null>(null);
  const [problem, setProblem] = useState<FailureKind | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!readChild()) router.replace("/onboarding/age");
    }, 0);
    return () => window.clearTimeout(timer);
  }, [child, router]);

  useEffect(() => {
    if (!child) return;
    let ignore = false;
    api<{ stickers?: StickerCard[] }>(`/api/progress/summary?childId=${encodeURIComponent(child.id)}`)
      .then((data) => {
        if (!ignore) setStickers(data.stickers ?? []);
      })
      .catch((error: unknown) => {
        if (!ignore) setProblem(failureKind(error));
      });
    return () => {
      ignore = true;
    };
  }, [attempt, child]);

  if (!child) return <LoadingScreen />;
  if (problem) {
    return (
      <OfflineState
        kind={problem}
        backHref="/mine"
        onRetry={() => {
          setProblem(null);
          setStickers(null);
          setAttempt((value) => value + 1);
        }}
      />
    );
  }
  if (!stickers) return <LoadingScreen />;

  const earned = stickers.filter((item) => item.earned).length;
  const packs = [...new Set(stickers.map((item) => item.packId))];

  return (
    <Screen>
      <div className="px-5 pt-4 pb-10">
        <BackLink href="/mine" />
        <h1 className="mt-4 text-3xl font-black">我的贴纸</h1>
        <p className="mt-2 font-bold text-muted-foreground">
          收集了 {earned} / {stickers.length} 张
        </p>
        {stickers.length === 0 ? <EmptyPanel title="还没有贴纸" body="先去玩一关，结算时就会得到一张。" /> : null}
        {packs.map((packId) => {
          const items = stickers.filter((item) => item.packId === packId);
          return (
            <section key={packId} className="mt-6">
              <h2 className="text-lg font-black">{PACK_NAME[packId] ?? packId}</h2>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {items.map((item) => (
                  <div key={item.levelId} className="rounded-[22px] bg-white p-2 text-center shadow-sm">
                    {item.src ? (
                      <Image
                        src={item.src}
                        alt={item.earned ? `${item.title}贴纸` : `${item.title}还没得到`}
                        width={96}
                        height={96}
                        unoptimized
                        className={cn("mx-auto size-20", !item.earned && "opacity-30 grayscale")}
                      />
                    ) : null}
                    <p className="mt-1 truncate text-xs font-black">{item.earned ? item.title : "未获得"}</p>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </Screen>
  );
}
