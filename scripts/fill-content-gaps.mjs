import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const levelsDir = path.join(root, "content/fixtures/levels");

function artChoices(spec) {
  return spec.split(";").map((part) => {
    const [id, label, visual] = part.split("|");
    return { id, label, visual: `/art/${visual}.svg` };
  });
}

function tap(id, speak, text, answer, spec, ages, points) {
  const step = {
    id,
    type: "tap",
    promptSpeak: speak,
    promptText: text,
    answer,
    ages: ages.split(","),
    choices: artChoices(spec),
  };
  if (points) step.knowledgePointIds = points.split(",");
  return step;
}

function speak(id, line, ages, points) {
  const step = {
    id,
    type: "speak",
    ages: ages.split(","),
    promptText: `跟读：${line}`,
    promptSpeak: line,
    speakText: line,
    answer: "spoken",
  };
  if (points) step.knowledgePointIds = points.split(",");
  return step;
}

function visible(level, age) {
  const matched = level.steps.filter((step) => !step.ages || step.ages.includes(age));
  return matched.length > 0 ? matched : level.steps;
}

function signature(level, age) {
  return visible(level, age)
    .map((step) => step.id)
    .join(",");
}

function addStep(level, step) {
  if (level.steps.some((item) => item.id === step.id)) return;
  step.promptAudio = `/audio/${level.id}/${step.id}.mp3`;
  if (level.packId === "math-starter" && (!step.knowledgePointIds || step.knowledgePointIds.length === 0)) {
    step.knowledgePointIds = level.knowledgePointIds.slice(0, 1);
  }
  level.steps.push(step);
}

