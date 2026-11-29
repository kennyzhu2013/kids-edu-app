"use client";

import { soundEnabled } from "@/lib/client/store";

export type SpeakResult = "played" | "muted" | "unavailable";

const CJK = /[\u4e00-\u9fff]/;

export function voiceLang(text: string) {
  return CJK.test(text) ? "zh-CN" : "en-US";
}

export function voiceCaption(result: SpeakResult) {
  if (result === "muted") return "朗读关着，看下面的字就行。";
  if (result === "unavailable") return "这台设备读不出来，看下面的字就行。";
  return "";
}

function isPlayableUrl(asset: string) {
  return asset.startsWith("https://") || asset.startsWith("http://") || asset.startsWith("/");
}

let activeAudio: HTMLAudioElement | null = null;
let playGeneration = 0;

function duckMusic(on: boolean) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("qimeng-duck", { detail: on }));
}

export function stopSpeech() {
  playGeneration += 1;
  activeAudio?.pause();
  activeAudio = null;
  duckMusic(false);
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // 部分 WebView 没有语音引擎。
  }
}

function speakAsync(text: string): Promise<SpeakResult> {
  const line = text.trim();
  if (!line) return Promise.resolve("unavailable");
  if (!soundEnabled()) return Promise.resolve("muted");
  if (typeof window === "undefined" || !window.speechSynthesis) return Promise.resolve("unavailable");
  return new Promise((resolve) => {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(line);
      utterance.lang = voiceLang(line);
      utterance.rate = utterance.lang === "zh-CN" ? 0.92 : 0.86;
      utterance.onend = () => resolve("played");
      utterance.onerror = () => resolve("unavailable");
      window.speechSynthesis.speak(utterance);
    } catch {
      resolve("unavailable");
    }
  });
}

export type LessonClip = {
  speechUrl?: string;
  speechText?: string;
  soundUrl?: string;
  soundOrder?: "before" | "after";
  before?: string[];
};

function clipUrls(clip: LessonClip) {
  const speech = clip.speechUrl && isPlayableUrl(clip.speechUrl) ? clip.speechUrl : "";
  const sound = clip.soundUrl && isPlayableUrl(clip.soundUrl) ? clip.soundUrl : "";
  const lead = (clip.before ?? []).filter((item) => item && isPlayableUrl(item));
  const pair = sound && speech ? (clip.soundOrder === "after" ? [speech, sound] : [sound, speech]) : [sound || speech];
  return [...lead, ...pair.filter(Boolean)];
}

function startSequence(urls: string[], fallback: string) {
  stopSpeech();
  if (!soundEnabled()) {
    return { immediate: "muted" as const, done: Promise.resolve("muted" as const) };
  }
  const list = urls.filter((item) => item && isPlayableUrl(item));
  if (list.length === 0) {
    duckMusic(true);
    const spoken = speakAsync(fallback).finally(() => duckMusic(false));
    return { immediate: "played" as const, done: spoken };
  }
  const generation = playGeneration;
  duckMusic(true);
  let resolveDone: (result: SpeakResult) => void = () => undefined;
  const done = new Promise<SpeakResult>((resolve) => {
    resolveDone = resolve;
  });
  let settled = false;
  const finish = (result: SpeakResult) => {
    if (settled || generation !== playGeneration) return;
    settled = true;
    activeAudio = null;
    duckMusic(false);
    resolveDone(result);
  };
  const playAt = (index: number) => {
    if (generation !== playGeneration) return;
    if (index >= list.length) {
      finish("played");
      return;
    }
    try {
      const audio = new Audio(list[index]);
      activeAudio = audio;
      const next = () => {
        if (activeAudio === audio) activeAudio = null;
        playAt(index + 1);
      };
      audio.onended = () => next();
      audio.onerror = () => {
        if (index === list.length - 1 && index === 0) void speakAsync(fallback).then(finish);
        else next();
      };
      void audio.play().catch(() => {
        if (index === 0 && list.length === 1) void speakAsync(fallback).then(finish);
        else next();
      });
    } catch {
      void speakAsync(fallback).then(finish);
    }
  };
  playAt(0);
  return { immediate: "played" as const, done };
}

function startPrompt(asset: string | undefined, fallback: string) {
  return startSequence(asset && isPlayableUrl(asset) ? [asset] : [], fallback);
}

export function playLesson(clip: LessonClip) {
  return startSequence(clipUrls(clip), clip.speechText ?? "").immediate;
}

export function playLessonAsync(clip: LessonClip) {
  return startSequence(clipUrls(clip), clip.speechText ?? "").done;
}

/** 有 http(s) 或站内地址才播文件。`asset:` 只是占位，没有媒体时改走朗读。 */
export function playPrompt(asset: string | undefined, fallback: string): SpeakResult {
  return startPrompt(asset, fallback).immediate;
}

export function playPromptAsync(asset: string | undefined, fallback: string) {
  return startPrompt(asset, fallback).done;
}

export function speak(text: string): SpeakResult {
  void speakAsync(text);
  const line = text.trim();
  if (!line) return "unavailable";
  if (!soundEnabled()) return "muted";
  if (typeof window === "undefined" || !window.speechSynthesis) return "unavailable";
  return "played";
}

const CUE_SRC = {
  ok: "/audio/sfx/ok.mp3",
  again: "/audio/sfx/again.mp3",
} as const;

let cueAudio: HTMLAudioElement | null = null;

/** 对错提示音。播放原创的木琴和轻轻的「再试试」，不再用正弦波哔声。 */
export function playCue(kind: "ok" | "again") {
  if (!soundEnabled() || typeof window === "undefined") return;
  try {
    cueAudio?.pause();
    const audio = new Audio(CUE_SRC[kind]);
    cueAudio = audio;
    audio.volume = 0.9;
    void audio.play().catch(() => undefined);
  } catch {
    // 无声设备或自动播放被拦下。
  }
}
