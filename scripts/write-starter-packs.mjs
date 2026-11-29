import fs from "node:fs";
import path from "node:path";
import { host, icon, place, sprites, stage } from "./art-library.mjs";

const root = path.resolve(import.meta.dirname, "..");
const artDir = path.join(root, "public/art");
const levelDir = path.join(root, "content/fixtures/levels");
const kit = sprites();
const INK = "#5c4036";

const PACKS = [
  {
    id: "pinyin-starter",
    subjectId: "lang",
    title: "拼音启蒙 · 听一听",
    summary: "声母、韵母、声调和简单音节。三岁只听词点图。",
    levelCount: 6,
    ageRange: "3–6岁",
    access: "trial",
    accent: "#f06292",
  },
  {
    id: "story-zh",
    subjectId: "lang",
    title: "绘本阅读 · 小故事",
    summary: "一页一页听故事，再点出里面的人和东西。",
    levelCount: 4,
    ageRange: "3–6岁",
    access: "trial",
    accent: "#ff8f6b",
  },
  {
    id: "story-en",
    subjectId: "eng",
    title: "English Stories · 英语绘本",
    summary: "看图听英语短句，再把听到的点出来。",
    levelCount: 3,
    ageRange: "3–6岁",
    access: "trial",
    accent: "#5b8def",
  },
  {
    id: "art-create",
    subjectId: "art",
    title: "艺术与创造 · 看一看",
    summary: "颜色、线条、形状，还有画里的心情。",
    levelCount: 6,
    ageRange: "3–6岁",
    access: "trial",
    accent: "#ff5fa2",
  },
  {
    id: "music-starter",
    subjectId: "art",
    title: "音乐启蒙 · 听一听",
    summary: "高低、快慢、强弱，还有鼓和铃。",
    levelCount: 6,
    ageRange: "3–6岁",
    access: "trial",
    accent: "#7c6cf0",
  },
];

const A = ["A"];
const B = ["B"];
const C = ["C"];

function pic(file) {
  return `/art/${file}.svg`;
}

function choice(id, label, file) {
  return { id, label, visual: pic(file) };
}

function tap(id, ages, text, speak, choices, answer, extra = {}) {
  return { id, type: "tap", ages, promptText: text, promptSpeak: speak, choices, answer, ...extra };
}

function page(id, ages, text, speak, file) {
  return { id, type: "page", ages, promptText: text, promptSpeak: speak, visual: pic(file), answer: "next" };
}

function say(id, ages, text, speakText) {
  return { id, type: "speak", ages, promptText: text, promptSpeak: speakText, speakText, answer: "spoken" };
}

function sound(file, order = "after") {
  return { soundAudio: `/audio/music/${file}.mp3`, soundOrder: order };
}

function build(spec) {
  const level = {
    schemaVersion: 1,
    id: spec.id,
    packId: spec.packId,
    title: spec.title,
    order: spec.order,
    ageBand: ["A", "B", "C"],
    vocab: spec.vocab,
    audioIntro: `/audio/${spec.id}/intro.mp3`,
    introScript: spec.intro,
    introScriptZh: spec.introZh,
    listenTitle: spec.listen ?? spec.title,
    listenVisual: pic(`cover-${spec.id}`),
    steps: spec.steps,
    rewardStars: 3,
    rewardCopy: spec.reward,
    rewardCopyZh: spec.rewardZh,
    rewardSticker: pic(`sticker-${spec.id}`),
    aDiff: spec.aDiff,
    bDiff: spec.bDiff,
    cDiff: spec.cDiff,
    assetsNote: spec.note,
    knowledgePointIds: spec.points,
  };
  if (spec.next) level.nextLevelId = spec.next;
  if (spec.packId === "pinyin-starter") {
    const syllable = { b: "玻", p: "坡", m: "摸", f: "佛", a: "啊", o: "喔", e: "鹅", ba: "八", ma: "妈" };
    for (const step of level.steps) {
      if (syllable[step.promptSpeak]) step.promptSpeak = syllable[step.promptSpeak];
      if (step.speakText && syllable[step.speakText]) step.speakText = syllable[step.speakText];
    }
  }
  const bands = ["A", "B", "C"].map((age) =>
    level.steps.filter((step) => step.ages.includes(age)).map((step) => step.id).join(","),
  );
  if (new Set(bands).size < 3) throw new Error(`${spec.id} 三个年龄段题目一样：${bands.join(" | ")}`);
  const objective = level.steps.filter((step) => step.type !== "speak");
  if (objective.length < 2) throw new Error(`${spec.id} 可点的步骤不够`);
  for (const age of ["A", "B", "C"]) {
    const steps = level.steps.filter((step) => step.ages.includes(age) && step.type !== "speak");
    if (steps.length < 2) throw new Error(`${spec.id} ${age} 可点的步骤不够`);
  }
  return level;
}

const note = "插画是站内原创矢量图。旁白由语音脚本合成。";
const musicNote = "音乐短句是脚本里原创合成的，不是现成曲子。旁白另外合成。";
const storyNote = "绘本每页都是原创矢量图，孩子点下一页往下听。";

