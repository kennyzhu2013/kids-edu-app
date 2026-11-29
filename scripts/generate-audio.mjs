import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const levelsDir = path.join(root, "content/fixtures/levels");
const voiceDir = process.env.PIPER_VOICE_DIR || path.join(os.tmpdir(), "piper-voices");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "qimeng-audio-"));

const VOICES = {
  zh: {
    file: "zh_CN-chaowen-medium.onnx",
    url: "https://huggingface.co/rhasspy/piper-voices/resolve/main/zh/zh_CN/chaowen/medium/zh_CN-chaowen-medium.onnx",
  },
  en: {
    file: "en_US-ljspeech-medium.onnx",
    url: "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/ljspeech/medium/en_US-ljspeech-medium.onnx",
  },
};

function ensureVoices() {
  fs.mkdirSync(voiceDir, { recursive: true });
  for (const voice of Object.values(VOICES)) {
    const model = path.join(voiceDir, voice.file);
    const config = `${model}.json`;
    if (fs.existsSync(model) && fs.existsSync(config) && fs.statSync(model).size > 1_000_000) continue;
    execFileSync("curl", ["-fsSL", "-o", model, voice.url], { stdio: "inherit" });
    execFileSync("curl", ["-fsSL", "-o", config, `${voice.url}.json`], { stdio: "inherit" });
    if (!fs.existsSync(model) || fs.statSync(model).size < 1_000_000) {
      throw new Error(`Piper 语音模型没有下完整：${model}`);
    }
  }
}

const speechJobs = [];

function synthesize(text, dest) {
  speechJobs.push({ text, dest });
}

function flushSpeech() {
  if (speechJobs.length === 0) return;
  ensureVoices();
  const jobFile = path.join(tmp, "speech-jobs.json");
  fs.writeFileSync(jobFile, JSON.stringify(speechJobs));
  execFileSync("python3", [path.join(root, "scripts/piper-batch.py"), voiceDir, jobFile], {
    stdio: "inherit",
    env: { ...process.env, HF_HUB_OFFLINE: "1", TRANSFORMERS_OFFLINE: "1" },
  });
}

function synthesizeGames() {
  const gamesDir = path.join(root, "content/fixtures/games");
  let made = 0;
  const jobs = [];
  for (const name of fs.readdirSync(gamesDir)) {
    if (!name.endsWith(".json")) continue;
    const game = JSON.parse(fs.readFileSync(path.join(gamesDir, name), "utf8"));
    const queue = (text, asset) => {
      if (!text || !asset || !asset.startsWith("/")) return;
      jobs.push([text, path.join(root, "public", asset.slice(1))]);
    };
    queue(game.introScript, game.audioIntro);
    queue(game.promptSpeak, game.promptAudio);
    for (const color of game.colors ?? []) queue(color.speak, color.audio);
    for (const shape of game.shapes ?? []) queue(shape.speak, shape.audio);
    for (const cue of Object.values(game.cues ?? {})) queue(cue.speak, cue.audio);
  }
  for (const [text, dest] of jobs) {
    synthesize(text, dest);
    made += 1;
    console.log(dest.replace(root, ""));
  }
  console.log(`游戏语音 ${made} 条`);
}

function writeWav(file, samples, sampleRate) {
  const dataSize = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);
  for (let index = 0; index < samples.length; index += 1) {
    const sample = Math.max(-1, Math.min(1, samples[index]));
    buffer.writeInt16LE(Math.round(sample * 32767), 44 + index * 2);
  }
  fs.writeFileSync(file, buffer);
}

function noise(index) {
  const value = Math.sin(index * 12.9898) * 43758.5453;
  return (value - Math.floor(value)) * 2 - 1;
}

function addMallet(samples, sampleRate, frequency, start, duration, amplitude) {
  const from = Math.floor(start * sampleRate);
  const to = Math.min(samples.length, Math.floor((start + duration) * sampleRate));
  for (let index = from; index < to; index += 1) {
    const time = (index - from) / sampleRate;
    const attack = Math.sin(Math.min(1, time / 0.008) * (Math.PI / 2));
    const envelope = attack * Math.exp(-time * 7.2);
    const tone =
      Math.sin(2 * Math.PI * frequency * time) +
      0.28 * Math.sin(2 * Math.PI * frequency * 2.76 * time) +
      0.08 * noise(index) * Math.exp(-time * 40);
    samples[index] += tone * envelope * amplitude;
  }
}