const THICKEN = {
  "eng-starter-06": [
    tap("q5", "baby", "听 baby，点宝宝", "baby", "dad|爸爸|dad;baby|宝宝|baby;mom|妈妈|mom", "A,B,C"),
    tap("q6", "family", "听 family，点家人", "mom", "run|跑|run;mom|妈妈|mom;apple|苹果|apple-red", "A,B,C"),
    tap("q-a", "mom", "点妈妈", "mom", "mom|妈妈|mom;dad|爸爸|dad", "A"),
    tap("q-b", "dad", "再听 dad，点爸爸", "dad", "baby|宝宝|baby;hat|帽子|hat;dad|爸爸|dad", "B"),
    tap("q-c", "This is my dad", "听句子，点爸爸", "dad", "mom|妈妈|mom;dad|爸爸|dad;baby|宝宝|baby", "C"),
  ],
  "eng-starter-07": [
    tap("q5", "bread", "听 bread，点面包", "bread", "apple|苹果|apple-red;milk|牛奶|milk;bread|面包|bread", "A,B,C"),
    tap("q6", "milk", "喝的是哪一个？", "milk", "bread|面包|bread;hat|帽子|hat;milk|牛奶|milk", "A,B,C"),
    tap("q-a", "apple", "点苹果", "apple", "apple|苹果|apple-red;bread|面包|bread", "A"),
    speak("q-b", "bread", "B"),
    tap("q-c", "I like milk", "听句子，点牛奶", "milk", "apple|苹果|apple-red;milk|牛奶|milk;bread|面包|bread", "C"),
  ],
  "eng-starter-08": [
    tap("q5", "stand", "听 stand，点站好", "stand", "run|跑|run;jump|跳|jump;stand|站|stand", "A,B,C"),
    tap("q6", "run", "要往前，听 run", "run", "stand|站|stand;run|跑|run;jump|跳|jump", "A,B,C"),
    tap("q-a", "jump", "点跳", "jump", "jump|跳|jump;stand|站|stand", "A"),
    speak("q-b", "jump", "B"),
    tap("q-c", "I can run", "听句子，点跑", "run", "jump|跳|jump;stand|站|stand;run|跑|run", "C"),
  ],
  "eng-starter-09": [
    tap("q5", "hat", "出太阳，听 hat", "hat", "hat|帽子|hat;coat|外套|coat;umbrella|伞|umbrella", "A,B,C"),
    tap("q6", "coat", "天冷了，听 coat", "coat", "umbrella|伞|umbrella;hat|帽子|hat;coat|外套|coat", "A,B,C"),
    tap("q-a", "hat", "点帽子", "hat", "hat|帽子|hat;coat|外套|coat", "A"),
    speak("q-b", "coat", "B"),
    tap("q-c", "It is cold", "天冷了，点该穿的", "coat", "hat|帽子|hat;coat|外套|coat;umbrella|伞|umbrella", "C"),
  ],
  "eng-starter-10": [
    tap("q5", "run", "听 run，点动作", "run", "mom|妈妈|mom;apple|苹果|apple-red;run|跑|run", "A,B,C"),
    tap("q6", "mom", "听 mom，点家人", "mom", "apple|苹果|apple-red;run|跑|run;mom|妈妈|mom", "A,B,C"),
    tap("q-a", "apple", "点苹果", "apple", "apple|苹果|apple-red;mom|妈妈|mom", "A"),
    speak("q-b", "mom", "B"),
    tap("q-c", "I can run", "听句子，点跑", "run", "mom|妈妈|mom;apple|苹果|apple-red;run|跑|run", "C"),
  ],
  "lang-starter-06": [
    tap("q5", "一", "听「一」，点一", "1", "1|一|num-1;2|二|num-2;3|三|num-3", "A,B,C"),
    tap("q6", "二", "一后面是二，点二", "2", "3|三|num-3;1|一|num-1;2|二|num-2", "A,B,C"),
    tap("q-a", "一", "点一", "1", "1|一|num-1;3|三|num-3", "A"),
    speak("q-b", "三", "B"),
    tap("q-c", "三", "一二三，点最后一个", "3", "1|一|num-1;2|二|num-2;3|三|num-3", "C"),
  ],
  "lang-starter-07": [
    tap("q5", "短", "「长」的对面是短，点短", "short", "long|长|long;short|短|short;big|大|big", "A,B,C"),
    tap("q6", "大", "「小」的对面是大，点大", "big", "small|小|small;short|短|short;big|大|big", "A,B,C"),
    tap("q-a", "小", "点小的", "small", "big|大|big;small|小|small", "A"),
    speak("q-b", "短", "B"),
    tap("q-c", "短", "比棍子更短的，点短", "short", "long|长|long;big|大|big;short|短|short", "C"),
  ],
  "lang-starter-08": [
    tap("q5", "月亮", "听「月亮」，点月亮", "moon", "sun|太阳|sun;moon|月亮|moon;star|星星|star", "A,B,C"),
    tap("q6", "月亮", "晚上出来的是？", "moon", "sun|太阳|sun;moon|月亮|moon;fire|火|fire", "A,B,C"),
    tap("q-a", "太阳", "点太阳", "sun", "sun|太阳|sun;moon|月亮|moon", "A"),
    speak("q-b", "月亮", "B"),
    speak("q-c", "太阳出来", "C"),
  ],
  "lang-starter-09": [
    tap("q5", "山", "听「山」，点山", "mountain", "water|水|water;mountain|山|mountain;fire|火|fire", "A,B,C"),
    tap("q6", "火", "会跳的火苗，点火", "fire", "mountain|山|mountain;water|水|water;fire|火|fire", "A,B,C"),
    tap("q-a", "水", "点水", "water", "water|水|water;fire|火|fire", "A"),
    speak("q-b", "山", "B"),
    tap("q-c", "火", "会烫手的是哪一个？", "fire", "water|水|water;mountain|山|mountain;fire|火|fire", "C"),
  ],
  "lang-starter-10": [
    tap("q5", "猫", "听「猫」，点小猫", "cat", "cat|猫|cat;red|红|swatch-red;sun|日|sun", "A,B,C"),
    tap("q6", "日", "白天天上的，点日", "sun", "cat|猫|cat;red|红|swatch-red;sun|日|sun", "A,B,C"),
    tap("q-a", "红", "点红色", "red", "cat|猫|cat;red|红|swatch-red", "A"),
    speak("q-b", "猫", "B"),
    tap("q-c", "日", "红的、圆圆的、白天看见的是？", "sun", "cat|猫|cat;red|红|swatch-red;sun|日|sun", "C"),
  ],
  "life-starter-06": [
    tap("q5", "牙膏", "牙刷上挤什么？", "paste", "brush|牙刷|brush;soap|肥皂|soap;paste|牙膏|tooth", "A,B,C"),
    tap("q6", "漱口", "刷完牙要？", "rinse", "candy|糖果|candy;rinse|漱口|rinse;soap|肥皂|soap", "A,B,C"),
    tap("q-a", "牙刷", "点牙刷", "brush", "brush|牙刷|brush;candy|糖果|candy", "A"),
    speak("q-b", "牙膏", "B"),
    tap("q-c", "牙刷", "睡前要刷牙，点牙刷", "brush", "candy|糖果|candy;phone|电话|phone;brush|牙刷|brush", "C"),
  ],
  "life-starter-07": [
    tap("q5", "盒子", "玩完的玩具放进哪里？", "box", "box|玩具盒|toybox;candy|糖果|candy;phone|电话|phone", "A,B,C"),
    tap("q6", "积木", "该回家的积木，点积木", "blocks", "blocks|积木|blocks;apple|苹果|apple-red;candy|糖果|candy", "A,B,C"),
    tap("q-a", "盒子", "点玩具盒", "box", "box|玩具盒|toybox;candy|糖果|candy", "A"),
    speak("q-b", "放好", "B"),
    tap("q-c", "盒子", "积木玩完了，放进哪里？", "box", "phone|电话|phone;box|玩具盒|toybox;candy|糖果|candy", "C"),
  ],
  "life-starter-08": [
    tap("q5", "请", "想要饼干，该说？", "please", "please|请|ask;no|不要|no;candy|糖果|candy", "A,B,C"),
    tap("q6", "谢谢", "得到了，该说？", "thanks", "no|不要|no;thanks|谢谢|yes;angry|生气|angry", "A,B,C"),
    tap("q-a", "请", "点「请」", "please", "please|请|ask;no|不要|no", "A"),
    speak("q-b", "请", "B"),
    tap("q-c", "谢谢", "别人递给你苹果，说什么？", "thanks", "please|请|ask;no|不要|no;thanks|谢谢|yes", "C"),
  ],
  "life-starter-09": [
    tap("q5", "妈妈", "需要帮助，找谁？", "mom", "mom|妈妈|mom;no|陌生人|no;candy|糖果|candy", "A,B,C"),
    tap("q6", "电话", "要紧的事，用什么告诉大人？", "phone", "candy|糖果|candy;phone|电话|phone;ball|皮球|ball-red", "A,B,C"),
    tap("q-a", "妈妈", "点妈妈", "mom", "mom|妈妈|mom;no|不可以|no", "A"),
    speak("q-b", "帮忙", "B"),
    tap("q-c", "不可以", "陌生人叫你走，该点哪一个？", "no", "follow|跟着走|follow;no|不可以|no;candy|糖果|candy", "C"),
  ],
  "life-starter-10": [
    tap("q5", "牵手", "过马路要先？", "hold", "run|跑过去|run;hold|牵手|hold;candy|吃糖|candy", "A,B,C"),
    tap("q6", "停", "红灯亮了，点该做的", "stop", "run|跑|run;jump|跳|jump;stop|停|stop", "A,B,C"),
    tap("q-a", "停", "点停", "stop", "run|跑|run;stop|停|stop", "A"),
    speak("q-b", "停", "B"),
    tap("q-c", "停", "绿灯可以走，红灯呢？", "stop", "run|跑|run;jump|跳|jump;stop|停|stop", "C"),
  ],
  "math-starter-06": [
    tap("q5", "六", "听「六」，点 6", "6", "8|8|num-8;6|6|num-6;9|9|num-9", "A,B,C", "MA01-002"),
    tap("q6", "九", "听「九」，点 9", "9", "7|7|num-7;10|10|num-10;9|9|num-9", "A,B,C", "MA01-002"),
    tap("q-a", "六", "点 6", "6", "6|6|num-6;10|10|num-10", "A", "MA01-002"),
    tap("q-b", "七", "听「七」，点 7", "7", "6|6|num-6;7|7|num-7;9|9|num-9", "B", "MA01-002"),
    tap("q-c", "七", "六的后面是几？", "7", "6|6|num-6;9|9|num-9;7|7|num-7", "C", "MA01-002"),
  ],
  "math-starter-07": [
    tap("q5", "第3", "排在最后面的是第几？", "3", "1|第1|num-1;2|第2|num-2;3|第3|num-3", "A,B,C", "MA01-003"),
    tap("q6", "第2", "第 1 和第 3 中间是？", "2", "1|第1|num-1;3|第3|num-3;2|第2|num-2", "A,B,C", "MA01-003"),
    tap("q-a", "第1", "点第 1", "1", "1|第1|num-1;3|第3|num-3", "A", "MA01-003"),
    speak("q-b", "第1", "B", "MA01-003"),
    tap("q-c", "第2", "前面有 1 个人，自己是第几？", "2", "1|第1|num-1;3|第3|num-3;2|第2|num-2", "C", "MA01-003"),
  ],
  "math-starter-08": [
    tap("q5", "红色", "红、黄、红、黄，下一个是？", "red", "yellow|黄色|swatch-yellow;blue|蓝色|swatch-blue;red|红色|swatch-red", "A,B,C", "MA05-001"),
    tap("q6", "圆形", "圆、方、圆、方，下一个是？", "circle", "square|方形|shape-square;triangle|三角|shape-triangle;circle|圆形|shape-circle", "A,B,C", "MA05-002"),
    tap("q-a", "红色", "点红色", "red", "red|红色|swatch-red;yellow|黄色|swatch-yellow", "A", "MA05-001"),
    speak("q-b", "下一个", "B", "MA05-001"),
    tap("q-c", "圆形", "方、圆、方、圆，再下一个是？", "circle", "square|方形|shape-square;triangle|三角|shape-triangle;circle|圆形|shape-circle", "C", "MA05-002"),
  ],
  "math-starter-09": [
    tap("q5", "三个", "两个再加一个，是几个？", "3", "2|两个|apples-2;5|五个|apples-5;3|三个|apples-3", "A,B,C", "MA02-005"),
    tap("q6", "更多", "哪一边更多？", "more", "less|更少|less;same|一样多|same;more|更多|more", "A,B,C", "MA02-002"),
    tap("q-a", "多", "点更多的", "more", "more|更多|more;less|更少|less", "A", "MA02-002"),
    speak("q-b", "三个", "B", "MA02-005"),
    tap("q-c", "变成三个", "两个苹果添上一个，点变多的那盘", "3", "2|还是两个|apples-2;3|变成三个|apples-3;5|五个|apples-5", "C", "MA02-005"),
  ],
  "math-starter-10": [
    tap("q5", "圆形", "听「圆形」，点圆", "circle", "square|方形|shape-square;triangle|三角|shape-triangle;circle|圆形|shape-circle", "A,B,C", "MA04-001"),
    tap("q6", "大", "听「大」，点大的", "big", "small|小|small;big|大|big;short|短|short", "A,B,C", "MA06-001"),
    tap("q-a", "五", "点 5", "5", "5|5|num-5;8|8|num-8", "A", "MA01-001"),
    speak("q-b", "圆形", "B", "MA04-001"),
    tap("q-c", "大的", "大球该放大盒，点大的", "big", "small|小盒|small;big|大盒|big;circle|圆盒|shape-circle", "C", "MA06-001"),
  ],
};