const levels = [
  build({
    id: "pinyin-01",
    packId: "pinyin-starter",
    order: 1,
    next: "pinyin-02",
    title: "声母 b p",
    listen: "b 和 p",
    vocab: ["b", "p", "爸爸", "苹果"],
    intro: "今天听两个声音。爸爸的 b，苹果的 p。先听，再点。",
    introZh: "今天听两个声音。爸爸的 b，苹果的 p。先听，再点。",
    reward: "声母小明星！",
    rewardZh: "声母小明星！",
    aDiff: "只听词语点图画，不认字母",
    bDiff: "听声母，点出这个音开头的图",
    cDiff: "听声母，在字母卡片里点出来",
    note,
    points: ["ZH02-001"],
    steps: [
      tap("qa1", A, "听「爸爸」，点爸爸", "爸爸", [choice("dad", "爸爸", "dad"), choice("mom", "妈妈", "mom"), choice("apple", "苹果", "apple-red")], "dad"),
      tap("qa2", A, "听「苹果」，点苹果", "苹果", [choice("apple", "苹果", "apple-red"), choice("cat", "猫", "cat"), choice("dad", "爸爸", "dad")], "apple"),
      tap("qb1", B, "听 b，点 b 开头的图", "b", [choice("dad", "爸爸", "dad"), choice("cat", "猫", "cat"), choice("apple", "苹果", "apple-red")], "dad"),
      tap("qb2", B, "听 p，点 p 开头的图", "p", [choice("apple", "苹果", "apple-red"), choice("mom", "妈妈", "mom"), choice("fish", "鱼", "fish")], "apple"),
      say("sb", B, "跟读：爸爸", "爸爸"),
      tap("qc1", C, "听 b，点字母 b", "b", [choice("b", "b", "letter-b"), choice("p", "p", "letter-p"), choice("m", "m", "letter-m")], "b"),
      tap("qc2", C, "听 p，点字母 p", "p", [choice("p", "p", "letter-p"), choice("b", "b", "letter-b"), choice("f", "f", "letter-f")], "p"),
      say("sc", C, "跟读：b", "b"),
    ],
  }),
  build({
    id: "pinyin-02",
    packId: "pinyin-starter",
    order: 2,
    next: "pinyin-03",
    title: "声母 m f",
    listen: "m 和 f",
    vocab: ["m", "f", "猫", "飞机"],
    intro: "再听两个声音。小猫的 m，飞机的 f。",
    introZh: "再听两个声音。小猫的 m，飞机的 f。",
    reward: "又认识两个声母！",
    rewardZh: "又认识两个声母！",
    aDiff: "听猫和飞机，点图画",
    bDiff: "听 m 和 f，点开头的图",
    cDiff: "听 m 和 f，点字母",
    note,
    points: ["ZH02-001"],
    steps: [
      tap("qa1", A, "听「猫」，点猫", "猫", [choice("cat", "猫", "cat"), choice("dog", "狗", "dog"), choice("plane", "飞机", "plane")], "cat"),
      tap("qa2", A, "听「飞机」，点飞机", "飞机", [choice("plane", "飞机", "plane"), choice("car", "汽车", "car"), choice("cat", "猫", "cat")], "plane"),
      tap("qb1", B, "听 m，点 m 开头的图", "m", [choice("cat", "猫", "cat"), choice("plane", "飞机", "plane"), choice("dad", "爸爸", "dad")], "cat"),
      tap("qb2", B, "听 f，点 f 开头的图", "f", [choice("plane", "飞机", "plane"), choice("cat", "猫", "cat"), choice("apple", "苹果", "apple-red")], "plane"),
      say("sb", B, "跟读：猫", "猫"),
      tap("qc1", C, "听 m，点字母 m", "m", [choice("m", "m", "letter-m"), choice("f", "f", "letter-f"), choice("b", "b", "letter-b")], "m"),
      tap("qc2", C, "听 f，点字母 f", "f", [choice("f", "f", "letter-f"), choice("m", "m", "letter-m"), choice("p", "p", "letter-p")], "f"),
      say("sc", C, "跟读：f", "f"),
    ],
  }),
  build({
    id: "pinyin-03",
    packId: "pinyin-starter",
    order: 3,
    next: "pinyin-04",
    title: "韵母 a o e",
    listen: "a o e",
    vocab: ["a", "o", "e"],
    intro: "嘴巴可以发出 a、o、e。听一听，看嘴巴的样子。",
    introZh: "嘴巴可以发出 a、o、e。听一听，看嘴巴的样子。",
    reward: "韵母听出来啦！",
    rewardZh: "韵母听出来啦！",
    aDiff: "听声音，点嘴巴的样子",
    bDiff: "在三种嘴型里点出 a 或 o",
    cDiff: "在字母里点出 a 和 e",
    note,
    points: ["ZH02-002"],
    steps: [
      tap("qa1", A, "听 a，点张大的嘴", "a", [choice("a", "张大", "vowel-a"), choice("o", "圆圆", "vowel-o"), choice("e", "扁扁", "vowel-e")], "a"),
      tap("qa2", A, "听 o，点圆圆的嘴", "o", [choice("o", "圆圆", "vowel-o"), choice("a", "张大", "vowel-a"), choice("e", "扁扁", "vowel-e")], "o"),
      tap("qb1", B, "再听 a，点张大的嘴", "a", [choice("a", "a", "vowel-a"), choice("e", "e", "vowel-e"), choice("o", "o", "vowel-o")], "a"),
      tap("qb2", B, "听 o，点圆嘴", "o", [choice("o", "o", "vowel-o"), choice("e", "e", "vowel-e"), choice("a", "a", "vowel-a")], "o"),
      say("sb", B, "跟读：a", "a"),
      tap("qc1", C, "听 a，点字母 a", "a", [choice("a", "a", "letter-a"), choice("o", "o", "letter-o"), choice("e", "e", "letter-e")], "a"),
      tap("qc2", C, "听 e，点字母 e", "e", [choice("e", "e", "letter-e"), choice("a", "a", "letter-a"), choice("o", "o", "letter-o")], "e"),
      say("sc", C, "跟读：e", "e"),
    ],
  }),
  build({
    id: "pinyin-04",
    packId: "pinyin-starter",
    order: 4,
    next: "pinyin-05",
    title: "一声和四声",
    listen: "声调",
    vocab: ["妈", "不", "一声", "四声"],
    intro: "有的声音平平的，有的声音往下掉。听妈，再听不。",
    introZh: "有的声音平平的，有的声音往下掉。听妈，再听不。",
    reward: "声调小耳朵！",
    rewardZh: "声调小耳朵！",
    aDiff: "听词语点图，不讲声调名字",
    bDiff: "听出平平的一声和往下的四声",
    cDiff: "把一声和四声点到线上",
    note,
    points: ["ZH02-003"],
    steps: [
      tap("qa1", A, "听「妈」，点妈妈", "妈", [choice("mom", "妈妈", "mom"), choice("stop", "停止", "stop"), choice("sun", "太阳", "sun")], "mom"),
      tap("qa2", A, "听「不」，点停止", "不", [choice("stop", "停止", "stop"), choice("mom", "妈妈", "mom"), choice("apple", "苹果", "apple-red")], "stop"),
      tap("qb1", B, "听平平的一声，点横线", "妈", [choice("flat", "一声", "tone-flat"), choice("fall", "四声", "tone-fall"), choice("rise", "二声", "tone-rise")], "flat"),
      tap("qb2", B, "听往下的四声，点下滑线", "不", [choice("fall", "四声", "tone-fall"), choice("flat", "一声", "tone-flat"), choice("dip", "三声", "tone-dip")], "fall"),
      say("sb", B, "跟读：妈", "妈"),
      tap("qc1", C, "听「妈」，点一声", "妈", [choice("flat", "一声", "tone-flat"), choice("fall", "四声", "tone-fall"), choice("rise", "二声", "tone-rise")], "flat"),
      tap("qc2", C, "听「不」，点四声", "不", [choice("fall", "四声", "tone-fall"), choice("dip", "三声", "tone-dip"), choice("flat", "一声", "tone-flat")], "fall"),
      say("sc", C, "跟读：不", "不"),
    ],
  }),
  build({
    id: "pinyin-05",
    packId: "pinyin-starter",
    order: 5,
    next: "pinyin-06",
    title: "音节 ba ma",
    listen: "ba ma",
    vocab: ["ba", "ma", "爸爸", "妈妈"],
    intro: "把声音连起来。ba 是爸爸，ma 是妈妈。",
    introZh: "把声音连起来。ba 是爸爸，ma 是妈妈。",
    reward: "音节连起来啦！",
    rewardZh: "音节连起来啦！",
    aDiff: "听爸爸、妈妈点图",
    bDiff: "听 ba 和 ma，点对应的人",
    cDiff: "听音节，点 ba 或 ma 卡片",
    note,
    points: ["ZH02-004"],
    steps: [
      tap("qa1", A, "听「爸爸」，点爸爸", "爸爸", [choice("dad", "爸爸", "dad"), choice("mom", "妈妈", "mom"), choice("baby", "宝宝", "baby")], "dad"),
      tap("qa2", A, "听「妈妈」，点妈妈", "妈妈", [choice("mom", "妈妈", "mom"), choice("dad", "爸爸", "dad"), choice("cat", "猫", "cat")], "mom"),
      tap("qb1", B, "听 ba，点爸爸", "ba", [choice("dad", "爸爸", "dad"), choice("mom", "妈妈", "mom"), choice("cat", "猫", "cat")], "dad"),
      tap("qb2", B, "听 ma，点妈妈", "ma", [choice("mom", "妈妈", "mom"), choice("dad", "爸爸", "dad"), choice("apple", "苹果", "apple-red")], "mom"),
      say("sb", B, "跟读：ma", "ma"),
      tap("qc1", C, "听 ba，点卡片 ba", "ba", [choice("ba", "ba", "card-ba"), choice("ma", "ma", "card-ma"), choice("b", "b", "letter-b")], "ba"),
      tap("qc2", C, "听 ma，点卡片 ma", "ma", [choice("ma", "ma", "card-ma"), choice("ba", "ba", "card-ba"), choice("m", "m", "letter-m")], "ma"),
      say("sc", C, "跟读：ba", "ba"),
    ],
  }),
  build({
    id: "pinyin-06",
    packId: "pinyin-starter",
    order: 6,
    title: "拼音复习",
    listen: "再听一听",
    vocab: ["m", "f", "a", "b"],
    intro: "把听过的声音再找一找。猫、飞机、a 和 b。",
    introZh: "把听过的声音再找一找。猫、飞机、a 和 b。",
    reward: "拼音入门完成！",
    rewardZh: "拼音入门完成！",
    aDiff: "再听词语点图",
    bDiff: "再听声母点图",
    cDiff: "再听 a 和 b，点字母",
    note,
    points: ["ZH02-001", "ZH02-002"],
    steps: [
      tap("qa1", A, "听「猫」，点猫", "猫", [choice("cat", "猫", "cat"), choice("plane", "飞机", "plane"), choice("dad", "爸爸", "dad")], "cat"),
      tap("qa2", A, "听「飞机」，点飞机", "飞机", [choice("plane", "飞机", "plane"), choice("bird", "鸟", "bird"), choice("cat", "猫", "cat")], "plane"),
      tap("qb1", B, "听 m，点猫", "m", [choice("cat", "猫", "cat"), choice("plane", "飞机", "plane"), choice("apple", "苹果", "apple-red")], "cat"),
      tap("qb2", B, "听 f，点飞机", "f", [choice("plane", "飞机", "plane"), choice("cat", "猫", "cat"), choice("fish", "鱼", "fish")], "plane"),
      say("sb", B, "跟读：猫", "猫"),
      tap("qc1", C, "听 a，点字母 a", "a", [choice("a", "a", "letter-a"), choice("b", "b", "letter-b"), choice("e", "e", "letter-e")], "a"),
      tap("qc2", C, "听 b，点字母 b", "b", [choice("b", "b", "letter-b"), choice("m", "m", "letter-m"), choice("a", "a", "letter-a")], "b"),
      say("sc", C, "跟读：a", "a"),
    ],
  }),
  build({
    id: "story-zh-01",
    packId: "story-zh",
    order: 1,
    next: "story-zh-02",
    title: "小芽的红帽子",
    vocab: ["帽子", "风", "小芽"],
    intro: "小芽戴着红帽子出门。风一吹，帽子飞走了。我们一页一页看。",
    introZh: "小芽戴着红帽子出门。风一吹，帽子飞走了。我们一页一页看。",
    reward: "红帽子找回来啦！",
    rewardZh: "红帽子找回来啦！",
    aDiff: "听前两页，点出红帽子",
    bDiff: "听完整故事，点出帽子的颜色",
    cDiff: "点出帽子是谁的",
    note: storyNote,
    points: ["ZH08-002", "ZH08-003"],
    steps: [
      page("p1", ["A", "B", "C"], "小芽戴上红帽子，出门去玩。", "小芽戴上红帽子，出门去玩。", "story-zh-01-1"),
      page("p2", ["A", "B", "C"], "风一吹，红帽子飞走啦。", "风一吹，红帽子飞走啦。", "story-zh-01-2"),
      page("p3", ["B", "C"], "帽子挂在高高的地方。", "帽子挂在高高的地方。", "story-zh-01-3"),
      page("p4", ["B", "C"], "小芽捡回帽子，开心地笑了。", "小芽捡回帽子，开心地笑了。", "story-zh-01-4"),
      tap("qa", A, "点出红帽子", "红帽子", [choice("hat", "帽子", "hat"), choice("apple", "苹果", "apple-red"), choice("ball", "红球", "ball-red")], "hat"),
      tap("qa2", A, "谁出门了？", "小芽", [choice("mia", "小芽", "mia"), choice("cat", "猫", "cat"), choice("dog", "狗", "dog")], "mia"),
      tap("qb", B, "帽子是什么颜色？", "红色", [choice("red", "红色", "swatch-red"), choice("blue", "蓝色", "swatch-blue"), choice("yellow", "黄色", "swatch-yellow")], "red"),
      tap("qb2", B, "帽子最后怎样了？", "回来了", [choice("happy", "回来了", "happy"), choice("sad", "还在飞", "sad"), choice("stop", "不要了", "stop")], "happy"),
      tap("qc", C, "帽子是谁的？", "小芽的帽子", [choice("mia", "小芽", "mia"), choice("mom", "妈妈", "mom"), choice("dog", "狗", "dog")], "mia"),
      tap("qc2", C, "风把帽子怎样了？", "吹走了", [choice("sad", "吹走了", "sad"), choice("happy", "没动", "happy"), choice("apple", "吃掉了", "apple-red")], "sad"),
    ],
  }),
  build({
    id: "story-zh-02",
    packId: "story-zh",
    order: 2,
    next: "story-zh-03",
    title: "小猫等小鱼",
    vocab: ["猫", "鱼", "等一等"],
    intro: "小猫看见小鱼。小鱼游走了。小猫安静等一等，小鱼又来了。",
    introZh: "小猫看见小鱼。小鱼游走了。小猫安静等一等，小鱼又来了。",
    reward: "小猫等到小鱼啦！",
    rewardZh: "小猫等到小鱼啦！",
    aDiff: "听前两页，点出猫和鱼",
    bDiff: "听完点出小猫在等谁",
    cDiff: "点出要先安静等一等",
    note: storyNote,
    points: ["ZH08-002", "ZH08-003"],
    steps: [
      page("p1", ["A", "B", "C"], "小猫看见一条小鱼。", "小猫看见一条小鱼。", "story-zh-02-1"),
      page("p2", ["A", "B", "C"], "小鱼游走了。", "小鱼游走了。", "story-zh-02-2"),
      page("p3", ["B", "C"], "小猫安静地等一等。", "小猫安静地等一等。", "story-zh-02-3"),
      page("p4", ["B", "C"], "小鱼又游回来了。", "小鱼又游回来了。", "story-zh-02-4"),
      tap("qa", A, "点出小猫", "小猫", [choice("cat", "猫", "cat"), choice("fish", "鱼", "fish"), choice("dog", "狗", "dog")], "cat"),
      tap("qa2", A, "点出小鱼", "小鱼", [choice("fish", "鱼", "fish"), choice("bird", "鸟", "bird"), choice("cat", "猫", "cat")], "fish"),
      tap("qb", B, "小猫在等谁？", "小鱼", [choice("fish", "鱼", "fish"), choice("bird", "鸟", "bird"), choice("plane", "飞机", "plane")], "fish"),
      tap("qb2", B, "小鱼先怎么样了？", "游走了", [choice("fish", "游走了", "fish"), choice("cat", "睡着了", "cat"), choice("stop", "停住了", "stop")], "fish"),
      tap("qc", C, "小猫怎样才又看见鱼？", "安静等", [choice("cat", "安静等", "cat"), choice("stop", "追着跑", "stop"), choice("bird", "飞走", "bird")], "cat"),
      tap("qc2", C, "故事里有几位主角？点猫和鱼里的猫", "小猫", [choice("cat", "猫", "cat"), choice("dog", "狗", "dog"), choice("mom", "妈妈", "mom")], "cat"),
    ],
  }),
  build({
    id: "story-zh-03",
    packId: "story-zh",
    order: 3,
    next: "story-zh-04",
    title: "月亮晚安",
    vocab: ["月亮", "晚安", "星星"],
    intro: "天黑了，月亮出来。小芽对月亮说晚安。星星也眨眨眼。",
    introZh: "天黑了，月亮出来。小芽对月亮说晚安。星星也眨眨眼。",
    reward: "晚安，月亮！",
    rewardZh: "晚安，月亮！",
    aDiff: "听前两页，点出月亮和小芽",
    bDiff: "听出小芽说的是晚安",
    cDiff: "点出后来还出现了星星",
    note: storyNote,
    points: ["ZH08-002"],
    steps: [
      page("p1", ["A", "B", "C"], "天黑了，月亮出来了。", "天黑了，月亮出来了。", "story-zh-03-1"),
      page("p2", ["A", "B", "C"], "小芽对月亮说晚安。", "小芽对月亮说晚安。", "story-zh-03-2"),
      page("p3", ["B", "C"], "小星星也眨了眨眼。", "小星星也眨了眨眼。", "story-zh-03-3"),
      tap("qa", A, "点出月亮", "月亮", [choice("moon", "月亮", "moon"), choice("sun", "太阳", "sun"), choice("star", "星星", "star")], "moon"),
      tap("qa2", A, "谁在说晚安？", "小芽", [choice("mia", "小芽", "mia"), choice("cat", "猫", "cat"), choice("dad", "爸爸", "dad")], "mia"),
      tap("qb", B, "小芽说的是什么？", "晚安", [choice("moon", "晚安", "moon"), choice("sun", "你好", "sun"), choice("apple", "苹果", "apple-red")], "moon"),
      tap("qb2", B, "这是晚上还是白天？点月亮", "晚上", [choice("moon", "晚上", "moon"), choice("sun", "白天", "sun"), choice("ball", "球", "ball-yellow")], "moon"),
      tap("qc", C, "后来谁也来了？", "星星", [choice("star", "星星", "star"), choice("sun", "太阳", "sun"), choice("car", "汽车", "car")], "star"),
      tap("qc2", C, "小芽对谁说晚安？", "月亮", [choice("moon", "月亮", "moon"), choice("dog", "小狗", "dog"), choice("apple", "苹果", "apple-red")], "moon"),
      say("sc", C, "跟读：晚安", "晚安"),
    ],
  }),
  build({
    id: "story-zh-04",
    packId: "story-zh",
    order: 4,
    title: "分一个苹果",
    vocab: ["苹果", "妈妈", "宝宝"],
    intro: "妈妈有两个苹果。她分一个给宝宝。两个人都有苹果。",
    introZh: "妈妈有两个苹果。她分一个给宝宝。两个人都有苹果。",
    reward: "会分享的贴纸！",
    rewardZh: "会分享的贴纸！",
    aDiff: "听前两页，点出苹果和宝宝",
    bDiff: "点出苹果分给了谁",
    cDiff: "点出两个人都有苹果",
    note: storyNote,
    points: ["ZH08-003"],
    steps: [
      page("p1", ["A", "B", "C"], "妈妈拿着两个苹果。", "妈妈拿着两个苹果。", "story-zh-04-1"),
      page("p2", ["A", "B", "C"], "妈妈分一个给宝宝。", "妈妈分一个给宝宝。", "story-zh-04-2"),
      page("p3", ["B", "C"], "妈妈和宝宝都有苹果，一起笑。", "妈妈和宝宝都有苹果，一起笑。", "story-zh-04-3"),
      tap("qa", A, "点出苹果", "苹果", [choice("apple", "苹果", "apple-red"), choice("ball", "球", "ball-red"), choice("hat", "帽子", "hat")], "apple"),
      tap("qa2", A, "点出宝宝", "宝宝", [choice("baby", "宝宝", "baby"), choice("dad", "爸爸", "dad"), choice("cat", "猫", "cat")], "baby"),
      tap("qb", B, "苹果分给了谁？", "宝宝", [choice("baby", "宝宝", "baby"), choice("dog", "狗", "dog"), choice("bird", "鸟", "bird")], "baby"),
      tap("qb2", B, "是谁在分苹果？", "妈妈", [choice("mom", "妈妈", "mom"), choice("dad", "爸爸", "dad"), choice("mia", "小芽", "mia")], "mom"),
      tap("qc", C, "分完以后怎样？", "都有苹果", [choice("happy", "都有", "happy"), choice("sad", "没有了", "sad"), choice("stop", "不能分", "stop")], "happy"),
      tap("qc2", C, "点出苹果", "苹果", [choice("apple", "苹果", "apple-red"), choice("bread", "面包", "bread"), choice("milk", "牛奶", "milk")], "apple"),
    ],
  }),
  build({
    id: "story-en-01",
    packId: "story-en",
    order: 1,
    next: "story-en-02",
    title: "The Red Ball",
    vocab: ["ball", "red", "dog"],
    intro: "Mia finds a red ball. The ball rolls away. The dog brings it back.",
    introZh: "小芽找到一个红球。球滚走了，小狗把它叼回来。看图听英语。",
    reward: "Red ball star!",
    rewardZh: "红球小明星！",
    aDiff: "听前两页，点出 red ball",
    bDiff: "听完点出把球叼回来的 dog",
    cDiff: "点出球的颜色 red",
    note: storyNote,
    points: ["EN07-001", "EN07-002"],
    steps: [
      page("p1", ["A", "B", "C"], "Mia has a red ball.", "Mia has a red ball.", "story-en-01-1"),
      page("p2", ["A", "B", "C"], "The ball rolls away.", "The ball rolls away.", "story-en-01-2"),
      page("p3", ["B", "C"], "The dog brings the ball back.", "The dog brings the ball back.", "story-en-01-3"),
      tap("qa", A, "点出 red ball", "red ball", [choice("ball", "red ball", "ball-red"), choice("cat", "cat", "cat"), choice("hat", "hat", "hat")], "ball"),
      tap("qa2", A, "点出 Mia", "Mia", [choice("mia", "Mia", "mia"), choice("dog", "dog", "dog"), choice("mom", "mom", "mom")], "mia"),
      tap("qb", B, "谁把球叼回来？", "dog", [choice("dog", "dog", "dog"), choice("cat", "cat", "cat"), choice("fish", "fish", "fish")], "dog"),
      tap("qb2", B, "球怎么样了？听 rolls", "rolls", [choice("ball", "rolls", "ball-red"), choice("stop", "stops", "stop"), choice("moon", "sleeps", "moon")], "ball"),
      tap("qc", C, "球是什么颜色？", "red", [choice("red", "red", "swatch-red"), choice("blue", "blue", "swatch-blue"), choice("yellow", "yellow", "swatch-yellow")], "red"),
      tap("qc2", C, "听 dog，点小狗", "dog", [choice("dog", "dog", "dog"), choice("bird", "bird", "bird"), choice("fish", "fish", "fish")], "dog"),
    ],
  }),
  build({
    id: "story-en-02",
    packId: "story-en",
    order: 2,
    next: "story-en-03",
    title: "Cat and Fish",
    vocab: ["cat", "fish", "hello"],
    intro: "The cat sees a fish. The fish swims away. The cat says hello.",
    introZh: "小猫看见小鱼。小鱼游走了。小猫说 hello。",
    reward: "Hello, fish!",
    rewardZh: "你好，小鱼！",
    aDiff: "听前两页，点出 cat 和 fish",
    bDiff: "点出游走的 fish",
    cDiff: "听 hello，点开心的脸",
    note: storyNote,
    points: ["EN07-001"],
    steps: [
      page("p1", ["A", "B", "C"], "The cat sees a fish.", "The cat sees a fish.", "story-en-02-1"),
      page("p2", ["A", "B", "C"], "The fish swims away.", "The fish swims away.", "story-en-02-2"),
      page("p3", ["B", "C"], "The cat says hello.", "The cat says hello.", "story-en-02-3"),
      tap("qa", A, "点出 cat", "cat", [choice("cat", "cat", "cat"), choice("dog", "dog", "dog"), choice("bird", "bird", "bird")], "cat"),
      tap("qa2", A, "点出 fish", "fish", [choice("fish", "fish", "fish"), choice("bird", "bird", "bird"), choice("cat", "cat", "cat")], "fish"),
      tap("qb", B, "谁游走了？", "fish", [choice("fish", "fish", "fish"), choice("cat", "cat", "cat"), choice("plane", "plane", "plane")], "fish"),
      tap("qb2", B, "谁看见了鱼？", "cat", [choice("cat", "cat", "cat"), choice("dog", "dog", "dog"), choice("mom", "mom", "mom")], "cat"),
      tap("qc", C, "听 hello，点开心", "hello", [choice("happy", "hello", "happy"), choice("sad", "bye", "sad"), choice("angry", "no", "angry")], "happy"),
      tap("qc2", C, "听 fish，点鱼", "fish", [choice("fish", "fish", "fish"), choice("dog", "dog", "dog"), choice("hat", "hat", "hat")], "fish"),
    ],
  }),
  build({
    id: "story-en-03",
    packId: "story-en",
    order: 3,
    title: "Good Night",
    vocab: ["moon", "star", "good night"],
    intro: "The moon comes out. Mia says good night. A little star blinks.",
    introZh: "月亮出来了。小芽说 good night。小星星眨眨眼。这是我们自己的晚安故事。",
    reward: "Good night star!",
    rewardZh: "晚安小星星！",
    aDiff: "听前两页，点出 moon 和 Mia",
    bDiff: "听出 good night",
    cDiff: "点出后来出现的 star",
    note: storyNote,
    points: ["EN07-002"],
    steps: [
      page("p1", ["A", "B", "C"], "The moon comes out.", "The moon comes out.", "story-en-03-1"),
      page("p2", ["A", "B", "C"], "Mia says good night.", "Mia says good night.", "story-en-03-2"),
      page("p3", ["B", "C"], "A little star blinks.", "A little star blinks.", "story-en-03-3"),
      tap("qa", A, "点出 moon", "moon", [choice("moon", "moon", "moon"), choice("sun", "sun", "sun"), choice("star", "star", "star")], "moon"),
      tap("qa2", A, "点出 Mia", "Mia", [choice("mia", "Mia", "mia"), choice("cat", "cat", "cat"), choice("dad", "dad", "dad")], "mia"),
      tap("qb", B, "小芽说的是？", "good night", [choice("moon", "good night", "moon"), choice("sun", "hello", "sun"), choice("ball", "red", "ball-red")], "moon"),
      tap("qb2", B, "这是晚上。点月亮", "moon", [choice("moon", "moon", "moon"), choice("sun", "sun", "sun"), choice("car", "car", "car")], "moon"),
      tap("qc", C, "后来谁来了？", "star", [choice("star", "star", "star"), choice("sun", "sun", "sun"), choice("fish", "fish", "fish")], "star"),
      tap("qc2", C, "听 good night，点月亮", "good night", [choice("moon", "good night", "moon"), choice("apple", "apple", "apple-red"), choice("dog", "dog", "dog")], "moon"),
    ],
  }),
  build({
    id: "art-01",
    packId: "art-create",
    order: 1,
    next: "art-02",
    title: "找出颜色",
    vocab: ["红色", "黄色", "蓝色"],
    intro: "画里有很多颜色。听名字，把颜色点出来。",
    introZh: "画里有很多颜色。听名字，把颜色点出来。",
    reward: "颜色小画家！",
    rewardZh: "颜色小画家！",
    aDiff: "听红色、黄色，点色块",
    bDiff: "听颜色，点同样颜色的球",
    cDiff: "给太阳和海水选颜色",
    note,
    points: ["AR01-001"],
    steps: [
      tap("qa1", A, "点红色", "红色", [choice("red", "红色", "swatch-red"), choice("blue", "蓝色", "swatch-blue"), choice("green", "绿色", "swatch-green")], "red"),
      tap("qa2", A, "点黄色", "黄色", [choice("yellow", "黄色", "swatch-yellow"), choice("red", "红色", "swatch-red"), choice("blue", "蓝色", "swatch-blue")], "yellow"),
      tap("qb1", B, "听红色，点红球", "红色", [choice("red", "红球", "ball-red"), choice("blue", "蓝球", "ball-blue"), choice("green", "绿球", "ball-green")], "red"),
      tap("qb2", B, "听蓝色，点蓝球", "蓝色", [choice("blue", "蓝球", "ball-blue"), choice("yellow", "黄球", "ball-yellow"), choice("red", "红球", "ball-red")], "blue"),
      say("sb", B, "跟读：红色", "红色"),
      tap("qc1", C, "太阳该涂什么颜色？", "黄色", [choice("yellow", "黄色", "swatch-yellow"), choice("blue", "蓝色", "swatch-blue"), choice("green", "绿色", "swatch-green")], "yellow"),
      tap("qc2", C, "海水该涂什么颜色？", "蓝色", [choice("blue", "蓝色", "swatch-blue"), choice("red", "红色", "swatch-red"), choice("yellow", "黄色", "swatch-yellow")], "blue"),
    ],
  }),
  build({
    id: "art-02",
    packId: "art-create",
    order: 2,
    next: "art-03",
    title: "暖色和冷色",
    vocab: ["暖", "冷", "太阳", "海水"],
    intro: "太阳和红色暖暖的。月亮、海水冷冷的。看一看，点一点。",
    introZh: "太阳和红色暖暖的。月亮、海水冷冷的。看一看，点一点。",
    reward: "冷暖分得清！",
    rewardZh: "冷暖分得清！",
    aDiff: "点出太阳和海水",
    bDiff: "听暖暖的、冷冷的再点",
    cDiff: "听红色点暖，听蓝色点冷",
    note,
    points: ["AR01-002"],
    steps: [
      tap("qa1", A, "点出暖暖的太阳", "太阳", [choice("sun", "太阳", "sun"), choice("water", "海水", "water"), choice("moon", "月亮", "moon")], "sun"),
      tap("qa2", A, "点出冷冷的海水", "海水", [choice("water", "海水", "water"), choice("sun", "太阳", "sun"), choice("apple", "苹果", "apple-red")], "water"),
      tap("qb1", B, "听暖暖的，点太阳", "暖暖的", [choice("sun", "太阳", "sun"), choice("water", "海水", "water"), choice("moon", "月亮", "moon")], "sun"),
      tap("qb2", B, "听冷冷的，点海水", "冷冷的", [choice("water", "海水", "water"), choice("hat", "帽子", "hat"), choice("sun", "太阳", "sun")], "water"),
      say("sb", B, "跟读：暖暖的", "暖暖的"),
      tap("qc1", C, "红色是暖还是冷？点暖的太阳", "红色", [choice("sun", "暖", "sun"), choice("water", "冷", "water"), choice("moon", "冷", "moon")], "sun"),
      tap("qc2", C, "蓝色是冷还是暖？点冷的海水", "蓝色", [choice("water", "冷", "water"), choice("sun", "暖", "sun"), choice("apple", "暖", "apple-red")], "water"),
    ],
  }),
  build({
    id: "art-03",
    packId: "art-create",
    order: 3,
    next: "art-04",
    title: "点、线、圆",
    vocab: ["点", "线", "圆圈"],
    intro: "画画可以点一点，画一条线，也可以画一个圆圈。",
    introZh: "画画可以点一点，画一条线，也可以画一个圆圈。",
    reward: "会看笔迹啦！",
    rewardZh: "会看笔迹啦！",
    aDiff: "点出点和圆圈",
    bDiff: "听名字点出线和点",
    cDiff: "听描述点出圆圈和线",
    note,
    points: ["AR02-001"],
    steps: [
      tap("qa1", A, "点一点", "点", [choice("dot", "点", "mark-dot"), choice("line", "线", "mark-line"), choice("ring", "圆圈", "mark-ring")], "dot"),
      tap("qa2", A, "点圆圈", "圆圈", [choice("ring", "圆圈", "mark-ring"), choice("dot", "点", "mark-dot"), choice("line", "线", "mark-line")], "ring"),
      tap("qb1", B, "听线，点一条线", "线", [choice("line", "线", "mark-line"), choice("ring", "圆圈", "mark-ring"), choice("dot", "点", "mark-dot")], "line"),
      tap("qb2", B, "听点，点小圆点", "点", [choice("dot", "点", "mark-dot"), choice("line", "线", "mark-line"), choice("ring", "圆圈", "mark-ring")], "dot"),
      say("sb", B, "跟读：圆圈", "圆圈"),
      tap("qc1", C, "圆圆的一圈，点出来", "圆圈", [choice("ring", "圆圈", "mark-ring"), choice("line", "线", "mark-line"), choice("dot", "点", "mark-dot")], "ring"),
      tap("qc2", C, "长长的一笔，点出来", "线", [choice("line", "线", "mark-line"), choice("dot", "点", "mark-dot"), choice("ring", "圆圈", "mark-ring")], "line"),
    ],
  }),
  build({
    id: "art-04",
    packId: "art-create",
    order: 4,
    next: "art-05",
    title: "形状拼一拼",
    vocab: ["圆", "方", "三角"],
    intro: "房子可以用形状拼出来。三角做屋顶，方形做墙，圆做窗户。",
    introZh: "房子可以用形状拼出来。三角做屋顶，方形做墙，圆做窗户。",
    reward: "形状小建筑师！",
    rewardZh: "形状小建筑师！",
    aDiff: "听名字点圆和方",
    bDiff: "点出屋顶和窗户用的形状",
    cDiff: "听房子的部分，点对形状",
    note,
    points: ["AR02-002"],
    steps: [
      tap("qa1", A, "点圆形", "圆形", [choice("circle", "圆", "shape-circle"), choice("square", "方", "shape-square"), choice("triangle", "三角", "shape-triangle")], "circle"),
      tap("qa2", A, "点方形", "方形", [choice("square", "方", "shape-square"), choice("triangle", "三角", "shape-triangle"), choice("circle", "圆", "shape-circle")], "square"),
      tap("qb1", B, "屋顶用什么？", "三角", [choice("triangle", "三角", "shape-triangle"), choice("circle", "圆", "shape-circle"), choice("square", "方", "shape-square")], "triangle"),
      tap("qb2", B, "窗户用什么？", "圆", [choice("circle", "圆", "shape-circle"), choice("square", "方", "shape-square"), choice("triangle", "三角", "shape-triangle")], "circle"),
      say("sb", B, "跟读：三角", "三角"),
      tap("qc1", C, "墙是什么形状？", "方形", [choice("square", "方", "shape-square"), choice("triangle", "三角", "shape-triangle"), choice("circle", "圆", "shape-circle")], "square"),
      tap("qc2", C, "屋顶尖尖的，是什么？", "三角", [choice("triangle", "三角", "shape-triangle"), choice("circle", "圆", "shape-circle"), choice("square", "方", "shape-square")], "triangle"),
    ],
  }),
  build({
    id: "art-05",
    packId: "art-create",
    order: 5,
    next: "art-06",
    title: "画里的心情",
    vocab: ["开心", "难过"],
    intro: "一幅画可以看起来很开心，也可以看起来有点难过。看脸，再说说。",
    introZh: "一幅画可以看起来很开心，也可以看起来有点难过。看脸，再说说。",
    reward: "看懂画里的心情！",
    rewardZh: "看懂画里的心情！",
    aDiff: "点出开心和难过",
    bDiff: "听心情，点对脸",
    cDiff: "看太阳和雨，点心情",
    note,
    points: ["AR05-001"],
    steps: [
      tap("qa1", A, "点开心的脸", "开心", [choice("happy", "开心", "happy"), choice("sad", "难过", "sad"), choice("angry", "生气", "angry")], "happy"),
      tap("qa2", A, "点难过的脸", "难过", [choice("sad", "难过", "sad"), choice("happy", "开心", "happy"), choice("sun", "太阳", "sun")], "sad"),
      tap("qb1", B, "听开心，点笑脸", "开心", [choice("happy", "开心", "happy"), choice("sad", "难过", "sad"), choice("angry", "生气", "angry")], "happy"),
      tap("qb2", B, "听难过，点哭脸", "难过", [choice("sad", "难过", "sad"), choice("happy", "开心", "happy"), choice("moon", "月亮", "moon")], "sad"),
      say("sb", B, "跟读：开心", "开心"),
      tap("qc1", C, "太阳画出来，心情怎么样？", "开心", [choice("happy", "开心", "happy"), choice("sad", "难过", "sad"), choice("angry", "生气", "angry")], "happy"),
      tap("qc2", C, "一直下雨的画，更像哪种？", "难过", [choice("sad", "难过", "sad"), choice("happy", "开心", "happy"), choice("star", "星星", "star")], "sad"),
    ],
  }),
  build({
    id: "art-06",
    packId: "art-create",
    order: 6,
    title: "给画选颜色",
    vocab: ["太阳", "叶子", "黄色", "绿色"],
    intro: "给画选颜色。太阳用黄色，叶子用绿色。点你要涂的那一块。",
    introZh: "给画选颜色。太阳用黄色，叶子用绿色。点你要涂的那一块。",
    reward: "小画家贴纸！",
    rewardZh: "小画家贴纸！",
    aDiff: "点黄色和绿色",
    bDiff: "听该涂哪里，点太阳或叶子",
    cDiff: "听两种东西，选出该用的颜色",
    note,
    points: ["AR01-001", "AR05-001"],
    steps: [
      tap("qa1", A, "点黄色", "黄色", [choice("yellow", "黄色", "swatch-yellow"), choice("green", "绿色", "swatch-green"), choice("blue", "蓝色", "swatch-blue")], "yellow"),
      tap("qa2", A, "点绿色", "绿色", [choice("green", "绿色", "swatch-green"), choice("red", "红色", "swatch-red"), choice("yellow", "黄色", "swatch-yellow")], "green"),
      tap("qb1", B, "黄色涂在哪里？", "太阳", [choice("sun", "太阳", "sun"), choice("water", "海水", "water"), choice("moon", "月亮", "moon")], "sun"),
      tap("qb2", B, "绿色更像什么？", "叶子", [choice("green", "叶子", "swatch-green"), choice("sun", "太阳", "sun"), choice("stop", "停止", "stop")], "green"),
      say("sb", B, "跟读：绿色", "绿色"),
      tap("qc1", C, "给太阳选颜色", "黄色", [choice("yellow", "黄色", "swatch-yellow"), choice("blue", "蓝色", "swatch-blue"), choice("green", "绿色", "swatch-green")], "yellow"),
      tap("qc2", C, "给叶子选颜色", "绿色", [choice("green", "绿色", "swatch-green"), choice("red", "红色", "swatch-red"), choice("yellow", "黄色", "swatch-yellow")], "green"),
    ],
  }),
  build({
    id: "music-01",
    packId: "music-starter",
    order: 1,
    next: "music-02",
    title: "高和低",
    vocab: ["高", "低"],
    intro: "有的声音高高的，像小鸟。有的声音低低的，像小鱼在下面。",
    introZh: "有的声音高高的，像小鸟。有的声音低低的，像小鱼在下面。",
    reward: "高低听出来啦！",
    rewardZh: "高低听出来啦！",
    aDiff: "听高音点鸟，听低音点鱼",
    bDiff: "再听往上走和往下走",
    cDiff: "听高音和往下的音，点箭头",
    note: musicNote,
    points: ["AR03-001"],
    steps: [
      tap("qa1", A, "听这个声音，点高高的", "听一听，哪个高高的", [choice("bird", "小鸟", "bird"), choice("fish", "小鱼", "fish"), choice("moon", "月亮", "moon")], "bird", sound("tone-high")),
      tap("qa2", A, "听这个声音，点低低的", "听一听，哪个低低的", [choice("fish", "小鱼", "fish"), choice("bird", "小鸟", "bird"), choice("star", "星星", "star")], "fish", sound("tone-low")),
      tap("qb1", B, "声音往上走，点往上", "听一听，往上还是往下", [choice("up", "往上", "arrow-up"), choice("down", "往下", "arrow-down"), choice("fish", "小鱼", "fish")], "up", sound("tone-rise")),
      tap("qb2", B, "再听高高的声音", "听一听，高高的在哪里", [choice("bird", "小鸟", "bird"), choice("fish", "小鱼", "fish"), choice("car", "汽车", "car")], "bird", sound("tone-high")),
      say("sb", B, "跟读：高高的", "高高的"),
      tap("qc1", C, "哪个声音更高？点小鸟", "听一听，点更高的", [choice("bird", "更高", "bird"), choice("fish", "更低", "fish"), choice("dog", "小狗", "dog")], "bird", sound("tone-high")),
      tap("qc2", C, "声音往下走，点往下", "听一听，往下走", [choice("down", "往下", "arrow-down"), choice("up", "往上", "arrow-up"), choice("star", "星星", "star")], "down", sound("tone-fall")),
    ],
  }),
  build({
    id: "music-02",
    packId: "music-starter",
    order: 2,
    next: "music-03",
    title: "快和慢",
    vocab: ["快", "慢"],
    intro: "有的节奏很快，有的节奏很慢。听一听再点。",
    introZh: "有的节奏很快，有的节奏很慢。听一听再点。",
    reward: "快慢分得清！",
    rewardZh: "快慢分得清！",
    aDiff: "听快节奏点飞机，听慢节奏点月亮",
    bDiff: "再听快的，并跟读慢慢的",
    cDiff: "听慢的点月亮，听快的点飞机",
    note: musicNote,
    points: ["AR03-002"],
    steps: [
      tap("qa1", A, "这个快还是慢？点快的", "听一听，快的", [choice("plane", "快", "plane"), choice("moon", "慢", "moon"), choice("stop", "停", "stop")], "plane", sound("rhythm-fast")),
      tap("qa2", A, "这个快还是慢？点慢的", "听一听，慢的", [choice("moon", "慢", "moon"), choice("plane", "快", "plane"), choice("bird", "鸟", "bird")], "moon", sound("rhythm-slow")),
      tap("qb1", B, "再听一个快的", "听一听，是快的吗", [choice("plane", "快", "plane"), choice("moon", "慢", "moon"), choice("hat", "帽子", "hat")], "plane", sound("rhythm-fast")),
      tap("qb2", B, "三个音连得快，点三下", "听一听，几下", [choice("three", "三下", "dots-3"), choice("two", "两下", "dots-2"), choice("moon", "慢慢", "moon")], "three", sound("pat-3")),
      say("sb", B, "跟读：慢慢的", "慢慢的"),
      tap("qc1", C, "听慢的节奏", "听一听，慢的", [choice("moon", "慢", "moon"), choice("plane", "快", "plane"), choice("star", "星星", "star")], "moon", sound("rhythm-slow")),
      tap("qc2", C, "听快的节奏", "听一听，快的", [choice("plane", "快", "plane"), choice("moon", "慢", "moon"), choice("fish", "鱼", "fish")], "plane", sound("rhythm-fast")),
    ],
  }),
  build({
    id: "music-03",
    packId: "music-starter",
    order: 3,
    next: "music-04",
    title: "响和轻",
    vocab: ["响", "轻"],
    intro: "有的声音很响，有的声音轻轻的。轻轻的也不会吓到人。",
    introZh: "有的声音很响，有的声音轻轻的。轻轻的也不会吓到人。",
    reward: "强弱听得见！",
    rewardZh: "强弱听得见！",
    aDiff: "听响的点大星星，听轻的点小声音",
    bDiff: "再听响和轻",
    cDiff: "听轻的和响的，点对图标",
    note: musicNote,
    points: ["AR03-003"],
    steps: [
      tap("qa1", A, "这个声音响不响？点响的", "听一听，响的", [choice("loud", "响", "loud"), choice("soft", "轻", "soft"), choice("moon", "月亮", "moon")], "loud", sound("dyn-loud")),
      tap("qa2", A, "这个声音轻不轻？点轻的", "听一听，轻的", [choice("soft", "轻", "soft"), choice("loud", "响", "loud"), choice("sun", "太阳", "sun")], "soft", sound("dyn-soft")),
      tap("qb1", B, "再听响的声音", "听一听，很响", [choice("loud", "响", "loud"), choice("soft", "轻", "soft"), choice("hat", "帽子", "hat")], "loud", sound("dyn-loud")),
      tap("qb2", B, "再听轻轻的声音", "听一听，轻轻的", [choice("soft", "轻", "soft"), choice("loud", "响", "loud"), choice("car", "汽车", "car")], "soft", sound("dyn-soft")),
      say("sb", B, "跟读：轻轻的", "轻轻的"),
      tap("qc1", C, "睡觉时要哪一种？", "轻轻的", [choice("soft", "轻轻", "soft"), choice("loud", "很响", "loud"), choice("stop", "不要", "stop")], "soft", sound("dyn-soft")),
      tap("qc2", C, "听很响的一声", "很响", [choice("loud", "很响", "loud"), choice("soft", "轻轻", "soft"), choice("fish", "鱼", "fish")], "loud", sound("dyn-loud")),
    ],
  }),
  build({
    id: "music-04",
    packId: "music-starter",
    order: 4,
    next: "music-05",
    title: "鼓和铃",
    vocab: ["鼓", "铃"],
    intro: "鼓的声音咚咚的。铃的声音叮叮的。听一听是哪一个。",
    introZh: "鼓的声音咚咚的。铃的声音叮叮的。听一听是哪一个。",
    reward: "鼓和铃都认得！",
    rewardZh: "鼓和铃都认得！",
    aDiff: "听鼓点鼓，听铃点铃",
    bDiff: "换着再听一次",
    cDiff: "听鼓和铃，再说鼓",
    note: musicNote,
    points: ["AR03-004"],
    steps: [
      tap("qa1", A, "这是鼓还是铃？", "听一听", [choice("drum", "鼓", "drum"), choice("bell", "铃", "bell"), choice("bird", "鸟", "bird")], "drum", sound("inst-drum")),
      tap("qa2", A, "再听一个", "听一听", [choice("bell", "铃", "bell"), choice("drum", "鼓", "drum"), choice("fish", "鱼", "fish")], "bell", sound("inst-bell")),
      tap("qb1", B, "叮叮的是什么？", "听一听，叮叮", [choice("bell", "铃", "bell"), choice("drum", "鼓", "drum"), choice("car", "汽车", "car")], "bell", sound("inst-bell")),
      tap("qb2", B, "咚咚的是什么？", "听一听，咚咚", [choice("drum", "鼓", "drum"), choice("bell", "铃", "bell"), choice("hat", "帽子", "hat")], "drum", sound("inst-drum")),
      say("sb", B, "跟读：铃", "铃"),
      tap("qc1", C, "听鼓", "听一听，是鼓吗", [choice("drum", "鼓", "drum"), choice("bell", "铃", "bell"), choice("star", "星星", "star")], "drum", sound("inst-drum")),
      tap("qc2", C, "听铃", "听一听，是铃吗", [choice("bell", "铃", "bell"), choice("drum", "鼓", "drum"), choice("moon", "月亮", "moon")], "bell", sound("inst-bell")),
      say("sc", C, "跟读：鼓", "鼓"),
    ],
  }),
  build({
    id: "music-05",
    packId: "music-starter",
    order: 5,
    next: "music-06",
    title: "一样的节奏",
    vocab: ["两下", "三下"],
    intro: "有的节奏是两下，有的是三下。听一听，点出一样多的点。",
    introZh: "有的节奏是两下，有的是三下。听一听，点出一样多的点。",
    reward: "节奏对齐啦！",
    rewardZh: "节奏对齐啦！",
    aDiff: "听三下点三个点，听两下点两个点",
    bDiff: "再听三下，并听一个快的",
    cDiff: "听两下和三下",
    note: musicNote,
    points: ["AR03-002"],
    steps: [
      tap("qa1", A, "听一听有几下，点一样多的点", "听一听，几下", [choice("three", "三下", "dots-3"), choice("two", "两下", "dots-2"), choice("star", "很多", "star")], "three", sound("pat-3")),
      tap("qa2", A, "再听几下", "听一听，几下", [choice("two", "两下", "dots-2"), choice("three", "三下", "dots-3"), choice("moon", "慢慢", "moon")], "two", sound("pat-2")),
      tap("qb1", B, "这是三下还是两下？", "听一听", [choice("three", "三下", "dots-3"), choice("two", "两下", "dots-2"), choice("plane", "很快", "plane")], "three", sound("pat-3")),
      tap("qb2", B, "这个节奏快不快？点快的", "听一听，快吗", [choice("plane", "快", "plane"), choice("moon", "慢", "moon"), choice("two", "两下", "dots-2")], "plane", sound("rhythm-fast")),
      say("sb", B, "跟读：三下", "三下"),
      tap("qc1", C, "听两下", "听一听，两下", [choice("two", "两下", "dots-2"), choice("three", "三下", "dots-3"), choice("loud", "很响", "loud")], "two", sound("pat-2")),
      tap("qc2", C, "听三下", "听一听，三下", [choice("three", "三下", "dots-3"), choice("two", "两下", "dots-2"), choice("soft", "轻轻", "soft")], "three", sound("pat-3")),
    ],
  }),
  build({
    id: "music-06",
    packId: "music-starter",
    order: 6,
    title: "给动物配声音",
    vocab: ["铃", "鼓", "鸟", "狗"],
    intro: "小鸟配上叮叮的铃，小狗配上咚咚的鼓。听声音，找动物。",
    introZh: "小鸟配上叮叮的铃，小狗配上咚咚的鼓。听声音，找动物。",
    reward: "音乐小配乐！",
    rewardZh: "音乐小配乐！",
    aDiff: "听铃点鸟，听鼓点狗",
    bDiff: "再听一次铃和鼓",
    cDiff: "听铃点鸟，并跟读铃",
    note: musicNote,
    points: ["AR03-004", "AR03-001"],
    steps: [
      tap("qa1", A, "叮叮的声音给谁？", "听一听", [choice("bird", "小鸟", "bird"), choice("dog", "小狗", "dog"), choice("fish", "小鱼", "fish")], "bird", sound("inst-bell")),
      tap("qa2", A, "咚咚的声音给谁？", "听一听", [choice("dog", "小狗", "dog"), choice("bird", "小鸟", "bird"), choice("moon", "月亮", "moon")], "dog", sound("inst-drum")),
      tap("qb1", B, "再听叮叮", "听一听，叮叮给谁", [choice("bird", "小鸟", "bird"), choice("dog", "小狗", "dog"), choice("car", "汽车", "car")], "bird", sound("inst-bell")),
      tap("qb2", B, "再听咚咚", "听一听，咚咚给谁", [choice("dog", "小狗", "dog"), choice("cat", "小猫", "cat"), choice("bell", "铃", "bell")], "dog", sound("inst-drum")),
      say("sb", B, "跟读：鼓", "鼓"),
      tap("qc1", C, "高高叮叮的，点小鸟", "听一听，谁更高", [choice("bird", "小鸟", "bird"), choice("dog", "小狗", "dog"), choice("fish", "小鱼", "fish")], "bird", sound("inst-bell")),
      tap("qc2", C, "低低咚咚的，点小狗", "听一听，谁更低", [choice("dog", "小狗", "dog"), choice("bird", "小鸟", "bird"), choice("star", "星星", "star")], "dog", sound("inst-drum")),
      say("sc", C, "跟读：铃", "铃"),
    ],
  }),
];

