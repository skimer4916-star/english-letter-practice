/* 채점 엔진: 구조(문단 자리와 순서)와 철자를 따로 봅니다. 자리마다 허용 표현 중 하나면 정답입니다. */
(function (root) {
  const Q = s => s.replace(/[\u2018\u2019\u02BC]/g, "'").replace(/[\u201C\u201D]/g, '"');

  function fill(tpl, v) {
    return tpl.replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m));
  }

  // 이름 대신 쓰는 빈칸 표시(OOO, ooo, 000, ㅇㅇㅇ)는 같은 것으로 봄: 그 글자와 부호로만 된 묶음일 때만 (2,000이나 이메일 예시는 그대로)
  const PH = /[Oo0ㅇ○◯]/g;
  function normWord(w) {
    let s = Q(w);
    if (/^[Oo0ㅇ○◯\-.()\/:,]+$/.test(s) && /[Oo0ㅇ○◯]{2,}/.test(s)) s = s.replace(PH, "0");
    const n = s.toLowerCase().replace(/^[^a-z0-9&]+|[^a-z0-9&]+$/g, "");
    return MONTH[n] || n;
  }
  // 달 이름은 길게 써도, 줄여 써도 같은 것으로 봄 (September = Sep. = Sept.)
  const MONTH = { january: "jan", february: "feb", march: "mar", april: "apr", june: "jun", july: "jul", august: "aug", september: "sep", sept: "sep", october: "oct", november: "nov", december: "dec" };

  function tokenize(text) {
    const out = [];
    const re = /\S+/g;
    let m;
    text = Q(text || "");
    while ((m = re.exec(text))) {
      const n = normWord(m[0]);
      if (!n) continue; // 문장부호만 있는 토큰은 건너뜀
      out.push({ raw: m[0], norm: n, pos: m.index });
    }
    return out;
  }

  function lev(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j), cur = new Array(n + 1);
    for (let i = 1; i <= m; i++) {
      cur[0] = i;
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      [prev, cur] = [cur, prev];
    }
    return prev[n];
  }

  // 두 단어 비교: ok(같음) soft(대소문자·부호만 다름, 관대 모드) case(엄격 모드에서 대소문자·부호 다름) near(철자 틀림) sub(다른 단어)
  function cmp(e, u, strict) {
    if (e.norm === u.norm) {
      if (e.raw === u.raw) return "ok";
      return strict ? "case" : "soft";
    }
    const L = Math.max(e.norm.length, u.norm.length);
    if (e.norm.length >= 3 && u.norm.length >= 3 && lev(e.norm, u.norm) <= (L >= 8 ? 2 : 1)) return "near";
    return "sub";
  }
  const SC = { ok: 3, soft: 3, case: 2, near: 1, sub: -1 };
  const GAP_E = -2, GAP_U = -1;

  // 지역 정렬(스미스-워터먼): 기대 문장 exp를 사용자 토큰 usr[a..b) 안에서 찾음
  function align(exp, usr, a, b, strict) {
    const m = exp.length, n = b - a;
    const H = [], D = [];
    for (let i = 0; i <= m; i++) { H.push(new Float64Array(n + 1)); D.push(new Uint8Array(n + 1)); }
    let best = 0, bi = 0, bj = 0;
    const kinds = [];
    for (let i = 1; i <= m; i++) {
      kinds[i] = [];
      for (let j = 1; j <= n; j++) {
        const k = cmp(exp[i - 1], usr[a + j - 1], strict);
        kinds[i][j] = k;
        const d = H[i - 1][j - 1] + SC[k], up = H[i - 1][j] + GAP_E, lf = H[i][j - 1] + GAP_U;
        let v = 0, dir = 0;
        if (d > v) { v = d; dir = 1; }
        if (up > v) { v = up; dir = 2; }
        if (lf > v) { v = lf; dir = 3; }
        H[i][j] = v; D[i][j] = dir;
        if (v > best) { best = v; bi = i; bj = j; }
      }
    }
    const pairs = [];
    let i = bi, j = bj;
    while (i > 0 && j > 0 && D[i][j]) {
      const dir = D[i][j];
      if (dir === 1) { pairs.push({ e: i - 1, u: a + j - 1, t: kinds[i][j] }); i--; j--; }
      else if (dir === 2) { pairs.push({ e: i - 1, u: null, t: "miss" }); i--; }
      else { pairs.push({ e: null, u: a + j - 1, t: "extra" }); j--; }
    }
    pairs.reverse();
    const startE = i, endE = bi;
    const head = [], tail = [];
    for (let k = 0; k < startE; k++) head.push({ e: k, u: null, t: "miss" });
    for (let k = endE; k < m; k++) tail.push({ e: k, u: null, t: "miss" });
    // 'sub' 쌍은 철자/단어 틀림으로 남김
    const all = head.concat(pairs, tail);
    let ok = 0, near = 0;
    all.forEach(p => { if (p.t === "ok" || p.t === "soft") ok++; else if (p.t === "near") near++; });
    const us = all.filter(p => p.u != null).map(p => p.u);
    return { score: best, pairs: all, ok, near, m, start: us.length ? Math.min(...us) : -1, end: us.length ? Math.max(...us) : -1 };
  }

  function present(r) {
    if (!r || r.start < 0) return false;
    const hit = r.ok + r.near;
    if (r.m <= 2) return r.ok + r.near >= 1 && hit / r.m >= 0.5;
    return hit / r.m >= 0.5 && r.ok >= 2;
  }

  function runs(used) {
    const out = []; let s = -1;
    for (let i = 0; i <= used.length; i++) {
      if (i < used.length && !used[i]) { if (s < 0) s = i; }
      else if (s >= 0) { out.push([s, i]); s = -1; }
    }
    return out;
  }

  function bestFor(slot, v, usr, used, strict) {
    let best = null;
    slot.options.forEach((tpl, oi) => {
      const exp = tokenize(fill(tpl, v));
      runs(used).forEach(([a, b]) => {
        const r = align(exp, usr, a, b, strict);
        r.oi = oi; r.exp = exp;
        const q = (r.ok + r.near * 0.5) / r.m;
        r.q = q;
        if (!best || q > best.q + 1e-9 || (Math.abs(q - best.q) < 1e-9 && r.score > best.score)) best = r;
      });
    });
    return best;
  }

  /*
    grade(slots, values, text, {strict})
    slots: [{key,label,options,req}]
    반환: { acc, rows:[...], missing, orderBad, extraText:[...], words }
  */
  function grade(slots, v, text, opt) {
    const strict = !!(opt && opt.strict);
    const usr = tokenize(text);
    const used = new Array(usr.length).fill(false);
    const res = new Array(slots.length).fill(null);
    let pending = slots.map((_, i) => i);
    while (pending.length) {
      let pick = null, pickR = null;
      for (const si of pending) {
        const r = bestFor(slots[si], v, usr, used, strict);
        if (!present(r)) continue;
        if (!pickR || r.q > pickR.q + 1e-9 || (Math.abs(r.q - pickR.q) < 1e-9 && r.score > pickR.score)) { pick = si; pickR = r; }
      }
      if (pick == null) break;
      res[pick] = pickR;
      for (let k = pickR.start; k <= pickR.end; k++) used[k] = true;
      pending = pending.filter(x => x !== pick);
    }
    // 순서: 찾은 자리의 시작 위치로 최장 증가 부분열
    const found = res.map((r, i) => (r ? { i, s: r.start } : null)).filter(Boolean);
    const L = found.map(() => 1), P = found.map(() => -1);
    for (let a = 0; a < found.length; a++) for (let b = 0; b < a; b++)
      if (found[b].s < found[a].s && L[b] + 1 > L[a]) { L[a] = L[b] + 1; P[a] = b; }
    let end = -1, bl = 0;
    L.forEach((l, k) => { if (l > bl) { bl = l; end = k; } });
    const inOrder = new Set();
    while (end >= 0) { inOrder.add(found[end].i); end = P[end]; }

    let okSum = 0, mSum = 0, missing = 0, orderBad = 0, spell = 0;
    const misses = [];
    const rows = slots.map((s, i) => {
      const r = res[i];
      const req = s.req !== false;
      const alts = s.options.map(t => fill(t, v));
      if (!r) {
        if (req) { missing++; mSum += tokenize(alts[0]).length; }
        return { key: s.key, label: s.label, req, status: req ? "missing" : "skip", alts, unsure: !!s.unsure };
      }
      const ord = inOrder.has(i);
      if (!ord) orderBad++;
      okSum += r.ok; mSum += r.m;
      let errs = 0;
      r.pairs.forEach(p => {
        if (p.t === "near" || p.t === "sub" || p.t === "miss" || p.t === "case") {
          errs++;
          if (p.e != null && p.t !== "miss" && r.exp[p.e].norm.length >= 4) misses.push(r.exp[p.e].norm);
        }
      });
      spell += errs;
      return {
        key: s.key, label: s.label, req, unsure: !!s.unsure,
        status: !ord ? "order" : errs ? "errors" : "ok",
        errs, oi: r.oi, alts, exp: r.exp, pairs: r.pairs, start: r.start, end: r.end
      };
    });
    // 구조 밖 문장(채점 안 함)
    const extra = [];
    runs(used).forEach(([a, b]) => extra.push(usr.slice(a, b).map(t => t.raw).join(" ")));
    const acc = mSum ? okSum / mSum : 0;
    const reqCount = rows.filter(r => r.req).length;
    return { acc, rows, usr, missing, orderBad, spell, extra, misses, words: usr.length, reqCount, structOk: missing === 0 && orderBad === 0 };
  }

  /* 풀 블록 줄 띄움 검사: rules = [[앞 자리, 뒤 자리, 빈 줄 수]] */
  function layoutCheck(text, g, rules) {
    text = Q(text || "");
    const by = {};
    g.rows.forEach(r => { if (r.start != null && r.start >= 0) by[r.key] = r; });
    const out = [];
    (rules || []).forEach(([a, b, n]) => {
      const A = by[a], B = by[b];
      if (!A || !B) return;
      const ea = g.usr[A.end], sb = g.usr[B.start];
      if (!ea || !sb || sb.pos < ea.pos) return;
      const mid = text.slice(ea.pos + ea.raw.length, sb.pos);
      const nl = (mid.match(/\n/g) || []).length;
      const blanks = nl - 1;
      out.push({ a: A.label, b: B.label, want: n, got: blanks < 0 ? -1 : blanks, ok: blanks === n });
    });
    const indent = text.split("\n").filter(l => /^[ \t\u3000]+\S/.test(l)).length;
    return { rules: out, indent, ok: out.every(r => r.ok) && indent === 0 };
  }

  const api = { fill, tokenize, normWord, lev, grade, layoutCheck };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Engine = api;
})(this);
