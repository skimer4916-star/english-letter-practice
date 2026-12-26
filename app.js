{
const D = window.LETTER_DATA, E = window.Engine;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const STAGES = [
  ["전체 보기", "모범 서신을 보면서 그대로 칩니다. 처음 한두 번만 합니다."],
  ["표현 빈칸", "외울 고정 표현 자리만 비어 있습니다. 바꿔 넣는 값(행사명·날짜 등)은 보입니다."],
  ["첫 단어만", "문단마다 첫 단어만 보입니다."],
  ["구조표만", "문단 이름만 보입니다."],
  ["빈 화면", "상황 설명만 보고 전체를 씁니다. 여기서 통과해야 그 유형이 끝납니다."]
];


/* ---------- 반 서신: 줄 데이터를 서신 유형으로 ---------- */
const C = window.CLASS_DATA;
const KEYLBL = { sender: "발신자", date: "날짜", sal: "받는 사람", subject: "제목", greet: "첫인사", event: "행사 안내", aim: "행사 목적", request: "요청", info: "안내", dhead: "세부사항 제목", send: "회신 안내", contact: "담당자", share: "공유 부탁", offer: "문의 안내", thanks: "마지막 인사", look: "회신 기대", close: "맺음말", sign: "서명", ini: "이니셜", encl: "첨부" };
const CLOSINGS = ["Kind regards,", "With the highest regards,", "Respectfully yours,", "Respectfully,", "With warmest regards,", "With kindest regards,", "With best regards,", "Best regards,", "Warm regards,", "Sincerely yours,", "Sincerely,", "Yours sincerely,", "Yours faithfully,", "With appreciation,"];
function parseLetter(lines) {
  const cnt = {};
  return lines.map(line => {
    const [k0, text, memo] = line.split("|");
    let k = k0, personal = false, supplied = false;
    if (k[0] === "*") { personal = true; k = k.slice(1); }
    if (k[0] === "+") { supplied = true; k = k.slice(1); }
    cnt[k] = (cnt[k] || 0) + 1;
    const head = text.split(":")[0].replace(/[{}\[\]]/g, "").trim();
    const label = k === "d" ? "세부: " + head : k === "f" ? "신청서: " + head : (KEYLBL[k] || k) + (cnt[k] > 1 ? " " + cnt[k] : "");
    const key = (k === "d" || k === "f" || cnt[k] > 1) ? k + cnt[k] : k;
    const fix = memo && /^원문/.test(memo) ? memo : "";
    const note = memo && !fix ? memo : "";
    return { k, key, label, text: text.replace(/⏎/g, "\n"), personal, supplied, fix, note };
  });
}
function makeSlots(rows, alts) {
  const v = {}; let n = 0;
  const slots = rows.map(r => {
    const tpl = r.text.replace(/\{([^}]*)\}/g, (m, val) => { const key = "x" + (n++); v[key] = val; return "{" + key + "}"; });
    const opts = [tpl];
    (typeof alts[r.k] === "function" ? alts[r.k](tpl, v) : alts[r.k] || []).forEach(a => { if (a !== tpl && a !== E.fill(tpl, v) && E.fill(a, v) !== E.fill(tpl, v) && !opts.includes(a)) opts.push(a); });
    return { key: r.key, label: r.label, options: opts, req: true, row: r };
  });
  // 모범 서신 줄 띄움
  const ci = slots.findIndex(s => s.row.k === "close");
  slots.forEach((s, i) => {
    const k = s.row.k, nx = slots[i + 1] && slots[i + 1].row.k;
    let a = 0;
    if (k === "sender" || k === "date") a = 2;
    else if (k === "sal" || k === "subject") a = 1;
    else if (i === ci - 1 || k === "close") a = 2;
    else if (k === "sign") a = 1;
    else if (k === "ini") a = 0;
    else if (k === "encl") a = 1;
    else if (k === "d" || k === "f" || k === "dhead") a = (nx && nx !== k && !(k === "dhead" && nx === "d")) ? 1 : 0;
    else if (k !== "d" && nx === "f") a = 1;
    else a = 1; // 본문 문단 사이는 한 줄 비움
    s.after = a;
  });
  const keyOf = kk => (slots.find(s => s.row.k === kk) || {}).key;
  const si = slots.findIndex(s => s.row.k === "subject");
  const layout = [[keyOf("sender"), keyOf("date"), 2], [keyOf("date"), keyOf("sal"), 2], [keyOf("sal"), keyOf("subject"), 1]];
  if (si >= 0 && slots[si + 1]) layout.push([keyOf("subject"), slots[si + 1].key, 1]);
  if (ci > 0) { layout.push([slots[ci - 1].key, keyOf("close"), 2]); layout.push([keyOf("close"), keyOf("sign"), 2]); }
  if (keyOf("ini")) layout.push([keyOf("sign"), keyOf("ini"), 1]);
  return { slots, v, layout: layout.filter(r => r[0] && r[1]) };
}
// more: 같은 구조의 다른 상황들 [{ko, lines, facts, made, src}]
function letterType(id, name, desc, rows, ko, alts, more, info) {
  const m0 = makeSlots(rows, alts);
  const vals0 = Object.values(m0.v);
  const sc = Object.assign({ ko: ko || `${name} 서신을 외워서 써 보세요. 모범 서신에서 노란 글씨가 문제마다 바뀌는 값이에요.`, v: m0.v, slots: m0.slots, layout: m0.layout }, info || {});
  const scs = [sc].concat((more || []).map(x => { const m = makeSlots(parseLetter(x.lines), alts); return { ko: x.ko, facts: x.facts, made: x.made, src: x.src, v: m.v, slots: m.slots, layout: m.layout }; }));
  return { id, name, desc, fullBlock: true, layout: m0.layout, scenarios: scs, build: s => (s && s.slots) || m0.slots, rows };
}
const GREETS = [];
C.letters.forEach(L => Object.entries(L.byPerson).forEach(([pid, lines]) => parseLetter(lines).forEach(r => { if (r.k === "greet" && !/[{}]/.test(r.text) && !GREETS.includes(r.text)) GREETS.push(r.text); })));
// 자리마다 정답으로 인정하는 다른 표현 (공식 서신에 쓸 수 있고 짧고 쉬운 것, 수업 규칙: Please·Kindly·Feel free 명령형은 빼고 We would ~)
const ALTS = {
  close: CLOSINGS,
  greet: ["We hope this letter finds you well.", "We would like to extend our warmest greetings to you.", "We wish you continued success."],
  offer: ["We would be happy to answer any questions you may have.", "Should you have any questions, we would be happy to help.", "If you need further information, we would be glad to help."],
  thanks: ["We would like to thank you once again for your kind cooperation.", "Thank you for your kind cooperation.", "Thank you for your time and consideration."],
  look: ["We look forward to hearing from you.", "We look forward to your reply.", "We look forward to working with you."]
};
const ALTS_FB = Object.assign({}, ALTS, {
  greet: ["We deeply appreciate your department's hard work and wish you continued success."].concat(ALTS.greet),
  sal: ["To Whom It May Concern,", "Dear Sir or Madam,"],
  request: ["We would be grateful if you could provide the following food and beverage services:", "We would appreciate it if you could send us a quotation for the following:", "We kindly request a quotation as follows."],
  send: ["We would appreciate it if you could send the quotation to the contact person above.", "We would be grateful if you could send us the quotation by the reply deadline."]
});
const ALTS_REG = Object.assign({}, ALTS, {
  sal: ["Dear Members,", "Dear Valued Members,", "To Whom It May Concern,"],
  subject: ["SUBJECT: Request for Registration", "SUBJECT: Registration Information", "SUBJECT: Invitation to Register"],
  request: ["We would be grateful if you could register for the conference by completing the attached registration application.", "We kindly request your registration as follows.", "We would appreciate it if you could complete the attached registration application."],
  send: ["We would appreciate it if you could send the completed registration application to the contact person above.", "We would be grateful if you could return the completed form by the registration deadline."],
  look: ALTS.look.concat(["We look forward to seeing you at the conference."])
});
// 장소의 in 위치: 두 형태 모두 정답 (수업 규칙은 in을 맨 뒤 국가 앞에: at BEXCO, Busan, in the Republic of Korea)
const theOf = c => /^(Republic|United)/.test(String(c || "")) ? "the " : "";
function inSwap(tpl, v) {
  const out = []; let m;
  if ((m = tpl.match(/at \{(x\d+)\}, \{(x\d+)\}, in (the )?\{(x\d+)\}/))) out.push(tpl.replace(m[0], `at {${m[1]}} in {${m[2]}}, {${m[4]}}`));
  if ((m = tpl.match(/at \{(x\d+)\} in \{(x\d+)\}, \{(x\d+)\}/))) out.push(tpl.replace(m[0], `at {${m[1]}}, {${m[2]}}, in ${theOf(v[m[3]])}{${m[3]}}`));
  if ((m = tpl.match(/at \{(x\d+)\}, in \{(x\d+)\}, \{(x\d+)\}/))) { out.push(tpl.replace(m[0], `at {${m[1]}} in {${m[2]}}, {${m[3]}}`)); out.push(tpl.replace(m[0], `at {${m[1]}}, {${m[2]}}, in ${theOf(v[m[3]])}{${m[3]}}`)); }
  return out;
}
const INV_REQ = ["We would be honored to invite you as a speaker at", "We would like to invite you to speak at", "It is our great pleasure to invite you as a speaker at"];
const ALTS_INV = Object.assign({}, ALTS, {
  greet: ["We deeply appreciate your company's hard work and wish you continued success."].concat(ALTS.greet),
  event: inSwap,
  request: tpl => { const h = INV_REQ.find(x => tpl.startsWith(x)); return h ? INV_REQ.filter(x => x !== h).map(x => tpl.replace(h, x)) : []; },
  send: tpl => { const m = tpl.match(/^We would appreciate your reply by (\{x\d+\})\.$/); return m ? [`We would be grateful if you could reply by ${m[1]}.`, `We would appreciate it if you could confirm your participation by ${m[1]}.`] : []; },
  look: ALTS.look.concat(["We look forward to seeing you at the event."])
});
const altsFor = id => id === "fb" ? ALTS_FB : id === "inv" ? ALTS_INV : ALTS_REG;
// 등록 서신 기본 유형
{
  const rows = parseLetter(C.regStandard);
  const t = letterType("register", "등록 서신", "회원에게 등록 요청 + 첨부 등록신청서", rows,
    "워터 서울 국제컨퍼런스 조직위원회 명의로 회원들에게 등록을 요청하는 서신과 첨부 등록신청서를 쓰세요. 행사: The 6th Water Seoul International Conference 2026, 2026년 9월 24일(목)~26일(토), 서울 코엑스. 목적: 세계 물 정책 논의, 수자원 유망 기업의 해외 진출 지원. 프로그램: 개·폐회식과 환영연, 전체회의·심포지엄 2회·세미나 3회, 포스터 세션. 공식 언어: 영어, 한국어. 사전 등록 USD 2,000(2026년 6월 23일까지), 현장 등록 USD 2,500. 결제: 신용카드 온라인 결제, 계좌이체. 환불: 2026년 8월 23일 24:00까지, 이후 불가. 서명은 조직위원장 Sehoon Oh. 작성자는 PCO Minji Park(담당자)라서 이니셜은 위원장 대문자/작성자 소문자 순서로 씁니다.",
    Object.assign({}, ALTS_REG, { greet: ALTS_REG.greet.concat(GREETS) }), C.regMore,
    { base: true, facts: "행사 이름·날짜·장소·주최는 수업에서 받은 작성 요청 그대로", made: "영어 문장은 수업 틀과 반 답안의 공통 문장으로 만든 것이라 선생님 원문이 아니에요", src: ["12월 수업 등록 서신 작성 요청 (선생님 자료)"] });
  const qi = D.types.findIndex(x => x.id === "quote");
  D.types.splice(qi + 1, 0, t);
}
// 연사 초청 서신 기본 유형 (12월 수업, 선생님 영문 원문 없음 → 풀 블록 형식 순서로 만든 기준 서신)
{
  const rows = parseLetter(C.invStandard);
  const t = letterType("speaker", "연사 초청 서신", "연사에게 강연 초청 (행사 1년 전, 조직위원장 명의)", rows,
    "G-STAR 2026 조직위원회 명의로 게임 회사 Northwind Games(가상)의 Creative Director Ms. Emily Carter를 연사로 초청하는 서신을 쓰세요. 서신 날짜 2025년 11월 3일(연사 초청은 1년 전). 행사: 2026년 11월 19일~22일, 부산 벡스코(BEXCO). 장소는 in을 맨 뒤 국가 앞에(at BEXCO, Busan, in the Republic of Korea). 목적: 게임 산업의 새로운 가치를 만들고(create new value in the game industry), 세계 사람들과 게임의 즐거움을 나누기(share the joy of games with people around the world). 강연: 프로그램 주제 AI and Narrative in Games, 강연 주제 How AI Is Changing Game Storytelling, 형식 강연(Lecture), 예상 청중 약 300명, 2026년 11월 20일 14:00–15:00, Conference Room 1, BEXCO, Busan. 제공: 왕복 비즈니스석 항공권, 5성급 호텔 2박, 강연료 500만 원, 체류 기간 모든 식사, 공항 픽업과 호텔 셔틀. 2025년 11월 17일까지 회신 요청(2주 안). 조직위원장 Gildong Hong, 작성자 PCO Minji Park(이니셜 GH/mp).",
    ALTS_INV, C.invMore,
    { facts: "행사 이름(G-STAR 2026), 날짜(2026년 11월 19~22일), 장소(부산 벡스코)", made: "연사와 회사 이름(가상), 서신 날짜, 행사 목적 문장, 강연 주제·형식·청중·시간·방 이름, 제공 사항, 회신 기한, 조직위원장 이름. 영어 문장은 반 서신과 수업 메모로 만든 것이라 선생님 원문이 아니에요", src: ["디지털투데이 영문판: G-STAR 2026은 2026년 11월 19~22일 부산 벡스코", "코리아중앙데일리: G-Star 2026은 AI 스토리텔링이 중심"] });
  const ri = D.types.findIndex(x => x.id === "register");
  D.types.splice(ri + 1, 0, t);
}
// 꺼 둔 유형(on: false)은 화면·카드·실전·유형 고르기에서 뺌. 데이터는 ALL_TYPES에 그대로 남음
const ALL_TYPES = D.types.slice();
D.types = ALL_TYPES.filter(t => t.on !== false);
const OFF = new Set(ALL_TYPES.filter(t => t.on === false).map(t => t.id));
// 사람별 서신 유형
const PTYPES = [];
C.letters.forEach(L => C.people.forEach(p => {
  const lines = L.byPerson[p.id]; if (!lines) return;
  const ex = L.examples && L.examples[p.id];
  PTYPES.push(Object.assign(letterType(`p-${L.id}-${p.id}`, `${p.name} · ${L.title.split(" (")[0]}`, ex || "내가 쓴 서신", parseLetter(lines), null, altsFor(L.id)), { person: p, letter: L, example: ex }));
}));

