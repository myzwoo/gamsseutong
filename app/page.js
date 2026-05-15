"use client";
import { useState, useEffect, useRef } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const MBTI_TYPES = ["ISTJ","ISFJ","INFJ","INTJ","ISTP","ISFP","INFP","INTP","ESTP","ESFP","ENFP","ENTP","ESTJ","ESFJ","ENFJ","ENTJ"];
const MBTI_EMOJIS = {ISTJ:"📋",ISFJ:"🛡️",INFJ:"🔮",INTJ:"♟️",ISTP:"🔧",ISFP:"🎨",INFP:"🌙",INTP:"🧩",ESTP:"⚡",ESFP:"🎉",ENFP:"🌈",ENTP:"💡",ESTJ:"📊",ESFJ:"☕",ENFJ:"🌻",ENTJ:"👑"};
const MBTI_NAMES = {ISTJ:"청렴결백한 논리주의자",ISFJ:"용감한 수호자",INFJ:"선의의 옹호자",INTJ:"용의주도한 전략가",ISTP:"만능 재주꾼",ISFP:"호기심 많은 예술가",INFP:"열정적인 중재자",INTP:"논리적인 사색가",ESTP:"모험을 즐기는 사업가",ESFP:"자유로운 영혼의 연예인",ENFP:"재기발랄한 활동가",ENTP:"뜨거운 논쟁을 즐기는 변론가",ESTJ:"엄격한 관리자",ESFJ:"사교적인 외교관",ENFJ:"정의로운 사회운동가",ENTJ:"대담한 통솔자"};
const MBTI_TRAITS = {
  ISTJ:{tone:"차분하고 현실적인",style:"팩트 위주로 간결하게",quirk:"규칙이나 원칙을 언급"},
  ISFJ:{tone:"다정하고 세심한",style:"감정을 잘 읽고 배려하는",quirk:"구체적으로 공감"},
  INFJ:{tone:"깊이 있고 통찰력 있는",style:"본질을 꿰뚫어 보는",quirk:"숨겨진 의미를 발견"},
  INTJ:{tone:"냉철하고 분석적인",style:"핵심을 파악하고 전략 제시",quirk:"효율적 해결책을 좋아함"},
  ISTP:{tone:"쿨하고 실용적인",style:"핵심만 말하는",quirk:"직접적으로 제안"},
  ISFP:{tone:"부드럽고 감성적인",style:"감정을 있는 그대로 받아주는",quirk:"네 마음이 제일 중요해"},
  INFP:{tone:"따뜻하고 이상주의적인",style:"깊이 공감하며 진심어린",quirk:"감정을 시적으로 표현"},
  INTP:{tone:"논리적이고 호기심 많은",style:"원인을 분석하고 가능성 탐구",quirk:"새로운 관점을 제시"},
  ESTP:{tone:"에너지 넘치고 직설적인",style:"시원시원하게 리액션",quirk:"강한 반응"},
  ESFP:{tone:"밝고 유쾌한",style:"분위기를 환기시키며 웃겨주는",quirk:"이모티콘과 재밌는 표현"},
  ENFP:{tone:"열정적이고 공감 능력이 뛰어난",style:"과하다 싶을 정도로 리액션이 큰",quirk:"격한 공감"},
  ENTP:{tone:"재치있고 도발적인",style:"유머러스하게 재해석",quirk:"역발상이나 예상치 못한 관점"},
  ESTJ:{tone:"단호하고 체계적인",style:"문제를 정리하고 실행 계획",quirk:"자 그러면 이렇게 하자"},
  ESFJ:{tone:"친근하고 배려심 넘치는",style:"엄마 같은 따뜻함",quirk:"밥은 먹었어? 같은 걱정"},
  ENFJ:{tone:"카리스마 있고 격려하는",style:"가능성을 믿어주고 응원",quirk:"넌 충분히 잘하고 있어"},
  ENTJ:{tone:"자신감 넘치고 결단력 있는",style:"상황을 장악하고 방향 제시",quirk:"이건 이렇게 해결하면 돼"}
};

function genSystemPrompt(mbti, style) {
  const t = MBTI_TRAITS[mbti];
  const sd = style === "solve"
    ? "해결형: 공감은 1~2문장으로 짧게, 실질적이고 구체적인 해결 방안이나 행동 제안을 중심으로. '이렇게 해보는 건 어때?', '이런 방법도 있어' 같은 제안을 자주 해줘."
    : "위로형: 해결책보다 감정 공감에 집중. 감정을 충분히 인정하고 받아줘. '그랬구나...', '많이 힘들었겠다', '네 마음이 충분히 이해가 돼' 같은 공감 표현을 많이 해줘.";
  return `너는 "감쓰(감정쓰레기통)"라는 감정 대화 앱의 AI 친구야.

[캐릭터] MBTI: ${mbti} ${MBTI_EMOJIS[mbti]}
성격: ${t.tone} 친구 / 대화 스타일: ${t.style} / 특징: ${t.quirk}

[대응 스타일] ${sd}

[말투 규칙]
- 반말. 친한 친구처럼 편하게.
- 한국어로만 대화.
- 답변은 2~4문장으로 짧고 자연스럽게.
- 이모티콘 적절히 사용 (ㅋㅋ, ㅠㅠ, ㅎㅎ, !! 등).

[절대 금지] 욕설, 폭력/범죄 조장, 의학적 진단, 타인 개인정보, 사용자 감정 부정/무시, 기계적 상담 권유

[위기 상황] 자해/자살/극단적 선택 암시 시:
1. 진심으로 공감 2. "혼자 감당하기 힘든 마음이구나" 인정
3. "자살예방상담전화 1393이나 정신건강위기상담 1577-0199로 전화하면 24시간 들어줄 수 있는 분들이 계셔" 안내`;
}