function scallop() {
  const n = 18;
  let d = "";
  for (let i = 0; i <= n; i += 1) {
    const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
    const bump = i % 2 === 0 ? 0 : 7;
    const x = 60 + Math.cos(angle) * (46 - bump);
    const y = 58 + Math.sin(angle) * (46 - bump);
    d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d}Z`;
}

function sticker(sprite, ring) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<path d="${scallop()}" fill="${ring}" stroke="#fff8ef" stroke-width="3"/>
<circle cx="60" cy="58" r="34" fill="#fff8ef" stroke="${INK}" stroke-width="2.5"/>
<g transform="translate(60 60) scale(0.7)">${sprite}</g>
<path d="M88 16l2.4 6.4 6.6 1.6-6.6 2.2-2.4 6.6-2.2-6.6-6.6-2.2 6.6-1.6z" fill="#ffc44d" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
</svg>
`;
}

function cover(who, pose, props) {
  const bits = [host(who, pose, who === "mia" ? 78 : 70, 92, who === "mia" ? 0.78 : 0.72)];
  for (const [name, x, y, s] of props) bits.push(place(name, x, y, s, kit));
  return stage(bits.join(""));
}

function scene(pieces) {
  const bits = pieces.map((piece) => {
    if (piece.who) return host(piece.who, piece.pose ?? "idle", piece.x, piece.y, piece.s);
    return place(piece.name, piece.x, piece.y, piece.s, kit);
  });
  return stage(bits.join(""));
}