// 고른 사람의 서신(식음료·등록)이 맨 앞, 그다음 기본 유형
const myTypes = () => USER && USER !== "teacher" ? PTYPES.filter(t => t.person.id === USER) : [];
const homeTypes = () => myTypes().concat(D.types);

/* ---------- 날짜 ---------- */
const pad = n => String(n).padStart(2, "0");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const korDate = s => { if (!s) return ""; const d = parse(s); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };

/* ---------- 저장 ---------- */
let cur = { type: null, stage: null, hint: 0, si: 0 };
var CARDS_READY = false;
// 이름 고르기: 기록은 이름별로 따로 저장 (풀 블록 형식 기준은 예전 키 그대로)
const UKEY = "ywl-user";
let USER = null; try { USER = localStorage.getItem(UKEY); } catch (e) {}
if (USER && USER !== "teacher" && !C.people.some(p => p.id === USER)) USER = null;
const KEY0 = "ywl-v1", DKEY0 = "ywl-drafts";
let KEY = KEY0, DKEY = DKEY0;
const userName = () => USER && USER !== "teacher" ? (C.people.find(p => p.id === USER) || {}).name : "풀 블록 형식 기준";
const DEF = { pass: 90, strict: false, examMin: 30, newPerDay: 15, typeIv: [1, 3, 7], cardIv: [1, 3, 7, 14, 30], examDate: "", sender: D.SIGN.sender, title: D.SIGN.title, org: D.SIGN.org, tel: D.SIGN.tel, email: D.SIGN.email, mode: "fullblock" };
function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
let S = {}, drafts = {};
function loadUser() {
  const sfx = USER && USER !== "teacher" ? ":" + USER : "";
  KEY = KEY0 + sfx; DKEY = DKEY0 + sfx;
  S = load(KEY) || {};
  S.settings = Object.assign({}, DEF, S.settings || {});
  S.types = S.types || {}; S.cards = S.cards || {}; S.exams = S.exams || []; S.misses = S.misses || {}; S.days = S.days || []; S.newToday = S.newToday || { date: "", n: 0 }; S.choose = S.choose || { right: 0, total: 0 };
  drafts = load(DKEY) || {};
  cur = { type: null, stage: null, hint: 0, si: 0 };
  if (CARDS_READY) buildCards();
}
function setUser(id) { sess = null; USER = id; try { localStorage.setItem(UKEY, id); } catch (e) {} loadUser(); drawWho(); }
function drawWho() { const b = document.getElementById("who"); if (b) b.textContent = USER ? `${userName()} · 바꾸기` : "이름 고르기"; }
const save = () => store(KEY, S);
const saveDrafts = () => store(DKEY, drafts);
loadUser();
window.claude?.hot?.snapshot?.(() => ({ drafts }));
function markDay() { const t = today(); if (!S.days.includes(t)) S.days.push(t); }
function cap(iv) {
  const ed = S.settings.examDate;
  if (ed && ed > today()) { const left = diffDays(today(), ed); return Math.max(1, Math.min(iv, Math.round(left * 0.2) || 1)); }
  return iv;
}
const tp = id => (S.types[id] = S.types[id] || { unlocked: 1, best: {}, done5: false, iv: 0, due: null, hints: 0, tries: 0 });

/* ---------- 서신 값과 모범 서신 ---------- */
function initials(name) { const p = String(name).trim().split(/\s+/).map(w => w[0] || ""); return p.join("").toUpperCase(); }
function vals(sc) {
  const st = S.settings;
  const sig = { sender: st.sender, title: st.title, org: st.org, tel: st.tel, email: st.email, INI: initials(st.sender) };
  sig.ini = sig.INI.toLowerCase();
  return Object.assign(sig, sc.v);
}
// 기출 서신 (유형 목록에는 넣지 않음)
const PAST = (C.past || []).map(x => Object.assign(letterType("x-" + x.id, `기출 ${x.code}`, x.cat, parseLetter(x.lines), `기출 ${x.code}: ${x.task}을 외워서 써 보세요. 행사: ${x.event}. 모범 서신에서 노란 글씨가 문제마다 바뀌는 값이에요.`, ALTS), { past: x }));
const typeById = id => D.types.find(t => t.id === id) || PTYPES.find(t => t.id === id) || PAST.find(t => t.id === id);
// 색 표시: 파란색 = 규칙(고정 표현·형식), 노란색 = 문제마다 바뀌는 값
const B = x => x ? `<span class="rule">${esc(x)}</span>` : "";
const Y = x => { if (!x) return ""; const m = String(x).match(/^(\s*)([\s\S]*?)(\s*)$/); return esc(m[1]) + (m[2] ? `<span class="val">${esc(m[2])}</span>` : "") + esc(m[3]); };
function valHTML(v) {
  v = String(v); let out = "", last = 0, m;
  const re = /\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|Mr|Ms|Mrs|Dr|Prof)\.|, /g;
  while ((m = re.exec(v))) { out += Y(v.slice(last, m.index)); out += m[0] === ", " ? B(", ") : Y(m[1]) + B("."); last = re.lastIndex; }
  return out + Y(v.slice(last));
}
// 템플릿 한 줄을 색 표시 HTML로 ({키}는 값 v에서, {값}은 그대로)
function tplHTML(tpl, v, literal) {
  return tpl.split(/(\{[^}]*\})/).map(seg => {
    const m = seg.match(/^\{([^}]*)\}$/);
    if (!m) return B(seg);
    return valHTML(literal ? m[1] : (v[m[1]] != null ? v[m[1]] : seg));
  }).join("");
}
const LEGEND = `<p class="lbl legend"><span class="rule">파란색</span> = 규칙(고정 표현·형식) · <span class="val">노란색</span> = 문제마다 바뀌는 값</p>`;
// 달 이름 바꿔 쓰기: 길게 쓴 줄이면 줄임 형태, 줄여 쓴 줄이면 긴 형태 (채점은 engine에서 같은 것으로 봄)
const M_LONG = { January: "Jan.", February: "Feb.", March: "Mar.", April: "Apr.", August: "Aug.", September: "Sep.", October: "Oct.", November: "Nov.", December: "Dec." };
const M_SHORT = { Jan: "January", Feb: "February", Mar: "March", Apr: "April", Jun: "June", Jul: "July", Aug: "August", Sep: "September", Sept: "September", Oct: "October", Nov: "November", Dec: "December" };
const RE_LONG = /\b(January|February|March|April|August|September|October|November|December)\b/g, RE_SHORT = /\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\./g;
const toShort = x => String(x).replace(RE_LONG, m => M_LONG[m]);
const toLong = x => String(x).replace(RE_SHORT, (m, k) => M_SHORT[k]);
const MONTH_NOTE_S = "달 이름을 줄여 쓴 형태예요(Sep.처럼 뒤에 마침표). 채점에서 같은 것으로 봐요.";
const MONTH_NOTE_L = "달 이름을 다 쓴 형태예요(마침표 없음). 채점에서 같은 것으로 봐요.";
// 화면에 보여 줄 자리별 표현: 원래 + 다른 표현 + 달 이름을 바꿔 쓴 같은 줄(값만 바꿔서 색 표시 유지)
function optsOf(s, v) {
  const out = s.options.map(o => ({ tpl: o, v }));
  const f = E.fill(s.options[0], v);
  const long = new RegExp(RE_LONG.source).test(f), short = new RegExp(RE_SHORT.source).test(f);
  if (long || short) {
    const fn = long ? toShort : toLong, v2 = {};
    Object.keys(v).forEach(k => v2[k] = typeof v[k] === "string" ? fn(v[k]) : v[k]);
    const tpl2 = fn(s.options[0]); const f2 = E.fill(tpl2, v2);
    if (f2 !== f && !s.options.some(o => E.fill(o, v) === f2)) out.push({ tpl: tpl2, v: v2, note: long ? MONTH_NOTE_S : MONTH_NOTE_L });
  }
  return out;
}
// 다른 표현이 있는 자리 번호 ①②… (사전처럼)
const CIRC = "①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳";
const circ = i => i < CIRC.length ? CIRC[i] : `(${i + 1})`;
// 번호 표시는 CSS 글자라 복사·채점에 섞이지 않음
const altMark = i => `<span class="altn" data-n="${circ(i)}" aria-label="다른 표현 ${i + 1}번"></span>`;
function modelHTML(t, sc, ko) {
  const v = vals(sc), sl = t.build(sc); let k = 0;
  return sl.map((s, i) => (optsOf(s, v).length > 1 ? altMark(k++) : "") + tplHTML(s.options[0], v) + (ko ? koMark(koOf(s, v), "blk") : "") + (i < sl.length - 1 ? "\n".repeat((s.after == null ? 1 : s.after) + 1) : "")).join("");
}
// 다른 표현마다 한 줄 쓰임 설명 (없으면 기본 설명)
const ALT_NOTE = {
  "To Whom It May Concern,": "받는 곳의 이름·부서를 모를 때 쓰는 공식 인사로, Dear 줄 전체를 대신해요(부서·장소 이름은 안 씀). 이번처럼 받는 곳을 알면 풀 블록 형식(Dear ~ at ~,)이 더 맞아요.",
  "Dear Sir or Madam,": "받는 사람 이름을 모를 때 쓰는 공식 인사로, Dear 줄 전체를 대신해요. 받는 곳을 알면 풀 블록 형식(Dear ~ at ~,)이 더 맞아요.",
  "Dear Members,": "회원 전체에게 보낼 때 받는 사람 줄이에요.",
  "Dear Valued Members,": "회원에게 조금 더 정중하게 부를 때 써요.",
  "SUBJECT: Request for Registration": "제목 줄. 등록을 요청한다는 뜻이에요.",
  "SUBJECT: Registration Information": "제목 줄. 등록을 안내한다는 뜻이에요.",
  "SUBJECT: Invitation to Register": "제목 줄. 등록하시라고 초대한다는 뜻이에요.",
  "We deeply appreciate your department's hard work and wish you continued success.": "수업 기준 첫인사. 부서의 노고에 감사하고 발전을 기원해요.",
  "We hope this letter finds you well.": "첫인사 문장 전체를 대신해요. 잘 지내시길 바란다는 뜻이에요.",
  "We would like to extend our warmest greetings to you.": "첫인사 문장 전체를 대신해요. 따뜻한 인사를 전한다는 뜻이에요.",
  "We wish you continued success.": "첫인사 문장 전체를 대신하는 짧은 표현이에요. 계속 잘되시길 바란다는 뜻이에요.",
  "We would be grateful if you could provide the following food and beverage services:": "요청 문장 전체를 대신해요(수업 기준). 끝 콜론 뒤에 세부사항이 와요.",
  "We would appreciate it if you could send us a quotation for the following:": "요청 문장 전체를 대신해요. 아래 내용의 견적서를 보내 달라는 뜻이에요.",
  "We kindly request a quotation as follows.": "요청 문장 전체를 대신해요. 다음과 같이 견적을 정중히 요청한다는 뜻이에요(수업 메모).",
  "We would appreciate it if you could send the quotation to the contact person above.": "회신 안내 문장 전체를 대신해요. 담당자 줄이 위에 있을 때 써요.",
  "We would be grateful if you could send us the quotation by the reply deadline.": "회신 안내 문장 전체를 대신해요. 회신 기한까지 보내 달라는 뜻이에요.",
  "We would be grateful if you could register for the conference by completing the attached registration application.": "요청 문장 전체를 대신해요. 첨부 신청서로 등록해 달라는 뜻이에요.",
  "We kindly request your registration as follows.": "요청 문장 전체를 대신해요. 다음과 같이 등록을 정중히 요청한다는 뜻이에요(수업 메모).",
  "We would appreciate it if you could complete the attached registration application.": "요청 문장 전체를 대신해요. 첨부 신청서를 작성해 달라는 짧은 표현이에요.",
  "We would appreciate it if you could send the completed registration application to the contact person above.": "회신 안내 문장 전체를 대신해요. 작성한 신청서를 위 담당자에게 보내 달라는 뜻이에요.",
  "We would be grateful if you could return the completed form by the registration deadline.": "회신 안내 문장 전체를 대신해요. 등록 기한까지 보내 달라는 뜻이에요.",
  "We would be happy to answer any questions you may have.": "문의 안내 문장 전체를 대신해요. 궁금한 점에 기꺼이 답하겠다는 뜻이에요.",
  "Should you have any questions, we would be happy to help.": "문의 안내 문장 전체를 대신해요. 궁금한 점이 있으면 돕겠다는 뜻이에요.",
  "If you need further information, we would be glad to help.": "문의 안내 문장 전체를 대신해요. 더 필요한 정보가 있으면 돕겠다는 뜻이에요.",
  "We would like to thank you once again for your kind cooperation.": "마지막 인사 문장 전체를 대신해요(수업 기준). 협조에 다시 감사한다는 뜻이에요.",
  "Thank you for your kind cooperation.": "마지막 인사를 짧게 쓸 때예요. 협조에 감사한다는 뜻이에요.",
  "Thank you for your time and consideration.": "마지막 인사 문장 전체를 대신해요. 시간 내어 검토해 주셔서 감사하다는 뜻이에요.",
  "We look forward to hearing from you.": "회신 기대 문장 전체를 대신해요. 답장을 기다린다는 뜻이에요.",
  "We look forward to your reply.": "회신 기대 문장을 짧게 쓸 때예요.",
  "We look forward to working with you.": "회신 기대 문장 전체를 대신해요. 함께 일하기를 기대한다는 뜻이에요.",
  "We look forward to seeing you at the conference.": "등록 서신에서 회신 기대 문장 대신. 행사에서 만나길 기대한다는 뜻이에요.",
  "Kind regards,": "맺음말. 무난하고 조금 부드러워요(수업 서신에 쓴 것).",
  "With the highest regards,": "맺음말. 가장 격식 있는 공문에 써요.",
  "Respectfully yours,": "맺음말. 직급이 높은 상대에게 써요.",
  "Respectfully,": "맺음말. Respectfully yours를 짧게 쓴 것이에요.",
  "With warmest regards,": "맺음말. 정중하면서 따뜻하게 맺을 때예요.",
  "With kindest regards,": "맺음말. 정중하면서 부드럽게 맺을 때예요.",
  "With best regards,": "맺음말. 공문에 무난해요.",
  "Best regards,": "맺음말. 가장 많이 써요.",
  "Warm regards,": "맺음말. 연락을 주고받은 사이에 써요.",
  "Sincerely yours,": "맺음말. 공문 기본이에요.",
  "Sincerely,": "맺음말. 미국식으로 짧게 써요.",
  "Yours sincerely,": "맺음말. 영국식, 받는 사람 이름을 알 때 써요.",
  "Yours faithfully,": "맺음말. 영국식, Dear Sir or Madam처럼 이름을 모를 때 짝으로 써요.",
  "With appreciation,": "맺음말. 감사하는 마음을 담아 맺을 때예요.",
  // 견적 요청 기본 유형 (값이 들어가는 줄)
  "{eventFull} Organizing Committee": "발신자 줄을 '조직위원회'로 풀어 쓸 때예요.",
  "{letterDateLong}": "날짜를 달 이름까지 다 쓸 때예요. 이때는 달 뒤 마침표가 없어요.",
  "I am writing to inform you that {event} will be held from {start} to {end}, at {venueName} in {city}, {country}.": "행사 안내 문장 전체를 대신해요. 쓰는 목적을 밝히며 시작하는 표현이에요.",
  "We would appreciate it if you could provide the following {services}:": "요청 문장 전체를 대신해요. grateful 대신 appreciate를 쓴 같은 뜻이에요.",
  "We kindly request a quotation for the following {services}:": "요청 문장 전체를 대신해요. 정중히 견적을 요청한다는 뜻이에요.",
  "We would be grateful if you could send the quotation to the contact person above by {deadline}.": "회신 안내 문장 전체를 대신해요. 위 담당자에게 기한까지 보내 달라는 뜻이에요.",
  "We would appreciate it if you could send us the quotation by {deadline}.": "회신 안내 문장 전체를 대신해요. 받는 곳을 '저희'로 짧게 쓴 표현이에요."
};
// 뜻과 함께 보여 줄 '언제 쓰는지' 설명 (받는 사람 줄·맺음말만)
const ALT_USE = {
  "To Whom It May Concern,": "받는 곳의 이름·부서를 모를 때 써요(부서·장소 이름은 안 씀). 받는 곳을 알면 풀 블록 형식(Dear ~ at ~,)이 더 맞아요.",
  "Dear Sir or Madam,": "받는 사람 이름을 모를 때 써요. 받는 곳을 알면 풀 블록 형식(Dear ~ at ~,)이 더 맞아요.",
  "Kind regards,": "무난하고 조금 부드러워요(수업 서신에 쓴 것).",
  "With the highest regards,": "가장 격식 있는 공문에 써요.",
  "Respectfully yours,": "직급이 높은 상대에게 써요.",
  "Respectfully,": "Respectfully yours를 짧게 쓴 것이에요.",
  "With warmest regards,": "정중하면서 따뜻하게 맺을 때 써요.",
  "With kindest regards,": "정중하면서 부드럽게 맺을 때 써요.",
  "With best regards,": "공문에 무난해요.",
  "Best regards,": "가장 많이 써요.",
  "Warm regards,": "연락을 주고받은 사이에 써요.",
  "Sincerely yours,": "공문 기본이에요.",
  "Sincerely,": "미국식으로 짧게 써요.",
  "Yours sincerely,": "받는 사람 이름을 알 때 써요.",
  "Yours faithfully,": "Dear Sir or Madam처럼 이름을 모를 때 짝으로 써요."
};
const useLine = tpl => ALT_USE[tpl] ? `<p class="lbl use">${esc(ALT_USE[tpl])}</p>` : "";
// 인사말 문장의 한국어 뜻 (인사말 파트에서 뜻을 보고 영어로 떠올리기)
const GREET_KO = {
  "We deeply appreciate your department's hard work and wish you continued success.": "귀 부서의 노고에 깊이 감사드리며, 앞으로도 계속 발전하시기를 바랍니다.",
  "We would like to extend our warmest greetings to you.": "따뜻한 인사를 드립니다.",
  "We hope this letter finds you well.": "잘 지내고 계시기를 바랍니다.",
  "We wish your company continued success and growth.": "귀사의 지속적인 성공과 발전을 기원합니다.",
  "We wish you continued success and growth.": "앞으로도 계속 성공하고 발전하시기를 기원합니다.",
  "We wish you continued success.": "앞으로도 계속 잘되시기를 바랍니다.",
  "It's nice to connect with you.": "연락드리게 되어 반갑습니다.",
  "We send our warm greetings.": "따뜻한 인사를 전합니다.",
  "We hope you are having a productive week.": "보람찬 한 주 보내고 계시기를 바랍니다.",
  "It's a pleasure to contact you.": "연락드리게 되어 기쁩니다.",
  "We hope you are doing well.": "잘 지내고 계시기를 바랍니다.",
  "We hope everything is going well for you.": "모든 일이 잘되고 있기를 바랍니다.",
  "Thank you for your pre-registration.": "사전 등록해 주셔서 감사합니다."
};
const greetKo = (s, v) => GREET_KO[E.fill(s.options[0], v || {})] || "";
// 다른 파트의 문장 뜻 (kodata.js): 문장 틀의 뜻에 그 상황의 값을 넣음
const KD = window.KO_DATA || { tpl: {}, val: {} };
function koVal(x) {
  x = String(x);
  if (KD.val[x]) return KD.val[x];
  if (/\n/.test(x)) return x.split("\n").map(koVal).join(", ");
  const m = x.match(/^24:00 on (.+)$/); if (m) return m[1] + " 24시";
  return x.replace(/^the /i, "");
}
function koFor(tpl, v) {
  if (GREET_KO[E.fill(tpl, v || {})]) return GREET_KO[E.fill(tpl, v || {})];
  const T = KD.tpl[tpl.replace(/\{[^}]*\}/g, "{}")]; if (T == null) return "";
  const vals = [...tpl.matchAll(/\{([^}]*)\}/g)].map(m => v && v[m[1]] != null ? v[m[1]] : m[1]);
  return T.replace(/\{(\d+)\}/g, (m, i) => koVal(vals[i - 1]));
}
// 옮길 뜻이 없는 줄 (발신자·날짜·서명·이니셜)
const NO_KO = new Set(["sender", "date", "sign", "ini"]);
const koSkip = s => NO_KO.has(s.row ? s.row.k : s.key);
const koOf = (s, v) => koSkip(s) ? "" : koFor(s.options[0], v);
// 뜻 표시는 CSS 글자라 채점·복사에 섞이지 않음
const koMark = (ko, cls) => ko ? `<span class="ko${cls ? " " + cls : ""}" data-ko="뜻: ${esc(ko)}"></span>` : "";
const altNote = (o, s) => ALT_NOTE[o] || (GREET_KO[o] ? "뜻: " + GREET_KO[o] : "") || (s && s.row && s.row.k === "greet" ? "첫인사 문장 전체를 대신해요. 반 친구가 쓴 첫인사예요." : "이 줄 전체를 대신해서 써도 정답이에요.");
function modelText(t, sc) {
  const v = vals(sc);
  return t.build(sc).map(s => E.fill(s.options[0], v) + "\n".repeat((s.after == null ? 1 : s.after) + 1)).join("").trim();
}

