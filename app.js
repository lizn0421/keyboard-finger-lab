(() => {
  "use strict";

  const STORAGE_KEY = "ten-finger-lab-v1";
  const emptyProgress = () => ({ completed: 0, bestWpm: 0, bestCpm: 0, errorCounts: {}, completedLessons: [] });
  const FINGER_INFO = {
    "left-pinky": { name: "左手小指", hint: "Q、A、Z 及左侧边键", color: "var(--lp)" },
    "left-ring": { name: "左手无名指", hint: "W、S、X", color: "var(--lr)" },
    "left-middle": { name: "左手中指", hint: "E、D、C", color: "var(--lm)" },
    "left-index": { name: "左手食指", hint: "F、G、R、T、V、B", color: "var(--li)" },
    "right-index": { name: "右手食指", hint: "H、J、Y、U、N、M", color: "var(--ri)" },
    "right-middle": { name: "右手中指", hint: "I、K、,", color: "var(--rm)" },
    "right-ring": { name: "右手无名指", hint: "O、L、.", color: "var(--rr)" },
    "right-pinky": { name: "右手小指", hint: "P、;、/ 及右侧边键", color: "var(--rp)" },
    thumbs: { name: "拇指", hint: "空格键", color: "var(--accent)" }
  };

  const FINGER_BY_CODE = {
    Backquote: "left-pinky", Digit1: "left-pinky", KeyQ: "left-pinky", KeyA: "left-pinky", KeyZ: "left-pinky",
    Digit2: "left-ring", KeyW: "left-ring", KeyS: "left-ring", KeyX: "left-ring",
    Digit3: "left-middle", KeyE: "left-middle", KeyD: "left-middle", KeyC: "left-middle",
    Digit4: "left-index", Digit5: "left-index", KeyR: "left-index", KeyT: "left-index", KeyF: "left-index", KeyG: "left-index", KeyV: "left-index", KeyB: "left-index",
    Digit6: "right-index", Digit7: "right-index", KeyY: "right-index", KeyU: "right-index", KeyH: "right-index", KeyJ: "right-index", KeyN: "right-index", KeyM: "right-index",
    Digit8: "right-middle", KeyI: "right-middle", KeyK: "right-middle", Comma: "right-middle",
    Digit9: "right-ring", KeyO: "right-ring", KeyL: "right-ring", Period: "right-ring",
    Digit0: "right-pinky", Minus: "right-pinky", Equal: "right-pinky", KeyP: "right-pinky", BracketLeft: "right-pinky", BracketRight: "right-pinky", Backslash: "right-pinky", Semicolon: "right-pinky", Quote: "right-pinky", Slash: "right-pinky",
    Space: "thumbs"
  };

  const CODE_BY_CHAR = {
    "`": "Backquote", "1": "Digit1", "2": "Digit2", "3": "Digit3", "4": "Digit4", "5": "Digit5", "6": "Digit6", "7": "Digit7", "8": "Digit8", "9": "Digit9", "0": "Digit0",
    "-": "Minus", "=": "Equal", "q": "KeyQ", "w": "KeyW", "e": "KeyE", "r": "KeyR", "t": "KeyT", "y": "KeyY", "u": "KeyU", "i": "KeyI", "o": "KeyO", "p": "KeyP",
    "[": "BracketLeft", "]": "BracketRight", "\\": "Backslash", "a": "KeyA", "s": "KeyS", "d": "KeyD", "f": "KeyF", "g": "KeyG", "h": "KeyH", "j": "KeyJ", "k": "KeyK", "l": "KeyL", ";": "Semicolon", "'": "Quote", "z": "KeyZ", "x": "KeyX", "c": "KeyC", "v": "KeyV", "b": "KeyB", "n": "KeyN", "m": "KeyM", ",": "Comma", ".": "Period", "/": "Slash", " ": "Space"
  };
  const SHIFTED_CODE_BY_CHAR = {
    "~": "Backquote", "!": "Digit1", "@": "Digit2", "#": "Digit3", "$": "Digit4", "%": "Digit5", "^": "Digit6", "&": "Digit7", "*": "Digit8", "(": "Digit9", ")": "Digit0",
    "_": "Minus", "+": "Equal", "{": "BracketLeft", "}": "BracketRight", "|": "Backslash", ":": "Semicolon", '"': "Quote", "<": "Comma", ">": "Period", "?": "Slash"
  };

  const DISPLAY_BY_CODE = Object.fromEntries(Object.entries(CODE_BY_CHAR).map(([character, code]) => [code, character === " " ? "Space" : character.toUpperCase()]));
  DISPLAY_BY_CODE.Backspace = "⌫";
  DISPLAY_BY_CODE.Tab = "Tab";
  DISPLAY_BY_CODE.CapsLock = "Caps";
  DISPLAY_BY_CODE.Enter = "Enter";
  DISPLAY_BY_CODE.ShiftLeft = "左 Shift";
  DISPLAY_BY_CODE.ShiftRight = "右 Shift";

  const BASE_LESSONS = [
    { id: "home", step: "第 1 课 · 建立基准", title: "F 和 J 定位", subtitle: "左右食指", description: "先让左右食指记住基准键。每次按完，手指回到 F / J。", text: "f j f j f j d k f j d k" },
    { id: "home-row", step: "第 2 课 · 横向移动", title: "主键区", subtitle: "ASDF · JKL;", description: "保持手腕悬空或轻放，不要整只手横着挪。", text: "a s d f j k l ; a s d f j k l ;" },
    { id: "left-hand", step: "第 3 课 · 左手路线", title: "左手四指", subtitle: "QWER · ASDF · ZXCV", description: "每个键都从基准位伸出去，再自然回位。", text: "q w e r a s d f z x c v f d s a" },
    { id: "right-hand", step: "第 4 课 · 右手路线", title: "右手四指", subtitle: "YUIO · HJKL · NM", description: "右食指负责 Y、U、H、J、N、M，别让右手整体漂移。", text: "y u i o h j k l n m j h k l" },
    { id: "reach", step: "第 5 课 · 上下排", title: "跨排移动", subtitle: "食指扩展", description: "以食指为轴练习 R、T、Y、U 与 V、B、N、M。", text: "r t f g v b y u h j n m r t y u" },
    { id: "phrase", step: "第 6 课 · 节奏句", title: "轻松连贯", subtitle: "完整短句", description: "先稳住正确率，速度会在节奏稳定后自然上来。", text: "fast hands find home row" },
    { id: "numbers", step: "第 7 课 · 数字行", title: "数字基础", subtitle: "1 到 0", description: "数字行要由对应手指直接够到，不要整只手上移。", text: "1234567890 0987654321 1357902468" },
    { id: "number-rhythm", step: "第 8 课 · 数字节奏", title: "数字与常用格式", subtitle: "日期 · 小数 · 地址", description: "把数字、连字符和句点连成稳定节奏。", text: "2026-09-23 0830 3.14159 192.168.1.1" },
    { id: "symbols-basic", step: "第 9 课 · 常用符号", title: "基础符号", subtitle: "[] \\ ; ' / , . - =", description: "先识别每个符号所在键位，再建立稳定的手指路线。", text: "[]\\;'/,.-= []\\;'/,.-=" },
    { id: "symbols-shift", step: "第 10 课 · Shift 组合", title: "上档符号", subtitle: "! @ # … ?", description: "主键由原手指按下，另一只手按住高亮的 Shift。", text: "!@#$%^&*()_+{}|:\"<>?" },
    { id: "mixed", step: "第 11 课 · 综合挑战", title: "数字符号混合", subtitle: "版本 · 标签 · 邮箱", description: "让数字、符号和字母在同一段节奏里衔接起来。", text: "v2.6.1 @keyboard #build_2026? 100% ready!" },
    { id: "english-article", step: "第 12 课 · 长文挑战", title: "英文长文挑战", subtitle: "约 300 键", long: true, description: "不用追求一口气打完，先用稳定的速度保持正确率。", text: "steady typing begins with relaxed shoulders and quiet hands. keep every finger close to its home key, look at the screen, and let accuracy lead speed. when a mistake appears, slow down for one breath, correct the next movement, and return to the rhythm. a long passage is not a sprint. it is a series of small, reliable decisions that gradually become automatic." },
    { id: "chinese-article", step: "第 13 课 · 长文挑战", title: "中文长文挑战", subtitle: "输入法 · 原创文章", mode: "ime", long: true, description: "使用你习惯的拼音或双拼输入法，逐字完成一段原创文章。", text: "在安静的清晨，先把双手轻放在键盘的基准位置。不要急着追求速度，先让每一次敲击都准确而均匀。屏幕上的文字像一条缓慢延伸的道路，眼睛看着前方，手指负责完成熟悉的动作。当一个词输入错误时，停下来确认，再继续向前。长期练习并不依赖一次很长的冲刺，而是依赖每天十分钟稳定的重复。真正可靠的速度，来自放松的肩膀、清楚的节奏和对错误的耐心修正。" }
  ];

  // Each stage introduces a new movement. Rotate phrase order between rounds
  // so practice reinforces the same fingers without looping one fixed string.
  const STAGE_PATTERNS = {
    home: [ ["ff jj", "fj jf", "f j f j", "jf fj"], ["fd jk", "df kj", "fj dk", "df jk"], ["fjdk kjdf", "ffj ddkk", "dfjk fjkd", "jfk dkj fjd"] ],
    "home-row": [ ["asdf jkl;", "fdsa ;lkj", "aa ss dd ff", "jj kk ll ;;"], ["aj sk dl f;", "as jk df l;", "fj dk sl a;", "fads j;kl"], ["sad flask", "ask dad", "all falls;", "a lad asks;", "jkl; asdf"] ],
    "left-hand": [ ["qa ws ed rf", "az sx dc fv", "qaz wsx edc", "rfv fvr"], ["qwer asdf", "zxcv fdsa", "qaz fdc wsx", "qf wa es rd"], ["red wax", "far sad", "a few faces", "were aware", "we race fast"] ],
    "right-hand": [ ["yj uh ij ok", "pl jm hn", "yhn ujm ik", "olp lpo"], ["yuio hjkl", "nm jk ui", "yujh ikol", "poli mn ju"], ["you join", "my opinion", "only him", "milk moon", "look up"] ],
    reach: [ ["fr ft gv gb", "jy ju hn hm", "rf vf tg bg", "yj nj uh mh"], ["rtfg vbgt", "yuhj nmju", "fvjt gbhn", "truy vmnb"], ["try turn", "run rhythm", "very hungry", "tiny trumpet", "bring my bag"] ],
    phrase: [ ["fast hands", "find home", "slow and steady", "rest then type"], ["keep your hands relaxed", "return to the home row", "look ahead and type calmly", "accuracy comes before speed"], ["small changes make a steady rhythm", "each finger follows its own path", "read the next word before you move", "practice patiently and keep going"] ],
    numbers: [ ["1122 3344", "5566 7788", "9900 0011", "12345 67890"], ["13579 24680", "10203 40506", "90807 60504", "121 343 565 787"], ["19028 37465", "60291 85347", "314159 265358", "20261004 08301945"] ],
    "number-rhythm": [ ["12 34 56 78", "2026-10-04", "08:30 19:45", "3.14 0.25"], ["192.168.1.1", "10.0.0.254", "2026-12-23 21:05", "128.50 1024.75"], ["order-2048: 39.95", "2027-01-06 07:35:20", "v3.14.159 100.00%", "192.168.10.128:8080"] ],
    "symbols-basic": [ ["[] []", ";; ''", ",. /-", "== \\ \\"], ["[a] [s] [d]", "a=b; c=d;", "one/two", "a,b.c-d"], ["[name='sam'];", "path=a/b/c;", "list=[1,2,3];", "x=0.25; y=-1;", "c:\\data\\logs"] ],
    "symbols-shift": [ ["!! @@ ##", "$$ %% ^^", "&& ** ()", "__ ++ {}"], ["!@ #$ %^", "&* () _+", "{} |: \"?", "<> ?: +_"], ["{a+b} != 0", "\"yes?\" 100%", "<x> & <y>", "#tag @user!", "a:b | c:d"] ],
    mixed: [ ["v2.6.1", "@keyboard", "#build_2026", "100% ready!"], ["user_01@mail.com", "score=98.5%;", "[id:2048]", "time=08:30:15"], ["if (x>0) {y=x+1;}", "total=$129.95; tax=6%;", "https://example.com/v3?id=42", "\"release_2026\" #ready!"] ]
  };
  const STAGE_NAMES = ["建立节奏", "交替组合", "连续挑战"];
  function expandPatterns(patterns, stage) {
    return Array.from({ length: stage + 3 }, (_, round) => {
      const ordered = patterns.map((_, index) => patterns[(index + round) % patterns.length]);
      return (round % 2 ? ordered.reverse() : ordered).join(" ");
    }).join(" ");
  }
  const LESSONS = BASE_LESSONS.map((lesson) => {
    let stages;
    if (STAGE_PATTERNS[lesson.id]) {
      stages = STAGE_PATTERNS[lesson.id].map(expandPatterns);
    } else if (lesson.mode === "ime") {
      stages = [lesson.text,
        "午后的阳光落在书桌上，窗外传来很轻的脚步声。我打开一份旧笔记，试着把零散的想法整理成完整的句子。开始时，每个字都需要仔细确认；慢慢地，手指找到了自己的节奏，眼睛也能提前看向下一个词。练习中最容易忽略的，并不是某个复杂的词语，而是简单动作之间的衔接。遇到不熟悉的标点，先看清它的位置，再从容输入。短暂的停顿并不会破坏进步，仓促的动作反而容易让错误连续发生。",
        "今天的任务是整理一次出行计划：早上八点半出发，先到公园散步，再去图书馆归还两本书。出门前，需要检查钥匙、雨伞和相机；回家后，还要记录当天的花费与见闻。这些看似普通的事情，写成文章以后，就包含了不同长度的词语、数字和标点。有人问：“练习多久才能变快？”我更愿意观察另一个变化——当注意力放在内容上时，双手是否仍然能够准确完成动作。完成最后一句话后，放松肩膀，回顾刚才最容易出错的地方，下一次再有针对性地练习。"];
    } else {
      stages = [lesson.text,
        "on a quiet afternoon, a traveler opened an old notebook beside the window. the first page held a simple plan: walk through the park, visit the library, and write about one small discovery. as the sentences grew longer, the hands had to connect familiar movements in unfamiliar orders. pause at the end of a thought, breathe easily, and begin the next line with the same calm attention. a comfortable rhythm can change without falling apart. the goal is to read ahead while each finger returns to a reliable starting point.",
        "the next task adds details: meet at 08:30, bring 2 notebooks, and record the total cost of $24.50. check the address twice; then send a short message to alex@example.com. is every item ready? use a checklist [keys, water, camera] and mark each step when it is done! words, numbers, and symbols now share the same passage, so the movement changes more often. accuracy should stay steady through these transitions. when the last line is complete, relax your hands and notice which combinations deserve a little more practice tomorrow."];
    }
    const separator = lesson.mode === "ime" ? "" : " ";
    const text = stages.join(separator);
    let offset = 0;
    const stageEnds = stages.map((stage, index) => {
      offset += [...stage].length + (index < stages.length - 1 ? separator.length : 0);
      return offset;
    });
    return { ...lesson, text, long: true, stageEnds,
      subtitle: `3 阶段 · ${[...text].length} ${lesson.mode === "ime" ? "字" : "键"}` };
  });

  const KEYBOARD_ROWS = [
    [ ["Backquote", "`", "", "~"], ["Digit1", "1", "", "!"], ["Digit2", "2", "", "@"], ["Digit3", "3", "", "#"], ["Digit4", "4", "", "$"], ["Digit5", "5", "", "%"], ["Digit6", "6", "", "^"], ["Digit7", "7", "", "&"], ["Digit8", "8", "", "*"], ["Digit9", "9", "", "("], ["Digit0", "0", "", ")"], ["Minus", "-", "", "_"], ["Equal", "=", "", "+"], ["Backspace", "⌫", "wide-2"] ],
    [ ["Tab", "Tab", "wide-1-5"], ["KeyQ", "Q"], ["KeyW", "W"], ["KeyE", "E"], ["KeyR", "R"], ["KeyT", "T"], ["KeyY", "Y"], ["KeyU", "U"], ["KeyI", "I"], ["KeyO", "O"], ["KeyP", "P"], ["BracketLeft", "[", "", "{"], ["BracketRight", "]", "", "}"], ["Backslash", "\\", "wide-1-5", "|"] ],
    [ ["CapsLock", "Caps", "wide-1-75"], ["KeyA", "A"], ["KeyS", "S"], ["KeyD", "D"], ["KeyF", "F"], ["KeyG", "G"], ["KeyH", "H"], ["KeyJ", "J"], ["KeyK", "K"], ["KeyL", "L"], ["Semicolon", ";", "", ":"], ["Quote", "'", "", '"'], ["Enter", "Enter", "wide-2-25"] ],
    [ ["ShiftLeft", "Shift", "wide-2-25"], ["KeyZ", "Z"], ["KeyX", "X"], ["KeyC", "C"], ["KeyV", "V"], ["KeyB", "B"], ["KeyN", "N"], ["KeyM", "M"], ["Comma", ",", "", "<"], ["Period", ".", "", ">"], ["Slash", "/", "", "?"], ["ShiftRight", "Shift", "wide-2-75"] ],
    [ ["Space", "Space", "space-key"] ]
  ];

  const $ = (id) => document.getElementById(id);
  const el = {
    lessonList: $("lesson-list"), lessonCount: $("lesson-count"), lessonKicker: $("lesson-kicker"), lessonTitle: $("lesson-title"), lessonDescription: $("lesson-description"),
    state: $("session-state"), fingerDot: $("finger-dot"), fingerName: $("finger-name"), fingerHint: $("finger-hint"), nextKey: $("next-key-label"), target: $("target-line"), feedback: $("feedback"), notice: $("notice-text"), announcement: $("practice-announcement"),
    start: $("start-button"), restart: $("restart-button"), next: $("next-button"), keyboard: $("keyboard"), accuracy: $("accuracy-value"), speed: $("speed-value"), mistakes: $("mistakes-value"),
    progress: $("progress-value"), progressBar: $("progress-bar"), completed: $("completed-value"), bestSpeed: $("best-speed-value"), weakKeys: $("weak-keys-value"),
    weakButton: $("weak-keys-button"), blindToggle: $("blind-toggle"), resetProgress: $("reset-progress"), imePractice: $("ime-practice"), imeInput: $("ime-input"), imeProgressHint: $("ime-progress-hint"), imeInputCount: $("ime-input-count")
  };
  const lessonDialog = $("lesson-dialog");
  const courseContent = $("course-content");
  const statsDialog = $("stats-dialog");
  const compactLayout = window.matchMedia("(max-width: 820px)");
  const lessonButtons = new Map();
  const flatStage = $("flat-stage");
  const threeStage = $("three-stage");
  const viewToggle = $("view-toggle");
  let scene3d;
  let using3d = false;

  let progress = loadProgress();
  let currentLesson = LESSONS[0];
  let sequence = [];
  let cursor = 0;
  let active = false;
  let startedAt = 0;
  let finishedAt = 0;
  let correct = 0;
  let mistakes = 0;
  let imeComposing = false;
  let lastImeValue = "";
  let targetChars = [];
  let renderedCursor = 0;
  const keyFlashTimers = new Map();

  function loadProgress() {
    try { return { ...emptyProgress(), ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") }; }
    catch { return emptyProgress(); }
  }
  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); }
    catch { el.notice.textContent = "此浏览器当前无法保存练习记录。"; }
  }
  function isImeLesson() { return currentLesson.mode === "ime"; }
  function formatKey(code) { return DISPLAY_BY_CODE[code] || code.replace(/^Key|^Digit/, ""); }
  function formatExpected(item) {
    const label = item.char === " " ? "空格" : formatKey(item.code);
    return item.requiresShift ? `Shift + ${label}` : label;
  }
  function sequenceFromText(text) {
    return [...text.toLowerCase()]
      .map((char) => {
        const code = CODE_BY_CHAR[char] || SHIFTED_CODE_BY_CHAR[char];
        return code ? { char, code, requiresShift: Boolean(SHIFTED_CODE_BY_CHAR[char]) } : null;
      })
      .filter(Boolean);
  }
  function getAccuracy() { const attempts = correct + mistakes; return attempts ? Math.round((correct / attempts) * 100) : 0; }
  function getSpeed() {
    if (!startedAt || !correct) return 0;
    const minutes = Math.max(((finishedAt || Date.now()) - startedAt) / 60000, 1 / 600);
    return Math.round(correct / (isImeLesson() ? minutes : 5 * minutes));
  }
  function formatSpeed(speed) { return isImeLesson() ? `${speed} 字/分` : `${speed} WPM`; }
  function getWeakCodes() { return Object.entries(progress.errorCounts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([code]) => code); }
  function getShiftCode(code) { return (FINGER_BY_CODE[code] || "").startsWith("left") ? "ShiftRight" : "ShiftLeft"; }
  const HANDS = [
    { side: "left", direction: 1, home: ["KeyA", "KeyS", "KeyD", "KeyF"] },
    { side: "right", direction: -1, home: ["Semicolon", "KeyL", "KeyK", "KeyJ"] }
  ];
  const FINGER_ORDER = ["pinky", "ring", "middle", "index", "thumb"];
  let keyboardGeometry;
  let pressedHandItem;
  let handPressTimer;

  function measureKeyboard() {
    const bounds = flatStage.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const keys = {};
    el.keyboard.querySelectorAll(".key").forEach((key) => {
      const box = key.getBoundingClientRect();
      keys[key.dataset.code] = {
        x: box.left + box.width / 2 - bounds.left,
        y: box.top + box.height / 2 - bounds.top
      };
    });
    keyboardGeometry = {
      keys,
      pitch: keys.KeyD.x - keys.KeyS.x,
      row: keys.KeyF.y - keys.KeyR.y,
      height: bounds.height
    };
    $("hand-guide").setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
    if (!isImeLesson()) updateHands(sequence[cursor]);
  }

  function handTargets(item) {
    if (!item) return {};
    const finger = FINGER_BY_CODE[item.code];
    const targets = { [finger === "thumbs" ? "left-thumb" : finger]: item.code };
    if (item.requiresShift) {
      const shift = getShiftCode(item.code);
      targets[shift === "ShiftLeft" ? "left-pinky" : "right-pinky"] = shift;
    }
    return targets;
  }

  function drawHand({ side, direction, home }, targets, contacts) {
    const { keys, pitch, row, height } = keyboardGeometry;
    const outer = keys[home[0]];
    const inner = keys[home[3]];
    const center = (outer.x + inner.x) / 2;
    const palmX = (offset) => center + offset * pitch * direction;
    const knuckles = outer.y + row * .84;
    const wrist = height - 3;
    const palm = `M ${palmX(-1.48)} ${knuckles - row * .14}
      Q ${center} ${knuckles - row * .63} ${palmX(1.48)} ${knuckles - row * .06}
      C ${palmX(2.07)} ${knuckles + row * .35} ${palmX(1.52)} ${wrist - row * .65} ${palmX(.78)} ${wrist - row * .26}
      Q ${palmX(.58)} ${wrist} ${palmX(.32)} ${wrist}
      L ${palmX(-.82)} ${wrist}
      Q ${palmX(-1.04)} ${wrist} ${palmX(-1.04)} ${wrist - row * .23}
      C ${palmX(-1.11)} ${wrist - row * .65} ${palmX(-1.88)} ${knuckles + row * .65} ${palmX(-1.48)} ${knuckles - row * .14} Z`;
    const fingers = FINGER_ORDER.map((name, index) => {
      const id = `${side}-${name}`;
      const thumb = name === "thumb";
      const code = contacts[id] || targets[id];
      const contact = Boolean(contacts[id]);
      const base = thumb
        ? { x: inner.x + direction * pitch * .21, y: knuckles + row * .58 }
        : { x: center + (keys[home[index]].x - center) * .85, y: knuckles + row * .05 };
      const rest = thumb
        ? { x: inner.x + direction * pitch * .95, y: keys.Space.y }
        : keys[home[index]];
      const destination = code && code !== "Space" ? keys[code] : rest;
      const shiftInset = code === "ShiftLeft" || code === "ShiftRight" ? direction * pitch * .6 : 0;
      const tip = { x: destination.x + shiftInset, y: destination.y - row * (contact ? .11 : .21) };
      const width = Math.min(row, pitch) * (thumb ? .44 : .47);
      const curve = `M ${base.x} ${base.y}
        Q ${base.x + (tip.x - base.x) * .24} ${tip.y + (base.y - tip.y) * .46} ${tip.x} ${tip.y}`;
      const color = thumb ? "var(--accent)" : FINGER_INFO[id].color;
      return `<g class="hand-finger${code ? " reaching" : ""}${contact ? " contacting" : ""}" data-hand-finger="${id}" data-key="${code || ""}" style="--hand-color:${color};--finger-width:${width}px">
        <path class="finger-outline" d="${curve}"/><path class="finger-body" d="${curve}"/>
        <ellipse class="hand-tip" cx="${tip.x}" cy="${tip.y}" rx="${width * .31}" ry="${width * .23}"/>
      </g>`;
    }).join("");
    return `<g class="typing-hand" data-hand="${side}">
      <path class="hand-palm" d="${palm}"/>
      <path class="hand-crease" d="M ${palmX(-1.02)} ${knuckles + row * .38} Q ${center} ${knuckles + row * .17} ${palmX(.81)} ${knuckles + row * .56}"/>
      ${fingers}
    </g>`;
  }

  function updateHands(item) {
    const targets = handTargets(item);
    const contacts = handTargets(pressedHandItem);
    const finger = item && FINGER_INFO[FINGER_BY_CODE[item.code]];
    const description = finger
      ? `${finger.name}移向${formatExpected(item)}${item.requiresShift ? "，另一只手小指按 Shift" : ""}`
      : "双手回到键盘基准位";
    if (using3d) {
      scene3d.setPose(targets, contacts);
      threeStage.setAttribute("aria-label", description);
    } else if (keyboardGeometry) {
      $("hand-shapes").innerHTML = HANDS.map((hand) => drawHand(hand, targets, contacts)).join("");
      $("hand-guide").setAttribute("aria-label", description);
    }
  }

  function syncSceneVisibility() {
    scene3d?.setVisible(using3d && !isImeLesson() && !el.blindToggle.checked);
  }

  function setView(show3d) {
    using3d = show3d;
    threeStage.hidden = !show3d;
    flatStage.hidden = show3d;
    viewToggle.textContent = show3d ? "平面视图" : "立体视图";
    syncSceneVisibility();
    if (!isImeLesson()) updateHands(sequence[cursor]);
  }

  async function loadScene() {
    try {
      const { createKeyboardScene } = await import("./keyboard-scene.js?v=3d-1");
      scene3d = await createKeyboardScene(threeStage, KEYBOARD_ROWS, {
        onContextLost() {
          setView(false);
        }
      });
      viewToggle.hidden = false;
      setView(true);
    } catch {
      // The practice and its flat diagram remain available without WebGL2 or model assets.
    }
  }

  function showHandPress(item) {
    pressedHandItem = item;
    window.clearTimeout(handPressTimer);
    handPressTimer = window.setTimeout(() => {
      pressedHandItem = null;
      if (!isImeLesson()) updateHands(sequence[cursor]);
    }, 140);
  }

  function renderKeyboard() {
    el.keyboard.innerHTML = "";
    KEYBOARD_ROWS.forEach((row) => {
      const rowEl = document.createElement("div");
      rowEl.className = "key-row";
      row.forEach(([code, label, size, shiftLabel]) => {
        const key = document.createElement("div");
        key.className = `key ${size || ""} ${code === "KeyF" || code === "KeyJ" ? "home-key" : ""}`;
        key.dataset.code = code;
        key.dataset.finger = FINGER_BY_CODE[code] || "";
        const main = document.createElement("span");
        main.className = "key-main";
        main.textContent = label;
        key.appendChild(main);
        if (shiftLabel) {
          const shifted = document.createElement("span");
          shifted.className = "key-shift-label";
          shifted.textContent = shiftLabel;
          key.appendChild(shifted);
        }
        rowEl.appendChild(key);
      });
      el.keyboard.appendChild(rowEl);
    });
  }

  function renderLessonDirectory() {
    const groups = [
      { title: "键位基础", start: 0, end: 6 },
      { title: "数字与符号", start: 6, end: 11 },
      { title: "长文挑战", start: 11, end: LESSONS.length }
    ];
    groups.forEach(({ title, start, end }) => {
      const section = document.createElement("section");
      section.className = "lesson-group";
      const heading = document.createElement("h3");
      heading.textContent = title;
      section.appendChild(heading);
      LESSONS.slice(start, end).forEach((lesson, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "lesson-item";
        button.title = lesson.subtitle;
        button.innerHTML = `<span class="lesson-number" aria-hidden="true">${String(start + index + 1).padStart(2, "0")}</span><span>${lesson.title}</span><span class="lesson-check" aria-hidden="true"></span>`;
        button.addEventListener("click", () => selectLesson(lesson));
        lessonButtons.set(lesson.id, button);
        section.appendChild(button);
      });
      el.lessonList.appendChild(section);
    });
  }

  function renderLessons() {
    let completed = 0;
    LESSONS.forEach((lesson) => {
      const button = lessonButtons.get(lesson.id);
      const done = progress.completedLessons.includes(lesson.id);
      if (done) completed += 1;
      button.setAttribute("aria-current", String(lesson.id === currentLesson.id));
      button.setAttribute("aria-label", `${lesson.title}${done ? "，已完成" : ""}`);
      button.lastElementChild.textContent = done ? "✓" : "";
    });
    el.lessonCount.textContent = `已完成 ${completed} / ${LESSONS.length} 课`;
  }

  function renderHistory() {
    const weak = getWeakCodes();
    const speeds = [progress.bestWpm ? `${progress.bestWpm} WPM` : "", progress.bestCpm ? `${progress.bestCpm} 字/分` : ""].filter(Boolean);
    el.completed.textContent = `${progress.completed} 次`;
    el.bestSpeed.textContent = speeds.join(" · ") || "—";
    el.weakKeys.textContent = weak.length ? weak.map(formatKey).join(" · ") : "暂无";
    el.weakButton.disabled = !weak.length;
  }

  function buildTarget() {
    const fragment = document.createDocumentFragment();
    targetChars = sequence.map((item) => {
      const char = isImeLesson() ? item : item.char;
      const span = document.createElement("span");
      span.className = char === " " ? "target-char space pending" : "target-char pending";
      span.textContent = char;
      fragment.appendChild(span);
      return span;
    });
    el.target.replaceChildren(fragment);
    el.target.scrollTop = 0;
    renderedCursor = 0;
  }

  function renderTarget() {
    const last = Math.min(Math.max(cursor, renderedCursor), targetChars.length - 1);
    for (let index = Math.min(cursor, renderedCursor); index <= last; index += 1) {
      const classes = targetChars[index].classList;
      classes.toggle("correct", index < cursor);
      classes.toggle("current", index === cursor);
      classes.toggle("pending", index > cursor);
    }
    renderedCursor = cursor;
  }

  function followTargetProgress(force = false) {
    const focus = el.target.querySelector(".target-char.current") || (cursor ? el.target.lastElementChild : null);
    if (!focus) {
      if (force) el.target.scrollTo({ top: 0, behavior: "auto" });
      return;
    }
    const targetBox = el.target.getBoundingClientRect();
    const focusBox = focus.getBoundingClientRect();
    const focusTop = focusBox.top - targetBox.top + el.target.scrollTop;
    const focusBottom = focusTop + focusBox.height;
    const safeGap = Math.max(18, Math.round(el.target.clientHeight * .2));
    const viewportTop = el.target.scrollTop;
    const viewportBottom = viewportTop + el.target.clientHeight;
    const outOfView = focusTop < viewportTop + safeGap || focusBottom > viewportBottom - safeGap;
    if (!force && !outOfView) return;
    const nextTop = Math.max(0, focusTop - (el.target.clientHeight - focusBox.height) / 2);
    el.target.scrollTop = nextTop;
  }

  function setState(label, state) {
    el.state.textContent = label;
    el.state.dataset.state = state;
  }
  function setFeedback(message, tone = "neutral", announce = true) {
    el.feedback.textContent = message;
    el.feedback.dataset.tone = tone;
    if (announce) el.announcement.textContent = message;
  }
  function clearKeyboardTargets() { document.querySelectorAll(".key.target").forEach((node) => node.classList.remove("target")); }

  function updateFocus() {
    clearKeyboardTargets();
    const item = sequence[cursor];
    updateHands(item);
    if (!item) {
      el.nextKey.textContent = "✓";
      el.fingerName.textContent = "本轮完成";
      el.fingerName.removeAttribute("title");
      el.fingerHint.textContent = "双手回到基准位。";
      return;
    }
    const finger = FINGER_INFO[FINGER_BY_CODE[item.code]] || FINGER_INFO["left-index"];
    const shiftCode = item.requiresShift ? getShiftCode(item.code) : "";
    el.nextKey.textContent = formatExpected(item);
    el.fingerName.textContent = finger.name;
    el.fingerName.title = finger.hint;
    el.fingerHint.textContent = item.requiresShift ? `另一只手用小指按住${formatKey(shiftCode)}` : "F / J 是食指回位键";
    el.fingerDot.style.background = finger.color;
    const key = document.querySelector(`.key[data-code="${item.code}"]`);
    if (key) key.classList.add("target");
    if (shiftCode) document.querySelector(`.key[data-code="${shiftCode}"]`)?.classList.add("target");
  }

  function updateImeProgress() {
    const total = [...currentLesson.text].length;
    el.imeInputCount.textContent = `${cursor} / ${total}`;
    if (finishedAt) el.imeProgressHint.textContent = "文章已完成。";
    else if (!active) el.imeProgressHint.textContent = "开始练习后，可用中文输入法跟打。";
    else el.imeProgressHint.textContent = `已核对 ${cursor} 个字，保持自然节奏。`;
  }

  function updateSessionStats() {
    const pct = sequence.length ? Math.floor((cursor / sequence.length) * 100) : 0;
    el.accuracy.textContent = correct + mistakes ? `${getAccuracy()}%` : "—";
    el.speed.textContent = startedAt && correct ? formatSpeed(getSpeed()) : "—";
    el.mistakes.textContent = String(mistakes);
    el.progress.textContent = `${pct}%`;
    el.progressBar.style.width = `${pct}%`;
    el.progressBar.parentElement.setAttribute("aria-valuenow", String(pct));
  }

  function renderPractice(followTarget = false) {
    if (currentLesson.stageEnds) {
      const currentStage = currentLesson.stageEnds.findIndex((end) => cursor < end);
      const stage = currentStage < 0 ? STAGE_NAMES.length - 1 : currentStage;
      const [lessonNumber] = currentLesson.step.split(" · ");
      el.lessonKicker.textContent = `${lessonNumber} · 阶段 ${stage + 1} / ${STAGE_NAMES.length} · ${STAGE_NAMES[stage]}`;
    }
    renderTarget();
    if (isImeLesson()) updateImeProgress();
    else updateFocus();
    updateSessionStats();
    if (active || followTarget) {
      window.requestAnimationFrame(() => followTargetProgress(followTarget));
    }
  }

  function updateLessonModeUi() {
    const ime = isImeLesson();
    document.body.classList.toggle("ime-mode", ime);
    el.imePractice.hidden = !ime;
    syncSceneVisibility();
    el.notice.textContent = ime
      ? "中文课程支持拼音、双拼等输入法，按提交后的文字校验。"
      : "请使用实体 QWERTY 键盘。指法图提供建议，页面会校验按键。";
  }

  function selectLesson(lesson) {
    const fromDialog = lessonDialog.open;
    if (fromDialog) lessonDialog.close();
    currentLesson = lesson;
    sequence = isImeLesson() ? [...lesson.text] : sequenceFromText(lesson.text);
    updateLessonModeUi();
    el.lessonKicker.textContent = lesson.step;
    el.lessonTitle.textContent = lesson.title;
    el.lessonDescription.textContent = lesson.description.replaceAll("F / J", "F\u00a0/\u00a0J");
    buildTarget();
    resetPractice(isImeLesson() ? "开始后，在输入框里跟打文章。" : "开始后，用实体键盘跟打。");
    renderLessons();
    if (fromDialog) $("practice").focus();
  }

  function startPractice() {
    if (active) return;
    if (finishedAt) resetPractice("");
    active = true;
    startedAt = Date.now();
    el.start.textContent = "练习中…";
    el.start.disabled = true;
    setState("正在练习", "active");
    if (isImeLesson()) {
      el.imeInput.disabled = false;
      el.imeInput.focus();
      setFeedback("用中文输入法跟打，发现错字时先改正。");
    } else {
      el.target.focus({ preventScroll: true });
      setFeedback("用提示中的手指按下当前键。");
    }
    renderPractice(true);
  }

  function resetPractice(message) {
    cursor = 0; active = false; startedAt = 0; finishedAt = 0; correct = 0; mistakes = 0;
    imeComposing = false; lastImeValue = "";
    el.imeInput.value = "";
    el.imeInput.disabled = true;
    el.start.disabled = false;
    el.start.textContent = "开始练习";
    setState("准备开始", "ready");
    setFeedback(message);
    el.target.scrollTop = 0;
    window.clearTimeout(handPressTimer);
    pressedHandItem = null;
    renderPractice();
  }

  function completePractice() {
    active = false;
    finishedAt = Date.now();
    const speed = getSpeed();
    const accuracy = getAccuracy();
    progress.completed += 1;
    if (isImeLesson()) progress.bestCpm = Math.max(progress.bestCpm || 0, speed);
    else progress.bestWpm = Math.max(progress.bestWpm || 0, speed);
    if (!progress.completedLessons.includes(currentLesson.id)) progress.completedLessons.push(currentLesson.id);
    saveProgress();
    el.start.disabled = false;
    el.start.textContent = "再练一次";
    if (isImeLesson()) {
      el.start.focus({ preventScroll: true });
      el.imeInput.disabled = true;
    }
    setState("本轮完成", "complete");
    setFeedback(`正确率 ${accuracy}%，速度 ${formatSpeed(speed)}。${accuracy >= 96 ? "可以进入下一课。" : "可以重练一轮，先把正确率练到 96%。"}`, "success");
    renderLessons(); renderHistory(); renderPractice(true);
  }

  function flashKey(code, kind) {
    if (using3d) scene3d.flash(code, kind === "key-correct");
    const key = document.querySelector(`.key[data-code="${code}"]`);
    if (!key) return;
    window.clearTimeout(keyFlashTimers.get(code));
    key.classList.remove("key-correct", "key-wrong");
    key.classList.add(kind);
    const timer = window.setTimeout(() => {
      key.classList.remove(kind);
      if (keyFlashTimers.get(code) === timer) keyFlashTimers.delete(code);
    }, 220);
    keyFlashTimers.set(code, timer);
  }

  function handleKeydown(event) {
    if (lessonDialog.open || statsDialog.open || isImeLesson() || !active || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest("button, a, input, textarea, select")) return;
    const expected = sequence[cursor];
    if (!expected) return;
    if (event.code === "Backspace") {
      event.preventDefault();
      setFeedback("本练习会立即标出错误，不需要退格；重新按亮起的键即可。", "neutral");
      return;
    }
    if (!FINGER_BY_CODE[event.code]) return;
    event.preventDefault();
    if (event.repeat) return;
    const shiftMatches = Boolean(event.shiftKey) === Boolean(expected.requiresShift);
    if (event.code === expected.code && shiftMatches) {
      correct += 1;
      cursor += 1;
      flashKey(event.code, "key-correct");
      showHandPress(expected);
      if (cursor === sequence.length) { completePractice(); return; }
      setFeedback("保持节奏，接着按下一键。", "success", false);
    } else {
      mistakes += 1;
      progress.errorCounts[event.code] = (progress.errorCounts[event.code] || 0) + 1;
      saveProgress();
      flashKey(event.code, "key-wrong");
      if (event.code === expected.code) {
        setFeedback(expected.requiresShift ? `这个符号需要按住 Shift：${formatExpected(expected)}。` : `这一键不需要 Shift：${formatExpected(expected)}。`, "error");
      } else {
        setFeedback(`这次按成了 ${event.shiftKey ? "Shift + " : ""}${formatKey(event.code)}。下一键仍是 ${formatExpected(expected)}，放慢一点。`, "error");
      }
      renderHistory();
    }
    renderPractice();
  }

  function getImeMatchLength(typed, expected) {
    const typedChars = [...typed];
    const expectedChars = [...expected];
    let matched = 0;
    while (matched < typedChars.length && matched < expectedChars.length && typedChars[matched] === expectedChars[matched]) matched += 1;
    return { matched, typedChars, expectedChars };
  }

  function handleImeInput() {
    if (!active || !isImeLesson() || imeComposing) return;
    const { matched, typedChars, expectedChars } = getImeMatchLength(el.imeInput.value, currentLesson.text);
    const previousChars = [...lastImeValue];
    let unchanged = 0;
    while (unchanged < typedChars.length && typedChars[unchanged] === previousChars[unchanged]) unchanged += 1;
    if (matched < typedChars.length) {
      if (unchanged < typedChars.length) mistakes += typedChars.length - Math.max(matched, unchanged);
      const message = matched === expectedChars.length
        ? "正文已输入完，请删掉末尾多输入的文字。"
        : `第 ${matched + 1} 个字应为「${expectedChars[matched]}」，请修改后继续。`;
      setFeedback(message, "error", unchanged < typedChars.length);
    } else if (matched > cursor) {
      setFeedback("保持节奏，接着输入。", "success", false);
    }
    cursor = matched;
    correct = matched;
    lastImeValue = el.imeInput.value;
    renderPractice();
    if (matched === expectedChars.length && typedChars.length === expectedChars.length) completePractice();
  }

  function startWeakKeyPractice() {
    const weak = getWeakCodes();
    if (!weak.length) {
      setFeedback("还没有错误记录。先完成一轮英文键位练习，系统会把容易按错的键收集起来。", "neutral");
      return;
    }
    const chars = weak.map((code) => (DISPLAY_BY_CODE[code] === "Space" ? " " : DISPLAY_BY_CODE[code].toLowerCase()));
    const expanded = chars.flatMap((char) => [char, "f", char, "j", char]).join(" ");
    const lesson = { id: "weak-keys", step: "针对练习 · 自动生成", title: "按错键复训", subtitle: weak.map(formatKey).join(" · "), description: "把常错键和 F / J 基准键交替练习。每次够到目标键后，都回到基准位。", text: expanded };
    selectLesson(lesson);
    setFeedback("已按你的错误记录生成一轮复训。", "success");
  }

  function nextLesson() {
    const index = LESSONS.findIndex((lesson) => lesson.id === currentLesson.id);
    selectLesson(LESSONS[(index + 1 + LESSONS.length) % LESSONS.length]);
  }

  function toggleBlindMode() {
    document.body.classList.toggle("blind-mode", el.blindToggle.checked);
    syncSceneVisibility();
  }

  function syncCourseLocation() {
    if (compactLayout.matches) {
      lessonDialog.appendChild(courseContent);
    } else {
      if (lessonDialog.open) lessonDialog.close();
      $("course-sidebar").appendChild(courseContent);
    }
  }

  function restorePracticeFocus() {
    if (active) (isImeLesson() ? el.imeInput : el.target).focus({ preventScroll: true });
  }

  function resetAllProgress() {
    if (!window.confirm("确定清除累计完成次数、速度和错键记录吗？")) return;
    progress = emptyProgress();
    saveProgress();
    renderLessons(); renderHistory();
    setFeedback("累计进度已清除；当前这一轮练习仍可继续。", "neutral");
  }

  el.start.addEventListener("click", startPractice);
  $("choose-lesson").addEventListener("click", () => {
    lessonDialog.showModal();
    const currentButton = lessonButtons.get(currentLesson.id);
    if (currentButton) currentButton.focus();
  });
  $("close-lessons").addEventListener("click", () => lessonDialog.close());
  lessonDialog.addEventListener("close", restorePracticeFocus);
  $("show-stats").addEventListener("click", () => statsDialog.showModal());
  $("close-stats").addEventListener("click", () => statsDialog.close());
  statsDialog.addEventListener("close", restorePracticeFocus);
  viewToggle.addEventListener("click", () => {
    setView(!using3d);
    restorePracticeFocus();
  });
  compactLayout.addEventListener("change", syncCourseLocation);
  el.restart.addEventListener("click", () => resetPractice("本轮已重置，点击「开始练习」再来一轮。"));
  el.next.addEventListener("click", nextLesson);
  el.weakButton.addEventListener("click", startWeakKeyPractice);
  el.blindToggle.addEventListener("change", toggleBlindMode);
  el.blindToggle.addEventListener("click", (event) => {
    if (event.detail && active && !isImeLesson()) el.target.focus({ preventScroll: true });
  });
  el.resetProgress.addEventListener("click", resetAllProgress);
  el.imeInput.addEventListener("compositionstart", () => { imeComposing = true; });
  el.imeInput.addEventListener("compositionend", () => {
    imeComposing = false;
    window.setTimeout(handleImeInput, 0);
  });
  el.imeInput.addEventListener("input", handleImeInput);
  el.imeInput.addEventListener("paste", (event) => {
    if (!isImeLesson()) return;
    event.preventDefault();
    setFeedback("长文挑战不支持粘贴，请逐字输入。", "error");
  });
  document.addEventListener("keydown", handleKeydown);

  renderKeyboard();
  new ResizeObserver(measureKeyboard).observe(flatStage);
  renderLessonDirectory();
  syncCourseLocation();
  renderHistory();
  selectLesson(LESSONS[0]);
  loadScene();
})();