function writeArt(name, markup) {
  fs.writeFileSync(path.join(artDir, name), markup.endsWith("\n") ? markup : `${markup}\n`);
}

function card(letter, fill) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88">
<rect width="88" height="88" rx="24" fill="#fff3da"/>
<rect x="8" y="8" width="72" height="72" rx="20" fill="#fff" stroke="${INK}" stroke-width="3"/>
<text x="44" y="58" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-size="40" font-weight="700" fill="${fill}">${letter}</text>
</svg>
`;
}

function mouth(kind) {
  const shape =
    kind === "a"
      ? `<ellipse cx="44" cy="48" rx="16" ry="18" fill="#e07a62" stroke="${INK}" stroke-width="3"/>`
      : kind === "o"
        ? `<circle cx="44" cy="46" r="14" fill="#e07a62" stroke="${INK}" stroke-width="3"/>`
        : `<ellipse cx="44" cy="50" rx="18" ry="8" fill="#e07a62" stroke="${INK}" stroke-width="3"/>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88">
<rect width="88" height="88" rx="24" fill="#fff3da"/>
<circle cx="44" cy="40" r="28" fill="#ffd0b8" stroke="${INK}" stroke-width="3"/>
<circle cx="34" cy="34" r="3" fill="${INK}"/>
<circle cx="54" cy="34" r="3" fill="${INK}"/>
${shape}
</svg>
`;
}

function tone(kind) {
  const path =
    kind === "flat"
      ? "M16 44h56"
      : kind === "rise"
        ? "M16 62 L72 24"
        : kind === "fall"
          ? "M16 24 L72 62"
          : "M16 28 Q44 70 72 36";
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88">
<rect width="88" height="88" rx="24" fill="#fff3da"/>
<path d="${path}" fill="none" stroke="#ff6b4a" stroke-width="8" stroke-linecap="round"/>
</svg>
`;
}