/* ---------- 카드 목록 ---------- */
const normAns = s => s.replace(/[\u2018\u2019]/g, "'").toLowerCase().replace(/_+/g, " ").replace(/[^a-z0-9&']+/g, " ").replace(/'/g, "").trim().replace(/\s+/g, " ");
const CARDS = [];
// 내 문장 카드: 고른 사람이 직접 쓴 개인 문장 (식음료·등록)
function myRows() {
  if (!USER || USER === "teacher") return [];
  const out = [];
  C.letters.forEach(L => { const lines = L.byPerson[USER]; if (!lines) return; parseLetter(lines).forEach(r => { if (r.personal) out.push(Object.assign({ L }, r)); }); });
  return out;
}
const hintOf = t => t.replace(/[A-Za-z0-9'&]+/g, w => w[0]).replace(/\s+/g, " ");
function buildCards() {
  CARDS.length = 0;
  const seen = new Set();
  myRows().forEach(r => {
    const filled = r.text.replace(/\{([^}]*)\}/g, "$1").replace(/\n/g, " ");
    const vals = (r.text.match(/\{([^}]*)\}/g) || []).map(m => m.slice(1, -1));
    const id = "m:" + filled; if (seen.has(id)) return; seen.add(id);
    CARDS.push({ id, cat: "내 문장 · " + r.L.title.split(" (")[0], ko: `${r.label} 자리에 쓰는 내 문장 · 첫 글자: ${hintOf(filled)}` + (vals.length ? ` · 바꿔 넣는 값: ${vals.join(", ")}` : ""), show: filled, ans: [normAns(filled)], note: "내가 쓴 서신의 개인 문장", ex: "", kind: "card" });
  });
  D.cards.forEach(([cat, ko, en, note, ex]) => {
    const id = "c:" + en; if (seen.has(id)) return; seen.add(id);
    if (D.cardFor && OFF.has(D.cardFor[en])) return;
    CARDS.push({ id, cat, ko, show: en, ans: en.split(" / ").map(normAns), note, ex, kind: "card" });
  });
  C.cards.forEach(([cat, ko, en, note, ex]) => {
    const id = "c:" + en; if (seen.has(id)) return; seen.add(id);
    CARDS.push({ id, cat, ko, show: en, ans: en.split(" / ").map(normAns), note, ex, kind: "card" });
  });
  D.grammar.forEach(([q, a, note]) => CARDS.push({ id: "g:" + q, cat: "문법", ko: q, show: a.join(" / "), ans: a.map(normAns), note, ex: "", kind: "grammar" }));
  enrichCards();
}
// 카드마다 서신 어느 자리에 들어가는지, 실제 서신 줄 전체 예시(색 표시), 대안 표현
const CAT_WHERE = { "받는 사람·맺음": "머리(받는 사람) 또는 맺음말", "쓰는 목적": "행사 소개·요청 문장", "요청": "요청 문장", "감사": "마지막 인사", "첨부": "맺음말·서명 아래 첨부", "맺음말": "마지막 인사", "맺음말 10가지": "맺음말·서명", "첫인사 모음": "인사말", "행사 목적 10가지": "목적 (This ~ aims to ___ and ___.)", "문법": "문법" };
function enrichCards() {
  const lines = [];
  [myTypes(), D.types].flat().forEach(t => { const sc = t.scenarios[0], v = vals(sc); partsOf(t, sc).forEach(pt => pt.slots.forEach(sl => lines.push({ t, sc, v, sl, part: pt.label, text: E.fill(sl.options[0], v).toLowerCase() }))); });
  const norm = x => x.toLowerCase().replace(/\s+/g, " ").trim();
  CARDS.forEach(c => {
    if (c.kind === "grammar") { c.where = "문법"; return; }
    const stems = c.show.split(" / ").map(x => norm(x.split("___")[0].replace(/[,:.]+$/, ""))).filter(x => x.length >= 5).sort((a, b) => b.length - a.length);
    const hit = stems.length ? lines.find(L => stems.some(st => L.text.includes(st))) : null;
    if (hit) {
      c.where = `${hit.part} · ${hit.sl.label}`;
      c.exHTML = tplHTML(hit.sl.options[0], hit.v).replace(/\n/g, "<br>");
      c.alts = optsOf(hit.sl, hit.v).slice(1).map(o => ({ html: tplHTML(o.tpl, o.v).replace(/\n/g, "<br>"), note: o.note || altNote(o.tpl, hit.sl) }));
    } else {
      c.where = c.cat.startsWith("내 문장") ? c.ko.split(" 자리")[0] : (CAT_WHERE[c.cat] || (/^수업/.test(c.cat) ? "수업 서신 본문" : "본문 단어 (여러 자리)"));
      if (c.ex) c.exHTML = B(c.ex);
    }
  });
}
function cardHow(c) {
  return `<div class="how"><p class="small"><b>들어가는 자리</b> · ${esc(c.where || "")}</p>${c.note ? `<p class="small"><b>쓰는 법</b> · ${esc(c.note)}</p>` : ""}
    ${c.exHTML ? `<p class="small"><b>서신 예시</b></p><p class="mono ex">${c.exHTML}</p>` : ""}
    ${c.alts && c.alts.length ? `<details class="alts in"><summary class="lbl">이 자리의 다른 표현 (줄 전체로 대신 써도 정답)</summary><ul class="plain">${c.alts.map(a => `<li><span class="mono small">${a.html}</span><p class="lbl">${esc(a.note)}</p></li>`).join("")}</ul></details>` : ""}</div>`;
}
const cardById = id => CARDS.find(c => c.id === id);

/* ---------- 공통 화면 조각 ---------- */
function chip(text, tone) { return `<span class="chip ${tone || ""}">${esc(text)}</span>`; }
function pct(x) { return Math.round(x * 100) + "%"; }
function bar(n, of) { return `<span class="bar" role="img" aria-label="5단계 중 ${n}단계 통과">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`; }
function passedStages(p) { return p.done5 ? 5 : p.unlocked - 1; }
function typeStatus(t) {
  const p = tp(t.id), td = today();
  if (p.done5) return p.due && p.due <= td ? ["복습 오늘", "warn"] : ["복습 " + korDate(p.due), ""];
  if (p.tries) return [`${p.unlocked}단계 진행 중`, "warn"];
  return ["시작 전", ""];
}

/* ---------- 라우터 ---------- */
let stop = null; // 화면을 떠날 때 정리할 일(타이머 등)
function route() {
  if (stop) { stop(); stop = null; }
  const h = (location.hash || "#home").slice(1);
  const [v, arg] = h.split(/-(.+)/);
  document.querySelectorAll("nav.top a").forEach(a => a.classList.toggle("on", a.dataset.v === v || (v === "home" && a.dataset.v === "home")));
  document.querySelectorAll("nav.top a").forEach(a => a.toggleAttribute("aria-current", a.classList.contains("on")));
  const views = { home, stage, cards, exam, choose, records, settings, class: classView, past: pastView, who };
  drawWho();
  if (!USER && v !== "who") { who(); window.scrollTo(0, 0); return; }
  (views[v] || home)(arg);
  window.scrollTo(0, 0);
}
addEventListener("hashchange", route);
const app = () => $("#app");

/* ================= 이름 고르기 ================= */
function who() {
  app().innerHTML = `
  <div class="row between head"><div><div class="lbl">처음 한 번만 고르면 돼요</div><h1>누구의 서신으로 연습할까요?</h1></div></div>
  <div class="card"><p>이름을 고르면 단계 익히기가 내가 직접 쓴 서신(식음료 견적 요청, 등록 서신)으로 시작하고, 표현 카드에 내 문장이 먼저 나와요. 기록은 이름마다 따로 이 브라우저에 저장돼요.</p>
  <div class="whogrid">${C.people.map(p => `<button type="button" class="btn ${USER === p.id ? "pri" : "sec"}" data-u="${p.id}">${esc(p.name)}</button>`).join("")}</div>
  <div class="row"><button type="button" class="btn ${USER === "teacher" ? "pri" : "sec"}" data-u="teacher">고르지 않기 (풀 블록 형식 기준 서신)</button></div>
  <p class="lbl">나중에 맨 위 이름 단추로 언제든 바꿀 수 있어요.</p></div>`;
  document.querySelectorAll("[data-u]").forEach(b => b.onclick = () => { setUser(b.dataset.u); location.hash = "#home"; route(); });
}

/* ================= 홈 ================= */
function todayList() {
  const items = [], td = today();
  let inProg = 0;
  D.types.concat(PTYPES, PAST).forEach(t => {
    if (!S.types[t.id] && !homeTypes().includes(t)) return;
    const p = tp(t.id);
    if (p.done5 && p.due && p.due <= td) items.push({ href: "#stage-" + t.id, b: t.name, s: "복습 · 5단계 빈 화면", m: "약 10분" });
    else if (!p.done5 && p.tries) { inProg++; items.push({ href: "#stage-" + t.id, b: t.name, s: `${p.unlocked}단계 ${STAGES[p.unlocked - 1][0]} 이어서`, m: "약 10분" }); }
  });
  if (inProg < 2) {
    const nt = homeTypes().find(t => !tp(t.id).tries && !tp(t.id).done5);
    if (nt) items.push({ href: "#stage-" + nt.id, b: nt.name, s: "1단계 전체 보기로 시작", m: "약 5분" });
  }
  const due = CARDS.filter(c => S.cards[c.id] && S.cards[c.id].due <= td).length;
  const nw = Math.max(0, S.settings.newPerDay - (S.newToday.date === td ? S.newToday.n : 0));
  const newAvail = Math.min(nw, CARDS.filter(c => !S.cards[c.id]).length);
  if (due + newAvail) items.push({ href: "#cards", b: "표현 카드", s: `복습 ${due}장 · 새 카드 ${newAvail}장`, m: `약 ${Math.max(2, Math.round((due + newAvail) * 0.4))}분` });
  return items;
}
function home() {
  const td = today(), st = S.settings;
  const items = todayList();
  const HT = homeTypes();
  const done5 = HT.filter(t => tp(t.id).done5).length;
  const learned = CARDS.filter(c => (S.cards[c.id] || {}).box >= 2).length;
  const bestExam = S.exams.length ? Math.max(...S.exams.map(e => e.acc)) : null;
  const dleft = st.examDate ? diffDays(td, st.examDate) : null;
  app().innerHTML = `
  <section class="hero">
    <div class="card today">
      <div class="row between"><h1>오늘 할 것</h1><span class="lbl">${dleft != null && dleft >= 0 ? `시험까지 ${dleft}일 · 복습 간격을 시험 날짜에 맞춤` : "시험 날짜를 넣으면 복습 간격을 맞춰 드려요"}</span></div>
      <ol class="todo">${items.length ? items.map(i => `<li><a href="${i.href}"><span><b>${esc(i.b)}</b> · ${esc(i.s)}</span><span class="lbl">${esc(i.m)}</span></a></li>`).join("") : `<li class="empty">오늘 할 것을 다 했어요. 실전 모드로 시간을 재 봐도 좋아요.</li>`}</ol>
      <div class="row">${items.length ? `<a class="btn pri" href="${items[0].href}">오늘 연습 시작</a>` : `<a class="btn pri" href="#exam">실전 해 보기</a>`}<a class="btn sec" href="#records">기록 보기</a></div>
    </div>
    <div class="card side">
      <h2>지금까지</h2>
      <div class="stats">
        <div><span class="lbl">5단계 통과 유형</span><b>${done5}<small> / ${HT.length}</small></b></div>
        <div><span class="lbl">외운 카드</span><b>${learned}<small> / ${CARDS.length}</small></b></div>
        <div><span class="lbl">실전 최고 정확도</span><b>${bestExam == null ? "–" : pct(bestExam)}</b></div>
        <div><span class="lbl">연습한 날</span><b>${S.days.length}일</b></div>
      </div>
      <label class="lbl" for="hExam">시험 날짜</label>
      <input type="date" id="hExam" value="${esc(st.examDate)}">
    </div>
  </section>
  <h2 class="sec-h">${myTypes().length ? `${esc(userName())}님 서신과 기본 유형` : "서신 유형"}</h2>
  <div class="types">${HT.map(t => { const p = tp(t.id), [s, tone] = typeStatus(t); return `<a class="card type" href="#stage-${t.id}"><b>${esc(t.person ? "내 서신 · " + t.letter.title.split(" (")[0] : t.name)}</b><span class="lbl">${esc(t.desc)}</span>${bar(passedStages(p))}<span class="row between small"><span>${passedStages(p)}/5단계</span><span class="${tone}">${esc(s)}</span></span></a>`; }).join("")}</div>
  <h2 class="sec-h">연습 방식</h2>
  <div class="modes">
    <a class="card" href="#stage"><b>단계 익히기</b><span>보고 치기에서 빈 화면까지 5단계로 빈칸을 늘려 갑니다.</span></a>
    <a class="card" href="#cards"><b>표현 카드</b><span>한국어 뜻을 보고 영어 표현을 타자로 칩니다. 맞혀도 날짜를 늘려 다시 나옵니다.</span></a>
    <a class="card" href="#exam"><b>실전</b><span>상황만 보고 서신 전체를 시간 안에 쓰고, 끝난 뒤 한 번에 채점합니다.</span></a>
    <a class="card" href="#choose"><b>유형 고르기${D.types.filter(t => tp(t.id).done5).length >= 2 ? "" : " · 잠김"}</b><span>${D.types.filter(t => tp(t.id).done5).length >= 2 ? "상황을 보고 어떤 서신인지, 쓰는 목적 문장을 무엇으로 쓸지 고릅니다." : "배운 유형 2개를 모두 5단계까지 통과하면 열립니다."}</span></a>
  </div>`;
  $("#hExam").onchange = e => { S.settings.examDate = e.target.value; save(); home(); };
}

/* ================= 단계 익히기 ================= */

function maskTpl(tpl, v, showFirst) {
  // 고정 표현은 밑줄, 바꿔 넣는 값은 그대로
  return tpl.split(/(\{\w+\})/).map(seg => {
    const m = seg.match(/^\{(\w+)\}$/);
    if (m) return `<span class="val">${esc(v[m[1]] != null ? v[m[1]] : seg)}</span>`;
    return esc(seg.replace(/[A-Za-z0-9'&]+/g, w => showFirst ? w[0] + "_".repeat(w.length - 1) : "_".repeat(w.length)));
  }).join("").replace(/\n/g, "<br>");
}
function firstLetters(text) { return esc(text.replace(/[A-Za-z0-9'&]+/g, w => w[0] + "_".repeat(Math.max(0, w.length - 1)))).replace(/\n/g, "<br>"); }
// 상황 이름 (행사명)
function scName(sc) { const v = sc.v || {}; return v.eventFull || v.x0 || Object.values(v)[0] || ""; }
// 공식 자료로 확인한 사실과 창작 부분
function factsHTML(sc) {
  if (!sc.facts && !sc.made) return "";
  return `<details class="facts-box"><summary class="lbl">${sc.base ? "이 상황의 출처" : "실제 행사 기반 · 확인한 사실과 창작 부분"}</summary>
    ${sc.facts ? `<p class="small"><b>확인한 사실</b> · ${esc(sc.facts)}</p>` : ""}${sc.made ? `<p class="small"><b class="warn">창작</b> · ${esc(sc.made)}</p>` : ""}
    ${sc.src ? `<ul class="plain small">${sc.src.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}</details>`;
}
// 자리마다 정답으로 인정하는 다른 표현 (접어 두기)
function altsHTML(t, sc, ko) {
  const v = vals(sc);
  const rows = t.build(sc).filter(s => optsOf(s, v).length > 1);
  if (!rows.length) return "";
  return `<details class="alts"><summary><b>다른 표현 보기</b> <span class="lbl">모범 서신의 ①② 번호 자리에 대신 써도 정답이에요</span></summary>
  <ol class="altlist">${rows.map((s, i) => `<li><div class="althead"><b>${circ(i)} ${esc(s.label)}</b></div>
    <div class="altrow"><span class="lbl">원래</span><div><span class="mono small">${tplHTML(s.options[0], v).replace(/\n/g, "<br>")}</span>${ko && koOf(s, v) ? `<p class="lbl">뜻: ${esc(koOf(s, v))}</p>` + useLine(s.options[0]) : ""}</div></div>
    ${optsOf(s, v).slice(1).map(o => `<div class="altrow"><span class="lbl">바꿔 쓰기</span><div><span class="mono small">${tplHTML(o.tpl, o.v).replace(/\n/g, "<br>")}</span><p class="lbl">${esc(ko && koFor(o.tpl, o.v) ? "뜻: " + koFor(o.tpl, o.v) + (o.note ? " · " + o.note : "") : (o.note || altNote(o.tpl, s)))}</p>${ko && koFor(o.tpl, o.v) ? useLine(o.tpl) : ""}</div></div>`).join("")}</li>`).join("")}</ol></details>`;
}
function clueHTML(t, sc, n, hint, ko) {
  const v = vals(sc), slots = t.build(sc);
  // ko: 파트 연습에서 문장 뜻을 함께 보여 줌 (뜻을 보고 영어로 떠올리기)
  const K = s => !ko ? "" : koSkip(s) ? koMark("옮길 뜻 없음 · 값 그대로 쓰기", "blk none") : koMark(koOf(s, v), "blk");
  if (n === 1) return `<div class="lbl">모범 서신 · 보면서 치세요${ko ? " · 회색 글씨는 문장 뜻" : ""}</div><pre class="model">${modelHTML(t, sc, ko)}</pre>${LEGEND}${altsHTML(t, sc, ko)}`;
  if (n === 2) return `<div class="lbl">고정 표현 빈칸${hint ? " · 첫 글자 힌트" : ""}</div><ol class="clue">${slots.map(s => `<li><span class="lbl">${esc(s.label)}${s.req === false ? " (선택)" : ""}</span><span class="mono">${maskTpl(s.options[0], v, hint > 0)}${K(s)}</span></li>`).join("")}</ol><p class="lbl">자리마다 다른 표현으로 써도 정답이에요. 다른 표현은 1단계 화면이나 채점 결과에서 볼 수 있어요.</p>`;
  if (n === 3) return `<div class="lbl">문단별 첫 단어${hint ? " · 첫 글자 힌트" : ""}</div><ol class="clue">${slots.map(s => { const full = E.fill(s.options[0], v); const w = full.split(/\s+/)[0]; return `<li><span class="lbl">${esc(s.label)}${s.req === false ? " (선택)" : ""}</span><span class="mono">${hint ? firstLetters(full) : esc(w) + " …"}${K(s)}</span></li>`; }).join("")}</ol>`;
  if (n === 4) return `<div class="lbl">구조표${hint ? " · 첫 단어 힌트" : ""}${ko ? " · 뜻을 보고 영어로 떠올려 쓰세요" : ""}</div><ol class="clue">${slots.map(s => `<li><span class="lbl">${esc(s.label)}${s.req === false ? " (선택)" : ""}</span><span class="mono">${hint ? esc(E.fill(s.options[0], v).split(/\s+/)[0]) + " …" : ""}${K(s)}</span></li>`).join("")}</ol>`;
  if (hint === 0) return ko ? `<div class="lbl">떠올릴 문장의 뜻 · 영어 문장은 보이지 않아요</div><ol class="clue">${slots.map(s => `<li><span class="lbl">${esc(s.label)}</span><span class="mono">${K(s)}</span></li>`).join("")}</ol>` : "";
  return `<div class="lbl">힌트 · 구조표${hint > 1 ? "와 첫 단어" : ""}</div><ol class="clue">${slots.map(s => `<li><span class="lbl">${esc(s.label)}</span><span class="mono">${hint > 1 ? esc(E.fill(s.options[0], v).split(/\s+/)[0]) + " …" : ""}${K(s)}</span></li>`).join("")}</ol>`;
}
/* ---------- 파트 (풀 블록 형식 순서) ---------- */
const PART_LBL = { head: "머리 (발신자·날짜·받는 사람·제목)", greet: "인사말", event: "행사 소개", aim: "행사 목적", request: "요청 문장", info: "안내 문장", details: "세부사항", send: "회신 요청", thanks: "마지막 인사", close: "맺음말·서명", form: "첨부 등록신청서" };
const PART_SHORT = { head: "머리", greet: "인사말", event: "행사 소개", aim: "목적", request: "요청", info: "안내", details: "세부사항", send: "회신 요청", thanks: "마지막 인사", close: "맺음말·서명", form: "등록신청서" };
function partKey(s) {
  const k = s.row ? s.row.k : s.key;
  if (["sender", "date", "sal", "subject"].includes(k)) return "head";
  if (k === "greet" || k === "courtesy") return "greet";
  if (k === "event" || k === "purpose") return "event";
  if (k === "aim") return "aim";
  if (k === "request") return "request";
  if (k === "info") return "info";
  if (k === "dhead" || k === "d" || k === "contact" || (/^d[A-Z]/.test(k))) return "details";
  if (k === "send" || k === "share") return "send";
  if (k === "offer" || k === "thanks" || k === "look") return "thanks";
  if (["close", "sign", "ini", "encl"].includes(k)) return "close";
  if (k === "f") return "form";
  return null;
}
// 이어지는 같은 파트끼리 묶음. 같은 파트가 떨어져서 다시 나오면 '세부사항 2'처럼 번호
function partsOf(t, sc) {
  const out = [], cnt = {};
  t.build(sc).forEach(s => {
    const k = partKey(s) || (out.length ? out[out.length - 1].k : "head");
    const last = out[out.length - 1];
    if (last && last.k === k) last.slots.push(s);
    else { cnt[k] = (cnt[k] || 0) + 1; out.push({ k, id: k + (cnt[k] > 1 ? cnt[k] : ""), label: PART_LBL[k] + (cnt[k] > 1 ? " " + cnt[k] : ""), short: PART_SHORT[k] + (cnt[k] > 1 ? " " + cnt[k] : ""), slots: [s] }); }
  });
  return out;
}
function partView(t, pid) {
  const get = sc => (partsOf(t, sc).find(x => x.id === pid) || { slots: [] }).slots;
  return {
    id: t.id + "~" + pid, name: t.name, fullBlock: t.fullBlock, scenarios: t.scenarios,
    build: sc => get(sc).map((x, i, a) => i === a.length - 1 ? Object.assign({}, x, { after: 0 }) : x),
    layoutFor: sc => { const keys = new Set(get(sc).map(x => x.key)); return (sc.layout || t.layout || []).filter(r => keys.has(r[0]) && keys.has(r[1])); }
  };
}
function stage(arg) {
  let t = typeById(arg);
  if (!t) { const it = todayList().find(i => i.href.startsWith("#stage-")); t = typeById(it ? it.href.slice(7) : homeTypes()[0].id); }
  if (cur.type !== t.id) {
    const ps = partsOf(t, t.scenarios[0]);
    const firstOpen = ps.find(x => !tp(t.id + "~" + x.id).done5);
    cur = { type: t.id, hint: 0, si: 0, part: firstOpen ? firstOpen.id : "all" };
    const p0 = tp(cur.part === "all" ? t.id : t.id + "~" + cur.part); cur.stage = p0.done5 ? 5 : p0.unlocked;
  }
  const sc = t.scenarios[cur.si] || t.scenarios[0];
  const parts = partsOf(t, sc);
  if (cur.part !== "all" && !parts.some(x => x.id === cur.part)) cur.part = "all";
  const U = cur.part === "all" ? t : partView(t, cur.part);
  const curPart = parts.find(x => x.id === cur.part);
  const nextPart = curPart ? parts[parts.indexOf(curPart) + 1] : null;
  const koMode = !!curPart; // 파트 연습에서 문장 뜻 표시 ('전체로 이어 치기'는 뜻 없이)
  const p = tp(U.id);
  const n = cur.stage;
  const dk = `s:${U.id}:${n}${cur.si ? ":" + cur.si : ""}`;
  const review = p.done5 && p.due && p.due <= today();
  app().innerHTML = `
  <div class="row between head">
    <div><div class="lbl">단계 익히기 · ${esc(t.name)} · ${curPart ? "파트: " + esc(curPart.label) : "전체로 이어 치기"}${review ? " · 오늘 복습" : ""}</div><h1>${n}단계 · ${esc(STAGES[n - 1][0])}</h1></div>
    <div class="row"><label class="sr" for="tSel">서신 유형</label><select id="tSel"><optgroup label="기본 유형">${D.types.map(x => `<option value="${x.id}" ${x.id === t.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</optgroup>${myTypes().length ? `<optgroup label="내 서신">${myTypes().map(x => `<option value="${x.id}" ${x.id === t.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</optgroup>` : ""}${t.person && !myTypes().includes(t) ? `<optgroup label="보고 있는 서신"><option value="${t.id}" selected>${esc(t.name)}</option></optgroup>` : ""}${t.past ? `<optgroup label="기출"><option value="${t.id}" selected>${esc(t.name)}</option></optgroup>` : ""}</select>${t.scenarios.length > 1 ? `<label class="sr" for="scSel">상황</label><select id="scSel">${t.scenarios.map((x, i) => `<option value="${i}" ${i === cur.si ? "selected" : ""}>상황 ${i + 1} · ${esc(scName(x))}</option>`).join("")}</select>` : ""}</div>
  </div>
  <nav class="ptabs parts" aria-label="파트 (풀 블록 형식 순서)">${parts.map((x, i) => { const pp = S.types[t.id + "~" + x.id]; const mark = pp && pp.done5 ? " ✓" : pp && pp.tries ? ` · ${pp.unlocked}단계` : ""; return `<button type="button" data-part="${x.id}" class="${x.id === cur.part ? "on" : ""}" ${x.id === cur.part ? 'aria-current="true"' : ""}>${i + 1}. ${esc(x.short)}${mark}</button>`; }).join("")}<button type="button" data-part="all" class="all ${cur.part === "all" ? "on" : ""}">전체로 이어 치기${tp(t.id).done5 ? " ✓" : ""}</button></nav>
  <p class="lbl">풀 블록 형식(Full Block) 순서대로 파트를 나눴어요. 짧은 자리는 묶고, 파트마다 5단계를 따로 통과해요. 다 익히면 '전체로 이어 치기'로 서신 전체를 칩니다.</p>
  <div class="split">
    <nav class="steps" aria-label="단계"><ol>${STAGES.map((s, i) => {
      const k = i + 1, open = p.done5 || k <= p.unlocked, best = p.best[k];
      const st = k === n ? "now" : best != null && best >= S.settings.pass / 100 ? "done" : open ? "" : "lock";
      return `<li><button type="button" class="step ${st}" data-n="${k}" ${open ? "" : "disabled"} ${k === n ? 'aria-current="step"' : ""}><span class="dot">${k}</span><span><b>${esc(s[0])}</b><small>${k === n ? "지금" : open ? (best != null ? "최고 " + pct(best) : "열림") : "잠김"}</small></span></button></li>`;
    }).join("")}</ol>
    <p class="lbl">다음 단계 조건: 단어 정확도 ${S.settings.pass}% 이상, 필수 자리 빠짐 없음 (설정에서 바꿀 수 있음)</p></nav>
    <section class="work">
      <div class="card scen"><div class="lbl">상황${t.fullBlock ? " · 풀 블록 형식(모든 줄 왼쪽 정렬)" : ""}${t.person ? ` · <a href="#class-${t.letter.id}-${t.person.id}">${esc(t.person.name)}님 서신 원문과 고친 곳 보기</a>` : ""}${t.past ? ` · <a href="#past-${t.past.id}">기출 ${esc(t.past.code)} 원문과 고친 곳 보기</a>` : ""}</div><p>${esc(sc.ko)}</p>${factsHTML(sc)}<p class="lbl">${esc(STAGES[n - 1][1])}</p></div>
      <div class="grid2 ${n === 5 && cur.hint === 0 && !koMode ? "solo" : ""}">
        ${n === 5 && cur.hint === 0 && !koMode ? "" : `<div class="card clue-box">${clueHTML(U, sc, n, cur.hint, koMode)}</div>`}
        <div class="card input-box"><label for="ans" class="lbl">여기에 타자로 입력</label>
        <textarea id="ans" class="mono" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">${esc(drafts[dk] || "")}</textarea>
        <div class="row between small lbl"><span id="wc"></span><span>힌트 사용 ${p.hints}회</span></div></div>
      </div>
      <div class="row end">${n > 1 ? `<button type="button" class="btn sec" id="hint">${n === 2 || n === 3 ? "첫 글자 힌트" : "힌트 보기"}</button>` : ""}<button type="button" class="btn sec" id="clear">지우고 다시</button><button type="button" class="btn pri" id="go">제출하고 바로 채점</button></div>
      <div id="res"></div>
    </section>
  </div>`;
  const ta = $("#ans"), wc = $("#wc");
  const count = () => { wc.textContent = `입력 ${E.tokenize(ta.value).length}단어`; };
  count();
  ta.oninput = () => { drafts[dk] = ta.value; saveDrafts(); count(); };
  $("#tSel").onchange = e => { location.hash = "#stage-" + e.target.value; };
  if ($("#scSel")) $("#scSel").onchange = e => { cur.si = +e.target.value; cur.hint = 0; stage(t.id); };
  document.querySelectorAll("[data-part]").forEach(b => b.onclick = () => { cur.part = b.dataset.part; const pp = tp(cur.part === "all" ? t.id : t.id + "~" + cur.part); cur.stage = pp.done5 ? 5 : pp.unlocked; cur.hint = 0; stage(t.id); });
  document.querySelectorAll(".step[data-n]").forEach(b => b.onclick = () => { cur.stage = +b.dataset.n; cur.hint = 0; stage(t.id); });
  if ($("#hint")) $("#hint").onclick = () => { cur.hint = Math.min(cur.hint + 1, n === 5 ? 2 : 1); p.hints++; save(); const keep = ta.value; stage(t.id); $("#ans").value = keep; };
  $("#clear").onclick = () => { ta.value = ""; drafts[dk] = ""; saveDrafts(); count(); $("#res").innerHTML = ""; ta.focus(); };
  $("#go").onclick = () => {
    const slots = U.build(sc), v = vals(sc);
    const g = E.grade(slots, v, ta.value, { strict: S.settings.strict });
    const rules = U.layoutFor ? U.layoutFor(sc) : (sc.layout || t.layout);
    const lay = t.fullBlock && rules.length ? E.layoutCheck(ta.value, g, rules) : null;
    const pass = g.acc * 100 >= S.settings.pass && g.missing === 0;
    p.tries++; p.best[n] = Math.max(p.best[n] || 0, g.acc);
    let msg = "";
    if (pass && n < 5 && n === p.unlocked) { p.unlocked = n + 1; msg = `${n + 1}단계가 열렸어요.`; }
    if (n === 5) {
      if (pass) {
        if (!p.done5) { p.done5 = true; p.iv = 0; p.due = addDays(today(), cap(S.settings.typeIv[0])); msg = `${curPart ? "이 파트를" : "이 유형을"} 끝냈어요. 다음 복습은 ${korDate(p.due)}이에요.`; }
        else if (p.due <= today()) { p.iv = Math.min(p.iv + 1, S.settings.typeIv.length - 1); p.due = addDays(today(), cap(S.settings.typeIv[p.iv])); msg = `복습 통과. 다음 복습은 ${korDate(p.due)}이에요.`; }
        else msg = `통과. 다음 복습은 ${korDate(p.due)}이에요.`;
      } else if (p.done5 && p.due <= today()) { p.iv = 0; p.due = addDays(today(), 1); msg = "내일 다시 나와요."; }
    }
    g.misses.forEach(w => S.misses[w] = (S.misses[w] || 0) + 1);
    markDay(); save();
    $("#res").innerHTML = resultHTML(g, lay, pass, msg) + altsHTML(U, sc, koMode) + `<div class="row end">${pass && n < 5 ? `<button type="button" class="btn pri" id="next">다음 단계로</button>` : ""}${pass && n === 5 && curPart ? `<button type="button" class="btn pri" id="nextPart">${nextPart ? "다음 파트: " + esc(nextPart.short) : "전체로 이어 치기"}</button>` : ""}<button type="button" class="btn sec" id="again">다시 치기</button></div>`;
    if ($("#nextPart")) $("#nextPart").onclick = () => { cur.part = nextPart ? nextPart.id : "all"; const pp = tp(cur.part === "all" ? t.id : t.id + "~" + cur.part); cur.stage = pp.done5 ? 5 : pp.unlocked; cur.hint = 0; stage(t.id); };
    if ($("#next")) $("#next").onclick = () => { cur.stage = n + 1; cur.hint = 0; stage(t.id); };
    $("#again").onclick = () => { $("#clear").click(); };
    $("#res").scrollIntoView({ block: "start" });
  };
}

/* ---------- 채점 결과 ---------- */
function pairsHTML(r, usr) {
  return r.pairs.map(pp => {
    const e = pp.e != null ? r.exp[pp.e].raw : "", u = pp.u != null ? usr[pp.u].raw : "";
    switch (pp.t) {
      case "ok": return `<span>${esc(u)}</span>`;
      case "soft": return `<span class="soft" title="대소문자·부호 차이, 정답: ${esc(e)}">${esc(u)}</span>`;
      case "case": return `<span class="bad">${esc(u)}</span><span class="fix">${esc(e)}</span>`;
      case "near": case "sub": return `<span class="bad">${esc(u)}</span><span class="fix">${esc(e)}</span>`;
      case "miss": return `<span class="add" title="빠진 단어">+${esc(e)}</span>`;
      case "extra": return `<span class="ext" title="정답 문장에 없는 단어">${esc(u)}</span>`;
    }
    return "";
  }).join(" ");
}
function resultHTML(g, lay, pass, msg, extra) {
  const req = g.rows.filter(r => r.req), have = req.filter(r => r.status !== "missing").length;
  const rows = g.rows.filter(r => r.status !== "skip").map(r => {
    const tag = r.status === "ok" ? chip("맞음", "good") : r.status === "errors" ? chip(`틀린 단어 ${r.errs}개`, "bad") : r.status === "order" ? chip("순서 다름", "warn") : chip("빠짐", "bad");
    const others = r.alts.filter((_, i) => i !== r.oi);
    return `<li class="rrow"><div class="row between"><b>${esc(r.label)}${r.req ? "" : " (선택)"}</b>${tag}</div>
      ${r.status === "missing" ? `<p class="mono miss">예: ${esc(r.alts[0]).replace(/\n/g, " / ")}</p>` : `<p class="mono">${pairsHTML(r, g.usr)}</p>`}
      ${others.length ? `<p class="lbl">${r.status === "missing" ? "이렇게 써도 정답" : "다른 정답 표현"}: ${others.map(a => esc(a).replace(/\n/g, " / ")).join(" · ")}</p>` : ""}
      ${r.unsure ? `<p class="lbl">이 자리 문장은 자료에 그대로 나온 문장이 아니라 일반 문장이에요. 수업 자료와 대조가 필요해요.</p>` : ""}</li>`;
  }).join("");
  const layHTML = lay ? `<div class="card"><h3>줄 띄움 (풀 블록)</h3><ul class="plain">${lay.rules.map(x => `<li>${x.ok ? chip("맞음", "good") : chip("다름", "warn")} ${esc(x.a)} → ${esc(x.b)}: 빈 줄 ${x.want}개${x.ok ? "" : `, 지금 ${x.got < 0 ? "같은 줄" : x.got + "개"}`}</li>`).join("")}${lay.indent ? `<li>${chip("다름", "warn")} 들여쓴 줄이 ${lay.indent}개 있어요. 모든 줄을 왼쪽에 맞춥니다.</li>` : ""}</ul><p class="lbl">줄 띄움은 정확도에 넣지 않고 따로 알려 드려요.</p></div>` : "";
  return `<div class="card result ${pass ? "pass" : "fail"}">
    <div class="row between"><div><span class="lbl">단어 정확도</span><div class="big">${pct(g.acc)}</div></div><div>${pass ? chip("통과", "good") : chip("한 번 더", "warn")}</div></div>
    <div class="facts"><span>구조: 필수 ${req.length}자리 중 ${have}자리${g.orderBad ? `, 순서 다름 ${g.orderBad}` : ""}</span><span>틀린 단어 ${g.spell}개</span>${extra || ""}</div>
    ${msg ? `<p><b>${esc(msg)}</b></p>` : ""}
    <p class="lbl">정답 표현이 여러 개인 자리는 그중 하나와 맞으면 정답이에요. 표시: <span class="bad">틀림</span><span class="fix">정답</span> · <span class="add">+빠진 단어</span> · <span class="ext">덧붙인 단어</span> · <span class="soft">대소문자·부호 차이</span></p>
  </div>
  ${layHTML}
  <div class="card"><h3>문단 자리별</h3><ol class="rlist">${rows}</ol>
  ${g.extra.length ? `<h3>구조 밖 문장 (채점 안 함)</h3><p class="mono ext-block">${g.extra.map(esc).join("<br>")}</p><p class="lbl">문장 몇 개는 달라도 되니 감점하지 않아요. 원래 자리 문장을 잘못 쓴 것이라면 위 '빠짐' 자리를 확인하세요.</p>` : ""}</div>`;
}

/* ================= 표현 카드 ================= */
let sess = null;
// 하위 탭: 암기 테스트(#cards) / 카드 전체 보기(#cards-all, 접지 않고 펼쳐서)
const cardTabs = on => `<nav class="ptabs" aria-label="표현 카드"><a href="#cards" class="${on === "test" ? "on" : ""}" ${on === "test" ? 'aria-current="page"' : ""}>암기 테스트</a><a href="#cards-all" class="${on === "all" ? "on" : ""}" ${on === "all" ? 'aria-current="page"' : ""}>카드 전체 보기 (단어·숙어 ${CARDS.length}장)</a></nav>`;
function cards(arg) {
  if (arg === "all") { sess = null; return cardList(); }
  const td = today();
  if (S.newToday.date !== td) S.newToday = { date: td, n: 0 };
  if (!sess) {
    const due = CARDS.filter(c => S.cards[c.id] && S.cards[c.id].due <= td);
    const nAvail = Math.max(0, S.settings.newPerDay - S.newToday.n);
    const fresh = CARDS.filter(c => !S.cards[c.id]).slice(0, nAvail);
    const cats = [...new Set(CARDS.map(c => c.cat))];
    app().innerHTML = `
    <div class="row between head"><div><div class="lbl">표현 카드 · 암기 테스트</div><h1>오늘 카드 ${due.length + fresh.length}장</h1></div></div>
    ${cardTabs("test")}
    <div class="card cstart">
      <p>복습 <b>${due.length}장</b> · 새 카드 <b>${fresh.length}장</b>. 한국어 뜻을 보고 영어를 타자로 칩니다. 빈칸(___)은 치지 않아도 되고, 대소문자와 문장부호는 보지 않아요.</p>
      <div class="row"><label class="lbl" for="cat">범위</label><select id="cat"><option value="">전체</option>${cats.map(c => `<option>${esc(c)}</option>`).join("")}</select>
      <button type="button" class="btn pri" id="cgo" ${due.length + fresh.length ? "" : "disabled"}>시작</button>
      <button type="button" class="btn sec" id="cextra">아무 카드나 10장 더 풀기</button></div>
      <p class="lbl">맞힌 카드는 ${S.settings.cardIv.join("·")}일 간격으로 다시 나오고, 틀린 카드는 다음 날 다시 나와요. 간격은 근거의 원칙을 따른 출발값이라 설정에서 바꿀 수 있어요.</p>
    </div>`;
    const start = (list, isNew) => { sess = { q: list.map(c => ({ id: c.id, first: true })), done: 0, right: 0, total: list.length, newIds: new Set(isNew) }; cardStep(); };
    $("#cgo").onclick = () => { const c = $("#cat").value; const d = due.filter(x => !c || x.cat === c), f = fresh.filter(x => !c || x.cat === c); start(d.concat(f), f.map(x => x.id)); };
    $("#cextra").onclick = () => { const c = $("#cat").value; const pool = CARDS.filter(x => !c || x.cat === c).sort(() => Math.random() - 0.5).slice(0, 10); start(pool.map(x => x), []); sess.free = true; };
    return;
  }
  cardStep();
}
function cardList() {
  const cats = [...new Set(CARDS.map(c => c.cat))];
  app().innerHTML = `
  <div class="row between head"><div><div class="lbl">표현 카드 · 카드 전체 보기</div><h1>단어·숙어 ${CARDS.length}장</h1></div></div>
  ${cardTabs("all")}
  <div class="card">
    <div class="row"><label class="sr" for="cq">카드 찾기</label><input id="cq" type="search" placeholder="뜻이나 영어로 찾기">
    <label class="lbl" for="ccat">분류</label><select id="ccat"><option value="">전체</option>${cats.map(c => `<option>${esc(c)}</option>`).join("")}</select></div>
    <div class="scroll"><table class="stack"><thead><tr><th>분류</th><th>뜻</th><th>영어</th><th>들어가는 자리·예시</th><th>다음 복습</th></tr></thead><tbody id="ctab"></tbody></table></div>
  </div>`;
    const draw = q => { q = (q || "").toLowerCase(); $("#ctab").innerHTML = CARDS.filter(c => (!$("#ccat").value || c.cat === $("#ccat").value) && (!q || (c.ko + c.show + c.cat).toLowerCase().includes(q))).map(c => { const s = S.cards[c.id]; return `<tr><td>${esc(c.cat)}</td><td>${esc(c.ko)}</td><td class="mono">${esc(c.show)}</td><td class="small">${esc(c.where || "")}${c.exHTML ? `<div class="mono small">${c.exHTML}</div>` : ""}</td><td>${s ? korDate(s.due) : "새 카드"}</td></tr>`; }).join(""); };
    draw(); $("#cq").oninput = e => draw(e.target.value);
  $("#ccat").onchange = () => draw($("#cq").value);
}
function cardStep() {
  if (!sess.q.length) {
    const s = sess; sess = null;
    app().innerHTML = `<div class="card cdone"><h1>오늘 카드 끝</h1><p>처음 시도에서 ${s.total}장 중 ${s.right}장 맞혔어요.</p><div class="row"><a class="btn pri" href="#home">홈으로</a><a class="btn sec" href="#cards" id="more">카드 화면으로</a></div></div>`;
    $("#more").onclick = e => { e.preventDefault(); cards(); };
    return;
  }
  const item = sess.q[0], c = cardById(item.id);
  app().innerHTML = `
  <div class="row between head"><div><div class="lbl">표현 카드 · 남은 카드 ${sess.q.length}장${item.first ? "" : " · 틀린 카드 다시"}</div><h1>${c.kind === "grammar" ? "빈칸 채우기" : "영어로 쳐 보세요"}</h1></div><button type="button" class="btn sec" id="cquit">그만하기</button></div>
  <div class="card flash">
    ${chip(c.cat)}
    <p class="prompt ${c.kind === "grammar" ? "mono" : ""}">${esc(c.ko)}</p>
    <form id="cf"><label class="sr" for="cin">답</label><input id="cin" class="mono" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" placeholder="영어로 입력하고 Enter"></form>
    <div id="cfb"></div>
  </div>`;
  const inp = $("#cin"); inp.focus();
  $("#cquit").onclick = () => { sess = null; cards(); };
  let checked = false;
  $("#cf").onsubmit = ev => {
    ev.preventDefault();
    if (checked) { sess.q.shift(); cardStep(); return; }
    const a = normAns(inp.value); if (!a) return;
    checked = true;
    const ok = c.ans.includes(a);
    const close = !ok && c.ans.some(x => E.lev(a, x) <= Math.max(1, Math.floor(x.length / 12)));
    if (item.first) {
      sess.done++;
      if (ok) sess.right++;
      if (!sess.free) {
        const st = S.cards[c.id] || { box: 0, r: 0, w: 0 };
        if (!S.cards[c.id] && sess.newIds.has(c.id)) S.newToday.n++;
        if (ok) { st.box = (st.box || 0) + 1; st.r++; st.due = addDays(today(), cap(S.settings.cardIv[Math.min(st.box - 1, S.settings.cardIv.length - 1)])); }
        else { st.box = 0; st.w++; st.due = addDays(today(), 1); }
        S.cards[c.id] = st;
      }
      markDay(); save();
    }
    if (!ok) sess.q.push({ id: c.id, first: false });
    inp.readOnly = true;
    $("#cfb").innerHTML = `<div class="fb ${ok ? "good" : "bad"}"><b>${ok ? "맞아요" : close ? "거의 맞아요. 철자를 확인하세요" : "정답을 확인하세요"}</b>
      <p class="mono ans">${esc(c.show)}</p>${cardHow(c)}
      <p class="lbl">${ok ? "" : "이 카드는 이번에 한 번 더 나와요. "}Enter를 누르면 다음 카드</p></div>
      <button type="submit" form="cf" class="btn pri">다음</button>`;
  };
}

/* ================= 실전 ================= */
const hm = m => (m >= 60 ? `${Math.floor(m / 60)}시간` : "") + (m % 60 ? `${m >= 60 ? " " : ""}${m % 60}분` : "");
function exam() {
  const run = drafts.run;
  if (run && run.end) return examRun(run);
  const st = S.settings;
  const last = S.exams.slice(-5).reverse();
  app().innerHTML = `
  <div class="row between head"><div><div class="lbl">실전</div><h1>시간 안에 서신 전체 쓰기</h1></div></div>
  <div class="card">
    <p>한국어 상황 설명만 보고 빈 화면에 서신 전체를 씁니다. 끝난 뒤 구조·철자·걸린 시간을 한 번에 보여 드려요.</p>
    <div class="row"><label class="lbl" for="eType">유형</label><select id="eType"><option value="">무작위 (기본 유형)</option><optgroup label="기본 유형">${D.types.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join("")}</optgroup>${myTypes().length ? `<optgroup label="내 서신">${myTypes().map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join("")}</optgroup>` : ""}</select>
    <label class="lbl" for="eMin">제한 시간</label><select id="eMin">${[30, 60, 90, 120].map(m => `<option value="${m}" ${st.examMin === m ? "selected" : ""}>${hm(m)}</option>`).join("")}<option value="x" ${[30, 60, 90, 120].includes(st.examMin) ? "" : "selected"}>직접 정하기</option></select>
    <span id="eCustom" class="row" ${[30, 60, 90, 120].includes(st.examMin) ? "hidden" : ""}><label class="sr" for="eH">시간</label><input id="eH" type="number" min="0" max="3" value="${Math.floor(st.examMin / 60)}" style="width:5em"><span>시간</span><label class="sr" for="eM">분</label><input id="eM" type="number" min="0" max="55" step="5" value="${pad(st.examMin % 60)}" style="width:5em"><span>분</span></span>
    <button type="button" class="btn pri" id="eGo">시작</button></div>
    <p class="lbl">실제 시험의 영문 서신 시간은 아직 확인되지 않았어요. 기본값은 30분이고, 직접 정하기로 시간과 분을 따로 바꿀 수 있어요.</p>
  </div>
  ${last.length ? `<div class="card"><h3>최근 실전</h3><div class="scroll"><table class="stack"><thead><tr><th>날짜</th><th>유형</th><th>정확도</th><th>걸린 시간</th><th>분당 단어</th></tr></thead><tbody>${last.map(e => `<tr><td>${korDate(e.date)}</td><td>${esc((typeById(e.type) || {}).name || e.type)}</td><td>${pct(e.acc)}</td><td>${Math.round(e.secs / 60)}분</td><td>${e.wpm}</td></tr>`).join("")}</tbody></table></div></div>` : ""}`;
  const setMin = m => { S.settings.examMin = Math.max(5, Math.min(240, m || 30)); save(); };
  $("#eMin").onchange = e => { if (e.target.value === "x") { $("#eCustom").hidden = false; $("#eH").focus(); } else { $("#eCustom").hidden = true; setMin(+e.target.value); $("#eH").value = Math.floor(S.settings.examMin / 60); $("#eM").value = pad(S.settings.examMin % 60); } };
  const custom = () => { const h = Math.max(0, Math.min(3, +$("#eH").value || 0)), m = Math.max(0, Math.min(59, +$("#eM").value || 0)); setMin(h * 60 + m); };
  $("#eH").oninput = custom; $("#eM").oninput = custom;
  $("#eGo").onclick = () => {
    const id = $("#eType").value || D.types[Math.floor(Math.random() * D.types.length)].id;
    const t = typeById(id), si = Math.floor(Math.random() * t.scenarios.length);
    const now = Date.now();
    drafts.run = { type: id, si, start: now, end: now + S.settings.examMin * 60000, text: "" };
    saveDrafts(); examRun(drafts.run);
  };
}
function examRun(run) {
  const t = typeById(run.type), sc = t.scenarios[run.si];
  app().innerHTML = `
  <div class="row between head"><div><div class="lbl">실전 · 유형도 스스로 판단해서 쓰세요</div><h1>남은 시간 <span id="clock" class="mono">--:--</span></h1></div><div class="row" id="eQuitBox"><button type="button" class="btn sec" id="eQuit">그만두기</button></div></div>
  <div class="card scen"><div class="lbl">상황</div><p>${esc(sc.ko)}</p>${factsHTML(sc)}</div>
  <div class="card input-box"><label for="eAns" class="lbl">서신 전체를 입력</label><textarea id="eAns" class="mono tall" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">${esc(run.text || "")}</textarea><div class="row between small lbl"><span id="ewc"></span><span></span></div></div>
  <div class="row end"><button type="button" class="btn pri" id="eSub">제출하고 채점</button></div>`;
  const ta = $("#eAns"), clock = $("#clock");
  const wc = () => $("#ewc").textContent = `입력 ${E.tokenize(ta.value).length}단어`; wc();
  ta.oninput = () => { run.text = ta.value; saveDrafts(); wc(); };
  ta.focus();
  const tick = () => { const left = Math.max(0, run.end - Date.now()); clock.textContent = `${pad(Math.floor(left / 60000))}:${pad(Math.floor(left / 1000) % 60)}`; if (!left) finish(true); };
  const id = setInterval(tick, 500); stop = () => clearInterval(id); tick();
  function finish(timeout) {
    clearInterval(id); stop = null;
    const text = ta.value, secs = Math.round((Math.min(Date.now(), run.end) - run.start) / 1000);
    const g = E.grade(t.build(sc), vals(sc), text, { strict: S.settings.strict });
    const lay = t.fullBlock ? E.layoutCheck(text, g, sc.layout || t.layout) : null;
    const wpm = secs ? Math.round(g.words / (secs / 60)) : 0;
    const prev = S.exams.filter(e => e.type === t.id).slice(-1)[0];
    S.exams.push({ date: today(), type: t.id, acc: g.acc, struct: g.structOk, secs, wpm });
    g.misses.forEach(w => S.misses[w] = (S.misses[w] || 0) + 1);
    markDay(); save();
    delete drafts.run; saveDrafts();
    const pass = g.acc * 100 >= S.settings.pass && g.missing === 0;
    const extra = `<span>걸린 시간 ${Math.floor(secs / 60)}분 ${secs % 60}초${timeout ? " (시간 종료)" : ""}</span><span>분당 ${wpm}단어</span>${prev ? `<span>지난 ${esc(t.name)} 실전: ${pct(prev.acc)}, ${Math.round(prev.secs / 60)}분</span>` : ""}`;
    app().innerHTML = `<div class="row between head"><div><div class="lbl">실전 결과 · ${esc(t.name)}</div><h1>${timeout ? "시간이 끝났어요" : "채점 결과"}</h1></div><a class="btn sec" href="#exam" id="eBack">실전 처음으로</a></div>
      <div class="card scen"><div class="lbl">상황</div><p>${esc(sc.ko)}</p></div>
      ${resultHTML(g, lay, pass, "", extra)}
      <details class="card"><summary><b>모범 서신 보기</b></summary><pre class="model">${modelHTML(t, sc)}</pre>${LEGEND}${altsHTML(t, sc)}</details>`;
    $("#eBack").onclick = e => { e.preventDefault(); exam(); };
  }
  $("#eSub").onclick = () => finish(false);
  const quitBtn = () => {
    $("#eQuitBox").innerHTML = `<button type="button" class="btn sec" id="eQuit">그만두기</button>`;
    $("#eQuit").onclick = () => {
      $("#eQuitBox").innerHTML = `<span class="small"><b>진짜 그만두시겠어요?</b> 기록에 남지 않아요.</span><button type="button" class="btn pri" id="eYes">예</button><button type="button" class="btn sec" id="eNo">아니요</button>`;
      $("#eYes").onclick = () => { clearInterval(id); stop = null; delete drafts.run; saveDrafts(); exam(); };
      $("#eNo").onclick = () => { quitBtn(); ta.focus(); };
      $("#eNo").focus();
    };
  };
  quitBtn();
}

/* ================= 유형 고르기 ================= */
let cq = null;
function choose(arg) {
  const done5 = D.types.filter(t => tp(t.id).done5).length;
  if (done5 < 2 && arg !== "preview" && !cq) {
    app().innerHTML = `<div class="row between head"><div><div class="lbl">유형 고르기</div><h1>아직 잠겨 있어요</h1></div></div>
    <div class="card"><p>처음 외울 때는 한 유형씩 익히는 편이 낫고, 섞어서 고르는 연습은 익숙해진 뒤에 효과가 있어서 배운 유형 ${Math.min(2, D.types.length)}개를 모두 5단계까지 통과하면 열려요. 지금 ${done5}개 통과. 지금은 배운 유형이 ${D.types.length}개라 쓰는 목적 문장 고르기가 중심이고, 새 서신을 배울수록 유형 고르기도 어려워져요.</p>
    <div class="row"><a class="btn pri" href="#stage">단계 익히기로</a><a class="btn sec" href="#choose-preview">미리 해 보기 (시험판)</a></div></div>`;
    return;
  }
  if (!cq) cq = { n: 0, right: 0 };
  const all = D.types.flatMap(t => t.scenarios.map(sc => ({ t, sc })));
  const pick = all[Math.floor(Math.random() * all.length)];
  const pslot = (t, sc) => { const b = t.build(sc); return b.find(s => s.key === "purpose") || b.find(s => s.key === "request") || b[1]; };
  const purpose = pslot(pick.t, pick.sc);
  const v = vals(pick.sc);
  const right = E.fill(purpose.options[Math.floor(Math.random() * purpose.options.length)], v);
  const wrong = ALL_TYPES.filter(x => x.id !== pick.t.id).map(x => { const p2 = pslot(x, x.scenarios[0]); let s = E.fill(p2.options[0], v); if (/\{\w+\}/.test(s)) s = E.fill(p2.options[0], vals(x.scenarios[0])); return s; }).sort(() => Math.random() - 0.5).slice(0, 3);
  const opts = [right, ...wrong].sort(() => Math.random() - 0.5);
  app().innerHTML = `<div class="row between head"><div><div class="lbl">유형 고르기 · ${cq.n + 1}번째 · 맞힘 ${cq.right}</div><h1>어떤 서신인가요?</h1></div><button type="button" class="btn sec" id="qEnd">끝내기</button></div>
  <div class="card scen"><div class="lbl">상황</div><p>${esc(pick.sc.ko)}</p></div>
  <div class="card"><h3>1. 서신 유형</h3><div class="row wrap" id="q1">${D.types.map(x => `<button type="button" class="btn sec" data-id="${x.id}">${esc(x.name)}</button>`).join("")}</div><p id="q1fb"></p></div>
  <div class="card"><h3>2. 쓰는 목적 문장</h3><div class="col" id="q2">${opts.map((o, i) => `<button type="button" class="btn sec opt mono" data-i="${i}">${esc(o)}</button>`).join("")}</div><p id="q2fb"></p></div>
  <div class="row end"><button type="button" class="btn pri" id="qNext" disabled>다음 문제</button></div>`;
  let a1 = null, a2 = null;
  const done = () => { if (a1 != null && a2 != null) { cq.n++; if (a1 && a2) cq.right++; S.choose.total++; if (a1 && a2) S.choose.right++; markDay(); save(); $("#qNext").disabled = false; } };
  document.querySelectorAll("#q1 button").forEach(b => b.onclick = () => { if (a1 != null) return; a1 = b.dataset.id === pick.t.id; b.classList.add(a1 ? "good" : "bad"); $("#q1fb").textContent = a1 ? "맞아요." : `정답은 ${pick.t.name}이에요.`; done(); });
  document.querySelectorAll("#q2 button").forEach(b => b.onclick = () => { if (a2 != null) return; a2 = opts[+b.dataset.i] === right; b.classList.add(a2 ? "good" : "bad"); $("#q2fb").textContent = a2 ? "맞아요." : `이 상황에 맞는 문장: ${right}`; done(); });
  $("#qNext").onclick = () => choose("preview");
  $("#qEnd").onclick = () => { const r = cq; cq = null; app().innerHTML = `<div class="card cdone"><h1>유형 고르기 끝</h1><p>${r.n}문제 중 ${r.right}문제를 둘 다 맞혔어요.</p><a class="btn pri" href="#home">홈으로</a></div>`; };
}

/* ================= 기록 ================= */
function records() {
  const td = today();
  const miss = Object.entries(S.misses).sort((a, b) => b[1] - a[1]).slice(0, 15);
  const boxes = [0, 0, 0, 0, 0, 0]; let fresh = 0;
  CARDS.forEach(c => { const s = S.cards[c.id]; if (!s) fresh++; else boxes[Math.min(s.box, 5)]++; });
  const maxB = Math.max(1, fresh, ...boxes);
  app().innerHTML = `
  <div class="row between head"><div><div class="lbl">기록</div><h1>연습 기록</h1></div></div>
  <div class="card"><h3>서신 유형별</h3><div class="scroll"><table class="stack"><thead><tr><th>유형</th><th>통과 단계</th><th>단계별 최고 정확도</th><th>다음 복습</th><th>힌트</th></tr></thead><tbody>${D.types.concat(PTYPES.filter(x => S.types[x.id]), PAST.filter(x => S.types[x.id])).map(t => { const p = tp(t.id); return `<tr><td>${esc(t.name)}</td><td>${bar(passedStages(p))} ${passedStages(p)}/5</td><td>${[1, 2, 3, 4, 5].map(k => p.best[k] != null ? `${k}단계 ${pct(p.best[k])}` : "").filter(Boolean).join(" · ") || "–"}</td><td>${p.done5 ? (p.due <= td ? "오늘" : korDate(p.due)) : "5단계 통과 후"}</td><td>${p.hints}회</td></tr>`; }).join("")}</tbody></table></div></div>
  <div class="card"><h3>표현 카드</h3>
    <div class="bars">${[["새 카드", fresh], ["틀림·처음", boxes[0]], ["1번 맞힘", boxes[1]], ["2번", boxes[2]], ["3번", boxes[3]], ["4번", boxes[4]], ["5번 이상", boxes[5]]].map(([l, n]) => `<div class="brow"><span>${l}</span><span class="track"><i style="width:${(n / maxB) * 100}%"></i></span><b>${n}</b></div>`).join("")}</div>
    <p class="lbl">연속으로 맞힌 횟수별 카드 수예요. 많이 맞힐수록 다음 복습까지 간격이 길어져요.</p></div>
  <div class="card"><h3>자주 틀리는 단어</h3>${miss.length ? `<ol class="miss-list">${miss.map(([w, n]) => `<li><span class="mono">${esc(w)}</span><span class="lbl">${n}회</span></li>`).join("")}</ol><button type="button" class="btn sec" id="toCards">카드에 있는 단어는 오늘 복습에 넣기</button><p id="toCardsFb" class="lbl"></p>` : `<p class="lbl">아직 없어요. 단계 익히기나 실전에서 틀린 단어가 여기 모여요.</p>`}</div>
  <div class="card"><h3>실전 기록</h3>${S.exams.length ? `<div class="scroll"><table class="stack"><thead><tr><th>날짜</th><th>유형</th><th>정확도</th><th>구조</th><th>걸린 시간</th><th>분당 단어</th></tr></thead><tbody>${S.exams.slice().reverse().map(e => `<tr><td>${korDate(e.date)}</td><td>${esc((typeById(e.type) || {}).name || e.type)}</td><td>${pct(e.acc)}</td><td>${e.struct ? "완전" : "빠짐·순서"}</td><td>${Math.floor(e.secs / 60)}분 ${e.secs % 60}초</td><td>${e.wpm}</td></tr>`).join("")}</tbody></table></div>` : `<p class="lbl">아직 없어요.</p>`}</div>
  <div class="card"><h3>기록 옮기기</h3><p>기록은 이 브라우저에만 저장돼요. 다른 기기로 옮기려면 아래 코드를 복사해서 그 기기의 같은 칸에 붙여 넣으세요.</p>
    <div class="row"><button type="button" class="btn sec" id="cp">기록 코드 복사</button><span id="cpFb" class="lbl"></span></div>
    <label class="lbl" for="imp">다른 기기에서 복사한 코드 붙여 넣기</label><textarea id="imp" class="mono short" spellcheck="false"></textarea>
    <div class="row"><button type="button" class="btn sec" id="impGo">불러오기</button><button type="button" class="btn sec danger" id="reset">기록 모두 지우기</button></div><div id="recFb"></div></div>`;
  if ($("#toCards")) $("#toCards").onclick = () => {
    let n = 0;
    miss.forEach(([w]) => CARDS.forEach(c => { if (c.ans.includes(normAns(w))) { S.cards[c.id] = Object.assign(S.cards[c.id] || { box: 0, r: 0, w: 0 }, { due: td }); n++; } }));
    save(); $("#toCardsFb").textContent = n ? `${n}장을 오늘 복습에 넣었어요.` : "카드에 있는 단어가 없어요. 대부분 서신 문장 속 단어라서 단계 익히기로 다시 연습하는 편이 좋아요.";
  };
  $("#cp").onclick = () => { const code = JSON.stringify(S); navigator.clipboard?.writeText(code).then(() => $("#cpFb").textContent = "복사했어요.").catch(() => { $("#imp").value = code; $("#cpFb").textContent = "복사가 막혀서 아래 칸에 코드를 넣었어요. 직접 복사하세요."; }); };
  $("#impGo").onclick = () => {
    let o; try { o = JSON.parse($("#imp").value); } catch (e) { $("#recFb").innerHTML = `<p class="bad-t">코드를 읽지 못했어요. 처음부터 끝까지 그대로 붙여 넣었는지 확인하세요.</p>`; return; }
    if (!o || typeof o !== "object" || !o.settings) { $("#recFb").innerHTML = `<p class="bad-t">이 사이트의 기록 코드가 아니에요.</p>`; return; }
    $("#recFb").innerHTML = `<div class="card warnbox"><p>지금 기록을 붙여 넣은 기록으로 바꿀까요?</p><div class="row"><button type="button" class="btn sec" id="iNo">취소</button><button type="button" class="btn pri" id="iYes">바꾸기</button></div></div>`;
    $("#iNo").onclick = () => $("#recFb").innerHTML = "";
    $("#iYes").onclick = () => { S = o; S.settings = Object.assign({}, DEF, S.settings); ["types", "cards", "misses"].forEach(k => S[k] = S[k] || {}); ["exams", "days"].forEach(k => S[k] = S[k] || []); S.newToday = S.newToday || { date: "", n: 0 }; S.choose = S.choose || { right: 0, total: 0 }; save(); records(); };
  };
  $("#reset").onclick = () => {
    $("#recFb").innerHTML = `<div class="card warnbox"><p>단계 진행, 카드, 실전 기록이 모두 지워져요. 설정은 남아요.</p><div class="row"><button type="button" class="btn sec" id="rNo">취소</button><button type="button" class="btn pri" id="rYes">모두 지우기</button></div></div>`;
    $("#rNo").onclick = () => $("#recFb").innerHTML = "";
    $("#rYes").onclick = () => { S = { settings: S.settings, types: {}, cards: {}, exams: [], misses: {}, days: [], newToday: { date: "", n: 0 }, choose: { right: 0, total: 0 } }; drafts = {}; save(); saveDrafts(); cur = { type: null }; records(); };
  };
}


/* ================= 반 서신 ================= */
function rowHTML(r, pLabel, alts) {
  const own = r.text.replace(/[{}]/g, "");
  let al = [];
  if (alts && typeof alts[r.k] === "function") {
    let n = 0; const v = {};
    const tpl = r.text.replace(/\{([^}]*)\}/g, (m, val) => { const k = "x" + (n++); v[k] = val; return "{" + k + "}"; });
    al = alts[r.k](tpl, v).map(a => a.replace(/\{(x\d+)\}/g, (m, k) => "{" + v[k] + "}")).slice(0, 3);
  } else if (alts) al = (alts[r.k] || []).filter(a => a !== own).slice(0, 3);
  const txt = tplHTML(r.text, {}, true).replace(/\n/g, "<br>");
  const tag = r.supplied ? chip("보충", "warn") : r.personal ? chip(pLabel || "개인", "pers") : chip("공통", "");
  return `<li class="lrow ${r.personal ? "is-p" : ""}"><span class="lbl">${esc(r.label)}</span><div><span class="mono">${txt}</span> ${tag}${r.fix ? `<p class="fixnote">고친 곳 · ${esc(r.fix)}</p>` : ""}${r.note ? `<p class="lbl">${esc(r.note)}</p>` : ""}${al.length ? `<details class="alts in"><summary class="lbl">다른 표현 보기 (이 줄 대신 써도 정답)</summary><ul class="plain">${al.map(a => `<li><span class="mono small">${tplHTML(a, {}, true)}</span><p class="lbl">${esc(altNote(a, { row: r }))}</p></li>`).join("")}</ul></details>` : ""}</div></li>`;
}
// 장소의 in 위치 안내 (연사 초청, 민재 서신 제외)
const IN_GUIDE = `<div class="card note-in"><h3>장소의 in 위치</h3><p class="small">선생님은 in을 웬만하면 맨 뒤로 빼서 국가와 함께 쓰라고 하셨어요. in을 뒤로 뺄 때는 도시 뒤에도 쉼표를 찍어요.</p>
  <ul class="plain small"><li><span class="mono">at BEXCO, Busan, in South Korea.</span></li><li><span class="mono">at BEXCO, Busan, in the Republic of Korea.</span> <span class="lbl">Republic of Korea 앞에 in이 바로 오면 the를 붙여요.</span></li>
  <li><span class="mono">at BEXCO in Busan, Republic of Korea.</span> <span class="lbl">in을 앞에 쓴 이 형태도 틀리지 않아요. 단계 익히기에서는 두 형태 모두 정답이에요.</span></li></ul>
  <p class="lbl">장소 이름 앞에는 the를 쓰지 않아요(at the BEXCO ✕).</p></div>`;
function classView(arg) {
  const [lid0, pid0] = (arg || "fb").split("-");
  const L = C.letters.find(x => x.id === lid0) || C.letters[0];
  const pid = pid0 || "teacher";
  const tabs = [{ id: "teacher", name: "풀 블록 형식" }].concat(C.people.filter(p => L.byPerson[p.id]));
  let body = "";
  if (pid === "teacher") {
    const base = typeById(L.base);
    const cmpKeys = ["greet", "event", "aim", "request", "send", "offer", "thanks", "look", "close"];
    const rowsBy = {};
    C.people.forEach(p => { if (L.byPerson[p.id]) rowsBy[p.id] = parseLetter(L.byPerson[p.id]); });
    body = `<div class="card"><h2>풀 블록 형식 (Full Block) 틀</h2><p class="lbl">${esc(L.teacherNote)}</p><ol class="outline">${L.teacher.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
      <div class="row"><a class="btn pri" href="#stage-${base.id}">기준 서신으로 단계 익히기</a></div></div>
      <div class="card"><h2>기준 서신 (공통 문장)</h2><p class="lbl">누구나 같이 써도 되는 문장이에요.${L.id === "fb" ? " 행사 값은 실제 행사(APEC 2025 경주 정상회의)를 바탕으로 새로 지은 상황이에요. 단계 익히기에서 다른 상황(2026 화천산천어축제)도 고를 수 있어요." : L.id === "inv" ? " 행사 값은 실제 행사(G-STAR 2026)를 바탕으로 새로 지은 상황이고, 연사와 회사는 가상이에요. 단계 익히기에서 다른 상황 2개(AGF 2026, 2026 서울국제도서전)도 고를 수 있어요." : " 단계 익히기에서 실제 행사를 바탕으로 지은 다른 상황 2개(우리 바다 컨퍼런스, ITS 세계총회)도 고를 수 있어요."}</p><pre class="model">${modelHTML(base, base.scenarios[0])}</pre>${LEGEND}</div>
      ${L.id === "inv" ? IN_GUIDE : ""}
      <div class="card"><h2>개인 문장 비교</h2><p class="lbl">자리마다 각자 고른 문장이에요. 겹치지 않게 골랐으니 내 문장을 정해서 외우면 돼요.</p>
      <div class="scroll"><table class="stack cmp"><thead><tr><th>자리</th>${tabs.slice(1).map(p => `<th>${esc(p.name)}</th>`).join("")}</tr></thead><tbody>
      ${cmpKeys.map(k => `<tr><td>${esc(KEYLBL[k])}</td>${tabs.slice(1).map(p => { const rs = rowsBy[p.id].filter(r => r.k === k); return `<td class="mono">${rs.map(r => tplHTML(r.text, {}, true).replace(/\n/g, "<br>")).join("<br>") || "–"}</td>`; }).join("")}</tr>`).join("")}
      </tbody></table></div></div>
      ${L.id === "fb" ? `<div class="card"><h2>행사 목적 표현 10가지 (예서님 정리)</h2><ul class="plain cols">${C.purposes.map(([en, ko]) => `<li><span class="mono">${esc(en)}</span> <span class="lbl">${esc(ko)}</span></li>`).join("")}</ul></div>` : ""}`;
  } else {
    const t = PTYPES.find(x => x.id === `p-${L.id}-${pid}`);
    const rows = t.rows;
    const np = rows.filter(r => r.personal).length, nf = rows.filter(r => r.fix).length, ns = rows.filter(r => r.supplied).length;
    body = `<div class="card"><div class="row between"><div><h2>${esc(t.person.name)}님의 ${esc(L.title)}</h2>${t.example ? `<p>${chip(t.example, "warn")} 원문이 끝나지 않아서, 앞부분을 살려 쉬운 문장으로 완성한 예시예요. 이대로 쓸지, 직접 채울지는 해주님이 정하시면 돼요.</p>` : ""}${L.guess && L.guess[pid] ? `<p>${chip("이름 추정", "warn")} ${esc(L.guess[pid])}</p>` : ""}</div>
      ${t.person.id === USER ? `<div class="row"><a class="btn pri" href="#stage-${t.id}">내 서신으로 단계 익히기</a></div>` : ""}</div>
      <div class="facts">${chip(`개인 문장 ${np}`, "pers")} ${chip(`공통 문장 ${rows.length - np - ns}`)}${ns ? " " + chip(`보충 ${ns}`, "warn") : ""} ${chip(`고친 곳 ${nf}`, nf ? "bad" : "good")}</div>
      <p class="lbl">개인 = 이 사람이 고른 문장, 공통 = 누구나 같이 써도 되는 형식 문장. 학생 연락처는 예시값으로 바꿨어요.</p>${LEGEND}${L.id === "inv" && pid !== "minjae" ? IN_GUIDE : ""}
      <ol class="letter">${rows.map(r => rowHTML(r, null, altsFor(L.id))).join("")}</ol></div>`;
  }
  app().innerHTML = `
  <div class="row between head"><div><div class="lbl">규칙·비교 · ${esc(L.date)}</div><h1>${esc(L.title)}</h1></div>
    <div class="row">${C.letters.map(x => `<a class="btn ${x.id === L.id ? "pri" : "sec"}" href="#class-${x.id}${pid !== "teacher" && x.byPerson[pid] ? "-" + pid : ""}">${esc(x.title.split(" (")[0])}</a>`).join("")}</div></div>
  <nav class="ptabs" aria-label="사람별">${tabs.map(p => `<a href="#class-${L.id}${p.id === "teacher" ? "" : "-" + p.id}" class="${p.id === pid ? "on" : ""}" ${p.id === pid ? 'aria-current="page"' : ""}>${esc(p.name)}${L.examples && L.examples[p.id] ? " · 예시" : ""}${L.guess && L.guess[p.id] ? " · 추정" : ""}</a>`).join("")}</nav>
  ${body}
  <details class="card"><summary><b>수업 메모</b></summary><ul class="plain">${C.notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul></details>`;
}


/* ================= 기출 ================= */
function pastView(arg) {
  const groups = {};
  PAST.forEach(t => { const x = t.past; const g = x.learned ? (typeById(x.learned) || {}).name || x.learned : x.cat; (groups[g] = groups[g] || { learned: !!x.learned, items: [] }).items.push(t); });
  const focus = arg ? PAST.find(t => t.past.id === arg) : null;
  app().innerHTML = `
  <div class="row between head"><div><div class="lbl">기출 영문서신</div><h1>기출 서신</h1></div></div>
  <div class="card"><p>배운 유형(견적 요청 서신, 등록 서신)에 해당하면 그 이름으로 묶고, 아직 수업에서 다루지 않은 서신은 제가 붙인 임의 분류로 묶었어요. 서신마다 그 서신만의 문장, 누구나 쓰는 형식 문장, 고친 곳을 규칙·비교 탭과 같은 방식으로 표시해요.</p>
  <p class="lbl">기출 서신은 연습할 수 있지만 서신 유형 목록에는 넣지 않았어요. 연락처 자리의 000은 원문 그대로예요.</p></div>
  ${Object.entries(groups).map(([g, G]) => `<h2 class="sec-h">${esc(g)} ${G.learned ? chip("배운 유형", "good") : chip("수업 미진행 · 임의 분류", "warn")}</h2>
    ${!G.learned && C.pastCats && C.pastCats[g] ? `<div class="card cmpnote"><h3>등록 서신과 비교</h3><ul class="plain">${C.pastCats[g].map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
    ${G.items.map(t => { const rows = t.rows, np = rows.filter(r => r.personal).length, nf = rows.filter(r => r.fix).length; const open = !focus || focus === t;
      return `<details class="card" id="past-${t.past.id}" ${open ? "open" : ""}><summary><b>기출 ${esc(t.past.code)}</b> · ${esc(t.past.event)}</summary>
      <p class="lbl">${esc(t.past.task)}</p>
      <div class="row between"><div class="facts">${chip(`서신 고유 문장 ${np}`, "pers")} ${chip(`공통 문장 ${rows.length - np}`)} ${chip(`고친 곳 ${nf}`, nf ? "bad" : "good")}</div><a class="btn pri" href="#stage-${t.id}">이 서신으로 단계 익히기</a></div>
      <ol class="letter">${rows.map(r => rowHTML(r, "서신 고유", ALTS)).join("")}</ol></details>`; }).join("")}`).join("")}
  <p class="lbl">A22는 한글(.hwp) 파일도 함께 받았는데, 열어서 비교하지는 못했고 같은 내용의 문서 텍스트로 정리했어요.</p>`;
  if (focus) { const el = document.getElementById("past-" + focus.past.id); if (el && el.scrollIntoView) setTimeout(() => el.scrollIntoView({ block: "start" }), 0); }
}

/* ================= 설정 ================= */
function settings() {
  const st = S.settings;
  app().innerHTML = `
  <div class="row between head"><div><div class="lbl">설정</div><h1>설정과 근거</h1></div></div>
  <form class="card form" id="sf">
    <h3>채점</h3>
    <label for="sPass">다음 단계로 가는 단어 정확도 (%)</label><input id="sPass" type="number" min="50" max="100" value="${st.pass}">
    <fieldset><legend>대소문자·문장부호</legend>
      <label class="inline"><input type="radio" name="strict" value="0" ${st.strict ? "" : "checked"}> 관대 (차이는 회색으로만 표시)</label>
      <label class="inline"><input type="radio" name="strict" value="1" ${st.strict ? "checked" : ""}> 엄격 (차이도 틀림으로 셈)</label></fieldset>
    <label for="sMin">실전 제한 시간 (분)</label><input id="sMin" type="number" min="5" max="240" value="${st.examMin}">
    <h3>복습 간격</h3>
    <label for="sTIv">서신 유형 (5단계 통과 뒤, 쉼표로)</label><input id="sTIv" value="${st.typeIv.join(", ")}">
    <label for="sCIv">표현 카드 (쉼표로)</label><input id="sCIv" value="${st.cardIv.join(", ")}">
    <label for="sNew">하루 새 카드 수</label><input id="sNew" type="number" min="0" max="100" value="${st.newPerDay}">
    <label for="sExam">시험 날짜 (넣으면 간격 최대치를 남은 기간의 20% 정도로 맞춤)</label><input id="sExam" type="date" value="${esc(st.examDate)}">
    <h3>서명에 쓸 값 (모범 서신에 들어감)</h3>
    <label for="sName">이름 (영문)</label><input id="sName" value="${esc(st.sender)}">
    <label for="sTitle">직급</label><input id="sTitle" value="${esc(st.title)}">
    <label for="sOrg">소속</label><input id="sOrg" value="${esc(st.org)}">
    <label for="sTel">전화 (견적 요청 서신의 담당자 줄)</label><input id="sTel" value="${esc(st.tel)}">
    <label for="sMail">이메일 (견적 요청 서신의 담당자 줄)</label><input id="sMail" value="${esc(st.email)}">
    <div class="row"><button type="submit" class="btn pri">저장</button><button type="button" class="btn sec" id="sDef">처음 값으로</button><span id="sFb" class="lbl"></span></div>
    <p class="lbl">통과 기준 90%, 복습 간격 1·3·7일, 제한 시간 30분은 근거에서 나온 숫자가 아니라 시험판 출발값이에요. 피드백을 받고 조정하면 됩니다.</p>
  </form>
  <div class="card"><h3>이 사이트가 쓰는 학습법의 근거</h3><ul class="plain">${D.sources.method.map(s => `<li>${esc(s)}</li>`).join("")}</ul></div>
  <div class="card"><h3>서신 표현의 출처</h3><ul class="plain">${D.sources.class.concat(D.sources.words).map(s => `<li>${esc(s)}</li>`).join("")}</ul>
  <p class="lbl">견적 요청 서신은 12월 18일 수업 정리를, 등록 서신은 선생님 작성 요청과 반 답안의 공통 문장을, 연사 초청 서신은 풀 블록 형식 순서와 반 서신·수업 메모를 따랐어요. 예약 확인·감사·협조 요청 서신은 아직 수업에서 배우지 않아 꺼 두었고, 배울 때마다 하나씩 켤 예정이에요.</p></div>`;
  const nums = s => s.split(/[,\s]+/).map(Number).filter(n => n > 0).slice(0, 8);
  $("#sf").onsubmit = e => {
    e.preventDefault();
    const tIv = nums($("#sTIv").value), cIv = nums($("#sCIv").value);
    Object.assign(st, {
      pass: Math.max(50, Math.min(100, +$("#sPass").value || 90)), strict: $("input[name=strict]:checked").value === "1",
      examMin: Math.max(5, Math.min(240, +$("#sMin").value || 30)), typeIv: tIv.length ? tIv : DEF.typeIv, cardIv: cIv.length ? cIv : DEF.cardIv,
      newPerDay: Math.max(0, Math.min(100, +$("#sNew").value || 0)), examDate: $("#sExam").value,
      sender: $("#sName").value.trim() || DEF.sender, title: $("#sTitle").value.trim() || DEF.title, org: $("#sOrg").value.trim() || DEF.org, tel: $("#sTel").value.trim() || DEF.tel, email: $("#sMail").value.trim() || DEF.email
    });
    save(); $("#sFb").textContent = "저장했어요.";
  };
  $("#sDef").onclick = () => { S.settings = Object.assign({}, DEF); save(); settings(); $("#sFb").textContent = "처음 값으로 돌렸어요."; };
}

/* ---------- 시작 ---------- */
window.__YWL = { types: () => ALL_TYPES, PTYPES, PAST, partKey, partsOf, optsOf, vals };
buildCards(); CARDS_READY = true;
function start(data) { if (data && data.drafts && !Object.keys(drafts).length) drafts = data.drafts; route(); }
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