function synthesizeCues() {
  const sampleRate = 22050;
  const cues = {
    ok: { seconds: 0.72, notes: [[523.25, 0], [659.25, 0.11], [783.99, 0.22]] },
    again: { seconds: 0.55, notes: [[392, 0], [311.13, 0.16]] },
  };
  const dir = path.join(root, "public/audio/sfx");
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, cue] of Object.entries(cues)) {
    const samples = new Array(Math.floor(cue.seconds * sampleRate)).fill(0);
    const amplitude = name === "ok" ? 0.55 : 0.42;
    for (const [frequency, start] of cue.notes) addMallet(samples, sampleRate, frequency, start, 0.48, amplitude);
    let peak = 0.001;
    for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
    for (let index = 0; index < samples.length; index += 1) samples[index] = (samples[index] / peak) * 0.86;
    const wav = path.join(tmp, `${name}.wav`);
    const dest = path.join(dir, `${name}.mp3`);
    writeWav(wav, samples, sampleRate);
    execFileSync(
      "ffmpeg",
      ["-y", "-loglevel", "error", "-i", wav, "-ar", "22050", "-ac", "1", "-codec:a", "libmp3lame", "-b:a", "64k", dest],
      { stdio: "ignore" },
    );
    fs.unlinkSync(wav);
  }
  console.log("提示音 ok / again");
}

function toMp3(wav, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  execFileSync(
    "ffmpeg",
    ["-y", "-loglevel", "error", "-i", wav, "-ar", "22050", "-ac", "1", "-codec:a", "libmp3lame", "-b:a", "64k", dest],
    { stdio: "ignore" },
  );
}

function writeTone(samples, sampleRate, dest, target = 0.78) {
  let peak = 0.001;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  const edge = Math.floor(0.02 * sampleRate);
  for (let index = 0; index < samples.length; index += 1) {
    let gain = target / peak;
    if (index < edge) gain *= index / edge;
    if (index > samples.length - edge) gain *= (samples.length - index) / edge;
    samples[index] *= gain;
  }
  const wav = path.join(tmp, `${path.basename(dest, ".mp3")}.wav`);
  writeWav(wav, samples, sampleRate);
  toMp3(wav, dest);
  fs.unlinkSync(wav);
}

function addPad(samples, sampleRate, frequency, start, duration, amplitude) {
  const from = Math.floor(start * sampleRate);
  const to = Math.min(samples.length, Math.floor((start + duration) * sampleRate));
  for (let index = from; index < to; index += 1) {
    const time = (index - from) / sampleRate;
    const env = Math.sin(Math.min(1, time / 0.12) * (Math.PI / 2)) * Math.min(1, (duration - time) / 0.18);
    samples[index] += Math.sin(2 * Math.PI * frequency * time) * env * amplitude;
  }
}