function mark(kind) {
  const body =
    kind === "dot"
      ? `<circle cx="44" cy="44" r="10" fill="#ff6b4a" stroke="${INK}" stroke-width="3"/>`
      : kind === "line"
        ? `<path d="M16 58 C30 30 58 30 72 48" fill="none" stroke="#4aa3ff" stroke-width="8" stroke-linecap="round"/>`
        : `<circle cx="44" cy="44" r="20" fill="none" stroke="#ffc44d" stroke-width="8"/>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88">
<rect width="88" height="88" rx="24" fill="#fff8ef"/>
${body}
</svg>
`;
}

function arrow(up) {
  const d = up ? "M44 18 L68 46 H54 V70 H34 V46 H20 Z" : "M44 70 L20 42 H34 V18 H54 V42 H68 Z";
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88">
<rect width="88" height="88" rx="24" fill="#fff3da"/>
<path d="${d}" fill="#7c6cf0" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
</svg>
`;
}

function dots(count) {
  const xs = count === 2 ? [30, 58] : [22, 44, 66];
  const circles = xs.map((x) => `<circle cx="${x}" cy="44" r="10" fill="#ff6b4a" stroke="${INK}" stroke-width="3"/>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88">
<rect width="88" height="88" rx="24" fill="#fff8ef"/>
${circles}
</svg>
`;
}

function drum() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88">
<rect width="88" height="88" rx="24" fill="#fff3da"/>
<ellipse cx="44" cy="34" rx="26" ry="10" fill="#f0b45a" stroke="${INK}" stroke-width="3"/>
<path d="M18 34 v24 c0 8 12 14 26 14 s26-6 26-14 V34" fill="#e07a4a" stroke="${INK}" stroke-width="3"/>
<ellipse cx="44" cy="34" rx="26" ry="10" fill="#ffd27a" stroke="${INK}" stroke-width="3"/>
<path d="M62 18 l16 8" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
</svg>
`;
}

