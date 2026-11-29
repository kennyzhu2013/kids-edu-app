"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { GameChrome, GameDone, GameReady, useRoundTimer } from "@/components/games/chrome";
import { gameResult, type GameResult } from "@/components/games/plugin";
import { HearButton, speakLine } from "@/components/games/voice";
import { playCue } from "@/lib/client/speech";
import type { GameDocument } from "@/lib/content/schemas";
import { cn } from "@/lib/utils";

type ColorGame = Extract<GameDocument, { kind: "color-match" }>;

const DROP_MS = 2800;

export function ColorMatch({
  game,
  remaining,
  onPlay,
  onEnd,
  onExit,
}: {
  game: ColorGame;
  remaining: string;
  onPlay: () => void;
  onEnd: (result: GameResult) => void;
  onExit: () => void;
}) {
  const [phase, setPhase] = useState<"ready" | "play" | "done">("ready");
  const [colorIndex, setColorIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [won, setWon] = useState(false);
  const [shake, setShake] = useState(false);
  const [note, setNote] = useState("");
  const [fall, setFall] = useState(0);
  const ended = useRef(false);
  const startedAt = useRef(0);
  const fallRef = useRef(0);
  const scoreRef = useRef(0);
  const color = game.colors[colorIndex % game.colors.length];
  const left = useRoundTimer(phase === "play", game.durationSec, () => end(false, scoreRef.current));

  function begin() {
    startedAt.current = Date.now();
    setPhase("play");
    onPlay();
  }

  function end(success: boolean, scoreOverride?: number) {
    if (ended.current) return;
    ended.current = true;
    setWon(success);
    setPhase("done");
    onEnd(
      gameResult(success, {
        score: scoreOverride ?? scoreRef.current,
        durationMs: startedAt.current > 0 ? Math.max(0, Date.now() - startedAt.current) : 0,
      }),
    );
  }

  useEffect(() => {
    if (phase !== "play") return;
    fallRef.current = 0;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const delta = now - last;
      last = now;
      fallRef.current = Math.min(1, fallRef.current + delta / DROP_MS);
      if (fallRef.current >= 1) {
        fallRef.current = 0;
        setNote("没接住");
        playCue("again");
      }
      setFall(fallRef.current);
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [phase, colorIndex]);

  function pick(id: string) {
    if (phase !== "play" || !color) return;
    if (id !== color.id) {
      playCue("again");
      setNote("再试一次");
      setShake(true);
      window.setTimeout(() => setShake(false), 350);
      return;
    }
    const nextScore = scoreRef.current + 1;
    scoreRef.current = nextScore;
    playCue("ok");
    setScore(nextScore);
    setNote("接住啦");
    fallRef.current = 0;
    setFall(0);
    if (nextScore >= game.winTarget) {
      end(true, nextScore);
      return;
    }
    const nextIndex = colorIndex + 1;
    const upcoming = game.colors[nextIndex % game.colors.length];
    setColorIndex(nextIndex);
    if (upcoming) speakLine(upcoming.audio, upcoming.speak ?? upcoming.label);
  }

  return (
    <GameChrome title={game.title} phase={phase} seconds={left} progress={`${score}/${game.winTarget}`} onExit={onExit}>
      {phase === "ready" ? (
        <GameReady
          title={game.title}
          titleEn={game.titleEn}
          howTo={game.howTo}
          remaining={remaining}
          audioIntro={game.audioIntro}
          introScript={game.introScript}
          onStart={() => {
            begin();
            const first = game.colors[0];
            if (first) speakLine(first.audio, first.speak ?? first.label);
          }}
        />
      ) : null}
      {phase === "play" && color ? (
        <div className={cn("flex flex-1 flex-col", shake && "shake")}>
          <div className="relative mt-4 h-64 overflow-hidden rounded-[28px] bg-white/80">
            <div
              className="absolute left-1/2 -translate-x-1/2"
              style={{ top: `${8 + fall * 68}%` }}
            >
              <Image
                src={`/art/ball-${color.id}.svg`}
                alt={`${color.label} ${color.labelEn}`}
                width={88}
                height={88}
                unoptimized
                className="size-20 object-contain drop-shadow-md"
              />
            </div>
          </div>
          <div className="mt-3 flex justify-center">
            <HearButton audio={color.audio} speak={color.speak ?? color.label} label="再听一次" />
          </div>
          <p className="mt-2 h-7 text-center text-lg font-black text-primary" role="status">
            {note}
          </p>
          <div className="mt-auto grid grid-cols-4 gap-2">
            {game.colors.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-label={`${item.label}篮子`}
                onClick={() => pick(item.id)}
                className="flex h-24 flex-col items-center justify-end rounded-t-[18px] border-x-4 border-t-4 border-b-[10px] bg-white pb-1 shadow-sm"
                style={{ borderColor: item.hex }}
              >
                <span className="mb-1 h-8 w-12 rounded-b-xl" style={{ background: item.hex }} />
                <span className="text-xs font-black text-[#5c4036]">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {phase === "done" ? (
        <GameDone won={won} title={won ? "接对啦！" : "时间到"} body={`接对 ${score} 个`} remaining={remaining} onExit={onExit} />
      ) : null}
    </GameChrome>
  );
}