function synthesizeAnimals() {
  const sampleRate = 22050;
  const dir = path.join(root, "public/audio/animals");
  fs.mkdirSync(dir, { recursive: true });
  const clip = (seconds, paint) => {
    const samples = new Array(Math.floor(seconds * sampleRate)).fill(0);
    paint(samples, sampleRate);
    return samples;
  };
  const meow = (samples, sampleRate, start) => {
    const duration = 0.4;
    const from = Math.floor(start * sampleRate);
    const to = Math.min(samples.length, from + Math.floor(duration * sampleRate));
    for (let index = from; index < to; index += 1) {
      const time = (index - from) / sampleRate;
      const env = Math.sin(Math.min(1, time / 0.035) * (Math.PI / 2)) * Math.exp(-time * 3.1);
      const frequency = 760 - 320 * time + 70 * Math.sin(time * 14);
      const tone =
        Math.sin(2 * Math.PI * frequency * time) +
        0.38 * Math.sin(2 * Math.PI * frequency * 2 * time) +
        0.12 * Math.sin(2 * Math.PI * frequency * 3 * time);
      samples[index] += tone * env;
    }
  };
  const woof = (samples, sampleRate, start) => {
    const duration = 0.15;
    const from = Math.floor(start * sampleRate);
    const to = Math.min(samples.length, from + Math.floor(duration * sampleRate));
    for (let index = from; index < to; index += 1) {
      const time = (index - from) / sampleRate;
      const env = Math.sin(Math.min(1, time / 0.012) * (Math.PI / 2)) * Math.exp(-time * 16);
      const tone = Math.sin(2 * Math.PI * 145 * time) + 0.8 * noise(index) * Math.exp(-time * 22);
      samples[index] += tone * env;
    }
  };
  const chirp = (samples, sampleRate, start, base) => {
    const duration = 0.09;
    const from = Math.floor(start * sampleRate);
    const to = Math.min(samples.length, from + Math.floor(duration * sampleRate));
    for (let index = from; index < to; index += 1) {
      const time = (index - from) / sampleRate;
      const env = Math.sin(Math.min(1, time / 0.01) * (Math.PI / 2)) * Math.exp(-time * 22);
      const frequency = base + 1100 * (time / duration);
      samples[index] += Math.sin(2 * Math.PI * frequency * time) * env;
    }
  };
  const bubble = (samples, sampleRate, start) => {
    const duration = 0.13;
    const from = Math.floor(start * sampleRate);
    const to = Math.min(samples.length, from + Math.floor(duration * sampleRate));
    for (let index = from; index < to; index += 1) {
      const time = (index - from) / sampleRate;
      const env = Math.sin(Math.min(1, time / 0.008) * (Math.PI / 2)) * Math.exp(-time * 12);
      const frequency = 640 * Math.exp(-time * 16);
      samples[index] += Math.sin(2 * Math.PI * frequency * time) * env;
    }
  };
  const library = {
    cat: clip(1.05, (samples, sampleRate) => {
      meow(samples, sampleRate, 0.04);
      meow(samples, sampleRate, 0.52);
    }),
    dog: clip(0.85, (samples, sampleRate) => {
      woof(samples, sampleRate, 0.05);
      woof(samples, sampleRate, 0.32);
      woof(samples, sampleRate, 0.58);
    }),
    bird: clip(0.95, (samples, sampleRate) => {
      chirp(samples, sampleRate, 0.06, 2400);
      chirp(samples, sampleRate, 0.22, 2800);
      chirp(samples, sampleRate, 0.4, 2200);
      chirp(samples, sampleRate, 0.62, 3100);
    }),
    fish: clip(0.9, (samples, sampleRate) => {
      bubble(samples, sampleRate, 0.06);
      bubble(samples, sampleRate, 0.28);
      bubble(samples, sampleRate, 0.5);
    }),
  };
  for (const [name, samples] of Object.entries(library)) {
    writeTone(samples, sampleRate, path.join(dir, `${name}.mp3`));
  }
  console.log("动物叫声 cat / dog / bird / fish");
}

function synthesizeMusic() {
  const sampleRate = 22050;
  const dir = path.join(root, "public/audio/music");
  fs.mkdirSync(dir, { recursive: true });
  const tone = (seconds, notes) => {
    const samples = new Array(Math.floor(seconds * sampleRate)).fill(0);
    for (const [frequency, start, duration, amplitude] of notes) {
      addMallet(samples, sampleRate, frequency, start, duration, amplitude);
    }
    return samples;
  };
  const pieces = {
    "tone-high": tone(0.9, [[880, 0.08, 0.6, 0.45]]),
    "tone-low": tone(0.9, [[196, 0.08, 0.65, 0.5]]),
    "tone-rise": tone(1.3, [[330, 0.05, 0.4, 0.4], [440, 0.32, 0.4, 0.4], [554, 0.6, 0.45, 0.42]]),
    "tone-fall": tone(1.3, [[554, 0.05, 0.4, 0.4], [440, 0.32, 0.4, 0.4], [330, 0.6, 0.45, 0.42]]),
    "rhythm-fast": tone(1.25, [0, 1, 2, 3, 4, 5, 6, 7].map((index) => [523, 0.05 + index * 0.13, 0.16, 0.36])),
    "rhythm-slow": tone(1.7, [0, 1, 2].map((index) => [392, 0.08 + index * 0.48, 0.4, 0.34])),
    "dyn-loud": tone(0.8, [[392, 0.05, 0.55, 0.72]]),
    "dyn-soft": tone(0.9, [[392, 0.08, 0.6, 0.16]]),
    "inst-drum": tone(0.85, [[110, 0.05, 0.22, 0.7], [98, 0.32, 0.22, 0.62], [110, 0.56, 0.2, 0.55]]),
    "inst-bell": tone(1.1, [[1046, 0.06, 0.55, 0.28], [1318, 0.28, 0.5, 0.22], [1568, 0.52, 0.45, 0.18]]),
    "pat-3": tone(1.15, [[494, 0.08, 0.28, 0.4], [494, 0.38, 0.28, 0.4], [494, 0.68, 0.28, 0.4]]),
    "pat-2": tone(1.15, [[494, 0.12, 0.34, 0.4], [494, 0.62, 0.34, 0.4]]),
  };
  for (const [name, samples] of Object.entries(pieces)) {
    const target = name === "dyn-soft" ? 0.2 : name === "dyn-loud" ? 0.92 : 0.72;
    writeTone(samples, sampleRate, path.join(dir, `${name}.mp3`), target);
  }

  const bpm = 72;
  const beat = 60 / bpm;
  const bars = 8;
  const bed = new Array(Math.floor(bars * 4 * beat * sampleRate)).fill(0);
  const scale = [261.63, 329.63, 392, 440, 523.25];
  const pattern = [0, 2, 4, 2, 1, 2, 3, 2];
  for (let bar = 0; bar < bars; bar += 1) {
    pattern.forEach((degree, index) => {
      addMallet(bed, sampleRate, scale[degree], (bar * 4 + index * 0.5) * beat, 0.36, bar % 2 === 0 ? 0.2 : 0.14);
    });
    addPad(bed, sampleRate, 196, bar * 4 * beat, beat * 3.2, 0.05);
    addPad(bed, sampleRate, 246.94, bar * 4 * beat, beat * 3.2, 0.035);
  }
  writeTone(bed, sampleRate, path.join(dir, "bgm-soft.mp3"), 0.5);
  console.log("原创音乐和背景循环");
}