function bell() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88">
<rect width="88" height="88" rx="24" fill="#fff3da"/>
<path d="M44 16 v6 M28 40 c0-14 8-22 16-22 s16 8 16 22 v10 l6 8 H22 l6-8 Z" fill="#ffc44d" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
<circle cx="44" cy="66" r="6" fill="#ff6b4a" stroke="${INK}" stroke-width="3"/>
</svg>
`;
}

function burst(big) {
  const r = big ? 26 : 10;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88">
<rect width="88" height="88" rx="24" fill="#fff8ef"/>
<circle cx="44" cy="44" r="${r}" fill="${big ? "#ff6b4a" : "#ffd27a"}" stroke="${INK}" stroke-width="3"/>
${big ? `<path d="M44 8 v10 M44 70 v10 M8 44 h10 M70 44 h10 M18 18 l8 8 M62 62 l8 8 M70 18 l-8 8 M26 62 l-8 8" stroke="#ffc44d" stroke-width="4" stroke-linecap="round"/>` : ""}
</svg>
`;
}

const letters = ["a", "b", "d", "e", "f", "m", "o", "p", "t", "n", "l"];
for (const letter of letters) writeArt(`letter-${letter}.svg`, card(letter, "#ff6b4a"));
writeArt("card-ba.svg", card("ba", "#4aa3ff"));
writeArt("card-ma.svg", card("ma", "#f06292"));
writeArt("vowel-a.svg", mouth("a"));
writeArt("vowel-o.svg", mouth("o"));
writeArt("vowel-e.svg", mouth("e"));
writeArt("tone-flat.svg", tone("flat"));
writeArt("tone-rise.svg", tone("rise"));
writeArt("tone-fall.svg", tone("fall"));
writeArt("tone-dip.svg", tone("dip"));
writeArt("mark-dot.svg", mark("dot"));
writeArt("mark-line.svg", mark("line"));
writeArt("mark-ring.svg", mark("ring"));
writeArt("arrow-up.svg", arrow(true));
writeArt("arrow-down.svg", arrow(false));
writeArt("dots-2.svg", dots(2));
writeArt("dots-3.svg", dots(3));
writeArt("drum.svg", drum());
writeArt("bell.svg", bell());
writeArt("loud.svg", burst(true));
writeArt("soft.svg", burst(false));