const CLOCKS = {
  "/art/num-2.svg": "/art/clock-2.svg",
  "/art/num-3.svg": "/art/clock.svg",
  "/art/num-5.svg": "/art/clock-5.svg",
  "/art/num-6.svg": "/art/clock-6.svg",
  "/art/num-7.svg": "/art/clock-7.svg",
  "/art/num-12.svg": "/art/clock-12.svg",
};

function fillAges(level) {
  for (const step of level.steps) {
    if (!step.ages || step.ages.length === 0) step.ages = ["A", "B", "C"];
  }
}

function polishCopy(level) {
  if (level.assetsNote?.includes("跟读麦克风尚未接入")) {
    level.assetsNote = level.assetsNote.replace(
      "跟读麦克风尚未接入。",
      "跟读会打开麦克风，听不到时可以点「我说完了」。",
    );
  }
  if (level.cDiff?.includes("麦克风还没接")) {
    level.cDiff = level.cDiff
      .replace("麦克风还没接，点按钮就算说完。", "说完可以点「我说完了」。")
      .replace("麦克风还没接。", "听不到麦克风时，点「我说完了」也算说完。");
  }
  if (level.id === "lang-starter-04") {
    for (const step of level.steps) {
      for (const choice of step.choices ?? []) {
        if (choice.visual === "/art/listen-meal.svg") choice.visual = "/art/meal.svg";
      }
      if (step.id === "q4" && String(step.promptText).includes("跟读还没接")) {
        step.promptText = "点「我要吃苹果」";
      }
    }
  }
  if (level.id === "math-life-04") {
    for (const step of level.steps) {
      for (const choice of step.choices ?? []) {
        if (CLOCKS[choice.visual]) choice.visual = CLOCKS[choice.visual];
      }
    }
    const q1 = level.steps.find((step) => step.id === "q1");
    const q2 = level.steps.find((step) => step.id === "q2");
    const q3 = level.steps.find((step) => step.id === "q3");
    if (q1) q1.promptText = "看钟面，短针指着 3，是几点？";
    if (q2) q2.promptText = "听「7点」，点短针指着 7 的钟";
    if (q3) q3.promptText = "晚饭常常是几点？点那只钟";
    addStep(
      level,
      tap(
        "q4",
        "12点",
        "看钟面，短针指着 12，是几点？",
        "twelve",
        "three|3点|clock;six|6点|clock-6;twelve|12点|clock-12",
        "A,B,C",
      ),
    );
  }
}

