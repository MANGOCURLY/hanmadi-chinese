"use client";
import { createRoot } from "react-dom/client";
import "./style.css";
import { clips } from "./clips";
import React, { useEffect, useState, useRef } from "react";
import {
  BookOpen,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  CloudCheck,
  CloudOff,
  Headphones,
  House,
  Lightbulb,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Star,
  Volume2,
  X,
  MessagesSquare,
  Clipboard,
  RotateCcw,
  BookMarked,
  Mic,
  PenLine,
  Target,
} from "lucide-react";
import { first, deck, topics, type Card } from "./cards";
const day = 86400000;
const tabs = ["오늘의 학습", "표현장", "복습", "학습 기록"];
const icons = [House, BookOpen, RotateCcw, ChartNoAxesColumn];
const skills = ["읽기", "회상", "듣기", "병음", "대화"];
const labels: any = {
  situation: "상황 응용 · 자가 확인",
  practice: "배운 직후 확인",
  solo: "스스로 성공",
  delayed: "지연 회상 성공",
  retry: "다시 연습",
  hint: "단서 후 성공",
  skip: "건너뜀",
};
const date = (n: number) => new Date(n).toLocaleDateString("sv-SE");
const dueAt = (g: any) =>
  g.at + day * (g.result === "solo" ? 3 : g.result === "delayed" ? 7 : 2);