const covers = {
  "pinyin-01": () => cover("mia", "wave", [["dad", 168, 86, 0.55], ["apple", 230, 92, 0.45]]),
  "pinyin-02": () => cover("sprout", "idle", [["cat", 170, 90, 0.55], ["plane", 232, 84, 0.5]]),
  "pinyin-03": () => cover("mia", "happy", [["mouth", 190, 86, 0.8]]),
  "pinyin-04": () => cover("sprout", "wave", [["mom", 176, 88, 0.55], ["stop", 236, 90, 0.5]]),
  "pinyin-05": () => cover("mia", "idle", [["dad", 176, 88, 0.5], ["mom", 232, 88, 0.5]]),
  "pinyin-06": () => cover("sprout", "happy", [["cat", 168, 90, 0.48], ["plane", 230, 84, 0.46]]),
  "story-zh-01": () => cover("mia", "wave", [["hat", 196, 58, 0.7]]),
  "story-zh-02": () => cover("sprout", "idle", [["cat", 168, 92, 0.5], ["fish", 230, 96, 0.5]]),
  "story-zh-03": () => cover("mia", "bye", [["moon", 196, 58, 0.7], ["star", 240, 78, 0.45]]),
  "story-zh-04": () => cover("sprout", "happy", [["mom", 160, 90, 0.48], ["apple", 214, 78, 0.4], ["baby", 246, 98, 0.42]]),
  "story-en-01": () => cover("mia", "wave", [["ballR", 190, 86, 0.55], ["dog", 240, 96, 0.42]]),
  "story-en-02": () => cover("sprout", "idle", [["cat", 176, 90, 0.55], ["fish", 236, 98, 0.5]]),
  "story-en-03": () => cover("mia", "bye", [["moon", 188, 56, 0.7], ["star", 240, 80, 0.5]]),
  "art-01": () => cover("mia", "wave", [["swR", 160, 78, 0.5], ["swY", 200, 86, 0.5], ["swB", 240, 78, 0.5]]),
  "art-02": () => cover("sprout", "idle", [["sun", 176, 70, 0.7], ["water", 236, 96, 0.55]]),
  "art-03": () => cover("mia", "happy", [["circle", 200, 84, 0.55]]),
  "art-04": () => cover("sprout", "wave", [["triangle", 168, 78, 0.5], ["square", 214, 90, 0.5], ["circle", 252, 84, 0.45]]),
  "art-05": () => cover("mia", "happy", [["happy", 190, 86, 0.55], ["sad", 240, 90, 0.5]]),
  "art-06": () => cover("sprout", "wave", [["sun", 176, 72, 0.65], ["swG", 236, 90, 0.5]]),
  "music-01": () => cover("mia", "wave", [["bird", 176, 72, 0.5], ["fish", 236, 100, 0.5]]),
  "music-02": () => cover("sprout", "idle", [["plane", 176, 80, 0.5], ["moon", 236, 78, 0.55]]),
  "music-03": () => cover("mia", "happy", [["star", 200, 78, 0.7]]),
  "music-04": () => cover("sprout", "wave", [["star", 190, 76, 0.55]]),
  "music-05": () => cover("mia", "idle", [["n3", 186, 80, 0.6], ["n2", 236, 84, 0.55]]),
  "music-06": () => cover("sprout", "happy", [["bird", 170, 78, 0.5], ["dog", 232, 96, 0.48]]),
};