function exclusiveText(level, age) {
  const mine = new Set(signature(level, age).split(",").filter(Boolean));
  for (const other of ["A", "B", "C"]) {
    if (other === age) continue;
    for (const id of signature(level, other).split(",")) mine.delete(id);
  }
  return level.steps
    .filter((step) => mine.has(step.id))
    .map((step) => step.promptText)
    .filter(Boolean);
}

function fillDiffs(level) {
  if (!level.aDiff) {
    const first = visible(level, "A").find((step) => step.type !== "speak");
    level.aDiff = first ? `3 岁：${first.promptText}` : "3 岁听一听，点一点";
  }
  if (!level.bDiff) {
    const extra = exclusiveText(level, "B");
    level.bDiff = extra.length > 0 ? `4 岁多做：${extra.join("；")}` : "4 岁在认一认之外跟读一个词";
  }
  if (!level.cDiff) {
    const extra = exclusiveText(level, "C");
    level.cDiff = extra.length > 0 ? `5–6 岁多做：${extra.join("；")}` : "5–6 岁多一道要想一想的题";
  }
  if (!level.assetsNote) {
    level.assetsNote = "插画是原创矢量图。旁白是站内音频。3–4 岁认一认，5–6 岁多一道要想一想的题。";
  }
  level.rewardSticker = `/art/sticker-${level.id}.svg`;
}