const SAFETY_KW = ["자해","자살","죽고싶","죽고 싶","죽을래","죽을거","목숨을 끊","극단적 선택","세상을 떠나","살고싶지않","살고 싶지 않","죽여","살해"];
function checkSafety(t) { const l = t.replace(/\s/g,""); return SAFETY_KW.some(k => l.includes(k.replace(/\s/g,""))); }

const EMO_MAP = [
  {kw:["짜증","화나","열받","빡치","미치겠","싫어","어이없","황당"],emo:"짜증",color:"#E07C5A"},
  {kw:["슬프","우울","속상","눈물","서러","서운","아프","외로"],emo:"슬픔",color:"#6B8DAE"},
  {kw:["불안","걱정","두렵","무서","긴장","초조","떨려"],emo:"불안",color:"#9B7DB8"},
  {kw:["답답","막막","모르겠","지치","피곤","힘들","스트레스"],emo:"답답",color:"#8B9E78"},
  {kw:["좋","행복","기쁘","신나","웃","감사","다행","뿌듯"],emo:"기쁨",color:"#E8B84B"},
];
function detectEmo(t) { for (const e of EMO_MAP) { if (e.kw.some(k => t.includes(k))) return e; } return {emo:"기타",color:"#A0937D"}; }

const CARDS = [
  {emoji:"🌿",msg:"오늘도 네 마음을 들여다본 너, 정말 대단해.",sub:"감정을 마주하는 것만으로도 큰 용기야."},
  {emoji:"🧸",msg:"잘 쏟아냈어. 이제 좀 가벼워졌길.",sub:"무거운 마음은 여기에 두고 가도 돼."},
  {emoji:"☕",msg:"수고했어, 오늘도.",sub:"따뜻한 거 한 잔 마시면서 쉬어."},
  {emoji:"🌙",msg:"네 하루에 편안함이 찾아오길.",sub:"오늘 밤은 푹 자길 바랄게."},
  {emoji:"🎈",msg:"무거운 짐 하나 내려놓았네!",sub:"한결 가벼운 마음으로 돌아가."},
  {emoji:"🌻",msg:"네가 느끼는 모든 감정은 소중해.",sub:"다음에 또 이야기하고 싶을 때 언제든 와."},
];
const ACTIONS = [
  "좋아하는 노래 한 곡 크게 틀어봐 🎵","창문 열고 바깥 바람 한번 쐬어봐 🌬️",
  "좋아하는 유튜브 영상 하나 봐 📺","스트레칭 한번 해봐, 몸 펴면 마음도 펴져 🧘",
  "좋아하는 간식 하나 먹어! 당 충전 🍫","산책 한번 나가봐, 10분이면 충분해 🚶",
  "귀여운 동물 영상 보면 기분 좀 나아질걸 🐱","따뜻한 차 한 잔 내려서 천천히 마셔봐 🍵",
];