for (const [id, draw] of Object.entries(covers)) writeArt(`cover-${id}.svg`, draw());

const stories = {
  "story-zh-01-1": [{ who: "mia", pose: "wave", x: 100, y: 96, s: 0.8 }, { name: "hat", x: 190, y: 70, s: 0.7 }],
  "story-zh-01-2": [{ who: "mia", pose: "idle", x: 90, y: 100, s: 0.75 }, { name: "hat", x: 210, y: 42, s: 0.65 }],
  "story-zh-01-3": [{ who: "mia", pose: "idle", x: 80, y: 102, s: 0.72 }, { name: "hat", x: 200, y: 48, s: 0.6 }, { name: "mountain", x: 210, y: 100, s: 0.45 }],
  "story-zh-01-4": [{ who: "mia", pose: "happy", x: 110, y: 96, s: 0.82 }, { name: "hat", x: 190, y: 78, s: 0.65 }],
  "story-zh-02-1": [{ name: "cat", x: 100, y: 96, s: 0.7 }, { name: "fish", x: 190, y: 100, s: 0.65 }],
  "story-zh-02-2": [{ name: "cat", x: 80, y: 100, s: 0.65 }, { name: "fish", x: 210, y: 70, s: 0.6 }],
  "story-zh-02-3": [{ name: "cat", x: 130, y: 98, s: 0.75 }],
  "story-zh-02-4": [{ name: "cat", x: 100, y: 96, s: 0.7 }, { name: "fish", x: 190, y: 100, s: 0.7 }],
  "story-zh-03-1": [{ name: "moon", x: 190, y: 58, s: 0.8 }, { who: "mia", pose: "idle", x: 100, y: 102, s: 0.75 }],
  "story-zh-03-2": [{ who: "mia", pose: "bye", x: 110, y: 98, s: 0.8 }, { name: "moon", x: 210, y: 52, s: 0.7 }],
  "story-zh-03-3": [{ name: "moon", x: 150, y: 52, s: 0.65 }, { name: "star", x: 214, y: 70, s: 0.55 }, { who: "mia", pose: "idle", x: 90, y: 104, s: 0.7 }],
  "story-zh-04-1": [{ name: "mom", x: 110, y: 96, s: 0.6 }, { name: "apple", x: 180, y: 78, s: 0.4 }, { name: "apple", x: 214, y: 90, s: 0.4 }],
  "story-zh-04-2": [{ name: "mom", x: 90, y: 96, s: 0.55 }, { name: "baby", x: 180, y: 104, s: 0.5 }, { name: "apple", x: 220, y: 86, s: 0.4 }],
  "story-zh-04-3": [{ name: "mom", x: 90, y: 96, s: 0.55 }, { name: "baby", x: 170, y: 104, s: 0.5 }, { name: "apple", x: 214, y: 78, s: 0.36 }, { name: "apple", x: 240, y: 96, s: 0.36 }],
  "story-en-01-1": [{ who: "mia", pose: "wave", x: 100, y: 98, s: 0.8 }, { name: "ballR", x: 196, y: 100, s: 0.6 }],
  "story-en-01-2": [{ who: "mia", pose: "idle", x: 80, y: 102, s: 0.72 }, { name: "ballR", x: 220, y: 96, s: 0.55 }],
  "story-en-01-3": [{ name: "dog", x: 120, y: 100, s: 0.7 }, { name: "ballR", x: 200, y: 100, s: 0.5 }],
  "story-en-02-1": [{ name: "cat", x: 100, y: 98, s: 0.7 }, { name: "fish", x: 196, y: 102, s: 0.65 }],
  "story-en-02-2": [{ name: "fish", x: 200, y: 80, s: 0.65 }, { name: "cat", x: 90, y: 104, s: 0.6 }],
  "story-en-02-3": [{ name: "cat", x: 120, y: 98, s: 0.75 }, { name: "hi", x: 200, y: 70, s: 0.7 }],
  "story-en-03-1": [{ name: "moon", x: 170, y: 64, s: 0.85 }],
  "story-en-03-2": [{ who: "mia", pose: "bye", x: 120, y: 100, s: 0.8 }, { name: "moon", x: 210, y: 52, s: 0.65 }],
  "story-en-03-3": [{ name: "star", x: 180, y: 60, s: 0.7 }, { name: "moon", x: 120, y: 56, s: 0.55 }],
};
for (const [name, pieces] of Object.entries(stories)) writeArt(`${name}.svg`, scene(pieces));

const stickerTheme = {
  "pinyin-01": ["dad", "#f06292"],
  "pinyin-02": ["cat", "#ff8a5b"],
  "pinyin-03": ["mouth", "#ff6b8a"],
  "pinyin-04": ["mom", "#c9b6ff"],
  "pinyin-05": ["baby", "#ffb067"],
  "pinyin-06": ["plane", "#4aa3ff"],
  "story-zh-01": ["hat", "#ff5a5a"],
  "story-zh-02": ["fish", "#4aa3ff"],
  "story-zh-03": ["moon", "#7c6cf0"],
  "story-zh-04": ["apple", "#ff5a5a"],
  "story-en-01": ["ballR", "#ff5a5a"],
  "story-en-02": ["cat", "#ffb067"],
  "story-en-03": ["star", "#ffc44d"],
  "art-01": ["swR", "#ff5a5a"],
  "art-02": ["sun", "#ffc44d"],
  "art-03": ["circle", "#4aa3ff"],
  "art-04": ["triangle", "#ff6b4a"],
  "art-05": ["happy", "#ffc44d"],
  "art-06": ["swG", "#3dcb7a"],
  "music-01": ["bird", "#7c6cf0"],
  "music-02": ["plane", "#4aa3ff"],
  "music-03": ["star", "#ffc44d"],
  "music-04": ["star", "#f06292"],
  "music-05": ["n3", "#ff8a5b"],
  "music-06": ["dog", "#ffb067"],
};
for (const level of levels) {
  const [sprite, ring] = stickerTheme[level.id];
  writeArt(`sticker-${level.id}.svg`, sticker(kit[sprite](), ring));
  fs.writeFileSync(path.join(levelDir, `${level.id}.json`), `${JSON.stringify(level, null, 2)}\n`);
}

function patchAnimals(id, sounds) {
  const file = path.join(levelDir, `${id}.json`);
  const level = JSON.parse(fs.readFileSync(file, "utf8"));
  level.introSounds = ["/audio/animals/cat.mp3", "/audio/animals/dog.mp3", "/audio/animals/bird.mp3", "/audio/animals/fish.mp3"];
  for (const step of level.steps) {
    const animal = sounds[step.id];
    if (!animal) continue;
    step.soundAudio = `/audio/animals/${animal}.mp3`;
    step.soundOrder = "before";
  }
  if (id === "eng-starter-03") {
    const meow = level.steps.find((step) => step.id === "q4");
    if (meow) meow.promptSpeak = "Which animal?";
    level.assetsNote = "猫、狗、鸟、鱼是矢量插画。每题先播原创动物叫声，再读单词。";
  } else {
    level.assetsNote = "猫、狗、鸟、鱼是矢量插画。开场和题目会先播原创叫声，再读名字。";
  }
  fs.writeFileSync(file, `${JSON.stringify(level, null, 2)}\n`);
}

patchAnimals("eng-starter-03", { q1: "cat", q2: "dog", q3: "bird", q4: "cat", q5: "fish", "q-speak-b": "fish" });
patchAnimals("lang-starter-02", { q1: "cat", q2: "fish", q3: "cat", "q-speak-b": "cat", "q-speak-c": "cat" });

const catalogPath = path.join(root, "content/fixtures/catalog.json");
const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
if (!catalog.subjects.some((item) => item.id === "art")) {
  catalog.subjects.push({ id: "art", name: "艺术", tab: "艺术" });
}
const packIds = new Set(PACKS.map((pack) => pack.id));
catalog.packs = catalog.packs.filter((pack) => !packIds.has(pack.id)).concat(PACKS);
catalog.levels = catalog.levels.filter((level) => !packIds.has(level.packId));
for (const level of levels) {
  catalog.levels.push({
    id: level.id,
    packId: level.packId,
    order: level.order,
    title: level.title,
    goal: level.aDiff,
    vocab: level.vocab,
    rewardCopy: level.rewardCopy,
    types: [...new Set(level.steps.map((step) => step.type))],
    minutes: level.steps.some((step) => step.type === "page") ? 3 : 2,
    playable: true,
  });
}
for (const pack of PACKS) {
  const count = catalog.levels.filter((level) => level.packId === pack.id).length;
  if (count !== pack.levelCount) throw new Error(`${pack.id} 关卡数 ${count}，目录写的是 ${pack.levelCount}`);
}
fs.writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
console.log(`新关卡 ${levels.length}，目录课包 ${catalog.packs.length}，大纲 ${catalog.levels.length}`);