function ensureDiff(level) {
  if (signature(level, "A") === signature(level, "B") && !level.steps.some((step) => step.id === "q-b")) {
    const word = level.vocab[0];
    addStep(level, speak(level.packId === "math-starter" ? "q-b" : "q-b", word, "B", level.packId === "math-starter" ? level.knowledgePointIds[0] : undefined));
  }
  const word = level.vocab[level.vocab.length - 1] || level.vocab[0];
  const english = /^[A-Za-z]/.test(word);
  const line = english ? `This is ${word}` : word.length <= 2 ? word : `我来认${word}`;
  if (
    (signature(level, "A") === signature(level, "C") || signature(level, "B") === signature(level, "C")) &&
    !level.steps.some((step) => step.id === "q-c")
  ) {
    addStep(level, speak("q-c", line, "C", level.packId === "math-starter" ? level.knowledgePointIds[0] : undefined));
  }
}

function patchLevel(level) {
  polishCopy(level);
  fillAges(level);
  for (const step of THICKEN[level.id] ?? []) addStep(level, structuredClone(step));
  if (level.id === "math-life-05") level.nextLevelId = "math-life-06";
  ensureDiff(level);
  fillDiffs(level);
  const sigs = ["A", "B", "C"].map((age) => signature(level, age));
  if (new Set(sigs).size < 3) {
    throw new Error(`${level.id} 年龄段题目没有分开 ${sigs.join(" | ")}`);
  }
  for (const age of ["A", "B", "C"]) {
    const objective = visible(level, age).filter((step) => step.type !== "speak");
    if (objective.length < 2) throw new Error(`${level.id} ${age} 能点的题少于 2`);
  }
  if (level.id.endsWith("-06") || level.id.endsWith("-07") || level.id.endsWith("-08") || level.id.endsWith("-09") || level.id.endsWith("-10")) {
    if (!level.id.startsWith("math-life-0") || Number(level.id.slice(-2)) >= 6) {
      for (const age of ["A", "B", "C"]) {
        if (visible(level, age).length < 4) throw new Error(`${level.id} ${age} 还是太短`);
      }
    }
  }
}