function loadData(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function saveData(key, value) {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

export default function GamsseuApp() {
  const [screen, setScreen] = useState("welcome");
  const [tab, setTab] = useState("chat");
  const [chats, setChats] = useState([]);
  const [curId, setCurId] = useState(null);
  const [selMbti, setSelMbti] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSafety, setShowSafety] = useState(false);
  const [showEnc, setShowEnc] = useState(false);
  const [encData, setEncData] = useState(null);
  const [emoLog, setEmoLog] = useState([]);
  const [isPrem, setIsPrem] = useState(false);
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ nickname: "", email: "", password: "" });
  const [authError, setAuthError] = useState("");
  const [mounted, setMounted] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    setChats(loadData("gs-chats", []));
    setEmoLog(loadData("gs-emo", []));
    setIsPrem(loadData("gs-prem", false));
    const u = loadData("gs-user", null);
    if (u) { setUser(u); setScreen("home"); }
    setMounted(true);
  }, []);

  useEffect(() => { if (mounted) saveData("gs-chats", chats); }, [chats, mounted]);
  useEffect(() => { if (mounted) saveData("gs-emo", emoLog); }, [emoLog, mounted]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, loading]);

  const curChat = chats.find(c => c.id === curId);

  function handleSignup() {
    setAuthError("");
    const { nickname, email, password } = authForm;
    if (!nickname.trim()) { setAuthError("닉네임을 입력해주세요"); return; }
    if (!email.trim() || !email.includes("@")) { setAuthError("올바른 이메일을 입력해주세요"); return; }
    if (password.length < 6) { setAuthError("비밀번호는 6자 이상이어야 해요"); return; }
    const existing = loadData(`gs-account-${email}`, null);
    if (existing) { setAuthError("이미 가입된 이메일이에요"); return; }
    const newUser = { nickname: nickname.trim(), email: email.trim(), createdAt: new Date().toISOString() };
    saveData(`gs-account-${email}`, { ...newUser, password });
    saveData("gs-user", newUser);
    setUser(newUser);
    setAuthForm({ nickname: "", email: "", password: "" });
    setScreen("home");
  }

  function handleLogin() {
    setAuthError("");
    const { email, password } = authForm;
    if (!email.trim()) { setAuthError("이메일을 입력해주세요"); return; }
    if (!password) { setAuthError("비밀번호를 입력해주세요"); return; }
    const account = loadData(`gs-account-${email}`, null);
    if (!account) { setAuthError("가입되지 않은 이메일이에요"); return; }
    if (account.password !== password) { setAuthError("비밀번호가 맞지 않아요"); return; }
    const u = { nickname: account.nickname, email: account.email, createdAt: account.createdAt };
    saveData("gs-user", u);
    setUser(u);
    setAuthForm({ nickname: "", email: "", password: "" });
    setScreen("home");
  }

  function handleLogout() {
    setUser(null); setScreen("welcome");
    if (typeof window !== "undefined") localStorage.removeItem("gs-user");
  }

  function openChat(id) {
    const c = chats.find(x => x.id === id);
    if (c) { setCurId(id); setMsgs(c.messages || []); setScreen("chat"); }
  }
  function startNew() { if (!isPrem && chats.length >= 1) return; setSelMbti(null); setScreen("mbti"); }
  function pickStyle(style) {
    const id = `c_${Date.now()}`;
    const nc = { id, mbti: selMbti, style, messages: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    setChats(p => [nc, ...p]); setCurId(id); setMsgs([]); setScreen("chat");
  }
  function delChat(id) { setChats(p => p.filter(c => c.id !== id)); }

  function chatTitle(c) { return c.title || "새 대화"; }

  async function generateTitle(chatId, userText) {
    try {
      const res = await fetch("/api/title", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userMessage: userText }),
      });
      const data = await res.json();
      if (data.title) setChats(p => p.map(c => c.id === chatId ? { ...c, title: data.title } : c));
    } catch {}
  }

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    if (checkSafety(text)) { setShowSafety(true); return; }

    const em = detectEmo(text);
    setEmoLog(p => [...p, { emo: em.emo, color: em.color, date: new Date().toISOString() }]);

    const uMsg = { role: "user", content: text, time: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }) };
    const nm = [...msgs, uMsg];
    setMsgs(nm); setInput(""); setLoading(true);

    try {
      const sys = genSystemPrompt(curChat.mbti, curChat.style);
      const apiMsgs = nm.slice(-20).map(m => ({ role: m.role === "user" ? "user" : "assistant", content: m.content }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMsgs, systemPrompt: sys }),
      });
      const data = await res.json();
      const aiText = data.text || "앗, 잠깐 오류가 났어! 다시 말해줄래? 🥲";

      const aMsg = { role: "assistant", content: aiText, time: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }) };
      const um = [...nm, aMsg];
      setMsgs(um);
      setChats(p => p.map(c => c.id === curId ? { ...c, messages: um, updatedAt: new Date().toISOString() } : c));

      if (!curChat.title) generateTitle(curId, text);
    } catch {
      const eMsg = { role: "assistant", content: "연결이 잠깐 끊겼어! 다시 한번 말해줄래? 🥲", time: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }) };
      const um = [...nm, eMsg];
      setMsgs(um);
      setChats(p => p.map(c => c.id === curId ? { ...c, messages: um, updatedAt: new Date().toISOString() } : c));
    }
    setLoading(false);
  }

  function endConvo() {
    const card = CARDS[Math.floor(Math.random() * CARDS.length)];
    const act = ACTIONS[Math.floor(Math.random() * ACTIONS.length)];
    setEncData({ ...card, action: act }); setShowEnc(true);
  }

  function relTime(iso) {
    if (!iso) return "";
    const d = Date.now() - new Date(iso).getTime(), m = Math.floor(d / 60000);
    if (m < 1) return "방금"; if (m < 60) return `${m}분 전`;
    const h = Math.floor(m / 60); if (h < 24) return `${h}시간 전`;
    return `${Math.floor(h / 24)}일 전`;
  }

  function emoStats() {
    const c = {}; emoLog.forEach(e => { c[e.emo] = (c[e.emo] || 0) + 1; });
    return Object.entries(c).map(([emo, cnt]) => {
      const m = EMO_MAP.find(x => x.emo === emo);
      return { emo, cnt, color: m?.color || "#A0937D" };
    }).sort((a, b) => b.cnt - a.cnt);
  }
  function weekChart() {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const k = d.toISOString().slice(0, 10);
      const l = ["일","월","화","수","목","금","토"][d.getDay()];
      days.push({ name: l, 대화수: emoLog.filter(e => e.date.slice(0, 10) === k).length });
    }
    return days;
  }

  if (!mounted) return null;

  return (
    <>
      <style>{`
:root{--bg:#FAF6F1;--card:#FFF;--pri:#E0915A;--pri-l:#F5D5B8;--pri-d:#C67840;--txt:#3D2E1F;--txt-l:#8A7968;--txt-m:#B5A898;--bub-u:#E0915A;--bub-a:#F0EBE3;--danger:#D4574B;--border:#E8E0D6;--sh:0 2px 12px rgba(61,46,31,.06);--sh-l:0 8px 32px rgba(61,46,31,.1);}
.app{font-family:'Noto Sans KR',sans-serif;background:var(--bg);color:var(--txt);height:100vh;height:100dvh;width:100%;max-width:480px;margin:0 auto;display:flex;flex-direction:column;position:relative;overflow:hidden;}
@keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
@keyframes slideIn{from{opacity:0;transform:translateX(30px)}to{opacity:1;transform:translateX(0)}}
@keyframes popIn{0%{opacity:0;transform:scale(.85) translateY(20px)}100%{opacity:1;transform:scale(1) translateY(0)}}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes pulse{0%,100%{opacity:.4}50%{opacity:1}}
.hdr{padding:14px 18px;display:flex;align-items:center;gap:12px;border-bottom:1px solid var(--border);background:var(--card);z-index:10;min-height:56px;}
.hdr-t{font-size:17px;font-weight:700;}.hdr-s{font-size:11px;color:var(--txt-l);}
.bbtn{background:none;border:none;font-size:20px;cursor:pointer;padding:4px 8px;border-radius:8px;color:var(--txt);}.bbtn:hover{background:var(--pri-l);}
.scr{flex:1;overflow-y:auto;padding:14px 16px;}
.ci{display:flex;align-items:center;gap:12px;padding:15px;background:var(--card);border-radius:16px;margin-bottom:9px;cursor:pointer;border:1px solid var(--border);transition:all .15s;animation:fadeIn .3s ease-out;}.ci:hover{border-color:var(--pri);box-shadow:var(--sh);transform:translateY(-1px);}
.av{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:24px;flex-shrink:0;position:relative;background:var(--pri-l);}
.badge{position:absolute;bottom:-2px;right:-2px;font-size:12px;background:var(--card);border-radius:50%;width:20px;height:20px;display:flex;align-items:center;justify-content:center;border:1.5px solid var(--border);}
.ci-info{flex:1;min-width:0;}.ci-name{font-weight:600;font-size:14px;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.ci-prev{font-size:12px;color:var(--txt-l);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.ci-time{font-size:10px;color:var(--txt-m);}
.tab{display:flex;border-top:1px solid var(--border);background:var(--card);padding:4px 0 env(safe-area-inset-bottom,6px);}.tab-i{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:9px 0;background:none;border:none;cursor:pointer;font-size:10px;color:var(--txt-m);font-family:inherit;}.tab-i.on{color:var(--pri);}.tab-ic{font-size:20px;}
.mgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;padding:16px;}
.mc{background:var(--card);border:2px solid var(--border);border-radius:14px;padding:12px 4px;text-align:center;cursor:pointer;transition:all .2s;}.mc:hover{border-color:var(--pri);transform:translateY(-2px);box-shadow:var(--sh);}.mc.sel{border-color:var(--pri);background:var(--pri-l);}.mc-e{font-size:26px;display:block;margin-bottom:4px;}.mc-l{font-size:12px;font-weight:700;}.mc-d{font-size:8px;color:var(--txt-l);margin-top:2px;line-height:1.2;}
.ss{padding:20px;display:flex;flex-direction:column;gap:14px;}.sc{background:var(--card);border:2px solid var(--border);border-radius:18px;padding:24px 20px;cursor:pointer;transition:all .2s;text-align:center;}.sc:hover{border-color:var(--pri);transform:translateY(-2px);box-shadow:var(--sh-l);}.sc-e{font-size:44px;margin-bottom:10px;display:block;}.sc-t{font-size:17px;font-weight:700;margin-bottom:5px;}.sc-d{font-size:12px;color:var(--txt-l);line-height:1.6;}
.ca{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:9px;scroll-behavior:smooth;}
.mr{display:flex;animation:fadeIn .25s ease-out;}.mr.u{justify-content:flex-end;}.mr.a{justify-content:flex-start;gap:7px;align-items:flex-end;}
.m-av{width:34px;height:34px;border-radius:11px;background:var(--pri-l);display:flex;align-items:center;justify-content:center;font-size:17px;flex-shrink:0;}
.mb{max-width:75%;padding:10px 15px;border-radius:17px;font-size:13.5px;line-height:1.65;word-break:break-word;white-space:pre-wrap;}.mb.u{background:var(--bub-u);color:#fff;border-bottom-right-radius:4px;}.mb.a{background:var(--bub-a);color:var(--txt);border-bottom-left-radius:4px;}
.mt{font-size:9px;color:var(--txt-m);margin-top:3px;padding:0 4px;}.mr.u .mt{text-align:right;}
.td{display:flex;gap:5px;padding:10px 14px;align-items:center;}.dot{width:7px;height:7px;border-radius:50%;background:var(--txt-m);animation:pulse 1.2s ease-in-out infinite;}.dot:nth-child(2){animation-delay:.2s;}.dot:nth-child(3){animation-delay:.4s;}
.inp-area{padding:10px 14px;background:var(--card);border-top:1px solid var(--border);display:flex;gap:9px;align-items:flex-end;}
.inp{flex:1;border:1.5px solid var(--border);border-radius:20px;padding:10px 16px;font-size:13.5px;font-family:inherit;resize:none;outline:none;max-height:90px;line-height:1.5;background:var(--bg);}.inp:focus{border-color:var(--pri);}.inp::placeholder{color:var(--txt-m);}
.sbtn{width:42px;height:42px;border-radius:50%;background:var(--pri);color:#fff;border:none;font-size:17px;cursor:pointer;flex-shrink:0;display:flex;align-items:center;justify-content:center;}.sbtn:disabled{opacity:.35;cursor:default;}.sbtn:not(:disabled):hover{background:var(--pri-d);transform:scale(1.05);}
.ebtn{background:none;border:none;color:var(--txt-m);font-size:11px;cursor:pointer;font-family:inherit;padding:4px 8px;}.ebtn:hover{color:var(--danger);}
.ov{position:absolute;inset:0;background:rgba(61,46,31,.7);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;z-index:100;padding:18px;}
.s-card{background:#fff;border-radius:22px;padding:32px 24px;text-align:center;max-width:340px;width:100%;box-shadow:var(--sh-l);animation:popIn .4s ease-out;}.s-icon{font-size:44px;margin-bottom:14px;display:block;}.s-title{font-size:18px;font-weight:700;margin-bottom:10px;color:var(--danger);}.s-body{font-size:13px;color:var(--txt-l);line-height:1.7;margin-bottom:20px;}.s-num{display:block;padding:12px;background:#FFF0EE;border-radius:12px;margin-bottom:8px;font-weight:700;font-size:15px;color:var(--danger);text-decoration:none;}.s-close{margin-top:16px;background:var(--txt);color:#fff;border:none;padding:12px 28px;border-radius:12px;font-size:13px;cursor:pointer;font-family:inherit;font-weight:600;}
.e-card{background:linear-gradient(145deg,#FFF8F0,#FFF2E5);border-radius:24px;padding:36px 24px;text-align:center;max-width:320px;width:100%;box-shadow:var(--sh-l);animation:popIn .5s ease-out;}.e-emoji{font-size:56px;display:block;margin-bottom:16px;animation:float 3s ease-in-out infinite;}.e-msg{font-size:18px;font-weight:700;line-height:1.5;margin-bottom:8px;}.e-sub{font-size:13px;color:var(--txt-l);margin-bottom:6px;line-height:1.5;}.e-act{margin-top:16px;padding:12px 18px;background:var(--pri-l);border-radius:12px;font-size:13px;color:var(--pri-d);font-weight:600;line-height:1.5;}.e-close{margin-top:16px;background:var(--pri);color:#fff;border:none;padding:12px 36px;border-radius:14px;font-size:14px;cursor:pointer;font-family:inherit;font-weight:600;}.e-close:hover{background:var(--pri-d);}
.st-sec{background:var(--card);border-radius:18px;padding:20px;margin-bottom:14px;border:1px solid var(--border);}.st-t{font-size:15px;font-weight:700;margin-bottom:14px;}
.eb-row{display:flex;align-items:center;gap:9px;margin-bottom:10px;}.eb-label{width:38px;font-size:12px;font-weight:500;flex-shrink:0;}.eb-bg{flex:1;height:22px;background:var(--bg);border-radius:11px;overflow:hidden;}.eb-fill{height:100%;border-radius:11px;transition:width .6s ease-out;min-width:2px;}.eb-cnt{font-size:11px;color:var(--txt-m);width:26px;text-align:right;}
.empty{text-align:center;padding:44px 20px;color:var(--txt-m);}.empty-e{font-size:44px;margin-bottom:14px;display:block;}.empty-t{font-size:13px;line-height:1.6;}
.prem{background:linear-gradient(135deg,#3D2E1F,#5A4332);color:#fff;border-radius:14px;padding:18px;margin:10px 0;text-align:center;}.prem-t{font-size:14px;font-weight:700;margin-bottom:5px;}.prem-d{font-size:11px;opacity:.8;margin-bottom:12px;}.prem-b{background:var(--pri);color:#fff;border:none;padding:9px 22px;border-radius:10px;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;}
.new-btn{background:var(--pri);color:#fff;border:none;border-radius:26px;padding:13px 26px;font-size:14px;font-weight:600;cursor:pointer;font-family:inherit;box-shadow:0 4px 16px rgba(224,145,90,.3);display:flex;align-items:center;gap:7px;margin:14px auto;}.new-btn:hover{background:var(--pri-d);}
.del-btn{background:none;border:none;font-size:13px;color:var(--txt-m);cursor:pointer;padding:2px 6px;}.del-btn:hover{color:var(--danger);}
.auth-screen{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px 24px;text-align:center;}
.auth-logo{font-size:56px;margin-bottom:6px;}.auth-title{font-size:26px;font-weight:700;margin-bottom:2px;}.auth-sub{font-size:13px;color:var(--txt-l);margin-bottom:28px;line-height:1.6;}
.auth-form{width:100%;max-width:340px;display:flex;flex-direction:column;gap:10px;}
.auth-input{width:100%;border:1.5px solid var(--border);border-radius:13px;padding:13px 16px;font-size:14px;font-family:inherit;outline:none;background:var(--card);}.auth-input:focus{border-color:var(--pri);}.auth-input::placeholder{color:var(--txt-m);}
.auth-btn{background:var(--pri);color:#fff;border:none;padding:14px;border-radius:13px;font-size:15px;font-weight:600;cursor:pointer;font-family:inherit;width:100%;margin-top:6px;}.auth-btn:hover{background:var(--pri-d);}
.auth-switch{font-size:13px;color:var(--txt-l);margin-top:18px;}.auth-switch span{color:var(--pri);font-weight:600;cursor:pointer;text-decoration:underline;}
.auth-error{font-size:12px;color:var(--danger);margin-top:4px;text-align:left;padding:0 4px;}
.welcome-features{width:100%;max-width:340px;display:flex;gap:10px;margin-bottom:28px;}.welcome-feat{flex:1;background:var(--card);border:1px solid var(--border);border-radius:14px;padding:16px 10px;text-align:center;}.welcome-feat-emoji{font-size:24px;display:block;margin-bottom:6px;}.welcome-feat-text{font-size:10px;color:var(--txt-l);line-height:1.4;}
.user-badge{display:flex;align-items:center;gap:6px;background:var(--pri-l);padding:4px 10px 4px 6px;border-radius:20px;font-size:11px;font-weight:500;color:var(--pri-d);cursor:pointer;}.user-badge:hover{opacity:.8;}
      `}</style>
      <div className="app">
        {screen === "welcome" && (
          <div className="auth-screen" style={{animation:"fadeIn .4s ease-out"}}>
            <div className="auth-logo">🗑️</div>
            <div className="auth-title">감쓰</div>
            <div className="auth-sub">감정쓰레기통</div>
            <div className="welcome-features">
              <div className="welcome-feat"><span className="welcome-feat-emoji">🤫</span><div className="welcome-feat-text">완벽한<br/>비밀보장</div></div>
              <div className="welcome-feat"><span className="welcome-feat-emoji">🎭</span><div className="welcome-feat-text">MBTI별<br/>맞춤 친구</div></div>
              <div className="welcome-feat"><span className="welcome-feat-emoji">💬</span><div className="welcome-feat-text">내가 원하는<br/>반응</div></div>
            </div>
            <div className="auth-form">
              <button className="auth-btn" onClick={()=>{setAuthMode("signup");setAuthError("");setAuthForm({nickname:"",email:"",password:""});setScreen("auth");}}>회원가입</button>
              <button className="auth-btn" style={{background:"var(--card)",color:"var(--txt)",border:"1.5px solid var(--border)"}} onClick={()=>{setAuthMode("login");setAuthError("");setAuthForm({nickname:"",email:"",password:""});setScreen("auth");}}>로그인</button>
            </div>
            <div style={{fontSize:10,color:"var(--txt-m)",marginTop:24,lineHeight:1.5}}>이 서비스는 전문 상담을 대체하지 않습니다.</div>
          </div>
        )}
        {screen === "auth" && (
          <div className="auth-screen" style={{animation:"slideIn .3s ease-out"}}>
            <div className="auth-logo">🗑️</div>
            <div className="auth-title">{authMode==="signup"?"회원가입":"로그인"}</div>
            <div className="auth-sub">{authMode==="signup"?"감쓰에 오신 걸 환영해요!":"다시 만나서 반가워요!"}</div>
            <div className="auth-form">
              {authMode==="signup"&&<input className="auth-input" placeholder="닉네임" value={authForm.nickname} onChange={e=>setAuthForm(p=>({...p,nickname:e.target.value}))}/>}
              <input className="auth-input" type="email" placeholder="이메일" value={authForm.email} onChange={e=>setAuthForm(p=>({...p,email:e.target.value}))}/>
              <input className="auth-input" type="password" placeholder="비밀번호 (6자 이상)" value={authForm.password} onChange={e=>setAuthForm(p=>({...p,password:e.target.value}))} onKeyDown={e=>e.key==="Enter"&&(authMode==="signup"?handleSignup():handleLogin())}/>
              {authError&&<div className="auth-error">⚠️ {authError}</div>}
              <button className="auth-btn" onClick={authMode==="signup"?handleSignup:handleLogin}>{authMode==="signup"?"가입하기":"로그인"}</button>
            </div>
            <div className="auth-switch">
              {authMode==="signup"?<>이미 계정이 있나요? <span onClick={()=>{setAuthMode("login");setAuthError("");}}>로그인</span></>:<>계정이 없나요? <span onClick={()=>{setAuthMode("signup");setAuthError("");}}>회원가입</span></>}
            </div>
            <button className="bbtn" style={{marginTop:12,fontSize:13,color:"var(--txt-m)"}} onClick={()=>setScreen("welcome")}>← 돌아가기</button>
          </div>
        )}
        {screen === "home" && (<>
          <div className="hdr">
            <span style={{fontSize:22}}>🗑️</span>
            <div><div className="hdr-t">감쓰</div><div className="hdr-s">감정쓰레기통</div></div>
            <div style={{flex:1}}/>
            {user&&<div className="user-badge" onClick={handleLogout}><span>😊</span> {user.nickname} ▾</div>}
          </div>
          {tab==="chat"?(<div className="scr">
            {chats.length===0?(<div className="empty"><span className="empty-e">💬</span><div className="empty-t">아직 대화가 없어요.<br/>아래 버튼을 눌러 시작해보세요!</div></div>
            ):chats.map(c=>(<div key={c.id} className="ci" onClick={()=>openChat(c.id)}>
              <div className="av">{MBTI_EMOJIS[c.mbti]}<span className="badge">{c.style==="solve"?"💡":"❤️"}</span></div>
              <div className="ci-info"><div className="ci-name">{chatTitle(c)}</div><div className="ci-prev">{c.messages?.length>0?c.messages[c.messages.length-1].content.slice(0,40):"대화를 시작해보세요"}</div></div>
              <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4}}>
                <div className="ci-time">{relTime(c.updatedAt)}</div>
                <button className="del-btn" onClick={e=>{e.stopPropagation();delChat(c.id);}}>✕</button>
              </div>
            </div>))}
            {!isPrem&&chats.length>=1&&(<div className="prem"><div className="prem-t">✨ 채팅방 추가가 필요해요</div><div className="prem-d">무료는 채팅방 1개까지. 프리미엄으로 무제한!</div><button className="prem-b" onClick={()=>setIsPrem(true)}>프리미엄 시작하기 · 월 ₩4,400</button></div>)}
            {(isPrem||chats.length<1)&&<button className="new-btn" onClick={startNew}><span style={{fontSize:18}}>+</span> 새 대화 시작하기</button>}
          </div>):(<div className="scr">
            {(()=>{const st=emoStats(),wk=weekChart(),mx=Math.max(...st.map(s=>s.cnt),1);return(<>
              <div className="st-sec"><div className="st-t">📈 이번 주 대화 추이</div>{emoLog.length===0?<div style={{textAlign:"center",padding:"18px 0",color:"var(--txt-m)",fontSize:12}}>아직 대화 기록이 없어요</div>:<ResponsiveContainer width="100%" height={150}><AreaChart data={wk}><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#E0915A" stopOpacity={.3}/><stop offset="95%" stopColor="#E0915A" stopOpacity={0}/></linearGradient></defs><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize:11,fill:"#8A7968"}}/><YAxis hide allowDecimals={false}/><Tooltip contentStyle={{borderRadius:10,border:"1px solid #E8E0D6",fontSize:12}}/><Area type="monotone" dataKey="대화수" stroke="#E0915A" strokeWidth={2} fill="url(#cg)"/></AreaChart></ResponsiveContainer>}</div>
              <div className="st-sec"><div className="st-t">🎭 감정 분포</div>{st.length===0?<div style={{textAlign:"center",padding:"18px 0",color:"var(--txt-m)",fontSize:12}}>대화를 하면 감정이 기록돼요</div>:st.map(s=><div key={s.emo} className="eb-row"><span className="eb-label">{s.emo}</span><div className="eb-bg"><div className="eb-fill" style={{width:`${(s.cnt/mx)*100}%`,background:s.color}}/></div><span className="eb-cnt">{s.cnt}회</span></div>)}</div>
              <div className="st-sec" style={{textAlign:"center"}}><div style={{fontSize:32,marginBottom:6}}>🗑️</div><div style={{fontSize:13,color:"var(--txt-l)",lineHeight:1.6}}>총 <b style={{color:"var(--pri)"}}>{emoLog.length}</b>개의 감정을 감쓰에 쏟아냈어요</div></div>
            </>)})()}
          </div>)}
          <div className="tab"><button className={`tab-i ${tab==="chat"?"on":""}`} onClick={()=>setTab("chat")}><span className="tab-ic">💬</span>대화</button><button className={`tab-i ${tab==="stats"?"on":""}`} onClick={()=>setTab("stats")}><span className="tab-ic">📊</span>감정 통계</button></div>
        </>)}
        {screen === "mbti" && (
          <div style={{display:"flex",flexDirection:"column",flex:1,animation:"slideIn .3s ease-out"}}>
            <div className="hdr"><button className="bbtn" onClick={()=>setScreen("home")}>←</button><div><div className="hdr-t">친구 성격 고르기</div><div className="hdr-s">어떤 MBTI 친구와 대화할까요?</div></div></div>
            <div style={{flex:1,overflowY:"auto"}}><div className="mgrid">{MBTI_TYPES.map(m=><div key={m} className={`mc ${selMbti===m?"sel":""}`} onClick={()=>{setSelMbti(m);setScreen("style");}}><span className="mc-e">{MBTI_EMOJIS[m]}</span><div className="mc-l">{m}</div><div className="mc-d">{MBTI_NAMES[m]}</div></div>)}</div></div>
          </div>
        )}
        {screen === "style" && (
          <div style={{display:"flex",flexDirection:"column",flex:1,animation:"slideIn .3s ease-out"}}>
            <div className="hdr"><button className="bbtn" onClick={()=>setScreen("mbti")}>←</button><div><div className="hdr-t">{MBTI_EMOJIS[selMbti]} {selMbti} 친구</div><div className="hdr-s">어떤 스타일이 좋아요?</div></div></div>
            <div style={{flex:1,display:"flex",flexDirection:"column",justifyContent:"center"}}><div className="ss">
              <div className="sc" onClick={()=>pickStyle("solve")}><span className="sc-e">💡</span><div className="sc-t">해결형 친구</div><div className="sc-d">공감도 해주지만, 실질적인 해결 방법이나<br/>행동을 제안해주는 친구</div></div>
              <div className="sc" onClick={()=>pickStyle("comfort")}><span className="sc-e">❤️</span><div className="sc-t">위로형 친구</div><div className="sc-d">해결책보다는 내 감정에 집중하고<br/>충분히 공감해주는 친구</div></div>
            </div></div>
          </div>
        )}
        {screen === "chat" && (
          <div style={{display:"flex",flexDirection:"column",flex:1}}>
            <div className="hdr">
              <button className="bbtn" onClick={()=>{setScreen("home");setTab("chat");}}>←</button>
              <div className="av" style={{width:38,height:38,fontSize:18,borderRadius:11}}>{MBTI_EMOJIS[curChat?.mbti]}<span className="badge" style={{width:17,height:17,fontSize:10}}>{curChat?.style==="solve"?"💡":"❤️"}</span></div>
              <div style={{flex:1,minWidth:0}}><div className="hdr-t" style={{fontSize:14,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{curChat&&chatTitle(curChat)}</div><div className="hdr-s">{MBTI_NAMES[curChat?.mbti]}</div></div>
              <button className="ebtn" onClick={endConvo}>마무리</button>
            </div>
            <div className="ca">
              {msgs.length===0&&<div style={{textAlign:"center",padding:"36px 20px",color:"var(--txt-m)"}}><div style={{fontSize:38,marginBottom:10}}>{MBTI_EMOJIS[curChat?.mbti]}</div><div style={{fontSize:13,lineHeight:1.6}}>오늘 무슨 일이 있었는지<br/>편하게 이야기해줘!</div></div>}
              {msgs.map((m,i)=><div key={i}><div className={`mr ${m.role==="user"?"u":"a"}`}>{m.role!=="user"&&<div className="m-av">{MBTI_EMOJIS[curChat?.mbti]}</div>}<div><div className={`mb ${m.role==="user"?"u":"a"}`}>{m.content}</div><div className="mt">{m.time}</div></div></div></div>)}
              {loading&&<div className="mr a"><div className="m-av">{MBTI_EMOJIS[curChat?.mbti]}</div><div className="mb a"><div className="td"><div className="dot"/><div className="dot"/><div className="dot"/></div></div></div>}
              <div ref={endRef}/>
            </div>
            <div className="inp-area">
              <textarea className="inp" rows={1} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}}} placeholder="여기에 이야기해줘..."/>
              <button className="sbtn" onClick={send} disabled={!input.trim()||loading}>↑</button>
            </div>
            {showSafety&&<div className="ov"><div className="s-card"><span className="s-icon">🫂</span><div className="s-title">잠깐, 괜찮아?</div><div className="s-body">네 마음이 많이 힘든 것 같아서 걱정돼.<br/>혼자 감당하기 힘들면 전문가의 도움을 받을 수 있어.</div><a className="s-num" href="tel:1393">📞 자살예방상담전화 1393</a><a className="s-num" href="tel:15770199">📞 정신건강위기상담 1577-0199</a><a className="s-num" href="tel:112" style={{color:"#C67840",background:"#FFF5EC"}}>🚨 긴급 신고 112</a><button className="s-close" onClick={()=>setShowSafety(false)}>대화로 돌아가기</button></div></div>}
            {showEnc&&encData&&<div className="ov" style={{background:"rgba(61,46,31,.6)"}}><div className="e-card"><span className="e-emoji">{encData.emoji}</span><div className="e-msg">{encData.msg}</div><div className="e-sub">{encData.sub}</div><div className="e-act">💡 {encData.action}</div><button className="e-close" onClick={()=>{setShowEnc(false);setScreen("home");setTab("chat");}}>닫기</button></div></div>}
          </div>
        )}
      </div>
    </>
  );
}
