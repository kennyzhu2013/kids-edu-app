"use client";

import { useEffect, useRef } from "react";
import { musicEnabled, useMusicPreference } from "@/lib/client/store";

const BED = "/audio/music/bgm-soft.mp3";
const OPEN = 0.16;
const DUCKED = 0.04;

/** 轻柔的原创循环。朗读时把音量压低，设置里可以关掉。 */
export function MusicBed() {
  const music = useMusicPreference();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio(BED);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = OPEN;
    audioRef.current = audio;
    const unlock = () => {
      if (!musicEnabled()) return;
      void audio.play().catch(() => undefined);
    };
    const onDuck = (event: Event) => {
      const ducked = Boolean((event as CustomEvent<boolean>).detail);
      audio.volume = ducked ? DUCKED : OPEN;
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("qimeng-duck", onDuck);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("qimeng-duck", onDuck);
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!music) {
      audio.pause();
      return;
    }
    void audio.play().catch(() => undefined);
  }, [music]);

  return null;
}