let sound: HTMLAudioElement | undefined;
function speak(
  zh: string,
  err: (s: string) => void,
  slow = false,
  started?: () => void,
) {
  sound?.pause();
  const tts = window.speechSynthesis;
  tts?.cancel();
  const card = first.find((x) => x.zh === zh);
  const fallback = () => {
    if (!card)
      return err("중국어 음성이 없는 기기입니다. 읽기로 연습해 주세요.");
    const a = (sound = new Audio(clips[card.id]));
    a.playbackRate = slow ? 0.78 : 1;
    a.onplaying = () => started?.();
    a.play().catch(() => {
      if (sound === a)
        err("소리가 나지 않으면 글자 보기에서 발음 설명을 확인하세요.");
    });
  };
  const v = tts
    ?.getVoices()
    .find((v) => /^zh[-_](cn|hans)|^cmn/i.test(v.lang) && v.localService);
  if (!v && card) return fallback();
  if (!tts) return fallback();
  const u = new SpeechSynthesisUtterance(zh);
  u.lang = "zh-CN";
  u.rate = slow ? 0.63 : 0.87;
  if (v) u.voice = v;
  u.onstart = () => started?.();
  u.onerror = (e) => {
    if (!["interrupted", "canceled"].includes(e.error)) fallback();
  };
  tts.speak(u);
}
export default function Page() {
  const [tab, T] = useState(0),
    [events, E] = useState<any[]>([]),
    [status, S] = useState("불러오는 중"),
    [modal, M] = useState(""),
    [msg, N] = useState(""),
    [query, Q] = useState(""),
    [filter, F] = useState("전체"),
    [topic, P] = useState("전체"),
    [skill, K] = useState("읽기"),
    [goal, G] = useState(3),
    [clock, C] = useState(0);
  const [id, I] = useState(""),
    [step, H] = useState(0),
    [answers, A] = useState<any[]>([]),
    [input, V] = useState(""),
    [stage, Z] = useState(0),
    [note, O] = useState(""),
    [focus, U] = useState<Card>(deck[0]),
    [mode, B] = useState("일반"),
    [skip, J] = useState<string[]>([]),
    [stamp, W] = useState(0);
  const [starter, Start] = useState(true),
    [pos, Idx] = useState<number | null>(null),
    [phase, L] = useState(0),
    [reverse, Shuffle] = useState(false);
  function course(b: boolean) {
    Start(b);
    localStorage.setItem("hanmadi-course", b ? "start" : "normal");
  }
  const [played, Played] = useState(false),
    [said, Said] = useState(false);
  const play = (x: Card, slow = false) =>
    speak(x.zh, notify, slow, () => Played(true));
  const go = (i: number) => {
    Idx(i);
    L(0);
    Played(false);
  };
  const timer = useRef<any>(null);
  const notify = (s: string) => {
    N(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => N(""), 4000);
  };
  const key = "hanmadi-zh-v2:";
  const load = () =>
    Object.keys(localStorage)
      .filter((k) => k.startsWith(key))
      .map((k) => JSON.parse(localStorage.getItem(k)!))
      .sort((a, b) => a.at - b.at);
  function write(x: any) {
    try {
      const e = { eid: crypto.randomUUID(), at: Date.now(), ...x };
      if (localStorage.getItem(key + e.eid)) return false;
      localStorage.setItem(key + e.eid, JSON.stringify(e));
      E(load());
      S("기기 저장");
      C(Date.now());
      return true;
    } catch {
      notify("기기 저장 공간과 권한을 확인하세요.");
      S("저장 오류");
      return false;
    }
  }
  function backup() {
    const blob = new Blob(
      [JSON.stringify({ format: "hanmadi-v2", events: load() })],
      { type: "application/json" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "hanmadi-" + date(Date.now()) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function restore(file?: File) {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const valid = (e: any) =>
        e &&
        typeof e.eid === "string" &&
        /^[a-zA-Z0-9_-]{1,100}$/.test(e.eid) &&
        typeof e.id === "string" &&
        Number.isFinite(e.at) &&
        ((e.kind === "card" &&
          e.id === e.eid &&
          e.id.startsWith("custom-") &&
          [e.zh, e.ko, e.py, e.topic].every((x) => typeof x === "string") &&
          !e.tip &&
          !e.trad) ||
          (e.kind === "grade" &&
            (skills.includes(e.skill) || e.skill === "첫걸음") &&
            Object.hasOwn(labels, e.result) &&
            Array.isArray(e.answers) &&
            e.answers.every(
              (x: any) =>
                typeof x.answer === "string" && typeof x.cue === "string",
            ) &&
            typeof e.note === "string" &&
            typeof e.prompt === "string") ||
          (e.kind === "star" && typeof e.on === "boolean") ||
          (e.kind === "note" && typeof e.note === "string"));
      if (
        data.format !== "hanmadi-v2" ||
        !Array.isArray(data.events) ||
        !data.events.every(valid)
      )
        throw Error();
      let n = 0;
      for (const e of data.events)
        if (!localStorage.getItem(key + e.eid)) {
          localStorage.setItem(key + e.eid, JSON.stringify(e));
          n++;
        }
      E(load());
      notify(n + "건을 새로 추가했습니다. 기존 기록은 유지됩니다.");
      M("");
    } catch {
      notify("한마디 백업 파일과 기기 저장 공간을 확인해 주세요.");
    }
  }
  useEffect(() => {
    const refresh = () => {
      try {
        E(load());
        C(Date.now());
        S("기기 저장");
      } catch {
        S("저장 오류");
      }
    };
    refresh();
    Start(localStorage.getItem("hanmadi-course") !== "normal");
    G(Number(localStorage.getItem("hanmadi-goal-v2")) || 3);
    const draft = JSON.parse(
      localStorage.getItem("hanmadi-draft-v2") || "null",
    );
    if (draft) {
      Start(false);
      I(draft.id);
      H(draft.step);
      K(draft.skill);
      Z(draft.stage);
      A(draft.answers);
      V(draft.input);
      O(draft.note);
      B(draft.mode);
      W(draft.stamp);
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") M("");
    };
    window.addEventListener("keydown", esc);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("keydown", esc);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const cards: Card[] = [
    ...first,
    ...deck,
    ...events.filter((e) => e.kind === "card"),
  ];
  const find = (id: string) => cards.find((x) => x.id === id);
  const grades = events.filter(
    (e) => e.kind === "grade" && e.result !== "skip",
  );
  const latest = (c: Card, s?: string) =>
    grades.findLast((e) => e.id === c.id && (!s || e.skill === s));
  const star = (c: Card) =>
    events.findLast((e) => e.kind === "star" && e.id === c.id)?.on;
  const due = cards
    .filter((x) => latest(x) && dueAt(latest(x)) <= clock)
    .sort((a, b) => dueAt(latest(a)) - dueAt(latest(b)));
  const today = grades.filter((e) => date(e.at) === date(clock)),
    seen = cards.filter((x) => latest(x));
  const sheet = cards
    .filter((x) => !first.includes(x))
    .filter((x) => topic === "전체" || topic === x.topic);
  const recent = grades.filter((g) => g.skill === skill).slice(-5);
  const hits = recent.filter((g) =>
    ["solo", "delayed"].includes(g.result),
  ).length;
  const level = recent.length < 5 ? 1 : hits >= 4 ? 2 : hits <= 1 ? 0 : 1;
  const gap = (x: Card) =>
    Math.abs((x.word ? 0 : x.zh.length <= 6 ? 1 : 2) - level);
  const pool =
    mode === "복습"
      ? due
      : mode === "진단"
        ? cards.filter((x) => !latest(x, skill)).sort((a, b) => gap(a) - gap(b))
        : [
            ...due.filter((x) => sheet.includes(x)),
            ...sheet.filter((x) => !latest(x, skill)),
            ...sheet.filter((x) => latest(x, skill) && !due.includes(x)),
          ];
  const current = find(id) || pool.find((x) => !skip.includes(x.id));
  const base = current || deck[0];
  const variations: Record<string, string[]> = {
    "base-0": [
      "明天晚上有空吗？",
      "míngtiān wǎnshang yǒu kòng ma",
      "내일 저녁에 시간 있어?",
    ],
    "base-1": [
      "明天咱们几点见？",
      "míngtiān zánmen jǐ diǎn jiàn",
      "우리 내일 몇 시에 만나?",
    ],
    "base-2": ["我快到家了。", "wǒ kuài dào jiā le", "나 집에 거의 다 왔어."],
    "base-3": [
      "我可能要迟到了。",
      "wǒ kěnéng yào chídào le",
      "나 늦을 것 같아.",
    ],
    "base-4": ["改天再聊吧。", "gǎitiān zài liáo ba", "다음에 또 이야기하자."],
    "base-5": [
      "你们等我一下。",
      "nǐmen děng wǒ yíxià",
      "다들 나 잠깐만 기다려 줘.",
    ],
  };
  const alt = mode === "복습" && skill === "회상" && variations[base.id];
  const c = alt
    ? {
        ...base,
        zh: alt[0],
        py: alt[1],
        ko: alt[2],
        tip: "같은 표현을 다른 상황에 적용한 연습입니다.",
      }
    : base;
  const hints =
    skill === "읽기"
      ? [...(c.trad && c.trad !== c.zh ? [c.trad] : []), c.py]
      : skill === "병음"
        ? [c.ko]
        : skill === "듣기"
          ? [c.zh, c.py]
          : [
              c.py.slice(0, c.py.indexOf(" ") > 0 ? c.py.indexOf(" ") : 1) +
                "…",
              c.py,
            ];
  const active = !!(input || stage || step);
  useEffect(() => {
    if (clock && active && current)
      localStorage.setItem(
        "hanmadi-draft-v2",
        JSON.stringify({
          id: c.id,
          skill,
          stage,
          step,
          answers,
          input,
          note,
          mode,
          stamp,
        }),
      );
  }, [stage, step, skill, answers, input, note, id, clock]);
  function reset(newid = "") {
    localStorage.removeItem("hanmadi-draft-v2");
    I(newid);
    Z(0);
    A([]);
    V("");
    H(0);
    O("");
    W(0);
  }
  function change(fn: () => void) {
    if (active && !confirm("진행 중인 이 문제의 답을 지우고 이동할까요?"))
      return;
    reset();
    Start(false);
    J([]);
    fn();
    M("");
    T(0);
  }
  function attempt(pass = false) {
    if (!pass && !input.trim())
      return notify("답을 적거나 ‘막혔어요’를 선택해 주세요.");
    I(c.id);
    if (!stamp) W(Date.now());
    A([
      ...answers,
      { answer: pass ? "막힘" : input.trim(), cue: hints[step - 1] || "" },
    ]);
    V("");
    Z(1);
  }
  function grade(result: string) {
    if (result === "solo") {
      if (answers.at(-1)?.answer === "막힘") result = "retry";
      else if (step) result = "hint";
      else if (latest(c) && Date.now() - latest(c).at >= day * 2)
        result = "delayed";
    }
    if (
      !write({
        kind: "grade",
        id: c.id,
        skill,
        result,
        answers,
        note,
        prompt: c.zh,
      })
    )
      return;
    J([...skip, c.id]);
    reset();
    notify(
      result === "skip"
        ? "미검사로 남겼습니다."
        : labels[result] +
            " · " +
            (result === "delayed" ? 7 : result === "solo" ? 3 : 2) +
            "일 뒤 복습",
    );
  }
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(clock);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + i);
    return date(+d);
  });
  const count = new Set(
    today.filter((e) => e.result !== "retry").map((e) => e.id),
  ).size;
  const pct = Math.min(100, (count / goal) * 100);
  const stats = [
    ["학습한 표현", seen.length],
    ["복습할 표현", due.length],
    ["즐겨찾기", cards.filter(star).length],
  ];
  const fav = (x: Card) => (
    <button
      className={"icon " + (star(x) ? "gold" : "")}
      aria-label="즐겨찾기"
      aria-pressed={!!star(x)}
      onClick={() => write({ kind: "star", id: x.id, on: !star(x) })}
    >
      <Star fill={star(x) ? "currentColor" : "none"} />
    </button>
  );
  const listen = (x: Card) => (
    <button
      className="icon"
      aria-label="중국어 듣기"
      onClick={() => speak(x.zh, notify)}
    >
      <Volume2 />
    </button>
  );
  const names = ["전체", "단어", "문장", "즐겨찾기", "내 표현"];
  const list = cards.filter(
    (x) =>
      [true, x.word, !x.word, star(x), x.topic === "내 표현"][
        names.indexOf(filter)
      ] && [x.zh, x.ko, x.py, x.topic].join(" ").includes(query),
  );
  function openCard(x: Card) {
    U(x);
    M("표현 상세");
  }
  const line = (x: Card, sub?: string) => (
    <div className="line" key={x.id}>
      <button className="rowname" onClick={() => openCard(x)}>
        <b lang="zh">{x.zh}</b>
        <small>{sub || x.ko}</small>
      </button>
      {listen(x)}
      {fav(x)}
    </div>
  );
  const next = first.findIndex(
    (x) => !grades.some((g) => g.id === x.id && g.result === "practice"),
  );
  const index = pos ?? (next < 0 ? 0 : next),
    z = first[index];
  function choose(v: string) {
    const good = v === z.ko;
    if (
      write({
        kind: "grade",
        id: z.id,
        skill: "첫걸음",
        result: good ? "practice" : "retry",
        answers: [{ answer: v, cue: "설명 직후 선택" }],
        note: "",
        prompt: z.zh,
      })
    ) {
      Idx(index);
      L(good ? 3 : 4);
    }
  }
  const unit = Math.floor(index / 3);
  const situation = [
    "같이 밥 먹을래?",
    "친구를 가리키며",
    "처음 만난 친구에게",
    "나를 가리키며",
    "선물을 받았을 때",
    "친구와 헤어질 때",
    "손가락 하나",
    "손가락 둘",
    "손가락 셋",
    "길을 걷는 사람",
    "입을 가리키며",
    "손을 흔들며",
    "저 멀리 보이는 산",
    "목마를 때 마시는 물",
    "따뜻한 모닥불",
    "구름이 떠 있는 하늘",
    "발밑의 땅",
    "두 팔을 크게 벌리며",
  ][index];
  const task = [
    "“내일 커피 마실래?”에 좋다고 답해 보세요.",
    "친구가 문을 잡아 줬어요. 뭐라고 할까요?",
    "친구가 몇 명 왔냐고 물어요. 두 명이면 숫자는?",
    "가위바위보를 할 때 내미는 건?",
    "친구가 목이 마르대요. 뭘 줄까요?",
    "구름과 별이 보이는 곳은?",
  ][unit];
  const show = phase >= 5 ? first[[0, 4, 7, 11, 13, 15][unit]] : z;
  function finishUnit(good: boolean) {
    if (
      write({
        kind: "grade",
        id: show.id,
        skill: "대화",
        result: good ? "situation" : "retry",
        answers: [
          {
            answer: good ? "스스로 말함" : said ? "다시 연습" : "막힘",
            cue: task,
          },
        ],
        note: "같은 날 상황 응용 · 자가 평가",
        prompt: show.zh,
      })
    )
      L(7);
  }
  const report = JSON.stringify(
    {
      version: 2,
      history: events
        .filter((e) => ["grade", "note"].includes(e.kind))
        .slice(-30)
        .map((e) => ({ ...e, zh: e.prompt || find(e.id)?.zh })),
    },
    null,
    2,
  );
  function add(x: any) {
    if (
      !x ||
      !["zh", "py", "ko"].every(
        (k) => typeof x[k] === "string" && x[k].trim() && x[k].length <= 300,
      )
    )
      return false;
    let id = x.id ? "custom-" + String(x.id) : "custom-" + crypto.randomUUID();
    if (
      !/^[a-zA-Z0-9_-]{1,100}$/.test(id) ||
      find(id) ||
      cards.some((a) => a.zh === x.zh.trim() && a.ko === x.ko.trim())
    )
      return false;
    return write({
      id,
      eid: id,
      kind: "card",
      topic: "내 표현",
      word: x.type === "word",
      zh: x.zh.trim(),
      py: x.py.trim(),
      ko: x.ko.trim(),
    });
  }
  return (
    <>
      <header>
        <div className="nav wrap">
          <button className="logo" onClick={() => T(0)}>
            <img alt="" src="./icon-192.png" />
            한마디
          </button>
          <nav>
            {tabs.map((x, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={x}
                  className={tab === i ? "sel" : ""}
                  onClick={() => T(i)}
                >
                  <Icon />
                  {x}
                </button>
              );
            })}
          </nav>
          <div className="right">
            <button
              className="sync"
              onClick={() => {
                M("백업과 설치");
              }}
            >
              {status === "기기 저장" ? <BookMarked /> : <CloudOff />}
              {status}
            </button>
            <button className="avatar" onClick={() => M("학습 설정")}>
              나
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="title">
          <h1>{tabs[tab]}</h1>
          {!tab ? (
            <button className="soft" onClick={() => M("학습 설정")}>
              <Settings2 />
              학습 설정
            </button>
          ) : tab === 1 ? (
            <button className="primary" onClick={() => M("표현 추가")}>
              <Plus />
              표현 추가
            </button>
          ) : tab === 3 ? (
            <button className="soft" onClick={() => M("수업 기록 연동")}>
              <Clipboard />
              수업 기록 연동
            </button>
          ) : null}
        </div>
        {tab === 0 ? (
          <div className="grid">
            <div>
              {starter ? (
                <>
                  <section className="panel lesson">
                    <div className="land">
                      <div className="meta">
                        <span className="tag">첫걸음</span>
                        {z.topic}
                        <div className="spacer" />
                        {phase < 5 && fav(z)}
                      </div>
                      <div className="center basics">
                        {phase === 0 ? (
                          <>
                            <h2 className="long">{situation}</h2>
                            <button className="primary" onClick={() => play(z)}>
                              <Volume2 />
                              {played ? "다시 듣기" : "소리 듣기"}
                            </button>
                          </>
                        ) : phase === 5 ? (
                          <h2 className="long">{task}</h2>
                        ) : (
                          <>
                            <h2 lang="zh">{show.zh}</h2>
                            {phase !== 2 && (
                              <p>
                                {show.py} · {show.ko}
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    <div className="practice">
                      <small>
                        {unit + 1}단원　·　
                        {phase >= 5
                          ? "한마디 실전"
                          : (index % 3) +
                            1 +
                            " / 3　" +
                            [
                              "듣고 따라 하기",
                              "글자 알아보기",
                              "뜻 떠올리기",
                              "확인",
                              "다시 연습",
                            ][phase]}
                      </small>
                      {phase === 0 ? (
                        <>
                          <h3>
                            {index === 0
                              ? "“좋아!”를 중국어로 말해 볼까요?"
                              : "오늘의 말 · " + z.ko}
                          </h3>
                          <p>
                            {index === 0
                              ? "친구에게 대답하듯 소리를 듣고 한 번 따라 해 보세요. 글자는 다음에 볼 거예요."
                              : "소리를 듣고 따라 해 보세요. 아직 외울 필요는 없어요."}
                          </p>
                          <div className="actions">
                            <button
                              className="soft"
                              onClick={() => play(z, true)}
                            >
                              <Volume2 />
                              천천히 듣기
                            </button>
                            <button className="primary" onClick={() => L(1)}>
                              글자 보기
                            </button>
                          </div>
                        </>
                      ) : phase === 1 ? (
                        <>
                          <h3>
                            {z.zh} · {z.py} · {z.ko}
                          </h3>
                          <p>{z.tip}</p>
                          {index === 0 && (
                            <p>
                              hǎo처럼 소리를 적는 글자를 ‘병음’이라고 해요. ǎ
                              위의 표시처럼 목소리를 낮췄다가 살짝 올려 보세요.
                            </p>
                          )}
                          <div className="actions">
                            <button className="soft" onClick={() => play(z)}>
                              <Volume2 />
                              다시 듣기
                            </button>
                            <button
                              className="primary"
                              onClick={() => {
                                L(2);
                                Shuffle(Math.random() < 0.5);
                              }}
                            >
                              뜻을 기억해 보기
                            </button>
                          </div>
                        </>
                      ) : phase === 2 ? (
                        <>
                          <h3>이 글자는 무슨 뜻일까요?</h3>
                          <p>하나만 골라 보세요. 지금은 연습이에요.</p>
                          <div className="actions">
                            {(reverse
                              ? [z.wrong!, z.ko]
                              : [z.ko, z.wrong!]
                            ).map((v) => (
                              <button
                                key={v}
                                className="soft"
                                onClick={() => choose(v)}
                              >
                                {v}
                              </button>
                            ))}
                            <button
                              className="text"
                              onClick={() => choose("모르겠어요")}
                            >
                              모르겠어요
                            </button>
                          </div>
                        </>
                      ) : phase === 5 ? (
                        <>
                          <h3>글자를 보지 않고 말해 보세요.</h3>
                          <p>생각나는 대로 소리 내 보세요. 녹음하지 않아요.</p>
                          <div className="actions">
                            <button
                              className="soft"
                              onClick={() => {
                                Said(false);
                                L(6);
                              }}
                            >
                              생각 안 나요
                            </button>
                            <button
                              className="primary"
                              onClick={() => {
                                Said(true);
                                L(6);
                              }}
                            >
                              말했어요
                            </button>
                          </div>
                        </>
                      ) : phase === 6 ? (
                        <>
                          <h3>
                            {show.zh} · {show.py} · {show.ko}
                          </h3>
                          <p>
                            {said
                              ? "뜻이 맞았는지 스스로 비교해 보세요. 발음 점수는 매기지 않아요."
                              : "다시 듣고 한 번만 따라 해 보세요. 다음에 또 만나요."}
                          </p>
                          <div className="actions">
                            {listen(show)}
                            <button
                              className="soft"
                              onClick={() => finishUnit(false)}
                            >
                              더 연습할게요
                            </button>
                            {said && (
                              <button
                                className="primary"
                                onClick={() => finishUnit(true)}
                              >
                                뜻이 맞았어요
                              </button>
                            )}
                          </div>
                        </>
                      ) : phase === 7 ? (
                        <>
                          <h3>여기까지 잘하셨어요.</h3>
                          <p>
                            방금 연습한 말은 이틀 뒤 복습에서 다시 만나요.
                            오늘은 여기서 마쳐도 좋아요.
                          </p>
                          <div className="actions">
                            <button className="soft" onClick={() => T(3)}>
                              학습 기록 보기
                            </button>
                            {index < 17 && (
                              <button
                                className="primary"
                                onClick={() => go(index + 1)}
                              >
                                다음 단원
                              </button>
                            )}
                          </div>
                        </>
                      ) : (
                        <>
                          <h3>
                            {phase === 3
                              ? "맞아요!"
                              : "괜찮아요. 한 번 더 볼까요?"}
                            　{z.zh} · {z.py} · {z.ko}
                          </h3>
                          <p>{z.tip}</p>
                          <div className="actions">
                            {listen(z)}
                            <button className="soft" onClick={() => L(1)}>
                              다시 보기
                            </button>
                            {phase === 3 ? (
                              <button
                                className="primary"
                                onClick={() =>
                                  index % 3 === 2 ? L(5) : go(index + 1)
                                }
                              >
                                {index % 3 === 2 ? "실전 한마디" : "다음 표현"}
                              </button>
                            ) : (
                              <button
                                className="text"
                                onClick={() => go((index + 1) % 18)}
                              >
                                일단 넘어가기
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </section>
                  <div className="under">
                    <h3>첫걸음 순서</h3>
                    <button onClick={() => M("학습 설정")}>과정 선택</button>
                  </div>
                  <div className="units">
                    {first
                      .filter((_, i) => i % 3 === 0)
                      .map((u, i) => (
                        <button
                          key={u.id}
                          className={
                            "soft " +
                            (Math.floor(index / 3) === i ? "chosen" : "")
                          }
                          onClick={() => {
                            go(i * 3);
                          }}
                        >
                          {u.topic} ·{" "}
                          {
                            first
                              .slice(i * 3, i * 3 + 3)
                              .filter((x) =>
                                grades.some(
                                  (g) =>
                                    g.id === x.id && g.result === "practice",
                                ),
                              ).length
                          }
                          /3
                        </button>
                      ))}
                  </div>
                </>
              ) : (
                <>
                  <section className="panel lesson">
                    <div className="land">
                      <div className="meta">
                        <span className="tag">
                          {mode === "일반" ? skill : mode + " · " + skill}
                        </span>
                        <span>{c.topic}</span>
                        <div className="spacer" />
                        {fav(c)}
                      </div>
                      {!current ? (
                        <h2>이번 연습을 마쳤어요</h2>
                      ) : (
                        <div className="center">
                          {stage === 2 || ["읽기", "병음"].includes(skill) ? (
                            <h2
                              lang="zh"
                              className={c.zh.length > 9 ? "long" : ""}
                            >
                              {c.zh}
                            </h2>
                          ) : skill === "듣기" ? (
                            <button
                              className="primary"
                              onClick={() => speak(c.zh, notify)}
                            >
                              <Headphones />
                              듣기
                            </button>
                          ) : (
                            <h2 className="long">{c.ko}</h2>
                          )}
                          {stage === 2 ? (
                            <p>
                              {c.py} · {c.ko}
                            </p>
                          ) : skill === "읽기" ? (
                            listen(c)
                          ) : null}
                        </div>
                      )}
                    </div>
                    <div className="practice">
                      {!current ? (
                        <>
                          <h3>오늘 {today.length}회 연습했습니다.</h3>
                          <button
                            className="primary"
                            onClick={() =>
                              change(() => {
                                B("일반");
                                P("전체");
                              })
                            }
                          >
                            새 연습 시작
                          </button>
                        </>
                      ) : stage === 0 ? (
                        <>
                          <label htmlFor="answer">
                            {
                              [
                                "한국어로 어떤 뜻일까요?",
                                "중국어로 떠올려 보세요.",
                                "들은 말은 어떤 뜻인가요?",
                                "성조를 포함해 병음을 적어 보세요.",
                                "친구에게 어떻게 말할까요?",
                              ][skills.indexOf(skill)]
                            }
                          </label>
                          {step > 0 && (
                            <p className="hint">
                              단서　{hints.slice(0, step).join(" · ")}
                            </p>
                          )}
                          <input
                            id="answer"
                            placeholder="떠오르는 답을 입력하세요"
                            maxLength={300}
                            value={input}
                            onChange={(e) => {
                              I(c.id);
                              V(e.target.value);
                            }}
                            onKeyDown={(e) => {
                              if (
                                e.key === "Enter" &&
                                !e.nativeEvent.isComposing
                              )
                                attempt();
                            }}
                          />
                          <div className="actions">
                            <button
                              className="text"
                              onClick={() => grade("skip")}
                            >
                              건너뛰기
                            </button>
                            <div className="spacer" />
                            <button
                              className="soft"
                              onClick={() => attempt(true)}
                            >
                              <Lightbulb />
                              막혔어요
                            </button>
                            <button
                              className="primary"
                              onClick={() => attempt()}
                            >
                              답 확인
                            </button>
                          </div>
                        </>
                      ) : stage === 1 ? (
                        <>
                          <h3>내 답 · {answers.at(-1)?.answer}</h3>
                          <div className="actions">
                            {step < hints.length && (
                              <button
                                className="soft"
                                onClick={() => {
                                  H(step + 1);
                                  Z(0);
                                }}
                              >
                                <Lightbulb />
                                단서 보기
                              </button>
                            )}
                            <button className="primary" onClick={() => Z(2)}>
                              정답과 비교
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <h3>
                            내 답 · {answers.map((x) => x.answer).join(" / ")}
                          </h3>
                          {c.tip && <p>{c.tip}</p>}
                          <input
                            placeholder="교정이나 기억할 점 (선택)"
                            maxLength={300}
                            value={note}
                            onChange={(e) => O(e.target.value)}
                          />
                          <div className="actions">
                            {listen(c)}
                            <div className="spacer" />
                            <button
                              className="soft"
                              onClick={() => grade("retry")}
                            >
                              다시 연습
                            </button>
                            {answers.at(-1)?.answer !== "막힘" && (
                              <button
                                className="primary"
                                onClick={() => grade("solo")}
                              >
                                <Check />
                                맞았어요
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </section>
                  <div className="under">
                    <h3>학습 방식</h3>
                    <button onClick={() => M("기초 진단")}>기초 진단</button>
                  </div>
                  <div className="modes">
                    {skills.map((s, i) => {
                      const Icon = [
                        BookOpen,
                        RefreshCw,
                        Headphones,
                        PenLine,
                        MessagesSquare,
                      ][i];
                      return (
                        <button
                          key={s}
                          className={skill === s ? "chosen" : ""}
                          onClick={() =>
                            change(() => {
                              K(s);
                              B("일반");
                            })
                          }
                        >
                          <Icon />
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
            <aside>
              <section className="panel side">
                <h3>
                  <Target />
                  오늘의 목표
                </h3>
                <div className="target">
                  <div
                    className="ring"
                    style={{
                      background:
                        "conic-gradient(#187668 " + pct + "%, #e8efec 0)",
                    }}
                  >
                    <div>
                      <strong>{count}</strong>
                      <small>/ {goal}개</small>
                    </div>
                  </div>
                  <div>
                    <b>
                      {pct >= 100 ? "목표 달성!" : goal - count + "개 남았어요"}
                    </b>
                    <small>
                      {
                        today.filter((x) =>
                          ["solo", "delayed"].includes(x.result),
                        ).length
                      }
                      회 독립 성공
                    </small>
                  </div>
                </div>
                <hr />
                <h3>
                  <CalendarDays />
                  이번 주 학습
                </h3>
                <div className="week">
                  {days.map((d, i) => (
                    <div key={i}>
                      <small>{"월화수목금토일"[i]}</small>
                      <span
                        className={
                          grades.some((g) => date(g.at) === d)
                            ? "done"
                            : date(clock) === d
                              ? "now"
                              : ""
                        }
                      >
                        {grades.some((g) => date(g.at) === d) ? (
                          <Check />
                        ) : (
                          Number(d.slice(-2))
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
              <section className="panel side">
                <h3>
                  <BookMarked />
                  나의 표현장
                </h3>
                {stats.map(([s, n], i) => (
                  <button
                    key={i}
                    className="stat"
                    onClick={() => {
                      Q("");
                      F(i === 2 ? "즐겨찾기" : "전체");
                      T([3, 2, 1][i]);
                    }}
                  >
                    {s}
                    <b>{n}개</b>
                  </button>
                ))}
                <button className="pale" onClick={() => M("표현 추가")}>
                  <Plus />새 표현 추가
                </button>
              </section>
            </aside>
          </div>
        ) : tab === 1 ? (
          <section className="panel body">
            <div className="search">
              <Search />
              <input
                placeholder="중국어, 뜻, 병음, 주제 검색"
                value={query}
                onChange={(e) => Q(e.target.value)}
              />
            </div>
            <div className="filters">
              {names.map((n) => (
                <button
                  key={n}
                  className={filter === n ? "chosen" : ""}
                  onClick={() => F(n)}
                >
                  {n}
                </button>
              ))}
            </div>
            <p>{list.length}개 표현</p>
            {list.map((x) => line(x))}
          </section>
        ) : tab === 2 ? (
          <section className="panel body">
            <h3>지금 복습할 표현 · {due.length}개</h3>
            {due.length ? (
              <>
                <button
                  className="primary"
                  onClick={() =>
                    change(() => {
                      B("복습");
                      K("읽기");
                    })
                  }
                >
                  복습 시작
                </button>
                {due.map((x) => line(x))}
              </>
            ) : (
              <p>
                아직 복습할 표현이 없어요. 자가 평가 후 2일, 3일 또는 7일 뒤에
                다시 만나요.
              </p>
            )}
            <hr />
            <h3>다음 복습</h3>
            {seen
              .filter((x) => !due.includes(x))
              .sort((a, b) => dueAt(latest(a)) - dueAt(latest(b)))
              .map((x) =>
                line(
                  x,
                  date(dueAt(latest(x))) + " · " + labels[latest(x).result],
                ),
              )}
            {!seen.length && (
              <button className="pale" onClick={() => T(0)}>
                오늘의 학습 시작
              </button>
            )}
          </section>
        ) : (
          <section className="panel body">
            <h3>능력별 학습 기록</h3>
            <p>첫걸음에서 배운 직후의 선택은 독립 성공에 포함하지 않습니다.</p>
            <div className="stat">
              첫걸음
              <b>
                {
                  first.filter((x) =>
                    grades.some(
                      (g) => g.id === x.id && g.result === "practice",
                    ),
                  ).length
                }{" "}
                / 18개
              </b>
            </div>
            <p>
              검사한 표현 수와 단서 없이 성공한 횟수입니다. 발음은 평가하지
              않습니다.
            </p>
            {skills.map((s) => {
              const a = grades.filter((e) => e.skill === s);
              return (
                <div key={s} className="stat">
                  {s}
                  <b>
                    {a.length
                      ? new Set(a.map((e) => e.id)).size +
                        "개 검사 · " +
                        a.filter((e) => ["solo", "delayed"].includes(e.result))
                          .length +
                        "/" +
                        a.length +
                        "회 성공"
                      : "미검사"}
                  </b>
                </div>
              );
            })}
            <hr />
            <h3>최근 기록</h3>
            {!events.length && <p>첫 문제에 도전해 보세요.</p>}
            {events
              .filter((e) => ["grade", "note"].includes(e.kind))
              .slice(-100)
              .reverse()
              .map((e) => (
                <details key={e.eid}>
                  <summary>
                    {date(e.at)}　{e.prompt || find(e.id)?.zh} ·{" "}
                    {labels[e.result] || "친구 교정"}
                  </summary>
                  <p>
                    {e.skill}{" "}
                    {e.answers
                      ?.map((a: any) =>
                        [a.cue || "첫 답", a.answer].join(" · "),
                      )
                      .join(" / ")}
                  </p>
                  {e.revealed && <p>예시 확인 후 자가 평가</p>}
                  {e.note}
                </details>
              ))}
          </section>
        )}
      </main>
      {modal && (
        <div className="overlay" onClick={() => M("")}>
          <section
            className="panel dialog"
            role="dialog"
            aria-modal="true"
            aria-label={modal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="title">
              <h3>{modal}</h3>
              <button className="icon" aria-label="닫기" onClick={() => M("")}>
                <X />
              </button>
            </div>
            {modal === "학습 설정" ? (
              <>
                <h3>내 과정</h3>
                <p>
                  첫걸음은 소리와 뜻부터 하나씩 배워요. 회화 연습은 문장과 직접
                  입력 중심이에요.
                </p>
                <div className="filters">
                  <button
                    className={starter ? "chosen" : ""}
                    onClick={() =>
                      change(() => {
                        course(true);
                        L(0);
                        Played(false);
                        Idx(null);
                      })
                    }
                  >
                    첫걸음 18개
                  </button>
                  <button
                    className={!starter ? "chosen" : ""}
                    onClick={() =>
                      change(() => {
                        course(false);
                        B("일반");
                        K("읽기");
                        P("전체");
                      })
                    }
                  >
                    회화 연습 48개
                  </button>
                </div>
                <hr />
                <p>하루 목표 · 서로 다른 표현 수</p>
                <div className="filters">
                  {[3, 5, 10, 20].map((n) => (
                    <button
                      key={n}
                      className={goal === n ? "chosen" : ""}
                      onClick={() => {
                        G(n);
                        localStorage.setItem("hanmadi-goal-v2", String(n));
                      }}
                    >
                      {n}개
                    </button>
                  ))}
                </div>
                <p>연습할 주제</p>
                <div className="filters">
                  {["전체", ...topics, "내 표현"].map((x) => (
                    <button
                      key={x}
                      className={topic === x ? "chosen" : ""}
                      onClick={() =>
                        change(() => {
                          P(x);
                          B("일반");
                        })
                      }
                    >
                      {x}
                    </button>
                  ))}
                </div>
                <hr />
                <button className="pale" onClick={() => M("백업과 설치")}>
                  백업과 홈 화면 설치
                </button>
                <button className="pale" onClick={() => M("수업 기록 연동")}>
                  수업 기록 연동
                </button>
              </>
            ) : modal === "기초 진단" ? (
              <>
                <p>
                  아직 검사하지 않은 표현부터 한 문제씩 풀어요. 단서가 필요하면
                  먼저 막혔다고 표시해 주세요. 건너뛴 문제는 미검사로 남아요.
                </p>
                {skills.map((s) => (
                  <button
                    className="stat"
                    key={s}
                    onClick={() =>
                      change(() => {
                        B("진단");
                        K(s);
                        P("전체");
                      })
                    }
                  >
                    {s}
                    <b>미검사 {cards.filter((x) => !latest(x, s)).length}개</b>
                  </button>
                ))}
                <p>
                  듣기는 기기 음성을 사용합니다. 최근 다섯 번의 응답에 맞춰 다음
                  문제의 길이를 조절합니다. 대화는 문장을 직접 작성하는
                  방식입니다.
                </p>
              </>
            ) : modal === "표현 추가" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (add(Object.fromEntries(new FormData(e.currentTarget)))) {
                    M("");
                    notify("표현장에 추가했습니다.");
                    Q("");
                    F("내 표현");
                    T(1);
                  } else
                    notify("이미 있는 표현이거나 입력이 올바르지 않습니다.");
                }}
              >
                <label>
                  유형
                  <select name="type">
                    <option value="sentence">문장</option>
                    <option value="word">단어</option>
                  </select>
                </label>
                {["간체자", "병음 (성조 포함)", "한국어 뜻"].map((l, i) => (
                  <label key={l}>
                    {l}
                    <input
                      name={["zh", "py", "ko"][i]}
                      required
                      maxLength={300}
                    />
                  </label>
                ))}
                <button className="primary">표현 저장</button>
              </form>
            ) : modal === "표현 상세" ? (
              <>
                <h2 lang="zh">
                  {focus.zh}
                  {listen(focus)}
                </h2>
                <p>
                  {focus.py} · {focus.ko}
                </p>
                <p>{focus.tip}</p>
                <button
                  className="pale"
                  onClick={() =>
                    change(() => {
                      B("일반");
                      K("읽기");
                      I(focus.id);
                    })
                  }
                >
                  이 표현 연습하기
                </button>
                <hr />
                {events
                  .filter((e) => e.id === focus.id && e.note)
                  .map((e) => (
                    <p key={e.eid}>{e.note}</p>
                  ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const note = new FormData(e.currentTarget).get("note");
                    if (
                      String(note).trim() &&
                      write({ kind: "note", id: focus.id, note })
                    )
                      e.currentTarget.reset();
                  }}
                >
                  <input
                    name="note"
                    maxLength={300}
                    required
                    placeholder="친구에게 교정받은 내용"
                  />
                  <button className="primary">교정 기록</button>
                </form>
              </>
            ) : modal === "백업과 설치" ? (
              <>
                <p>
                  학습 기록은 이 브라우저에만 저장됩니다. 다른 기기로 옮기거나
                  브라우저 데이터를 지우기 전에 백업하세요. 파일에는 답과 메모가
                  포함됩니다.
                </p>
                <button className="pale" onClick={backup}>
                  전체 기록 내려받기
                </button>
                <hr />
                <label>
                  백업 파일을 선택해 기존 기록에 합치기
                  <input
                    type="file"
                    accept=".json"
                    onChange={(e) => restore(e.target.files?.[0])}
                  />
                </label>
                <p>
                  갤럭시의 Chrome 메뉴에서 홈 화면에 추가를 선택하세요. PC는
                  브라우저 메뉴의 설치 또는 바로가기 만들기를 이용하세요.
                </p>
                <button
                  className="soft"
                  onClick={() =>
                    navigator.clipboard
                      .writeText(location.origin + location.pathname)
                      .then(() => notify("주소를 복사했습니다."))
                      .catch(() => notify("주소창에서 복사해 주세요."))
                  }
                >
                  주소 복사
                </button>
              </>
            ) : (
              <>
                <p>
                  최근 30건에 작성한 답과 교정 메모가 포함됩니다. 확인한 뒤
                  수업에 붙여 넣으세요.
                </p>
                <textarea
                  readOnly
                  value={report}
                  onFocus={(e) => e.target.select()}
                />
                <button
                  className="soft"
                  onClick={() =>
                    navigator.clipboard
                      .writeText(report)
                      .then(() => notify("복사했습니다."))
                      .catch(() => notify("텍스트를 직접 선택해 주세요."))
                  }
                >
                  기록 복사
                </button>
                <hr />
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    try {
                      const arr = JSON.parse(
                        String(new FormData(e.currentTarget).get("json")),
                      );
                      if (!Array.isArray(arr) || arr.length > 50) throw Error();
                      const ids = new Set(),
                        words = new Set();
                      let n = 0;
                      for (const x of arr) {
                        const k = x?.zh + "|" + x?.ko;
                        if (
                          (!x?.id || !ids.has(x.id)) &&
                          !words.has(k) &&
                          add(x)
                        ) {
                          n++;
                          ids.add(x.id);
                          words.add(k);
                        }
                      }
                      notify(
                        n +
                          "개 추가 · 중복 또는 형식 오류 " +
                          (arr.length - n) +
                          "개",
                      );
                      M("");
                    } catch {
                      notify("JSON 배열 형식을 확인하세요.");
                    }
                  }}
                >
                  <label>
                    수업에서 받은 새 표현
                    <textarea
                      name="json"
                      required
                      placeholder='[{"id":"lesson-01","zh":"…","py":"…","ko":"…","type":"word"}]'
                    />
                  </label>
                  <button className="primary">표현 가져오기</button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Page />);