function lifeLevel(partial) {
  const level = {
    schemaVersion: 1,
    ageBand: ["A", "B", "C"],
    rewardStars: 3,
    packId: "math-life",
    listenVisual: `/art/cover-${partial.id}.svg`,
    audioIntro: `/audio/${partial.id}/intro.mp3`,
    rewardSticker: `/art/sticker-${partial.id}.svg`,
    assetsNote: "插画是原创矢量图，钟面和数量都能看出来。旁白是站内音频。3–4 岁认一认，5–6 岁多一道要想一想的题。",
    ...partial,
  };
  for (const step of level.steps) {
    step.promptAudio = `/audio/${level.id}/${step.id}.mp3`;
  }
  return level;
}

function newMathLife() {
  return [
    lifeLevel({
      id: "math-life-06",
      title: "午饭分一分",
      order: 6,
      vocab: ["一样多", "每人", "分"],
      introScript: "午饭也要分得一样多。你一碗，我一碗。",
      introScriptZh: "午饭也要分得一样多。你一碗，我一碗。",
      listenTitle: "午饭分一分",
      nextLevelId: "math-life-07",
      rewardCopy: "分得一样多！",
      rewardCopyZh: "分得一样多！",
      aDiff: "3 岁点出一样多",
      bDiff: "4 岁跟读「分一分」，再把两盘配成一样多",
      cDiff: "5–6 岁算三个人分 6 个，每人几个",
      knowledgePointIds: ["MA09-001"],
      steps: [
        tap("q1", "一样多", "哪两盘是一样多？", "same", "different|不一样|different;same|一样多|same;less|更少|less", "A,B,C"),
        tap("q2", "每人两个", "4 个苹果分给 2 个人，每人几个？", "2", "1|1个|num-1;4|4个|num-4;2|2个|num-2", "A,B,C"),
        tap("q3", "你一碗", "你一碗，我一碗，该点哪一个？", "same", "less|我多你少|less;different|不一样|different;same|一样多|same", "A,B,C"),
        tap("q-a", "一样多", "点一样多", "same", "same|一样多|same;different|不一样|different", "A"),
        speak("q-b", "分一分", "B"),
        tap("q-c", "每人两个", "3 个人分 6 个苹果，每人几个？", "2", "3|3个|num-3;6|6个|num-6;2|2个|num-2", "C"),
      ],
    }),
    lifeLevel({
      id: "math-life-07",
      title: "买玩具",
      order: 7,
      vocab: ["够", "元", "剩下"],
      introScript: "玩具也有价钱。钱够，才能买走。",
      introScriptZh: "玩具也有价钱。钱够，才能买走。",
      listenTitle: "买玩具",
      nextLevelId: "math-life-08",
      rewardCopy: "会看价钱啦！",
      rewardCopyZh: "会看价钱啦！",
      aDiff: "3 岁点出够不够",
      bDiff: "4 岁跟读「够」，再比哪一个更小",
      cDiff: "5–6 岁算 5 元买 3 元的，还剩几元",
      knowledgePointIds: ["MA09-002"],
      steps: [
        tap("q1", "够不够", "皮球 2 元，你有 3 元，够不够？", "enough", "no|不够|no;enough|够|enough;ask|再问问|ask", "A,B,C"),
        tap("q2", "更小", "哪个价钱更小？", "two", "five|5元|num-5;two|2元|num-2;eight|8元|num-8", "A,B,C"),
        tap("q3", "不够", "玩具要 5 元，你只有 2 元，够不够？", "no", "enough|够|enough;no|不够|no;ask|再问问|ask", "A,B,C"),
        tap("q-a", "够", "点够", "enough", "enough|够|enough;no|不够|no", "A"),
        speak("q-b", "够", "B"),
        tap("q-c", "还剩2元", "有 5 元，买 3 元的面包，还剩几元？", "2", "3|3元|num-3;5|5元|num-5;2|2元|num-2", "C"),
      ],
    }),
    lifeLevel({
      id: "math-life-08",
      title: "滑梯排队",
      order: 8,
      vocab: ["第1", "第2", "第3"],
      introScript: "滑梯要排队。最前面是第 1。",
      introScriptZh: "滑梯要排队。最前面是第 1。",
      listenTitle: "滑梯排队",
      nextLevelId: "math-life-09",
      rewardCopy: "排队真整齐！",
      rewardCopyZh: "排队真整齐！",
      aDiff: "3 岁点出最前面是第 1",
      bDiff: "4 岁跟读「第1」",
      cDiff: "5–6 岁看前面有 2 个人，自己是第 3",
      knowledgePointIds: ["MA09-003"],
      steps: [
        tap("q1", "第1", "滑梯最前面是第几？", "1", "2|第2|num-2;3|第3|num-3;1|第1|num-1", "A,B,C"),
        tap("q3", "第2", "排在第 1 后面的是？", "2", "3|第3|num-3;1|第1|num-1;2|第2|num-2", "A,B,C"),
        {
          id: "q2",
          type: "sort",
          ages: ["A", "B", "C"],
          promptText: "按第 1、第 2、第 3 排好",
          promptSpeak: "排好队",
          choices: [
            { id: "first", label: "第1", visual: "/art/num-1.svg" },
            { id: "second", label: "第2", visual: "/art/num-2.svg" },
            { id: "third", label: "第3", visual: "/art/num-3.svg" },
          ],
          answer: ["first", "second", "third"],
        },
        tap("q-a", "第1", "点第 1", "1", "1|第1|num-1;3|第3|num-3", "A"),
        speak("q-b", "第1", "B"),
        tap("q-c", "第3", "前面有 2 个人，自己是第几？", "3", "1|第1|num-1;2|第2|num-2;3|第3|num-3", "C"),
      ],
    }),
    lifeLevel({
      id: "math-life-09",
      title: "书包整理",
      order: 9,
      vocab: ["大", "小", "分开放"],
      introScript: "书包里，大的小的要分开放。",
      introScriptZh: "书包里，大的小的要分开放。",
      listenTitle: "书包整理",
      nextLevelId: "math-life-10",
      rewardCopy: "书包整理好啦！",
      rewardCopyZh: "书包整理好啦！",
      aDiff: "3 岁点出大的放哪里",
      bDiff: "4 岁跟读「大的」",
      cDiff: "5–6 岁判断小积木该进小盒",
      knowledgePointIds: ["MA09-004"],
      steps: [
        tap("q1", "大盒子", "大的书放进哪里？", "big", "small|小盒|small;big|大盒|big;circle|圆盒|shape-circle", "A,B,C"),
        tap("q3", "橡皮", "小的橡皮放进哪里？", "small", "big|大盒|big;circle|圆盒|shape-circle;small|小盒|small", "A,B,C"),
        {
          id: "q2",
          type: "drag",
          ages: ["A", "B", "C"],
          promptText: "大的放大盒，小的放小盒",
          promptSpeak: "分一分",
          answer: "placed",
          baskets: [
            { id: "big", label: "大盒", visual: "/art/big.svg" },
            { id: "small", label: "小盒", visual: "/art/small.svg" },
          ],
          choices: [
            { id: "bigone", label: "大的", visual: "/art/big.svg", basket: "big" },
            { id: "smallone", label: "小的", visual: "/art/small.svg", basket: "small" },
          ],
        },
        tap("q-a", "大", "点大的", "big", "big|大的|big;small|小的|small", "A"),
        speak("q-b", "大的", "B"),
        tap("q-c", "小盒子", "小积木该进哪个盒子？", "small", "big|大盒|big;circle|圆盒|shape-circle;small|小盒|small", "C"),
      ],
    }),
    lifeLevel({
      id: "math-life-10",
      title: "生活复习",
      order: 10,
      vocab: ["一样多", "够", "第1"],
      introScript: "复习分一分、够不够、第几和整理。",
      introScriptZh: "复习分一分、够不够、第几和整理。",
      listenTitle: "生活复习",
      rewardCopy: "生活数学复习完成！",
      rewardCopyZh: "生活数学复习完成！",
      aDiff: "3 岁再认一样多、够和第 1",
      bDiff: "4 岁跟读「一样多」",
      cDiff: "5–6 岁判断小的该放小盒，并复习够不够",
      knowledgePointIds: ["MA09-001", "MA09-002", "MA09-003", "MA09-004"],
      steps: [
        { ...tap("q1", "一样多", "哪一盘是一样多？", "same", "different|不一样|different;same|一样多|same;less|更少|less", "A,B,C"), knowledgePointIds: ["MA09-001"] },
        { ...tap("q2", "够", "2 元的球，你有 3 元，够不够？", "enough", "no|不够|no;ask|再看看|ask;enough|够|enough", "A,B,C"), knowledgePointIds: ["MA09-002"] },
        { ...tap("q3", "第1", "最前面是第几？", "1", "2|第2|num-2;3|第3|num-3;1|第1|num-1", "A,B,C"), knowledgePointIds: ["MA09-003"] },
        tap("q-a", "第1", "点第 1", "1", "1|第1|num-1;3|第3|num-3", "A"),
        speak("q-b", "一样多", "B"),
        { ...tap("q-c", "小盒子", "小的积木放哪里？", "small", "big|大盒|big;small|小盒|small;circle|圆盒|shape-circle", "C"), knowledgePointIds: ["MA09-004"] },
      ],
    }),
  ];
}