const gamesOnly = process.argv.includes("--games");
const levelsOnly = process.argv.includes("--levels");
const missingOnly = process.argv.includes("--missing");

function needed(dest) {
  if (!missingOnly) return true;
  return !fs.existsSync(dest) || fs.statSync(dest).size < 400;
}

synthesizeAnimals();
synthesizeMusic();

if (!levelsOnly && !missingOnly) {
  synthesizeCues();
  synthesizeGames();
}

if (missingOnly && !levelsOnly) {
  const gamesDir = path.join(root, "content/fixtures/games");
  let made = 0;
  for (const name of fs.readdirSync(gamesDir)) {
    if (!name.endsWith(".json")) continue;
    const game = JSON.parse(fs.readFileSync(path.join(gamesDir, name), "utf8"));
    const queue = (text, asset) => {
      if (!text || !asset || !asset.startsWith("/")) return;
      const dest = path.join(root, "public", asset.slice(1));
      if (!needed(dest)) return;
      synthesize(text, dest);
      made += 1;
      console.log(dest.replace(root, ""));
    };
    queue(game.introScript, game.audioIntro);
    queue(game.promptSpeak, game.promptAudio);
    for (const color of game.colors ?? []) queue(color.speak, color.audio);
    for (const shape of game.shapes ?? []) queue(shape.speak, shape.audio);
    for (const cue of Object.values(game.cues ?? {})) queue(cue.speak, cue.audio);
  }
  console.log(`补游戏语音 ${made} 条`);
}

let count = 0;
if (!gamesOnly) for (const name of fs.readdirSync(levelsDir)) {
  if (!name.endsWith(".json")) continue;
  const file = path.join(levelsDir, name);
  const level = JSON.parse(fs.readFileSync(file, "utf8"));
  const introPath = path.join(root, "public", "audio", level.id, "intro.mp3");
  level.audioIntro = `/audio/${level.id}/intro.mp3`;
  if (needed(introPath)) {
    synthesize(level.introScript, introPath);
    count += 1;
  }
  let changed = false;
  for (const step of level.steps ?? []) {
    const line = step.promptSpeak || step.promptText;
    if (!line) continue;
    const stepPath = path.join(root, "public", "audio", level.id, `${step.id}.mp3`);
    const audio = `/audio/${level.id}/${step.id}.mp3`;
    if (step.promptAudio !== audio) {
      step.promptAudio = audio;
      changed = true;
    }
    if (needed(stepPath)) {
      synthesize(line, stepPath);
      count += 1;
    }
  }
  if (!missingOnly || changed) fs.writeFileSync(file, `${JSON.stringify(level, null, 2)}\n`);
  if (count > 0 && count % 20 === 0) console.log(`已合成 ${count}`);
}

flushSpeech();
fs.rmSync(tmp, { recursive: true, force: true });
if (!gamesOnly) console.log(`排队语音 ${count} 条`);