function writeLevel(level) {
  fs.writeFileSync(path.join(levelsDir, `${level.id}.json`), `${JSON.stringify(level, null, 2)}\n`);
}

for (const name of fs.readdirSync(levelsDir)) {
  if (!name.endsWith(".json")) continue;
  const file = path.join(levelsDir, name);
  const level = JSON.parse(fs.readFileSync(file, "utf8"));
  patchLevel(level);
  writeLevel(level);
}

for (const level of newMathLife()) {
  patchLevel(level);
  writeLevel(level);
}

const catalogPath = path.join(root, "content/fixtures/catalog.json");
const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
const lifePack = catalog.packs.find((pack) => pack.id === "math-life");
lifePack.levelCount = 10;
lifePack.summary = "分水果、买东西、排队、整点、整理，还有午饭、玩具、滑梯和书包。";

const byId = new Map();
for (const name of fs.readdirSync(levelsDir)) {
  if (!name.endsWith(".json")) continue;
  const level = JSON.parse(fs.readFileSync(path.join(levelsDir, name), "utf8"));
  byId.set(level.id, level);
}

for (const outline of catalog.levels) {
  const level = byId.get(outline.id);
  if (!level) continue;
  outline.types = [...new Set(level.steps.map((step) => step.type))];
}

const fresh = ["math-life-06", "math-life-07", "math-life-08", "math-life-09", "math-life-10"].map((id) => {
  const level = byId.get(id);
  return {
    id,
    packId: "math-life",
    order: level.order,
    title: level.title,
    goal: level.introScriptZh,
    vocab: level.vocab,
    rewardCopy: level.rewardCopy,
    types: [...new Set(level.steps.map((step) => step.type))],
    minutes: 3,
    playable: true,
  };
});
const lifeIndex = catalog.levels.findIndex((item) => item.id === "math-life-05");
if (lifeIndex < 0) throw new Error("目录里没有 math-life-05");
if (!catalog.levels.some((item) => item.id === "math-life-06")) {
  catalog.levels.splice(lifeIndex + 1, 0, ...fresh);
}

const countGame = catalog.games.find((game) => game.gameId === "game-count-dash");
countGame.howTo = "听数字，再看数字，点够那么多个苹果";
const countPath = path.join(root, "content/fixtures/games/game-count-dash.json");
const count = JSON.parse(fs.readFileSync(countPath, "utf8"));
count.howTo = "听数字，再看数字，点够那么多个苹果";
count.introScript = "数一数冲关。听数字，再看数字，点够那么多个苹果。星星不要点。";
fs.writeFileSync(countPath, `${JSON.stringify(count, null, 2)}\n`);
fs.writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);

const levels = [...byId.values()];
console.log(`关卡 ${levels.length}`);
for (const level of levels.sort((a, b) => a.id.localeCompare(b.id))) {
  const counts = ["A", "B", "C"].map((age) => visible(level, age).length).join("/");
  if (!level.rewardSticker || !level.aDiff || !level.bDiff || !level.cDiff) throw new Error(`${level.id} 差字段`);
  if (level.steps.some((step) => !step.ages)) throw new Error(`${level.id} 还有步骤没标年龄`);
  console.log(`${level.id}\t${counts}\tsteps=${level.steps.length}`);
}
