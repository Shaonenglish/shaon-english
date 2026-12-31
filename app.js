/* =========================================================================
   샤온잉글리쉬 (ShaOn English) — app.js
   localStorage 기반 데모 웹앱. 서버 없이 index.html을 열어 사용합니다.
   ========================================================================= */
(function () {
  'use strict';

  const CFG = window.TALKTALK;
  const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const LENGTHS = CFG.rules.lessonLengths;

  /* ------------------------------------------------------------------ */
  /* 언어 (KR / EN)                                                     */
  /* ?lang=en 으로 바로 영어 화면, 없으면 브라우저에 기억된 값, 기본 한국어 */
  /* ------------------------------------------------------------------ */
  const LANG_KEY = 'talktalk.lang';
  let lang = 'ko';
  (function readLang() {
    let saved = '';
    try { saved = localStorage.getItem(LANG_KEY) || ''; } catch (e) { /* ignore */ }
    if (saved === 'en' || saved === 'ko') lang = saved;
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q === 'en' || q === 'ko') lang = q;
    } catch (e) { /* ignore */ }
  })();
  /* 강사 포털 카드는 필리핀 원어민 강사가 읽는 화면입니다 — 사이트 언어 설정(한/영)과
     관계없이 항상 영어로 그리도록 깊이를 세는 스위치를 둡니다(2026-12-16 대표님 지시).
     withTeacherEn() 안에서 그리는 동안 isEn() 이 true 가 되어 날짜·요일·버튼까지 모두 영어입니다. */
  let teacherEnDepth = 0;
  function withTeacherEn(fn) {
    teacherEnDepth += 1;
    try { return fn(); } finally { teacherEnDepth -= 1; }
  }
  const isEn = () => teacherEnDepth > 0 || lang === 'en';
  /* 2026-12-23 대표님 지시 — 학생이 보는 영어 화면(lang=en)에서는 대표강사 클라라 한 분만 보입니다.
     강사 포털은 withTeacherEn() 이 isEn() 을 켜므로, 화면 언어가 실제로 en 인지로 판단합니다. */
  const enClaraOnly = () => lang === 'en';
  /* 인라인 번역: L('한국어', 'English') */
  const L = (ko, en) => (isEn() && en != null ? en : ko);
  function setLang(next) {
    lang = next === 'en' ? 'en' : 'ko';
    teacherLang = lang;
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
    document.documentElement.setAttribute('lang', lang);
    try {
      const url = new URL(location.href);
      if (lang === 'en') url.searchParams.set('lang', 'en'); else url.searchParams.delete('lang');
      history.replaceState(null, '', url.pathname + (url.search || '') + url.hash);
    } catch (e) { /* ignore */ }
    applyStaticLang();
    syncLangButtons();
    router();
  }
  /* 국문 화면은 영어 수업 전용(대표님 지시 2026-12-12 #51518) — 한국어 분야·클라라는 영문 화면에서만. */
  /* hidden: true 분야(‘문법’ — 대표님 지시 2026-12-14 ‘샤온홈피에 문법은 일단 빼’)는
     신청서·커리큘럼·강사 등록/프로필 선택지에서 뺍니다. config.js 의 분야 목록에는 남겨 두어
     예전에 저장된 신청·시트 데이터는 분야 이름(문법)이 그대로 보입니다. */
  function selectableSubjects() { return (CFG.subjects || []).filter(s => s && !s.hidden); }
  /* 2026-12-24 대표님 지시 — 영어 화면(?lang=en)은 대표강사 클라라(한국어 수업) 한 분뿐이라
     ‘Subject you want’·수강 신청·커리큘럼에는 한국어 분야(ko-hangul·ko-conv·ko-grammar)만 남깁니다.
     국문 화면(?lang=ko)은 기존 영어 분야(일상회화·독해·파닉스·기타)를 그대로 보여 줍니다. */
  function subjectVisible(s) { if (!s || s.hidden) return false; return enClaraOnly() ? !!s.korean : !s.korean; }
  function visibleSubjects() { return (CFG.subjects || []).filter(subjectVisible); }
  /* 영어 화면(클라라 한 분)의 기본 분야 — 클라라가 가르치는 첫 한국어 분야(한글 기초). */
  function firstKoreanSubjectId() {
    const s = visibleSubjects().find(x => x && x.korean);
    return s ? s.id : '';
  }
  function defaultApplySubject() {
    if (enClaraOnly()) { const id = firstKoreanSubjectId(); if (id) return id; }
    return 'conv';
  }
  function koreanOnlySubjects(subs) {
    const list = (subs || []).filter(Boolean);
    return list.length > 0 && list.every(id => isKoreanSubject(id));
  }
  function teacherVisible(t) {
    if (!t) return false;
    /* 2026-12-23 대표님 지시 — 영어 화면에서는 대표강사 클라라 한 분만 보입니다. */
    if (enClaraOnly()) return isKoreanTutor(t);
    if (isEn()) return true;
    if (isKoreanTutor(t)) return false;
    /* 한국어 분야만 가르치는 강사도 국문 화면에서는 빼 둡니다. */
    const subs = Array.isArray(t.subjects) ? t.subjects : [];
    if (koreanOnlySubjects(subs)) return false;
    return true;
  }
  /* [data-ko-hide] 는 국문 화면에서 숨깁니다(한국어 수업 안내·FAQ 등). */
  function applyKoreanUiVisibility() {
    const hide = !isEn();
    $$('[data-ko-hide]').forEach(el => {
      el.hidden = hide;
      el.style.display = hide ? 'none' : '';
    });
  }

  /* index.html 의 [data-en] / [data-en-html] / [data-en-*] 요소를 현재 언어로 */
  function applyStaticLang() {
    $$('[data-en]').forEach(el => {
      if (el.dataset.koText == null) el.dataset.koText = el.textContent;
      el.textContent = isEn() ? el.dataset.en : el.dataset.koText;
    });
    $$('[data-en-html]').forEach(el => {
      if (el.dataset.koHtml == null) el.dataset.koHtml = el.innerHTML;
      el.innerHTML = isEn() ? el.dataset.enHtml : el.dataset.koHtml;
    });
    $$('[data-en-title]').forEach(el => {
      if (el.dataset.koTitle == null) el.dataset.koTitle = el.getAttribute('title') || '';
      el.setAttribute('title', isEn() ? el.dataset.enTitle : el.dataset.koTitle);
    });
    $$('[data-en-aria]').forEach(el => {
      if (el.dataset.koAria == null) el.dataset.koAria = el.getAttribute('aria-label') || '';
      el.setAttribute('aria-label', isEn() ? el.dataset.enAria : el.dataset.koAria);
    });
    $$('[data-setlang]').forEach(b => b.classList.toggle('on', b.dataset.setlang === lang));
    const md = document.querySelector('meta[name="description"]');
    if (md) {
      if (!md.dataset.ko) md.dataset.ko = md.getAttribute('content') || '';
      md.setAttribute('content', isEn()
        ? 'Learn Korean or English one to one with a native teacher — 30 or 50 minute online classes in a video room built into the site. Choose a Filipino native teacher or a teacher based in Korea. Hangul, conversation, grammar, free level test, fixed weekly time.'
        : md.dataset.ko);
    }
    const ogt = document.querySelector('meta[property="og:title"]');
    if (ogt) {
      if (!ogt.dataset.ko) ogt.dataset.ko = ogt.getAttribute('content') || '';
      ogt.setAttribute('content', isEn() ? 'ShaOn English | 1:1 Korean & English online classes' : ogt.dataset.ko);
    }
    document.title = pageTitle(currentRoute());
    applyKoreanUiVisibility();
  }
  function pageTitle(route) {
    const b = isEn() ? CFG.brand.en : CFG.brand.ko;
    if (route === 'apply') return L('수강 신청', 'Enrol') + ' | ' + b;
    if (route === 'mypage') return L('내 강의실', 'My Classroom') + ' | ' + b;
    if (route === 'admin') return L('관리자', 'Admin') + ' | ' + b;
    if (route === 'teacher') return L('강사 포털', 'Teacher Portal') + ' | ' + b;
    if (route === 'posttest') return L('인터뷰 후 수강신청', 'Enrol after interview') + ' | ' + b;
    if (route === 'library') return L('학생 자료실', 'Student Library') + ' | ' + b;
    return isEn()
      ? `${CFG.brand.en} | 1:1 Korean & English online classes`
      : `${CFG.brand.ko} | 원어민 1:1 화상영어`;
  }
  const STORE_KEY = 'talktalk.state.v1';
  const SESSION_KEY = 'talktalk.session.v1';

  /* ------------------------------------------------------------------ */
  /* 유틸                                                               */
  /* ------------------------------------------------------------------ */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad2 = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  /* 저장된 ISO 문자열을 한국 시간 기준 날짜(YYYY-MM-DD)로 */
  const dateOfIso = s => { const d = new Date(s); return isNaN(d.getTime()) ? String(s || '').slice(0, 10) : iso(d); };
  const parseDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const todayISO = () => iso(new Date());
  const lessonAt = b => new Date(`${b.date}T${b.time}:00`);
  const won = n => isEn() ? `₩${Number(n).toLocaleString('en-US')}` : `${Number(n).toLocaleString('ko-KR')}원`;
  /* 동적 화면의 KR|EN 버튼 상태 (헤더·푸터) */
  function syncLangButtons() {
    $$('[data-setlang]').forEach(b => b.classList.toggle('on', b.dataset.setlang === lang));
    $$('[data-tlang]').forEach(b => b.classList.toggle('on', b.dataset.tlang === lang));
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = p => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  function fmtDate(s) {
    const d = parseDate(s);
    if (isEn()) return `${DAYS_EN[d.getDay()]}, ${d.toLocaleString('en-US', { month: 'short' })} ${d.getDate()}`;
    return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DAYS[d.getDay()]})`;
  }
  function fmtDateShort(s) {
    const d = parseDate(s);
    return `${d.getMonth() + 1}/${d.getDate()} (${(isEn() ? DAYS_EN : DAYS)[d.getDay()]})`;
  }
  function fmtTime(t) {
    const [h, m] = t.split(':').map(Number);
    if (isEn()) return `${h % 12 || 12}:${pad2(m)} ${h < 12 ? 'AM' : 'PM'}`;
    const ap = h < 12 ? '오전' : '오후';
    const hh = h % 12 || 12;
    return `${ap} ${hh}:${pad2(m)}`;
  }
  function fmtDT(b) { return `${fmtDate(b.date)} ${fmtTime(b.time)}`; }
  function hoursUntil(b) { return (lessonAt(b) - new Date()) / 36e5; }
  function dday(dateStr) {
    const a = parseDate(todayISO()), b = parseDate(dateStr);
    const diff = Math.round((b - a) / 864e5);
    if (diff === 0) return L('오늘', 'Today');
    if (diff === 1) return L('내일', 'Tomorrow');
    return isEn() ? `in ${diff} days` : `${diff}일 뒤`;
  }
  function nextWeekdayISO(wd, weeksAhead = 0) {
    let d = new Date();
    let diff = (wd - d.getDay() + 7) % 7;
    if (diff === 0) diff = 7;
    d = addDays(d, diff + 7 * weeksAhead);
    return iso(d);
  }
  function pastWeekdayISO(wd, weeksBack = 1) {
    let d = new Date();
    let diff = (d.getDay() - wd + 7) % 7;
    if (diff === 0) diff = 7;
    d = addDays(d, -(diff + 7 * (weeksBack - 1)));
    return iso(d);
  }
  function timeSlots() {
    const out = [];
    const step = CFG.rules.slotStepMinutes || 30;
    for (let m = CFG.rules.openHour * 60; m <= CFG.rules.closeHour * 60; m += step) {
      out.push(`${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`);
    }
    return out;
  }
  function toMin(t) { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + m; }
  function slotEnd(time, minutes) {
    const end = toMin(time) + Number(minutes || CFG.rules.lessonMinutes);
    return `${pad2(Math.floor(end / 60))}:${pad2(end % 60)}`;
  }
  function spansOverlap(startA, minutesA, startB, minutesB) {
    const a1 = toMin(startA), a2 = a1 + Number(minutesA || 30);
    const b1 = toMin(startB), b2 = b1 + Number(minutesB || 30);
    return a1 < b2 && b1 < a2;
  }
  /* 시간 칸 — 기본은 10:00~21:00(closeHour+60 이내 종료).
     2026-12-23: 영어 화면(클라라 한 분)에서는 클라라가 열어 둔 이른 아침(07:00~)·늦은 밤(21:00~) 시간도 함께 보여 줍니다. */
  function slotsFor(minutes, teacher) {
    const mins = Number(minutes || CFG.rules.lessonMinutes);
    const limit = CFG.rules.closeHour * 60 + 60;
    const base = timeSlots().filter(t => toMin(t) + mins <= limit);
    if (!enClaraOnly() || !teacher || !teacher.availability) return base;
    const set = {};
    base.forEach(x => { set[x] = 1; });
    Object.keys(teacher.availability).forEach(d => {
      (teacher.availability[d] || []).forEach(x => {
        if (teacherFreeForWeekday(teacher, Number(d), x, mins)) set[x] = 1;
      });
    });
    return Object.keys(set).sort();
  }
  function teacherOf(id) {
    return CFG.teacherTypes.find(t => t.id === id) || CFG.teacherTypes[0];
  }
  function teacherIdOf(e) { return (e && e.teacherType) || CFG.defaultTeacherType; }
  function teacherName(e) { return typeName(teacherOf(teacherIdOf(e))); }
  function rateFor(minutes, teacherId) {
    const t = teacherOf(teacherId);
    return Number((t.rate && t.rate[Number(minutes)]) || 0);
  }
  function priceFor(weekly, months, minutes, teacherId) {
    const base = rateFor(minutes, teacherId) * Number(weekly) * CFG.rules.monthlyWeeks;
    const t = CFG.termOptions.find(x => x.months === months) || { discount: 0 };
    return Math.round((base * months * (1 - t.discount)) / 100) * 100;
  }
  /* 할인 전 정가 — rate 보다 큰 값일 때만 취소선으로 보여 줍니다. (config.js teacherTypes.listRate) */
  function listRateFor(minutes, teacherId) {
    const t = teacherOf(teacherId);
    const list = Number((t.listRate && t.listRate[Number(minutes)]) || 0);
    return list > rateFor(minutes, teacherId) ? list : 0;
  }
  function saleBadgeHTML() { return `<span class="sale-badge">${L('할인중', 'Sale')}</span>`; }
  /* 회당 단가 HTML — 정가가 있으면 `15,000원 취소선 → 12,000원 할인중` */
  function rateHTML(minutes, teacherId) {
    const per = rateFor(minutes, teacherId);
    const list = listRateFor(minutes, teacherId);
    return list
      ? `<s class="was">${won(list)}</s><span class="was-arrow">→</span><b>${won(per)}</b>${saleBadgeHTML()}`
      : `<b>${won(per)}</b>`;
  }
  function teacherRateLabel(t) {
    return isEn()
      ? `${won(t.rate[30])} / 30 min · ${won(t.rate[50])} / 50 min`
      : `30분 ${won(t.rate[30])} · 50분 ${won(t.rate[50])}`;
  }
  function teacherRateLabelHTML(t) {
    return [30, 50].map(m => (isEn() ? `${m} min ` : `${m}분 `) + rateHTML(m, t.id)).join(' · ');
  }
  function creditsFor(weekly, months) {
    return weekly * CFG.rules.monthlyWeeks * months;
  }
  function discountPct(months) {
    const t = CFG.termOptions.find(x => x.months === months);
    return t ? Math.round(t.discount * 100) : 0;
  }
  /* ------------------------------------------------------------------ */
  /* 매월 1일 결제·갱신 + 첫 달 일할 계산 (2026-12-19 대표님 지시)          */
  /*   · 첫 달: 첫 수업 시작일~그 달 말일의 실제 수업 날짜 수 × 회당 단가    */
  /*     (필리핀 현지 원어민 30분 8,000원 · 50분 12,000원 — rateFor 기준)   */
  /*   · 정규 1개월 수강료를 넘지 않게 상한을 둡니다(1일에 시작하면 한 달).  */
  /*   · 다음 달 1일부터 매월 1일 정규 월 수강료 결제·갱신.                 */
  /*   · 3·6개월 장기할인은 첫 달 일할과 섞지 않고 '다음 달 1일부터' 남은   */
  /*     개월의 월 수강료에만 적용합니다.                                   */
  /*   · 공휴일·휴강은 기존 사이트 정책대로 따로 빼지 않습니다(요일 기준).   */
  /* ------------------------------------------------------------------ */
  function kstToday() { return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); }
  function ymdOk(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')); }
  function ymdUtc(s) { const p = String(s).split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); }
  function ymdWd(s) { return new Date(ymdUtc(s)).getUTCDay(); }
  function ymdAdd(s, n) { return new Date(ymdUtc(s) + n * 864e5).toISOString().slice(0, 10); }
  function ymdMonthEnd(s) { const p = String(s).split('-').map(Number); return new Date(Date.UTC(p[0], p[1], 0)).toISOString().slice(0, 10); }
  const PR_EN_MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function prDateText(s, withMonth) {
    const p = String(s).split('-').map(Number), wd = ymdWd(s);
    if (isEn()) return (withMonth ? PR_EN_MO[p[1] - 1] + ' ' : '') + p[2] + ' (' + DAYS_EN[wd] + ')';
    return (withMonth ? p[1] + '/' : '') + p[2] + '(' + DAYS[wd] + ')';
  }
  function prMonthText(m) { return isEn() ? PR_EN_MO[(Number(m) - 1) % 12] : `${Number(m)}월`; }
  function prDayNames(days) { return (days || []).map(d => isEn() ? DAYS_EN[Number(d)] : DAYS[Number(d)] + '요일').join(' · '); }
  /* 수업 요일 집합에서 오늘부터 가장 가까운 수업일 — 오늘 수업 시각이 이미 지났으면 다음 주기 */
  function prNextClassDay(days, time) {
    const ds = (days || []).map(Number).filter(d => d >= 0 && d <= 6);
    if (!ds.length) return '';
    let s = kstToday();
    const now = new Date(Date.now() + 9 * 3600e3);
    const nowMin = now.getUTCHours() * 60 + now.getUTCMinutes();
    const tp = String(time || '').split(':');
    const tMin = (Number(tp[0]) || 0) * 60 + (Number(tp[1]) || 0);
    for (let i = 0; i < 21; i++) {
      if (ds.indexOf(ymdWd(s)) >= 0 && !(i === 0 && time && nowMin >= tMin)) return s;
      s = ymdAdd(s, 1);
    }
    return '';
  }
  function prSnapDay(s, days) {
    const ds = (days || []).map(Number);
    if (!ymdOk(s)) return '';
    if (!ds.length) return s;
    let x = s;
    for (let i = 0; i < 8; i++) { if (ds.indexOf(ymdWd(x)) >= 0) return x; x = ymdAdd(x, 1); }
    return s;
  }
  /* 기본 시작일 — 레벨테스트 때 적은 희망 시작일이 오늘 이후면 그 날, 아니면 가장 가까운 수업일 */
  function prSuggestStart(days, time, hint) {
    const today = kstToday();
    const base = (ymdOk(hint) && hint >= today) ? hint : prNextClassDay(days, time);
    return prSnapDay(base, days);
  }
  /* 첫 달 일할 계산 — 시작일~그 달 말일의 실제 수업 날짜 수 × 회당 단가(정규 1개월 수강료 상한)
     · 확정 요일이면 그 요일들의 실제 날짜 수가 곧 수업 횟수.
     · 선택 요일 하나뿐이고 주 횟수가 더 많으면(주 1~7회) '그 요일이 남은 주 수 × 주 횟수'로 셉니다. */
  function prCalc(start, days, minutes, weekly, teacherType) {
    const ds = [];
    (days || []).forEach(d => { const n = Number(d); if (n >= 0 && n <= 6 && ds.indexOf(n) < 0) ds.push(n); });
    const wk = Math.max(1, Number(weekly) || ds.length || 1);
    const rate = rateFor(minutes, teacherType);
    const mon = priceFor(wk, 1, minutes, teacherType);
    if (!ymdOk(start) || !ds.length || !rate) return null;
    const end = ymdMonthEnd(start);
    const dates = [];
    for (let s = start; s <= end; s = ymdAdd(s, 1)) if (ds.indexOf(ymdWd(s)) >= 0) dates.push(s);
    const scaled = ds.length < wk;
    const count = scaled ? dates.length * wk : dates.length;
    const raw = count * rate;
    const p = start.split('-').map(Number);
    return {
      start, days: ds, dates, count, weeks: dates.length, weekly: wk, scaled,
      rate, raw, monthly: mon, amount: Math.min(raw, mon), capped: raw > mon,
      /* 마지막 주 시작 합산 결제 — 그 달 말일까지 남은 수업이 4회 이하이면 다음 달 1개월 수강료를 합산합니다. */
      bundle: count > 0 && count <= 4,
      month: p[1], nextMonth: p[1] === 12 ? 1 : p[1] + 1
    };
  }
  /* 다음 달 1일부터 낼 월 수강료 — 3·6개월 장기할인(5%·10%)은 여기에만 적용 */
  function prMonthly(monthly, months) {
    const pct = discountPct(months);
    const fee = Math.round(Number(monthly) * (1 - pct / 100) / 100) * 100;
    return { pct, fee, fullMonths: Math.max(0, Number(months) - 1) };
  }
  /* 마지막 주 시작 합산 결제 (2026-12-20 대표님 지시 — "마지막주 등록시 다음달것같이결제")        */
  /*   · 시작일 기준 그 달 말일까지 남은 수업이 4회 이하이면 첫 달 남은 수업료 + 다음 달        */
  /*     1개월 정규 수강료를 이번 결제에 합산합니다.                                            */
  /*   · 3·6개월 장기할인이면 합산한 다음 달도 할인 개월에 포함(남은 할인 개월에서 1개 차감).   */
  function prBundleFee(pr, months) { return (pr && pr.bundle) ? prMonthly(pr.monthly, Number(months) || 1).fee : 0; }
  /* 다음 결제일 — 마지막 주 합산이면 다다음 달 1일(예: 12/29 시작 → 2027-02-01), 아니면 다음 달 1일. */
  function prNextPayDate(pr) {
    if (!pr) return '';
    const p = String(pr.start || '').split('-').map(Number);
    if (p.length !== 3 || !p[0]) return '';
    return new Date(Date.UTC(p[0], p[1] - 1 + (pr.bundle ? 2 : 1), 1)).toISOString().slice(0, 10);
  }
  function prNextPayLine(pr) {
    if (!pr) return '';
    return L(`다음 결제일: ${prNextPayDate(pr)} (매월 1일 갱신)`, `Next payment date: ${prNextPayDate(pr)} (renewed on the 1st of each month)`);
  }
  /* 마지막 주 합산 결제 내역 — '12월 남은 수업 3회: 36,000원 / + 1월 정규 수업 (주 3회): 144,000원 (마지막 주 시작 합산 결제) / 이번 결제 합계: 180,000원' */
  function prBundleHTML(pr, months) {
    if (!pr || !pr.bundle) return '';
    const m = prMonthly(pr.monthly, Number(months) || 1);
    return `<div class="pr-bundle">
        <div class="pr-bundle-row">${L(`${pr.month}월 남은 수업 ${pr.count}회`, `${prMonthText(pr.month)} remaining classes (${pr.count})`)}: <b>${won(pr.amount)}</b></div>
        <div class="pr-bundle-row">+ ${m.pct
          ? L(`${pr.nextMonth}월 수업 (주 ${pr.weekly}회 · 장기할인 ${m.pct}%)`, `${prMonthText(pr.nextMonth)} classes (${pr.weekly}×/week · ${m.pct}% term discount)`)
          : L(`${pr.nextMonth}월 정규 수업 (주 ${pr.weekly}회)`, `${prMonthText(pr.nextMonth)} regular classes (${pr.weekly}×/week)`)}: <b>${won(m.fee)}</b> <em>${L('(마지막 주 시작 합산 결제)', '(last-week start bundled payment)')}</em></div>
        <div class="pr-bundle-row total">${L('이번 결제 합계', 'Total due now')}: <b>${won(pr.amount + m.fee)}</b></div>
        <div class="pr-bundle-row next">${esc(prNextPayLine(pr))}</div>
      </div>`;
  }
  /* 다음 달 첫 주 첫 수업일 — 마지막 주 시작 대신 고를 수 있는 ② 안(예: 화·수·목 → 2027-01-05(화)). */
  function prFirstClassNextMonth(start, days) {
    const p = String(start || '').split('-').map(Number);
    if (p.length !== 3 || !p[0]) return '';
    return prSnapDay(new Date(Date.UTC(p[0], p[1], 1)).toISOString().slice(0, 10), days);
  }
  /* 마지막 주(4회 이하) 시작이면 결제 방법 2가지를 계산해 고른 쪽을 돌려줍니다(2026-12-20 대표님 지시).
     ① bundle — 이번 달 남은 수업 + 다음 달 한 달 합산(기본·추천)
     ② next   — 다음 달 첫 주부터 시작·한 달 정규 결제(금액 부담 축소) */
  function prWithChoice(base, days, minutes, weekly, teacherType, holder) {
    if (!base || !base.bundle) return base;
    const alt = prCalc(prFirstClassNextMonth(base.start, days), days, minutes, weekly, teacherType);
    const choice = (holder.payChoice === 'next' && alt && !alt.bundle) ? 'next' : 'bundle';
    const out = Object.assign({}, choice === 'next' ? alt : base);
    out.canChoose = true; out.choice = choice; out.b = base; out.n = alt || base;
    return out;
  }
  /* 결제 방법 선택 카드 — ① 기본·추천 / ② 다음 달 첫 주부터 시작 */
  function prChoiceHTML(pr, months) {
    if (!pr || !pr.canChoose) return '';
    const b = pr.b, a = pr.n, m = prMonthly(b.monthly, Number(months) || 1);
    const onB = pr.choice !== 'next', onN = pr.choice === 'next';
    const npB = prNextPayDate(b), npA = prNextPayDate(a);
    const aTxt = isEn() ? prDateText(a.start, true) : `${a.start}(${DAYS[ymdWd(a.start)]})`;
    const npTxt = isEn() ? prMonthText(Number(npB.slice(5, 7))) + ' ' + Number(npB.slice(8, 10))
      : `${Number(npB.slice(5, 7))}/${Number(npB.slice(8, 10))}`;
    return `<div class="pr-choice" role="radiogroup" aria-label="${L('결제 방법 선택', 'Choose how to pay')}">
        <button type="button" class="pr-opt${onB ? ' on' : ''}" data-pr-choice="bundle" role="radio" aria-checked="${onB}">
          <span class="pr-opt-badge">${L('추천', 'Recommended')}</span>
          <strong>① ${L('이번 달 남은 수업 + 다음 달 한 달 함께 결제', 'Rest of this month + next month together')}</strong>
          <span>${L(`${prDateText(b.start, true)} 시작 ${b.count}회 ${won(b.amount)} + ${prMonthText(b.nextMonth)} 정규 ${won(m.fee)} = `, `${prDateText(b.start, true)} start, ${b.count} classes ${won(b.amount)} + ${prMonthText(b.nextMonth)} regular ${won(m.fee)} = `)}<b>${won(b.amount + m.fee)}</b></span>
          <span class="pr-opt-sub">${L(`다음 결제일 ${npB} · 한 번에 결제하고 ${npTxt}까지 추가 결제 없음`, `Next payment ${npB} · pay once, nothing more until ${npTxt}`)}</span>
        </button>
        <button type="button" class="pr-opt${onN ? ' on' : ''}" data-pr-choice="next" role="radio" aria-checked="${onN}">
          <strong>② ${L('다음 달 첫 주부터 시작 · 한 달 정규 결제', 'Start the first week of next month · one regular month')}</strong>
          <span>${L(`${aTxt} 첫 수업 시작 · `, `${aTxt} first class · `)}<b>${won(a.amount)}</b></span>
          <span class="pr-opt-sub">${L(`다음 결제일 ${npA} · 금액 부담을 줄이고 싶을 때 선택!`, `Next payment ${npA} · choose this to pay less now`)}</span>
        </button>
      </div>`;
  }
  /* 선택한 결제 방법의 금액 내역 — ① 합산 내역 / ② 다음 달 정규 1개월 / 일반은 기존 한 줄 */
  function prBreakdownHTML(pr, months) {
    if (!pr) return '';
    if (pr.canChoose && pr.choice === 'next') {
      return `<div class="pr-bundle">
        <div class="pr-bundle-row">${L(`${pr.month}월 정규 수업 1개월 (주 ${pr.weekly}회)`, `${prMonthText(pr.month)} regular classes — 1 month (${pr.weekly}×/week)`)}: <b>${won(pr.amount)}</b></div>
        <div class="pr-bundle-row total">${L('이번 결제 합계', 'Total due now')}: <b>${won(pr.amount)}</b></div>
        <div class="pr-bundle-row next">${esc(prNextPayLine(pr))}</div>
      </div>`;
    }
    if (pr.bundle) return prBundleHTML(pr, months);
    return `<div class="pr-sum"><b>${esc(prFirstLine(pr))}</b> <span class="sep">/</span> ${esc(prNextLine(pr.monthly, months, pr))}</div>
      <p class="pr-next-pay">${esc(prNextPayLine(pr))}</p>`;
  }
  /* 결제 방법 카드 클릭 — holder(postTest·applyState)의 payChoice 를 바꾸고 다시 그립니다. */
  function wirePrChoice(holder, redraw, scope) {
    const rootEl = scope ? $(scope) : document;
    if (!rootEl) return;
    $$('[data-pr-choice]', rootEl).forEach(b => b.addEventListener('click', () => {
      holder.payChoice = b.dataset.prChoice === 'next' ? 'next' : 'bundle';
      const y = window.scrollY;
      redraw();
      window.scrollTo({ top: y, behavior: 'auto' });
    }));
  }
  /* 날짜 목록 — '12/21(월), 22(화), 23(수) …' */
  function prDatesText(pr) { return (pr.dates || []).map((d, i) => prDateText(d, i === 0)).join(', '); }
  /* 첫 달 일할 안내 한 줄 — '12월 첫 달 일할 계산(6회): 72,000원 / 다음 달(1월)부터 매월 1일 144,000원' */
  function prFirstLine(pr) {
    return L(`${pr.month}월 첫 달 일할 계산(${pr.count}회): ${won(pr.amount)}`,
      `${prMonthText(pr.month)} first month (${pr.count} classes): ${won(pr.amount)}`);
  }
  function prNextLine(monthly, months, pr) {
    const cur = pr ? pr.month : Number(kstToday().slice(5, 7));
    const nm = cur === 12 ? 1 : cur + 1;
    const m = prMonthly(monthly, months);
    const base = L(`다음 달(${nm}월)부터 매월 1일 ${won(m.fee)}`, `from the 1st of next month ${won(m.fee)}`);
    return m.fullMonths ? L(`${base} × ${m.fullMonths}개월 (장기할인 ${m.pct}%)`, `${base} × ${m.fullMonths} mo (term discount ${m.pct}%)`) : base;
  }
  /* 요일 값이 실제로 골라졌는지 — 일요일은 0이라 거짓으로 보이므로 따로 판단합니다. */
  function hasDay(v) { return v !== '' && v !== null && v !== undefined && !Number.isNaN(Number(v)); }
  function weekdayLabel(wd) {
    const w = CFG.weekdays.find(x => x.value === Number(wd));
    if (!w) return '-';
    return isEn() ? (w.fullEn || w.labelEn) : `${w.label}요일`;
  }
  /* 설정에 든 이름·문구를 현재 언어로 (…En 값이 없으면 한국어) */
  function bi(obj, key) {
    if (!obj) return '';
    const ko = obj[key] != null ? obj[key] : '';
    const en = obj[key + 'En'];
    return isEn() && en != null ? en : ko;
  }
  function typeName(t) { return t ? bi(t, 'name') : ''; }
  function lengthLabel(len) { return bi(len, 'label'); }
  function termLabel(t) { return bi(t, 'label'); }
  function subjectIdsOf(e) {
    if (!e) return [];
    if (Array.isArray(e.subjectIds) && e.subjectIds.length) return e.subjectIds.slice();
    return e.subjectId ? [e.subjectId] : [];
  }
  function subjectNameOfId(id, custom) {
    if (id === 'etc') return custom || L('기타', 'Other');
    const s = CFG.subjects.find(x => x.id === id);
    return s ? bi(s, 'name') : (id || '');
  }
  function subjectOf(e) {
    const s = CFG.subjects.find(x => x.id === e.subjectId);
    if (s) return s;
    return { id: 'etc', name: e.subjectName || L('수업', 'Class'), nameEn: e.subjectName || 'Class', emoji: '📘' };
  }
  function subjectText(e) {
    if (!e) return '';
    const ids = subjectIdsOf(e);
    if (!ids.length) return e.subjectName || '';
    const names = ids.map(id => subjectNameOfId(id, e.subjectName));
    return names.join(' · ');
  }
  function isKoreanSubject(id) {
    const list = Array.isArray(id) ? id : [id];
    return list.some(x => {
      const s = CFG.subjects.find(y => y.id === x);
      return !!(s && s.korean);
    });
  }
  /* 학생에게 닫아 둔 강사 유형 — config.js studentClosedTypes (대표님 지시 2026-12-14
     ‘화상 국내선생님 막아둬 우선 필리핀만 열자’).
     영어 수업 화면(첫화면 요금표·수강 신청·레벨테스트)에서는 보이지 않고 신청도 막힙니다.
     한국어 수업(korean: true 분야)은 국내 거주 강사만 맡으므로 그대로 열어 둡니다. */
  function closedTypeIds() { return (CFG.studentClosedTypes || []).map(String); }
  function isClosedType(typeId) { return closedTypeIds().indexOf(String(typeId)) >= 0; }
  /* 차단한 유형이라도 그 분야가 한국어 수업이면 열어 둡니다. (분야가 없으면 영어 수업으로 봅니다)
     2026-12-23 대표님 지시 — 영어 화면은 대표강사 클라라 한 분만 보이므로 국내 거주 유형을 닫지 않습니다. */
  function typeClosedFor(typeId, subjectIds) { return !enClaraOnly() && isClosedType(typeId) && !isKoreanSubject(subjectIds); }
  function teacherTypesFor(subjectId) {
    const all = CFG.teacherTypes;
    if (isKoreanSubject(subjectId)) {
      const list = all.filter(t => t.korean);
      if (list.length) return list;
    }
    /* 2026-12-23 대표님 지시 — 영어 화면은 대표강사 클라라(국내 거주 유형) 한 분만 보입니다. */
    if (enClaraOnly()) {
      const list = all.filter(t => t.korean);
      if (list.length) return list;
    }
    /* 영어 수업은 학생에게 열어 둔 유형만 — 지금은 필리핀 현지 원어민만 남습니다. */
    const open = all.filter(t => !isClosedType(t.id));
    return open.length ? open : all;
  }
  function minutesOf(e) { return Number(e && e.minutes) || CFG.rules.lessonMinutes; }
  function prefsOf(e) {
    const list = (e && Array.isArray(e.prefs) && e.prefs.length) ? e.prefs : (e && e.fixed ? [e.fixed] : []);
    return list.filter(p => p && hasDay(p.weekday) && p.time);
  }
  function prefLabel(p) { return `${weekdayLabel(p.weekday)} ${fmtTime(p.time)}`; }
  function prefRows(list) {
    return (list || []).map((p, i) => ({ ...p, rank: i + 1 })).filter(p => p && hasDay(p.weekday) && p.time);
  }
  /* ------------------------------------------------------------------ */
  /* 레벨테스트 1·2·3지망 — 실제 날짜까지 보여 주기                      */
  /*   2026-12-16 대표님 지시: 강사 카드에 ‘화 12:30 (KST)’만 보여서      */
  /*   어느 날짜인지, 몇 지망인지 알 수 없어 확정을 못 한다는 지적.       */
  /*   · 신청서가 날짜를 함께 보냈으면(prefs[].date) 그 날짜를 그대로     */
  /*     씁니다.                                                        */
  /*   · 예전 신청은 요일만 남아 있어서 신청 시각(createdAt, KST) 이후    */
  /*     가장 가까운 그 요일을 실제 날짜로 계산합니다.                    */
  /* ------------------------------------------------------------------ */
  function kstStampOf(v) {
    const s = String(v || '').trim();
    const m = s.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
    if (!m) return '';
    /* 시트에 ‘2026-12-16T23:01:00’ 처럼 오프셋 없이 적힌 값은 이미 KST 입니다. */
    if (!/(Z|[+-]\d{2}:?\d{2})$/i.test(s)) return `${m[1]}T${m[2]}`;
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return `${m[1]}T${m[2]}`;
    const k = new Date(d.getTime() + 9 * 36e5);
    return `${k.getUTCFullYear()}-${pad2(k.getUTCMonth() + 1)}-${pad2(k.getUTCDate())}T${pad2(k.getUTCHours())}:${pad2(k.getUTCMinutes())}`;
  }
  function ltSlotISO(p, createdAt) {
    if (!p) return '';
    const own = String(p.date || '');
    if (/^\d{4}-\d{2}-\d{2}$/.test(own)) return own;
    if (!hasDay(p.weekday)) return '';
    const at = kstStampOf(createdAt);
    const base = at ? at.slice(0, 10) : todayISO();
    const d = parseDate(base);
    let out = iso(addDays(d, (Number(p.weekday) - d.getDay() + 7) % 7));
    /* 신청한 바로 그 날의 그 시간이 이미 지났으면 다음 주 같은 요일로 봅니다
       (수 13:00 을 수 23:01 에 신청 → 다음 주 수요일). */
    const time = /^\d{2}:\d{2}$/.test(String(p.time || '')) ? String(p.time) : '23:59';
    if (at && `${out}T${time}` <= at) out = iso(addDays(parseDate(out), 7));
    return out;
  }
  /* ‘12/22 (화) 12:30’ — 24시간 표기 그대로(강사·학생이 시트와 같은 값으로 봅니다). */
  function ltSlotText(p, createdAt) {
    if (!p) return '';
    const time = String(p.time || '');
    const d = ltSlotISO(p, createdAt);
    if (!d) return time;
    return `${fmtDateShort(d)} ${time}`.trim();
  }
  /* ‘Dec 22 (Tue)’ — 영문 강사 카드의 시작일 표기 (Intl 없이 달 이름 고정) */
  const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function ltDateEnShort(s) {
    const d = parseDate(s);
    if (!d || Number.isNaN(d.getTime())) return String(s || '');
    return `${MONTHS_EN[d.getMonth()]} ${d.getDate()} (${DAYS_EN[d.getDay()]})`;
  }
  /* 1지망 / 2지망 / 3지망 (영문 1st / 2nd / 3rd) */
  function ltRankText(i) {
    if (isEn()) return ['1st', '2nd', '3rd'][i] || `${i + 1}th`;
    return `${i + 1}지망`;
  }
  function ltRankChip(i) {
    return ltRankText(i);
  }
  function prefSummary(e) {
    const list = prefsOf(e);
    if (!list.length) return L('미정', 'not set');
    return list.map((p, i) => isEn() ? `${['1st', '2nd', '3rd'][i] || (i + 1) + 'th'} choice ${prefLabel(p)}` : `${i + 1}순위 ${prefLabel(p)}`).join(' · ');
  }
  function fixedConflictAt(weekday, time, minutes, exceptId) {
    const target = state.enrollments.find(x => x.id === exceptId);
    const key = target ? teacherKeyOf(target) : '';
    return state.enrollments.some(x => x.id !== exceptId && x.status === 'active' && x.fixed &&
      (!target || teacherKeyOf(x) === key) &&
      Number(x.fixed.weekday) === Number(weekday) &&
      spansOverlap(time, minutes, x.fixed.time, minutesOf(x)));
  }
  function fixedConflict(e) {
    if (!e.fixed) return false;
    return fixedConflictAt(e.fixed.weekday, e.fixed.time, minutesOf(e), e.id);
  }
  function creditsLeft(e) { return Math.max(0, e.credits.total - e.credits.used); }
  function deferralsLeft(e) { return Math.max(0, e.deferrals.limit - e.deferrals.used); }

  /* ------------------------------------------------------------------ */
  /* 강사 · 가능 시간 · 정산                                            */
  /* ------------------------------------------------------------------ */
  function teacherById(id) { return state && state.teachers ? state.teachers.find(t => t.id === id) || null : null; }
  function teachersOfType(typeId) { return (state.teachers || []).filter(t => t.type === typeId); }
  function teacherOfEnrollment(e) {
    if (!e) return null;
    return teacherById(e.teacherId) || teachersOfType(teacherIdOf(e))[0] || null;
  }
  function teacherPicker(typeId) {
    const list = teachersOfType(typeId);
    /* 2026-12-23 대표님 지시 — 영어 화면에서는 대표강사 클라라 한 분만. */
    if (enClaraOnly()) { const c = list.find(isKoreanTutor); if (c) return c; }
    return list[0] || null;
  }
  function teacherDisplayName(t) { return t ? (isEn() ? (t.name.en || t.name.ko) : t.name.ko) : ''; }

  /* ------------------------------------------------------------------ */
  /* 강사 페이 수취 계좌 — 대표님이 송금할 때 쓰는 수단만 엽니다(2026-12-13) */
  /*   GCash·Maya = 09로 시작하는 11자리 번호 · 은행 4곳 = 계좌번호(숫자)   */
  /*   강사 본인 포털과 관리자 화면에만 나오고, 학생 공개 목록에는 없습니다.  */
  /* ------------------------------------------------------------------ */
  const PAYOUT_METHODS = ['GCash', 'Maya', 'BDO', 'BPI', 'Metrobank', 'UnionBank'];
  const isWalletMethod = m => m === 'GCash' || m === 'Maya';
  function payoutMethodLabel(m) {
    if (m === 'GCash') return L('GCash (권장 · 09XXXXXXXXX)', 'GCash (Recommended · 09XXXXXXXXX)');
    if (m === 'Maya') return L('Maya (09XXXXXXXXX)', 'Maya (09XXXXXXXXX)');
    if (m === 'BDO') return 'BDO Unibank';
    if (m === 'BPI') return 'BPI (Bank of the Philippine Islands)';
    if (m === 'Metrobank') return 'Metrobank';
    if (m === 'UnionBank') return 'UnionBank';
    return '';
  }
  function payoutAccountHint(m) {
    if (!m) return L('GCash·Maya는 09로 시작하는 11자리, 은행은 계좌번호를 숫자로 적어 주세요.', 'Enter the 11-digit number starting with 09 for GCash or Maya, or the account number in digits for a bank.');
    return isWalletMethod(m) ? L('09XXXXXXXXX (11자리)', '09XXXXXXXXX (11 digits)') : L('계좌번호 (숫자만)', 'Account number (numbers only)');
  }
  const payoutDigits = t => String((t && t.payoutAccount) || '').replace(/[^0-9]/g, '');
  const payoutHolderOf = t => String((t && t.payoutHolder) || '').replace(/\s+/g, ' ').trim();
  function payoutAccountFmt(t) {
    const d = payoutDigits(t);
    if (!d) return '';
    return (isWalletMethod(t && t.payoutMethod) && d.length === 11)
      ? `${d.slice(0, 4)}-${d.slice(4, 8)}-${d.slice(8)}`
      : d.replace(/(\d{4})(?=\d)/g, '$1-');
  }
  const hasPayout = t => !!(t && t.payoutMethod && payoutDigits(t));
  /* 희망/확정 정규 수업 요일·시간 표기 — 신청 완료·관리자·강사 화면이 같은 문구를 씁니다. */
  function daysLabelText(days) {
    return (days || []).map(d => {
      const w = CFG.weekdays.find(x => Number(x.value) === Number(d));
      return w ? (isEn() ? w.labelEn : w.label) : String(d);
    }).filter(Boolean).join('·');
  }
  function regularWhen(days, time) {
    const d = daysLabelText(days);
    if (!time) return d;
    return (d ? d + ' ' : '') + time + ' (KST)';
  }
  const payoutLine = t => hasPayout(t) ? `[${t.payoutMethod}] ${payoutAccountFmt(t)}${payoutHolderOf(t) ? ' / ' + payoutHolderOf(t) : ''}` : '';
  function teacherNameOf(e) { const t = teacherOfEnrollment(e); return t ? (isEn() ? (t.name.en || t.name.ko) : t.name.ko) : teacherName(e); }
  /* 같은 강사끼리만 시간이 겹치는지 봅니다(강사가 여러 명일 때). */
  function teacherKeyOf(e) { const t = teacherOfEnrollment(e); return t ? t.id : `type:${teacherIdOf(e)}`; }

  /* 요일·시간 가능 시간 — state.teachers[].availability = { '1': ['10:00', ...], ... }
     · tpl.weekdays + tpl.from/to : 그 요일 모두 같은 시간대(예전 방식)
     · tpl.days = { 1: {from:'10:00', to:'10:50'}, 6: {...} } : 요일마다 다른 시간대(대표강사 클라라)
       이때 그 요일의 30분 칸은 from 부터 to 직전까지 만들어집니다(예: 18:00~20:00 → 18:00, 18:30, 19:00, 19:30). */
  function buildAvailability(tpl) {
    const out = {};
    const step = CFG.rules.slotStepMinutes || 30;
    if (tpl && tpl.days && typeof tpl.days === 'object') {
      Object.keys(tpl.days).forEach(wd => {
        /* d는 {from,to} 또는 [{from,to}, …] — 하루에 창이 여럿이면 배열(토요일 오전·밤). */
        const raw = tpl.days[wd];
        const wins = Array.isArray(raw) ? raw : [raw];
        const list = [];
        wins.forEach(d => {
          d = d || {};
          const from = toMin(d.from || '10:00');
          const to = toMin(d.to || d.from || '21:00');
          for (let m = from; m < to; m += step) {
            const s = `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
            if (list.indexOf(s) < 0) list.push(s);
          }
        });
        list.sort((a, b) => toMin(a) - toMin(b));
        out[Number(wd)] = list;
      });
      return out;
    }
    const weekdays = (tpl && tpl.weekdays) || [0, 1, 2, 3, 4, 5, 6];
    const from = toMin((tpl && tpl.from) || '10:00');
    const to = toMin((tpl && tpl.to) || '21:00');
    weekdays.forEach(wd => { out[wd] = timeSlots().filter(t => toMin(t) >= from && toMin(t) <= to); });
    return out;
  }
  /* 요일별 ‘가능 창’(시작~끝) — tpl.days 를 쓴 강사만 돌려줍니다. 없으면 null.
     하루에 창이 둘 이상이면 그 요일 값은 [{from,to}, …] 배열입니다(예: 토 오전·밤). */
  function templateWindows(tpl) {
    if (!tpl || !tpl.days || typeof tpl.days !== 'object') return null;
    const out = {};
    Object.keys(tpl.days).forEach(wd => {
      const raw = tpl.days[wd];
      const wins = (Array.isArray(raw) ? raw : [raw]).filter(d => d && d.from && d.to);
      if (!wins.length) return;
      out[Number(wd)] = wins.length > 1
        ? wins.map(d => ({ from: d.from, to: d.to }))
        : { from: wins[0].from, to: wins[0].to };
    });
    return Object.keys(out).length ? out : null;
  }
  /* config.js 의 강사 한 명을 화면 상태(state.teachers) 모양으로 만듭니다. */
  function teacherFromConfig(c) {
    if (!c) return null;
    const t = { ...c, availability: buildAvailability(c.availabilityTemplate), policyAgreedAt: null };
    const w = templateWindows(c.availabilityTemplate);
    if (w) t.availabilityWindows = w;
    return t;
  }
  /* 하루의 가능 창 목록 — availabilityWindows 가 있으면 그 값(하루에 창이 여럿이면 배열),
     없으면 이어진 30분 칸의 처음~끝으로 계산합니다. */
  function dayWindows(t, wd) {
    const slots = (slotsOfDay(t, wd) || []).map(toMin).sort((a, b) => a - b);
    const raw = (t && t.availabilityWindows)
      ? (t.availabilityWindows[wd] || t.availabilityWindows[String(wd)]) : null;
    if (raw) {
      const wins = (Array.isArray(raw) ? raw : [raw])
        .filter(w => w && w.from && w.to)
        .map(w => ({ from: toMin(w.from), to: toMin(w.to) }))
        .filter(w => w.to > w.from);
      if (wins.length) return wins;
    }
    if (!slots.length) return null;
    const step = CFG.rules.slotStepMinutes || 30;
    return [{ from: slots[0], to: slots[slots.length - 1] + step }];
  }
  /* 그 요일·시간에 수업(기본 30분)을 시작해 창 안에서 끝낼 수 있는지 — 어느 한 창 안에 들어가면 됩니다. */
  function windowFits(t, wd, time, minutes) {
    const list = dayWindows(t, wd);
    if (!list) return false;
    const start = toMin(time);
    const end = start + Number(minutes || 30);
    return list.some(w => start >= w.from && end <= w.to);
  }
  function slotsOfDay(t, wd) {
    if (!t || !t.availability) return [];
    return t.availability[wd] || t.availability[String(wd)] || [];
  }
  function isAvailable(t, wd, time) { return slotsOfDay(t, wd).includes(time); }
  /* 수업 시간 전체(30분 칸)가 가능 시간 안에 있어야 예약할 수 있습니다. */
  function teacherFreeFor(t, date, time, minutes) {
    if (!t || !t.availability) return true;
    const wd = parseDate(date).getDay();
    const step = CFG.rules.slotStepMinutes || 30;
    for (let m = toMin(time); m < toMin(time) + Number(minutes || 30); m += step) {
      if (!isAvailable(t, wd, `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`)) return false;
    }
    return true;
  }
  function teacherFreeForWeekday(t, wd, time, minutes) {
    if (!t || !t.availability) return true;
    const step = CFG.rules.slotStepMinutes || 30;
    for (let m = toMin(time); m < toMin(time) + Number(minutes || 30); m += step) {
      if (!isAvailable(t, wd, `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`)) return false;
    }
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* 첫화면 Best Teacher — 선생님 카드 데이터                            */
  /*   · 서버(publicTeachers)가 있으면 서버 명부를, 없으면 이 브라우저의  */
  /*     강사(초대코드 등록·대표님 계정)를 씁니다.                        */
  /* ------------------------------------------------------------------ */
  let bestTeachers = null;   // null = 아직 불러오지 않음
  let bestTeachersAt = 0;
  let bestLoading = false;
  let bestFailed = false;    // 서버에 닿지 못해 명부를 받지 못한 상태(보여 줄 목록도 없을 때)

  /* 2026-12-29 — 직전에 성공적으로 받은 강사 목록을 브라우저에 캐시합니다.
     · 다음 방문·재로딩 때는 캐시로 바로 그려 주고, 백그라운드에서 최신 목록으로 갱신합니다.
     · 저장 공간 초과·차단은 try/catch 로 조용히 넘어갑니다(캐시 없이도 그대로 동작). */
  const BEST_TEACHERS_CACHE_KEY = 'shaon_best_teachers_cache_v1';
  function readBestTeachersCache() {
    try {
      const raw = localStorage.getItem(BEST_TEACHERS_CACHE_KEY);
      if (!raw) return null;
      const j = JSON.parse(raw);
      const arr = Array.isArray(j) ? j : (j && Array.isArray(j.teachers) ? j.teachers : null);
      if (!arr) return null;
      const list = arr.filter(t => t && typeof t === 'object' && t.id && t.name);
      return list.length ? list : null;
    } catch (e) { return null; }
  }
  function saveBestTeachersCache(list) {
    try {
      if (!Array.isArray(list)) return;
      localStorage.setItem(BEST_TEACHERS_CACHE_KEY, JSON.stringify({ at: Date.now(), teachers: list }));
    } catch (e) { /* 저장 공간 부족·차단 → 캐시 없이 동작 */ }
  }

  /* 연속된 30분 칸을 ‘19:00~21:00’처럼 묶어 보여 줍니다. */
  function slotRanges(slots) {
    const step = CFG.rules.slotStepMinutes || 30;
    const mins = (slots || []).map(toMin).sort((a, b) => a - b);
    const f = m => `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
    const out = [];
    let s = null, prev = null;
    mins.forEach(m => {
      if (s === null) { s = m; prev = m; return; }
      if (m - prev === step) { prev = m; return; }
      out.push([s, prev]); s = m; prev = m;
    });
    if (s !== null) out.push([s, prev]);
    return out.map(([a, b]) => (b > a ? `${f(a)}~${f(b)}` : f(a)));
  }
  /* 같은 시간대의 요일끼리 묶어 ‘월·수·금 19:00~21:00’ 한 줄씩 만듭니다.
     availabilityWindows 가 있는 강사(대표강사 클라라)는 그 창을 그대로 보여 줍니다
     — 예) 토 18:00~20:00 (30분 칸을 ‘시작~끝’이 아니라 실제 가능한 끝 시간으로 표시). */
  function teacherTimesText(t) {
    if (!t || !t.availability) return [];
    const groups = {};
    const f = m => `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
    CFG.weekdays.forEach(d => {
      const wd = d.value;
      const slots = slotsOfDay(t, wd);
      if (!slots || !slots.length) return;
      const wins = dayWindows(t, wd);
      const hasWindow = !!(t.availabilityWindows && (t.availabilityWindows[wd] || t.availabilityWindows[String(wd)]));
      const ranges = hasWindow && wins && wins.length
        ? wins.map(w => `${f(w.from)}~${f(w.to)}`)
        : slotRanges(slots);
      if (!ranges.length) return;
      const key = ranges.join(', ');
      (groups[key] = groups[key] || []).push(d);
    });
    return Object.keys(groups).map(key => {
      const names = groups[key].map(d => isEn() ? (d.labelEn || d.label) : d.label).join(isEn() ? ', ' : '·');
      return `${names} ${key}`;
    });
  }
  /* 값이 {ko,en} 이든 한 줄 문자열이든 같은 모양으로 맞춰 줍니다. */
  function byLang(v) {
    if (v && typeof v === 'object') return { ko: v.ko || v.en || '', en: v.en || v.ko || '' };
    return { ko: v || '', en: v || '' };
  }
  function bestModelFromTeacher(t) {
    if (!t) return null;
    const nm = byLang(t.name);
    const pl = byLang(t.place);
    const model = {
      id: t.id || t.teacherId,
      login: t.login || '',
      name: { ko: nm.ko || nm.en || '', en: nm.en || nm.ko || '' },
      type: t.type || CFG.defaultTeacherType,
      strengths: t.strengths || '',
      strengthsEn: t.strengthsEn || '',
      appeal: byLang(t.appeal),
      bio: byLang(t.bio),
      subjects: Array.isArray(t.subjects) ? t.subjects.slice() : [],
      photo: t.photo || '',
      availability: t.availability || null,
      availabilityWindows: t.availabilityWindows || null,
      busy: Array.isArray(t.busy) ? t.busy : [],
      place: pl
    };
    /* 한국어 대표강사(클라라)는 가능 시간을 config.js 의 고정 시간으로만 보여 줍니다.
       (서버 시트에 다른 시간이 저장돼 있어도 첫화면 카드·상세·레벨테스트는 이 세 시간대만) */
    if (isKoreanTutor(model)) {
      const fixed = koreanTutorAvailability();
      if (fixed) { model.availability = fixed.availability; model.availabilityWindows = fixed.windows; }
    }
    return model;
  }

  /* ------------------------------------------------------------------ */
  /* 한국어 대표강사(클라라) — 첫화면·레벨테스트에서 이분만 보입니다.     */
  /* ------------------------------------------------------------------ */
  function koreanTutorCfg() { return (CFG && CFG.koreanTutor) || null; }
  function isKoreanTutor(t) {
    const c = koreanTutorCfg();
    if (!t || !c) return false;
    const id = String(t.id || t.teacherId || '');
    const login = String(t.login || '').toLowerCase();
    if (c.teacherId && id === String(c.teacherId)) return true;
    if (c.login && login && login === String(c.login).toLowerCase()) return true;
    return false;
  }
  /* config.js 의 고정 시간표 — 첫화면·레벨테스트가 함께 쓰는 값입니다. */
  function koreanTutorAvailability() {
    const c = koreanTutorCfg();
    if (!c || !c.windows) return null;
    const tpl = { days: c.windows };
    return { availability: buildAvailability(tpl), windows: templateWindows(tpl) };
  }
  function koreanTutorModel() {
    const pools = (bestTeachers || []).concat(localBestTeachers(), state.teachers || []);
    let t = pools.find(isKoreanTutor) || null;
    if (!t) t = (CFG.teachers || []).find(isKoreanTutor) || null;
    if (!t) return null;
    return bestModelFromTeacher(t);
  }
  function bestTeacherName(t) {
    if (!t) return '';
    const n = isEn() ? (t.name.en || t.name.ko) : (t.name.ko || t.name.en);
    return n || '';
  }
  /* ------------------------------------------------------------------ */
  /* 강사 강점·자기어필 한글 번역 (2026-12-24 대표님 지시)                */
  /*   "선생님어필부분 한글번역 먼저보이게조정(학생들이 선생님이력한글로보게)" */
  /*   · 시트 Teachers 탭의 영문 원문은 그대로 두고, 학생 화면(첫화면 Best   */
  /*     Teacher 카드·상세 프로필·무료 레벨테스트 프로필)에서만 한글 번역을 */
  /*     먼저 보여 주고, 그 아래에 영문 원문을 접어 둡니다.                 */
  /*   · 영어 화면(?lang=en)은 원문 그대로입니다.                          */
  /* ------------------------------------------------------------------ */
  const TEACHER_TEXT_KO = {
    'T261212223537': {
      strengths: '언어교육 석사 · 스피킹·커뮤니케이션 전문',
      appeal: '7년간 다양한 국적의 어린이와 성인 학생들을 가르쳐 온 ESL 강사입니다. 오랜 수업 경험을 통해 탄탄한 소통 능력과 인내심, 그리고 학생별 학습 스타일과 수준에 맞춘 유연한 지도력을 갖추었습니다.\n\n말하기 연습, 어휘 확장, 발음 교정, 그리고 실생활 영어 자신감을 키우는 데 집중합니다. 수업이 재미있고 참여도 높게 진행되도록 직접 제작한 교구·자료도 적극 활용합니다.\n\n학생들이 영어로 자신감 있게 자신의 생각을 표현하고 목표를 이룰 수 있도록 돕는 일을 진심으로 즐기며 책임감 있게 가르치고 있습니다.'
    },
    'T261213101615': {
      strengths: '일반·비즈니스 영어 · 회화·유창성 · 국제시험 전문',
      appeal: '자신감과 목표 의식을 갖고 영어로 말할 수 있도록 돕는 강사입니다!\n\nTEFL 자격증과 C2(최상급) 영어 실력을 갖춘 약 3년 경력의 영어 강사로, 한국·베트남·일본·중국·중동·미국·대만 등 다양한 국적과 연령·수준의 학생들을 가르쳐 왔습니다.\n\n기초를 다지는 초보자, 영어를 처음 접하는 어린이, 깊이 있는 대화를 원하는 성인 학습자까지 각자의 목표·관심사·학습 속도에 맞춘 수업을 진행합니다.\n\n• 지도 분야: 일반·비즈니스 영어, 영어 면접, 일상회화, 주제토론, 기사 읽기, 고급 영어, 파닉스, 리딩, 발음, 문법 및 IELTS·TOEIC·TOEFL·OPIC·EIKEN·KET·PET 대비\n\n체험 수업에서 영어 목표를 실제 실력으로 바꾸는 첫걸음을 함께 시작해 보세요!'
    },
    'T261213154928': {
      strengths: '회화 · 파닉스 · 발음 · 읽기/쓰기 · 즐거운 참여형 수업',
      appeal: '안녕하세요, Teacher Hanna입니다! 어린이, 청소년, 왕초보 학생들을 3년 넘게 가르쳐 왔습니다.\n\n제 수업에서는 실수를 걱정할 필요가 없습니다. 문장을 끝까지 마칠 때까지 편안하게 기다렸다가, 한 번에 한 가지씩 부드럽게 교정해 자연스러운 말하기 습관과 진짜 자신감을 키워 드립니다.\n\n학생마다 배우는 방식이 다르기 때문에 기본 교재에만 머물지 않고 직접 만든 시각 자료, 참여형 게임, 창의적 그리기 활동을 더해 활기차고 기억에 남는 수업을 만듭니다. 파닉스, 발음, 일상회화까지 영어로 말하는 시간이 기다려지는 편안한 공간이 되도록 이끌겠습니다!'
    },
    'T261214113711': {
      strengths: '일상회화 · 발음 · 파닉스',
      appeal: '6년 동안 어린이부터 성인까지 다양한 국적과 수준의 학생들에게 영어를 가르쳐 왔습니다. 학생의 눈높이에 맞춘 편안하고 체계적인 회화·발음·파닉스 수업을 진행합니다.'
    },
    'T261221101036': {
      strengths: '회화 · 비즈니스 영어 · 파닉스 · 스피킹 · 라이팅',
      appeal: '9년 동안 다양한 국적과 수준의 어린이·청소년·성인을 가르쳐 온 열정적인 영어 강사입니다. 특히 스피킹과 일상회화를 전문으로 하여 학생들이 자신감을 갖고 자연스럽게 소통하도록 돕습니다.\n\n참여도가 높고 인내심 있는 학생 중심의 수업을 지향하며, 누구나 편하게 자신의 생각을 영어로 표현하며 실력을 키울 수 있는 긍정적인 학습 환경을 만듭니다.'
    }
  };
  function teacherKoText(t) {
    if (!t) return null;
    const id = String(t.id || t.teacherId || '');
    return id ? (TEACHER_TEXT_KO[id] || null) : null;
  }
  function bestTeacherStrengths(t) {
    if (!t) return '';
    if (isEn()) return (t.strengthsEn || t.strengths) || '';
    const ko = teacherKoText(t);
    if (ko && ko.strengths) return ko.strengths;
    return t.strengths || '';
  }
  /* 영문 원문 강점 — 한글 화면의 ‘영문 원문 보기’ 토글에 씁니다. */
  function bestTeacherStrengthsEn(t) {
    if (!t) return '';
    return (t.strengthsEn || t.strengths) || '';
  }
  /* 자기어필 — 없으면 예전 소개(bio)로 대신합니다. 한글 화면은 번역을 먼저 보여 줍니다. */
  function bestTeacherAppeal(t) {
    if (!t) return '';
    if (!isEn()) {
      const ko = teacherKoText(t);
      if (ko && ko.appeal) return ko.appeal;
    }
    const ap = t.appeal || {};
    const text = isEn() ? (ap.en || ap.ko) : (ap.ko || ap.en);
    if (text) return text;
    const bio = t.bio || {};
    return isEn() ? (bio.en || bio.ko) : (bio.ko || bio.en);
  }
  /* 영문 원문 자기어필 — 한글 화면의 ‘영문 원문 보기’ 토글에 씁니다. */
  function bestTeacherAppealEn(t) {
    if (!t) return '';
    const ap = t.appeal || {};
    const text = ap.en || ap.ko;
    if (text) return text;
    const bio = t.bio || {};
    return bio.en || bio.ko;
  }
  /* 한글 화면에서 한글 소개 바로 아래에 접어 두는 영문 원문 토글.
     번역과 원문이 같거나 원문이 없으면 그리지 않습니다. */
  function enOrigHtml(koText, enText, cls) {
    if (isEn()) return '';
    const ko = String(koText || '').trim();
    const en = String(enText || '').trim();
    if (!en || en === ko) return '';
    return `<details class="en-orig${cls ? ' ' + cls : ''}"><summary>${L('영문 원문 보기 (English)', 'English original')}</summary><div class="en-orig-body">${esc(en)}</div></details>`;
  }
  /* 강점 한 줄을 태그로 나눔 — ‘회화 교정 · 발음’ → [회화 교정, 발음]
     책 제목처럼 쉼표가 든 말을 쪼개지 않도록 ‘·’와 ‘|’로만 나뉩니다.
     ‘스피킹·커뮤니케이션’처럼 붙여 쓴 말은 한 태그로 둡니다(양쪽 공백이 있는 ‘ · ’ 기준). */
  function strengthTags(t) {
    const s = String(bestTeacherStrengths(t) || '');
    let parts = s.split(/\s*[•|]\s*|\s+·\s+/).map(x => x.trim()).filter(Boolean);
    if (parts.length <= 1 && /·/.test(s)) parts = s.split(/[·|•]/).map(x => x.trim()).filter(Boolean);
    return parts;
  }
  /* 이 브라우저에 있는 강사 중 첫화면에 보여 줄 사람 — 대표님 계정·초대코드 등록·서버 명부 */
  function localBestTeachers() {
    return (state.teachers || [])
      .filter(t => {
        if (!t) return false;
        /* 서버(실시간 명부)에 올라가지 않은 초대 강사는 공개 홈페이지 카드에 올리지 않습니다.
           — 이 기기에서만 ‘올렸다고 보이는’ 상태를 만들지 않기 위해서입니다. */
        if (t.registeredVia === 'invite' && !t.live) return false;
        if (t.approved === false) return false;
        if (t.featuredOnHome === false) return false;
        return t.featuredOnHome === true || t.live || t.registeredVia === 'invite';
      })
      .map(bestModelFromTeacher)
      .filter(Boolean);
  }
  function refreshBestTeachers(force) {
    if (!liveOn() || bestLoading) return;
    if (!force && bestTeachersAt && Date.now() - bestTeachersAt < 30000) return;
    bestLoading = true;
    /* 2026-12-29 — 응답이 10초 넘게 걸리는 일이 있어 timeout 12s → 25s 로 늘립니다. */
    liveCall('publicTeachers', {}, { timeout: 25000 }).then(res => {
      bestLoading = false;
      bestTeachersAt = Date.now();
      if (!res || !res.ok || !Array.isArray(res.teachers)) { bestTeachersLoadFailed(); return; }
      bestFailed = false;
      const server = res.teachers.map(t => bestModelFromTeacher({
        id: t.teacherId, name: t.name, type: t.type, subjects: t.subjects, strengths: t.strengths, photo: t.photo,
        appeal: t.appeal, place: t.place, availability: t.availability, busy: t.busy, login: t.login
      })).filter(Boolean);
      /* 서버에 아직 없는(권한 승인 전 등록한) 이 브라우저의 강사도 함께 보여 줍니다. */
      const local = localBestTeachers().filter(l => !server.some(s => s.id === l.id || (s.name.ko && s.name.ko === l.name.ko)));
      const merged = server.concat(local);
      /* 다음 방문·재로딩 때 바로 그릴 수 있게 직전 목록을 저장합니다. */
      saveBestTeachersCache(merged);
      /* 레벨테스트 시간 중복 방지(2026-12-28) — 서버가 내려준 활성 레벨테스트 날짜·시간(일회성). */
      const oldLt = JSON.stringify(ltBusyDates);
      if (Array.isArray(res.ltBusy)) ltBusyDates = res.ltBusy;
      const ltChanged = JSON.stringify(ltBusyDates) !== oldLt;
      if (JSON.stringify(merged) !== JSON.stringify(bestTeachers || []) || ltChanged) {
        bestTeachers = merged;
        if (currentRoute() === 'home') renderBestTeachers();
        /* 레벨테스트 신청서가 열려 있으면 강사 이름·레벨테스트 예약 시간을 채워 다시 그립니다. */
        if (typeof ltRepaint === 'function') ltRepaint();
      }
    }).catch(() => { bestLoading = false; bestTeachersAt = Date.now(); bestTeachersLoadFailed(); });
  }
  /* 명부를 받지 못했을 때 — 이미 보여 주는 목록(캐시·이전 응답)이 있으면 그대로 두고,
     아무것도 없으면 빈 화면 대신 안내 + [다시 시도]를 보여 줍니다. */
  function bestTeachersLoadFailed() {
    if (bestTeachers && bestTeachers.length) return;
    bestFailed = true;
    if (currentRoute() === 'home') renderBestTeachers();
  }

  /* ------------------------------------------------------------------ */
  /* 승인·대기 ON 강사 명부 — 무료 레벨테스트 자동 배정의 기준            */
  /*   · 서버 pool 은 개인정보(이름·연락처·PIN) 없이 유형·분야·가능 시간만  */
  /*     돌려줍니다. 이름은 첫화면 명부(publicTeachers)에서 채웁니다.        */
  /*   · 신청서는 이 명부로 ‘지금 실제로 배정 가능한 시간’만 보여 주고,      */
  /*     그 시간에 신청하면 서버가 바로 그 강사로 배정합니다.               */
  /* ------------------------------------------------------------------ */
  let standbyPool = null;      // null = 아직 불러오지 않음 · [] = 불러왔지만 0명
  let standbyPoolAt = 0;
  let standbyPoolBusy = false;
  let standbyPoolFailed = false;   // 서버에 닿지 못해 명부를 모르는 상태(차단하지 않음)
  let ltRepaint = null;        // 열려 있는 레벨테스트 신청서를 다시 그리는 함수
  let ltBusyDates = [];        // 활성 레벨테스트가 잡고 있는 날짜·시간 [{date:'YYYY-MM-DD', time:'HH:MM'}] — 레벨테스트 신청 화면에서만 사용

  /* TRUE·'TRUE'·'ON'·1 처럼 여러 모양으로 저장된 값을 참으로 봅니다. */
  function isTrueFlag(v) {
    if (v === true || v === 1) return true;
    return ['TRUE', 'ON', 'Y', 'YES', '1'].indexOf(String(v == null ? '' : v).trim().toUpperCase()) >= 0;
  }
  function poolTeacherName(t) {
    if (!t) return '';
    const n = t.name;
    if (n && typeof n === 'object') return (isEn() ? (n.en || n.ko) : (n.ko || n.en)) || '';
    return String(n || '');
  }
  /* 승인·대기 ON 강사를 한 목록으로 — 서버 명부(pool) + 이 브라우저의 강사.
     이름·예약된 시간은 첫화면 명부(publicTeachers)와 이 브라우저의 강사에서 채웁니다. */
  function standbyPoolList() {
    const out = [];
    const seen = {};
    function add(t) {
      const id = String((t && (t.id || t.teacherId)) || '');
      if (!id || seen[id]) return;
      seen[id] = true;
      const known = (bestTeachers || []).find(b => String(b.id) === id) || null;
      const local = (state.teachers || []).find(x => String(x.id) === id) || null;
      const av = (t.availability && Object.keys(t.availability).length) ? t.availability : null;
      out.push({
        id,
        name: poolTeacherName(t) || (known ? bestTeacherName(known) : '') || poolTeacherName(local),
        type: t.type || (known && known.type) || (local && local.type) || '',
        subjects: (Array.isArray(t.subjects) && t.subjects.length) ? t.subjects.slice()
          : (local && Array.isArray(local.subjects) ? local.subjects.slice() : []),
        availability: av || (known && known.availability) || (local && local.availability) || null,
        availabilityWindows: t.availabilityWindows || (known && known.availabilityWindows) || (local && local.availabilityWindows) || null,
        busy: Array.isArray(t.busy) ? t.busy : ((known && Array.isArray(known.busy)) ? known.busy : [])
      });
    }
    (standbyPool || []).forEach(add);
    (state.teachers || []).forEach(t => {
      if (!t || t.approved === false || !isTrueFlag(t.standby)) return;
      add({ id: t.id, name: t.name, type: t.type, subjects: t.subjects, availability: t.availability,
        availabilityWindows: t.availabilityWindows, busy: t.busy });
    });
    return out;
  }
  /* 서버에서 승인·대기 ON 명부를 새로 받아 옵니다. (30초에 한 번)
     Apps Script 가 느릴 때(10초 넘게 걸리는 일이 있음)를 대비해 한 번 더 시도합니다. */
  let standbyPoolTries = 0;
  function refreshStandbyPool(force) {
    if (!liveOn() || standbyPoolBusy) return;
    if (!force && standbyPoolAt && Date.now() - standbyPoolAt < 30000) return;
    standbyPoolBusy = true;
    const done = () => {
      if (typeof ltRepaint === 'function') ltRepaint();
      /* 수강 신청 1단계도 명부가 도착하면 강사 유형·안내를 다시 칩니다. */
      if (currentRoute() === 'apply' && applyState.step === 1 && typeof renderApplyStep === 'function') {
        try { renderApplyStep(); } catch (e) { /* 무시 */ }
      }
    };
    liveCall('pool', {}, { timeout: 20000 }).then(res => {
      standbyPoolBusy = false;
      standbyPoolAt = Date.now();
      if (res && res.ok && Array.isArray(res.pool)) {
        standbyPoolTries = 0;
        standbyPoolFailed = false;
        standbyPool = res.pool.filter(t => t && isTrueFlag(t.approved) && isTrueFlag(t.standby));
        if (Array.isArray(res.ltBusy)) ltBusyDates = res.ltBusy;
      } else if (standbyPool === null) {
        standbyPool = [];   // 못 불러왔으면 예전처럼 자유 시간 선택으로
        standbyPoolFailed = true;
      }
      done();
    }).catch(() => {
      standbyPoolBusy = false;
      standbyPoolAt = Date.now();
      if (standbyPool === null && standbyPoolTries < 2) {
        standbyPoolTries += 1;
        setTimeout(() => refreshStandbyPool(true), 1500);   // 한 번 더 (불러오는 중 화면 유지)
      } else if (standbyPool === null) {
        standbyPool = [];
        standbyPoolFailed = true;
      }
      done();
    });
  }
  /* 레벨테스트 자동 배정 후보 — 승인·대기 ON 이면서 이 유형·분야를 가르칠 수 있는 강사.
     서버 후보 규칙(candidates_)과 같습니다 — 분야를 하나도 적지 않은 강사는 모든 분야로 봅니다. */
  function ltCandidates(typeId, subjectId) {
    /* 2026-12-23 대표님 지시 — 영어 화면에서는 대표강사 클라라 한 분만 후보입니다(분야와 관계없이). */
    if (enClaraOnly()) {
      const c = (state && koreanTutorModel()) || null;
      return c ? [{
        id: String(c.id || 't_clara'),
        name: bestTeacherName(c),
        type: c.type || 'kr',
        subjects: Array.isArray(c.subjects) ? c.subjects.slice() : [],
        availability: c.availability || null,
        availabilityWindows: c.availabilityWindows || null,
        busy: Array.isArray(c.busy) ? c.busy : []
      }] : [];
    }
    const wanted = String(subjectId || '');
    return standbyPoolList().filter(t => {
      if (!t || !t.type || String(t.type) !== String(typeId)) return false;
      if (!wanted || wanted === 'etc') return true;
      const subs = Array.isArray(t.subjects) ? t.subjects : [];
      if (!subs.length) return true;
      return subs.indexOf(wanted) >= 0;
    });
  }

  /* ------------------------------------------------------------------ */
  /* 강사 준비 중 트랙 차단 (대표님 지시 2026-12-13)                      */
  /*   · 승인·대기 ON 강사가 0명인 트랙(예: 국내 거주 원어민)은 그동안    */
  /*     모든 시간이 열려 신청이 들어갔습니다. 이제는 시간 선택·신청을     */
  /*     막고 1:1 카카오톡 채널 안내를 바로 보여 줍니다.                */
  /*   · 명부를 아직 못 받았거나 서버에 닿지 못했을 때는 막지 않습니다.   */
  /*     강사가 등록·대기 ON 되면 자동으로 열립니다.                      */
  /*   · 학생에게 닫아 둔 유형(config.js studentClosedTypes — 국내 거주   */
  /*     원어민)은 강사가 있어도 영어 수업에서는 언제나 닫힘입니다.      */
  /* ------------------------------------------------------------------ */
  function trackState(typeId, subjectIds) {
    /* 학생에게 닫아 둔 트랙(국내 거주 원어민)은 강사가 있어도 영어 수업에서는 닫힘 — 대표님 지시 2026-12-14. */
    if (typeClosedFor(typeId, subjectIds)) return 'closed';
    if (standbyPool === null || standbyPoolBusy || standbyPoolFailed) return 'unknown';
    const ids = Array.isArray(subjectIds) ? subjectIds.filter(Boolean) : (subjectIds ? [subjectIds] : []);
    if (!ids.length) return ltCandidates(typeId, '').length ? 'open' : 'closed';
    const open = ids.some(sid => ltCandidates(typeId, sid).length > 0);
    return open ? 'open' : 'closed';
  }
  function trackClosed(typeId, subjectIds) { return trackState(typeId, subjectIds) === 'closed'; }
  function kakaoChatUrl() {
    const b = CFG.brand || {};
    return String(b.kakaoChat || b.kakao || '');
  }
  /* 강사 준비 중 안내 + 1:1 카카오톡 채널 버튼 */
  function trackClosedBox(cls) {
    const url = kakaoChatUrl();
    return `<div class="track-closed${cls ? ' ' + cls : ''}">
      <div class="tc-ico">⏳</div>
      <div class="tc-body">
        <strong>${L('현재 강사 준비 중입니다.', 'A teacher for this class is being prepared.')}</strong>
        <p>${L('이 수업을 맡을 선생님이 아직 등록되지 않아 지금은 신청을 받을 수 없습니다. 1:1 카카오톡 채널로 문의해 주세요.', 'No teacher has joined for this class yet, so we cannot take applications right now. Please send us a message on KakaoTalk 1:1 chat.')}</p>
        <p class="tc-note">${L('선생님이 등록되고 대기 상태가 되면 이 화면에서 바로 신청하실 수 있습니다.', 'As soon as a teacher registers and is on standby, you can apply right here.')}</p>
      </div>
      ${url ? `<a class="btn btn-kakao" href="${esc(url)}" target="_blank" rel="noopener">💬 ${L('1:1 문의 (카카오톡 채널)', '1:1 chat (KakaoTalk)')}</a>` : ''}
    </div>`;
  }

  /* 쿠폰 — 수강생 연락처 기준으로 보관해, 새 수강 신청에서도 그대로 쓸 수 있습니다. */
  function phoneKey(p) { return String(p || '').replace(/[^0-9]/g, ''); }
  function couponsOf(e) { return (state.coupons || []).filter(c => c.phone && phoneKey(c.phone) === phoneKey(e.student.phone)); }
  function unusedCouponsOf(e) { return couponsOf(e).filter(c => !c.usedAt); }
  function couponSum(e) { return unusedCouponsOf(e).reduce((n, c) => n + Number(c.amount || 0), 0); }
  function issueCoupon(e, amount, reason, reasonLabel) {
    const c = {
      id: uid('cp'), enrollmentId: e.id, phone: e.student.phone, name: e.student.name,
      amount: Number(amount), reason, reasonLabel,
      issuedAt: new Date().toISOString(), usedAt: null, usedOn: '', usedAmount: 0
    };
    state.coupons.push(c);
    return c;
  }

  /* 정산 — 회차 수강료(studentRate)와 강사 기준 페이(baseRate)를 구분해 기록합니다. */
  function lessonFee(e) { return rateFor(minutesOf(e), teacherIdOf(e)); }
  /* 강사 유형별 지급 페이 — 수강료(config.js teacherTypes[].rate)와 별개인 강사 페이표입니다. */
  function payOfType(typeId, minutes) {
    const p = ((CFG.live || {}).payByType || {})[typeId] || {};
    return Number(p[Number(minutes)] || 0);
  }
  function teacherBasePay(t, minutes) {
    const own = Number((t && t.pay && t.pay[Number(minutes)]) || 0);
    if (own) return own;
    /* 강사 정보에 페이가 비어 있으면 같은 유형의 페이표를 씁니다. 수강료로 계산하지 않습니다. */
    return (t && t.type) ? payOfType(t.type, minutes) : 0;
  }
  function settlementOfBooking(id) { return (state.settlements || []).find(s => s.bookingId === id); }
  function addSettlement(rec) {
    const s = { id: uid('st'), createdAt: new Date().toISOString(), deduction: 0, couponAmount: 0, note: '', ...rec };
    state.settlements.push(s);
    return s;
  }
  /* 완료된 수업은 정상 수업 정산서를 자동으로 만듭니다(중복 생성 없음). */
  function ensureSettlements() {
    if (!state || !Array.isArray(state.settlements)) return;
    let changed = false;
    state.bookings.forEach(b => {
      if (b.status !== 'completed' || settlementOfBooking(b.id)) return;
      const e = state.enrollments.find(x => x.id === b.enrollmentId);
      if (!e) return;
      const t = teacherOfEnrollment(e);
      const fee = lessonFee(e);
      const base = teacherBasePay(t, minutesOf(e));
      const pay = Math.round(base * CFG.payroll.normalPayRate);
      addSettlement({
        bookingId: b.id, enrollmentId: e.id, teacherId: t ? t.id : '', date: b.date, time: b.time,
        minutes: minutesOf(e), studentName: e.student.name, subject: subjectText(e), type: 'normal',
        studentRate: fee, baseRate: base, payRate: CFG.payroll.normalPayRate,
        teacherPay: pay, companyShare: fee - pay
      });
      changed = true;
    });
    if (changed) save();
  }
  /* 강사 페이 표(config.js teachers[].pay)를 저장된 브라우저 데이터에도 반영합니다.
     · 저장된 강사 계정의 pay·type 을 config.js 값으로 맞춤
     · 이미 기록된 ‘정상 수업’ 정산서도 새 단가로 다시 계산(학생·강사 당일취소 기록은 규칙 그대로 유지)
     반영할 것이 있었으면 true 를 돌려주고, 호출한 쪽에서 저장합니다. */
  function syncPayTable(s) {
    if (!s || !Array.isArray(s.teachers)) return false;
    let changed = false;
    const cfgTeacher = id => CFG.teachers.find(t => t.id === id) || null;
    s.teachers.forEach(t => {
      const c = cfgTeacher(t.id);
      if (!c) {
        /* 설정에 없는 강사(서버·초대 등록)도 유형별 페이표가 비어 있으면 반드시 채웁니다. */
        const base = t.type ? { 30: payOfType(t.type, 30), 50: payOfType(t.type, 50) } : null;
        if (base && (!t.pay || !Number(t.pay[30]) || !Number(t.pay[50]))) {
          t.pay = { ...(t.pay || {}), ...base };
          changed = true;
        }
        return;
      }
      const minutes = Object.keys(c.pay || {});
      const same = minutes.every(m => Number((t.pay || {})[m]) === Number(c.pay[m]));
      if (!same) { t.pay = { ...(t.pay || {}), ...c.pay }; changed = true; }
      if (c.type && t.type !== c.type) { t.type = c.type; changed = true; }
    });
    (s.settlements || []).forEach(r => {
      if (r.type !== 'normal') return;
      const t = s.teachers.find(x => x.id === r.teacherId) || null;
      const base = teacherBasePay(t, r.minutes);
      if (!base) return;
      const pay = Math.round(base * CFG.payroll.normalPayRate);
      if (Number(r.baseRate) === base && Number(r.teacherPay) === pay) return;
      r.baseRate = base;
      r.teacherPay = pay;
      r.payRate = CFG.payroll.normalPayRate;
      r.companyShare = Number(r.studentRate || 0) - pay;
      changed = true;
    });
    return changed;
  }

  function settlementTypeLabel(type) {
    return type === 'student_late_cancel' ? '학생 당일취소'
      : type === 'teacher_late_cancel' ? '강사 당일취소'
        : '정상 수업';
  }
  function settlementMonth(s) { return String(s.date || '').slice(0, 7); }
  /* 해외송금수수료 절감(2026-12-20 대표님 지시) — 월 정산 강사료가 30,000원 이하이면 다음 달 수업료와
     합산해 그 다음 달 5일에 함께 지급합니다. (예: 12월 정산분 30,000원 이하 → 1월 수업분과 합산 → 2월 5일 지급) */
  function settlementNextMonth(m) {
    const p = String(m).split('-').map(Number);
    return new Date(Date.UTC(p[0], p[1], 1)).toISOString().slice(0, 7);
  }
  function settlementCarryMonths(list) {
    const tot = {}, th = Number((CFG.payroll || {}).carryThreshold) || 30000, next = {}, final = {};
    (list || []).forEach(s => { const m = settlementMonth(s); tot[m] = (tot[m] || 0) + Number(s.teacherPay || 0) - Number(s.deduction || 0); });
    const months = Object.keys(tot).sort();
    let carryIn = 0;
    months.forEach(m => {
      const amt = tot[m] + carryIn;
      if (amt > 0 && amt <= th) { next[m] = settlementNextMonth(m); carryIn = amt; }
      else { next[m] = m; carryIn = 0; }
    });
    months.forEach(m => {
      let cur = m, guard = 0;
      while (next[cur] && next[cur] !== cur && guard++ < 24) cur = next[cur];
      final[m] = cur;
    });
    return final;
  }
  function settlementPayoutMonth(s, carry) { const m = settlementMonth(s); return (carry && carry[m]) || m; }

  /* 강사 포털 문구 (KO / EN) */
  const TEACHER_I18N = {
    ko: {
      portal: '강사 포털', portalSub: 'Teacher Portal', login: '강사 로그인', loginPage: '강사 로그인 (Teacher Login)',
      loggedInAs: '로그인', logout: '로그아웃', lang: '한국어', langOther: 'English',
      tabToday: '오늘 수업', tabAvail: '가능 시간', tabPay: '페이 정산서', tabPolicy: '강사 약관',
      hello: '님, 안녕하세요', todayClasses: '오늘 수업', upcoming: '다가오는 수업', noToday: '오늘 예정된 수업이 없습니다.',
      noUpcoming: '다가오는 수업이 없습니다.', student: '수강생', time: '시간', subject: '분야', duration: '수업 시간',
      statusBooked: '예정', statusCompleted: '완료', statusTeacherCancel: '강사 취소', statusStudentLate: '학생 당일취소',
      cancelToday: '당일 취소', cancelNote: '당일 취소는 수강생에게 1,000원 할인 쿠폰이 발행되고 강사 페이에서 1,000원이 공제됩니다.',
      todayStat: '오늘 수업', weekStat: '이번 주 수업', monthStat: '이번 달 정산 예정', couponStat: '발행한 쿠폰',
      connectTitle: '수업 연결 안내 (내장 화상 수업방)',
      connectNote: '수업은 사이트에 내장된 화상 수업방에서 진행됩니다. ‘수업방 입장’을 누르면 학생과 같은 방으로 들어갑니다. 앱 설치·로그인이 필요 없습니다. 방이 열리지 않으면 카카오톡 페이스톡으로 연결해 주세요.',
      kakaoId: '카카오톡 / LINE ID', kakaoIdEmpty: '미등록 · 원장님께 등록 요청',
      availTitle: '가능 시간 설정 (Availability)',
      availDesc: '내가 수업할 수 있는 요일·시간을 클릭해 켜고 끕니다. 저장하면 수강 신청의 희망 시간 안내와 수강생의 수업 변경·예약 시간표에 바로 반영됩니다.',
      availSaved: '가능 시간이 저장되었습니다. 수강생 시간표에 바로 반영됩니다.',
      availAuto: '클릭하면 바로 저장됩니다.', save: '저장', saved: '저장됨', selectAll: '전체 선택', clearAll: '전체 해제',
      savingAvail: '서버에 저장 중…', savedServer: '실시간 DB에 저장했습니다', savedLocal: '이 기기에 저장했습니다(실시간 DB 미연결)', savedLocalLogin: '이 기기에만 저장했습니다 — 강사 로그인 후 서버에도 저장됩니다',
      aqTitle: '요일·시간 한 번에 정하기', aqHint: '예) 18:00~20:00 → 18:00·18:30·19:00·19:30 수업 가능. 적용한 뒤 아래 표에서 30분 단위로 더 고칠 수 있습니다.',
      aqApply: '이 시간대로 적용', aqDays: '요일을 하나 이상 골라 주세요.', aqRange: '끝 시간이 시작 시간보다 뒤여야 합니다.',
      dayAll: '하루 전체', hours: '시간', available: '가능', unavailable: '불가',
      availLegend: '초록색 = 수업 가능 시간 · 회색 = 수업 불가',
      availSummary: '주 {n}칸 가능', availNote: '수업은 30분 단위로 열립니다. 50분 수업은 시작 시간부터 50분이 모두 가능해야 예약됩니다.',
      availPolicyNote: '이미 수업이 잡힌 시간은 임의로 끌 수 없습니다. 변경·중단이 필요하면 2주 전에 원장님께 알리고 대체 강사 인수인계를 논의해 주세요.',
      payTitle: '페이 정산서 (Payroll / Settlement)', month: '정산 월',
      payBasis: '내 페이 기준', payBasisNote: '아래 금액은 모두 강사님께 지급되는 페이입니다. 수강료(회차 수강료)는 강사 화면에 표시하지 않습니다.',
      payNormal: '정상 수업 지급', payStudentLate: '학생 당일취소 50% 지급', payDeduction: '공제', payTotal: '이번 달 정산액', payCount: '건',
      payTable: '건별 정산 내역', date: '날짜', type: '구분', studentRate: '회차 수강료', baseRate: '기준 페이', payRate: '지급률', payout: '지급액', net: '정산액', note: '비고',
      payEmpty: '이 달의 정산 내역이 없습니다.',
      payRuleTitle: '정산 규칙',
      payRule1: '정상 수업 — 강사 기준 페이 100%를 지급합니다.',
      payRule2: '학생 당일취소 — 회차 수강료의 50%를 지급하고, 나머지 50%는 회사 수익으로 기록됩니다.',
      payRule3: '강사 당일취소 — 해당 회차 수업료는 지급되지 않고 1,000원이 공제되며, 수강생에게 1,000원 할인 쿠폰이 발행됩니다.',
      payRule4: '정산일 — 매월 1일~말일 완료 수업을 마감해 다음 달 {d}일에 일괄 정산·송금합니다. (문의 {c})',
      payRule5: '해외송금수수료 절감을 위해 월 정산 강사료가 30,000원 이하인 경우, 다음 달 수업료와 합산하여 그 다음 달 5일에 함께 지급됩니다. (예: 12월 정산분이 30,000원 이하 → 1월 수업분과 합산 → 2월 5일 지급)',
      payNormalRow: '정상 수업', payStudentLateRow: '학생 당일취소 (50%)', payTeacherLateRow: '강사 당일취소 (공제)',
      policyTitle: '강사 약관 (Teacher Policy)', policyAgreed: '동의함', policyNotAgreed: '미동의',
      policyAgreedAt: '동의 일시', policyAgreeBtn: '약관에 동의합니다', policyAgreedToast: '강사 약관에 동의했습니다.',
      policyDesc: '샤온잉글리쉬 강사로 수업하며 지켜야 할 당일 취소·정산 규정과 교재 원칙입니다.',
      p1: '1. 수업 시간', p1b: '수업은 30분 또는 50분이며, 시작 10분 전부터 담당 강사의 카카오톡 페이스톡(화상통화)으로 연결할 수 있습니다. 수업 시작 시각에 맞춰 연결해 주세요.',
      p2: '2. 수업 변경', p2b: '수업 하루 전(24시간 전)까지는 수강생과 시간을 바꿀 수 있습니다. 가능 시간(Availability)에 없는 시간에는 수업이 잡히지 않습니다.',
      p3: '3. 강사 당일 취소', p3b: '당일 취소는 원칙적으로 없어야 합니다. 불가피한 경우 강사 포털에서 취소하고 ① 1회권 보강 또는 ② 차감 중 하나를 선택합니다. 수강생에게 1,000원 할인 쿠폰이 발행되고, 해당 회차 수업료는 지급되지 않으며 1,000원이 공제됩니다.',
      p4: '4. 학생 당일 취소', p4b: '수강생의 당일 취소는 수업 진행으로 간주되어 수업권 1회가 차감됩니다. 이때 강사에게는 회차 수강료의 50%가 지급되고 나머지 50%는 회사 수익으로 기록됩니다.',
      p5: '5. 정산', p5b: '정상 수업은 강사 기준 페이 100%, 학생 당일취소는 회차 수강료 50%가 지급됩니다. 정산 내역은 강사 포털에서 실시간으로 확인할 수 있습니다.',
      p6: '6. 수업 품질', p6b: '수업 후 피드백(오늘의 표현 3개·다음 목표)을 남겨 주세요. 수강생에게는 그 피드백이 복습 노트가 됩니다.',
      p7: '7. 정산일 — 다음 달 5일',
      p7b: '매월 1일부터 말일까지 완료한 수업을 기준으로 마감하고, 다음 달 5일에 한 번에 정산·송금합니다. 월 중간에 합류하셨어도 그 달에 완료한 수업만 세어 다음 달 5일에 지급합니다. (예: 12월 15일 시작 → 12월 15일~31일 완료 수업 → 1월 5일 송금) 금액은 강사 포털 ‘페이 정산서’에서 언제든 확인하실 수 있습니다. 해외송금수수료 절감을 위해 월 정산 강사료가 30,000원 이하인 경우, 다음 달 수업료와 합산하여 그 다음 달 5일에 함께 지급됩니다. (예: 12월 정산분이 30,000원 이하 → 1월 수업분과 합산 → 2월 5일 지급)',
      p8: '8. 수업 스케줄 변경·인수인계',
      p8b: '아직 수업이 잡히지 않은 빈 타임은 강사 포털 ‘가능 시간’에서 언제든 자유롭게 바꾸실 수 있습니다. 다만 한번 학생 수업이 잡혀 진행 중인 시간은 임의로 중지·취소할 수 없습니다. 변경이나 중단이 필요하면 최소 2주 전에 대표(원장)에게 먼저 알리고, 대체 강사 인수인계를 함께 논의해 주세요.',
      p9: '9. 파닉스 수업 교재 — 샤온 공식 교재(와우파닉스 1~5권)',
      p9b: '파닉스 단계 수업은 반드시 샤온 공식 교재 『와우파닉스』 1~5권으로 진행합니다. 교재는 강사 포털 → 📚 수업용 교재에서 무료로 열람해 수업에 바로 쓰실 수 있습니다(화면 열람 전용 · 다운로드·인쇄·저장 불가). 수강생에게는 같은 교재의 종이책 구매 링크를 함께 안내해 주세요.',
      cancelTitle: '오늘 수업을 취소할까요?', cancelSub: '강사 사정으로 당일 수업을 취소합니다. 아래 처리 방법을 하나 골라 주세요.',
      cancelWarnTitle: '정산 안내 (두 방법 공통)',
      optMakeup: '① 1회권 보강', optMakeupDesc: '수강생의 수업권 1회를 보강으로 돌려드립니다. 수업은 다음 시간에 다시 잡을 수 있습니다.',
      optDeduct: '② 차감 선택', optDeductDesc: '수강생의 수업권 1회가 차감됩니다. 보강 없이 정산에서 1,000원만 공제됩니다.',
      cancelWarn: '두 방법 모두 수강생에게 1,000원 할인 쿠폰이 발행되고, 강사 페이에서는 해당 회차 수업료 미지급 + 1,000원 공제가 적용됩니다.',
      cancelConfirm: '취소 확정', cancelBack: '돌아가기',
      cancelledToast: '당일 수업을 취소했습니다. 1,000원 쿠폰이 발행되고 정산에 반영되었습니다.',
      needPick: '처리 방법을 골라 주세요.',
      loginSub: '강사 계정 ID와 PIN으로 들어갑니다.', teacherId: '강사 ID', pin: 'PIN', loginBtn: '강사 포털 들어가기',
      loginFail: '강사 ID 또는 PIN이 맞지 않습니다.', loginOk: '강사 포털에 들어왔습니다.',
      loginPromptTitle: '강사 포털', loginPromptSub: '강사 계정 ID와 PIN으로 들어와 가능 시간과 정산서를 확인하세요.',
      upcomingNote: '다가오는 수업은 수강생에게 안내 후 변경해 주세요. (수업 하루 전까지)',
      myProfile: '내 정보', availCount: '가능 시간', payMenu: '정산',
      noData: '-', thisMonth: '이번 달', lastMonth: '지난 달'
    },
    en: {
      portal: 'Teacher Portal', portalSub: '강사 포털', login: 'Teacher Login', loginPage: 'Teacher Login (강사 로그인)',
      loggedInAs: 'Signed in', logout: 'Log out', lang: 'English', langOther: '한국어',
      tabToday: 'Today', tabAvail: 'Availability', tabPay: 'Payroll', tabPolicy: 'Teacher Policy',
      hello: ', welcome', todayClasses: "Today's Classes", upcoming: 'Upcoming Classes', noToday: 'No classes scheduled today.',
      noUpcoming: 'No upcoming classes.', student: 'Student', time: 'Time', subject: 'Subject', duration: 'Duration',
      statusBooked: 'Scheduled', statusCompleted: 'Completed', statusTeacherCancel: 'Cancelled by teacher', statusStudentLate: 'Student late cancel',
      cancelToday: 'Cancel today', cancelNote: 'A same-day cancellation issues a ₩1,000 coupon to the student and deducts ₩1,000 from your pay.',
      todayStat: 'Today', weekStat: 'This week', monthStat: 'This month payout', couponStat: 'Coupons issued',
      connectTitle: 'How classes connect (built-in video room)',
      connectNote: 'Classes run in the video room built into this site. Press “Join classroom” and you enter the same room as the student — no app or login needed. If the room does not open, call the student on KakaoTalk FaceTalk.',
      kakaoId: 'KakaoTalk / LINE ID', kakaoIdEmpty: 'Not registered · ask the director',
      availTitle: 'Weekly Availability',
      availDesc: 'Click the days and times you can teach. Saved changes apply immediately to student booking and reschedule timetables.',
      availSaved: 'Availability saved. Student timetables now reflect it.',
      availAuto: 'Click a slot to save instantly.', save: 'Save', saved: 'Saved', selectAll: 'Select all', clearAll: 'Clear all',
      savingAvail: 'Saving to the server…', savedServer: 'Saved to the live database', savedLocal: 'Saved on this device (live database unreachable)', savedLocalLogin: 'Saved on this device only — it syncs after you log in as a teacher',
      aqTitle: 'Set days and hours at once', aqHint: 'e.g. 18:00–20:00 → slots 18:00, 18:30, 19:00, 19:30. Fine-tune in 30-minute steps in the table below.',
      aqApply: 'Apply to these days', aqDays: 'Choose at least one day.', aqRange: 'The end time must be after the start time.',
      dayAll: 'Whole day', hours: 'Time', available: 'Available', unavailable: 'Unavailable',
      availLegend: 'Green = available · Grey = unavailable',
      availSummary: '{n} slots available per week', availNote: 'Slots are 30 minutes. A 50-minute class needs the whole 50 minutes to be available.',
      availPolicyNote: 'A slot that already has a class booked cannot be switched off. If you need to change or step back, tell the director 2 weeks ahead so a substitute teacher can take over.',
      payTitle: 'Payroll / Settlement', month: 'Month',
      payBasis: 'My pay rate', payBasisNote: 'Every amount below is what you are paid. The student’s lesson fee is not shown on the teacher screens.',
      payNormal: 'Regular classes paid', payStudentLate: 'Student late cancel (50%)', payDeduction: 'Deductions', payTotal: 'Monthly total payout', payCount: ' classes',
      payTable: 'Settlement details', date: 'Date', type: 'Type', studentRate: 'Lesson fee', baseRate: 'Base pay', payRate: 'Rate', payout: 'Payout', net: 'Net', note: 'Note',
      payEmpty: 'No settlement records for this month.',
      payRuleTitle: 'Settlement rules',
      payRule1: 'Regular class — 100% of your base pay.',
      payRule2: 'Student same-day cancel — you receive 50% of the lesson fee; the other 50% is recorded as company revenue.',
      payRule3: 'Teacher same-day cancel — no pay for that class and a ₩1,000 deduction; a ₩1,000 discount coupon is issued to the student.',
      payRule4: 'Payout date — classes completed from the 1st to the last day of a month are settled and paid in one transfer on the {d}th of the following month (contact {c})',
      payRule5: 'To save on international wire transfer fees, if a monthly payout is KRW 30,000 or less, it will be combined with the following month\'s pay and sent together on the 5th of the month after that. (Example: a December payout of KRW 30,000 or less → combined with January classes → paid on 5 February.)',
      payNormalRow: 'Regular', payStudentLateRow: 'Student late cancel (50%)', payTeacherLateRow: 'Teacher late cancel (deduction)',
      policyTitle: 'Teacher Policy', policyAgreed: 'Agreed', policyNotAgreed: 'Not agreed',
      policyAgreedAt: 'Agreed at', policyAgreeBtn: 'I agree to the policy', policyAgreedToast: 'You have agreed to the teacher policy.',
      policyDesc: 'The same-day cancellation and settlement rules, and the textbook rule, for teaching at ShaOn English.',
      p1: '1. Class hours', p1b: 'Classes are 30 or 50 minutes. You can connect on KakaoTalk FaceTalk (video call) with the student from 10 minutes before the start. Please be ready on time.',
      p2: '2. Rescheduling', p2b: 'Classes can be moved with the student up to 24 hours in advance. Classes are not booked outside your availability.',
      p3: '3. Teacher same-day cancel', p3b: 'Same-day cancellations should be avoided. If unavoidable, cancel in the portal and choose ① make-up credit or ② deduction. A ₩1,000 discount coupon is issued to the student, that class is unpaid, and ₩1,000 is deducted.',
      p4: '4. Student same-day cancel', p4b: 'A student’s same-day cancellation counts as a delivered class and one lesson credit is used. You receive 50% of the lesson fee; the other 50% is recorded as company revenue.',
      p5: '5. Settlement', p5b: 'Regular classes pay 100% of your base pay; student late cancels pay 50% of the lesson fee. Details are shown in the portal in real time.',
      p6: '6. Class quality', p6b: 'Please leave feedback after each class (three expressions and the next goal). It becomes the student’s review note.',
      p7: '7. Payday — the 5th of the following month',
      p7b: 'We close the books on the classes you completed from the 1st to the last day of each month and settle and pay them in one transfer on the 5th of the following month. If you join mid-month, only the classes you completed that month are counted and paid on the 5th. (Example: start on 15 December → classes completed 15–31 December → paid on 5 January.) You can check the amount any time in the portal’s Payroll tab. To save on international wire transfer fees, if a monthly payout is KRW 30,000 or less, it will be combined with the following month’s pay and sent together on the 5th of the month after that. (Example: a December payout of KRW 30,000 or less → combined with January classes → paid on 5 February.)',
      p8: '8. Schedule changes and handover',
      p8b: 'Slots with no class booked yet can be changed freely in the portal’s Availability tab at any time. Once a student’s class is booked and running, however, that time cannot be stopped or cancelled at will. If you need to change or step back from it, tell the director at least 2 weeks in advance so we can arrange a handover to a substitute teacher.',
      p9: '9. Phonics materials — the official ShaOn textbooks (Wow! Phonics 1–5)',
      p9b: 'Phonics classes must be taught with ShaOn’s official “Wow! Phonics” books 1–5. Every book can be opened free of charge in Teacher Portal → 📚 Class textbooks and used in class straight away (on-screen reading only — download, print and save are blocked). Please also send students the purchase link for the printed copy of the same book.',
      cancelTitle: 'Cancel today’s class?', cancelSub: 'This is a same-day cancellation by the teacher. Choose how to handle the student’s lesson.',
      cancelWarnTitle: 'Settlement note (both options)',
      optMakeup: '① Make-up credit', optMakeupDesc: 'The student gets one lesson credit back and can rebook that class.',
      optDeduct: '② Deduct the class', optDeductDesc: 'The student’s lesson credit is used with no make-up; only the ₩1,000 deduction applies.',
      cancelWarn: 'In both cases a ₩1,000 discount coupon is issued to the student, that class is unpaid, and ₩1,000 is deducted from your payout.',
      cancelConfirm: 'Confirm cancellation', cancelBack: 'Go back',
      cancelledToast: 'Class cancelled. A ₩1,000 coupon was issued and your settlement was updated.',
      needPick: 'Please choose an option.',
      loginSub: 'Sign in with your teacher ID and PIN.', teacherId: 'Teacher ID', pin: 'PIN', loginBtn: 'Open teacher portal',
      loginFail: 'Teacher ID or PIN is incorrect.', loginOk: 'Welcome to the teacher portal.',
      loginPromptTitle: 'Teacher Portal', loginPromptSub: 'Sign in with your teacher ID and PIN to manage availability and payroll.',
      upcomingNote: 'For upcoming classes, please coordinate with the student first (up to 24 hours before).',
      myProfile: 'Profile', availCount: 'Availability', payMenu: 'Payroll',
      noData: '-', thisMonth: 'This month', lastMonth: 'Last month'
    }
  };
  function T(key, vars) {
    const l = isEn() ? 'en' : 'ko';
    let s = (TEACHER_I18N[l] && TEACHER_I18N[l][key] != null) ? TEACHER_I18N[l][key]
      : (TEACHER_I18N.ko[key] != null ? TEACHER_I18N.ko[key] : key);
    if (vars) Object.keys(vars).forEach(k => { s = String(s).split(`{${k}}`).join(vars[k]); });
    return s;
  }
  function fmtTimeLang(t) { return fmtTime(t); }
  function fmtDateLang(s) { return fmtDate(s); }
  function weekdayShort(wd) {
    if (isEn()) return DAYS_EN[Number(wd)] || '-';
    const ko = CFG.weekdays.find(w => w.value === Number(wd));
    return ko ? ko.label : '-';
  }
  /* 서버가 레벨테스트 희망 시간을 '토 18:00' 처럼 한국어 요일로 보내 줍니다.
     영문 화면(?lang=en)에서는 'Sat 18:00' 로 바꿔 보여 줍니다. */
  function preferredTimeLang(lt) {
    const raw = String((lt && lt.preferredTime) || '').trim();
    if (!raw) return '';
    const i = DAYS.indexOf(raw.charAt(0));
    if (i < 0) return raw;
    return (isEn() ? DAYS_EN[i] : DAYS[i]) + raw.slice(1);
  }

  /* 수업 변경·취소 가능 여부 — 당일 수업은 취소·변경 불가(환불 불가), 하루 전(24시간 전)까지 가능 */
  function isSameDayLesson(b) { return !!b && b.date === todayISO(); }
  function changeBlockMessage(b) {
    if (!b) return '';
    if (isSameDayLesson(b)) return L('당일 수업은 시간 변경·연기가 불가합니다. 당일 취소는 수업 진행으로 간주되어 환불되지 않습니다.', 'A class today cannot be moved or postponed. A same-day cancellation counts as delivered and is not refunded.');
    if (hoursUntil(b) < CFG.rules.changeDeadlineHours) return L(`수업 ${CFG.rules.changeDeadlineHours}시간 이내에는 취소·변경할 수 없습니다. (환불 불가)`, `Changes are closed within ${CFG.rules.changeDeadlineHours} hours of the class (no refund).`);
    return '';
  }
  function canChangeLesson(b) { return !changeBlockMessage(b); }
  function changePolicyBox(extra) {
    return `<div class="notice-box warn">
      <strong>⚠️ ${L('수업 변경·취소 안내 (필수)', 'Class change and cancellation rules')}</strong>
      <p>${esc(isEn() ? CFG.notes.changePolicyEn : CFG.notes.changePolicy)}</p>${extra ? `<p class="nb-extra">${extra}</p>` : ''}
      <p class="nb-extra"><b>${L('고정 시간표 (1개월 기준)', 'Fixed monthly schedule')}</b> — ${L('한 번 정하신 수업 요일과 시간은 <b>1개월(4주) 기준 고정 시간표</b>로 진행됩니다. 매 시간마다 임의로 시간을 바꾸는 것은 원칙적으로 불가하며, 출석 체크처럼 꼭 필요한 경우에만 담당 강사·학원을 통해 예외를 조율합니다.', 'Your chosen class days and time stay fixed for <b>one month (4 weeks)</b>. Changing the time for every individual session is not permitted in principle; exceptions are arranged through the teacher or the school only when genuinely needed, such as attendance tracking.')}</p>
      <p class="nb-extra"><b>${L('다음 달 시간표 변경', 'Next month’s schedule')}</b> — ${L('다음 달 요일·시간을 바꾸고 싶으시면 <b>매월 마지막 주</b>에 담당 선생님과 상의해 다음 달 시간표를 조정하실 수 있습니다.', 'To adjust your schedule for the following month, discuss and confirm it with your teacher during the <b>last week of each month</b>.')}</p>
    </div>`;
  }

  function toast(msg, tone = '') {
    const wrap = $('#toast-wrap');
    const t = document.createElement('div');
    t.className = `toast ${tone}`;
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; }, 2600);
    setTimeout(() => t.remove(), 3000);
  }


  /* ------------------------------------------------------------------ */
  /* 맛보기 교재 — 와우파닉스 1~5권 Unit 1 (표지 + 본문)                  */
  /* ------------------------------------------------------------------ */
  const PREVIEW_BOOKS = [
    {
      id: 'tb-wp1', title: 'Wow! Phonics 1 · Unit 1 맛보기', titleEn: 'Wow! Phonics 1 · Unit 1 sample',
      level: '입문', category: '파닉스',
      desc: '알파벳 음가 Aa Bb Cc — Unit 1 본문과 연습 문제를 그대로 담았습니다.',
      descEn: 'Alphabet sounds Aa Bb Cc — Unit 1 with its practice pages.',
      pages: 6, size: '703KB',
      file: 'assets/textbooks/wow-phonics-1-unit1.pdf', fileName: 'wow-phonics-1-unit1.pdf',
      cover: 'assets/textbooks/wow-phonics-1-cover.jpg'
    },
    {
      id: 'tb-wp2', title: 'Wow! Phonics 2 · Unit 1 맛보기', titleEn: 'Wow! Phonics 2 · Unit 1 sample',
      level: '입문', category: '파닉스',
      desc: '단모음 Short a(-at, -an) — cat·bat·man을 소리로 읽는 Unit 1.',
      descEn: 'Short a (-at, -an) — reading cat, bat and man by sound.',
      pages: 6, size: '714KB',
      file: 'assets/textbooks/wow-phonics-2-unit1.pdf', fileName: 'wow-phonics-2-unit1.pdf',
      cover: 'assets/textbooks/wow-phonics-2-cover.jpg'
    },
    {
      id: 'tb-wp3', title: 'Wow! Phonics 3 · Unit 1 맛보기', titleEn: 'Wow! Phonics 3 · Unit 1 sample',
      level: '초등', category: '파닉스',
      desc: '장모음 Long a(a_e) — cake·lake처럼 e가 붙어 소리가 바뀌는 Unit 1.',
      descEn: 'Long a (a_e) — cake, lake: how a silent e changes the sound.',
      pages: 6, size: '746KB',
      file: 'assets/textbooks/wow-phonics-3-unit1.pdf', fileName: 'wow-phonics-3-unit1.pdf',
      cover: 'assets/textbooks/wow-phonics-3-cover.jpg'
    },
    {
      id: 'tb-wp4', title: 'Wow! Phonics 4 · Unit 1 맛보기', titleEn: 'Wow! Phonics 4 · Unit 1 sample',
      level: '초등', category: '파닉스',
      desc: '이중자음 bl · cl · fl — 두 자음을 이어 읽는 Unit 1.',
      descEn: 'Blends bl · cl · fl — two consonants read as one.',
      pages: 6, size: '708KB',
      file: 'assets/textbooks/wow-phonics-4-unit1.pdf', fileName: 'wow-phonics-4-unit1.pdf',
      cover: 'assets/textbooks/wow-phonics-4-cover.jpg'
    },
    {
      id: 'tb-wp5', title: 'Wow! Phonics 5 (속성) · Unit 1 맛보기', titleEn: 'Wow! Phonics 5 (Speed) · Unit 1 sample',
      level: '성인', category: '파닉스',
      desc: '속성 파닉스 — Aa~Ff 음가를 한 번에 정리하는 Unit 1.',
      descEn: 'Speed phonics — Aa to Ff sounds in one unit.',
      pages: 4, size: '713KB',
      file: 'assets/textbooks/wow-phonics-5-unit1.pdf', fileName: 'wow-phonics-5-unit1.pdf',
      cover: 'assets/textbooks/wow-phonics-5-cover.jpg'
    }
  ];
  /* 교재 레벨·과목 표기 (화면에서만 번역) */
  const LEVEL_EN = { '입문': 'Beginner', '초등': 'Elementary', '중등': 'Middle school', '성인': 'Adult', '전체': 'All' };
  const CAT_EN = { '파닉스': 'Phonics', '영작': 'Writing', '회화': 'Conversation', '문법': 'Grammar', '기타': 'Other', '전체': 'All' };
  const levelLabel = v => isEn() ? (LEVEL_EN[v] || v) : v;
  const catLabel = v => isEn() ? (CAT_EN[v] || v) : v;
  const tbTitle = t => (isEn() && t.titleEn) ? t.titleEn : t.title;
  const tbDesc = t => (isEn() && t.descEn) ? t.descEn : t.desc;
  const bookById = id => PREVIEW_BOOKS.find(b => b.id === id) || null;

  /* ------------------------------------------------------------------ */
  /* 수업용 교재 11권 — 강사 전용 화면 열람                              */
  /*   · 원본 PDF는 저장소에 올리지 않습니다. 구글 드라이브 비공개      */
  /*     폴더「샤온잉글리쉬 수업교재」에만 있고, 실시간 서버(Apps Script) */
  /*     가 조각으로 내려보내면 PDF.js 가 캔버스로만 그립니다.          */
  /*   · 다운로드·인쇄·저장은 뷰어에서 막혀 있습니다.                  */
  /* ------------------------------------------------------------------ */
  const TEACHING_BOOKS = [
    { id: 'tb-wp1', series: 'phonics', vol: 1, title: '와우파닉스 1권', titleEn: 'Wow! Phonics 1', sub: '알파벳 음가', subEn: 'Alphabet sounds', pages: 84, level: '입문', cover: 'assets/textbooks/wow-phonics-1-cover.jpg', sample: 'assets/textbooks/wow-phonics-1-unit1.pdf' },
    { id: 'tb-wp2', series: 'phonics', vol: 2, title: '와우파닉스 2권', titleEn: 'Wow! Phonics 2', sub: '단모음', subEn: 'Short vowels', pages: 84, level: '입문', cover: 'assets/textbooks/wow-phonics-2-cover.jpg', sample: 'assets/textbooks/wow-phonics-2-unit1.pdf' },
    { id: 'tb-wp3', series: 'phonics', vol: 3, title: '와우파닉스 3권', titleEn: 'Wow! Phonics 3', sub: '장모음', subEn: 'Long vowels', pages: 80, level: '초등', cover: 'assets/textbooks/wow-phonics-3-cover.jpg', sample: 'assets/textbooks/wow-phonics-3-unit1.pdf' },
    { id: 'tb-wp4', series: 'phonics', vol: 4, title: '와우파닉스 4권', titleEn: 'Wow! Phonics 4', sub: '이중자음', subEn: 'Consonant blends', pages: 88, level: '초등', cover: 'assets/textbooks/wow-phonics-4-cover.jpg', sample: 'assets/textbooks/wow-phonics-4-unit1.pdf' },
    { id: 'tb-wp5', series: 'phonics', vol: 5, title: '와우파닉스 5권', titleEn: 'Wow! Phonics 5', sub: '속성 파닉스', subEn: 'Speed phonics', pages: 108, level: '성인', cover: 'assets/textbooks/wow-phonics-5-cover.jpg', sample: 'assets/textbooks/wow-phonics-5-unit1.pdf' },
    { id: 'tb-ah1', series: 'hangeul', vol: 1, title: '안녕, 한글! 초급 1', titleEn: 'Annyeong, Hangeul! Beginner 1', sub: '첫 만남', subEn: 'First steps', pages: 36, level: '입문', cover: 'assets/textbooks/annyeong-1-cover.jpg', sample: '' },
    { id: 'tb-ah2', series: 'hangeul', vol: 2, title: '안녕, 한글! 초급 2', titleEn: 'Annyeong, Hangeul! Beginner 2', sub: '문장 만들기', subEn: 'Building sentences', pages: 40, level: '초급', cover: 'assets/textbooks/annyeong-2-cover.jpg', sample: '' },
    { id: 'tb-ah3', series: 'hangeul', vol: 3, title: '안녕, 한글! 중급 1', titleEn: 'Annyeong, Hangeul! Intermediate 1', sub: '마음을 말하는 한국어', subEn: 'Korean for feelings', pages: 24, level: '중급', cover: 'assets/textbooks/annyeong-3-cover.jpg', sample: '' },
    { id: 'tb-ah4', series: 'hangeul', vol: 4, title: '안녕, 한글! 중급 2', titleEn: 'Annyeong, Hangeul! Intermediate 2', sub: '우리 사이의 한국어', subEn: 'Korean for people around you', pages: 24, level: '중급', cover: 'assets/textbooks/annyeong-4-cover.jpg', sample: '' },
    { id: 'tb-ah5', series: 'hangeul', vol: 5, title: '안녕, 한글! 고급 1', titleEn: 'Annyeong, Hangeul! Advanced 1', sub: '대사 사이의 마음', subEn: 'Nuance between the lines', pages: 24, level: '고급', cover: 'assets/textbooks/annyeong-5-cover.jpg', sample: '' },
    { id: 'tb-ah6', series: 'hangeul', vol: 6, title: '안녕, 한글! 고급 2', titleEn: 'Annyeong, Hangeul! Advanced 2', sub: '바르고 고운 한국어', subEn: 'Clear, polished Korean', pages: 28, level: '고급', cover: 'assets/textbooks/annyeong-6-cover.jpg', sample: '' }
  ];
  const teachingBook = id => TEACHING_BOOKS.find(b => b.id === id) || null;
  const teachingTitle = b => (isEn() && b.titleEn) ? b.titleEn : b.title;
  const teachingSub = b => (isEn() && b.subEn) ? b.subEn : b.sub;
  const teachingSeries = b => b.series === 'hangeul'
    ? L('안녕, 한글!', 'Annyeong, Hangeul!')
    : L('와우파닉스', 'Wow! Phonics');

  /* ------------------------------------------------------------------ */
  /* 와우파닉스 종이책 — 쿠팡 구매 링크 (config.js bookstore.coupang)     */
  /*   · 학생 ‘내 교재’, 수강 신청·레벨테스트 완료 화면, 강사·관리자 발송  */
  /*     버튼, 안내 메일이 모두 이 주소를 씁니다.                         */
  /* ------------------------------------------------------------------ */
  function coupangLinks() {
    const c = (CFG.bookstore && CFG.bookstore.coupang) || {};
    return {
      all: String(c.phonics || ''),
      set: String(c.phonicsSet || ''),
      v5: String(c.phonics5 || '')
    };
  }
  function coupangReady() { const c = coupangLinks(); return !!(c.all || c.set || c.v5); }
  function isPhonicsId(id) { return String(id || '') === 'phonics'; }
  /* 권별 종이책 링크 — config.js bookstore.volumes (2026-12-13)
     · 레벨테스트 결과지·학생 내 교재·안내 메일이 모두 이 함수를 씁니다.
     · 권별 링크가 비면 쿠팡 1~5권 옵션 상품으로 보냅니다. */
  function phonicsVolumeLink(vol) {
    const v = ((CFG.bookstore || {}).volumes || {})['tb-wp' + String(vol || '')] || {};
    const c = coupangLinks();
    const coupang = String(v.coupang || c.all || '');
    const kyobo = String(v.kyobo || '');
    return { coupang, kyobo, any: kyobo || coupang };
  }
  const PHONICS_VOLUMES = [1, 2, 3, 4, 5];
  /* 권별 구매 버튼 — 강사 교재 카드·학생 내 교재·홈페이지 서점에 같이 붙입니다. */
  function buyLinkRow(book) {
    if (!book || book.series !== 'phonics') return '';
    const l = phonicsVolumeLink(book.vol);
    if (!l.any) return '';
    return `<div class="tbook-buy">
      ${l.coupang ? `<a class="btn btn-line btn-sm" href="${esc(l.coupang)}" target="_blank" rel="noopener">🛒 ${L('쿠팡 구매', 'Buy on Coupang')}</a>` : ''}
      ${l.kyobo ? `<a class="btn btn-line btn-sm" href="${esc(l.kyobo)}" target="_blank" rel="noopener">🛒 ${L('교보문고', 'Kyobo')}</a>` : ''}
      <button type="button" class="btn btn-line btn-sm" data-copy-link="${esc(l.any)}" title="${L('구매 링크 복사', 'Copy the buy link')}">📋 ${L('링크 복사', 'Copy link')}</button>
    </div>`;
  }
  /* 와우파닉스 1~5권을 Level 표시와 함께 한 판에 — 홈페이지 서점 영역이 씁니다. */
  function phonicsVolumeGridHTML() {
    return `<div class="pvl-grid">${PHONICS_VOLUMES.map(n => {
      const b = teachingBook('tb-wp' + n);
      if (!b) return '';
      const l = phonicsVolumeLink(n);
      return `<div class="pvl">
        <b>Level ${n}</b>
        <span>${esc(teachingSub(b))} · ${esc(levelLabel(b.level))}</span>
        ${l.any ? `<div class="pvl-btns">
          ${l.coupang ? `<a class="btn btn-primary btn-sm" href="${esc(l.coupang)}" target="_blank" rel="noopener">🛒 ${L('쿠팡 구매', 'Coupang')}</a>` : ''}
          ${l.kyobo ? `<a class="btn btn-line btn-sm" href="${esc(l.kyobo)}" target="_blank" rel="noopener">🛒 ${L('교보문고', 'Kyobo')}</a>` : ''}
          <button type="button" class="btn btn-line btn-sm" data-copy-link="${esc(l.any)}">📋 ${L('복사', 'Copy')}</button>
        </div>` : ''}
      </div>`;
    }).join('')}</div>`;
  }
  function isPhonicsEnrollment(e) {
    if (!e) return false;
    if (subjectIdsOf(e).some(isPhonicsId)) return true;
    return (e.assignedTextbooks || []).some(id => /^tb-wp/.test(String(id)));
  }
  function coupangRows() {
    const c = coupangLinks();
    const rows = [];
    if (c.all) rows.push({ title: L('와우파닉스 1~5권 (권 선택)', 'Wow! Phonics 1–5 (choose a level)'), sub: L('권당 16,000원 · 5권 속성 파닉스 18,000원 · 배송비 3,000원', '₩16,000 per book · Book 5 ₩18,000 · ₩3,000 shipping'), href: c.all });
    if (c.set) rows.push({ title: L('와우파닉스 1~4권 전권 세트', 'Wow! Phonics 1–4 full set'), sub: L('62,000원 (2,000원 할인) · 배송비 3,000원', '₩62,000 (₩2,000 off) · ₩3,000 shipping'), href: c.set });
    if (c.v5) rows.push({ title: L('와우파닉스 5권 속성 파닉스', 'Wow! Phonics 5 · Speed Phonics'), sub: L('18,000원 · 배송비 3,000원', '₩18,000 · ₩3,000 shipping'), href: c.v5 });
    return rows;
  }
  /* 문자·카톡·메일에 그대로 붙는 구매 안내문 */
  function coupangNoteText() {
    const rows = coupangRows();
    if (!rows.length) return '';
    const head = L('📘 와우파닉스 교재 구매 (쿠팡)', '📘 Wow! Phonics textbooks (Coupang)');
    const lines = rows.map(r => `· ${r.title}\n  ${r.href}`);
    const tail = L('쿠팡에서 ‘와우파닉스’로 검색하셔도 됩니다.', 'You can also search “와우파닉스” in Coupang.');
    return [head].concat(lines).concat(['', tail]).join('\n');
  }
  /* 어디에나 끼워 넣는 구매 카드 — 학생 내 교재·수강 신청 완료·레벨테스트 완료 */
  function phonicsBuyCard() {
    const rows = coupangRows();
    if (!rows.length) return '';
    return `<div class="pb-card">
      <div class="pb-head">
        <strong>📘 ${L('와우파닉스 교재 구매', 'Buy the Wow! Phonics books')}</strong>
        <span>${L('파닉스 수업에서 쓰는 종이책입니다. 아래 링크에서 바로 주문하실 수 있어요.', 'The printed books we use in phonics classes — order from the links below.')}</span>
      </div>
      <ul class="pb-list">
        ${rows.map(r => `<li>
          <span class="pb-txt"><b>${esc(r.title)}</b><span>${esc(r.sub)}</span></span>
          <a class="btn btn-primary btn-sm" href="${esc(r.href)}" target="_blank" rel="noopener">${L('쿠팡에서 보기', 'Open in Coupang')}</a>
        </li>`).join('')}
      </ul>
      <div class="pb-foot">
        <button type="button" class="btn btn-line btn-sm" data-copy-coupang="1">📋 ${L('구매 링크 복사', 'Copy the links')}</button>
        <span class="pb-hint">${L('쿠팡에서 ‘와우파닉스’로 검색하셔도 됩니다.', 'You can also search “와우파닉스” in Coupang.')}</span>
      </div>
    </div>`;
  }

  /* 결제 확인(수강 승인)된 수강생인지 — 미결제(pending)에게는 메일을 보내지 않습니다. */
  function isPaidEnrollment(e) {
    if (!e) return false;
    if (e.status === 'pending') return false;
    return !!(e.paidAt || e.status === 'active' || e.status === 'confirmed' || e.status === 'paused' || e.status === 'done');
  }
  function studentEmailOf(e) { return String((e && e.student && e.student.email) || '').trim(); }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim()); }

  /* ------------------------------------------------------------------ */
  /* 기본 샘플(데모) 데이터 표시                                          */
  /*   이 브라우저에 미리 들어 있는 샘플 수강생·레벨테스트·코멘트를         */
  /*   새로 합류한 강사님이 실제 수강생으로 오해하지 않도록 배지로 표시합니다. */
  /*   실제 신청은 id 가 en_demo·lt_1~3·lc_demo 로 시작하지 않아 섞이지 않습니다. */
  /* ------------------------------------------------------------------ */
  function isDemoEnrollmentId(id) { return /^en_demo/.test(String(id || '')); }
  function isDemoEnrollment(e) { return !!(e && (e.demo === true || isDemoEnrollmentId(e.id))); }
  function isDemoLevelTest(l) {
    return !!(l && (l.demo === true || ['lt_1', 'lt_2', 'lt_3'].indexOf(String(l.id || '')) >= 0));
  }
  function isDemoCommentRow(row) {
    if (!row) return false;
    if (row.enrollment && isDemoEnrollment(row.enrollment)) return true;
    return (row.comments || []).some(c => c && (c.demo === true || /^lc_demo/.test(String(c.id || ''))));
  }
  /* 눈에 띄는 배지 — 국문 [테스트 · 가상학생] / 영문 [TEST · Demo Student] */
  function demoTag(cls) {
    return `<span class="demo-tag${cls ? ' ' + cls : ''}" title="${L('실제 수강생이 아닌 테스트용 가상학생입니다.', 'Sample data — not a real student.')}">${L('[테스트 · 가상학생]', '[TEST · Demo Student]')}</span>`;
  }

  /* ------------------------------------------------------------------ */
  /* 상태                                                               */
  /* ------------------------------------------------------------------ */
  let state = null;
  let session = null;
  const emptyPrefs = () => [{ weekday: '', time: '' }, { weekday: '', time: '' }, { weekday: '', time: '' }];
  const applyState = {
    step: 1, subjectId: defaultApplySubject(), subjectIds: [defaultApplySubject()], subjectCustom: '', minutes: CFG.rules.lessonMinutes,
    weekly: 2, months: 1, teacherType: CFG.defaultTeacherType, prefs: emptyPrefs(), student: {},
    /* 첫 수업 시작일 — 비어 있거나 자동이면 확정·선택 요일 기준 가장 가까운 수업일로 제안 */
    startDate: '', startAuto: true,
    /* 마지막 주(남은 수업 4회 이하) 시작 시 결제 방법 — bundle(① 합산·기본) / next(② 다음 달 첫 주 시작) */
    payChoice: 'bundle'
  };
  function resetApply() {
    applyState.step = 1;
    applyState.subjectIds = [defaultApplySubject()];
    applyState.subjectId = applyState.subjectIds[0] || defaultApplySubject();
    applyState.subjectCustom = '';
    applyState.prefs = emptyPrefs();
    applyState.student = {};
    applyState.agreed = false;
    applyState.agreedChange = false;
    applyState.done = false;
    applyState.useCoupon = false;
    applyState.usedCouponId = '';
    applyState.fromTest = null;
    applyState.startDate = '';
    applyState.startAuto = true;
    applyState.payChoice = 'bundle';
  }

  /* 수강 신청에서 쓸 수 있는 1,000원 할인 쿠폰 (로그인한 수강생 기준) */
  function applyCoupons() {
    if (!session || session.role !== 'student') return [];
    const e = currentEnrollment();
    if (!e) return [];
    return unusedCouponsOf(e).filter(c => Number(c.amount) > 0);
  }
  /* 할인 전 정가 */
  /* 수강 신청의 '첫 달 일할 계산'에 쓸 수업 요일 — 레벨테스트에서 정한 확정 요일이 있으면 그 요일,
     2단계에서 고른 희망 시간의 요일(선택 요일)이 있으면 그것. 아직 없으면 [] */
  function applyProrateDays() {
    const ft = applyState.fromTest;
    if (ft && ft.fixed && ft.fixed.days && ft.fixed.days.length) return ft.fixed.days.map(Number);
    /* 확정 일정이 없으면 2단계 1순위(선택 요일) 하나를 기준 요일로 씁니다. */
    const p = prefRows(applyState.prefs)[0];
    return p && hasDay(p.weekday) ? [Number(p.weekday)] : [];
  }
  function applyProrateHint() {
    const ft = applyState.fromTest;
    if (ft && ft.fixed && ft.fixed.days && ft.fixed.days.length) return { hint: ft.fixed.start || '', time: ft.fixed.time || '' };
    const p = prefRows(applyState.prefs)[0];
    return { hint: '', time: p ? p.time : '' };
  }
  function applyEnsureStart() {
    const days = applyProrateDays();
    if (!days.length) { applyState.startDate = ''; return; }
    const h = applyProrateHint();
    if (applyState.startAuto || !ymdOk(applyState.startDate) || applyState.startDate < kstToday()) {
      applyState.startDate = prSuggestStart(days, h.time, h.hint);
    } else {
      applyState.startDate = prSnapDay(applyState.startDate, days);
    }
  }
  /* 첫 달 일할 계산 — 요일이 아직 없으면 null. 있으면 prCalc 결과(마지막 주면 ①·② 선택 반영) */
  function applyProrate() {
    applyEnsureStart();
    const days = applyProrateDays();
    if (!days.length) return null;
    const base = prCalc(applyState.startDate, days, applyState.minutes, applyState.weekly, applyState.teacherType);
    return prWithChoice(base, days, applyState.minutes, applyState.weekly, applyState.teacherType, applyState);
  }
  function applyMonthlyBase() { return priceFor(applyState.weekly, 1, applyState.minutes, applyState.teacherType); }
  /* 할인 전 결제 금액 — 첫 달 일할 금액. 요일이 아직 없으면 다음 달 1일부터 낼 월 수강료(기간 할인 반영) */
  function applyBasePrice() {
    const pr = applyProrate();
    if (pr) return pr.amount + prBundleFee(pr, applyState.months);
    return prMonthly(applyMonthlyBase(), applyState.months).fee;
  }
  /* 첫 수업 시작일 입력 + 첫 달 일할 안내 (수강신청 화면 공용) */
  function applyProrateHTML(pr) {
    if (!pr) return '';
    return `<div class="pr-box">
      <div class="pr-head">
        <label for="apply-start"><b>${L('첫 수업 시작일', 'First class start date')}</b></label>
        <input type="date" id="apply-start" class="lt-date-input" value="${esc(pr.start)}" min="${kstToday()}" />
        <span class="hint">${L(`${prDayNames(pr.days)} 기준으로 가장 가까운 수업일을 골라 두었습니다. 날짜를 바꾸면 남은 횟수와 금액이 바로 다시 계산됩니다.`, `Nearest class day for ${prDayNames(pr.days)} is filled in — change the date to recalculate.`)}</span>
      </div>
      <p class="pr-dates">${L(`${pr.month}월 남은 수업`, `${prMonthText(pr.month)} remaining classes`)}: <b>${esc(prDatesText(pr))}</b>${pr.scaled ? ` ${L(`주 ${pr.weekly}회 기준`, `${pr.weekly}× a week`)}` : ''} ${L('총', '— total')} <b>${pr.count}${L('회', ' classes')}</b></p>
      ${pr.canChoose ? prChoiceHTML(pr, applyState.months) : ''}
      ${prBreakdownHTML(pr, applyState.months)}
      ${pr.capped ? `<p class="note-line">${L(`남은 수업 ${pr.count}회로 계산한 ${won(pr.raw)}이 1개월 수강료(${won(pr.monthly)})를 넘어 1개월 수강료로 계산했습니다.`, `The ${pr.count} classes come to ${won(pr.raw)}, above the one-month fee, so the one-month fee applies.`)}</p>` : ''}
    </div>`;
  }
  /* 시작일을 바꾸면 남은 횟수·날짜 목록·첫 달 금액을 즉시 다시 계산합니다. */
  function bindApplyStart() {
    const el = $('#apply-start');
    if (!el) return;
    el.addEventListener('change', () => {
      const days = applyProrateDays();
      let s = ymdOk(el.value) ? el.value : kstToday();
      if (s < kstToday()) s = kstToday();
      if (days.length) s = prSnapDay(s, days);
      applyState.startDate = s;
      applyState.startAuto = false;
      applyState.payChoice = 'bundle';
      const y = window.scrollY;
      if (applyState.step === 2) collectStudent();
      renderApply();
      window.scrollTo({ top: y, behavior: 'auto' });
    });
  }
  /* 보유 쿠폰(강사 당일취소 보상 쿠폰) 할인 */
  function applyOwnDiscount() {
    if (!applyState.useCoupon) return 0;
    return applyCoupons().reduce((n, c) => n + Number(c.amount || 0), 0);
  }
  function applyDiscount() {
    return Math.min(applyBasePrice(), applyOwnDiscount());
  }
  function applyTotal() {
    return Math.max(0, applyBasePrice() - applyDiscount());
  }
  /* 보유 쿠폰 체크박스를 바꾸면 화면을 다시 그립니다 — 1·2단계에서 입력 중이던 값을 잃지 않게 먼저 담아 둡니다. */
  function afterCouponChange() {
    const custom = $('#f-subject-custom');
    if (custom) applyState.subjectCustom = custom.value.trim();
    if (applyState.step === 2) collectStudent();
    renderApply();
  }
  /* 수강 신청에서 고른 분야 이름들 — 여러 개면 ‘ · ’로 이어 보여 줍니다. */
  function applySubjectText() {
    const ids = applyState.subjectIds || [];
    if (!ids.length) return '';
    const custom = applyState.subjectCustom || L('기타 (직접 작성)', 'Other (write your own)');
    return ids.map(id => subjectNameOfId(id, custom)).join(' · ');
  }
  let homeTerm = 1;
  let homeTeacher = CFG.defaultTeacherType;
  let myTab = 'dashboard';
  let adminTab = 'payments';
  /* 메일의 ‘관리자 강사 리스트’ 링크로 들어왔을 때 — PIN 입력 직후 강사 리스트로 직행합니다. */
  let adminLandingTab = '';   // '' | 'live'
  let adminFocus = false;     // 대시보드 요약·KPI를 접고 강사 리스트만 크게 보여 줍니다
  let adminSettleMonth = '';
  let adminFileEnroll = '';
  let bookingDate = null;
  let makeupMode = false;
  let teacherTab = 'today';
  let teacherLang = 'ko';
  /* 전역 언어를 그대로 따릅니다 (setLang 참고) */
  let teacherMonth = '';
  let lastApply = null;

  /* 대표님 테스트용 강사 clara(t_clara)의 샘플 수업.
     · 오늘 수업 1건  — ‘수업방 입장’ 테스트
     · 지난 수업 1건 — ‘피드백 작성’ 테스트
     · 지난 수업 1건 — 피드백이 저장된 모습(수강생 화면과 같은 내용)
     · 다음 수업 2건 — 일정·정산서 확인 */
  function claraDemo() {
    const now = new Date().toISOString();
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    const open = timeSlots().filter(t => toMin(t) > nowMin + 30);
    const todayTime = open[0] || '21:00';
    const e = {
      id: 'en_demo5', code: 'TT-2612-005',
      subjectId: 'conv', subjectName: '일상회화', minutes: 30, weekly: 2, months: 1,
      teacherType: 'kr', teacherTypeName: '국내 거주 원어민', teacherId: 't_clara',
      prefs: [{ weekday: 3, time: '19:00' }, { weekday: 5, time: '19:30' }, { weekday: 6, time: '10:00' }],
      student: {
        name: '체험 수강생', phone: '010-1234-5678', age: '성인', grade: '', email: 'clara.test@example.com',
        payerName: '체험 수강생', level: '중급', goal: '강사 화면 테스트', note: '강사 포털 테스트용 샘플 수강생입니다.'
      },
      fixed: { weekday: 3, time: '19:00' },
      totalPrice: priceFor(2, 1, 30, 'kr'), status: 'active',
      createdAt: now, paidAt: now,
      credits: { total: 8, used: 3 }, deferrals: { used: 0, limit: CFG.rules.deferralLimitPerMonth },
      coupons: 0, assignedTextbooks: PREVIEW_BOOKS.map(b => b.id), memo: '클라라 강사 테스트용 샘플'
    };
    const bookings = [
      { id: 'bk_clara_today1', enrollmentId: e.id, date: todayISO(), time: todayTime, kind: 'regular', status: 'booked', createdAt: now, feedback: null },
      { id: 'bk_clara_prev1', enrollmentId: e.id, date: iso(addDays(new Date(), -2)), time: '19:00', kind: 'regular', status: 'completed', createdAt: now, feedback: null },
      {
        id: 'bk_clara_prev2', enrollmentId: e.id, date: iso(addDays(new Date(), -7)), time: '19:00', kind: 'regular',
        status: 'completed', createdAt: now,
        feedback: {
          stars: 5,
          summary: '자기소개 문장 세 개를 준비해 오셔서 끝까지 말했습니다. 직업을 말할 때 I work at 을 자연스럽게 썼고, 취미 문장은 조금 더 연습하면 좋겠습니다.',
          summaryEn: 'You prepared three sentences about yourself and finished each one. “I work at” sounded natural; let’s practise the hobby sentence a little more.',
          expressions: [
            { en: 'I work at a bank.', ko: '저는 은행에서 일해요.' },
            { en: 'In my free time, I walk in the park.', ko: '여가 시간에는 공원에서 걸어요.' },
            { en: 'Could you speak a little slower, please?', ko: '조금 천천히 말씀해 주시겠어요?' }
          ],
          next: '다음 시간에는 카페에서 주문하는 표현으로 역할 연습을 합니다.',
          nextEn: 'Next class we role-play ordering at a café.'
        }
      },
      { id: 'bk_clara_next1', enrollmentId: e.id, date: iso(addDays(new Date(), 2)), time: '19:00', kind: 'regular', status: 'booked', createdAt: now, feedback: null },
      { id: 'bk_clara_next2', enrollmentId: e.id, date: iso(addDays(new Date(), 4)), time: '19:30', kind: 'regular', status: 'booked', createdAt: now, feedback: null }
    ];
    return { enrollment: e, bookings };
  }

  /* 기본 샘플(데모) 데이터를 지금 넣을지 — 라이브는 비워 두고, 테스트만 켭니다.
     · CFG.demoSeed === true (config.js)
     · 주소에 ?demo=1
     · localStorage['shaon.demoSeed'] === '1'
     자동 테스트는 브라우저 저장소에 이 값을 넣고 돌립니다. */
  function demoSeedOn() {
    try {
      if (CFG.demoSeed === true) return true;
      if (/(?:^|[?&])demo=1(?:&|$)/.test(String(location.search || ''))) return true;
      return String(localStorage.getItem('shaon.demoSeed') || '') === '1';
    } catch (e) { return false; }
  }

  function defaultState() {
    const now = new Date().toISOString();
    /* 라이브 기본 상태 — 실제 신청·등록 건만 쌓입니다. 강사 계정(clara 등)만 config.js 그대로 둡니다. */
    if (!demoSeedOn()) {
      return {
        version: 7,
        teachers: CFG.teachers.map(t => teacherFromConfig(t)),
        coupons: [], settlements: [], files: [],
        enrollments: [], bookings: [], levelTests: [], lessonComments: [],
        logs: [{ at: now, text: '새 사이트를 시작합니다. 실제 수강 신청·레벨테스트가 들어오면 이 화면에 쌓입니다.' }]
      };
    }
    const e1 = {
      id: 'en_demo1', code: 'TT-2612-001',
      subjectId: 'phonics', subjectName: '파닉스', minutes: 30, weekly: 2, months: 1,
      teacherType: 'ph', teacherTypeName: '필리핀 현지 원어민', teacherId: 't_maria',
      prefs: [{ weekday: 3, time: '19:00' }, { weekday: 5, time: '18:30' }, { weekday: 6, time: '10:00' }],
      student: {
        name: '김민준', phone: '010-2345-6789', age: '초등 4학년', grade: '초등 4학년', email: 'minjun.demo@example.com',
        payerName: '김민준', level: '파닉스 중급', goal: '영작 문장 늘리기', note: ''
      },
      fixed: { weekday: 3, time: '19:00' },
      totalPrice: priceFor(2, 1, 30, 'ph'), status: 'active',
      createdAt: now, paidAt: now,
      credits: { total: 8, used: 4 }, deferrals: { used: 0, limit: CFG.rules.deferralLimitPerMonth },
      coupons: 1, assignedTextbooks: PREVIEW_BOOKS.map(b => b.id), memo: ''
    };
    const e2 = {
      id: 'en_demo2', code: 'TT-2612-002',
      subjectId: 'conv', subjectName: '일상회화', minutes: 50, weekly: 2, months: 3,
      teacherType: 'kr', teacherTypeName: '국내 거주 원어민', teacherId: 't_david',
      prefs: [{ weekday: 2, time: '20:00' }, { weekday: 4, time: '20:00' }, { weekday: 6, time: '11:00' }],
      student: {
        name: '이서연', phone: '010-8765-4321', age: '성인', grade: '', email: 'seoyeon.demo@example.com',
        payerName: '이서연', level: '중급', goal: '여행 회화', note: '저녁 8시 이후 희망'
      },
      fixed: { weekday: 2, time: '20:00' },
      totalPrice: priceFor(2, 3, 50, 'kr'), status: 'active',
      createdAt: now, paidAt: now,
      credits: { total: 24, used: 3 }, deferrals: { used: 1, limit: CFG.rules.deferralLimitPerMonth },
      coupons: 0, memo: ''
    };
    const p1 = {
      id: 'en_demo3', code: 'TT-2612-003',
      subjectId: 'phonics', subjectName: '파닉스', minutes: 30, weekly: 3, months: 1,
      teacherType: 'ph', teacherTypeName: '필리핀 현지 원어민', teacherId: 't_maria',
      prefs: [{ weekday: 1, time: '17:00' }, { weekday: 3, time: '17:00' }, { weekday: 5, time: '16:30' }],
      student: {
        name: '박지훈', phone: '010-3344-5566', age: '초등 2학년', grade: '초등 2학년',
        payerName: '박지훈', level: '파닉스 입문', goal: '학교 영어 자신감', note: '월요일 5시 고정 희망'
      },
      fixed: null,
      totalPrice: priceFor(3, 1, 30, 'ph'), status: 'pending',
      createdAt: addDays(new Date(), -1).toISOString(), paidAt: null,
      credits: { total: 12, used: 0 }, deferrals: { used: 0, limit: CFG.rules.deferralLimitPerMonth },
      coupons: 0, memo: ''
    };
    const p2 = {
      id: 'en_demo4', code: 'TT-2612-004',
      subjectId: 'conv', subjectName: '일상회화', minutes: 50, weekly: 2, months: 6,
      teacherType: 'kr', teacherTypeName: '국내 거주 원어민', teacherId: 't_david',
      prefs: [{ weekday: 4, time: '20:00' }, { weekday: 2, time: '20:00' }, { weekday: 6, time: '10:00' }],
      student: {
        name: '최유진', phone: '010-9911-2233', age: '성인', grade: '',
        payerName: '최유진', level: '초급', goal: '해외 출장 대비', note: '목요일 저녁 희망'
      },
      fixed: null,
      totalPrice: priceFor(2, 6, 50, 'kr'), status: 'pending',
      createdAt: addDays(new Date(), -2).toISOString(), paidAt: null,
      credits: { total: 48, used: 0 }, deferrals: { used: 0, limit: CFG.rules.deferralLimitPerMonth },
      coupons: 0, memo: ''
    };

    const bookings = [
      {
        id: 'bk_1', enrollmentId: e1.id, date: pastWeekdayISO(3, 2), time: '19:00', kind: 'regular',
        status: 'completed', createdAt: now,
        feedback: {
          stars: 5,
          summary: 'I am / You are 문장으로 자기소개를 끝까지 말했어요. be동사 뒤에 형용사가 오는 문장에서 잠깐 멈췄지만 스스로 고쳐 말했습니다.',
          summaryEn: 'You finished your self-introduction in full sentences with I am / You are. You paused once where an adjective follows “be”, then corrected yourself.',
          expressions: [
            { en: 'I am nine years old.', ko: '나는 아홉 살이에요.' },
            { en: 'I am from Seoul.', ko: '나는 서울에서 왔어요.' },
            { en: 'This is my favorite book.', ko: '이건 내가 가장 좋아하는 책이에요.' }
          ],
          next: '다음 시간에는 This is / That is로 주변 물건을 소개해 봅니다.',
          nextEn: 'Next class we introduce things around us with This is / That is.'
        }
      },
      {
        id: 'bk_2', enrollmentId: e1.id, date: pastWeekdayISO(3, 1), time: '19:00', kind: 'regular',
        status: 'completed', createdAt: now, feedback: null
      },
      {
        id: 'bk_3', enrollmentId: e1.id, date: nextWeekdayISO(3, 0), time: '19:00', kind: 'regular',
        status: 'booked', createdAt: now, feedback: null
      },
      {
        id: 'bk_4', enrollmentId: e1.id, date: nextWeekdayISO(3, 1), time: '19:00', kind: 'regular',
        status: 'booked', createdAt: now, feedback: null
      },
      {
        id: 'bk_5', enrollmentId: e2.id, date: pastWeekdayISO(2, 1), time: '20:00', kind: 'regular',
        status: 'completed', createdAt: now,
        feedback: {
          stars: 4,
          summary: '자기소개 네 문장을 준비해 오셨어요. 직업을 말할 때 I work in을 자연스럽게 쓰셨고, 취미 문장은 조금 더 연습하면 좋겠습니다.',
          summaryEn: 'You prepared four sentences about yourself. “I work in” sounded natural; let’s practise the hobby sentence a little more.',
          expressions: [
            { en: 'I work in insurance.', ko: '저는 보험 쪽에서 일해요.' },
            { en: 'In my free time, I like to walk.', ko: '여가 시간에는 걷는 걸 좋아해요.' },
            { en: 'Could you say that again, please?', ko: '다시 한 번 말씀해 주시겠어요?' }
          ],
          next: '카페에서 주문하는 표현으로 역할 연습을 합니다.',
          nextEn: 'We role-play ordering at a café.'
        }
      },
      {
        id: 'bk_6', enrollmentId: e2.id, date: nextWeekdayISO(2, 0), time: '20:00', kind: 'regular',
        status: 'booked', createdAt: now, feedback: null
      },
      {
        id: 'bk_7', enrollmentId: e2.id, date: nextWeekdayISO(2, 1), time: '20:00', kind: 'regular',
        status: 'booked', createdAt: now, feedback: null
      }
    ];

    /* 지난 수업(정산서 데모) — 어제 저녁 김민준 보강 수업 1건을 완료 상태로 넣어 둡니다. */
    const yesterday = addDays(new Date(), -1);
    if (yesterday.getDay() !== 0) {
      bookings.push({
        id: 'bk_demo_prev1', enrollmentId: e1.id, date: iso(yesterday), time: '19:00', kind: 'makeup',
        status: 'completed', createdAt: now, feedback: null
      });
      e1.credits.used += 1;
    }

    /* 오늘 수업 데모 — 강사 당일취소·학생 당일취소를 바로 확인할 수 있게 오늘 저녁 수업을 넣어 둡니다.
       (지금 시각이 늦어 오늘 남은 시간이 없으면 들어가지 않습니다.) */
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    const todayOpen = ['19:00', '20:00', '21:00'].filter(t => toMin(t) > nowMin + 60);
    if (todayOpen[0]) {
      bookings.push({ id: 'bk_today1', enrollmentId: e1.id, date: todayISO(), time: todayOpen[0], kind: 'regular', status: 'booked', createdAt: now, feedback: null });
      e1.credits.used += 1;
    }
    if (todayOpen[1]) {
      bookings.push({ id: 'bk_today2', enrollmentId: e2.id, date: todayISO(), time: todayOpen[1], kind: 'regular', status: 'booked', createdAt: now, feedback: null });
      e2.credits.used += 1;
    }

    /* 대표님 테스트용 강사 clara — 오늘 수업·지난 수업·다음 수업 샘플을 함께 넣습니다. */
    const clara = claraDemo();
    bookings.push(...clara.bookings);

    return {
      version: 7,
      teachers: CFG.teachers.map(t => Object.assign(teacherFromConfig(t), { policyAgreedAt: t.id === 't_maria' ? now : null })),
      coupons: [],
      settlements: [],
      files: [],
      enrollments: [e1, e2, p1, p2, clara.enrollment],
      bookings,
      levelTests: [
        {
          id: 'lt_1', name: '한지우', phone: '010-5566-7788', age: '초등 5학년', focus: '독해',
          teacherType: 'ph', teacherTypeName: '필리핀 현지 원어민',
          prefs: [
            { date: nextWeekdayISO(6, 0), time: '11:00' },
            { date: nextWeekdayISO(6, 1), time: '11:00' },
            { date: iso(addDays(new Date(), 3)), time: '19:00' }
          ],
          note: '짧은 글을 읽고 뜻을 정리하는 걸 어려워해요. 같이 읽어 주세요.',
          status: 'new', confirmed: null, adminNote: '', createdAt: addDays(new Date(), -1).toISOString()
        },
        {
          id: 'lt_2', name: '정민서', phone: '010-2233-4455', age: '성인', focus: '일상회화',
          teacherType: 'kr', teacherTypeName: '국내 거주 원어민',
          prefs: [
            { date: iso(addDays(new Date(), 2)), time: '20:00' },
            { date: iso(addDays(new Date(), 4)), time: '21:00' }
          ],
          note: '해외여행 준비 중이고, 말하는 게 아직 부끄럽다고 하셨어요.',
          status: 'new', confirmed: null, adminNote: '', createdAt: now
        },
        {
          id: 'lt_3', name: '오세훈', phone: '010-7788-9900', age: '중등 1학년', focus: '기타', focusCustom: '내신 서술형 대비',
          teacherType: 'kr', teacherTypeName: '국내 거주 원어민',
          prefs: [{ date: pastWeekdayISO(4, 1), time: '18:00' }],
          note: '내신 대비 상담 희망', status: 'done',
          confirmed: { date: pastWeekdayISO(4, 1), time: '18:00' },
          adminNote: '레벨테스트 완료 · 주 2회 19시 배정 안내함',
          createdAt: addDays(new Date(), -6).toISOString()
        }
      ],
      /* 주별 2줄 코멘트 — 관리자 ‘한 달 코멘트’의 재료가 됩니다. */
      lessonComments: demoLessonComments(now),
      logs: [{ at: now, text: '데모 데이터가 준비되었습니다.' }]
    };
  }

  /* 데모용 주별 2줄 코멘트 — 이번 달 관리자 화면에서 바로 보이도록 두 건 넣어 둡니다. */
  function demoLessonComments(now) {
    const iso = d => d.toISOString().slice(0, 10);
    const monday = d => {
      const x = new Date(d);
      x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
      return iso(x);
    };
    const d1 = addDays(new Date(), -3);
    const d2 = addDays(new Date(), -9);
    const rows = [
      {
        id: 'lc_demo1', teacherId: 't_clara', teacherName: '클라라', studentName: '체험 수강생', phone: '01012345678',
        enrollmentId: 'en_demo5', bookingId: 'bk_clara_prev2', date: iso(d1), week: monday(d1),
        line1: '자기소개 문장을 끝까지 말했어요. I work at 표현이 자연스러웠습니다.',
        line2: '취미 문장은 조금 더 천천히 연습하면 좋겠어요.', createdAt: d1.toISOString()
      },
      {
        id: 'lc_demo2', teacherId: 't_maria', teacherName: '마리아', studentName: '김민준', phone: '01023456789',
        enrollmentId: 'en_demo1', bookingId: '', date: iso(d2), week: monday(d2),
        line1: 'cat·bat·mat를 소리로 정확히 읽었습니다.',
        line2: '다음 주에는 -an 단어로 짧은 문장을 만들어 봅니다.', createdAt: d2.toISOString()
      }
    ];
    return rows;
  }

  function loadState() {
    let s = null;
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 7 && Array.isArray(parsed.enrollments) && Array.isArray(parsed.teachers)) s = parsed;
      }
    } catch (e) { console.warn('state load failed', e); }
    if (!s) {
      s = defaultState();
      try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { console.warn(e); }
      return s;
    }
    /* 2026-12-10 교재를 와우파닉스 맛보기로 바꾸며, 예전 버전에 저장된 더미 교재 흔적을 정리합니다. */
    let cleaned = false;
    if ('textbooks' in s) { delete s.textbooks; cleaned = true; }
    (s.enrollments || []).forEach(e => {
      if (e && 'assignedTextbooks' in e) {
        const keep = (e.assignedTextbooks || []).filter(id => bookById(id));
        if (keep.length !== (e.assignedTextbooks || []).length) { e.assignedTextbooks = keep; cleaned = true; }
      }
    });
    if (cleaned) { try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { console.warn(e); } }
    /* 2026-12-12 대표님 테스트용 강사 clara — 이미 쓰던 브라우저 데이터에도 한 번만 넣습니다.
       기존 수강생·수업 기록은 건드리지 않습니다. */
    if (Array.isArray(s.teachers) && !s.teachers.some(t => t.id === 't_clara')) {
      const c = CFG.teachers.find(t => t.id === 't_clara');
      if (c) {
        s.teachers.push(teacherFromConfig(c));
        if (demoSeedOn() && Array.isArray(s.enrollments) && !s.enrollments.some(e => e.id === 'en_demo5')) {
          const demo = claraDemo();
          s.enrollments.push(demo.enrollment);
          s.bookings = Array.isArray(s.bookings) ? s.bookings : [];
          demo.bookings.forEach(b => { if (!s.bookings.some(x => x.id === b.id)) s.bookings.push(b); });
        }
        try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { console.warn(e); }
      }
    }
    /* 2026-12-23 대표님 지시 — 이미 쓰던 브라우저에 저장된 클라라 가능 시간도
       월·화·수 07:00~09:00 · 토 09:00~10:00, 21:00~23:00 로 한 번 맞춥니다(다른 요일·시간 없음). */
    if (s.claraHoursFix !== 'clara-windows-20261223') {
      const c = CFG.teachers.find(t => t.id === 't_clara');
      (s.teachers || []).forEach(t => {
        if (!t || t.id !== 't_clara' || !c) return;
        const built = teacherFromConfig(c);
        t.availability = built.availability;
        t.availabilityWindows = built.availabilityWindows;
      });
      s.claraHoursFix = 'clara-windows-20261223';
      try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { console.warn(e); }
    }
    /* 2026-12-12 학습자료(파일) 목록을 담을 자리 —예전 저장값에는 없으므로 비어 있으면 만듭니다. */
    if (!Array.isArray(s.files)) { s.files = []; try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { console.warn(e); } }
    /* 2026-12-12 주별 2줄 코멘트·수강생 이메일 — 예전 저장값에도 자리를 만듭니다. */
    if (!Array.isArray(s.lessonComments)) {
      s.lessonComments = demoSeedOn() ? demoLessonComments(new Date().toISOString()) : [];
      try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { console.warn(e); }
    }
    /* 라이브에서는 예전에 저장된 기본 샘플(데모) 수강생·예약·레벨테스트·코멘트를 지웁니다.
       (강사가 가상학생을 실제 학생으로 오해하지 않도록. 테스트·데모 모드에서는 그대로 둡니다.) */
    if (!demoSeedOn() && !s.demoPurged) {
      const demoEnr = {};
      (s.enrollments || []).forEach(e => { if (isDemoEnrollment(e)) demoEnr[e.id] = 1; });
      if (Object.keys(demoEnr).length) {
        s.enrollments = s.enrollments.filter(e => !demoEnr[e.id]);
        s.bookings = (s.bookings || []).filter(b => !demoEnr[b.enrollmentId]);
        s.settlements = (s.settlements || []).filter(r => !demoEnr[r.enrollmentId]);
        s.files = (s.files || []).filter(f => !demoEnr[f.enrollmentId]);
      }
      s.levelTests = (s.levelTests || []).filter(l => !isDemoLevelTest(l));
      s.lessonComments = (s.lessonComments || []).filter(c => !(c && (c.demo === true || /^lc_demo/.test(String(c.id || '')))));
      s.demoPurged = true;
      try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { console.warn(e); }
    }
    (s.enrollments || []).forEach(e => {
      if (e && e.student && e.student.email === undefined) e.student.email = '';
    });
    if (syncPayTable(s)) { try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { console.warn(e); } }
    return s;
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); return true; }
    catch (e) { console.warn('save failed', e); toast('저장 공간이 부족합니다. 잠시 후 다시 시도해 주세요.', 'err'); return false; }
  }
  function log(text) {
    state.logs.unshift({ at: new Date().toISOString(), text });
    state.logs = state.logs.slice(0, 100);
  }
  function autoComplete() {
    let changed = false;
    state.bookings.forEach(b => {
      if (b.status === 'booked' && lessonAt(b) < new Date()) { b.status = 'completed'; changed = true; }
    });
    if (changed) save();
  }
  function loadSession() {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      if (s && s.role === 'teacher' && !(state && teacherById(s.teacherId))) return null;
      if (s && s.role === 'student' && !(state && state.enrollments.some(e => e.id === s.enrollmentId))) return null;
      return s;
    } catch { return null; }
  }
  function setSession(s) {
    session = s;
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
    updateHeader();
  }

  /* 관리자 PIN — 사이트 코드(config.js)에 두지 않습니다.
     · 관리자 로그인 때 입력한 값을 서버(Apps Script 속성 ADMIN_PIN)에 확인하고,
       맞으면 이 브라우저 탭(sessionStorage)에만 기억해 관리자 요청에 함께 보냅니다.
     · 새로고침해도 같은 탭이면 유지되고, 탭을 닫거나 로그아웃하면 사라집니다. */
  const ADMIN_PIN_KEY = 'shaon.adminPin';
  function adminPinNow() {
    if (liveCache.adminPin) return liveCache.adminPin;
    try { return sessionStorage.getItem(ADMIN_PIN_KEY) || ''; } catch (e) { return ''; }
  }
  function setAdminPin(v) {
    const pin = String(v == null ? '' : v).trim();
    liveCache.adminPin = pin;
    try { if (pin) sessionStorage.setItem(ADMIN_PIN_KEY, pin); else sessionStorage.removeItem(ADMIN_PIN_KEY); } catch (e) { /* 저장 못 해도 이 화면에서는 씀 */ }
  }
  function currentEnrollment() {
    if (!session || session.role !== 'student') return null;
    return state.enrollments.find(e => e.id === session.enrollmentId) || null;
  }

  /* ------------------------------------------------------------------ */
  /* 헤더 / 라우터                                                       */
  /* ------------------------------------------------------------------ */
  function updateHeader() {
    const link = $('#hdr-mypage');
    if (link) {
      link.textContent = session && session.role === 'admin' ? L('관리자', 'Admin') : L('내 강의실', 'My Classroom');
      link.href = session && session.role === 'admin' ? '#/admin' : '#/mypage';
    }
    const tLink = $('#hdr-teacher');
    if (tLink) {
      const t = session && session.role === 'teacher' ? teacherById(session.teacherId) : null;
      tLink.textContent = t ? L('강사 포털', 'Teacher Portal') : L('강사 로그인', 'Teacher Login');
      tLink.href = '#/teacher';
      tLink.classList.toggle('on-teacher', !!t);
    }
    const mini = $('.hdr-teacher-mini');
    if (mini) mini.textContent = L('👩‍🏫 강사', '👩‍🏫 Teacher');
    const applyBtn = $('#hdr-apply');
    if (applyBtn) applyBtn.textContent = L('수강 신청', 'Enrol');
    syncLangButtons();
  }

  function goScroll(target) {
    if (!target) return;
    if (target.startsWith('#/')) { location.hash = target; return; }
    const doScroll = () => {
      const el = $(target);
      /* 2026-12-29 — #best-teacher 는 로딩 중에도 항상 보이므로(skeleton) 기다리지 않고 바로 내려갑니다. */
      if (target === '#best-teacher') refreshBestTeachers();
      if (el && !el.hidden) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    if (currentRoute() !== 'home') {
      location.hash = '#/home';
      setTimeout(doScroll, 120);
    } else doScroll();
  }

  function currentRoute() {
    const raw = location.hash.replace(/^#\/?/, '');
    return (raw.split('?')[0] || 'home');
  }

  function router() {
    let route = currentRoute();
    /* #/leveltest — 레벨테스트 신청 화면(홈의 신청 모달)으로 자연 연결 (2026-12-29 P2-1) */
    if (route === 'leveltest') {
      if (location.hash !== '#/home') history.replaceState(null, '', location.pathname + location.search + '#/home');
      route = 'home';
      setTimeout(() => { try { openLevelTest(); } catch (e) { /* ignore */ } }, 80);
    }
    /* 강사 포털에서는 학생용 헤더 메뉴·하단 CTA 바를 숨깁니다 (2026-12-29 P0-1) */
    document.body.classList.toggle('is-teacher', route === 'teacher');
    /* 관리자 화면을 떠나면 ‘새 강사 승인’ 집중 화면은 풀립니다 — 다시 들어오면 평소 대시보드. */
    if (route !== 'admin') adminFocus = false;
    autoComplete();
    if (route !== 'apply' && applyState.done) resetApply();
    $$('.view').forEach(v => { v.hidden = true; });
    const nav = $('#main-nav');
    if (nav) nav.classList.remove('open');

    if (route === 'teacher') {
      $('#view-teacher').hidden = false;
      /* 대표님 지시 (2026-12-13 #57646): 강사는 교포나 원어민이므로 강사 포털은 기본 영어(en)로 표시 */
      if (lang !== 'en' && !sessionStorage.getItem('talktalk.teacher_lang_manual')) {
        if (!sessionStorage.getItem('talktalk.prev_student_lang')) {
          sessionStorage.setItem('talktalk.prev_student_lang', lang);
        }
        lang = 'en';
        teacherLang = 'en';
        document.documentElement.setAttribute('lang', 'en');
        applyStaticLang();
        syncLangButtons();
      }
      renderTeacher();
    } else {
      /* 강사 포털을 벗어날 때, 강사 포털 진입으로 영어가 자동 설정되었던 거라면 원래 학생 언어로 복원 */
      const prev = sessionStorage.getItem('talktalk.prev_student_lang');
      if (prev && !sessionStorage.getItem('talktalk.teacher_lang_manual') && lang !== prev) {
        sessionStorage.removeItem('talktalk.prev_student_lang');
        lang = prev;
        teacherLang = prev;
        document.documentElement.setAttribute('lang', prev);
        applyStaticLang();
        syncLangButtons();
      }
      if (route === 'apply') {
        $('#view-apply').hidden = false;
        renderApply();
      } else if (route === 'mypage') {
        $('#view-mypage').hidden = false;
        renderMyPage();
      } else if (route === 'admin') {
        $('#view-admin').hidden = false;
        renderAdmin();
      } else if (route === 'posttest') {
        $('#view-posttest').hidden = false;
        renderPostTest();
        ptAutoLookup();
      } else if (route === 'library') {
        $('#view-library').hidden = false;
        renderLibrary();
      } else {
        $('#view-home').hidden = false;
        renderHome();
      }
    }
    document.title = pageTitle(route);
    window.scrollTo({ top: 0, behavior: 'auto' });
    updateHeader();
    syncAiHelper(route);
  }

  /* ------------------------------------------------------------------ */
  /* 홈                                                                 */
  /* ------------------------------------------------------------------ */
  function renderHome() {
    renderBestTeachers();
    renderCurriculum();
    renderTeacherSwitch();
    renderTermSwitch();
    renderPlans();
    renderStudentQna();
    const bankLine = $('#plan-bank-line');
    if (bankLine) bankLine.textContent = isEn()
      ? `${CFG.bank.bankEn} ${CFG.bank.account} (holder: ${CFG.bank.holderEn}${CFG.bank.biz ? ` · ${CFG.bank.bizEn || CFG.bank.biz}` : ''}) · Please write the sender name and your preferred start date in the form.`
      : `${CFG.bank.bank} ${CFG.bank.account} (예금주: ${CFG.bank.holder}${CFG.bank.biz ? ` · ${CFG.bank.biz}` : ''}) · 입금자명과 희망 시작일을 신청서에 적어 주세요.`;
  }

  /* 첫화면 Best Teacher — 로딩 중 스켈레톤 · 0명/실패 안내 (2026-12-29) */
  function bestSkeletonHTML() {
    const card = `
      <div class="bt-skel" aria-hidden="true">
        <div class="bt-skel-photo"></div>
        <div class="bt-skel-body">
          <span class="bt-skel-line w55"></span>
          <span class="bt-skel-line w95"></span>
          <span class="bt-skel-line w80"></span>
          <span class="bt-skel-pill"></span>
          <span class="bt-skel-btn"></span>
        </div>
      </div>`;
    return `<p class="bt-loading-note" role="status">${L('👩‍🏫 선생님 정보를 불러오는 중입니다… 잠시만 기다려 주세요.', '👩‍🏫 Loading teacher profiles… one moment, please.')}</p>`
      + card + card + card + card + card;
  }
  function bestStateHTML(failed) {
    return `<div class="bt-state">
        <span class="bt-state-ico" aria-hidden="true">${failed ? '😥' : '👩‍🏫'}</span>
        <p class="bt-state-msg">${failed
          ? L('선생님 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.', 'Could not load the teacher profiles. Please try again in a moment.')
          : L('지금 소개할 선생님이 없습니다. 잠시 후 다시 확인해 주세요.', 'No teachers to show right now. Please check back shortly.')}</p>
        ${liveOn() ? `<button type="button" class="btn btn-line btn-sm bt-retry" id="bt-retry">${L('다시 시도', 'Try again')}</button>` : ''}
      </div>`;
  }
  function bindBestRetry(grid) {
    const retry = $('#bt-retry', grid);
    if (!retry) return;
    retry.addEventListener('click', () => {
      bestFailed = false;
      bestTeachersAt = 0;
      renderBestTeachers();
      refreshBestTeachers(true);
    });
  }
  /* 섹션 제목 옆 인원수 배지 — 실제로 그려진 카드 수 기준 (예: 5명 / 5 teachers) */
  function setBestCount(n) {
    const el = $('#best-count');
    if (!el) return;
    if (!n) { el.hidden = true; el.textContent = ''; return; }
    el.hidden = false;
    el.textContent = isEn() ? (n === 1 ? '1 teacher' : `${n} teachers`) : `${n}명`;
  }

  /* 첫화면 Best Teacher — 사진 · 강점 · 가능 시간 · [무료 레벨테스트] */
  function renderBestTeachers() {
    const sec = $('#best-teacher');
    const grid = $('#best-grid');
    if (!sec || !grid) return;
    /* 2026-12-29 — 로딩 중에도 섹션을 숨기지 않습니다. ‘강사 소개’ 버튼이 기다림 없이 바로 내려옵니다. */
    sec.hidden = false;
    const loaded = !!bestTeachers;
    const list = (bestTeachers || localBestTeachers()).filter(teacherVisible);
    ['bt-n1', 'bt-n2', 'bt-n3', 'bt-n4', 'bt-n5', 'bt-loading', 'bt-state-grid'].forEach(c => grid.classList.remove(c));
    if (!list.length) {
      setBestCount(0);
      if (loaded || bestFailed || !liveOn()) {
        grid.classList.add('bt-state-grid');
        grid.innerHTML = bestStateHTML(bestFailed);
        bindBestRetry(grid);
        grid.setAttribute('aria-busy', 'false');
      } else {
        grid.classList.add('bt-n5', 'bt-loading');
        grid.innerHTML = bestSkeletonHTML();
        grid.setAttribute('aria-busy', 'true');
      }
      refreshBestTeachers();
      return;
    }
    grid.classList.add('bt-n' + Math.min(list.length, 5));
    grid.setAttribute('aria-busy', 'false');
    setBestCount(list.length);
    grid.innerHTML = list.map(t => {
      const nm = bestTeacherName(t);
      const times = teacherTimesText(t);
      const strengths = bestTeacherStrengths(t);
      const badge = teacherTypeLabel(t);
      const rateText = teacherRateTextHTML(t);
      const placeText = t.place ? (isEn() ? (t.place.en || t.place.ko) : (t.place.ko || t.place.en)) : '';
      const initial = (nm || '?').slice(0, 1);
      const photo = t.photo
        ? `<img src="${esc(t.photo)}" alt="${esc(nm)}" loading="lazy" />`
        : `<span class="bt-initials"><span>${esc(initial)}</span></span>`;
      const enName = isEn() ? '' : (t.name.en && t.name.en !== t.name.ko ? `<small>${esc(t.name.en)}</small>` : '');
      /* 2026-12-29 — 5열 컴팩트 카드: 가능 시간은 접어 두고(누르면 펼침) 5명 카드가 한 화면에 다 들어오게 */
      const timesHtml = times.length
        ? `<details class="bt-times-d">
              <summary><b>${L('가능 시간 (KST)', 'AVAILABLE TIMES (KST)')}</b><i class="bt-times-n">${isEn() ? `${times.length}` : `${times.length}개`}</i></summary>
              <div class="bt-times-list">${times.map(l => `<span>${esc(l)}</span>`).join('')}</div>
            </details>`
        : `<span class="bt-times-none">${L('가능 시간은 확정 후 안내드립니다.', 'Times are confirmed with you first.')}</span>`;
      return `
        <article class="bt-card" data-bt-card="${esc(t.id)}" tabindex="0"
          aria-label="${esc(nm)} · ${L('선생님 상세 소개 보기', 'See this teacher’s profile')}">
          <div class="bt-photo">${photo}<span class="bt-type">${esc(badge)}</span></div>
          <div class="bt-body">
            <h3 class="bt-name">${esc(nm)}${enName}</h3>
            <p class="bt-strength">${esc(strengths || L('수업 분야와 목표에 맞춰 함께 공부합니다.', 'Lessons built around your level and goal.'))}</p>
            ${enOrigHtml(strengths, bestTeacherStrengthsEn(t), 'bt-orig')}
            ${rateText ? `<div class="bt-rate"><span>${L('수강료', 'Tuition')}</span><b>${rateText}</b></div>` : ''}
            <div class="bt-times">
              ${timesHtml}
              ${placeText ? `<em>${esc(placeText)}</em>` : ''}
            </div>
            <button type="button" class="bt-more" data-bt-detail="${esc(t.id)}">${L('자세히 보기', 'View profile')} →</button>
            <button type="button" class="btn btn-primary bt-cta" data-bt-request="${esc(t.id)}">${L('무료 레벨테스트', 'Free level test')}</button>
          </div>
        </article>`;
    }).join('');
    /* 카드 아무 곳이나 누르면 그 선생님 상세 소개가 열립니다. [무료 레벨테스트]는 그대로 신청으로. */
    $$('#best-grid [data-bt-card]').forEach(card => {
      card.addEventListener('click', ev => {
        if (ev.target.closest('[data-bt-request]')) return;
        /* 영문 원문 접기 토글·가능 시간 펼치기 토글은 카드 상세창을 열지 않고 그 자리에서 펼쳐집니다. */
        if (ev.target.closest('.en-orig') || ev.target.closest('.bt-times-d')) return;
        openTeacherDetail(card.dataset.btCard);
      });
      card.addEventListener('keydown', ev => {
        if (ev.key !== 'Enter' && ev.key !== ' ') return;
        if (ev.target.closest('[data-bt-request]') || ev.target.closest('[data-bt-detail]')) return;
        if (ev.target.closest('.en-orig') || ev.target.closest('.bt-times-d')) return;
        ev.preventDefault();
        openTeacherDetail(card.dataset.btCard);
      });
    });
    $$('#best-grid [data-bt-detail]').forEach(b => b.addEventListener('click', ev => {
      ev.stopPropagation();
      openTeacherDetail(b.dataset.btDetail);
    }));
    $$('#best-grid [data-bt-request]').forEach(b => b.addEventListener('click', ev => {
      ev.stopPropagation();
      openLevelTest(b.dataset.btRequest);
    }));
    refreshBestTeachers();
    /* 레벨테스트 신청서가 열리기 전에 대기 강사 명부를 미리 받아 둡니다. */
    refreshStandbyPool();
  }

  /* ------------------------------------------------------------------ */
  /* 강사 상세 소개 모달 — 사진 · 강점 태그 · 자기어필 · 가능 시간        */
  /* ------------------------------------------------------------------ */
  function findBestTeacher(id) {
    if (!id) return null;
    const fromList = (bestTeachers || localBestTeachers()).find(t => String(t.id) === String(id));
    if (fromList) return fromList;
    const local = (state.teachers || []).find(t => String(t.id) === String(id));
    if (local) return bestModelFromTeacher(local);
    const seeded = (CFG.teachers || []).find(t => String(t.id) === String(id));
    if (seeded) return bestModelFromTeacher(seeded);
    /* 첫화면 명부에 아직 없는 대기 강사 — 신청서 명부에서 이름·가능 시간만이라도 채워 보여 줍니다. */
    const pooled = standbyPoolList().find(t => String(t.id) === String(id));
    return pooled ? bestModelFromTeacher(pooled) : null;
  }

  function teacherDetailHTML(t) {
    const nm = bestTeacherName(t);
    const detailBadge = teacherTypeLabel(t, true);
    const rateText = teacherRateTextHTML(t);
    const placeText = t.place ? (isEn() ? (t.place.en || t.place.ko) : (t.place.ko || t.place.en)) : '';
    const tags = strengthTags(t);
    const times = teacherTimesText(t);
    const appeal = bestTeacherAppeal(t);
    /* 한글 화면 — 한글 강점·자기소개 바로 아래에 영문 원문을 접어 둡니다. */
    const strengthsOrig = enOrigHtml(bestTeacherStrengths(t), bestTeacherStrengthsEn(t), 'td-orig');
    const appealOrig = enOrigHtml(appeal, bestTeacherAppealEn(t), 'td-orig');
    const initial = (nm || '?').slice(0, 1);
    const enName = isEn() ? '' : (t.name.en && t.name.en !== t.name.ko ? `<small>${esc(t.name.en)}</small>` : '');
    const photo = t.photo
      ? `<img src="${esc(t.photo)}" alt="${esc(nm)}" />`
      : `<span class="td-initials"><span>${esc(initial)}</span></span>`;
    return `
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <div class="td-head">
        <div class="td-photo">${photo}</div>
        <div class="td-id">
          <span class="td-type">${esc(detailBadge)}</span>
          <h2 class="td-name">${esc(nm)}${enName}</h2>
          ${placeText ? `<p class="td-place">📍 ${esc(placeText)}</p>` : ''}
          ${tags.length ? `<div class="td-tags">${tags.map(x => `<span class="td-tag">${esc(x)}</span>`).join('')}</div>` : ''}
          ${strengthsOrig}
        </div>
      </div>
      ${rateText ? `<div class="td-rate"><span>${L('수강료 (KST 기준 수업)', 'Tuition')}</span><b>${rateText}</b><em>${L('회당 · 계좌이체', 'per class · bank transfer')}</em></div>` : ''}
      <div class="td-body">
        <section class="td-sec">
          <h3>${L('자기어필', 'About this teacher')}</h3>
          <p class="td-appeal">${esc(appeal || L('경력과 수업 방식은 무료 레벨테스트에서 자세히 안내해 드립니다.', 'Experience and teaching style are covered in the free level test.'))}</p>
          ${appealOrig}
        </section>
        <section class="td-sec">
          <h3>🕒 ${L('가능 시간 (KST)', 'AVAILABLE TIMES (KST)')}</h3>
          ${times.length
            ? `<div class="td-times">${times.map(l => `<span>${esc(l)}</span>`).join('')}</div>`
            : `<p class="td-empty">${L('가능 시간은 확정 후 안내드립니다.', 'Times are confirmed with you first.')}</p>`}
          ${(t.busy && t.busy.length) ? `<p class="td-note">${L('이미 예약된 시간은 빼 두었습니다.', 'Already-booked slots are left out.')}</p>` : ''}
        </section>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-line" data-close>${L('닫기', 'Close')}</button>
        <button type="button" class="btn btn-primary" id="td-request">${L('이 선생님과 무료 레벨테스트 신청', 'Free level test with this teacher')}</button>
      </div>`;
  }

  /* opts.stack = true 이면 지금 열린 창(예: 레벨테스트 신청서)을 남긴 채 위에 겹쳐 엽니다.
     창을 닫으면 신청서가 그대로 남아 있어 이어 쓸 수 있습니다. */
  function openTeacherDetail(teacherId, opts = {}) {
    const t = findBestTeacher(teacherId);
    if (!t) return false;
    const root = openModal(teacherDetailHTML(t), { center: true, wide: true, cls: 'td-modal', stack: !!opts.stack });
    const req = $('#td-request', root);
    if (req) req.addEventListener('click', () => {
      closeModal();
      openLevelTest(t.id);
    });
    return true;
  }

  function renderCurriculum() {
    const grid = $('#curriculum-grid');
    if (!grid) return;
    grid.innerHTML = visibleSubjects().map(s => `
      <article class="card curr-card${s.korean ? ' curr-card-ko' : ''}">
        <span class="curr-emoji">${s.emoji}</span>
        <h3>${esc(bi(s, 'name'))}</h3>
        ${bi(s, 'target') ? `<span class="curr-target">${esc(bi(s, 'target'))}</span>` : ''}
        <p>${esc(bi(s, 'summary'))}</p>
        <ul>${(isEn() && s.pointsEn ? s.pointsEn : s.points).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      </article>`).join('');
  }

  function renderTeacherSwitch() {
    const el = $('#teacher-switch');
    if (!el) return;
    /* 학생에게 열어 둔 유형만 — 지금은 ‘필리핀 현지 원어민’ 하나입니다.
       (닫아 둔 유형이 다시 열리면 탭이 둘로 늘어납니다.) */
    const types = teacherTypesFor();
    if (!types.some(t => t.id === homeTeacher)) homeTeacher = (types[0] || teacherOf(homeTeacher)).id;
    const only = types.length === 1;
    el.classList.toggle('single', only);
    if (only) {
      const t = types[0];
      el.innerHTML = `<div class="tt-card on">
          <span class="tt-name">${t.emoji} ${esc(typeName(t))}</span>
          <span class="tt-rate">${L('회당', 'per class')} ${teacherRateLabelHTML(t)}</span>
        </div>`;
    } else {
      el.innerHTML = types.map(t => `
      <button type="button" class="${homeTeacher === t.id ? 'on' : ''}" data-teacher="${t.id}" role="tab" aria-selected="${homeTeacher === t.id}">
        <span class="tt-name">${t.emoji} ${esc(typeName(t))}</span>
        <span class="tt-rate">${L('회당', 'per class')} ${teacherRateLabelHTML(t)}</span>
      </button>`).join('');
      $$('#teacher-switch [data-teacher]').forEach(b => b.addEventListener('click', () => {
        homeTeacher = b.dataset.teacher;
        renderTeacherSwitch();
        renderPlans();
      }));
    }
    const note = $('#teacher-note');
    if (note) {
      const t = teacherOf(homeTeacher);
      note.innerHTML = `<b>${esc(typeName(t))}</b> — ${esc(bi(t, 'detail'))}`;
    }
  }

  function renderTermSwitch() {
    const el = $('#term-switch');
    if (!el) return;
    el.innerHTML = CFG.termOptions.map(t => `
      <button type="button" class="${homeTerm === t.months ? 'on' : ''}" data-term="${t.months}">
        ${termLabel(t)}${t.discount ? `<span class="term-badge">${Math.round(t.discount * 100)}% ${L('할인', 'off')}</span>` : ''}
      </button>`).join('');
    $$('#term-switch [data-term]').forEach(b => b.addEventListener('click', () => {
      homeTerm = Number(b.dataset.term);
      renderTermSwitch();
      renderPlans();
    }));
  }


  function renderPlans() {
    const grid = $('#plan-grid');
    if (!grid) return;
    const TT = teacherOf(homeTeacher);
    grid.innerHTML = LENGTHS.map(Ln => {
      const per = rateFor(Ln.minutes, TT.id);
      const freqOf = (w) => {
        const sessions = w * CFG.rules.monthlyWeeks * homeTerm;
        return isEn()
          ? { main: `${w}×/week`, sub: `${sessions} classes` }
          : { main: `주 ${w}회`, sub: `${sessions}회` };
      };
      return `
      <article class="plan-card ${Ln.minutes === CFG.rules.lessonMinutes ? 'popular' : ''}">
        ${Ln.minutes === CFG.rules.lessonMinutes ? `<span class="plan-badge">${L('가장 많이 듣는 수업', 'Most popular')}</span>` : ''}
        <span class="p-emoji">${Ln.minutes === 30 ? '⏱️' : '🕰️'}</span>
        <h3>${esc(lengthLabel(Ln))} ${L('수업', 'class')}</h3>
        <div class="p-target">${esc(bi(Ln, 'note'))}</div>
        <div class="p-rate">${L('회당', 'per class')} ${rateHTML(Ln.minutes, TT.id)} <small>· ${esc(bi(TT, 'short'))}</small></div>
        <p class="p-sum">${L('수업 분야는 일상회화 · 독해 · 파닉스 · 기타 중에서 고르시면 됩니다.', 'Choose your subject: Korean — Hangul basics, conversation, or grammar & reading.')}</p>
        <div class="p-price-list">
          ${CFG.weeklyOptions.map(w => {
            const total = priceFor(w, homeTerm, Ln.minutes, TT.id);
            const perMonth = Math.round((total / homeTerm) / 100) * 100;
            const fq = freqOf(w);
            return `
            <button type="button" class="p-price-row" data-apply-weekly="${w}" data-apply-months="${homeTerm}" data-apply-minutes="${Ln.minutes}" data-apply-teacher="${TT.id}" title="${L('이 조건으로 신청하기', 'Apply with these options')}">
              <span class="freq"><b>${fq.main}</b><span class="freq-sub">${fq.sub}${homeTerm === 1 ? '' : isEn() ? ` · ${won(perMonth)}/mo` : ` · 월 ${won(perMonth)}`}</span></span>
              <span class="amt">${won(total)}<small> / ${isEn() ? `${homeTerm} mo` : `${homeTerm}개월`}</small></span>
            </button>`;
          }).join('')}
        </div>
        <button type="button" class="btn btn-line btn-block" data-apply-weekly="2" data-apply-months="${homeTerm}" data-apply-minutes="${Ln.minutes}" data-apply-teacher="${TT.id}">${esc(lengthLabel(Ln))} ${L('로 신청', 'plan')}</button>
      </article>`;
    }).join('');

    $$('[data-apply-weekly]').forEach(b => b.addEventListener('click', () => {
      applyState.minutes = Number(b.dataset.applyMinutes) || CFG.rules.lessonMinutes;
      applyState.weekly = Number(b.dataset.applyWeekly) || 2;
      applyState.months = Number(b.dataset.applyMonths) || 1;
      applyState.teacherType = b.dataset.applyTeacher || CFG.defaultTeacherType;
      applyState.startDate = '';
      applyState.startAuto = true;
      applyState.step = 1;
      applyState.student = {};
      applyState.fromTest = null;
      location.hash = '#/apply';
    }));
  }

  /* ------------------------------------------------------------------ */
  /* 수강 신청                                                           */
  /* ------------------------------------------------------------------ */
  function renderApply() {
    const view = $('#view-apply');
    /* 강사 준비 중 트랙 판단을 위해 대기 강사 명부를 미리 받아 둡니다. */
    if (liveOn() && !standbyPoolBusy) refreshStandbyPool(standbyPool === null);
    if (applyState.step === 4 || applyState.done) {
      view.innerHTML = renderApplyDone();
      return;
    }
    /* 화면 언어에 맞지 않는 분야는 남기지 않습니다 — 국문은 영어 분야만, 영문은 한국어 분야만. */
    const visSubjectIds = visibleSubjects().map(s => s.id);
    if (applyState.subjectIds.some(id => visSubjectIds.indexOf(id) < 0)) {
      applyState.subjectIds = applyState.subjectIds.filter(id => visSubjectIds.indexOf(id) >= 0);
      if (!applyState.subjectIds.length) applyState.subjectIds = [defaultApplySubject()];
      applyState.subjectId = applyState.subjectIds[0] || '';
      if (applyState.teacherType && !teacherTypesFor(applyState.subjectIds).some(t => t.id === applyState.teacherType)) {
        applyState.teacherType = teacherTypesFor(applyState.subjectIds)[0].id;
      }
    }
    const types = teacherTypesFor(applyState.subjectIds);
    if (!types.some(t => t.id === applyState.teacherType)) applyState.teacherType = types[0].id;
    const subjectName = applySubjectText();
    const pr = applyProrate();
    const monthlyBase = applyMonthlyBase();
    const nextFee = prMonthly(monthlyBase, applyState.months);
    const basePrice = applyBasePrice();
    const total = applyTotal();
    const ownDiscount = applyOwnDiscount();
    const discount = applyDiscount();
    const credits = creditsFor(applyState.weekly, applyState.months);
    const firstCredits = pr ? pr.count : applyState.weekly * CFG.rules.monthlyWeeks;
    /* 마지막 주 합산 결제(①) — 이번 결제에 다음 달 1개월이 포함됩니다. 장기할인이면 그 다음 달도 할인 개월. */
    const bundleOn = !!(pr && pr.bundle);
    const bundleFee = prBundleFee(pr, applyState.months);
    const laterMonths = Math.max(0, nextFee.fullMonths - (bundleOn ? 1 : 0));
    const nextPayDate = prNextPayDate(pr);
    const totalFullMonths = Math.max(0, applyState.months - 1) + (bundleOn && applyState.months === 1 ? 1 : 0);
    const totalCredits = pr ? pr.count + applyState.weekly * CFG.rules.monthlyWeeks * totalFullMonths : credits;
    const coupons = applyCoupons();
    const nextValue = nextFee.fullMonths
      ? L(`매월 ${won(nextFee.fee)} × ${nextFee.fullMonths}개월 (장기할인 ${nextFee.pct}%)`, `monthly ${won(nextFee.fee)} × ${nextFee.fullMonths} mo (term discount ${nextFee.pct}%)`)
      : L(`매월 ${won(nextFee.fee)}`, `monthly ${won(nextFee.fee)}`);
    const laterValue = laterMonths
      ? L(`매월 ${won(nextFee.fee)} × ${laterMonths}개월 (장기할인 ${nextFee.pct}%)`, `monthly ${won(nextFee.fee)} × ${laterMonths} mo (term discount ${nextFee.pct}%)`)
      : L(`매월 ${won(nextFee.fee)}`, `monthly ${won(nextFee.fee)}`);
    const nextNote = !pr ? ''
      : bundleOn
        ? L(`지금은 ${pr.month}월 남은 수업과 ${pr.nextMonth}월 정규 수업을 합산한 ${won(basePrice)}을 입금하고, 다음 결제일 ${nextPayDate}부터 ${laterMonths ? `${laterMonths}개월은 매월 1일에 ${won(nextFee.fee)}씩` : `매월 1일에 ${won(nextFee.fee)}을`} 냅니다${nextFee.pct ? ` (장기할인 ${nextFee.pct}%)` : ''}.`,
          `Pay ${won(basePrice)} now — ${prMonthText(pr.month)}'s remaining classes plus ${prMonthText(pr.nextMonth)}. From the next payment date ${nextPayDate}, ${laterMonths ? `${won(nextFee.fee)} on the 1st for ${laterMonths} month${laterMonths > 1 ? 's' : ''}` : `${won(nextFee.fee)} on the 1st each month`}${nextFee.pct ? ` (term discount ${nextFee.pct}%)` : ''}.`)
        : nextFee.fullMonths
          ? L(`지금은 첫 달 일할 금액만 입금하고, 다음 달(${pr.nextMonth}월) 1일부터 ${nextFee.fullMonths}개월은 매월 1일에 ${won(nextFee.fee)}씩 냅니다 (장기할인 ${nextFee.pct}%).`, `Pay the prorated first month now; from the 1st of next month, ${won(nextFee.fee)} on the 1st for ${nextFee.fullMonths} months (term discount ${nextFee.pct}%).`)
          : L(`지금은 첫 달 일할 금액만 입금하고, 다음 달(${pr.nextMonth}월) 1일부터 매월 1일에 ${won(nextFee.fee)}을 냅니다.`, `Pay the prorated first month now; from the 1st of next month, ${won(nextFee.fee)} on the 1st of each month.`);

    view.innerHTML = `
      <div class="page">
        <div class="wrap">
          <div class="breadcrumb"><a href="#/home">${L('홈', 'Home')}</a> · ${L('수강 신청', 'Enrolment')}</div>
          ${applyState.fromTest ? ptFromTestBox() : ''}
          <div class="page-head">
            <div>
              <h1>${L('수강 신청', 'Enrolment')}</h1>
              <p>${L('수업 분야와 시간(30분·50분), 희망 시간 1·2·3순위를 적어 주세요. 계좌이체 후 입금이 확인되면 확정된 시간으로 수업권이 활성화됩니다.',
                'Choose your subject and class length (30 or 50 minutes) and give up to three preferred times. After your bank transfer is confirmed, your class credits start with the time we confirm.')}</p>
            </div>
            <div class="tag-row">
              <span class="badge badge-mint">${L('무료 레벨테스트 가능', 'Free level test available')}</span>
              <span class="badge badge-gray">${L('계좌이체 접수', 'Bank transfer')}</span>
            </div>
          </div>

          <div class="stepper">
            ${stepPill(1, L('수업 선택', 'Choose class'))}<span class="step-line"></span>
            ${stepPill(2, L('수강생 정보 · 희망시간', 'Your details & times'))}<span class="step-line"></span>
            ${stepPill(3, L('입금 안내', 'Payment'))}
          </div>

          <div class="apply-grid">
            <div class="apply-main" id="apply-main"></div>
            <aside class="apply-aside">
              <div class="panel summary-box">
                <h3>${L('신청 요약', 'Summary')}</h3>
                <div class="sum-row"><span>${L('수업 분야', 'Subject')}</span><span><b>${esc(subjectName)}</b></span></div>
                <div class="sum-row"><span>${L('강사 유형', 'Teacher')}</span><span><b>${esc(typeName(teacherOf(applyState.teacherType)))}</b></span></div>
                <div class="sum-row"><span>${L('수업', 'Class')}</span><span>${isEn() ? `${applyState.minutes} min · ${applyState.weekly}×/week` : `${applyState.minutes}분 · 주 ${applyState.weekly}회`}</span></div>
                <div class="sum-row"><span>${L('첫 수업 시작일', 'First class')}</span><span><b>${pr ? esc(prDateText(pr.start, true)) : L('2단계에서 입력', 'entered in step 2')}</b></span></div>
                <div class="sum-row"><span>${L('회당 단가', 'Per class')}</span><span>${rateHTML(applyState.minutes, applyState.teacherType)}${pr ? ` × ${pr.count}${L('회', ' classes')}` : ''}</span></div>
                <div class="sum-row"><span>${L('기간', 'Term')}</span><span>${termLabel(CFG.termOptions.find(t => t.months === applyState.months) || CFG.termOptions[0])} ${discountPct(applyState.months) ? `(${discountPct(applyState.months)}% ${L('할인', 'off')})` : ''}</span></div>
                ${pr
                  ? `<div class="sum-row"><span>${L(`첫 달 일할 계산(${pr.count}회)`, `First month prorated (${pr.count} classes)`)}</span><span><b>${won(pr.amount)}</b></span></div>
                     ${bundleOn ? `<div class="sum-row"><span>${L(`+ ${pr.nextMonth}월 정규 수업 (주 ${pr.weekly}회)`, `+ ${prMonthText(pr.nextMonth)} regular (${pr.weekly}×/week)`)} <small>${L('마지막 주 시작 합산 결제', 'last-week bundle')}</small></span><span><b>${won(bundleFee)}</b></span></div>` : ''}
                     ${pr.canChoose
                       ? `<div class="sum-row"><span>${L('다음 결제일', 'Next payment date')}</span><span><b>${esc(nextPayDate)}</b> · ${esc(laterMonths ? laterValue : nextValue)}</span></div>`
                       : `<div class="sum-row"><span>${L('다음 달 1일부터', 'From the 1st')}</span><span>${esc(nextValue)}</span></div>`}`
                  : `<div class="sum-row"><span>${L('월 수강료 (매월 1일)', 'Monthly fee (1st)')}</span><span><b>${esc(nextFee.pct ? L(`매월 ${won(nextFee.fee)} × ${applyState.months}개월 (장기할인 ${nextFee.pct}%)`, `monthly ${won(nextFee.fee)} × ${applyState.months} mo (term discount ${nextFee.pct}%)`) : L(`매월 ${won(nextFee.fee)}`, `monthly ${won(nextFee.fee)}`))}</b></span></div>`}
                <div class="sum-row"><span>${L('수업권', 'Credits')}</span><span>${pr
                  ? (applyState.months > 1 || pr.bundle
                    ? L(`첫 달 ${pr.count}회 + 다음 ${totalFullMonths}개월 × ${applyState.weekly * CFG.rules.monthlyWeeks}회 (총 ${totalCredits}회)`, `First month ${pr.count} + next ${totalFullMonths} mo × ${applyState.weekly * CFG.rules.monthlyWeeks} classes (total ${totalCredits})`)
                    : L(`첫 달 ${pr.count}회 · 다음 달부터 매월 ${applyState.weekly * CFG.rules.monthlyWeeks}회`, `First month ${pr.count} · then ${applyState.weekly * CFG.rules.monthlyWeeks} classes a month`))
                  : L(`총 ${credits}회 (매월 이용)`, `Total ${credits} classes (used monthly)`)}</span></div>
                <div class="sum-row"><span>${L('희망 시간', 'Preferred times')}</span><span>${prefRows(applyState.prefs).length ? prefRows(applyState.prefs).map(p => (isEn() ? `#${p.rank} ${weekdayLabel(p.weekday)} ${fmtTime(p.time)}` : `${p.rank}순위 ${weekdayLabel(p.weekday)} ${fmtTime(p.time)}`)).join(' · ') : L('2단계에서 입력', 'entered in step 2')}</span></div>
                ${discount ? `<div class="sum-row"><span>${L(pr ? (pr.canChoose ? '수강료 (이번 결제)' : `수강료 (첫 달 일할 계산 ${pr.count}회)`) : '수강료', pr ? (pr.canChoose ? 'Tuition (due now)' : `Tuition (first month, ${pr.count} classes)`) : 'Tuition')}</span><span>${won(basePrice)}</span></div>` : ''}
                ${ownDiscount ? `<div class="sum-row coupon-row"><span>${L('보유 쿠폰 할인', 'My coupon')}</span><span>-${won(ownDiscount)}</span></div>` : ''}
                <div class="sum-row total"><span>${discount ? L(pr ? (pr.canChoose ? '최종 결제 예정 금액' : '최종 결제 예정 금액 (첫 달)') : '최종 결제 예정 금액', pr ? (pr.canChoose ? 'Final amount' : 'Final amount (first month)') : 'Final amount') : (pr ? L(pr.canChoose ? '결제 금액' : '결제 금액 (첫 달)', pr.canChoose ? 'Total' : 'Total (first month)') : L('결제 금액', 'Total'))}</span><span>${won(total)}</span></div>
                ${pr && pr.capped ? `<p class="pr-cap-note">${L(`남은 수업 ${pr.count}회로 계산한 ${won(pr.raw)}이 1개월 수강료(${won(pr.monthly)})를 넘어 1개월 수강료로 계산했습니다.`, `The ${pr.count} classes come to ${won(pr.raw)}, above the one-month fee, so the one-month fee applies.`)}</p>` : ''}
                <p class="pr-policy-note">${L(`매월 1일 결제·갱신합니다. ${pr ? nextNote : '수업 요일(희망 시간 1순위)을 고르면 첫 달 일할 금액이 계산됩니다.'}`, `Billed and renewed on the 1st of each month. ${pr ? nextNote : 'Pick your first preferred day to see the prorated first month.'}`)}</p>
                ${coupons.length ? `<label class="check-line coupon-check"><input type="checkbox" id="apply-coupon" ${applyState.useCoupon ? 'checked' : ''} /><span><b>${L('보유 쿠폰 사용', 'Use my coupon')}</b> — ${coupons.length}${L('장', ' coupon(s)')} · ${won(coupons.reduce((n, c) => n + Number(c.amount || 0), 0))} ${L('할인', 'off')}</span></label>` : ''}
                <p class="sum-note">${esc(isEn() ? CFG.notes.priceEn : CFG.notes.price)}<br />${esc(isEn() ? CFG.notes.paymentEn : CFG.notes.payment)}</p>
              </div>
            </aside>
          </div>
        </div>
      </div>`;

    renderApplyStep();
    wirePrChoice(applyState, renderApply, '#view-apply');
    const cp = $('#apply-coupon');
    if (cp) cp.addEventListener('change', () => { applyState.useCoupon = cp.checked; afterCouponChange(); });
  }

  function stepPill(n, label) {
    const cls = applyState.step === n ? 'on' : applyState.step > n ? 'done' : '';
    return `<div class="step-pill ${cls}"><span class="n">${applyState.step > n ? '✓' : n}</span>${label}</div>`;
  }

  function renderApplyStep() {
    const main = $('#apply-main');
    if (!main) return;
    if (applyState.step === 1) {
      const types = teacherTypesFor(applyState.subjectIds);
      /* 강사가 0명인 트랙은 '준비 중'으로 비활성 — 열려 있는 트랙을 먼저 보여 줍니다. */
      const openTypes = types.filter(t => !trackClosed(t.id, applyState.subjectIds));
      const allClosed = types.length > 0 && openTypes.length === 0;
      if (openTypes.length && !openTypes.some(t => t.id === applyState.teacherType)) applyState.teacherType = openTypes[0].id;
      if (!types.some(t => t.id === applyState.teacherType)) applyState.teacherType = (openTypes[0] || types[0]).id;
      const pickedEtc = applyState.subjectIds.indexOf('etc') >= 0;
      /* 인터뷰 후 수강신청에서 왔으면 분야와 강사 유형은 테스트 때 정한 값으로 확정입니다. */
      const ft = applyState.fromTest;
      const prStep = applyProrate();
      main.innerHTML = `
        ${allClosed ? `<div class="panel panel-pad">${trackClosedBox()}</div>` : ''}
        <div class="panel panel-pad">
          <h2 style="font-size:17px;margin-bottom:4px">1. ${L('수업 분야', 'Subject')} <span class="req">*</span>${ft ? ` <span class="badge badge-mint">${L('테스트 때 정한 분야 · 확정', 'from your test · confirmed')}</span>` : ''}</h2>
          <p style="font-size:13px;color:var(--muted);margin-bottom:14px">${ft
            ? L('테스트 때 정한 분야로 신청됩니다. 분야를 바꾸시려면 1:1 카톡으로 알려 주세요.', 'Your application goes in with the subject set at your test. To change it, message us on KakaoTalk.')
            : L('여러 분야를 함께 고르셔도 됩니다. (한 개 이상)', 'You can pick more than one subject — choose at least one.')}</p>
          <div class="choose-plans">
            ${visibleSubjects().map(s => `
              <div class="choose-plan ${applyState.subjectIds.indexOf(s.id) >= 0 ? 'on' : ''}" data-pick-subject="${s.id}" role="checkbox" aria-checked="${applyState.subjectIds.indexOf(s.id) >= 0 ? 'true' : 'false'}" tabindex="0"${ft ? ' aria-disabled="true"' : ''}>
                <span class="cp-emoji">${s.emoji}</span>
                <div>
                  <strong>${esc(bi(s, 'name'))}${s.korean ? `<span class="badge badge-mint" style="margin-left:6px">${L('한국어', 'Korean')}</span>` : ''}${ft && applyState.subjectIds.indexOf(s.id) >= 0 ? `<span class="badge badge-teal" style="margin-left:6px">${L('확정', 'confirmed')}</span>` : ''}</strong>
                  ${bi(s, 'target') ? `<div class="cp-target">${esc(bi(s, 'target'))}</div>` : ''}
                  <div class="cp-sum">${esc(bi(s, 'summary'))}</div>
                </div>
                <span class="cp-radio"></span>
              </div>`).join('')}
          </div>
          ${pickedEtc ? `
            <div class="field" style="margin-top:14px">
              <label>${esc(L('수업 분야 직접 작성', 'Subject (write your own)'))} <span class="req">*</span></label>
              <input id="f-subject-custom" type="text" placeholder="${L('예) 비즈니스 이메일, 내신 서술형 대비', 'e.g. business email, K-drama conversation')}" value="${esc(applyState.subjectCustom || '')}" />
            </div>` : ''}
          <p class="note-line" style="margin-top:12px">${L('선택한 분야', 'Selected')}: <b>${esc(applySubjectText() || L('아직 없음', 'none yet'))}</b></p>
        </div>
        <div class="panel panel-pad">
          <h2 style="font-size:17px;margin-bottom:4px">2. ${L('강사 유형', 'Teacher')} <span class="req">*</span>${ft ? ` <span class="badge badge-teal">${L('테스트 강사', 'your test teacher')}</span>` : ''}</h2>
          <p style="font-size:13px;color:var(--muted);margin-bottom:14px">${L('강사 유형에 따라 회당 단가가 다릅니다. 수업 내용·교재는 같습니다.', 'The rate per class depends on the teacher type. Class content and materials are the same.')}</p>
          ${isKoreanSubject(applyState.subjectIds) ? `<p class="note-line" style="margin-bottom:12px">🇰🇷 ${esc(isEn() ? CFG.notes.koreanClassEn : CFG.notes.koreanClass)}</p>` : ''}
          <div class="opt-row">
            ${types.map(t => {
              const closed = trackClosed(t.id, applyState.subjectIds);
              /* 인터뷰 후 수강신청에서 왔으면 테스트를 본 선생님 이름을 보여 줍니다(로컬 샘플 이름 대신). */
              const testedName = (applyState.fromTest && applyState.fromTest.teacherName && applyState.teacherType === t.id) ? applyState.fromTest.teacherName : '';
              const seeName = testedName || (teacherPicker(t.id) ? (isEn() ? teacherPicker(t.id).name.en : teacherPicker(t.id).name.ko) : '');
              return `
              <button type="button" class="opt ${applyState.teacherType === t.id ? 'on' : ''}${closed ? ' off' : ''}" data-pick-teacher="${t.id}" ${closed ? 'aria-disabled="true"' : ''}${ft ? ' aria-disabled="true"' : ''}>
                <strong>${t.emoji} ${esc(typeName(t))}</strong><span>${esc(bi(t, 'summary'))}</span>
                <span class="opt-sub">${L('회당', 'Per class')} 30 ${L('분', 'min')} ${rateHTML(30, t.id)} · 50 ${L('분', 'min')} ${rateHTML(50, t.id)}</span>
                ${closed
                  ? `<span class="opt-sub opt-closed">⏳ ${L('강사 준비 중', 'Teacher being prepared')}</span>`
                  : (seeName ? `<span class="opt-sub" style="color:var(--muted);font-weight:700">${L('담당', 'Teacher')} ${esc(seeName)}${testedName ? '' : ` ${L('강사', '')}`}</span>` : '')}
              </button>`;
            }).join('')}
          </div>
        </div>
        <div class="panel panel-pad">
          <h2 style="font-size:17px;margin-bottom:14px">3. ${L('수업 종류 (30분 · 50분)', 'Class length (30 · 50 min)')}</h2>
          <div class="opt-row">
            ${LENGTHS.map(Ln => `
              <button type="button" class="opt ${applyState.minutes === Ln.minutes ? 'on' : ''}" data-pick-minutes="${Ln.minutes}">
                <strong>${esc(lengthLabel(Ln))}</strong><span>${esc(bi(Ln, 'note'))}</span>
                <span class="opt-sub">${L('회당', 'Per class')} ${rateHTML(Ln.minutes, applyState.teacherType)} · ${L('매월 1일', 'on the 1st')} ${won(prMonthly(priceFor(applyState.weekly, 1, Ln.minutes, applyState.teacherType), applyState.months).fee)}</span>
              </button>`).join('')}
          </div>
        </div>
        <div class="panel panel-pad">
          <h2 style="font-size:17px;margin-bottom:14px">4. ${L('주 수업 횟수 (주 1~7회)', 'Classes per week (1–7)')}</h2>
          <div class="opt-row opt-row-weekly">
            ${CFG.weeklyOptions.map(w => `
              <button type="button" class="opt ${applyState.weekly === w ? 'on' : ''}" data-pick-weekly="${w}">
                <strong>${L(`주 ${w}회`, `${w}× a week`)}</strong><span>${L(`월 ${w * CFG.rules.monthlyWeeks}회`, `${w * CFG.rules.monthlyWeeks} classes a month`)}</span>
                <span class="opt-sub">${L('매월 1일', 'on the 1st')} ${won(prMonthly(priceFor(w, 1, applyState.minutes, applyState.teacherType), applyState.months).fee)}${discountPct(applyState.months) ? ` (${discountPct(applyState.months)}% ${L('할인', 'off')})` : ''}</span>
              </button>`).join('')}
          </div>
        </div>
        <div class="panel panel-pad">
          <h2 style="font-size:17px;margin-bottom:14px">5. ${L('수강 기간', 'Term')}</h2>
          <div class="opt-row">
            ${CFG.termOptions.map(t => `
              <button type="button" class="opt ${applyState.months === t.months ? 'on' : ''}" data-pick-months="${t.months}">
                <strong>${termLabel(t)}</strong><span>${L('총', 'Total')} ${creditsFor(applyState.weekly, t.months)}${L('회', ' classes')}</span>
                ${t.discount
                  ? `<span class="opt-sub">${Math.round(t.discount * 100)}% ${L('할인', 'off')} · ${L('매월', 'each month')} ${won(prMonthly(priceFor(applyState.weekly, 1, applyState.minutes, applyState.teacherType), t.months).fee)} (${L('다음 달 1일부터', 'from the 1st of next month')})</span>`
                  : `<span class="opt-sub" style="color:#98a3b8">${L('할인 없음', 'no discount')} · ${L('매월', 'each month')} ${won(priceFor(applyState.weekly, 1, applyState.minutes, applyState.teacherType))}</span>`}
              </button>`).join('')}
          </div>
          <p class="note-line">${esc(isEn() ? CFG.notes.priceEn : CFG.notes.price)} ${L(` 수업은 <b>${applyState.minutes}분</b>이며, 희망 시간 1·2·3순위 중 확정된 요일·시간에 고정 수업이 잡히고 나머지 횟수는 내 강의실에서 예약합니다. 매월 1일 결제·갱신하며, 첫 달은 시작일부터 그 달 말일까지 남은 실제 수업 횟수만큼 일할 계산합니다. 3·6개월 장기할인은 첫 달 일할과 섞지 않고 다음 달 1일부터 남은 개월의 월 수강료에만 적용합니다.`,
            ` <br />Your class is <b>${applyState.minutes} minutes</b>. A regular class is fixed at the day and time we confirm from your three choices; you book the remaining classes in My Classroom. Tuition is billed and renewed on the 1st of each month; the first month is prorated by the remaining classes. A 3- or 6-month term discount is separate from the prorated first month and applies to the monthly fee from the 1st of the next month.`)}</p>
        </div>
        ${prStep ? `<div class="panel panel-pad"><h2 style="font-size:17px;margin-bottom:14px">6. ${L('첫 수업 시작일 · 첫 달 일할 계산', 'First class start date · prorated first month')}</h2>${applyProrateHTML(prStep)}</div>` : ''}
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button class="btn btn-primary btn-lg" id="apply-next1" ${allClosed || trackClosed(applyState.teacherType, applyState.subjectIds) ? 'disabled' : ''}>${L('다음 · 수강생 정보', 'Next · your details')} <span aria-hidden="true">→</span></button>
        </div>`;

      const grabCustom = () => { const el = $('#f-subject-custom'); if (el) applyState.subjectCustom = el.value.trim(); };
      /* 분야는 여러 개를 고를 수 있습니다. 다시 누르면 빠집니다. */
      const toggleSubject = id => {
        grabCustom();
        const i = applyState.subjectIds.indexOf(id);
        if (i >= 0) applyState.subjectIds.splice(i, 1);
        else applyState.subjectIds.push(id);
        applyState.subjectIds = visibleSubjects().map(s => s.id).filter(x => applyState.subjectIds.indexOf(x) >= 0);
        applyState.subjectId = applyState.subjectIds[0] || '';
        const list = teacherTypesFor(applyState.subjectIds);
        if (!list.some(t => t.id === applyState.teacherType)) applyState.teacherType = list[0].id;
        renderApply();
      };
      $$('[data-pick-subject]').forEach(el => el.addEventListener('click', () => {
        if (applyState.fromTest) { toast(L('분야는 테스트 때 정한 값으로 확정되어 있습니다. 바꾸시려면 1:1 카톡으로 알려 주세요.', 'Your subject is fixed from your test. To change it, message us on KakaoTalk.'), 'err'); return; }
        toggleSubject(el.dataset.pickSubject);
      }));
      $$('[data-pick-subject]').forEach(el => el.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (!applyState.fromTest) toggleSubject(el.dataset.pickSubject); }
      }));
      $$('[data-pick-teacher]').forEach(el => el.addEventListener('click', () => {
        grabCustom();
        if (applyState.fromTest) { toast(L('선생님은 테스트를 본 선생님으로 확정되어 있습니다. 바꾸시려면 1:1 카톡으로 알려 주세요.', 'Your teacher is the one who tested you. To change it, message us on KakaoTalk.'), 'err'); return; }
        if (trackClosed(el.dataset.pickTeacher, applyState.subjectIds)) {
          toast(L('현재 이 수업은 강사 준비 중입니다. 1:1 카카오톡 채널로 문의해 주세요.', 'A teacher for this class is being prepared — please message us on KakaoTalk 1:1 chat.'), 'err');
          return;
        }
        applyState.teacherType = el.dataset.pickTeacher;
        renderApply();
      }));
      $$('[data-pick-minutes]').forEach(el => el.addEventListener('click', () => {
        grabCustom();
        applyState.minutes = Number(el.dataset.pickMinutes);
        renderApply();
      }));
      $$('[data-pick-weekly]').forEach(el => el.addEventListener('click', () => {
        grabCustom();
        /* 레벨테스트에서 확정된 요일이 있으면 주 횟수는 그 요일 수로 고정(첫 달 일할 계산과 맞춥니다). */
        if (ft && ft.fixed && ft.fixed.days && CFG.weeklyOptions.indexOf(ft.fixed.days.length) >= 0) {
          toast(L('확정된 수업 요일 수만큼 주 수업 횟수가 정해져 있습니다.', 'Your weekly count is fixed to your confirmed class days.'), 'err');
          return;
        }
        applyState.weekly = Number(el.dataset.pickWeekly);
        renderApply();
      }));
      $$('[data-pick-months]').forEach(el => el.addEventListener('click', () => {
        grabCustom();
        applyState.months = Number(el.dataset.pickMonths);
        renderApply();
      }));
      bindApplyStart();
      $('#apply-next1').addEventListener('click', () => {
        grabCustom();
        if (trackClosed(applyState.teacherType, applyState.subjectIds)) {
          toast(L('현재 이 수업은 강사 준비 중입니다. 1:1 카카오톡 채널로 문의해 주세요.', 'A teacher for this class is being prepared — please message us on KakaoTalk 1:1 chat.'), 'err');
          return;
        }
        if (!applyState.subjectIds.length) {
          toast(L('수업 분야를 하나 이상 골라 주세요.', 'Please choose at least one subject.'), 'err');
          return;
        }
        if (applyState.subjectIds.indexOf('etc') >= 0 && applyState.subjectCustom.length < 2) {
          const f = $('#f-subject-custom')?.closest('.field');
          if (f) f.classList.add('err');
          toast(L('기타 분야에 수업 내용을 적어 주세요.', 'Please describe the subject you want.'), 'err');
          return;
        }
        applyState.step = 2;
        renderApply();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    if (applyState.step === 2) {
      const s = applyState.student;
      const pr2 = applyProrate();
      main.innerHTML = `
        ${changePolicyBox(L('수업 하루 전(24시간 전)까지는 ‘수업 예약’에서 강사 가능 시간표를 보고 다른 요일·시간을 클릭하면 바로 변경됩니다.',
          'You can change your class up to 24 hours before it starts: in My Classroom, open the schedule, check the teacher’s available times and click another day and time.'))}
        <div class="panel panel-pad">
          <h2 style="font-size:17px;margin-bottom:4px">${L('수강생 정보', 'Your details')}</h2>
          <p style="font-size:13px;color:var(--muted);margin-bottom:16px">${L('수업에 필요한 정보만 받습니다. 입금자명이 수강생과 다르면 꼭 적어 주세요.', 'We only ask what the classes need. If the bank transfer comes from a different name, please write it here.')}</p>
          <div class="form-grid">
            <div class="field"><label>${L('수강생 이름', 'Student name')} <span class="req">*</span></label><input id="f-name" type="text" placeholder="${L('예) 김민준', 'e.g. Maria Santos')}" value="${esc(s.name || '')}" /></div>
            <div class="field"><label>${L('연락처', 'Phone')} <span class="req">*</span></label><input id="f-phone" type="tel" placeholder="010-0000-0000" value="${esc(s.phone || '')}" /></div>
            <div class="field"><label>${L('이메일 (수업 리뷰·학습자료 받기)', 'Email (for class reviews and materials)')}</label><input id="f-email" type="email" inputmode="email" autocomplete="email" placeholder="${L('예) minjun@example.com', 'e.g. minjun@example.com')}" value="${esc(s.email || '')}" /><span class="hint">${L('비워 두셔도 됩니다. 적어 두시면 수업 리뷰와 학습자료·교재를 메일로도 받으실 수 있어요.', 'Optional. With an email you also receive class reviews and materials by mail.')}</span></div>
            <div class="field"><label for="f-age">${L('학생 나이 · 학년', 'Student’s age · grade')} <span class="req">*</span></label>
              <div class="lt-agechips" role="group" aria-label="${L('나이 빠른 선택', 'Quick pick age group')}">
                ${[['유아', 'Preschool'], ['초등', 'Elementary'], ['중·고등', 'Middle·High'], ['성인', 'Adult']].map(([k, e]) => { const lab = L(k, e); return `<button type="button" class="lt-agechip" data-f-age-chip="${esc(lab)}">${esc(lab)}</button>`; }).join('')}
              </div>
              <input id="f-age" type="text" placeholder="${L('예) 초등 5학년 / 18세 / 성인', 'e.g. Grade 5 / 18 / adult')}" value="${esc(s.age || '')}" />
              <span class="hint">${L('담당 선생님이 수업을 준비하는 데 꼭 필요해요. 위 칩을 누르거나 학년·나이 중 편한 것만 적어 주세요.', 'Your teacher needs this to prepare the lesson. Tap a chip above, or write a grade or an age.')}</span>
            </div>
            <div class="field"><label>${L('입금자명', 'Sender name on transfer')} <span class="req">*</span></label><input id="f-payer" type="text" placeholder="${L('계좌이체에 표시될 이름', 'Name shown on the transfer')}" value="${esc(s.payerName || '')}" /></div>
            <div class="field"><label>${L('현재 레벨 (아시는 경우)', 'Current level (if you know)')}</label>
              <select id="f-level">
                ${[['잘 모르겠음', 'Not sure'], ['파닉스 입문', 'Phonics — beginner'], ['파닉스 중급', 'Phonics — intermediate'], ['초급', 'Beginner'], ['중급', 'Intermediate'], ['고급', 'Advanced']].map(([ko, en]) => `<option value="${ko}" ${(s.level || '잘 모르겠음') === ko ? 'selected' : ''}>${L(ko, en)}</option>`).join('')}
              </select>
            </div>
            <div class="field"><label>${L('수업 목표', 'Your goal')}</label><input id="f-goal" type="text" placeholder="${L('예) 영작 문장 늘리기, 여행 회화', 'e.g. read Hangul menus, speak at work')}" value="${esc(s.goal || '')}" /></div>
            <div class="field full"><label>${L('남기실 말', 'Anything else')}</label><textarea id="f-note" placeholder="${L('아이 성향, 학교 시험 일정, 궁금한 점을 적어 주세요.', 'Anything we should know — schedule, learning style, questions.')}">${esc(s.note || '')}</textarea></div>
            <div class="field full">
              <label class="check-line" style="font-weight:600">
                <input type="checkbox" id="f-agree" ${applyState.agreed ? 'checked' : ''} />
                <span>${L('개인정보 수집·이용에 동의합니다. (이름·연락처·학년, 상담 및 수업 운영 목적, 수강 종료 후 5년 보관)', 'I agree to the collection and use of my details (name, phone, age — for consultation and running the classes, kept 5 years after the course ends).')} <button type="button" class="linklike" data-policy="privacy" style="color:var(--brand-d);text-decoration:underline">${L('내용 보기', 'Read')}</button></span>
              </label>
            </div>
            <div class="field full">
              <label class="check-line strong-check">
                <input type="checkbox" id="f-agree-change" ${applyState.agreedChange ? 'checked' : ''} />
                <span>${L('<b>당일 취소는 불가(환불 불가)</b>함을 확인했으며, 수업을 바꿀 때에는 반드시 <b>하루 전까지 ‘내 강의실’에서 강사 가능 시간을 확인한 뒤 다른 요일·시간을 클릭</b>해 변경하겠습니다.',
                  'I understand that <b>a same-day cancellation is not possible and is not refunded</b>, and that I change a class <b>at least one day before, in My Classroom, by checking the teacher’s available times and clicking another day and time</b>.')} <span class="req">*</span></span>
              </label>
            </div>
          </div>
        </div>
        <div class="panel panel-pad">
          <h2 style="font-size:17px;margin-bottom:4px">${L('희망 수업 시간', 'Preferred class times')} <span class="req">*</span>${applyState.fromTest && applyState.fromTest.fixed ? ` <span class="badge badge-mint">${L('확정', 'confirmed')}</span>` : ''}</h2>
          <p style="font-size:13px;color:var(--muted);margin-bottom:16px">${L(`가능한 요일과 시간을 1·2·3순위까지 적어 주세요. 선생님이 확인 후 확정 시간을 정해 드립니다. (30분 간격 · ${applyState.minutes}분 수업)`,
            `Give up to three days and times that suit you. Your teacher confirms one of them. (30-minute slots · ${applyState.minutes}-minute class)`)}</p>
          <div class="pref-block">
            ${[0, 1, 2].map(i => `
              <div class="pref-row">
                <span class="pref-rank">${isEn() ? `${i + 1}${['st', 'nd', 'rd'][i]} choice` : `${i + 1}순위`}${i === 0 ? ' <span class="req">*</span>' : ''}</span>
                <select id="f-pref-w${i}">
                  <option value="">${L('요일 선택', 'Choose a day')}</option>
                  ${CFG.weekdays.map(w => `<option value="${w.value}" ${String(applyState.prefs[i] && applyState.prefs[i].weekday) === String(w.value) ? 'selected' : ''}>${isEn() ? w.fullEn : w.label + '요일'}</option>`).join('')}
                </select>
                <select id="f-pref-t${i}">
                  <option value="">${L('시간 선택', 'Choose a time')}</option>
                  ${slotsFor(applyState.minutes, teacherPicker(applyState.teacherType)).map(t => `<option value="${t}" ${applyState.prefs[i] && applyState.prefs[i].time === t ? 'selected' : ''}>${fmtTime(t)}</option>`).join('')}
                </select>
                <span class="pref-avail" id="pref-avail-${i}"></span>
              </div>`).join('')}
          </div>
          <p class="note-line">${L('1순위는 꼭 적어 주세요. 2·3순위는 비워 두셔도 됩니다. 같은 시간을 두 번 적으면 저장되지 않습니다. <b>강사 가능 시간</b>이 표시되니 참고해 주세요.',
            'The first choice is required; the second and third can be left empty. The same time cannot be chosen twice. <b>Teacher availability</b> is shown as you choose.')}</p>
        </div>
        ${pr2 ? `<div class="panel panel-pad"><h2 style="font-size:17px;margin-bottom:14px">${L('첫 수업 시작일 · 첫 달 일할 계산', 'First class start date · prorated first month')}</h2>${applyProrateHTML(pr2)}</div>` : ''}
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <button class="btn btn-line" id="apply-prev2">← ${L('이전', 'Back')}</button>
          <button class="btn btn-primary btn-lg" id="apply-next2">${L('입금 안내 보기', 'Continue to payment')} <span aria-hidden="true">→</span></button>
        </div>`;

      const paintPrefAvail = i => {
        const box = $('#pref-avail-' + i);
        if (!box) return;
        const wSel = $('#f-pref-w' + i), tSel = $('#f-pref-t' + i);
        const wd = wSel && wSel.value !== '' ? Number(wSel.value) : '';
        const time = tSel && tSel.value;
        const t = teacherPicker(applyState.teacherType);
        if (!t || !hasDay(wd) || !time) { box.textContent = ''; box.className = 'pref-avail'; return; }
        const ok = teacherFreeForWeekday(t, wd, time, applyState.minutes);
        box.textContent = ok ? L('✓ 강사 가능', '✓ available') : L('강사 불가 시간', 'teacher unavailable');
        box.className = `pref-avail ${ok ? 'ok' : 'no'}`;
      };
      [0, 1, 2].forEach(i => {
        const wSel = $('#f-pref-w' + i), tSel = $('#f-pref-t' + i);
        if (!wSel || !tSel) return;
        const sync = () => {
          applyState.prefs[i] = { weekday: wSel.value === '' ? '' : Number(wSel.value), time: tSel.value };
          paintPrefAvail(i);
        };
        /* 희망 시간을 바꾸면 요약(첫 달 일할 계산)도 바로 다시 그립니다 — 입력하던 수강생 정보는 먼저 담아 둡니다. */
        const commit = () => {
          sync();
          if (applyState.startAuto) applyState.startDate = '';
          applyState.payChoice = 'bundle';
          const y = window.scrollY;
          collectStudent();
          renderApply();
          window.scrollTo({ top: y, behavior: 'auto' });
        };
        wSel.addEventListener('change', commit);
        tSel.addEventListener('change', commit);
        paintPrefAvail(i);
      });
      const fAgeEl = $('#f-age');
      const paintFAge = () => {
        const v = fAgeEl ? fAgeEl.value.trim() : '';
        $$('[data-f-age-chip]').forEach(x => x.classList.toggle('on', !!v && v.indexOf(x.dataset.fAgeChip || '') === 0));
      };
      $$('[data-f-age-chip]').forEach(c => c.addEventListener('click', () => {
        if (!fAgeEl) return;
        fAgeEl.value = c.dataset.fAgeChip || '';
        fAgeEl.focus();
        paintFAge();
      }));
      if (fAgeEl) { fAgeEl.addEventListener('input', paintFAge); paintFAge(); }
      bindApplyStart();
      $('#apply-prev2').addEventListener('click', () => { collectStudent(); applyState.step = 1; renderApply(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
      $('#apply-next2').addEventListener('click', () => {
        const ok = collectStudent(true);
        if (!ok) return;
        applyState.step = 3;
        renderApply();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    if (applyState.step === 3) {
      const total = applyTotal();
      const discount = applyDiscount();
      const basePrice = applyBasePrice();
      const ownDiscount = applyOwnDiscount();
      const s = applyState.student;
      const subjectName = applySubjectText();
      const pr3 = applyProrate();
      const next3 = prMonthly(applyMonthlyBase(), applyState.months);
      const bundle3 = !!(pr3 && pr3.bundle), bundleFee3 = prBundleFee(pr3, applyState.months);
      const laterMonths3 = Math.max(0, next3.fullMonths - (bundle3 ? 1 : 0)), nextPayDate3 = prNextPayDate(pr3);
      const laterValue3 = laterMonths3
        ? L(`매월 ${won(next3.fee)} × ${laterMonths3}개월 (장기할인 ${next3.pct}%)`, `monthly ${won(next3.fee)} × ${laterMonths3} mo (term discount ${next3.pct}%)`)
        : L(`매월 ${won(next3.fee)}`, `monthly ${won(next3.fee)}`);
      main.innerHTML = `
        ${changePolicyBox(L('입금 후에는 수업 하루 전까지 ‘내 강의실 → 수업 예약’에서 강사 가능 시간표를 보고 다른 요일·시간을 클릭해 변경해 주세요.',
          'After paying, you can change a class up to one day before it starts: My Classroom → Book a class, check the teacher’s available times and click another day and time.'))}
        <div class="panel panel-pad">
          <h2 style="font-size:17px;margin-bottom:14px">${L('계좌이체로 입금해 주세요', 'Please pay by bank transfer')}</h2>
          <div class="bank-box">
            <span class="bank-name">${esc(isEn() ? CFG.bank.bankEn : CFG.bank.bank)} · ${L('입금 계좌', 'account')}</span>
            <div class="bank-acct">${esc(CFG.bank.account)} <button type="button" class="copy-btn" id="copy-acct">${L('복사', 'Copy')}</button></div>
            <span class="bank-holder">${L('예금주', 'Holder')} ${esc(isEn() ? CFG.bank.holderEn : CFG.bank.holder)}${CFG.bank.biz ? ` · ${esc(isEn() ? (CFG.bank.bizEn || CFG.bank.biz) : CFG.bank.biz)}` : ''} · ${L('입금 금액', 'Amount')} <b>${won(total)}</b></span>
          </div>
          <ol class="pay-steps" style="margin-top:18px">
            <li><i>1</i><span>${L(`위 계좌로 <b>${won(total)}</b>을 입금합니다. 입금자명은 <b>${esc(s.payerName || s.name)}</b>으로 보내 주세요.`,
              `Transfer <b>${won(total)}</b> to the account above, using <b>${esc(s.payerName || s.name)}</b> as the sender name.`)}</span></li>
            <li><i>2</i><span>${L('아래 ‘신청 완료’를 누르면 <b>입금 대기</b> 상태로 접수됩니다. 접수번호가 발급됩니다.',
              'Press <b>Submit</b> below and your application is received as <b>awaiting payment</b>, with a reference number.')}</span></li>
            <li><i>3</i><span>${L('관리자가 입금을 확인하고 1·2·3순위 중 확정 시간을 정하면(보통 24시간 이내) 수업권이 활성화되고, 문자로 안내드립니다.',
              'Once we confirm the transfer we fix one of your three times (usually within 24 hours), activate your credits and send you a message.')}</span></li>
            <li><i>4</i><span>${L('확정된 요일·시간에 첫 수업이 잡히고, 남은 수업은 내 강의실에서 원하는 시간에 예약합니다.',
              'Your first class is set at the confirmed day and time; you book the remaining classes in My Classroom.')}</span></li>
          </ol>
          ${pr3 ? `<div class="pr-step3">${applyProrateHTML(pr3)}</div>` : ''}
          <div class="receipt" style="margin-top:18px">
            <div class="sum-row"><span>${L('수강생', 'Student')}</span><b>${esc(s.name)} (${esc(s.age || L('연령 미입력', 'age not given'))})</b></div>
            <div class="sum-row"><span>${L('수업 분야', 'Subject')}</span><b>${esc(subjectName)}</b></div>
            <div class="sum-row"><span>${L('강사 유형', 'Teacher')}</span><b>${esc(typeName(teacherOf(applyState.teacherType)))}</b></div>
            <div class="sum-row"><span>${L('수업', 'Class')}</span><b>${isEn() ? `${applyState.minutes} min · ${applyState.weekly}×/week · ${applyState.months} mo` : `${applyState.minutes}분 · 주 ${applyState.weekly}회 · ${applyState.months}개월`}</b></div>
            ${prefRows(applyState.prefs).map(p => `<div class="sum-row"><span>${L('희망', 'Choice')} ${p.rank}${L('순위', '')}</span><b>${prefLabel(p)}</b></div>`).join('')}
            ${pr3 ? `<div class="sum-row"><span>${L('첫 수업 시작일', 'First class')}</span><b>${esc(prDateText(pr3.start, true))}</b></div>` : ''}
            ${pr3 ? `<div class="sum-row"><span>${L(`첫 달 일할 계산(${pr3.count}회)`, `First month (${pr3.count} classes)`)}</span><b>${won(pr3.amount)}</b></div>` : ''}
            ${pr3 && bundle3 ? `<div class="sum-row"><span>${L(`+ ${pr3.nextMonth}월 정규 수업 (주 ${pr3.weekly}회)`, `+ ${prMonthText(pr3.nextMonth)} regular (${pr3.weekly}×/week)`)} <small>${L('마지막 주 시작 합산 결제', 'last-week bundle')}</small></span><b>${won(bundleFee3)}</b></div>` : ''}
            ${pr3 && pr3.canChoose
              ? `<div class="sum-row"><span>${L('다음 결제일', 'Next payment date')}</span><b>${esc(nextPayDate3)}</b> <span>· ${esc(laterMonths3 ? laterValue3 : L(`매월 ${won(next3.fee)}`, `monthly ${won(next3.fee)}`))}</span></div>`
              : (pr3 ? `<div class="sum-row"><span>${L(`다음 달(${pr3.nextMonth}월) 1일부터`, `From the 1st of ${prMonthText(pr3.nextMonth)}`)}</span><b>${esc(next3.fullMonths ? L(`매월 ${won(next3.fee)} × ${next3.fullMonths}개월 (장기할인 ${next3.pct}%)`, `monthly ${won(next3.fee)} × ${next3.fullMonths} mo (term discount ${next3.pct}%)`) : L(`매월 ${won(next3.fee)}`, `monthly ${won(next3.fee)}`))}</b></div>` : '')}
            ${discount ? `<div class="sum-row"><span>${L(pr3 ? (pr3.canChoose ? '수강료 (이번 결제)' : `수강료 (첫 달 일할 계산 ${pr3.count}회)`) : '수강료', pr3 ? (pr3.canChoose ? 'Tuition (due now)' : `Tuition (first month, ${pr3.count} classes)`) : 'Tuition')}</span><b>${won(basePrice)}</b></div>` : ''}
            ${ownDiscount ? `<div class="sum-row"><span>${L('보유 쿠폰 할인', 'My coupon')}</span><b style="color:var(--mint)">-${won(ownDiscount)}</b></div>` : ''}
            <div class="sum-row"><span>${pr3 ? L(pr3.canChoose ? '최종 결제 예정 금액' : '최종 결제 예정 금액 (첫 달)', pr3.canChoose ? 'Final amount' : 'Final amount (first month)') : L('최종 결제 예정 금액', 'Final amount')}</span><b style="color:var(--brand-d)">${won(total)}</b></div>
          </div>
          ${pr3 ? `<p class="note-line">${bundle3
            ? L(`지금은 ${pr3.month}월 남은 수업과 ${pr3.nextMonth}월 정규 수업을 합산한 ${won(basePrice)}을 입금해 주세요. 다음 결제일 ${nextPayDate3}부터 ${laterMonths3 ? `${laterMonths3}개월은 매월 1일에 ${won(next3.fee)}씩` : `매월 1일에 ${won(next3.fee)}을`} 결제·갱신합니다${next3.pct ? ` (장기할인 ${next3.pct}%)` : ''}.`, `Transfer ${won(basePrice)} now — ${prMonthText(pr3.month)}'s remaining classes plus ${prMonthText(pr3.nextMonth)}. From the next payment date ${nextPayDate3}, ${laterMonths3 ? `${won(next3.fee)} on the 1st for ${laterMonths3} month${laterMonths3 > 1 ? 's' : ''}` : `${won(next3.fee)} on the 1st each month`}${next3.pct ? ` (term discount ${next3.pct}%)` : ''}.`)
            : (next3.fullMonths
              ? L(`지금은 첫 달 일할 금액만 입금해 주세요. 다음 달(${pr3.nextMonth}월) 1일부터 ${next3.fullMonths}개월은 매월 1일에 ${won(next3.fee)}씩 결제·갱신합니다 (장기할인 ${next3.pct}%).`, `Transfer the prorated first month now. From the 1st of ${prMonthText(pr3.nextMonth)}, ${won(next3.fee)} on the 1st for ${next3.fullMonths} months (term discount ${next3.pct}%).`)
              : L(`지금은 첫 달 일할 금액만 입금해 주세요. 다음 달(${pr3.nextMonth}월) 1일부터는 매월 1일에 ${won(next3.fee)}을 결제·갱신합니다.`, `Transfer the prorated first month now. From the 1st of ${prMonthText(pr3.nextMonth)}, ${won(next3.fee)} on the 1st of each month.`))}</p>` : ''}
          <p class="note-line">${L('입금 후 신청을 완료해 주세요. 신청만 하고 입금하지 않은 경우 3일 뒤 자동으로 정리됩니다.',
            'Please submit after the transfer. Applications without a transfer are closed automatically after three days.')}</p>
        </div>
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <button class="btn btn-line" id="apply-prev3">← ${L('이전', 'Back')}</button>
          <button class="btn btn-primary btn-lg" id="apply-submit">${L('신청 완료 (입금 대기 접수)', 'Submit (received, awaiting payment)')}</button>
        </div>`;

      $('#apply-prev3').addEventListener('click', () => { applyState.step = 2; renderApply(); });
      bindApplyStart();
      const copyBtn = $('#copy-acct');
      copyBtn.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(CFG.bank.account.replace(/-/g, '')); copyBtn.textContent = L('복사됨', 'Copied'); }
        catch { copyBtn.textContent = L('직접 입력해 주세요', 'Please type it'); }
        setTimeout(() => { copyBtn.textContent = L('복사', 'Copy'); }, 1800);
      });
      $('#apply-submit').addEventListener('click', submitApplication);
    }
  }

  function collectStudent(strict) {
    const val = id => { const el = $('#' + id); return el ? el.value.trim() : ''; };
    const s = applyState.student;
    s.name = val('f-name');
    s.phone = val('f-phone');
    s.email = val('f-email');
    s.age = val('f-age');
    s.payerName = val('f-payer') || s.name;
    s.level = val('f-level');
    s.goal = val('f-goal');
    s.note = val('f-note');
    if ($('#f-pref-w0')) {
      applyState.prefs = [0, 1, 2].map(i => ({
        weekday: val('f-pref-w' + i) === '' ? '' : Number(val('f-pref-w' + i)),
        time: val('f-pref-t' + i)
      }));
    }
    applyState.agreed = $('#f-agree') ? $('#f-agree').checked : false;
    applyState.agreedChange = $('#f-agree-change') ? $('#f-agree-change').checked : false;
    if (!strict) return true;

    const marks = [];
    const mark = (id, cond) => {
      const f = $('#' + id)?.closest('.field');
      if (f) f.classList.toggle('err', !cond);
      if (!cond) marks.push(id);
    };
    mark('f-name', s.name.length >= 2);
    mark('f-phone', /^[0-9()+\-\s]{9,}$/.test(s.phone));
    if (s.email && !validEmail(s.email)) { mark('f-email', false); toast(L('이메일 주소를 확인해 주세요.', 'Please check the email address.'), 'err'); return false; }
    mark('f-payer', s.payerName.length >= 1);
    mark('f-age', s.age.length >= 1);
    if (!s.age) { toast(L('학생 나이·학년을 적어 주세요. (예: 초등 5학년 / 18세 / 성인)', 'Please enter the student’s age or grade (e.g. Grade 5, 18, adult).'), 'err'); const ageEl = $('#f-age'); if (ageEl) ageEl.focus(); return false; }
    if (!applyState.agreed) { toast(L('개인정보 수집·이용에 동의해 주세요.', 'Please agree to the collection and use of your details.'), 'err'); return false; }
    const changeAgreeEl = $('#f-agree-change');
    if (changeAgreeEl) {
      const f = changeAgreeEl.closest('.field');
      if (f) f.classList.toggle('err', !applyState.agreedChange);
      if (!applyState.agreedChange) { toast(L('당일 취소 불가·수업 하루 전 변경 안내에 동의해 주세요.', 'Please confirm the same-day cancellation and one-day change rules.'), 'err'); return false; }
    }
    if (marks.length) { toast(L('필수 항목을 확인해 주세요.', 'Please check the required fields.'), 'err'); return false; }

    const first = applyState.prefs[0];
    if (!hasDay(first.weekday) || !first.time) { toast(L('1순위 희망 요일과 시간을 골라 주세요.', 'Please choose a day and time for your first choice.'), 'err'); return false; }
    const allowed = slotsFor(applyState.minutes, teacherPicker(applyState.teacherType));
    if (applyState.prefs.some(p => p.time && !allowed.includes(p.time))) {
      toast(L(`${applyState.minutes}분 수업은 늦어도 ${fmtTime(allowed[allowed.length - 1])}에 시작합니다. 희망 시간을 다시 골라 주세요.`,
        `A ${applyState.minutes}-minute class starts no later than ${fmtTime(allowed[allowed.length - 1])}. Please choose another time.`), 'err');
      return false;
    }
    const halfFilled = applyState.prefs.some((p, i) => i > 0 && ((hasDay(p.weekday) && !p.time) || (!hasDay(p.weekday) && p.time)));
    if (halfFilled) { toast(L('2·3순위는 요일과 시간을 함께 골라 주세요.', 'For the second and third choices, please choose both the day and the time.'), 'err'); return false; }
    const filled = prefRows(applyState.prefs);
    const keys = filled.map(p => `${p.weekday}|${p.time}`);
    if (new Set(keys).size !== keys.length) { toast(L('희망 시간 1·2·3순위가 서로 겹칩니다. 다른 시간으로 골라 주세요.', 'Your three choices overlap. Please choose different times.'), 'err'); return false; }
    return true;
  }

  function submitApplication() {
    /* 강사가 0명인 트랙은 신청을 받지 않습니다(대표님 지시 2026-12-13). */
    if (trackClosed(applyState.teacherType, applyState.subjectIds)) {
      toast(L('현재 이 수업은 강사 준비 중입니다. 1:1 카카오톡 채널로 문의해 주세요.', 'A teacher for this class is being prepared — please message us on KakaoTalk 1:1 chat.'), 'err');
      return;
    }
    const s = applyState.student;
    const subjectIds = (applyState.subjectIds || []).slice();
    const subjectNames = subjectIds.map(id => subjectNameOfId(id, applyState.subjectCustom || '기타'));
    const subjectName = subjectNames.join(', ');
    const subjectId = subjectIds[0] || 'conv';
    const usableCoupons = applyState.useCoupon ? applyCoupons() : [];
    const couponDiscount = usableCoupons.reduce((n, c) => n + Number(c.amount || 0), 0);
    const pr = applyProrate();
    const priceBase = applyBasePrice();
    const assignedTeacher = teacherPicker(applyState.teacherType);
    const fullMonths = Math.max(0, applyState.months - 1);
    const bundleExtraMonth = (pr && pr.bundle && applyState.months === 1) ? 1 : 0;
    const e = {
      id: uid('en'),
      code: `TT-${String(new Date().getFullYear()).slice(2)}${pad2(new Date().getMonth() + 1)}-${String(state.enrollments.length + 1).padStart(3, '0')}`,
      subjectId: subjectId,
      subjectIds: subjectIds,
      subjectNames: subjectNames,
      subjectName,
      teacherType: applyState.teacherType,
      teacherTypeName: teacherOf(applyState.teacherType).name,
      teacherId: assignedTeacher ? assignedTeacher.id : '',
      /* 인터뷰 후 수강신청에서 왔으면 테스트를 본 담당 선생님을 지정합니다.
         영어 화면(클라라 한 분)에서는 분야와 관계없이 서버도 클라라로 배정되도록 클라라를 지정합니다. */
      preferredTeacherId: (applyState.fromTest && applyState.fromTest.teacherId) || (enClaraOnly() ? String((koreanTutorCfg() || {}).teacherId || 't_clara') : ''),
      minutes: applyState.minutes,
      weekly: applyState.weekly,
      months: applyState.months,
      prefs: prefRows(applyState.prefs).map(p => ({ weekday: Number(p.weekday), time: p.time })),
      student: { ...s },
      fixed: null,
      priceBase,
      totalPrice: Math.max(0, priceBase - couponDiscount),
      /* 매월 1일 결제·갱신 + 첫 달 일할 — 시작일·수업 요일·첫 달 금액·월 수강료 */
      startDate: pr ? pr.start : (applyState.startDate || ''),
      classDays: pr ? pr.days : [],
      firstMonth: pr ? { count: pr.count, rate: pr.rate, amount: pr.amount, monthly: pr.monthly, nextMonth: pr.nextMonth, bundle: !!pr.bundle, bundleFee: prBundleFee(pr, applyState.months), nextPayDate: prNextPayDate(pr) } : null,
      monthlyPrice: pr ? prMonthly(pr.monthly, applyState.months).fee : null,
      couponDiscount,
      couponsUsed: usableCoupons.map(c => c.id),
      status: 'pending',
      createdAt: new Date().toISOString(),
      paidAt: null,
      credits: { total: pr ? pr.count + applyState.weekly * CFG.rules.monthlyWeeks * (fullMonths + bundleExtraMonth) : creditsFor(applyState.weekly, applyState.months), used: 0 },
      deferrals: { used: 0, limit: CFG.rules.deferralLimitPerMonth },
      coupons: 0,
      assignedTextbooks: [],
      memo: ''
    };
    usableCoupons.forEach(c => { c.usedAt = new Date().toISOString(); c.usedOn = e.code; c.usedAmount = Number(c.amount || 0); });
    state.enrollments.push(e);
    log(`${s.name} 님 수강 신청 접수 (입금 대기 · ${e.code} · ${subjectName} ${e.minutes}분 · ${e.teacherTypeName})${couponDiscount ? ` · 1,000원 쿠폰 ${usableCoupons.length}장 사용(-${couponDiscount}원)` : ''}`);
    save();
    lastApply = e;
    applyState.done = true;
    applyState.step = 4;
    renderApply();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    /* 실시간 백엔드로 보내 자동 매칭을 받아 옵니다(받으면 화면을 다시 그립니다). */
    if (liveOn()) liveSubmitBooking(e).then(res => { if (res && applyState.done) renderApply(); });
  }

  function renderApplyDone() {
    const e = lastApply || state.enrollments[state.enrollments.length - 1];
    return `
      <div class="page">
        <div class="wrap">
          <div class="panel done-card">
            <div class="done-ico">✓</div>
            <h2>${L('신청이 접수되었습니다', 'Your application has been received')}</h2>
            <p>${L('입금이 확인되면 선생님이 희망 시간 1·2·3순위 중에서 확정 시간을 정해 수업권을 활성화합니다. 보통 24시간 이내에 문자로 안내드립니다.',
              'Once your transfer is confirmed, your teacher picks one of your three preferred times, activates your credits and sends you a message — usually within 24 hours.')}</p>
            ${e ? `
            <div class="receipt">
              <div class="sum-row"><span>${L('접수번호', 'Reference')}</span><b>${esc(e.code)}</b></div>
              <div class="sum-row"><span>${L('수강생', 'Student')}</span><b>${esc(e.student.name)}</b></div>
              <div class="sum-row"><span>${L('수업', 'Class')}</span><b>${esc(subjectText(e))} · ${isEn() ? `${minutesOf(e)} min · ${e.weekly}×/week · ${e.months} mo` : `${minutesOf(e)}분 · 주 ${e.weekly}회 · ${e.months}개월`}</b></div>
              ${e.startDate ? `<div class="sum-row"><span>${L('첫 수업 시작일', 'First class')}</span><b>${esc(prDateText(e.startDate, true))}</b></div>` : ''}
              ${e.firstMonth ? `<div class="sum-row"><span>${L(`첫 달 일할 계산(${e.firstMonth.count}회)`, `First month (${e.firstMonth.count} classes)`)}</span><b>${won(e.firstMonth.amount)}</b></div>` : ''}
              ${e.firstMonth && e.firstMonth.bundle ? `<div class="sum-row"><span>${L(`+ ${e.firstMonth.nextMonth}월 정규 수업 (주 ${e.weekly}회)`, `+ ${prMonthText(e.firstMonth.nextMonth)} regular (${e.weekly}×/week)`)} <small>${L('마지막 주 시작 합산 결제', 'last-week bundle')}</small></span><b>${won(e.firstMonth.bundleFee || 0)}</b></div>` : ''}
              ${e.firstMonth && e.firstMonth.bundle ? `<div class="sum-row"><span>${L('다음 결제일', 'Next payment date')}</span><b>${esc(e.firstMonth.nextPayDate || '')} ${L('(매월 1일 갱신)', '(renewed on the 1st)')}</b></div>` : (e.firstMonth && e.monthlyPrice ? `<div class="sum-row"><span>${L('다음 달 1일부터', 'From the 1st of next month')}</span><b>${L(`매월 1일 ${won(e.monthlyPrice)}`, `${won(e.monthlyPrice)} on the 1st`)}</b></div>` : '')}
              <div class="sum-row"><span>${L('강사 유형', 'Teacher')}</span><b>${esc(teacherName(e))}</b></div>
              ${prefRows(e.prefs).map(p => `<div class="sum-row"><span>${L('희망', 'Choice')} ${p.rank}${L('순위', '')}</span><b>${prefLabel(p)}</b></div>`).join('')}
              ${e.couponDiscount ? `<div class="sum-row"><span>${L(e.firstMonth ? (e.firstMonth.bundle ? '수강료 (이번 결제)' : `수강료 (첫 달 일할 계산 ${e.firstMonth.count}회)`) : '수강료', e.firstMonth ? (e.firstMonth.bundle ? 'Tuition (due now)' : `Tuition (first month, ${e.firstMonth.count} classes)`) : 'Tuition')}</span><b>${won(e.priceBase || (e.totalPrice + (e.couponDiscount || 0)))}</b></div>` : ''}
              ${e.couponDiscount ? `<div class="sum-row"><span>${L('보유 쿠폰 할인', 'My coupon')}</span><b style="color:var(--mint)">-${won(e.couponDiscount)}</b></div>` : ''}
              <div class="sum-row"><span>${L('최종 결제 예정 금액', 'Final amount')}</span><b style="color:var(--brand-d)">${won(e.totalPrice)}</b></div>
              <div class="sum-row"><span>${L('계좌', 'Account')}</span><b>${esc(isEn() ? CFG.bank.bankEn : CFG.bank.bank)} ${esc(CFG.bank.account)}</b></div>
              <div class="sum-row"><span>${L('상태', 'Status')}</span><b><span class="badge badge-yellow">${L('입금 대기', 'Awaiting payment')}</span></b></div>
            </div>` : ''}
            ${liveMatchBox(e, { pending: !!(e && e.status === 'pending') })}
            ${e && isPhonicsEnrollment(e) ? `<div style="margin:18px 0 0;text-align:left">${phonicsBuyCard()}</div>` : ''}
            <div class="done-actions">
              <a class="btn btn-primary" href="#/mypage" id="done-mypage">${L('내 강의실에서 확인', 'Open My Classroom')}</a>
              <a class="btn btn-line" href="#/home" data-scroll="#bookstore">${L('온라인서점 보기', 'See the bookstore')}</a>
            </div>
            <p class="note-line" style="margin-top:18px">${L('입금자명이 달라 확인이 어려운 경우', 'If the sender name on your transfer differs, write to')} <a href="mailto:${esc(CFG.business.email)}">${esc(CFG.business.email)}</a>${L('으로 연락 주세요.', '.')}</p>
          </div>
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* 인터뷰(레벨테스트) 후 수강신청                                      */
  /*   · 휴대폰 뒷자리 4자리로 내 레벨테스트 기록을 찾고,               */
  /*   · 담당 선생님이 실제로 비어 있는 시간표에서 시간을 골라          */
  /*   · 강사·요일·시간·수강권이 채워진 수강신청으로 넘어갑니다.        */
  /*   · 서버(postTestLookup)는 이름을 가리고 연락처·이메일을 보내지     */
  /*     않습니다. 같은 뒷자리가 여러 명이면 이름을 함께 받습니다.       */
  /* ------------------------------------------------------------------ */
  const postTest = {
    pin: '', name: '', busy: false, res: null, err: '', minutes: CFG.rules.lessonMinutes,
    pick: { weekday: '', time: '' },
    /* 첫 수업 시작일 — 비어 있거나 자동이면 확정 요일 기준 가장 가까운 수업일로 제안합니다. */
    startDate: '', startAuto: true,
    /* 마지막 주(남은 수업 4회 이하) 시작 시 결제 방법 — bundle(① 합산·기본) / next(② 다음 달 첫 주 시작) */
    payChoice: 'bundle'
  };
  function ptMin(t) { const p = String(t || '0:0').split(':'); return (Number(p[0]) || 0) * 60 + (Number(p[1]) || 0); }
  /* 결과지 기준 7일 기한까지 남은 날 (지난 날은 음수) */
  function ptLeftDays(due) {
    const t = Date.parse(String(due || '') + 'T00:00:00Z');
    return isNaN(t) ? null : Math.ceil((t - Date.now()) / 864e5);
  }
  function ptDateText(s) {
    const p = String(s || '').split('-');
    return p.length === 3 ? `${Number(p[1])}/${Number(p[2])}` : '';
  }
  /* 그 요일에서 이 수업 길이로 시작할 수 있는 시간 — 가능 시간이 연달아 있고, 이미 예약된 시간은 뺍니다. */
  function ptTimes(t, wd, minutes) {
    const slots = (((t && t.av) || {})[String(wd)] || []).slice().sort((a, b) => ptMin(a) - ptMin(b));
    const busy = ((t && t.bz) || []).filter(b => Number(b.weekday) === Number(wd));
    const limit = CFG.rules.closeHour * 60 + 60;
    return slots.filter(tm => {
      const s = ptMin(tm);
      if (s + minutes > limit) return false;
      for (let m = s; m < s + minutes; m += 30) {
        if (slots.indexOf(`${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`) < 0) return false;
      }
      return !busy.some(b => s < ptMin(b.time) + Number(b.minutes || 30) && ptMin(b.time) < s + minutes);
    });
  }
  /* 테스트 때 이미 정한 정규 수업 일정 — 있으면 시간표 대신 이 일정을 보여 줍니다. */
  /*   · 강사가 결과지에서 정한 확정 일정(confirmed)이 먼저,
         없으면 레벨테스트 신청 때 학생이 적은 희망 정규 수업 요일·시간(pref)을 ‘확정’으로 씁니다. */
  function ptFixed(r) {
    const cd = ((r && r.confirmedDays) || []).map(Number).filter(d => hasDay(d));
    const ct = String((r && r.confirmedTime) || '');
    if (cd.length && ct) return { weekday: cd[0], days: cd, time: ct, start: String((r && r.confirmedStartDate) || '').slice(0, 10), src: 'teacher' };
    const pd = ((r && r.pfD) || []).map(Number).filter(d => hasDay(d));
    const ptm = String((r && r.pfT) || '');
    if (pd.length && ptm) return { weekday: pd[0], days: pd, time: ptm, start: String((r && r.pfS) || '').slice(0, 10), src: 'test' };
    return null;
  }
  /* 요일 여러 개 → ‘화 · 목’ */
  function ptDayText(fx) {
    const days = (fx && fx.days && fx.days.length) ? fx.days : [fx && fx.weekday];
    return days.filter(d => hasDay(d)).map(d => weekdayLabel(d)).join(' · ');
  }

  function ptAllTimes(minutes) {
    const t = postTest.res && postTest.res.found ? postTest.res.t : null;
    const out = [];
    for (let wd = 0; wd < 7; wd++) {
      const times = t ? ptTimes(t, wd, minutes)
        : timeSlots().filter(tm => ptMin(tm) + minutes <= CFG.rules.closeHour * 60 + 60);
      if (times.length) out.push({ weekday: wd, times: times });
    }
    return out;
  }
  /* 고른 시간 + 같은 선생님의 다른 가능 시간 두 개를 2·3순위로 채웁니다. */
  function ptPrefs(pick) {
    const out = [{ weekday: Number(pick.weekday), time: pick.time }];
    const all = [];
    ptAllTimes(postTest.minutes).forEach(d => d.times.forEach(tm => all.push({ weekday: d.weekday, time: tm })));
    const i = all.findIndex(x => x.weekday === Number(pick.weekday) && x.time === pick.time);
    for (let k = 1; i >= 0 && k < all.length && out.length < 3; k++) {
      const c = all[(i + k) % all.length];
      if (!out.some(o => o.weekday === c.weekday && o.time === c.time)) out.push(c);
    }
    while (out.length < 3) out.push({ weekday: '', time: '' });
    return out;
  }

  async function ptLookup() {
    const pinEl = $('#pt-pin'), nameEl = $('#pt-name');
    const pin = String(pinEl ? pinEl.value : '').replace(/[^0-9]/g, '').slice(-4);
    postTest.pin = pin;
    postTest.name = String(nameEl ? nameEl.value : '').trim();
    if (pin.length !== 4) {
      toast(L('휴대폰 뒷자리 4자리를 넣어 주세요.', 'Please enter the last four digits of your phone number.'), 'err');
      if (pinEl) pinEl.focus();
      return;
    }
    postTest.res = null;
    postTest.err = '';
    postTest.pick = { weekday: '', time: '' };
    postTest.startDate = '';
    postTest.startAuto = true;
    postTest.payChoice = 'bundle';
    if (!liveOn()) {
      postTest.err = 'offline';
      renderPostTest();
      return;
    }
    postTest.busy = true;
    renderPostTest();
    try {
      const res = await liveCall('postTestLookup', { pin: pin, name: postTest.name }, { timeout: 15000 });
      if (res && res.ok) {
        postTest.res = res;
        /* 테스트 때 정한 일정이 있으면 그 수업 길이(30·50분)로 맞춰 수강료·신청서가 어긋나지 않게 합니다. */
        if (res.minutes) postTest.minutes = Number(res.minutes) === 50 ? 50 : 30;
      } else postTest.err = (res && res.error) || 'network';
    } catch (e) {
      postTest.err = 'network';
    }
    postTest.busy = false;
    renderPostTest();
    const focusEl = postTest.res && postTest.res.needName ? $('#pt-name') : null;
    if (focusEl) focusEl.focus();
  }

  /* 결과지 메일 링크(#/posttest?pin=3457)로 들어오면 뒷자리를 채우고 바로 조회합니다.
     주소창의 pin·name 은 한 번 쓰고 지웁니다 — 뒷자리가 주소 기록에 남지 않게. */
  function ptAutoLookup() {
    const hi = location.hash.indexOf('?');
    if (hi < 0) return;
    let q;
    try { q = new URLSearchParams(location.hash.slice(hi + 1)); } catch (e) { return; }
    const pin = String(q.get('pin') || '').replace(/[^0-9]/g, '').slice(-4);
    const name = String(q.get('name') || '').trim().slice(0, 40);
    try {
      history.replaceState(null, '', location.pathname + location.search + '#/' + currentRoute());
    } catch (e) { /* ignore */ }
    if (pin.length !== 4 || postTest.busy) return;
    const pinEl = $('#pt-pin'), nameEl = $('#pt-name');
    if (pinEl) pinEl.value = pin;
    if (nameEl && name) nameEl.value = name;
    ptLookup();
  }

  function ptStartEnroll() {
    const r = postTest.res;
    const fx = ptFixed(r);
    const p = fx || postTest.pick;
    if (!r || !r.found || !hasDay(p.weekday) || !p.time) {
      toast(L('시간표에서 희망 시간을 먼저 눌러 주세요.', 'Please pick a time in the timetable first.'), 'err');
      return;
    }
    const t = r.t || null;
    const ty = (t && t.ty) || CFG.defaultTeacherType;
    if ((CFG.studentClosedTypes || []).indexOf(ty) >= 0) {
      toast(L('지금은 이 선생님 유형의 신청이 닫혀 있습니다. 1:1 카톡으로 문의해 주세요.', 'Enrolment for this teacher type is closed right now — please message us on KakaoTalk 1:1 chat.'), 'err');
      return;
    }
    const program = String(r.pg || '');
    const subj = visibleSubjects().some(s => s.id === program) ? program : defaultApplySubject();
    applyState.subjectIds = [subj];
    applyState.subjectId = subj;
    applyState.subjectCustom = '';
    applyState.minutes = postTest.minutes;
    /* 확정 일정이 요일 여러 개면 그 횟수만큼 한 주 수업으로 채웁니다(월·화·수 → 주 3회). */
    const fwk = fx && fx.days ? fx.days.length : 0;
    applyState.weekly = CFG.weeklyOptions.indexOf(fwk) >= 0 ? fwk : 2;
    applyState.months = 1;
    applyState.teacherType = ty;
    /* 확정 일정은 요일이 여럿일 수 있습니다(예: 화·목 18:00) — 그 요일을 1·2·3순위로 채웁니다. */
    const fxPrefs = fx ? fx.days.map(d => ({ weekday: Number(d), time: fx.time })) : [];
    while (fxPrefs.length < 3) fxPrefs.push({ weekday: '', time: '' });
    applyState.prefs = fx ? fxPrefs.slice(0, 3) : ptPrefs(p);
    /* 레벨테스트 신청 때 적은 학생 나이·학년을 수강신청 폼에 그대로 채웁니다(2026-12-31). */
    applyState.student = { age: String(r.ag || '').trim() };
    applyState.agreed = false;
    applyState.agreedChange = false;
    applyState.done = false;
    applyState.useCoupon = false;
    /* 수강신청 화면에서 ‘인터뷰 결과로 채웠다’는 안내와 담당 선생님 지정에 씁니다. */
    applyState.fromTest = {
      name: r.n || '', teacherId: t ? t.id : '', teacherName: t ? t.n : '', due: r.due || '',
      subject: subjectNameOfId(program || ''),
      fixed: fx ? { weekday: fx.weekday, days: fx.days, time: fx.time, start: fx.start, src: fx.src } : null
    };
    /* 조회 화면에서 고른 첫 수업 시작일·결제 방법을 그대로 가져갑니다(없으면 수강신청 화면이 제안). */
    const ptc = ptProrate();
    applyState.startDate = (ptc && ptc.pr.start) || postTest.startDate || '';
    applyState.startAuto = !applyState.startDate;
    applyState.payChoice = 'bundle';
    applyState.step = 1;
    location.hash = '#/apply';
    if (currentRoute() === 'apply') router();
  }

  /* 수강신청 화면 위에 붙는 안내 — 인터뷰 결과로 채웠다는 것과 7일 기한 */
  function ptFromTestBox() {
    const f = applyState.fromTest || {};
    const fx = f.fixed;
    const when = fx ? `${ptDayText(fx)} ${fx.time}` : '';
    const start = fx && fx.start ? ' · ' + fx.start.replace(/-/g, '.') + L(' 시작', ' start') : '';
    const subj = f.subject ? `${L('분야', 'Subject')} <b>${esc(f.subject)}</b> <span class="badge badge-mint">${L('확정', 'confirmed')}</span>${fx ? ' · ' : ''}` : '';
    return `<div class="notice-box ok pt-from-test">
      <strong>${L('인터뷰 결과로 채웠습니다', 'Filled in from your interview')}${f.teacherName ? ` — ${esc(f.teacherName)}` : ''}</strong>
      <p>${subj}${fx
        ? (fx.src === 'test'
          ? L(`테스트 신청 때 적으신 희망 수업일 <b>${when}</b>${start}으로 확정되어 있습니다. 그 일정 그대로 신청서를 채웠습니다. 이름과 연락처만 확인해 주세요.`,
            `Your preferred class time from your level-test application — <b>${when}</b>${start} — is confirmed. The form is filled in with it; please check your name and phone number.`)
          : L(`${f.name || '수강생'} 님은 테스트 때 <b>${when}</b>${start}으로 일정이 정해져 있습니다. 그 일정 그대로 신청서를 채웠습니다. 이름과 연락처만 확인해 주세요.`,
            `Your schedule is already set — <b>${when}</b>${start}. The form is filled in with it; please check your name and phone number.`))
        : L(`${f.name || '수강생'} 님의 레벨테스트 기록으로 분야와 담당 선생님, 희망 시간을 채워 두었습니다. 이름과 연락처만 확인해 주세요.`,
          `Your level test record filled in the subject, teacher and preferred time. Please check your name and phone number.`)}</p>
      <p class="nb-extra"><a href="#/posttest">${f.fixed ? L('← 조회 화면으로', '← Back to the look-up') : L('← 시간표 다시 고르기', '← Pick another time')}</a>${f.due ? ` · ${L('결과지 7일 기한', 'Result deadline')} ${esc(ptDateText(f.due))}` : ''}</p>
    </div>`;
  }

  function ptErrorBox() {
    const e = postTest.err;
    const msg = e === 'too_many'
      ? L('조회가 너무 잦습니다. 10분 뒤에 다시 시도해 주세요.', 'Too many look-ups — please try again in ten minutes.')
      : e === 'pin'
        ? L('휴대폰 뒷자리 4자리를 넣어 주세요.', 'Please enter the last four digits of your phone number.')
        : e === 'offline'
          ? L('지금은 서버에 연결되지 않아 조회할 수 없습니다. 잠시 뒤 다시 시도해 주세요.', 'We cannot reach the server right now — please try again shortly.')
          : L('조회에 실패했습니다. 잠시 뒤 다시 시도해 주세요.', 'The look-up failed — please try again shortly.');
    return `<div class="notice-box"><strong>${L('조회하지 못했습니다', 'Could not look it up')}</strong>
      <p>${msg}</p>
      <p class="nb-extra">${L('계속 안 되면 1:1 카톡으로 이름과 테스트 날짜를 알려 주세요.', 'If it keeps failing, message us on KakaoTalk with your name and test date.')}
        <a href="${esc(CFG.brand.kakaoChat)}" target="_blank" rel="noopener" data-kakao-chat>${L('1:1 카톡 문의', 'KakaoTalk chat')} →</a></p></div>`;
  }

  /* #/posttest 첫 달 일할 계산 — 확정 요일(또는 선택한 요일) 기준 */
  function ptProrate() {
    const r = postTest.res;
    if (!r || !r.found) return null;
    const fx = ptFixed(r);
    let days = [], time = '', hint = '';
    if (fx && fx.days && fx.days.length) { days = fx.days.map(Number); time = fx.time || ''; hint = fx.start || ''; }
    else if (hasDay(postTest.pick.weekday) && postTest.pick.time) { days = [Number(postTest.pick.weekday)]; time = postTest.pick.time; }
    if (!days.length) return null;
    if (postTest.startAuto || !ymdOk(postTest.startDate)) postTest.startDate = prSuggestStart(days, time, hint);
    else postTest.startDate = prSnapDay(postTest.startDate, days);
    const fxN = fx ? fx.days.length : 0;
    const wk = CFG.weeklyOptions.indexOf(fxN) >= 0 ? fxN : 2;
    const ty = (r.t && r.t.ty) || CFG.defaultTeacherType;
    const base = prCalc(postTest.startDate, days, postTest.minutes, wk, ty);
    const pr = prWithChoice(base, days, postTest.minutes, wk, ty, postTest);
    return pr ? { pr, wk, ty, selectedOnly: !fx } : null;
  }
  function ptProrateHTML(prc) {
    const pr = prc.pr;
    return `<div class="pt-pror" id="pt-pror">
      <div class="pt-pror-head">
        <label for="pt-start"><b>${L('첫 수업 시작일', 'First class start date')}</b></label>
        <input type="date" id="pt-start" class="lt-date-input" value="${esc(pr.start)}" min="${kstToday()}" />
        <span class="hint">${prc.selectedOnly
          ? L(`선택하신 ${prDayNames(pr.days)} 기준으로 가장 가까운 수업일을 골라 두었습니다.`, `Nearest ${prDayNames(pr.days)} class day is filled in.`)
          : L(`확정 요일(${prDayNames(pr.days)}) 기준으로 가장 가까운 수업일을 골라 두었습니다.`, `Nearest class day for your confirmed ${prDayNames(pr.days)} is filled in.`)}</span>
      </div>
      ${pr.canChoose ? prChoiceHTML(pr, 1) : ''}
      <p class="pt-pror-dates">${L(`${pr.month}월 남은 수업`, `${prMonthText(pr.month)} remaining classes`)}: <b>${esc(prDatesText(pr))}</b>${pr.scaled ? ` ${L(`주 ${pr.weekly}회 기준`, `${pr.weekly}× a week`)}` : ''} ${L('총', '— total')} <b>${pr.count}${L('회', ' classes')}</b></p>
      ${pr.canChoose && pr.choice === 'next'
        ? prBreakdownHTML(pr, 1)
        : (pr.bundle
          ? prBundleHTML(pr, 1)
          : `<div class="pt-pror-sum"><b>${esc(prFirstLine(pr))}</b> <span class="sep">/</span> ${esc(prNextLine(pr.monthly, 1, pr))}</div>
      <p class="pr-next-pay">${esc(prNextPayLine(pr))}</p>`)}
      <p class="note-line">${pr.bundle
        ? L(`매월 1일 결제·갱신합니다. 월 마지막 주에 시작하시면 남은 수업이 4회 이하라 이번 달 남은 수업료와 다음 달 1개월 수강료를 합산해 함께 결제합니다(① 추천). 다음 달 첫 주부터 시작해 한 달 정규 결제로 부담을 줄일 수도 있습니다(②). 공휴일·휴강은 기존 수업 규정을 따릅니다.`,
          `Billed and renewed on the 1st of each month. When you start in the last week of a month (4 classes or fewer left), the rest of this month is combined with the next month's 1-month fee and paid together now (① recommended). Or start the first week of next month with one regular month (②).`)
        : L(`매월 1일 결제·갱신합니다. 첫 달은 시작일부터 그 달 말일까지 실제 수업 횟수(${pr.count}회) × 회당 ${won(pr.rate)}으로 일할 계산하고, 다음 달부터 매월 1일에 1개월 수강료를 냅니다. 공휴일·휴강은 기존 수업 규정을 따릅니다.`,
          `Billed and renewed on the 1st of each month. The first month is prorated: ${pr.count} classes × ${won(pr.rate)} from your start date to the end of the month; from the 1st of next month the monthly fee applies.`)}</p>
      ${pr.capped ? `<p class="note-line">${L(`남은 수업 ${pr.count}회로 계산한 ${won(pr.raw)}이 1개월 수강료(${won(pr.monthly)})를 넘어 1개월 수강료로 계산했습니다.`, `The ${pr.count} remaining classes come to ${won(pr.raw)}, above the one-month fee, so the one-month fee applies.`)}</p>` : ''}
    </div>`;
  }

  function renderPostTest() {
    const view = $('#view-posttest');
    if (!view) return;
    const r = postTest.res;
    const found = !!(r && r.found);
    const needName = !!(r && r.needName);
    const left = found ? ptLeftDays(r.due) : null;
    const t = found ? r.t : null;
    const ty = (t && t.ty) || CFG.defaultTeacherType;
    const closed = (CFG.studentClosedTypes || []).indexOf(ty) >= 0;
    const pick = postTest.pick;
    const fixed = found ? ptFixed(r) : null;
    const hasPick = fixed ? true : (hasDay(pick.weekday) && !!pick.time);
    const days = found && !fixed ? ptAllTimes(postTest.minutes) : [];
    const dueTxt = found ? ptDateText(r.due) : '';
    const dueBadge = !found ? '' : left === null ? '' : (left < 0
      ? `<span class="badge badge-yellow">${L('기한 경과 · 계속 신청 가능', 'Past 7 days · enrolment still open')}</span>`
      : `<span class="badge ${left <= 2 ? 'badge-yellow' : 'badge-mint'}">${left === 0
        ? L('오늘이 마지막 날', 'Last day today')
        : L(`D-${left} · ${dueTxt}까지`, `${left} day${left > 1 ? 's' : ''} left · until ${dueTxt}`)}</span>`);
    const slotsHtml = days.map(d => `
      <div class="pt-day">
        <div class="pt-day-h">${esc(weekdayLabel(d.weekday))}</div>
        <div class="pt-slots">
          ${d.times.map(tm => `<button type="button" class="pt-slot${pick.weekday === d.weekday && pick.time === tm ? ' on' : ''}" data-pt-slot="${d.weekday}|${tm}">${esc(tm)}</button>`).join('')}
        </div>
      </div>`).join('');
    const rate = teacherOf(ty);
    /* 정해진 일정이 있으면 그 요일 수만큼 한 주 횟수로 수강료를 안내합니다(예: 월·화·수 → 주 3회). */
    const fxN = fixed && fixed.days ? fixed.days.length : 0;
    const wk = CFG.weeklyOptions.indexOf(fxN) >= 0 ? fxN : 2;
    /* 첫 달 일할 계산 — 확정 요일(또는 선택한 요일)이 있을 때만 */
    const prc = found ? ptProrate() : null;

    view.innerHTML = `
      <div class="page pt-page">
        <div class="wrap">
          <div class="breadcrumb"><a href="#/home">${L('홈', 'Home')}</a> · ${L('인터뷰 후 수강신청', 'Enrol after interview')}</div>
          <div class="page-head">
            <div>
              <h1>${L('인터뷰(테스트) 후 수강신청', 'Enrol after your level test')}</h1>
              <p>${L('무료 레벨테스트·인터뷰를 마치셨다면 휴대폰 뒷자리 4자리로 조회하세요. 테스트를 본 선생님과 지금 비어 있는 시간표가 열리고, 고르신 시간 그대로 수강신청까지 이어집니다.',
                'Finished your free level test? Enter the last four digits of your phone number. We show the teacher who tested you and the times they are free — pick one and go straight on to enrolment.')}</p>
            </div>
            <div class="tag-row">
              <span class="badge badge-mint">${L('결과지 수령 후 7일 이내', 'Within 7 days of your result')}</span>
              <span class="badge badge-gray">${L('계좌이체 · 1개월부터', 'Bank transfer · from one month')}</span>
            </div>
          </div>

          <div class="panel panel-pad pt-lookup">
            <div class="pt-steps">
              <span class="pt-step on"><b>1</b>${L('뒷자리 4자리로 조회', 'Look up with 4 digits')}</span>
              <span class="pt-step"><b>2</b>${fixed ? L('정해진 일정 확인', 'Your fixed schedule') : L('선생님 시간표에서 선택', 'Pick a free time')}</span>
              <span class="pt-step"><b>3</b>${L('수강신청 · 입금', 'Enrol and pay')}</span>
            </div>
            <div class="pt-form">
              <div class="field pt-pin-field">
                <label for="pt-pin">${L('휴대폰 뒷자리 4자리', 'Last 4 digits of your phone')} <span class="req">*</span></label>
                <input id="pt-pin" type="tel" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="0000" value="${esc(postTest.pin)}" />
              </div>
              <div class="field">
                <label for="pt-name">${L('이름 (같은 뒷자리가 여러 명일 때만)', 'Name (only if several share the number)')}</label>
                <input id="pt-name" type="text" autocomplete="name" placeholder="${L('예) 김민준', 'e.g. Minjun Kim')}" value="${esc(postTest.name)}" />
              </div>
              <button type="button" class="btn btn-primary btn-lg" id="pt-go" ${postTest.busy ? 'disabled' : ''}>${postTest.busy
                ? L('조회 중…', 'Looking up…')
                : L('조회하기', 'Look up')}</button>
            </div>
            <p class="note-line">${L('연락처 전체와 이메일은 결과에 표시하지 않습니다. 이름은 첫 글자만 보여 드리고, 같은 뒷자리가 여러 명이면 이름을 함께 확인합니다.',
              'We never show your full phone number or email. Only the first letter of your name appears; if several people share the number we ask for your name.')}</p>
          </div>

          ${postTest.err ? ptErrorBox() : ''}

          ${needName ? `<div class="notice-box info"><strong>${L('이름을 함께 넣어 주세요', 'Please add your name')}</strong>
            <p>${L('같은 뒷자리로 여러 건이 있습니다. 위 이름 칸에 수강생 이름을 넣고 다시 조회해 주세요.', 'Several records share those four digits. Type the student name above and look up again.')}</p></div>` : ''}

          ${(!found && !needName && !postTest.err && postTest.res) ? `<div class="notice-box info"><strong>${L('기록을 찾지 못했습니다', 'No record found')}</strong>
            <p>${L('아직 레벨테스트를 신청하지 않으셨다면 먼저 무료 레벨테스트를 신청해 주세요. 이미 보셨다면 휴대폰 뒷자리를 다시 확인하시고, 그래도 안 되면 1:1 카톡으로 이름과 테스트 날짜를 알려 주세요.',
              'If you have not taken the level test yet, book a free one first. If you have, check the four digits and message us on KakaoTalk with your name and test date.')}</p>
            <div class="pt-help-row">
              <button type="button" class="btn btn-primary" data-action="leveltest">${L('무료 레벨테스트 신청', 'Book a free level test')}</button>
              <a class="btn btn-line" href="${esc(CFG.brand.kakaoChat)}" target="_blank" rel="noopener" data-kakao-chat>${L('1:1 카톡 문의', 'KakaoTalk chat')}</a>
            </div></div>` : ''}

          ${found ? `
          <div class="pt-record panel">
            <div class="pt-record-main">
              <div class="pt-record-top">
                <span class="badge badge-teal">${L('조회 완료', 'Found')}</span>
                ${dueBadge}
              </div>
              <h2>${esc(r.n)} ${L('님의 인터뷰 기록', '— your interview record')}</h2>
              <p class="pt-record-sub">
                ${L('분야', 'Subject')} <b>${esc(subjectNameOfId(r.pg || ''))}</b> <span class="badge badge-mint">${L('테스트 때 정한 분야 · 확정', 'from your test · confirmed')}</span>
                ${t ? ` · <b>${esc(t.n)}</b>` : ''}
              </p>
              ${left !== null && left < 0 ? `<p class="pt-record-warn">${L('결과지 수령 후 7일이 지났지만 기한은 열어 두었습니다. 아래에서 계속 수강 신청·입금하실 수 있습니다.',
                'More than seven days have passed since your result, but your enrolment stays open. You can still enrol and pay below.')}</p>` : ''}
              ${!t ? `<p class="pt-record-warn">${L('담당 선생님이 아직 정해지지 않았습니다. 시간을 고르시면 원장님이 선생님을 정해 연락드립니다.',
                'A teacher has not been assigned yet. Pick a time and the director will assign one and contact you.')}</p>` : ''}
            </div>
          </div>

          <div class="panel panel-pad pt-teacher">
            <div class="pt-teacher-row">
              <div class="pt-avatar" aria-hidden="true">👩‍🏫</div>
              <div>
                <h3>${t ? esc(t.n) : L('선생님 배정 중', 'Teacher to be assigned')}</h3>
                <p>${t ? `${esc(typeName(teacherOf(t.ty)))} · ${L('테스트를 함께 본 담당 선생님', 'the teacher who ran your test')}` : esc(typeName(rate))}</p>
                ${t ? `<p class="pt-teacher-lock"><span class="badge badge-teal">${L('테스트 강사 = 수업 강사 확정', 'the teacher who tested you becomes your class teacher')}</span></p>` : ''}
                ${t && t.st === 0 ? `<p class="pt-teacher-note">${L('이 선생님은 지금 새 학생 자동 배정을 쉬는 중이지만, 테스트를 함께 본 학생이라 이 선생님으로 신청이 들어갑니다.', 'This teacher has paused new automatic placements, but as she tested you your application goes to her.')}</p>` : ''}
              </div>
            </div>
          </div>

          ${fixed ? `
          <div class="panel panel-pad pt-fixed" id="pt-fixed">
            <div class="pt-fixed-badge">✓ ${fixed.src === 'test' ? L('테스트 신청 때 적으신 희망 수업일', 'The class time you asked for when you applied for the test') : L('이미 정해진 수업 일정', 'Your class schedule is already set')}</div>
            <div class="pt-fixed-grid">
              <div><span>${L('요일·시간', 'Day & time')}</span><b>${esc(ptDayText(fixed))} ${esc(fixed.time)}${L(' (KST)', ' (KST)')}</b></div>
              <div><span>${L('시작일', 'Start date')}</span><b>${(prc && prc.pr.start) || fixed.start ? esc(((prc && prc.pr.start) || fixed.start).replace(/-/g, '.')) : L('입금 확인 후 안내', 'after payment')}</b></div>
              <div><span>${L('담당 강사', 'Teacher')}</span><b>${t ? esc(t.n) : L('배정 중', 'to be assigned')}</b></div>
              <div><span>${L('수업 길이', 'Class length')}</span><b>${postTest.minutes}${L('분', ' min')}</b></div>
            </div>
            <p class="note-line">${fixed.src === 'test'
              ? L('레벨테스트 신청 때 적으신 희망 수업일입니다. 그대로 수강신청하시면 이 요일·시간으로 첫 수업이 잡힙니다. 시간을 바꾸시려면 1:1 카톡으로 알려 주세요.', 'This is the class time you gave when you applied for the level test. Enrol with it and your first class is set at this day and time. To change it, message us on KakaoTalk.')
              : L('테스트 때 선생님과 정한 일정입니다. 그대로 수강신청하시면 이 요일·시간으로 첫 수업이 잡힙니다. 시간을 바꾸시려면 1:1 카톡으로 알려 주세요.', 'This is the schedule you agreed with your teacher during the test. Enrol with it and your first class is set at this day and time. To change it, message us on KakaoTalk.')}</p>
          </div>` : `
          <div class="panel panel-pad pt-tt">
            <div class="pt-tt-head">
              <div>
                <h2>${L('가능한 시간표', 'Available times')}</h2>
                <p class="note-line">${t
                  ? L(`테스트를 본 <b>${t.n}</b> 선생님의 가능한 시간입니다. 이미 예약된 시간은 빼 두었습니다. 쓰고 싶은 시간을 누르면 아래 신청서에 그대로 채워집니다.`,
                    `These are the free times of <b>${t.n}</b>, the teacher who tested you. Booked times are hidden. Tap a time and it fills in the enrolment form below.`)
                  : L('선생님이 정해지기 전이라 전체 시간대를 보여 드립니다.', 'A teacher is not assigned yet, so the full timetable is shown.')}</p>
              </div>
              <div class="pt-len" role="group" aria-label="${L('수업 길이', 'Class length')}">
                ${LENGTHS.map(Ln => `<button type="button" class="pt-len-btn${postTest.minutes === Ln.minutes ? ' on' : ''}" data-pt-min="${Ln.minutes}">${esc(lengthLabel(Ln))}</button>`).join('')}
              </div>
            </div>
            ${slotsHtml ? `<div class="pt-days">${slotsHtml}</div>` : `<p class="note-line">${L('이 수업 길이로 가능한 시간이 없습니다. 다른 길이를 골라 보시거나 1:1 카톡으로 문의해 주세요.', 'No free time for this class length. Try the other length or message us on KakaoTalk.')}</p>`}
          </div>`}

          <div class="panel panel-pad pt-pay">
            <h2>${L('수강료와 입금 계좌', 'Tuition and bank transfer')}</h2>
            <div class="bank-box">
              <span class="bank-name">${esc(isEn() ? CFG.bank.bankEn : CFG.bank.bank)} · ${L('입금 계좌', 'account')}</span>
              <div class="bank-acct">${esc(CFG.bank.account)} <button type="button" class="copy-btn" data-copy-text="${esc(CFG.bank.account.replace(/-/g, ''))}">${L('복사', 'Copy')}</button></div>
              <span class="bank-holder">${L('예금주', 'Holder')} ${esc(isEn() ? CFG.bank.holderEn : CFG.bank.holder)}${CFG.bank.biz ? ` · ${esc(isEn() ? (CFG.bank.bizEn || CFG.bank.biz) : CFG.bank.biz)}` : ''}</span>
            </div>
            ${prc ? ptProrateHTML(prc) : ''}
            <ul class="pt-price-list">
              <li><span>${L('회당', 'Per class')} 30${L('분', ' min')}</span><b>${won(rate.rate[30])}</b></li>
              <li><span>${L('회당', 'Per class')} 50${L('분', ' min')}</span><b>${won(rate.rate[50])}</b></li>
              <li class="pt-price-sum"><span>${prc ? (prc.pr.canChoose && prc.pr.choice !== 'next' ? L(`다음 결제일(${prNextPayDate(prc.pr)})부터 매월`, `from the next payment date ${prNextPayDate(prc.pr)}, each month`) : L(`다음 달(${prc.pr.nextMonth}월) 1일부터 매월`, `from the 1st of ${prMonthText(prc.pr.nextMonth)}, each month`)) : L('1개월', '1 month')} · ${L(`주 ${wk}회`, `${wk}× a week`)} ${postTest.minutes}${L('분', ' min')}</span><b>${won(priceFor(wk, 1, postTest.minutes, ty))}</b></li>
            </ul>
            <p class="note-line">${L('입금이 확인되면 수업권이 활성화되고, 확인된 요일·시간에 첫 수업이 잡힙니다. 매월 1일 결제·갱신하며, 첫 달은 시작일부터 그 달 말일까지 남은 수업 횟수만큼 일할 계산합니다. 3개월·6개월 장기할인은 첫 달 일할과 따로, 다음 달 1일부터 적용됩니다.',
              'Once the transfer is confirmed your credits activate and the first class is set at the confirmed day and time. Tuition is billed and renewed on the 1st of each month; the first month is prorated by the classes left from your start date. Three- and six-month term discounts apply separately, from the 1st of the next month.')}</p>
          </div>

          <div class="pt-cta">
            <div>
              <div class="pt-cta-lbl">${fixed ? L('정해진 수업 일정', 'Fixed class schedule') : L('선택한 시간', 'Selected time')}</div>
              <div class="pt-cta-val">${fixed
                ? `${esc(ptDayText(fixed))} <b>${esc(fixed.time)}</b>${(prc && prc.pr.start) || fixed.start ? ' · ' + esc(((prc && prc.pr.start) || fixed.start).replace(/-/g, '.')) + ' ' + L('시작', 'start') : ''}`
                : hasPick ? `${esc(weekdayLabel(pick.weekday))} <b>${esc(pick.time)}</b> · ${postTest.minutes}${L('분', ' min')}` : L('시간표에서 시간을 눌러 주세요', 'Tap a time in the timetable')}</div>
            </div>
            <button type="button" class="btn btn-primary btn-lg" id="pt-enroll" ${(!hasPick || closed) ? 'disabled' : ''}>${fixed ? L('이 일정으로 확정 · 수강신청', 'Confirm this schedule · enrol') : L('이 시간으로 수강신청', 'Enrol at this time')} <span aria-hidden="true">→</span></button>
          </div>
          ${closed ? `<div class="notice-box" style="margin-top:14px"><strong>${L('지금은 이 선생님 유형의 신청이 닫혀 있습니다', 'Enrolment for this teacher type is closed')}</strong>
            <p>${L('1:1 카톡으로 문의해 주시면 안내드립니다.', 'Message us on KakaoTalk 1:1 chat and we will help.')}</p></div>` : ''}
          ` : ''}
        </div>
      </div>`;

    const goBtn = $('#pt-go');
    if (goBtn) goBtn.addEventListener('click', ptLookup);
    $$('#pt-pin, #pt-name').forEach(el => {
      if (!el) return;
      el.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); ptLookup(); } });
      el.addEventListener('input', () => {
        if (el.id === 'pt-pin') postTest.pin = String(el.value || '').replace(/[^0-9]/g, '').slice(-4);
        else postTest.name = el.value;
      });
    });
    $$('[data-pt-min]').forEach(b => b.addEventListener('click', () => {
      postTest.minutes = Number(b.dataset.ptMin) === 50 ? 50 : 30;
      postTest.pick = { weekday: '', time: '' };
      renderPostTest();
    }));
    $$('[data-pt-slot]').forEach(b => b.addEventListener('click', () => {
      const parts = String(b.dataset.ptSlot || '').split('|');
      postTest.pick = { weekday: Number(parts[0]), time: parts[1] || '' };
      postTest.startAuto = true;
      postTest.payChoice = 'bundle';
      const y = window.scrollY;
      renderPostTest();
      window.scrollTo({ top: y, behavior: 'auto' });
    }));
    wirePrChoice(postTest, renderPostTest, '#view-posttest');
    /* 첫 수업 시작일 — 바꾸면 남은 횟수·날짜 목록·첫 달 금액을 바로 다시 계산합니다. */
    const ptStartEl = $('#pt-start');
    if (ptStartEl) ptStartEl.addEventListener('change', () => {
      const days = prc ? prc.pr.days : [];
      let s = ymdOk(ptStartEl.value) ? ptStartEl.value : kstToday();
      if (s < kstToday()) s = kstToday();
      if (days.length) s = prSnapDay(s, days);
      postTest.startDate = s;
      postTest.startAuto = false;
      postTest.payChoice = 'bundle';
      const y = window.scrollY;
      renderPostTest();
      window.scrollTo({ top: y, behavior: 'auto' });
    });
    const enrollBtn = $('#pt-enroll');
    if (enrollBtn) enrollBtn.addEventListener('click', ptStartEnroll);
  }

  /* ------------------------------------------------------------------ */
  /* 로그인                                                              */
  /* ------------------------------------------------------------------ */
  function openLogin(mode, opts) {
    let tab = mode === 'admin' ? 'admin' : mode === 'teacher' ? 'teacher' : 'student';
    /* 강사 탭 안에서 ‘ID·PIN 로그인’과 ‘초대코드로 강사 등록’을 오갑니다. */
    let teacherMode = (opts && opts.register) ? 'register' : 'login';
    let inviteDraft = inviteFromUrl();
    let invitePhoto = '';   // 가입 화면에서 고른 사진(줄여서 data URL)
    const root = openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <h2>${L('로그인', 'Log in')}</h2>
      <p class="modal-sub">${L('수강생은 이름과 연락처로, 강사는 ID·PIN으로(지인은 초대코드로 등록), 관리자는 비밀번호로 들어갑니다.',
        'Students sign in with their name and phone number, teachers with an ID and PIN (friends can register with an invite code), the director with a password.')}</p>
      <div class="login-tabs">
        <button data-login-tab="student" class="${tab === 'student' ? 'on' : ''}">${L('수강생', 'Student')}</button>
        <button data-login-tab="teacher" class="${tab === 'teacher' ? 'on' : ''}">${L('강사 (Teacher)', 'Teacher')}</button>
        <button data-login-tab="admin" class="${tab === 'admin' ? 'on' : ''}">${L('관리자(원장님)', 'Admin (director)')}</button>
      </div>
      <div id="login-body"></div>
      <div class="demo-hint" id="login-demo"></div>`, { center: true });

    function demoHint() {
      const el = $('#login-demo', root);
      if (!el) return;
      el.style.display = '';
      if (tab === 'teacher' && teacherMode === 'register') {
        el.innerHTML = `<b>${L('강사 초대 등록', 'Teacher invite')}</b> — ${L('원장님께 받은 초대코드가 있어야 등록할 수 있습니다. 등록하면 바로 강사 포털로 들어갑니다.', 'You need the invite code from the director. Once registered you go straight into the teacher portal.')}`;
        return;
      }
      if (tab === 'teacher') {
        /* 강사 계정 ID·PIN 은 화면에 적지 않습니다. 계정은 config.js 에 그대로 있고, 직접 입력해 들어갑니다. */
        el.innerHTML = '';
        el.style.display = 'none';
        return;
      }
      if (tab === 'admin') {
        /* 관리자 비밀번호는 코드에 적지 않습니다 — 서버(Apps Script 속성 ADMIN_PIN)에만 있습니다. */
        el.innerHTML = `<b>${L('관리자 비밀번호', 'Admin password')}</b> — ${L('서버에 설정된 비밀번호를 입력합니다(코드에 저장하지 않음).', 'Enter the password set on the server (it is not stored in the site code).')}`;
      } else {
        el.innerHTML = `<b>${L('데모 계정', 'Demo accounts')}</b> — ${L('수강생', 'student')} <b>김민준 / 6789</b>, <b>이서연 / 4321</b><br />
          <button data-demo="student">${L('김민준으로 둘러보기', 'Look around as Kim Minjun')}</button>`;
      }
      $$('[data-demo]', el).forEach(b => b.addEventListener('click', demoLogin));
      $$('[data-demo-teacher]', el).forEach(b => b.addEventListener('click', () => {
        const login = String(b.dataset.demoTeacher || '').toLowerCase();
        const t = (state.teachers || []).find(x => String(x.login || '').toLowerCase() === login);
        if (t) loginTeacher(t.id);
        else toast(L('강사 계정을 찾지 못했습니다.', 'Teacher account not found.'), 'err');
      }));
    }

    function body() {
      const el = $('#login-body', root);
      demoHint();
      if (tab === 'teacher') {
        el.innerHTML = `
          <div class="login-tabs mode">
            <button type="button" data-tmode="login" class="${teacherMode === 'login' ? 'on' : ''}">${L('ID·PIN 로그인', 'Sign in with ID & PIN')}</button>
            <button type="button" data-tmode="register" class="${teacherMode === 'register' ? 'on' : ''}">${L('초대코드로 강사 등록', 'Register with an invite code')}</button>
          </div>
          ${teacherMode === 'register' ? teacherInviteFormHTML(inviteDraft, invitePhoto) : `
          <form class="modal-form" id="teacher-form">
            <div class="field"><label>${L('강사 ID (Teacher ID)', 'Teacher ID')}</label><input id="lt-login" type="text" placeholder="${L('예) emma', 'e.g. emma')}" autocomplete="username" /></div>
            <div class="field"><label>PIN</label><input id="lt-pin" type="password" inputmode="numeric" placeholder="${L('PIN 4자리', '4-digit PIN')}" autocomplete="current-password" /></div>
            <button class="btn btn-navy btn-block" type="submit">${L('강사 포털 들어가기 (Teacher Login)', 'Open the teacher portal')}</button>
          </form>`}`;
        $$('[data-tmode]', el).forEach(b => b.addEventListener('click', () => {
          if (teacherMode === b.dataset.tmode) return;
          teacherMode = b.dataset.tmode;
          body();
        }));
        if (teacherMode === 'register') {
          $$('#inv-subjects [data-inv-subject]', el).forEach(b => b.addEventListener('click', () => b.classList.toggle('on')));
          $$('#inv-days [data-inv-day]', el).forEach(b => b.addEventListener('click', () => b.classList.toggle('on')));
          wirePhotoPicker(el, '#inv-photo', '#inv-photo-preview', '#inv-photo-clear',
            () => invitePhoto,
            v => { invitePhoto = v; });
          const codeInput = $('#inv-code', el);
          if (codeInput) codeInput.addEventListener('input', () => { inviteDraft = codeInput.value; });
          $('#invite-form', el).addEventListener('submit', ev => { ev.preventDefault(); submitInviteRegistration(el); });
          /* 강사 유형을 바꾸면 지급 페이(수강료가 아닌 강사 페이)를 바로 보여 줍니다. */
          const typeSel = $('#inv-type', el);
          const payHint = $('#inv-pay', el);
          if (typeSel && payHint) {
            const paintPay = () => {
              const ty = typeSel.value;
              payHint.textContent = `${L('페이', 'Pay')} 30${L('분', ' min')} ${won(payOfType(ty, 30))} · 50${L('분', ' min')} ${won(payOfType(ty, 50))}`;
            };
            typeSel.addEventListener('change', paintPay);
            paintPay();
          }
          return;
        }
        $('#teacher-form', el).addEventListener('submit', async ev => {
          ev.preventDefault();
          const id = $('#lt-login').value.trim().toLowerCase();
          const pin = $('#lt-pin').value.trim();
          if (!id || !pin) { toast(L('강사 ID 또는 PIN이 맞지 않습니다.', 'Teacher ID or PIN is incorrect.'), 'err'); return; }
          let netErr = false;
          if (liveOn()) {
            try {
              const res = await liveCall('teacherLogin', { login: id, pin });
              if (res && res.ok) {
                setLiveMe(res);
                liveUpsertTeacher(res.teacher);
                loginTeacher(res.teacher.teacherId, { login: id, pin },
                  res.pending ? L('원장님 승인 대기 중입니다. 승인되면 홈페이지·시간표에 노출되고 수업용 교재·파닉스 수업가이드가 열립니다.', 'Awaiting the director’s approval. Once approved, you appear on the homepage and timetable and the textbooks and phonics guide open.') : '');
                return;
              }
              /* 예전 백엔드가 ‘등재 대기’로 답하는 경우 — 같은 안내를 보여 줍니다. */
              if (res && res.error === 'not_approved') {
                toast(res.message || L('원장님 승인 대기 중인 강사입니다. 승인되면 홈페이지·시간표에 노출되고 수업용 교재가 열립니다.', 'This teacher is awaiting the director’s approval. Once approved, the site listing and textbooks open.'), 'err');
                return;
              }
              /* 서버가 ‘네트워크 오류’로 답한 경우 — PIN 오류와 구분해 안내합니다 (2026-12-29 P1-7). */
              if (res && (res.error === 'network' || res.error === 'timeout')) netErr = true;
              /* 아이디·PIN이 없다는 답이거나 서버 오류면, 아래 테스트 계정으로 다시 확인합니다. */
            } catch (err) { netErr = true; /* 백엔드에 닿지 않으면 아래 계정으로 확인 */ }
          }
          const t = state.teachers.find(x => x.pin && String(x.login).toLowerCase() === id && String(x.pin) === pin);
          if (!t) {
            toast(netErr
              ? L('서버에 연결하지 못했습니다. 인터넷 연결을 확인하고 잠시 후 다시 시도해 주세요.', 'Could not reach the server. Check your connection and try again in a moment.')
              : L('강사 ID 또는 PIN이 맞지 않습니다.', 'Teacher ID or PIN is incorrect.'), 'err');
            return;
          }
          /* 이 브라우저에만 저장된 초대 강사면, 지금 실시간 명부로 올려 보고 그 계정으로 들어갑니다. */
          if (t.registeredVia === 'invite' && !t.live) {
            const pushed = await pushLocalInviteTeacher(t);
            if (pushed.ok && liveOn()) {
              try {
                const res2 = await liveCall('teacherLogin', { login: id, pin: pin });
                if (res2 && res2.ok) {
                  setLiveMe(res2);
                  liveUpsertTeacher(res2.teacher);
                  loginTeacher(res2.teacher.teacherId, { login: id, pin: pin },
                    res2.pending
                      ? L('이 계정을 실시간 명부에 올렸습니다. 원장님 승인만 남았습니다.', 'Your account is now on the live roster — only the director’s approval is left.')
                      : '');
                  return;
                }
              } catch (e) { /* 아래 로컬 로그인으로 */ }
            }
          }
          loginTeacher(t.id);
        });
        return;
      }
      if (tab === 'student') {
        el.innerHTML = `
          <form class="modal-form" id="login-form">
            <div class="field"><label>${L('수강생 이름', 'Student name')}</label><input id="li-name" type="text" placeholder="${L('예) 김민준', 'e.g. Maria Santos')}" autocomplete="name" /></div>
            <div class="field"><label>${L('연락처 (뒤 4자리만 입력해도 됩니다)', 'Phone (the last 4 digits are enough)')}</label><input id="li-phone" type="tel" placeholder="010-2345-6789" autocomplete="tel" /></div>
            <button class="btn btn-primary btn-block" type="submit">${L('내 강의실 들어가기', 'Open My Classroom')}</button>
          </form>`;
        $('#login-form', el).addEventListener('submit', ev => {
          ev.preventDefault();
          const name = $('#li-name').value.trim();
          const phone = $('#li-phone').value.replace(/[^0-9]/g, '');
          if (!name || !phone) { toast(L('이름과 연락처를 입력해 주세요.', 'Please enter your name and phone number.'), 'err'); return; }
          const found = state.enrollments.find(en =>
            en.student.name.replace(/\s/g, '') === name.replace(/\s/g, '') &&
            en.student.phone.replace(/[^0-9]/g, '').endsWith(phone)
          );
          if (!found) { toast(L('신청 기록을 찾지 못했습니다. 이름과 연락처를 확인해 주세요.', 'No application found with that name and number.'), 'err'); return; }
          setSession({ role: 'student', enrollmentId: found.id });
          closeModal();
          toast(L(`${found.student.name} 님, 반갑습니다.`, `Welcome, ${found.student.name}.`), 'ok');
          /* 학생 자료실에서 로그인했다면 그 자리에서 열린 목록으로 돌아갑니다. */
          if (currentRoute() === 'library') { router(); return; }
          location.hash = '#/mypage';
          if (currentRoute() === 'mypage') router();
        });
      } else {
        el.innerHTML = `
          <form class="modal-form" id="admin-form">
            <div class="field"><label>${L('관리자 비밀번호', 'Admin password')}</label><input id="li-pin" type="password" inputmode="numeric" placeholder="${L('비밀번호', 'Password')}" /></div>
            <button class="btn btn-navy btn-block" type="submit">${L('관리자 화면 열기', 'Open the admin screen')}</button>
          </form>`;
        $('#admin-form', el).addEventListener('submit', async ev => {
          ev.preventDefault();
          const pin = $('#li-pin').value.trim();
          if (!pin) { toast(L('비밀번호를 입력해 주세요.', 'Please enter the password.'), 'err'); return; }
          if (!liveOn()) { toast(L('실시간 서버에 연결되지 않아 관리자 화면을 열 수 없습니다. 잠시 후 다시 시도해 주세요.', 'The live server is unreachable, so the admin screen cannot be opened. Please try again shortly.'), 'err'); return; }
          const btn = $('#admin-form button[type=submit]', el);
          if (btn) btn.disabled = true;
          let res = null;
          try { res = await liveCall('adminCheck', { adminPin: pin }, { timeout: 15000 }); } catch (err) { res = null; }
          /* 배포 직후 Apps Script 캐시가 아직 예전 api.js 를 실행 중이면(최대 5분)
             adminCheck 가 없습니다 — 그때만 예전 방식(adminState)으로 한 번 더 확인합니다. */
          if (res && !res.ok && /unknown action/i.test(String(res.error || ''))) {
            try { const st = await liveCall('adminState', { adminPin: pin }, { timeout: 20000 }); if (st && st.ok) res = { ok: true, legacy: true }; } catch (e) { /* 아래 오류 안내로 */ }
          }
          if (btn) btn.disabled = false;
          if (!res || !res.ok) {
            if (res && res.error === 'admin_pin_unset') toast(L('서버에 관리자 비밀번호가 아직 설정되지 않았습니다. Apps Script 속성 ADMIN_PIN 을 먼저 넣어 주세요.', 'No admin password is set on the server yet. Add the Apps Script property ADMIN_PIN first.'), 'err');
            else if (res && res.error === 'admin_pin') toast(L('비밀번호가 맞지 않습니다.', 'Password is incorrect.'), 'err');
            else toast(L('서버에 연결하지 못해 비밀번호를 확인할 수 없습니다.', 'Could not reach the server to verify the password.'), 'err');
            return;
          }
          setAdminPin(pin);
          liveCache.admin = null;
          liveCache.adminError = '';
          setSession({ role: 'admin' });
          closeModal();
          toast(L('관리자 화면으로 들어왔습니다.', 'Welcome to the admin screen.'), 'ok');
          /* 메일 링크로 들어온 경우 — 입력 직후 바로 강사 리스트가 열립니다. */
          if (adminLandingTab) { adminTab = adminLandingTab; adminFocus = true; adminLandingTab = ''; }
          location.hash = '#/admin';
          if (currentRoute() === 'admin') router();
        });
      }
    }
    function demoLogin(ev) {
      const b = ev.currentTarget;
      if (b.dataset.demo === 'teacher') { loginTeacher('t_maria'); return; }
      if (b.dataset.demo === 'student') {
        setSession({ role: 'student', enrollmentId: 'en_demo1' });
        closeModal(); toast(L('김민준 님의 데모 계정입니다.', 'This is the demo account of Kim Minjun.'), 'ok');
        location.hash = '#/mypage'; if (currentRoute() === 'mypage') router();
      }
    }
    body();

    $$('[data-login-tab]', root).forEach(b => b.addEventListener('click', () => {
      tab = b.dataset.loginTab;
      $$('[data-login-tab]', root).forEach(x => x.classList.toggle('on', x === b));
      body();
    }));
  }

  function loginTeacher(teacherId, cred, notice) {
    const t = teacherById(teacherId);
    if (!t) return;
    liveCache.cred = cred ? { login: cred.login, pin: cred.pin } : null;
    setSession({ role: 'teacher', teacherId: t.id, liveLogin: cred ? cred.login : '', livePin: cred ? cred.pin : '' });
    closeModal();
    toast(isEn() ? `${t.name.en} — welcome to the teacher portal.` : `${t.name.ko} 강사님, 반갑습니다.`, 'ok');
    if (notice) setTimeout(() => toast(notice), 400);
    teacherTab = 'today';
    location.hash = '#/teacher';
    if (currentRoute() === 'teacher') router();
  }

  /* ------------------------------------------------------------------ */
  /* 초대코드 — 지인 강사가 사이트에서 스스로 등록                        */
  /*   · 초대코드 판정은 서버(Apps Script 속성 INVITE_CODE)가 합니다.     */
  /*   · 코드에 대체값을 두지 않습니다 — 서버가 응답해야 등록됩니다.      */
  /* ------------------------------------------------------------------ */
  const codeKey = s => String(s == null ? '' : s).replace(/\s+/g, '').toUpperCase();
  function inviteCodeNow() {
    const v = (state && state.inviteCode) || (CFG && CFG.inviteCode) || '';
    return String(v).trim();
  }
  function inviteMatches(input) {
    const c = codeKey(inviteCodeNow());
    return !!c && codeKey(input) === c;      // 코드가 없을 때 빈 칸이 맞는 것으로 처리하지 않습니다
  }
  function inviteFromUrl() {
    try { return String(new URLSearchParams(location.search).get('invite') || '').trim(); } catch (e) { return ''; }
  }
  /* 지인에게 보낼 초대 링크 — 코드가 링크에 담겨 입력 칸에 미리 채워집니다. */
  function inviteLink(code) {
    const base = location.origin + location.pathname;
    return `${base}?invite=${encodeURIComponent(code)}${isEn() ? '&lang=en' : ''}#/teacher`;
  }
  function inviteSubjects() { return selectableSubjects().filter(s => !s.custom).map(s => s.id); }

  /* 사진을 브라우저에서 줄여 data URL 로 — 시트 한 칸(50,000자)에 들어가게. */
  function shrinkImage(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type || '')) { reject(new Error('not_image')); return; }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('image'));
        img.onload = () => {
          const steps = [[420, 0.8], [360, 0.74], [300, 0.68], [250, 0.6], [200, 0.52]];
          let out = '';
          for (const [side, q] of steps) {
            const scale = Math.min(1, side / Math.max(img.width, img.height));
            const w = Math.max(1, Math.round(img.width * scale));
            const h = Math.max(1, Math.round(img.height * scale));
            const cv = document.createElement('canvas');
            cv.width = w; cv.height = h;
            const cx = cv.getContext('2d');
            cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, w, h);
            cx.drawImage(img, 0, 0, w, h);
            out = cv.toDataURL('image/jpeg', q);
            if (out.length <= 42000) break;
          }
          resolve(out);
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }
  function paintPhotoBox(box, dataUrl) {
    if (!box) return;
    box.innerHTML = dataUrl ? `<img src="${esc(dataUrl)}" alt="" />` : '📷';
  }
  function wirePhotoPicker(scope, inputSel, previewSel, clearSel, getValue, setValue) {
    const input = $(inputSel, scope);
    const box = $(previewSel, scope);
    const clear = $(clearSel, scope);
    if (!input) return;
    paintPhotoBox(box, getValue());
    input.addEventListener('change', () => {
      const f = input.files && input.files[0];
      if (!f) return;
      shrinkImage(f).then(url => { setValue(url); paintPhotoBox(box, url); })
        .catch(() => toast(L('사진을 읽지 못했습니다. 다른 사진으로 해 주세요.', 'Could not read that photo — please try another one.'), 'err'));
    });
    if (clear) clear.addEventListener('click', () => { setValue(''); paintPhotoBox(box, ''); input.value = ''; });
  }

  function teacherInviteFormHTML(prefillCode, prefillPhoto) {
    const hours = timeSlots().filter(t => t.endsWith(':00'));
    const from = (CFG.live && CFG.live.defaultFrom) || '10:00';
    const to = (CFG.live && CFG.live.defaultTo) || '21:00';
    return `
      <form class="modal-form invite-form" id="invite-form" novalidate>
        <div class="field full">
          <label>${L('초대코드', 'Invite code')} <span class="req">*</span></label>
          <input id="inv-code" type="text" value="${esc(prefillCode || '')}" placeholder="${L('원장님께 받은 코드', 'The code from the director')}" autocomplete="off" spellcheck="false" class="code-input" />
          <span class="hint">${L('코드가 맞으면 등록이 접수되고, 원장님 승인 후 홈페이지와 시간표에 노출됩니다.', 'With the right code your registration is received; it goes live on the site once the director approves it.')}</span>
        </div>
        <div class="field full">
          <label>${L('이름', 'Name')} <span class="req">*</span></label>
          <input id="inv-name" type="text" placeholder="${L('예) 마리아', 'e.g. Maria')}" autocomplete="name" />
        </div>
        <div class="field full">
          <label>${L('프로필 사진 (첫화면 Best Teacher 카드에 나옵니다)', 'Profile photo (shown on the Best Teacher card)')}</label>
          <div class="photo-field">
            <div class="photo-preview" id="inv-photo-preview">${prefillPhoto ? `<img src="${esc(prefillPhoto)}" alt="" />` : '📷'}</div>
            <div class="photo-actions">
              <label class="btn btn-line btn-sm" for="inv-photo">${L('사진 고르기', 'Choose a photo')}</label>
              <input class="photo-file" id="inv-photo" type="file" accept="image/*" />
              <button type="button" class="btn btn-line btn-sm" id="inv-photo-clear">${L('사진 빼기', 'Remove photo')}</button>
              <span class="hint">${L('자동으로 줄여서 저장합니다. 정면 사진이 좋아요.', 'It is resized automatically. A front-facing photo works best.')}</span>
            </div>
          </div>
        </div>
        <div class="field full">
          <label>${L('경력 (예: 8년)', 'Experience (e.g. 8 years)')}</label>
          <input id="inv-career" type="text" maxlength="40" placeholder="${L('예) 8년 / 초등 3년·성인 5년', 'e.g. 8 years')}" />
          <span class="hint">${L('원장님이 강사 리스트에서 한눈에 보는 경력입니다.', 'The director sees this experience line in the teacher list.')}</span>
        </div>
        <div class="field full">
          <label>${L('강점 · 전문분야 (한 줄)', 'Strengths · specialities (one line)')}</label>
          <input id="inv-strengths" type="text" maxlength="80" placeholder="${L('예) 회화·발음 교정, 초등 파닉스, 비즈니스 영어', 'e.g. conversation, pronunciation, phonics for kids')}" />
        </div>
        <div class="field full">
          <label>${L('자기어필 · 수업 이야기 (여러 줄)', 'Self-appeal · your teaching story (several lines)')}</label>
          <textarea id="inv-appeal" rows="5" maxlength="1200"
            placeholder="${L('예) 8년째 회화를 가르칩니다. 학생이 문장을 끝까지 말할 수 있게 기다리고, 고칠 곳은 한 번에 하나씩 짚어 드립니다.', 'e.g. I have taught conversation for eight years. I wait until you finish your sentence, then fix one thing at a time.')}"></textarea>
          <span class="hint">${L('홈페이지 Best Teacher 상세창에 학생들에게 광고·노출됩니다 (영문/국문 자유 작성)', 'Displayed to students on the homepage Best Teacher showcase — highlight your experience, certifications, and teaching style!')}</span>
        </div>
        <div class="form-row">
          <div class="field"><label>${L('강사 ID', 'Teacher ID')} <span class="req">*</span></label>
            <input id="inv-login" type="text" placeholder="${L('예) maria', 'e.g. maria')}" autocomplete="username" spellcheck="false" />
            <span class="hint">${L('영문·숫자 3~20자', '3–20 letters or numbers')}</span>
          </div>
          <div class="field"><label>${L('PIN 4자리', 'PIN (4 digits)')} <span class="req">*</span></label>
            <input id="inv-pin" type="password" inputmode="numeric" maxlength="4" placeholder="0000" autocomplete="new-password" />
          </div>
        </div>
        <div class="form-row">
          <div class="field"><label>${L('PIN 확인', 'PIN again')} <span class="req">*</span></label>
            <input id="inv-pin2" type="password" inputmode="numeric" maxlength="4" placeholder="0000" autocomplete="new-password" />
          </div>
          <div class="field"><label>${L('강사 유형', 'Teacher type')}</label>
            <select id="inv-type">${CFG.teacherTypes.map(tt => `<option value="${esc(tt.id)}">${esc(typeName(tt))}</option>`).join('')}</select>
            <span class="hint" id="inv-pay">${L('페이', 'Pay')} 30분 ${won(payOfType('ph', 30))} · 50분 ${won(payOfType('ph', 50))}</span>
          </div>
        </div>
        <div class="field full">
          <label>${L('가능한 분야', 'What I can teach')}</label>
          <div class="live-chips" id="inv-subjects">
            ${inviteSubjects().map(id => { const s = CFG.subjects.find(x => x.id === id); return `<button type="button" class="live-chip${id === 'conv' ? ' on' : ''}" data-inv-subject="${esc(id)}">${esc(bi(s, 'name'))}</button>`; }).join('')}
          </div>
        </div>
        <div class="field full">
          <label>${L('가능한 요일', 'Days I can teach')} <span class="hint" style="font-weight:700">KST</span></label>
          <div class="live-chips" id="inv-days">
            ${CFG.weekdays.map(d => `<button type="button" class="live-chip on" data-inv-day="${d.value}">${isEn() ? weekdayShort(d.value) : d.label}</button>`).join('')}
          </div>
        </div>
        <div class="form-row">
          <div class="field"><label>${L('가능 시작', 'From')}</label><select id="inv-from">${hours.map(t => `<option value="${t}" ${t === from ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
          <div class="field"><label>${L('가능 종료', 'To')}</label><select id="inv-to">${hours.map(t => `<option value="${t}" ${t === to ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        </div>
        <div class="form-row">
          <div class="field"><label>${L('카카오톡 ID / LINE ID', 'KakaoTalk / LINE ID')}</label>
            <input id="inv-kakao" type="text" placeholder="${L('예) Kakao: myid / LINE: myline', 'e.g. Kakao: myid / LINE: myline')}" autocomplete="off" />
            <span class="hint">${L('둘 다 적어도 됩니다. 수업 연결·연락에 쓰는 메신저 ID입니다.', 'You may write both. This is the messenger ID we use to reach you and run classes.')}</span>
          </div>
          <div class="field"><label>${L('연락처', 'Phone')}</label>
            <input id="inv-phone" type="tel" placeholder="${L('선택', 'optional')}" autocomplete="tel" />
            <span class="hint">${L('문자로도 연락받을 수 있는 번호입니다.', 'A number we can also text you on.')}</span>
          </div>
        </div>
        <div class="field full">
          <label>${L('이메일 (필수 — 수업·리마인더 수신용)', 'Email (required — for class & reminder alerts)')} <span class="req">*</span></label>
          <input id="inv-email" type="email" required aria-required="true" maxlength="120" placeholder="${L('예) teacher@example.com', 'e.g. teacher@example.com')}" autocomplete="email" spellcheck="false" />
          <span class="hint">${L('이메일을 반드시 적어 주세요. 원장님 승인 안내와 수업·리마인더 메일이 이 주소로 갑니다. 이메일 없이는 가입할 수 없습니다.', 'Required — the approval notice and class & reminder emails go to this address. You cannot register without an email.')}</span>
        </div>
        <button class="btn btn-primary btn-block" type="submit" id="inv-submit">${L('초대코드 확인 후 강사 등록', 'Check the code and register')}</button>
        <p class="invite-note">${L('등록하면 원장님 승인 대기로 접수됩니다. 승인되면 홈페이지 Best Teacher·시간표에 노출되고, 수업용 교재(와우파닉스 1~5권)와 파닉스 수업가이드가 함께 열립니다. ID·PIN은 다시 로그인할 때 쓰니 꼭 기억해 두세요.', 'Your registration is received as “awaiting approval”. Once the director approves, you appear on the homepage and timetable, and the class textbooks (Wow! Phonics 1–5) and the phonics teaching guide open up. Keep your ID and PIN for signing in again.')}</p>
      </form>`;
  }

  /* 초대코드로 강사 등록 — 서버가 살아 있으면 서버에, 아니면 이 브라우저에 저장 */
  async function registerTeacherByInvite(p) {
    const code = String(p.code || '').trim();
    const name = String(p.name || '').trim();
    const login = String(p.login || '').trim().toLowerCase();
    const pin = String(p.pin || '').trim();
    const email = String(p.email || '').trim().slice(0, 120);
    if (!code) return { ok: false, error: 'code_required' };
    if (!name) return { ok: false, error: 'name_required' };
    if (!/^[a-z0-9._-]{3,20}$/.test(login)) return { ok: false, error: 'login_format' };
    if (!/^[0-9]{4}$/.test(pin)) return { ok: false, error: 'pin_format' };
    /* 이메일 필수(2026-12-24 대표님 지시) — 이메일 없이는 가입할 수 없습니다. */
    if (!email) return { ok: false, error: 'email_required' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'email_format' };
    if ((state.teachers || []).some(t => String(t.login || '').toLowerCase() === login)) return { ok: false, error: 'login_dup' };

    const from = String(p.from || (CFG.live && CFG.live.defaultFrom) || '10:00');
    const to = String(p.to || (CFG.live && CFG.live.defaultTo) || '21:00');
    const availability = {};
    const slots = timeSlots().filter(t => toMin(t) >= toMin(from) && toMin(t) <= toMin(to));
    (p.days || []).forEach(d => { availability[Number(d)] = slots.slice(); });

    /* ① 실시간 DB 가 응답하면 서버가 초대코드를 확인하고 등재합니다.
       서버가 코드만이라도 확인해 주면(시트 권한 오류로 저장이 안 되어도) 아래에 이 브라우저로 저장합니다. */
    let codeOkByServer = false;
    const strengths = String(p.strengths || '').slice(0, 80);
    const appeal = String(p.appeal || '').slice(0, 1200);
    const career = String(p.career || '').slice(0, 40);
    const photo = String(p.photo || '');
    if (liveOn()) {
      try {
        const payload = {
          code, name, login, pin, type: p.type || 'ph', subjects: p.subjects || [],
          availability, kakaoId: p.kakaoId || '', phone: p.phone || '', standby: 'ON',
          strengths, appeal, photo, email, career
        };
        /* 사진이 들어가면 GET 주소가 너무 길어져 POST 로 보냅니다. */
        const res = photo.length > 1500
          ? await livePost('inviteRegisterTeacher', payload, { timeout: 40000 })
          : await liveCall('inviteRegisterTeacher', payload, { timeout: 12000 });
        if (res && res.ok && res.teacher) {
          const mapped = liveUpsertTeacher(res.teacher);
          if (mapped) {
            mapped.name = { ko: name, en: name };
            mapped.phone = p.phone || '';
            mapped.kakaoId = p.kakaoId || '';
            mapped.subjects = (p.subjects || []).slice();
            mapped.registeredVia = 'invite';
            mapped.invitedAt = new Date().toISOString();
            mapped.photo = photo;
            mapped.strengths = strengths;
            mapped.appeal = appeal;
            mapped.career = career;
            /* approved 는 서버가 준 값 그대로 둡니다(승인 대기 false). */
            mapped.featuredOnHome = true;
          }
          save();
          return { ok: true, source: 'server', teacherId: (mapped && mapped.id) || res.teacher.teacherId, cred: { login, pin } };
        }
        if (res && res.error === 'invite_code') return { ok: false, error: 'invite_code' };
        if (res && (res.error === 'email_required' || res.error === 'email_format')) return { ok: false, error: res.error };
        if (res && (res.error === 'login already used' || res.error === 'login_format' || res.error === 'pin_format' || res.error === 'name required')) {
          return { ok: false, error: res.error === 'login already used' ? 'login_dup' : res.error };
        }
        /* 서버가 초대코드를 거절하지 않았다면 코드는 맞는 것으로 봅니다.
           (이름·ID·PIN 형식이나 중복 오류까지 왔다면 코드 확인은 통과한 것입니다.)
           시트 권한 같은 서버 오류는 코드 확인으로 보지 않고, 배포된 코드로 다시 확인합니다. */
        const errText = res && res.error ? String(res.error) : '';
        if (res && (res.ok || /name required|login_format|pin_format|login already used/i.test(errText))) codeOkByServer = true;
      } catch (err) { /* 서버에 닿지 않음 — 아래 브라우저 저장으로 */ }
    }

    /* ② 브라우저 저장 — 서버 확인이 없을 때는 배포된 기본 코드(또는 관리자가 이 브라우저에서 바꾼 코드)로 확인 */
    if (!codeOkByServer && !inviteMatches(code)) return { ok: false, error: 'invite_code' };
    const pay = Object.assign({ 30: 0, 50: 0 }, ((CFG.live || {}).payByType || {})[p.type || 'ph'] || {});
    const teacher = {
      id: uid('t_inv'),
      login, pin,
      name: { ko: name, en: name },
      type: p.type || 'ph',
      place: { ko: '', en: '' },
      since: todayISO().slice(0, 7),
      pay,
      kakaoId: p.kakaoId || '',
      phone: p.phone || '',
      bio: { ko: '', en: '' },
      strengths,
      appeal,
      career,
      photo,
      featuredOnHome: true,
      subjects: (p.subjects || []).slice(),
      availability,
      standby: 'ON',
      approved: false,
      activeCount: 0,
      email,
      registeredVia: 'invite',
      invitedAt: new Date().toISOString(),
      policyAgreedAt: null,
      live: false
    };
    state.teachers.push(teacher);
    /* 서버가 확인해 준 코드는 이 브라우저에도 기억해 둡니다(서버에 못 쓸 때도 같은 코드로 등록되게). */
    if (codeOkByServer) state.inviteCode = codeKey(code);
    log(`${name} 강사 — 초대코드로 직접 등록 (ID ${login} · 이 브라우저 저장)`);
    save();
    return { ok: true, source: 'local', teacherId: teacher.id, cred: null };
  }

  /* ------------------------------------------------------------------ */
  /* 이 브라우저에만 저장된 초대 강사 계정 → 실시간 DB(시트)로 올리기     */
  /*   · 등록 때 서버에 못 닿아 브라우저에만 저장된 계정은 원장님 화면에   */
  /*     보이지 않습니다. ID·PIN·사진·경력·가능 시간을 그대로 다시 보내   */
  /*     승인 대기(approved=false) 행을 만듭니다. 승인은 원장님 몫입니다.  */
  /* ------------------------------------------------------------------ */
  const localSync = { at: 0, busy: false, error: '', login: '' };
  let localSyncTimer = null;

  async function pushLocalInviteTeacher(t) {
    if (!t || t.live || t.registeredVia !== 'invite') return { ok: false, reason: 'not_local' };
    if (!liveOn()) return { ok: false, reason: 'live_off' };
    if (localSync.busy) return { ok: false, reason: 'busy' };
    const login = String(t.login || '').trim().toLowerCase();
    const pin = String(t.pin || '').trim();
    if (!login || !/^[0-9]{4}$/.test(pin)) return { ok: false, reason: 'no_cred' };
    /* 이메일 필수 — 없으면 실시간 명부에 올릴 수 없습니다(서버도 거절합니다). */
    const email = String(t.email || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      localSync.error = 'email_required';
      localSync.at = Date.now();
      return { ok: false, reason: 'email_required' };
    }

    const name = (t.name && (t.name.en || t.name.ko)) || login;
    const availability = {};
    Object.keys(t.availability || {}).forEach(wd => {
      const slots = (t.availability[wd] || []).map(String).filter(Boolean);
      if (slots.length) availability[String(wd)] = slots;
    });
    const payload = {
      code: String(inviteCodeNow()),
      name: name, login: login, pin: pin, type: t.type || 'ph',
      subjects: (t.subjects || []).slice(),
      availability: availability,
      kakaoId: t.kakaoId || '', phone: t.phone || '', standby: 'ON',
      strengths: t.strengths || '',
      appeal: (t.appeal && typeof t.appeal === 'object')
        ? (t.appeal.en || t.appeal.ko || '')
        : (t.appeal || ''),
      photo: t.photo || '', email: email, career: t.career || '',
      place: (t.place && (t.place.en || t.place.ko)) || ''
    };

    localSync.busy = true;
    localSync.login = login;
    try {
      /* 사진이 들어가면 GET 주소가 너무 길어져 POST 로 보냅니다(등록 화면과 같은 규칙). */
      const res = String(payload.photo).length > 1500
        ? await livePost('inviteRegisterTeacher', payload, { timeout: 45000 })
        : await liveCall('inviteRegisterTeacher', payload, { timeout: 15000 });
      if (res && res.ok && res.teacher) {
        const mapped = liveUpsertTeacher(res.teacher);
        if (mapped) {
          mapped.name = { ko: name, en: name };
          mapped.phone = payload.phone;
          mapped.kakaoId = payload.kakaoId;
          mapped.subjects = payload.subjects.slice();
          mapped.photo = payload.photo;
          mapped.strengths = payload.strengths;
          mapped.appeal = payload.appeal;
          mapped.career = payload.career;
          mapped.registeredVia = 'invite';
          mapped.featuredOnHome = true;
          mapped.approved = false;   /* 서버는 승인 대기로 넣습니다 */
          mapped.live = true;
        }
        liveCache.cred = { login: login, pin: pin };
        /* 새로고침해도 이 계정으로 실시간 로그인할 수 있게 세션에도 남깁니다. */
        if (session && session.role === 'teacher' && String(session.teacherId) === String(mapped && mapped.id)) {
          setSession(Object.assign({}, session, { liveLogin: login, livePin: pin }));
        }
        save();
        localSync.error = '';
        localSync.at = Date.now();
        return { ok: true, teacherId: (mapped && mapped.id) || res.teacher.teacherId };
      }
      /* 이미 같은 ID 가 서버에 있으면(다시 등록 등) 그 계정으로 들어갈 수 있는지 봅니다. */
      const errText = String((res && (res.error || res.message)) || '');
      if (/login already used/i.test(errText)) {
        try {
          const again = await liveCall('teacherLogin', { login: login, pin: pin });
          if (again && again.ok && again.teacher) {
            liveUpsertTeacher(again.teacher);
            liveCache.cred = { login: login, pin: pin };
            setLiveMe(again);
            if (session && session.role === 'teacher' && String(session.teacherId) === String(again.teacher.teacherId)) {
              setSession(Object.assign({}, session, { liveLogin: login, livePin: pin }));
            }
            save();
            localSync.error = '';
            localSync.at = Date.now();
            return { ok: true, teacherId: again.teacher.teacherId, existing: true };
          }
        } catch (e) { /* 아래 실패로 처리 */ }
      }
      localSync.error = errText || 'server';
      localSync.at = Date.now();
      return { ok: false, reason: localSync.error };
    } catch (err) {
      localSync.error = 'network';
      localSync.at = Date.now();
      return { ok: false, reason: 'network' };
    } finally {
      localSync.busy = false;
    }
  }

  /* 포털을 열 때 한 번만 조용히 시도 — 같은 계정이 실패하면 5분 쉬었다가 다시 시도합니다. */
  function autoPushLocalTeacher(t) {
    if (!liveOn() || !t || t.live) return;
    if (localSync.busy) return;
    const login = String(t.login || '').trim().toLowerCase();
    if (localSync.login === login && localSync.at && Date.now() - localSync.at < 5 * 60 * 1000) return;
    localSync.login = login;
    clearTimeout(localSyncTimer);
    localSyncTimer = setTimeout(async () => {
      const res = await pushLocalInviteTeacher(t);
      if (!res.ok) return;
      if (session && session.role === 'teacher' && currentRoute() === 'teacher') {
        toast(L('이 계정을 실시간 명부에 올렸습니다. 원장님 승인만 남았습니다.', 'Your account is now on the live roster — only the director’s approval is left.'), 'ok');
        renderTeacher();
      }
    }, 1200);
  }

  async function submitInviteRegistration(el) {
    const val = id => { const n = $('#' + id, el); return n ? String(n.value || '').trim() : ''; };
    const btn = $('#inv-submit', el);
    const label = L('초대코드 확인 후 강사 등록', 'Check the code and register');
    const bad = msg => { toast(msg, 'err'); if (btn) { btn.disabled = false; btn.textContent = label; } return false; };

    const code = val('inv-code');
    const name = val('inv-name');
    const login = val('inv-login').toLowerCase();
    const pin = val('inv-pin');
    const pin2 = val('inv-pin2');
    const type = $('#inv-type', el) ? $('#inv-type', el).value : 'ph';
    const subjects = $$('#inv-subjects [data-inv-subject]', el).filter(b => b.classList.contains('on')).map(b => b.dataset.invSubject);
    const days = $$('#inv-days [data-inv-day]', el).filter(b => b.classList.contains('on')).map(b => Number(b.dataset.invDay));
    const from = $('#inv-from', el).value;
    const to = $('#inv-to', el).value;
    const kakaoId = val('inv-kakao');
    const phone = val('inv-phone');
    const email = val('inv-email');
    const career = val('inv-career').slice(0, 40);
    const strengths = val('inv-strengths').slice(0, 80);
    const appeal = val('inv-appeal').slice(0, 1200);
    const photoBox = $('#inv-photo-preview', el);
    const photoImg = photoBox ? photoBox.querySelector('img') : null;
    const photo = photoImg ? photoImg.getAttribute('src') || '' : '';

    if (!code) return bad(L('초대코드를 입력해 주세요.', 'Please enter the invite code.'));
    if (!name) return bad(L('이름을 입력해 주세요.', 'Please enter your name.'));
    if (!/^[a-z0-9._-]{3,20}$/.test(login)) return bad(L('강사 ID는 영문·숫자 3~20자로 정해 주세요.', 'Use 3–20 letters or numbers for the teacher ID.'));
    if (!/^[0-9]{4}$/.test(pin)) return bad(L('PIN은 숫자 4자리입니다.', 'The PIN must be 4 digits.'));
    if (pin !== pin2) return bad(L('PIN이 서로 다릅니다. 다시 확인해 주세요.', 'The two PINs do not match.'));
    if (!days.length) return bad(L('가능한 요일을 하나 이상 골라 주세요.', 'Please choose at least one day.'));
    if (!kakaoId && !phone) return bad(L('카카오톡/LINE ID나 연락처 중 하나는 적어 주세요.', 'Please leave a KakaoTalk/LINE ID or a phone number.'));
    if (!email) return bad(L('이메일을 입력해 주세요. 승인 안내와 수업·리마인더 메일을 받을 주소입니다.', 'Please enter your email — the approval notice and class & reminder emails go there.'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad(L('이메일 주소를 다시 확인해 주세요.', 'Please check the email address.'));
    if (toMin(to) < toMin(from)) return bad(L('가능 종료 시간이 시작보다 빠릅니다.', 'The end time is earlier than the start time.'));

    if (btn) { btn.disabled = true; btn.textContent = L('확인 중…', 'Checking…'); }
    const out = await registerTeacherByInvite({ code, name, login, pin, type, subjects, days, from, to, kakaoId, phone, strengths, appeal, photo, email, career });
    if (!out.ok) {
      const msg = {
        invite_code: L('초대코드가 맞지 않습니다. 원장님께 최신 초대코드를 다시 확인해 주세요.', 'That invite code does not match — please ask the director for the current code.'),
        login_dup: L('이미 쓰고 있는 강사 ID입니다. 다른 ID로 등록해 주세요.', 'That teacher ID is already taken — please choose another.'),
        login_format: L('강사 ID는 영문·숫자 3~20자로 정해 주세요.', 'Use 3–20 letters or numbers for the teacher ID.'),
        pin_format: L('PIN은 숫자 4자리입니다.', 'The PIN must be 4 digits.'),
        name_required: L('이름을 입력해 주세요.', 'Please enter your name.'),
        code_required: L('초대코드를 입력해 주세요.', 'Please enter the invite code.'),
        email_required: L('이메일을 입력해 주세요. 승인 안내와 수업·리마인더 메일을 받을 주소입니다.', 'Please enter your email — the approval notice and class & reminder emails go there.'),
        email_format: L('이메일 주소를 다시 확인해 주세요.', 'Please check the email address.')
      }[out.error] || L('등록하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'Could not register — please try again in a moment.');
      return bad(msg);
    }
    loginTeacher(out.teacherId, out.cred, out.source === 'local'
      ? L('⚠️ 서버 미연결 — 이 브라우저에만 임시 저장했습니다. 이 상태로는 원장님 화면·홈페이지에 나오지 않습니다. 새로고침 후 포털의 [실시간 명부에 올리기]로 다시 시도해 주세요.', '⚠️ Server unreachable — saved as a local temporary copy in this browser only, so the director and the home page cannot see it. Reload the page and press “Send to the live roster” in the portal to retry.')
      : L('원장님 승인 대기로 접수되었습니다. 승인되면 홈페이지·시간표에 노출되고 수업용 교재·파닉스 수업가이드가 열립니다.', 'Received as “awaiting the director’s approval”. Once approved, you appear on the homepage and timetable and the textbooks and phonics guide open.'));
  }

  function loginPrompt(kind) {
    const label = kind === 'admin' ? L('관리자 화면', 'Admin screen') : kind === 'teacher' ? L('강사 포털 (Teacher Portal)', 'Teacher Portal') : L('내 강의실', 'My Classroom');
    const icon = kind === 'admin' ? '🔐' : kind === 'teacher' ? '👩‍🏫' : '🏫';
    const desc = kind === 'admin'
      ? L('원장님 전용 화면입니다. 비밀번호를 입력해 주세요.', 'This screen is for the director. Please enter the password.')
      : kind === 'teacher'
        ? L('강사 ID와 PIN으로 들어와 가능 시간과 페이 정산서를 확인하세요.',
            'Sign in with your teacher ID and PIN to manage availability and payroll.')
        : L('수강생 본인 확인 후 이용할 수 있습니다. 신청하신 이름과 연락처로 들어와 주세요.',
            'Students sign in with the name and phone number used in their application.');
    return `
      <div class="page">
        <div class="wrap" style="max-width:560px">
          <div class="panel panel-pad" style="text-align:center;padding:48px 28px">
            <div class="done-ico" style="background:var(--brand-soft);color:var(--brand)">${icon}</div>
            <h2 style="font-size:22px;margin-bottom:10px">${label}</h2>
            <p style="color:var(--muted);font-size:14.5px">${desc}</p>
            <div class="done-actions" style="margin-top:22px">
              <button class="btn btn-primary" data-action="${kind === 'admin' ? 'admin-login' : kind === 'teacher' ? 'teacher-login' : 'login'}">${kind === 'admin' ? L('관리자 로그인', 'Admin login') : kind === 'teacher' ? L('강사 로그인 (Teacher Login)', 'Teacher login') : L('로그인', 'Log in')}</button>
              ${kind === 'teacher' ? `<button class="btn btn-line" data-action="teacher-register">${L('🔑 초대코드로 강사 등록', '🔑 Register with an invite code')}</button>` : ''}
              ${kind === 'admin' ? '' : `<a class="btn btn-line" href="#/apply">${L('수강 신청', 'Enrol')}</a>`}
            </div>
            ${kind === 'teacher' ? `<p class="note-line" style="margin-top:18px">${L('원장님께 받은 초대코드가 있으면 사이트에서 바로 강사 계정을 만들 수 있습니다.', 'With the invite code from the director you can create your teacher account right here.')}</p>` : ''}
            ${kind === 'admin' || kind === 'teacher' ? '' : `<p class="note-line" style="margin-top:18px">${L('아직 입금 전이라면, 접수 상태와 입금 안내를 로그인 후 확인할 수 있습니다.', 'If you have not paid yet, sign in to see your application status and payment details.')}</p>`}
          </div>
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* 내장 화상 수업방 (Jitsi Meet)                                       */
  /* ------------------------------------------------------------------ */
  /* 방 이름: 수강 신청 건(enrollment)마다 하나. 학생·강사가 같은 값을 계산합니다.
     수강생 ID + 담당 강사 + roomSecret 을 섞어 짧은 토큰을 만들기 때문에
     주소를 모르면 들어오기 어렵습니다. */
  function roomHash(str) {
    let h = 2166136261;
    const v = String(str);
    for (let i = 0; i < v.length; i++) { h ^= v.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  /* 강사별 고정 수업방(2026-12-22) — 인터뷰·레벨테스트·정규 수업 모두 같은 방.
     backend/api.src.js teacherRoom_ 과 같은 계산이어야 합니다. */
  /* 대표님이 직접 정한 강사 고정 방(2026-12-22): Teacher Gi 는 이미 안내한 방을 그대로 고정 방으로 씁니다. */
  const FIXED_TEACHER_ROOMS = { 'T261212223537': 'shaon-222006-1gaf8ft' };
  const LT_LEGACY_ROOMS = {
    'LT261216-004': 'shaon-216004-1gse8p4',
    'LT261221-005': 'shaon-221005-1urgo89',
    'LT261222-006': 'shaon-222006-1gaf8ft',
    'LT261222-007': 'shaon-222007-ynh6uw'
  };
  /* 무료 Jitsi 방에는 대기실이 없어 앞 수업과 겹칠 수 있습니다 — 정시 입장 안내. */
  const ROOM_OVERLAP_KO = '앞 수업이 진행 중일 수 있으니 정시(또는 1~2분 전)에 입장해 주세요.';
  const ROOM_OVERLAP_EN = 'Another class may be in session right before yours — please join right on time (or 1–2 minutes early).';
  function teacherRoomName(teacherId) {
    const id = String(teacherId || '').trim();
    if (!id) return '';
    if (FIXED_TEACHER_ROOMS[id]) return FIXED_TEACHER_ROOMS[id];
    const m = CFG.media || {};
    const who = id.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toLowerCase() || 'teacher';
    const token = roomHash('teacher|' + id + '|' + (m.roomSecret || '')).slice(0, 8);
    return `${m.roomPrefix || 'shaon'}-t-${who}-${token}`;
  }
  function roomName(e) {
    if (!e) return '';
    const id = String(e.id || '');
    if (LT_LEGACY_ROOMS[id]) return LT_LEGACY_ROOMS[id];
    if (e.teacherId) return teacherRoomName(e.teacherId);
    if (e.liveRoomName) return String(e.liveRoomName);
    const m = CFG.media || {};
    const base = `${id}|${e.teacherType || ''}|${m.roomSecret || ''}`;
    const token = roomHash(base).slice(0, 8);
    const who = id.replace(/[^a-zA-Z0-9]/g, '').slice(-6) || 'class';
    return `${m.roomPrefix || 'shaon'}-${who}-${token}`;
  }
  function roomUrlOfName(room) {
    const m = CFG.media || {};
    return `https://${m.domain || 'jitsi.riot.im'}/${encodeURIComponent(room)}`;
  }
  /* 고정 수업방 링크 한 줄 — 강사 포털·관리자 보드·학생 내 강의실 카드가 같은 모양으로 씁니다(2026-12-29).
     URL 을 그대로 보여 주고(누르면 새 탭에서 입장) [📋 복사] 로 카톡·문자에 붙여 넣을 수 있습니다. */
  function roomLinkRow(room) {
    room = String(room || '').trim();
    if (!room) return '';
    const url = roomUrlOfName(room);
    return `<div class="room-link" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px;padding:6px 9px;background:#eef4ff;border:1px solid #c9dafc;border-radius:8px;font-size:12px;line-height:1.5">
      <span aria-hidden="true">🎥</span><span style="font-weight:800;color:#1d4f91">${L('고정 수업방', 'Classroom')}</span>
      <a href="${esc(url)}" target="_blank" rel="noopener" style="color:#1d4f91;font-weight:800;text-decoration:underline;word-break:break-all">${esc(url)}</a>
      <button type="button" class="btn btn-line btn-sm" data-copy-text="${esc(url)}">📋 ${L('링크 복사', 'Copy link')}</button>
    </div>`;
  }
  /* ---- 수업 중 대기 게이트 (무료 Jitsi 대기실 대체 · 2026-12-22) ----
     학생 입장 시 강사가 다른 수업 중이면 Jitsi 로 넘기지 않고 대기 화면을 띄우고,
     강사가 수업을 끝내거나(End class) 종료 시간이 되면 저절로 입장합니다. */
  function clsTeacherId(e) { return String((e && (e.teacherId || e.matchedTeacherId)) || ''); }
  function clsKeyOf(e) { return String((e && e.id) || ''); }
  function sessionEndMs(e) {
    if (!e) return 0;
    const now = new Date(), koDay = '일월화수목금토'[now.getDay()];
    let time = '', mins = 30;
    if (e.fixed && e.fixed.time) {
      time = e.fixed.time; mins = minutesOf(e);
      if (e.fixed.weekday !== undefined && e.fixed.weekday !== null && Number(e.fixed.weekday) !== now.getDay()) return 0;
    } else {
      time = String(e.time || ''); mins = Number(e.minutes) || Number(e.duration) || 30;
      if (e.days && String(e.days).indexOf(koDay) < 0) return 0;
    }
    const m = String(time).match(/^(\d{1,2}):(\d{2})/);
    if (!m) return 0;
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(m[1]), Number(m[2]), 0, 0);
    return d.getTime() + mins * 60000;
  }
  function fmtKstHM(ms) {
    try { return new Date(ms).toLocaleTimeString('en-GB', { timeZone: 'Asia/Seoul', hour12: false }).slice(0, 5); } catch (e) { return ''; }
  }
  function clsWaitMsg(active) {
    const end = active && Number(active.e) ? fmtKstHM(Number(active.e)) : '';
    return end
      ? L(`수업 중입니다. 수업 종료 (${end})까지 잠시만 대기해 주세요.`, `Class is in session. Please wait until ${end} (KST).`)
      : L('현재 진행 중인 수업이 끝날 때까지 잠시만 대기해 주세요.', 'A class is in progress. Please wait until it ends.');
  }
  let clsWaitTimer = null;
  function stopClsWait() { if (clsWaitTimer) { clearInterval(clsWaitTimer); clsWaitTimer = null; } }
  async function enterClassroom(e, role, opts) {
    if (!e) return;
    if (role === 'teacher' || !liveOn()) { openClassroom(e, role, opts); return; }
    const tid = clsTeacherId(e), key = clsKeyOf(e);
    if (!tid || !key) { openClassroom(e, role, opts); return; }
    let res = null;
    try {
      res = await liveCall('classEnter', { teacherId: tid, key: key, name: (e.student && e.student.name) || '', end: sessionEndMs(e) }, { timeout: 8000 });
    } catch (err) { res = null; }
    if (!res || !res.ok || !res.busy) { openClassroom(e, role, opts); return; }
    showClassWait(e, role, opts, res);
  }
  function showClassWait(e, role, opts, res) {
    stopClsWait();
    const tid = clsTeacherId(e), key = clsKeyOf(e);
    openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <div style="text-align:center;padding:26px 10px 8px">
        <div style="font-size:46px">⏳</div>
        <h2 style="font-size:19px;margin:8px 0">${L('수업 중입니다', 'Class in session')}</h2>
        <p id="cls-wait-msg" style="font-size:15px;font-weight:800;color:#8a6410;line-height:1.7">${esc(clsWaitMsg(res && res.active))}</p>
        <p class="note-line">${esc(L('수업이 끝나면 이 화면이 저절로 입장으로 바뀝니다. 잠시만 기다려 주세요.', 'This screen opens the classroom automatically as soon as the class before yours ends.'))}</p>
        <div class="modal-foot" style="justify-content:center">
          <button type="button" class="btn btn-line" data-close>${L('닫기', 'Close')}</button>
        </div>
      </div>`, { center: true });
    const poll = async () => {
      if (!document.getElementById('cls-wait-msg')) {
        stopClsWait();
        if (liveOn()) liveCall('classLeave', { teacherId: tid, key: key }, { timeout: 6000 }).catch(() => {});
        return;
      }
      let r = null;
      try { r = await liveCall('classStatus', { teacherId: tid }, { timeout: 8000 }); } catch (err) { r = null; }
      if (!r || !r.ok) return;
      if (!r.active) {
        stopClsWait();
        closeModal();
        toast(L('앞 수업이 끝나 수업방으로 입장합니다.', 'The class before yours has ended — joining the classroom now.'), 'ok');
        enterClassroom(e, role, opts);
        return;
      }
      const msg = document.getElementById('cls-wait-msg');
      if (msg) msg.textContent = clsWaitMsg(r.active);
    };
    clsWaitTimer = setInterval(poll, 6000);
  }
  function roomBaseUrl(e) {
    const m = CFG.media || {};
    const room = roomName(e);
    if (m.method === 'link') {
      const tpl = m.roomUrlTemplate || m.linkUrl || '';
      if (tpl) return tpl.split('{room}').join(room);
    }
    return roomUrlOfName(room);
  }
  /* Jitsi 주소 — 1:1 수업에 맞춘 설정을 해시로 넘깁니다 (2026-12-13).
     · p2p.enabled: 1:1 이면 서버를 거치지 않고 두 사람끼리 직접 연결 → 렉이 크게 줄어듭니다.
     · enableLayerSuspension·channelLastN=1·disableSimulcast: 화면 한 개만 받으므로 부하를 덜어 냅니다.
     · 저대역폭(저사양) 모드면 360p, 보통 모드면 480p(최대 720p)로 협상합니다. */
  function roomJoinParams(displayName, opts) {
    const o = opts || {};
    const low = !!o.low;
    const h = low ? 360 : 480;
    const params = [
      'config.disableDeepLinking=true',
      'config.prejoinPageEnabled=false',
      'config.prejoinConfig.enabled=false',
      'config.requireDisplayName=false',
      'config.enableWelcomePage=false',
      'config.startWithAudioMuted=false',
      'config.startWithVideoMuted=false',
      'config.p2p.enabled=true',
      'config.enableLayerSuspension=true',
      'config.disableAudioLevels=true',
      'config.channelLastN=1',
      'config.disableSimulcast=true',
      `config.resolution=${h}`,
      `config.constraints.video.height.ideal=${h}`,
      `config.constraints.video.height.max=${low ? 360 : 720}`,
      `config.defaultLanguage=${isEn() ? 'en' : 'ko'}`,
      'config.toolbarButtons=["microphone","camera","desktop","chat","raisehand","tileview","fullscreen","settings","hangup"]',
      'interfaceConfig.SHOW_JITSI_WATERMARK=false',
      'interfaceConfig.MOBILE_APP_PROMO=false',
      'interfaceConfig.DISABLE_JOIN_LEAVE_NOTIFICATIONS=true',
      'interfaceConfig.TOOLBAR_ALWAYS_VISIBLE=false'
    ];
    if (displayName) params.push(`userInfo.displayName=${encodeURIComponent('"' + String(displayName).replace(/"/g, '') + '"')}`);
    return params.join('&');
  }
  function roomJoinUrl(e, displayName, opts) {
    const base = roomBaseUrl(e);
    if ((CFG.media || {}).method === 'link') return base;
    return `${base}#${roomJoinParams(displayName, opts)}`;
  }
  /* 방 이름을 직접 아는 곳(강사 고정 수업방 링크 등)에서 쓰는 같은 해시 URL —
     prejoin 대기화면을 건너뛰고 toolbar 의 'desktop'(화면공유) 버튼까지 켭니다 (2026-12-24). */
  function roomJoinUrlOfName(room, displayName, opts) {
    const m = CFG.media || {};
    if (m.method === 'link') {
      const tpl = m.roomUrlTemplate || m.linkUrl || '';
      return tpl ? tpl.split('{room}').join(room) : roomUrlOfName(room);
    }
    return `${roomUrlOfName(room)}#${roomJoinParams(displayName, opts)}`;
  }
  /* 모바일·태블릿 브라우저 접속 여부 (2026-12-24) — 화면공유는 PC Chrome/Edge 에서만 되므로
     수업방 모달에 안내 한 줄을 띄울지 판단합니다. PC(터치 없는 넓은 화면)에서는 false. */
  function isMobileRoomDevice() {
    try {
      const ua = navigator.userAgent || '';
      if (/Android|iPhone|iPad|iPod|Mobile|Silk|Kindle|PlayBook|Tablet|webOS|BlackBerry/i.test(ua)) return true;
      if (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1) return true; /* iPadOS 데스크톱 모드 */
      const coarse = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false;
      const touch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
      const narrow = Math.min(window.innerWidth || 0, window.innerHeight || 0) <= 820;
      return touch && (coarse || narrow);
    } catch (e) { return false; }
  }
  function classroomBtn(e, cls) {
    return `<button type="button" class="${cls || 'btn btn-primary btn-sm'}" data-join-room="${esc(e.id)}">🎥 ${L('수업방 입장', 'Join classroom')}</button>`;
  }
  function roomNotice(e) {
    const m = CFG.media || {};
    const t = teacherOfEnrollment(e);
    const kakaoId = t && t.kakaoId ? String(t.kakaoId).trim() : '';
    if (m.method === 'kakaotalk') {
      return `<div class="notice-box info">
        <strong>📱 ${L('수업은 담당 강사의 카카오톡 화상통화(페이스톡)로 진행됩니다', 'Classes run on KakaoTalk FaceTalk (video call) with your teacher')}</strong>
        <p>${esc(isEn() ? m.guideEn : m.guide)}
          ${kakaoId
            ? `<br />${L('담당 강사', 'Your teacher')}(${esc(isEn() ? t.name.en : t.name.ko)}) ${L('카카오톡 ID', 'KakaoTalk ID')} <b>${esc(kakaoId)}</b> <button type="button" class="linklike" data-copy-kakao="${esc(kakaoId)}" style="color:#1d4f91;text-decoration:underline;font-weight:800">${L('복사', 'Copy')}</button>`
            : `<br />${esc(isEn() ? m.noIdNoteEn : m.noIdNote)}`}
        </p>
      </div>`;
    }
    return `<div class="notice-box info">
      <strong>🎥 ${L('사이트 내장 화상 수업방에서 바로 수업 (별도 앱 설치 불필요)', 'Class in the built-in video room — no app to install')}</strong>
      <p>${esc(isEn() ? m.guideEn : m.guide)}<br />${esc(isEn() ? m.joinNoteEn : m.joinNote)}<br /><b style="color:#8a6410">⏰ ${esc(L(ROOM_OVERLAP_KO, ROOM_OVERLAP_EN))}</b></p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        ${classroomBtn(e)}
        <a class="btn btn-line btn-sm" href="${esc(roomJoinUrl(e, (e.student && e.student.name) || ''))}" target="_blank" rel="noopener">${L('새 창에서 열기', 'Open in a new window')}</a>
        ${kakaoId ? `<button type="button" class="btn btn-line btn-sm" data-copy-kakao="${esc(kakaoId)}">${L('카카오톡 ID 복사', 'Copy KakaoTalk ID')}</button>` : ''}
      </div>
      <p class="note-line" style="margin-top:10px">${esc(isEn() ? m.backupNoteEn : m.backupNote)}${kakaoId ? '' : ` ${esc(isEn() ? m.noIdNoteEn : m.noIdNote)}`}</p>
    </div>`;
  }
  /* 수업방 상단 시계 + 📅 스케줄/달력 패널 (2026-12-13 대표님 지시)
     · 강사·학생이 같은 화면에서 KST/PHT 시간과 수업 경과 시간을 봅니다.
     · 달력·시간표로 희망 스케줄을 보면서 맞춰 볼 수 있게 합니다. */
  function classroomClockBar(leveltest) {
    return `<div class="room-bar">
      <span class="rb-live"><i></i>${L('수업 중', 'Live')}</span>
      <span class="rb-clock" id="room-clock">KST --:--:--</span>
      <span class="rb-elapsed" id="room-elapsed">00:00</span>
      <button type="button" class="btn btn-line btn-sm rb-cal-btn" id="room-cal-toggle">📅 ${L('스케줄 / 달력', 'Schedule / calendar')}</button>
    </div>`;
  }

  function classroomScheduleHtml(leveltest) {
    const today = new Date();
    const q = L('무슨 요일, 어느 시간이 좋으세요?', 'Which days and times work best for you?');
    const notice = L('테스트 결과지는 이메일로 보내드립니다. (결과지 수령 후 7일 이내 미등록 시 재신청은 유료 테스트 5,000원)',
      'The level test result is sent by email. (If you do not enroll within 7 days of receiving it, re-application requires a paid test — KRW 5,000.)');
    return `<div class="cal-head">
        <strong>📅 ${L('스케줄 맞추기', 'Plan the schedule together')}</strong>
        <button type="button" class="cal-x" id="room-cal-close" aria-label="${L('닫기', 'Close')}">✕</button>
      </div>
      ${leveltest ? `<div class="cal-lt">🧪 ${L('레벨테스트 시간입니다', 'This is the level test')}</div>` : ''}
      <div class="cal-q">
        <b>${esc(q)}</b>
        <span>${esc(notice)}</span>
      </div>
      <div class="cal-months">${monthMiniHtml(today)}${monthMiniHtml(new Date(today.getFullYear(), today.getMonth() + 1, 1))}</div>
      <div class="cal-grid-head">
        <strong>${L('요일 · 시간 (KST)', 'Day · time (KST)')}</strong>
        <span>${L('서로 가능한 칸을 눌러 보세요', 'Tap the slots that work for you')}</span>
      </div>
      <div class="cal-grid">
        <div class="cg-corner"></div>
        ${CFG.weekdays.map(d => `<div class="cg-day">${esc(isEn() ? weekdayShort(d.value) : d.label)}</div>`).join('')}
        ${['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00'].map(t =>
          `<div class="cg-time">${t}</div>${CFG.weekdays.map(d => `<button type="button" class="cg-cell" data-slot="${d.value}|${t}" aria-pressed="false"></button>`).join('')}`).join('')}
      </div>
      <div class="cal-picked">
        <b id="cal-picked">${L('고른 시간 없음', 'No time selected')}</b>
        <button type="button" class="btn btn-line btn-sm" id="cal-pick-copy">📋 ${L('복사', 'Copy')}</button>
      </div>
      <p class="note-line" style="margin:10px 0 0;font-size:11.5px">${L('여기서 고른 시간은 화면에서만 보이는 메모입니다. 실제 신청은 수강 신청서로 접수합니다.', 'These taps are only a shared note on screen — the real request goes through the enrolment form.')}</p>`;
  }

  function monthMiniHtml(base) {
    const y = base.getFullYear(), m = base.getMonth();
    const first = new Date(y, m, 1);
    const startPad = first.getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const t = new Date();
    const isThis = (t.getFullYear() === y && t.getMonth() === m);
    const cells = [];
    for (let i = 0; i < startPad; i++) cells.push('<span class="cm-blank"></span>');
    for (let d = 1; d <= days; d++) {
      const on = isThis && t.getDate() === d;
      cells.push(`<span class="cm-day${on ? ' today' : ''}">${d}</span>`);
    }
    return `<div class="cm">
      <div class="cm-title">${y}.${String(m + 1).padStart(2, '0')}</div>
      <div class="cm-week">${['일', '월', '화', '수', '목', '금', '토'].map(x => `<span>${x}</span>`).join('')}</div>
      <div class="cm-grid">${cells.join('')}</div>
    </div>`;
  }

  function wireClassroomClock(leveltest) {
    const tick = () => {
      const el = document.getElementById('room-clock');
      if (!el) return false;
      const now = new Date();
      const kst = now.toLocaleTimeString('en-GB', { timeZone: 'Asia/Seoul', hour12: false });
      const pht = now.toLocaleTimeString('en-GB', { timeZone: 'Asia/Manila', hour12: false });
      el.textContent = `KST ${kst} · PHT ${pht}`;
      const startEl = el.closest('.room') && el.closest('.room').dataset.started;
      const started = Number(startEl || 0);
      const e2 = document.getElementById('room-elapsed');
      if (e2) {
        const sec = started ? Math.max(0, Math.floor((Date.now() - started) / 1000)) : 0;
        const mm = String(Math.floor(sec / 60)).padStart(2, '0');
        const ss = String(sec % 60).padStart(2, '0');
        e2.textContent = `⏱ ${mm}:${ss}`;
      }
      return true;
    };
    const room = document.querySelector('.modal-root .room, .room');
    if (room) room.dataset.started = String(Date.now());
    tick();
    const iv = setInterval(() => { if (!tick()) clearInterval(iv); }, 1000);

    const toggle = document.getElementById('room-cal-toggle');
    const panel = document.getElementById('room-cal');
    if (!toggle || !panel) return;
    const open = () => { panel.hidden = false; toggle.classList.add('on'); };
    const close = () => { panel.hidden = true; toggle.classList.remove('on'); };
    toggle.addEventListener('click', () => { if (panel.hidden) open(); else close(); });
    const x = document.getElementById('room-cal-close');
    if (x) x.addEventListener('click', close);
    /* 레벨테스트는 안내가 바로 보이도록 달력을 처음에 펼쳐 둡니다. */
    if (leveltest) open();
    wireSchedulePicker();
  }

  /* 달력·시간표 칸 고르기 — 수업방 패널과 ‘스케줄 보기’ 모달이 같이 씁니다. */
  function wireSchedulePicker() {
    const updatePicked = () => {
      const on = Array.from(document.querySelectorAll('.cg-cell.on'));
      const label = on.length
        ? on.map(b => {
            const [wd, time] = String(b.dataset.slot).split('|');
            const d = CFG.weekdays.find(w => String(w.value) === String(wd)) || {};
            return `${isEn() ? weekdayShort(wd) : (d.label || '')} ${time}`;
          }).join(', ')
        : L('고른 시간 없음', 'No time selected');
      const box = document.getElementById('cal-picked');
      if (box) box.textContent = label;
      return label;
    };
    document.querySelectorAll('.cg-cell').forEach(cell => cell.addEventListener('click', () => {
      cell.classList.toggle('on');
      cell.setAttribute('aria-pressed', String(cell.classList.contains('on')));
      updatePicked();
    }));
    const copy = document.getElementById('cal-pick-copy');
    if (copy) copy.addEventListener('click', () => {
      const text = updatePicked();
      if (typeof copyText === 'function') copyText(text).then(ok => toast(ok ? L('고른 시간을 복사했습니다.', 'Copied the chosen times.') : text, ok ? 'ok' : ''));
      else toast(text, 'ok');
    });
  }

  /* 📅 스케줄/달력만 따로 여는 창 — 강사 레벨테스트 카드에서 엽니다. */
  function openScheduleModal(leveltest) {
    openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <h2>📅 ${L('스케줄 / 달력', 'Schedule / calendar')}</h2>
      <p class="modal-sub">${L('학생과 화면을 보며 요일·시간을 맞춰 보세요. 결과지·수강 신청은 따로 접수합니다.', 'Match days and times with the student on screen. The result and enrolment are handled separately.')}</p>
      <div class="cal-inline">${classroomScheduleHtml(!!leveltest)}</div>`, { center: true, wide: true });
    const close = document.querySelector('.cal-inline .cal-x');
    if (close) close.addEventListener('click', closeModal);
    wireSchedulePicker();
  }

  function openClassroom(e, role, opts) {
    if (!e) return;
    const leveltest = !!(opts && opts.leveltest);
    const m = CFG.media || {};
    if (m.method === 'kakaotalk') {
      const t = teacherOfEnrollment(e);
      const kakaoId = t && t.kakaoId ? String(t.kakaoId).trim() : '';
      openModal(`
        <button class="modal-x" data-close>✕</button>
        <h2>${L('수업 연결 안내', 'How to join the class')}</h2>
        <p class="modal-sub">${esc(isEn() ? m.guideEn : m.guide)}</p>
        <div class="receipt"><div class="sum-row"><span>${L('카카오톡 ID', 'KakaoTalk ID')}</span><b>${kakaoId ? esc(kakaoId) : esc(isEn() ? m.noIdNoteEn : m.noIdNote)}</b></div></div>
        <div class="modal-foot"><button class="btn btn-line" data-close>${L('닫기', 'Close')}</button></div>`, { center: true });
      return;
    }
    const teacher = role === 'teacher' ? currentTeacher() : teacherOfEnrollment(e);
    let displayName = '';
    if (role === 'teacher') displayName = teacher ? teacherDisplayName(teacher) : '';
    else displayName = e.student.name || '';
    const room = roomName(e);
    const url = roomJoinUrl(e, displayName);
    const mobileRoom = isMobileRoomDevice();
    openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <div class="room-head">
        <div>
          <h2>${L('화상 수업방', 'Video classroom')}</h2>
          <p class="modal-sub">${esc(room)} · ${L('수업', 'class')} ${fmtDate(todayISO())}</p>
        </div>
        <div class="room-tools">
          ${role === 'teacher' ? `<button type="button" class="btn btn-primary btn-sm" id="room-end">✓ ${L('수업 종료', 'End class')}</button>` : ''}
          <a class="btn btn-line btn-sm" href="${esc(url)}" target="_blank" rel="noopener">${L('새 창에서 열기', 'Open in a new window')}</a>
          <button class="btn btn-line btn-sm" data-close>${L('닫기', 'Close')}</button>
        </div>
      </div>
      ${classroomClockBar(leveltest)}
      ${mobileRoom ? `<div class="room-mobile-tip" id="room-mobile-tip" role="alert">📱 ${L('모바일·태블릿 브라우저에서는 화면공유가 지원되지 않습니다. 교재를 띄우시려면 PC Chrome / Edge로 접속해 주세요.', 'Screen sharing isn\'t supported in mobile/tablet browsers. To share your screen, please join from a PC using Chrome or Edge.')}</div>` : ''}
      <div class="room-share-tip" id="room-share-tip" role="note">
        <span>🖥️ ${L('화면공유가 안 보이면 [새 탭에서 수업방 열기] 후 PC Chrome/Edge에서 ‘Chrome 탭’을 선택해 공유하세요.', 'If screen share isn’t visible, use [Open in new tab] and choose the “Chrome tab” to share in Chrome or Edge on a PC.')}</span>
        <a class="btn btn-primary btn-sm" id="room-open-tab" href="${esc(url)}" target="_blank" rel="noopener">🔗 ${L('새 탭에서 수업방 열기', 'Open in new tab')}</a>
      </div>
      <div class="room-ctl" id="room-ctl" role="toolbar" aria-label="${L('수업방 도구', 'Classroom tools')}">
        <button type="button" class="rctl-btn" id="room-refresh" title="${L('방을 나가지 않고 화상 연결만 다시 맺습니다 (렉 복구)', 'Reconnect the video without leaving the room (fixes lag)')}"><b>🔄</b><i>${L('연결 새로고침', 'Reconnect')}</i></button>
        <button type="button" class="rctl-btn" id="room-low" aria-pressed="false" title="${L('360p 절약 모드로 다시 연결 — 소리·화면 끊김이 줄어듭니다', 'Reconnect at 360p to keep audio and video smooth')}"><b>⚡</b><i>${L('저대역폭 360p', 'Low bandwidth')}</i></button>
        <button type="button" class="rctl-btn" id="room-book" title="${L('배정된 교재를 이 화면 위에 펼칩니다 — 수업은 그대로 이어집니다', 'Open the assigned book over this screen — the class keeps running')}"><b>📚</b><i>${L('수업 교재', 'Textbook')}</i></button>
        <span class="rctl-state" id="room-state">${L('연결 중…', 'Connecting…')}</span>
        <span class="rctl-hint">${L('음소거·카메라·화면공유는 화면 아래 Jitsi 바에서', 'Mute, camera and sharing are on the Jitsi bar below')}</span>
      </div>
      <div class="room-stage" id="room-stage">
        <iframe class="room-frame" id="room-frame" src="${esc(url)}" title="${L('화상 수업방', 'Video classroom')}" allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write; speaker-selection"></iframe>
      </div>
      <div class="room-cal" id="room-cal" hidden>${classroomScheduleHtml(leveltest)}</div>
      <p class="note-line" style="color:#8a6410;font-weight:800">⏰ ${esc(L(ROOM_OVERLAP_KO, ROOM_OVERLAP_EN))}</p>
      <p class="note-line">${esc(isEn() ? m.backupNoteEn : m.backupNote)}</p>`, { center: true, wide: true, cls: 'room' });

    /* 상단 시계(KST·PHT·수업 경과) + 📅 스케줄/달력 패널 */
    wireClassroomClock(leveltest);

    /* 강사가 수업방을 열면 ‘수업 중’ 신호를 올립니다 — 다음 학생은 대기 화면으로. */
    if (role === 'teacher' && liveOn()) {
      const tid = clsTeacherId(e) || (teacher && teacher.id) || '';
      const key = clsKeyOf(e);
      if (tid && key) liveCall('classEnter', { teacherId: tid, key: key, name: (e.student && e.student.name) || '', end: sessionEndMs(e), teacher: true }, { timeout: 8000 }).catch(() => {});
    }

    /* ===== 렉 복구 · 저대역폭 모드 · 교재 바로 열기 (2026-12-13) =====
       방(room) 이름은 그대로 두고 iframe 만 새로 붙이므로,
       나갔다 들어오지 않고 1초 안에 연결을 다시 맺습니다. */
    let roomLow = false, roomAutoDone = false;
    const stateEl = document.getElementById('room-state');
    const setRoomState = txt => { if (stateEl) stateEl.textContent = txt; };
    const lowBtn = document.getElementById('room-low');
    const paintLow = () => {
      if (!lowBtn) return;
      lowBtn.classList.toggle('is-on', roomLow);
      lowBtn.setAttribute('aria-pressed', roomLow ? 'true' : 'false');
    };
    const roomStateLabel = () => roomLow
      ? L('연결됨 · 360p 절약', 'Connected · 360p saver')
      : L('연결됨 · 480p', 'Connected · 480p');
    /* iframe 재마운트 — 새 요소로 갈아 끼워야 Jitsi 가 깨끗하게 다시 협상합니다. */
    const mountRoomFrame = () => {
      const stageBox = document.getElementById('room-stage');
      if (!stageBox) return;
      const old = stageBox.querySelector('iframe');
      if (old) { try { old.src = 'about:blank'; } catch (e) { /* 무시 */ } }
      const next = document.createElement('iframe');
      next.className = 'room-frame';
      next.id = 'room-frame';
      next.title = L('화상 수업방', 'Video classroom');
      next.setAttribute('allow', 'camera; microphone; fullscreen; display-capture; autoplay; clipboard-write; speaker-selection');
      next.addEventListener('load', () => { if (next.isConnected) setRoomState(roomStateLabel()); });
      next.src = roomJoinUrl(e, displayName, { low: roomLow });
      if (old) old.remove();
      stageBox.appendChild(next);
      setRoomState(L('다시 연결 중…', 'Reconnecting…'));
    };
    const refreshBtn = document.getElementById('room-refresh');
    if (refreshBtn) refreshBtn.addEventListener('click', () => {
      mountRoomFrame();
      toast(L('연결을 새로 고쳤습니다. 방은 그대로라 상대는 끊기지 않습니다.', 'Reconnected. The room is unchanged, so the other person stays connected.'), 'ok');
    });
    const applyLow = (on, auto) => {
      roomLow = !!on;
      paintLow();
      mountRoomFrame();
      if (auto) toast(L('렉이 감지되어 360p 절약 모드로 다시 연결했습니다. 끊김이 줄어듭니다.', 'Lag detected — reconnected in 360p saver mode to reduce stutter.'), '');
    };
    if (lowBtn) lowBtn.addEventListener('click', () => {
      if (roomLow) { roomLow = false; paintLow(); mountRoomFrame(); toast(L('보통 화질(480p)로 돌아갑니다.', 'Back to normal quality (480p).'), 'ok'); }
      else applyLow(true, false);
    });

    /* 자동 감지 — 네트워크가 느리거나(2G·절약 모드) 화면 프레임이 계속 떨어지면
       한 번만 저대역폭으로 다시 연결해 수업이 끊기지 않게 합니다. */
    (() => {
      const nav = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      const net = nav ? String(nav.effectiveType || '') : '';
      if (nav && (nav.saveData || /(^|-)2g$/.test(net)) && !roomLow) {
        roomLow = true; roomAutoDone = true; paintLow();
        setTimeout(() => { if (document.getElementById('room-stage')) { mountRoomFrame(); toast(L('네트워크가 느려 360p 절약 모드로 연결했습니다.', 'Slow network — connected in 360p saver mode.'), ''); } }, 800);
        return;
      }
      let frames = 0, t0 = performance.now(), slow = 0;
      const tick = now => {
        if (!document.getElementById('room-stage')) return;
        frames++;
        const dt = now - t0;
        if (dt >= 2000) {
          const fps = (frames * 1000) / dt;
          frames = 0; t0 = now;
          if (fps > 0 && fps < 18) slow++; else slow = 0;
          if (slow >= 2 && !roomLow && !roomAutoDone) {
            roomAutoDone = true;
            applyLow(true, true);
            return;
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    })();

    /* 📚 수업 교재 — 배정된 교재를 이 화면 위에 겹쳐 띄웁니다(수업·화상은 계속). */
    const bookBtn = document.getElementById('room-book');
    if (bookBtn) bookBtn.addEventListener('click', () => openRoomTextbooks(e, role));

    /* 수업 종료 — 레벨테스트 수업방(강사)이면 그 테스트의 결과지 작성 창으로, 정규 수업이면 필수 ‘수업 커멘트’ 입력 창으로 이동합니다. */
    const endBtn = $('#room-end');
    if (endBtn) endBtn.addEventListener('click', () => {
      const t = currentTeacher();
      const endTid = clsTeacherId(e) || (t && t.id) || '';
      if (liveOn() && endTid) liveCall('classEnd', { teacherId: endTid, key: clsKeyOf(e) }, { timeout: 8000 }).catch(() => {});
      /* 레벨테스트 수업방 종료(강사 화면에서만) → 내게 배정된 이 테스트의 결과지 작성·전송 창으로 바로 연결 (2026-12-29).
         학생 화면에는 #room-end 버튼 자체가 없고, 여기서도 role === 'teacher' 를 확인합니다. 정규 수업(bookings) 흐름은 아래 그대로. */
      if (leveltest && role === 'teacher') {
        const lt = ((liveMe() && liveMe().levelTests) || []).find(x => String(x.testId) === String(e.id));
        if (lt) { closeModal(); openReportSheet(t, lt); return; }
      }
      /* 실시간 서버 예약으로 연 수업방이면 그 예약의 오늘 커멘트를 받습니다(필수). */
      const liveB = ((liveMe() && liveMe().bookings) || []).find(x => String(x.bookingId) === String(e.id));
      closeModal();
      if (liveB) { openLiveClassComment(liveB.bookingId, todayISO()); return; }
      const b = t ? teacherLessonForEnrollment(e, t) : null;
      openLessonComment(b ? b.id : '', { enrollmentId: e.id });
    });
  }

  /* 수업방 위에 교재·자료 뷰어를 겹쳐 엽니다 — 화상 연결은 끊기지 않습니다.
     📚 목록: 자사 교재 + 강사 PDF(판서) + 이미지 미리보기 + 외부 링크 — 학생도 연결된 자료를 열 수 있습니다. */
  async function openRoomTextbooks(e, role) {
    const self = currentEnrollment ? currentEnrollment() : null;
    const enr = role === 'student' ? ((e && e.student && e.student.phone) ? e : (self || e)) : e;
    if (role === 'student') { if (liveOn()) await livePullStudentFiles(enr); }
    else if (liveOn() && tfCreds() && !tfState.loaded) await liveLoadTeacherFiles(false, true);
    const mine = assignedBooks(e).map(b => teachingBook(b.id)).filter(Boolean);
    const list = mine.length ? mine : TEACHING_BOOKS;
    const localF = filesOf(enr).filter(f => !f.bookId && f.kind !== 'book');
    const srvF = role === 'teacher' ? tfFilesForStudent(enr && enr.student && enr.student.phone) : [];
    const seen = {}, all = [];
    localF.concat(srvF).forEach(f => {
      const k = (f.serverId || f.fileId || f.url || f.id || f.name || '');
      if (!k || seen[k]) return;
      seen[k] = 1; all.push(f);
    });
    const pdfs = all.filter(f => materialKindOf(f) === 'pdf');
    const imgs = all.filter(f => materialKindOf(f) === 'image');
    const docs = all.filter(f => materialKindOf(f) === 'file');
    const links = all.filter(f => materialKindOf(f) === 'link');
    const openBook = book => openTeachingBook(book, { role: role === 'student' ? 'student' : 'teacher', name: enr && enr.student ? enr.student.name : '', stack: true });
    const pdfOpt = f => ({ role: role === 'student' ? 'student' : 'teacher', stack: true, student: role === 'student' ? enr : undefined });
    /* 강사가 연결한 자료(PDF·이미지·파일·링크)를 목록 맨 위에 — 수업 중 바로 꺼내 쓰기 쉽게.
       kind 'file'(강사 업로드 자료)만 ⬇ 다운로드 가능 — 자사 교재(📚, kind 'book')는 화면 열람 전용입니다. */
    const items = [];
    pdfs.forEach(f => items.push({ kind: 'pdf', ico: '📕', name: f.name || 'PDF', sub: L('PDF · 판서 뷰어', 'PDF · annotate'), act: L('📖 판서하며 보기', 'Annotate'), f }));
    imgs.forEach(f => items.push({ kind: 'image', ico: '🖼️', name: f.name || 'Image', sub: L('이미지 · 인라인 미리보기', 'Image preview'), act: L('🖼️ 미리보기', 'Preview'), f }));
    docs.forEach(f => items.push({ kind: 'file', ico: '📎', name: f.name || 'File', sub: L('파일 · 바로 다운로드', 'File · download'), act: L('⬇ 다운로드', 'Download'), f }));
    links.forEach(f => items.push({ kind: 'link', ico: '🔗', name: f.name || 'Link', sub: L('외부 링크 · 새 탭에서 열기', 'External link'), act: L('🔗 열기', 'Open'), f }));
    list.forEach(b => items.push({ kind: 'book', ico: '📚', name: teachingTitle(b), sub: teachingSub(b), act: L('펼치기', 'Open'), book: b }));
    if (!items.length) { toast(L('열 수 있는 교재·자료가 없습니다.', 'No textbook or material to open yet.'), ''); return; }
    if (items.length === 1) { openRoomItem(items[0], openBook, pdfOpt); return; }
    const root = openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <h2>📚 ${L('수업 교재·자료 열기', 'Open a textbook or material')}</h2>
      <p class="modal-sub">${L('교재와 자료는 이 화면 위에 펼쳐지고, 수업방은 뒤에서 그대로 이어집니다. PDF는 판서 툴바로, 이미지는 인라인 미리보기로, 외부 링크는 새 탭에서 열립니다. 선생님이 올린 자료(📕·🖼️·📎)는 ⬇ 다운로드로 내려받을 수 있고, 자사 교재(📚)는 화면 열람 전용입니다.', 'Books and materials open over this screen while the class keeps running. PDFs open with the annotation bar, images in a preview, and links in a new tab. Materials your teacher uploaded (📕·🖼️·📎) can be saved with ⬇ Download; our own textbooks (📚) are view-only.')}</p>
      ${role === 'teacher' ? `<div class="room-mat-upload" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0 0;padding:10px 12px;border:1px dashed var(--line);border-radius:12px;background:#fbfcfe">
        <button type="button" class="btn btn-primary btn-sm" id="rm-upload-btn">⬆ ${L('자료 올리기', 'Upload material')}</button>
        <input type="file" id="rm-upload-file" accept="${FILE_ACCEPT}" tabindex="-1" style="position:absolute;width:1px;height:1px;opacity:0;overflow:hidden" />
        <span class="ff-hint" style="font-size:11.5px;color:var(--muted);margin:0">${L('지금 이 수업 학생에게 바로 올라가고, 아래 목록에 바로 나타납니다. (2MB까지 · PDF·이미지·문서·음원)', 'Uploads straight to this student and shows up in the list below right away. (up to 2MB · PDF, images, documents, audio)')}</span>
      </div>` : ''}
      <ul class="file-list room-mat-list">
        ${items.map((it, i) => `<li class="file-item"><span class="fi-ico">${it.ico}</span>
          <span class="fi-main"><b>${esc(it.name)}</b><span class="fi-sub">${esc(it.sub)}</span></span>
          ${(it.f && it.kind !== 'file' && canDownloadMaterial(it.f)) ? `<button type="button" class="btn btn-line btn-sm" data-rm-dl="${i}">⬇ ${L('다운로드', 'Download')}</button>` : ''}
          <button type="button" class="btn btn-primary btn-sm" data-rm-open="${i}">${esc(it.act)}</button></li>`).join('')}
      </ul>
      <div class="modal-foot"><button class="btn btn-line" data-close>${L('닫기', 'Close')}</button></div>`, { center: true, stack: true });
    $$('[data-rm-dl]', root).forEach(b => b.addEventListener('click', () => {
      const it = items[Number(b.dataset.rmDl)];
      if (it && it.f) downloadMaterialFile(it.f, pdfOpt(it.f));
    }));
    $$('[data-rm-open]', root).forEach(b => b.addEventListener('click', () => {
      const it = items[Number(b.dataset.rmOpen)];
      closeModal();
      if (it) openRoomItem(it, openBook, pdfOpt);
    }));
    /* 강사 전용 ⬆ 자료 올리기 — 지금 수업 중인 이 학생에게 바로 올립니다(강사 포털과 같은 uploadStudentFile 경로).
       학생 화면에는 버튼 자체가 그려지지 않습니다. 올린 뒤에는 수업방 📚 목록을 즉시 다시 불러와 갱신합니다. */
    const upBtn = $('#rm-upload-btn', root), upFile = $('#rm-upload-file', root);
    if (upBtn && upFile) {
      upBtn.addEventListener('click', () => { if (!upBtn.disabled) upFile.click(); });
      upFile.addEventListener('change', async () => {
        const file = upFile.files && upFile.files[0] ? upFile.files[0] : null;
        if (!file) return;
        const t = currentTeacher();
        upBtn.disabled = true;
        upBtn.textContent = '⏳ ' + L('올리는 중…', 'Uploading…');
        const ok = await addStudentFile({
          phone: enr && enr.student ? enr.student.phone : '',
          enrollmentId: (enr && enr.id) || '',
          file, note: '', url: '',
          uploadedBy: t ? teacherDisplayName(t) : '',
          notify: false,
          studentEmail: studentEmailOf(enr),
          studentName: (enr && enr.student && enr.student.name) || '',
          paid: isPaidEnrollment(enr),
          includeCoupang: false
        });
        if (ok) {
          if (liveOn() && tfCreds()) await liveLoadTeacherFiles(true, true);
          closeModal();
          openRoomTextbooks(e, role);
        } else {
          upBtn.disabled = false;
          upBtn.textContent = '⬆ ' + L('자료 올리기', 'Upload material');
          upFile.value = '';
        }
      });
    }
  }
  function openRoomItem(it, openBook, pdfOpt) {
    if (it.kind === 'book') openBook(it.book);
    else if (it.kind === 'pdf') openPdfAnnotation(it.f, pdfOpt(it.f));
    else if (it.kind === 'image') openMaterialImage(it.f, pdfOpt(it.f));
    else if (it.kind === 'file') downloadMaterialFile(it.f, pdfOpt(it.f));
    else openMaterialLink(it.f, { stack: true });
  }

  /* 이 수강생의 오늘(없으면 가장 최근) 수업을 찾습니다. */
  function teacherLessonForEnrollment(e, t) {
    if (!e) return null;
    const list = teacherBookingsOf(t || currentTeacher())
      .filter(b => b.enrollmentId === e.id && b.status !== 'cancelled');
    return list.find(b => b.date === todayISO()) || list.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))[0] || null;
  }

  /* 서버 Comments 행 → 이 브라우저의 한 달 코멘트 캐시(state.lessonComments)에 합칩니다. */
  function cacheServerComment(c) {
    if (!c || !c.commentId) return null;
    const list = state.lessonComments || (state.lessonComments = []);
    const i = list.findIndex(x => x.serverId === c.commentId);
    const rec = {
      id: 'sv' + c.commentId, serverId: c.commentId, teacherId: c.teacherId, teacherName: c.teacherName,
      studentName: c.studentName, phone: c.studentContact, enrollmentId: c.enrollmentId,
      bookingId: c.bookingId, date: c.date, week: c.week, line1: c.line1, line2: c.line2, createdAt: c.createdAt,
      summary: c.summary || '', strength: c.strength || '', correction: c.correction || '', homework: c.homework || '',
      classTime: c.classTime || '', minutes: Number(c.minutes) || 0, month: c.month || String(c.date || '').slice(0, 7)
    };
    if (i >= 0) list[i] = rec; else list.push(rec);
    return rec;
  }

  /* 수업 커멘트 의무화(2026-12-26 대표님 지시) — 강사는 수업이 끝나면 반드시 커멘트를 남깁니다.
     · 오늘 다룬 내용(summary) 15자 이상 필수 — 없으면 완료 제출을 막습니다.
     · 잘한 점·교정·숙제는 선택이지만 월말 리뷰(수업 횟수·주요 내용·잘한 점·보완·다음 달 방향)로 자동 집계됩니다. */
  const COMMENT_MIN_CHARS = 15;
  const COMMENT_REQUIRED_MSG = 'Please submit the mandatory class comment before marking this class complete.';
  const COMMENT_CHIPS = {
    sum: 'Today we reviewed the lesson and practiced speaking with new words.',
    str: 'Good job! Pronunciation was clear and answers were confident.',
    hw: 'Homework: review today’s words and make 3 short sentences.'
  };

  /* 실시간 서버 예약 줄의 [수업 커멘트 작성 (필수)] → 예약 정보로 창을 엽니다. */
  function openLiveClassComment(bookingId, date) {
    const b = ((liveMe() && liveMe().bookings) || []).find(x => String(x.bookingId) === String(bookingId));
    if (!b) { toast(L('수업 정보를 찾지 못했습니다.', 'Could not find that class.'), 'err'); return; }
    openClassComment({
      source: 'live', bookingId: b.bookingId, enrollmentId: b.bookingId,
      date: date || todayISO(), time: String(b.time || '').slice(0, 5),
      minutes: Number(b.duration) || 30, studentName: b.studentName,
      studentAge: b.studentAge || '',
      studentContact: b.studentContact || ''
    });
  }

  /* 이 브라우저(로컬·데모) 예약의 [수업 종료·커멘트] → 같은 필수 커멘트 창을 엽니다. */
  function openLessonComment(bookingId, opts) {
    const b = findBooking(bookingId);
    const e = b ? state.enrollments.find(x => x.id === b.enrollmentId)
      : (opts && opts.enrollmentId ? state.enrollments.find(x => x.id === opts.enrollmentId) : null);
    if (!e) { toast(L('수강생 정보를 찾지 못했습니다.', 'Could not find the student.'), 'err'); return; }
    openClassComment({
      source: 'local', bookingId: b ? b.id : '', enrollmentId: e.id,
      date: b ? b.date : todayISO(), time: b ? b.time : '', minutes: minutesOf(e),
      studentName: e.student.name, studentAge: e.student.age || '', studentContact: phoneKey(e.student.phone), localBooking: b
    });
  }

  /* 수업 커멘트 작성(필수) 창 — 수업 종료·완료 처리 전에 반드시 받습니다. */
  function openClassComment(cfg) {
    const c = cfg || {};
    const isLive = c.source === 'live';
    const prev = isLive ? commentForClass(c.bookingId, c.date, c.time) : (c.localBooking && c.localBooking.comment ? c.localBooking.comment : null);
    const pv = prev || {};
    const date = c.date || todayISO();
    const time = String(c.time || '').slice(0, 5);
    const minChars = COMMENT_MIN_CHARS;
    const when = `${fmtDate(date)}${time ? ' ' + fmtTime(time) : ''}`;
    const root = openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <div class="lc-head">
        <span class="lc-tag tpc-tag">📝 ${L('수업 커멘트 작성 (필수)', 'Class comment · required')}</span>
        <h2>${esc(c.studentName || '')} ${L('님 수업', '(class)')}</h2>
        <p>${esc(when)} · ${Number(c.minutes) || 30}${L('분', ' min')}${formatAgeForTeacher(c.studentAge) ? ` · 🎂 Age: ${esc(formatAgeForTeacher(c.studentAge))}` : ''} · ${L('커멘트는 월말 학생 리포트로 자동 집계됩니다.', 'Your comment becomes part of the monthly student report.')}</p>
      </div>
      <div class="tpc-chips" role="group" aria-label="Quick templates">
        <span class="tpc-chips-label">⚡ ${L('빠른 템플릿', 'Quick templates')}</span>
        <button type="button" class="tpc-chip" data-tc-chip="sum">${L('오늘 다룬 내용', 'What we covered')}</button>
        <button type="button" class="tpc-chip" data-tc-chip="str">${L('잘한 점', 'What went well')}</button>
        <button type="button" class="tpc-chip" data-tc-chip="hw">${L('숙제·다음 방향', 'Homework / next')}</button>
      </div>
      <div class="modal-form">
        <div class="field full">
          <label for="cc-summary">${L('오늘 다룬 내용 · 수업 요약', 'Today’s lesson — what we covered')} <span class="req">${L('필수', 'required')}</span></label>
          <textarea id="cc-summary" maxlength="600" rows="3" placeholder="${L('예) 오늘은 Unit 1 지문을 읽고 핵심 단어 10개를 익혔습니다.', 'e.g. Today we read Unit 1 and learned 10 key words.')}">${esc(String(pv.summary || ''))}</textarea>
          <span class="hint tpc-count" id="cc-count">0 / ${minChars}+</span>
        </div>
        <div class="field full">
          <label for="cc-strength">${L('잘한 점', 'What went well')}</label>
          <textarea id="cc-strength" maxlength="400" rows="2" placeholder="${L('예) 긴 문장도 끝까지 소리 내어 읽었습니다.', 'e.g. Read long sentences aloud to the end.')}">${esc(String(pv.strength || pv.line1 || ''))}</textarea>
        </div>
        <div class="field full">
          <label for="cc-correction">${L('교정·보완 포인트', 'Correction & focus')}</label>
          <textarea id="cc-correction" maxlength="400" rows="2" placeholder="${L('예) th 발음을 조금 더 또렷하게 연습하면 좋습니다.', 'e.g. Practice the “th” sound a little more clearly.')}">${esc(String(pv.correction || pv.line2 || ''))}</textarea>
        </div>
        <div class="field full">
          <label for="cc-homework">${L('숙제·다음 수업 방향', 'Homework & next class')}</label>
          <textarea id="cc-homework" maxlength="400" rows="2" placeholder="${L('예) 오늘 배운 단어로 짧은 문장 3개 만들기', 'e.g. Make 3 short sentences with today’s words.')}">${esc(String(pv.homework || ''))}</textarea>
        </div>
      </div>
      <div class="tpc-err" id="cc-err" role="alert" hidden></div>
      <div class="modal-foot">
        <button type="button" class="btn btn-line" data-close>${L('취소', 'Cancel')}</button>
        <button type="button" class="btn btn-primary tpc-save" id="cc-save">✅ ${L('커멘트 저장하고 수업 완료', 'Save comment & complete class')}</button>
      </div>`, { center: true, wide: true });

    const sumEl = $('#cc-summary', root), strEl = $('#cc-strength', root), corEl = $('#cc-correction', root), hwEl = $('#cc-homework', root);
    const errEl = $('#cc-err', root), countEl = $('#cc-count', root), saveBtn = $('#cc-save', root);
    const lenOf = v => String(v || '').replace(/\s+/g, ' ').trim().length;
    const refresh = () => {
      const n = lenOf(sumEl.value);
      countEl.textContent = `${n} / ${minChars}+`;
      countEl.classList.toggle('ok', n >= minChars);
      saveBtn.classList.toggle('is-blocked', n < minChars);
      saveBtn.setAttribute('aria-disabled', n < minChars ? 'true' : 'false');
    };
    sumEl.addEventListener('input', refresh);
    refresh();
    $$('[data-tc-chip]', root).forEach(chip => chip.addEventListener('click', () => {
      const k = chip.dataset.tcChip;
      const el = k === 'sum' ? sumEl : (k === 'str' ? strEl : hwEl);
      if (!el) return;
      const txt = COMMENT_CHIPS[k] || '';
      el.value = el.value.trim() ? (el.value.trim() + ' ' + txt) : txt;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      if (k === 'sum') { refresh(); sumEl.focus(); }
    }));

    saveBtn.addEventListener('click', async () => {
      const summary = sumEl.value.replace(/\s+/g, ' ').trim();
      /* 필수 커멘트 미작성 — 완료 제출을 막고 안내를 띄웁니다. */
      if (summary.length < minChars) {
        errEl.hidden = false;
        errEl.textContent = COMMENT_REQUIRED_MSG;
        sumEl.focus();
        toast(COMMENT_REQUIRED_MSG, 'err');
        return;
      }
      const payload = {
        bookingId: c.bookingId || '', enrollmentId: c.enrollmentId || '',
        date: date, time: time, minutes: Number(c.minutes) || 0,
        studentName: c.studentName || '', studentContact: c.studentContact || '',
        summary: summary, strength: strEl.value.trim(), correction: corEl.value.trim(), homework: hwEl.value.trim()
      };
      if (isLive) {
        saveBtn.disabled = true;
        const cred = liveCache.cred || {};
        try {
          const res = await livePost('saveLessonComment', Object.assign({ login: cred.login, pin: cred.pin }, payload), { timeout: 30000 });
          if (!res || !res.ok) {
            const msg = (res && res.message) || COMMENT_REQUIRED_MSG;
            errEl.hidden = false; errEl.textContent = msg;
            toast(msg, 'err'); saveBtn.disabled = false; return;
          }
          const me = liveCache.me || (liveCache.me = {});
          const list = Array.isArray(me.comments) ? me.comments : (me.comments = []);
          const i = list.findIndex(x => x.commentId === res.comment.commentId);
          if (i >= 0) list[i] = res.comment; else list.push(res.comment);
          cacheServerComment(res.comment);
          const tid = (me.teacher && me.teacher.teacherId) || (currentTeacher() && currentTeacher().id) || '';
          if (liveOn() && tid) liveCall('classEnd', { teacherId: tid, key: c.bookingId || '' }, { timeout: 6000 }).catch(() => {});
          log(`${c.studentName} 님 ${fmtDate(date)} 수업 커멘트 저장 (필수)`);
          save();
          closeModal();
          showTeacherCheer();
          if (session && session.role === 'teacher') renderTeacher(); else renderAdmin();
        } catch (err) {
          errEl.hidden = false;
          errEl.textContent = L('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'Could not reach the server — please try again in a moment.');
          toast(errEl.textContent, 'err'); saveBtn.disabled = false;
        }
        return;
      }
      /* 이 브라우저(로컬·데모) 예약 */
      const t = currentTeacher();
      const at = new Date().toISOString();
      const rec = {
        id: uid('lc'), teacherId: t ? t.id : '', teacherName: t ? teacherDisplayName(t) : '',
        studentName: c.studentName || '', phone: phoneKey(c.studentContact || ''), enrollmentId: c.enrollmentId || '',
        bookingId: c.bookingId || '', date: date, week: mondayOf(date),
        line1: payload.strength || summary.slice(0, 200), line2: payload.correction || payload.homework || '',
        summary: summary, strength: payload.strength, correction: payload.correction, homework: payload.homework,
        classTime: time, minutes: Number(c.minutes) || 0, month: date.slice(0, 7), createdAt: at
      };
      state.lessonComments.push(rec);
      if (c.localBooking) {
        c.localBooking.comment = { summary: summary, line1: rec.line1, line2: rec.line2, strength: payload.strength, correction: payload.correction, homework: payload.homework, at: at };
        if (c.localBooking.status === 'booked' && c.localBooking.date <= todayISO()) c.localBooking.status = 'completed';
      }
      log(`${c.studentName} 님 ${fmtDate(date)} 수업 커멘트 저장 (필수)`);
      save();
      if (liveOn() && t) {
        livePost('saveLessonComment', {
          login: t.login, pin: t.pin, adminPin: (!t.login && session && session.role === 'admin') ? adminPinNow() : '',
          bookingId: c.bookingId || '', enrollmentId: c.enrollmentId || '',
          studentName: c.studentName || '', studentContact: phoneKey(c.studentContact || ''),
          date: date, time: time, minutes: Number(c.minutes) || 0,
          summary: summary, strength: payload.strength, correction: payload.correction, homework: payload.homework,
          line1: rec.line1, line2: rec.line2
        }, { timeout: 20000 }).catch(() => { });
        /* 수업 종료 — 대기 중인 다음 학생이 바로 입장할 수 있게 ‘수업 중’ 신호를 내립니다. */
        liveCall('classEnd', { teacherId: t.id || '', key: '' }, { timeout: 6000 }).catch(() => { });
      }
      closeModal();
      showTeacherCheer();
      if (session && session.role === 'teacher') renderTeacher(); else renderAdmin();
    });
  }

  /* 마무리 인사 */
  function showTeacherCheer() {
    openModal(`
      <div class="cheer-box">
        <div class="cheer-heart">♡</div>
        <h2>${L('애쓰셨어요 선생님♡', 'Great job today, Teacher ♡')}</h2>
        <p>${L('항상 감사합니다 ♡♡', 'Thank you always ♡♡')}</p>
        <p class="cheer-sub">${L('오늘 수업 커멘트가 저장되었습니다. 이 기록은 월말 학생 리포트에 자동으로 들어갑니다.', 'Your class comment is saved. It goes into the monthly student report automatically.')}</p>
        <button class="btn btn-primary" data-close>${L('확인', 'Done')}</button>
      </div>`, { center: true, cls: 'cheer' });
  }

  function mondayOf(dateStr) {
    const d = parseDate(String(dateStr || todayISO())) || new Date();
    const x = new Date(d.getTime());
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return iso(x);
  }

  /* ------------------------------------------------------------------ */
  /* 내 강의실                                                           */
  /* ------------------------------------------------------------------ */
  /* 📌 학생 필독사항 — 매월 30일까지 출결표 상호 확인 (2026-12-20 대표님 지시)
     · 2026-12-29 P1-4: 기본 접힘(details)으로 바꿔 대시보드가 첫 화면에 바로 오게 합니다. */
  function studentMustReadNotice() {
    const img = `assets/attendance-example-${isEn() ? 'en' : 'kr'}.png`;
    let open = false;
    try { open = sessionStorage.getItem('talktalk.mustread_student_open') === '1'; } catch (e) { /* ignore */ }
    return `<details class="panel panel-pad must-read must-read-student" id="student-must-read"${open ? ' open' : ''}>
      <summary class="must-read-head">
        <span class="must-read-badge">📌 ${L('필독사항', 'Must-Read Notice')}</span>
        <h2>${L('매월 30일까지 — 담당 강사와 수업 출결표를 함께 확인해 주세요', 'By the 30th of every month — confirm the attendance sheet with your teacher')}</h2>
        <span class="must-read-more">${L('자세히 보기 ▾', 'Read more ▾')}</span>
      </summary>
      <p class="must-read-lead">${L('매월 <b>30일까지</b> 마지막 수업 시간에 담당 강사와 <b>수업 출결표(출석·결석·보강·당일취소)</b>를 함께 확인해 주세요. <b>학생이 출결표 확인을 마쳐야 강사료 정산·지급이 진행</b>됩니다.',
        'By the <b>30th of every month</b>, please review and confirm the <b>Attendance &amp; Make-up Sheet</b> (completed, absent, make-up, same-day cancellations) together with your teacher during the last class of the month. <b>Monthly payout is released after you confirm the attendance sheet.</b>')}</p>
      <figure class="must-read-fig">
        <a href="${img}" target="_blank" rel="noopener" aria-label="${L('출결표 확인 예시 크게 보기', 'Open the attendance sheet example full size')}">
          <img src="${img}" alt="${L('수업 출결표 확인 예시 — 날짜·출석·보강·당일취소 상태와 확인 체크', 'Attendance &amp; make-up sheet example — dates, completed/make-up/same-day cancel status and the confirm check')}" loading="lazy" decoding="async" />
        </a>
        <figcaption>${L('눌러서 크게 보기 — 학생과 강사가 함께 확인하는 출결표 예시', 'Tap to enlarge — the attendance sheet example you check together')}</figcaption>
      </figure>
    </details>`;
  }

  function renderMyPage() {
    const view = $('#view-mypage');
    if (!session || session.role !== 'student') {
      if (session && session.role === 'admin') {
        view.innerHTML = loginPrompt('admin');
        return;
      }
      view.innerHTML = loginPrompt('student');
      return;
    }
    const e = currentEnrollment();
    if (!e) { setSession(null); view.innerHTML = loginPrompt('student'); return; }

    view.innerHTML = `
      <div class="page">
        <div class="wrap">${studentMustReadNotice()}</div>
        <div class="wrap mp-grid">
          <aside class="mp-side">
            <div class="panel mp-profile">
              <div class="mp-avatar">${esc(e.student.name.slice(0, 1))}</div>
              <div>
                <strong>${esc(e.student.name)}</strong>
                <div class="mp-plan">${esc(subjectText(e))} · ${esc(teacherNameOf(e))} · ${isEn() ? `${minutesOf(e)} min · ${e.weekly}×/week` : `${minutesOf(e)}분 · 주 ${e.weekly}회`}</div>
                <div class="tag-row" style="margin-top:8px">
                  <span class="badge ${e.status === 'active' ? 'badge-mint' : 'badge-yellow'}">${e.status === 'active' ? L('수강 중', 'Active') : L('입금 대기', 'Awaiting payment')}</span>
                  <span class="badge badge-gray">${esc(e.code)}</span>
                </div>
              </div>
            </div>
            <div class="panel mp-menu">
              ${menuBtn('dashboard', '🏠', L('대시보드', 'Dashboard'))}
              ${menuBtn('booking', '📅', L('수업 예약', 'Book a class'))}
              ${menuBtn('pass', '🎟️', L('내 수강권', 'My credits'))}
              ${menuBtn('coupons', '🎫', L('할인 쿠폰함', 'Coupons'), unusedCouponsOf(e).length)}
              ${menuBtn('books', '📚', L('내 교재', 'My textbooks'), assignedBooks(e).length)}
              ${menuBtn('files', '📎', L('학습자료', 'Materials'), filesOf(e).length)}
              ${menuBtn('profile', '👤', L('내 정보', 'My details'))}
              <button class="mp-logout" data-action="logout">${L('로그아웃', 'Log out')}</button>
            </div>
          </aside>
          <div class="mp-body" id="mp-body"></div>
        </div>
      </div>`;

    $$('.mp-menu [data-tab]').forEach(b => b.addEventListener('click', () => {
      myTab = b.dataset.tab;
      renderMyPage();
    }));
    const sr = $('#student-must-read');
    if (sr) sr.addEventListener('toggle', () => { try { sessionStorage.setItem('talktalk.mustread_student_open', sr.open ? '1' : '0'); } catch (e) { /* ignore */ } });

    const body = $('#mp-body');
    if (e.status === 'pending') {
      body.innerHTML = pendingCard(e);
      return;
    }
    if (myTab === 'booking') body.innerHTML = renderBookingTab(e);
    else if (myTab === 'pass') body.innerHTML = renderPassTab(e);
    else if (myTab === 'coupons') body.innerHTML = renderCouponsTab(e);
    else if (myTab === 'books') body.innerHTML = renderBooksTab(e);
    else if (myTab === 'files') body.innerHTML = renderFilesTab(e);
    else if (myTab === 'profile') body.innerHTML = renderProfileTab(e);
    else body.innerHTML = renderDashboard(e);

    wireLessonActions(e);
    if (myTab === 'booking') wireBooking(e);
    if (myTab === 'books') wireBookOpen();
    if (myTab === 'files') { wireFilePanels($('#mp-body'), ''); livePullStudentFiles(e); }
  }

  function wireBookOpen() {
    $$('[data-open-book]').forEach(b => b.addEventListener('click', () => {
      const book = bookById(b.dataset.openBook);
      if (book) openBook(book);
    }));
  }

  function menuBtn(tab, icon, label, count) {
    return `<button data-tab="${tab}" class="${myTab === tab ? 'on' : ''}"><span>${icon}</span>${label}${count ? `<span class="cnt">${count}</span>` : ''}</button>`;
  }

  function upcoming(e) {
    return state.bookings
      .filter(b => b.enrollmentId === e.id && b.status === 'booked' && lessonAt(b) >= new Date())
      .sort((a, b) => lessonAt(a) - lessonAt(b));
  }
  function past(e) {
    return state.bookings
      .filter(b => b.enrollmentId === e.id && (b.status === 'completed' || (b.status === 'booked' && lessonAt(b) < new Date())))
      .sort((a, b) => lessonAt(b) - lessonAt(a));
  }

  function pendingCard(e) {
    return `
      <div class="panel panel-pad" style="text-align:center;padding:40px 28px">
        <div class="done-ico" style="background:#fff6e0;color:#c98a00">⏳</div>
        <h2 style="font-size:21px">${L('입금 확인을 기다리고 있어요', 'We are waiting for your payment')}</h2>
        <p style="color:var(--muted);font-size:14.5px;margin-top:8px">${L(`${esc(e.student.name)} 님의 신청이 접수되었습니다. 관리자가 입금을 확인하면 희망 시간 중 확정된 시간으로 수업권이 활성화됩니다.`,
          `Your application has been received. Once we confirm the transfer, your credits start at the time confirmed from your choices.`)}</p>
        <div class="receipt" style="max-width:420px;margin:22px auto 0">
          <div class="sum-row"><span>${L('접수번호', 'Reference')}</span><b>${esc(e.code)}</b></div>
          <div class="sum-row"><span>${L('수업', 'Class')}</span><b>${esc(subjectText(e))} · ${isEn() ? `${minutesOf(e)} min · ${e.weekly}×/week · ${e.months} mo` : `${minutesOf(e)}분 · 주 ${e.weekly}회 · ${e.months}개월`}</b></div>
          <div class="sum-row"><span>${L('강사 유형', 'Teacher')}</span><b>${esc(teacherName(e))}</b></div>
          ${prefRows(e.prefs).map(p => `<div class="sum-row"><span>${L('희망', 'Choice')} ${p.rank}${L('순위', '')}</span><b>${prefLabel(p)}</b></div>`).join('')}
          <div class="sum-row"><span>${L('입금 금액', 'Amount')}</span><b style="color:var(--brand-d)">${won(e.totalPrice)}</b></div>
          <div class="sum-row"><span>${L('입금 계좌', 'Account')}</span><b>${esc(isEn() ? CFG.bank.bankEn : CFG.bank.bank)} ${esc(CFG.bank.account)}</b></div>
        </div>
        <p class="note-line">${L('입금자명이 다르면', 'If the transfer comes from another name, write to')} <a href="mailto:${esc(CFG.business.email)}">${esc(CFG.business.email)}</a>${L('으로 알려 주세요.', '.')}</p>
      </div>`;
  }

  function renderDashboard(e) {
    const left = creditsLeft(e);
    const pct = e.credits.total ? Math.round((left / e.credits.total) * 100) : 0;
    const list = upcoming(e);
    const next = list[0];
    const done = past(e).filter(b => b.feedback).slice(0, 3);
    const notes = past(e).filter(b => b.feedback).slice(0, 6).flatMap(b => b.feedback.expressions.map(x => ({ ...x, date: b.date })));
    const myTeacher = teacherOfEnrollment(e);
    const kakaoId = myTeacher && myTeacher.kakaoId ? String(myTeacher.kakaoId).trim() : '';

    return `
      ${e.live ? liveMatchBox(e) : ''}
      <div class="hello-card">
        <div>
          <h2>${L(`${esc(e.student.name)} 님, 안녕하세요 👋`, `Hello, ${esc(e.student.name)} 👋`)}</h2>
          <p>${esc(subjectText(e))} · ${esc(teacherNameOf(e))} · ${isEn() ? `${minutesOf(e)} min · ${e.weekly}×/week` : `${minutesOf(e)}분 · 주 ${e.weekly}회`}${e.fixed ? ` · ${L('고정', 'fixed')} ${weekdayLabel(e.fixed.weekday)} ${fmtTime(e.fixed.time)}` : ''}<br />${next ? L(`다음 수업은 ${fmtDate(next.date)} ${fmtTime(next.time)}입니다.`, `Your next class is ${fmtDate(next.date)} at ${fmtTime(next.time)}.`) : L('아직 잡힌 수업이 없습니다. 아래에서 예약해 보세요.', 'No class booked yet — book one below.')}</p>
          <div class="hello-cta">
            <button class="btn btn-white btn-sm" data-tab-jump="booking">${L('수업 예약하기', 'Book a class')}</button>
          </div>
        </div>
        <div class="credit-ring" style="--p:${pct}">
          <div class="credit-ring-in"><div><strong>${left}</strong><span>${L(`남은 수업 / ${e.credits.total}`, `left / ${e.credits.total}`)}</span></div></div>
        </div>
      </div>

      ${roomNotice(e)}

      ${unusedCouponsOf(e).length ? `<div class="notice-box ok">
        <strong>🎫 ${L(`1,000원 할인 쿠폰 ${unusedCouponsOf(e).length}장이 있습니다`, `You have ${unusedCouponsOf(e).length} × ₩1,000 discount coupon`)}</strong>
        <p>${L('강사 사정으로 당일 수업이 취소되어 발행된 쿠폰입니다. 수강 신청 결제 금액에서 1,000원이 자동으로 할인됩니다.', 'Issued when a class was cancelled by the teacher on the day. It is deducted automatically from your next enrolment.')} <button type="button" class="linklike" data-tab-jump="coupons" style="color:#0a8d78;text-decoration:underline;font-weight:800">${L('쿠폰함 보기', 'Open coupons')}</button></p>
      </div>` : ''}

      ${changePolicyBox(L('수업을 바꿀 때에는 아래 수업의 <b>‘시간 변경’</b>을 눌러 강사 가능 시간표를 확인하고, 다른 요일·시간을 클릭하면 바로 변경됩니다.',
        'To change a class, press <b>Change time</b> below, check the teacher’s available times and click another day and time.'))}

      <div class="stat-cards">
        <div class="stat-card"><span>${L('잔여 수업', 'Classes left')}</span><strong>${left}<small> / ${e.credits.total}</small></strong></div>
        <div class="stat-card"><span>${L('보강 쿠폰', 'Make-up tickets')}</span><strong>${e.coupons}<small>${L('장', '')}</small></strong></div>
        <div class="stat-card"><span>${L('연기 가능', 'Postponements')}</span><strong>${deferralsLeft(e)}<small> / ${e.deferrals.limit}</small></strong></div>
        <div class="stat-card"><span>${L('완료한 수업', 'Classes taken')}</span><strong>${past(e).filter(b => b.status === 'completed').length}<small>${L('회', '')}</small></strong></div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div><h2>${L('다가오는 수업', 'Upcoming classes')}</h2><p>${L('수업 하루 전(24시간 전)까지 시간 변경·연기가 가능합니다. 당일 취소는 불가(환불 불가)이고, 수업은 담당 강사의 카카오톡 화상통화로 진행됩니다.',
            'You can move or postpone a class up to 24 hours before it starts. A same-day cancellation is not possible and is not refunded. Classes run on your teacher’s KakaoTalk video call.')}</p></div>
          <button class="btn btn-line btn-sm" data-tab-jump="booking">${L('예약 추가', 'Book another')}</button>
        </div>
        <div class="panel-pad" style="padding-top:14px">
          ${list.length ? `<div class="lesson-list">${list.map(b => lessonRow(b, e)).join('')}</div>` : `<div class="empty"><span class="empty-ico">📅</span>${L('예약된 수업이 없습니다. 수업 예약에서 원하는 시간을 골라 주세요.', 'No class booked. Choose a time in Book a class.')}</div>`}
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div><h2>${L('수업 피드백', 'Class feedback')}</h2><p>${L('선생님이 남긴 오늘의 표현과 다음 목표입니다.', 'Today’s expressions and the next goal, written by your teacher.')}</p></div>
        </div>
        <div class="panel-pad" style="display:grid;gap:12px;padding-top:16px">
          ${done.length ? done.map(b => feedbackCard(b)).join('') : `<div class="empty"><span class="empty-ico">📝</span>${L('아직 도착한 피드백이 없습니다. 수업이 끝나면 이곳에 쌓입니다.', 'No feedback yet. It appears here after each class.')}</div>`}
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div><h2>${L('복습 노트', 'Review notes')}</h2><p>${L('배운 표현을 모아 두었습니다. 수업 전에 한 번 읽어 보세요.', 'Every expression you have learned, in one place. Read it before class.')}</p></div>
          ${notes.length ? `<button class="btn btn-line btn-sm" data-action="copy-notes">${L('전체 복사', 'Copy all')}</button>` : ''}
        </div>
        <div class="panel-pad" style="padding-top:16px">
          ${notes.length ? `<ul class="fb-expr">${notes.map(n => `<li><b>${esc(n.en)}</b><span>${esc(n.ko)}</span><span style="margin-left:auto;color:var(--muted);font-size:11.5px;white-space:nowrap">${fmtDateShort(n.date)}</span></li>`).join('')}</ul>` : `<div class="empty"><span class="empty-ico">🗂️</span>${L('복습 노트가 비어 있습니다.', 'Your review notes are empty.')}</div>`}
        </div>
      </div>`;
  }

  function lessonRow(b, e) {
    const h = hoursUntil(b);
    const blockMsg = changeBlockMessage(b);
    const sameDay = isSameDayLesson(b) && b.status === 'booked';
    const editable = !blockMsg;
    const near = h <= 24 && h > 0;
    return `
      <div class="lesson ${near ? 'next' : ''}">
        <div class="l-when">
          <strong>${fmtDateShort(b.date)}</strong>
          <span>${fmtTime(b.time)} · ${b.kind === 'makeup' ? L('보강', 'Make-up') : L('정규', 'Regular')}</span>
        </div>
        <div class="l-main">
          <strong>${esc(subjectText(e))} <span class="badge ${near ? 'badge-coral' : 'badge-gray'}">${dday(b.date)}</span></strong>
          <p>${esc(teacherName(e))} · ${esc(e.student.name)} · ${isEn() ? `${minutesOf(e)} min` : `${minutesOf(e)}분`} · ${b.kind === 'makeup' ? L('보강 수업', 'Make-up class') : L('고정 수업', 'Regular class')}</p>
          ${blockMsg ? `<p class="lesson-block">🔒 ${esc(blockMsg)}</p>` : ''}
        </div>
        <div class="l-actions">
          ${b.status === 'booked' ? classroomBtn(e) : ''}
          <button class="btn btn-line btn-sm" data-lesson-change="${b.id}" ${editable ? '' : `disabled title="${esc(blockMsg)}"`}>${L('시간 변경', 'Change time')}</button>
          <button class="btn btn-line btn-sm" data-lesson-defer="${b.id}" ${editable ? '' : `disabled title="${esc(blockMsg)}"`}>${L('수업 연기', 'Postpone')}</button>
          ${sameDay ? `<button class="btn btn-danger btn-sm" data-lesson-latecancel="${b.id}">${L('당일 취소', 'Cancel today')}</button>` : ''}
        </div>
      </div>`;
  }

  function feedbackCard(b) {
    const f = b.feedback;
    return `
      <article class="fb-card">
        <div class="fb-head">
          <strong style="font-size:14px">${fmtDate(b.date)} ${fmtTime(b.time)}</strong>
          <span class="fb-stars">${'★'.repeat(f.stars)}${'☆'.repeat(5 - f.stars)}</span>
          <span class="badge badge-mint">${L('피드백 도착', 'Feedback')}</span>
        </div>
        <p class="fb-sum">${esc(isEn() && f.summaryEn ? f.summaryEn : f.summary)}</p>
        ${f.expressions && f.expressions.length ? `<ul class="fb-expr">${f.expressions.map(x => `<li><b>${esc(x.en)}</b><span>${esc(x.ko)}</span></li>`).join('')}</ul>` : ''}
        ${f.next ? `<p class="fb-next">➡️ ${L('다음 목표', 'Next goal')}: ${esc(isEn() && f.nextEn ? f.nextEn : f.next)}</p>` : ''}
      </article>`;
  }

  /* ---------------- 수업 예약 탭 ---------------- */
  function renderBookingTab(e) {
    const dates = bookableDates();
    if (!bookingDate || !dates.includes(bookingDate)) bookingDate = dates[0];
    const dayFixed = e.fixed && Number(e.fixed.weekday) === parseDate(bookingDate).getDay() ? e.fixed.time : null;
    const slots = slotsFor(minutesOf(e), teacherOfEnrollment(e)).map(t => slotHTML(e, bookingDate, t)).join('');

    return `
      ${kstLine()}
      ${changePolicyBox(L('아래 시간표는 강사 가능 시간입니다. 다른 요일·시간을 클릭하면 바로 예약됩니다.',
        'This timetable shows when your teacher is available. Click another day and time to book it.'))}
      ${e.coupons > 0 ? `
        <div class="panel panel-pad" style="display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:linear-gradient(150deg,#fff7f1,#fffdfb);border-color:#fbe0d4">
          <div>
            <strong style="font-size:15px">🎟️ ${L(`보강 쿠폰 ${e.coupons}장이 있습니다`, `You have ${e.coupons} make-up ticket${e.coupons > 1 ? 's' : ''}`)}</strong>
            <p style="font-size:13px;color:var(--muted);margin-top:4px">${L('보강 수업으로 예약하면 쿠폰 1장이 사용되고 수업권 1회가 차감됩니다.', 'Booking a make-up class uses one ticket and one class credit.')}</p>
          </div>
          <label class="check-line" style="font-weight:700"><input type="checkbox" id="makeup-mode" ${makeupMode ? 'checked' : ''} /> ${L('보강 수업으로 예약', 'Book as a make-up class')}</label>
        </div>` : ''}

      <div class="panel">
        <div class="panel-head">
          <div><h2>${L('수업 예약', 'Book a class')}</h2><p>${L(`날짜를 고르고 원하는 시간을 눌러 주세요. 잔여 수업 ${creditsLeft(e)}회 · 보강 쿠폰 ${e.coupons}장`, `Choose a date and press a time. ${creditsLeft(e)} classes left · ${e.coupons} make-up tickets.`)}</p></div>
          <span class="badge badge-gray">${makeupMode ? L('보강 예약', 'Make-up') : L('정규 예약', 'Regular')}</span>
        </div>
        <div class="panel-pad" style="padding-top:16px">
          <div class="date-strip">
            ${dates.map(d => `
              <button class="date-chip ${d === bookingDate ? 'on' : ''}" data-date="${d}">
                <span class="dc-w">${(isEn() ? DAYS_EN : DAYS)[parseDate(d).getDay()]}</span>
                <span class="dc-d">${parseDate(d).getDate()}</span>
                <span class="dc-s">${d === todayISO() ? L('오늘', 'today') : ''}</span>
              </button>`).join('')}
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0 12px;flex-wrap:wrap">
            <strong style="font-size:14.5px">${fmtDate(bookingDate)}</strong>
            <span style="font-size:12.5px;color:var(--muted)">${L(
              `${dayFixed ? `고정 수업 ${fmtTime(dayFixed)}` : `고정 수업은 ${e.fixed ? `${weekdayLabel(e.fixed.weekday)} ${fmtTime(e.fixed.time)}` : '미정'}`} · ${minutesOf(e)}분 수업 · 회색은 예약할 수 없는 시간입니다.`,
              `${dayFixed ? `Regular class at ${fmtTime(dayFixed)}` : `Regular class: ${e.fixed ? `${weekdayLabel(e.fixed.weekday)} ${fmtTime(e.fixed.time)}` : 'not set'}`} · ${minutesOf(e)}-minute classes · grey times cannot be booked.`)}</span>
          </div>
          <div class="slot-grid">${slots}</div>
          <p class="note-line">${L('예약은 수업권 1회가 차감됩니다. 수업 하루 전(24시간 전)까지 시간 변경·연기가 가능하며, 당일 취소는 불가(환불 불가)입니다.',
            'A booking uses one class credit. Classes can be moved or postponed up to 24 hours before; a same-day cancellation is not possible and is not refunded.')}</p>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><div><h2>${L('내 예약', 'My bookings')}</h2><p>${L('다가오는 수업을 확인하고 변경·연기할 수 있습니다.', 'Check your upcoming classes and move or postpone them.')}</p></div></div>
        <div class="panel-pad" style="padding-top:14px">
          ${upcoming(e).length ? `<div class="lesson-list">${upcoming(e).map(b => lessonRow(b, e)).join('')}</div>` : `<div class="empty"><span class="empty-ico">🕒</span>${L('예약된 수업이 없습니다.', 'No class booked.')}</div>`}
        </div>
      </div>`;
  }

  function bookableDates() {
    const out = [];
    for (let i = 0; i < CFG.rules.bookingWindowDays; i++) {
      const d = addDays(new Date(), i);
      if (d.getDay() === 0) continue; // 일요일 휴무
      out.push(iso(d));
    }
    return out;
  }

  function bookingMinutes(b) {
    const en = state.enrollments.find(x => x.id === b.enrollmentId);
    return minutesOf(en);
  }
  function slotTakenByOthers(date, time, minutes, enrollmentId) {
    const me = state.enrollments.find(x => x.id === enrollmentId);
    const key = me ? teacherKeyOf(me) : '';
    return state.bookings.some(b => {
      if (b.date !== date || b.enrollmentId === enrollmentId) return false;
      if (b.status !== 'booked' && b.status !== 'completed') return false;
      const other = state.enrollments.find(x => x.id === b.enrollmentId);
      if (me && other && teacherKeyOf(other) !== key) return false;
      return spansOverlap(time, minutes, b.time, bookingMinutes(b));
    });
  }
  function fixedByOthers(date, time, minutes, enrollmentId) {
    const wd = parseDate(date).getDay();
    const me = state.enrollments.find(x => x.id === enrollmentId);
    const key = me ? teacherKeyOf(me) : '';
    return state.enrollments.some(en =>
      en.id !== enrollmentId && en.status === 'active' &&
      en.fixed && Number(en.fixed.weekday) === wd &&
      (!me || teacherKeyOf(en) === key) &&
      spansOverlap(time, minutes, en.fixed.time, minutesOf(en)));
  }
  function simBusy(date, time) {
    const k = date + time + CFG.brand.ko;
    let h = 7;
    for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) % 9973;
    return h % 9 < 2;
  }
  function slotState(e, date, time) {
    const minutes = minutesOf(e);
    const mine = state.bookings.find(b => b.enrollmentId === e.id && b.date === date && b.time === time && b.status === 'booked');
    if (mine) return { state: 'mine', booking: mine };
    if (new Date(`${date}T${time}:00`) < new Date()) return { state: 'past' };
    const ownOther = state.bookings.find(b => b.enrollmentId === e.id && b.date === date && b.status === 'booked' &&
      spansOverlap(time, minutes, b.time, minutes));
    if (ownOther) return { state: 'mine', booking: ownOther };
    if (slotTakenByOthers(date, time, minutes, e.id)) return { state: 'taken' };
    if (fixedByOthers(date, time, minutes, e.id)) return { state: 'fixed' };
    /* 담당 강사의 가능 시간(Availability)이 시간표의 기준입니다. */
    const teacher = teacherOfEnrollment(e);
    if (teacher && teacher.availability) {
      return teacherFreeFor(teacher, date, time, minutes) ? { state: 'free' } : { state: 'unavailable' };
    }
    if (simBusy(date, time)) return { state: 'busy' };
    return { state: 'free' };
  }
  function slotHTML(e, date, time) {
    const st = slotState(e, date, time);
    const len = minutesOf(e);
    if (st.state === 'mine') return `<button class="slot mine" disabled>${fmtTime(time)}<small>${L('내 수업', 'booked')}</small></button>`;
    if (st.state === 'free') return `<button class="slot" data-slot="${date}|${time}">${fmtTime(time)}<small>${L(`${len}분 가능`, `${len} min free`)}</small></button>`;
    const label = st.state === 'fixed' ? L('고정', 'regular') : st.state === 'past' ? L('지난 시간', 'past') : st.state === 'unavailable' ? L('강사 불가', 'unavailable') : L('마감', 'taken');
    return `<button class="slot busy" disabled>${fmtTime(time)}<small>${label}</small></button>`;
  }

  function wireBooking(e) {
    $$('[data-date]').forEach(b => b.addEventListener('click', () => { bookingDate = b.dataset.date; renderMyPage(); }));
    const mk = $('#makeup-mode');
    if (mk) mk.addEventListener('change', () => { makeupMode = mk.checked; renderMyPage(); });
    $$('[data-slot]').forEach(b => b.addEventListener('click', () => {
      const [date, time] = b.dataset.slot.split('|');
      openBookingConfirm(e, date, time);
    }));
  }

  function openBookingConfirm(e, date, time) {
    const kind = makeupMode && e.coupons > 0 ? 'makeup' : 'regular';
    const left = creditsLeft(e);
    if (left <= 0) { toast(L('잔여 수업권이 없습니다. 수강권을 확인해 주세요.', 'No class credits left. Please check your plan.'), 'err'); return; }
    const root = openModal(`
      <button class="modal-x" data-close>✕</button>
      <h2>${L('수업을 예약할까요?', 'Book this class?')}</h2>
      <p class="modal-sub">${L('예약하면 수업권 1회가 차감됩니다.', 'One class credit will be used.')}</p>
      <div class="receipt" style="margin:0 0 18px">
        <div class="sum-row"><span>${L('날짜', 'Date')}</span><b>${fmtDate(date)} ${fmtTime(time)}</b></div>
        <div class="sum-row"><span>${L('수업', 'Class')}</span><b>${esc(subjectText(e))} · ${isEn() ? `${minutesOf(e)} min 1:1` : `${minutesOf(e)}분 1:1`}</b></div>
        <div class="sum-row"><span>${L('구분', 'Type')}</span><b>${kind === 'makeup' ? L('보강 수업 (쿠폰 1장 사용)', 'Make-up class (1 ticket)') : L('정규 수업', 'Regular class')}</b></div>
        <div class="sum-row"><span>${L('차감 후 잔여', 'Left after booking')}</span><b>${left - 1}${L('회', '')}</b></div>
      </div>
      <div class="modal-foot">
        <button class="btn btn-line" data-close>${L('취소', 'Cancel')}</button>
        <button class="btn btn-primary" id="bk-ok">${L('예약하기', 'Book')}</button>
      </div>`, { center: true });
    $('#bk-ok', root).addEventListener('click', () => {
      const res = bookLesson(e, date, time, kind);
      closeModal();
      if (res.ok) { toast(L('수업이 예약되었습니다.', 'Class booked.'), 'ok'); renderMyPage(); }
      else toast(res.msg, 'err');
    });
  }

  function bookLesson(e, date, time, kind) {
    if (creditsLeft(e) <= 0) return { ok: false, msg: L('잔여 수업권이 없습니다.', 'No class credits left.') };
    if (kind === 'makeup' && e.coupons <= 0) return { ok: false, msg: L('보강 쿠폰이 없습니다.', 'No make-up ticket left.') };
    const st = slotState(e, date, time);
    if (st.state !== 'free') return { ok: false, msg: L('이미 예약되었거나 예약할 수 없는 시간입니다.', 'That time is already booked or cannot be booked.') };
    state.bookings.push({
      id: uid('bk'), enrollmentId: e.id, date, time, kind,
      status: 'booked', createdAt: new Date().toISOString(), feedback: null
    });
    e.credits.used += 1;
    if (kind === 'makeup') e.coupons -= 1;
    log(`${e.student.name} 님 ${fmtDate(date)} ${fmtTime(time)} ${kind === 'makeup' ? '보강' : ''}수업 예약`);
    save();
    return { ok: true };
  }

  /* ---------------- 수강권 탭 ---------------- */
  function renderPassTab(e) {
    return `
      <div class="panel panel-pad">
        <div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:flex-start">
          <div>
            <span class="badge badge-mint">${e.status === 'active' ? L('수강 중', 'Active') : L('입금 대기', 'Awaiting payment')}</span>
            <h2 style="font-size:20px;margin-top:10px">${esc(subjectText(e))}</h2>
            <p style="color:var(--muted);font-size:13.5px;margin-top:4px">${esc(teacherName(e))} · ${isEn() ? `${e.weekly}×/week · ${minutesOf(e)} min · ${e.months} mo` : `주 ${e.weekly}회 · ${minutesOf(e)}분 · ${e.months}개월`} · ${L('고정', 'fixed')} ${e.fixed ? `${weekdayLabel(e.fixed.weekday)} ${fmtTime(e.fixed.time)}` : L('미정', 'not set')}</p>
          </div>
          <div style="text-align:right">
            <div style="font-size:12.5px;color:var(--muted)">${L('남은 수업', 'Classes left')}</div>
            <div style="font-size:30px;font-weight:900;letter-spacing:-.03em">${creditsLeft(e)}<span style="font-size:14px;color:var(--muted);font-weight:700"> / ${e.credits.total}${L('회', '')}</span></div>
          </div>
        </div>
        <div style="height:10px;border-radius:999px;background:#f1f4f9;margin:18px 0 6px;overflow:hidden">
          <div style="height:100%;width:${e.credits.total ? Math.round(creditsLeft(e) / e.credits.total * 100) : 0}%;background:linear-gradient(90deg,#ff8a63,#ff5a3c);border-radius:999px"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted)">
          <span>${L(`사용 ${e.credits.used}회`, `${e.credits.used} used`)}</span><span>${L(`총 ${e.credits.total}회`, `${e.credits.total} total`)}</span>
        </div>
        <div class="stat-cards" style="margin-top:20px">
          <div class="stat-card"><span>${L('보강 쿠폰', 'Make-up tickets')}</span><strong>${e.coupons}<small>${L('장', '')}</small></strong></div>
          <div class="stat-card"><span>${L('연기 가능', 'Postponements')}</span><strong>${deferralsLeft(e)}<small>${L('회', '')}</small></strong></div>
          <div class="stat-card"><span>${L('수강 시작', 'Started')}</span><strong style="font-size:15px">${e.paidAt ? fmtDate(dateOfIso(e.paidAt)) : '-'}</strong></div>
          <div class="stat-card"><span>${L('결제 금액', 'Paid')}</span><strong style="font-size:17px">${won(e.totalPrice)}</strong></div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><div><h2>${L('결제 내역', 'Payments')}</h2><p>${L('계좌이체로 접수된 내역입니다.', 'Received by bank transfer.')}</p></div></div>
        <div class="table-wrap">
          <table class="tbl" style="min-width:520px">
            <thead><tr><th>${L('접수번호', 'Reference')}</th><th>${L('과정', 'Course')}</th><th>${L('금액', 'Amount')}</th><th>${L('상태', 'Status')}</th></tr></thead>
            <tbody>
              <tr>
                <td>${esc(e.code)}</td>
                <td>${esc(subjectText(e))} · ${isEn() ? `${minutesOf(e)} min · ${e.weekly}×/week · ${e.months} mo` : `${minutesOf(e)}분 · 주 ${e.weekly}회 · ${e.months}개월`}</td>
                <td class="num">${won(e.totalPrice)}</td>
                <td><span class="badge ${e.status === 'active' ? 'badge-mint' : 'badge-yellow'}">${e.status === 'active' ? L('입금 확인', 'Paid') : L('입금 대기', 'Awaiting payment')}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel panel-pad">
        <h3 style="font-size:15.5px;margin-bottom:10px">${L('수업 변경 규칙', 'Class change rules')}</h3>
        <ul class="pay-steps">
          <li><i>·</i><span>${L('수업 하루 전(24시간 전)까지 시간 변경·연기·취소가 가능합니다. <b>당일 취소는 불가(환불 불가)</b>입니다.',
            'Classes can be moved, postponed or cancelled up to 24 hours before. <b>A same-day cancellation is not possible and is not refunded.</b>')}</span></li>
          <li><i>·</i><span>${L(`연기하면 수업권이 돌아오고 보강 쿠폰 1장이 생깁니다. (한 달 ${e.deferrals.limit}회까지)`,
            `Postponing returns one class credit and adds one make-up ticket (up to ${e.deferrals.limit} a month).`)}</span></li>
          <li><i>·</i><span>${L('보강 쿠폰으로는 정규 시간이 아니어도 원하는 빈 시간에 수업을 잡을 수 있습니다.',
            'A make-up ticket can be used at any free time, not only your fixed time.')}</span></li>
          <li><i>·</i><span>${L('<b>고정 시간표 (1개월 기준)</b> — 한 번 정한 요일·시간은 1개월(4주) 동안 그대로 진행됩니다. 매 수업마다 시간을 바꾸는 것은 원칙적으로 불가하며, 출석 체크 등 꼭 필요한 경우에만 담당 강사·학원을 통해 조율합니다.',
            '<b>Fixed monthly schedule</b> — your days and time stay the same for one month (4 weeks). Changing the time of each individual class is not permitted in principle; when it is genuinely needed (attendance tracking and the like) it is arranged through your teacher or the school.')}</span></li>
          <li><i>·</i><span>${L('<b>다음 달 시간표</b> — 다음 달 요일·시간을 바꾸려면 <b>매월 마지막 주</b>에 담당 선생님과 상의해 조정해 주세요.',
            '<b>Next month’s schedule</b> — to change your days or time for the following month, talk it over with your teacher during the <b>last week of each month</b>.')}</span></li>
          <li><i>·</i><span>${L('환불', 'Refunds')}: ${esc(isEn() ? CFG.notes.refundEn : CFG.notes.refund)}</span></li>
        </ul>
        <div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">
          <a class="btn btn-primary btn-sm" href="#/apply">${L('수강 연장 · 추가 신청', 'Extend or add classes')}</a>
          <a class="btn btn-line btn-sm" href="mailto:${esc(CFG.business.email)}">${L('문의하기', 'Contact')} ${esc(CFG.business.email)}</a>
        </div>
      </div>`;
  }

  /* ---------------- 할인 쿠폰함 ---------------- */
  function renderCouponsTab(e) {
    const list = couponsOf(e).slice().sort((a, b) => new Date(b.issuedAt) - new Date(a.issuedAt));
    const unused = unusedCouponsOf(e);
    return `
      <div class="panel panel-pad">
        <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start">
          <div>
            <h2 style="font-size:17px">${L('할인 쿠폰함', 'Discount coupons')}</h2>
            <p style="font-size:13px;color:var(--muted);margin-top:4px">${L('강사 사정으로 당일 수업이 취소되면 1,000원 할인 쿠폰이 발행됩니다. 수강 신청 결제 금액에서 바로 할인됩니다.',
              'If the teacher cancels a class on the day, a ₩1,000 discount coupon is issued and applied to your next enrolment.')}</p>
          </div>
          <span class="badge badge-mint">${L(`사용 가능 ${unused.length}장`, `${unused.length} available`)}</span>
        </div>
        <div style="margin-top:16px;display:grid;gap:10px">
          ${list.length ? list.map(c => `
            <div class="coupon-card ${c.usedAt ? 'used' : ''}">
              <div class="cc-amount">${won(c.amount)}<span>${L('할인', 'off')}</span></div>
              <div class="cc-main">
                <strong>${esc(c.reasonLabel ? (isEn() ? 'Discount coupon — teacher same-day cancellation' : c.reasonLabel) : L('강사 당일취소 보상 쿠폰', 'Teacher same-day cancellation coupon'))}</strong>
                <span>${L(`${c.issuedAt ? fmtDate(dateOfIso(c.issuedAt)) : '-'} 발행 · 수강 신청 결제 시 자동 적용`, `issued ${c.issuedAt ? fmtDate(dateOfIso(c.issuedAt)) : '-'} · applied automatically at your next enrolment`)}</span>
              </div>
              <span class="badge ${c.usedAt ? 'badge-gray' : 'badge-mint'}">${c.usedAt ? `${L('사용 완료', 'Used')}${c.usedOn ? ` · ${esc(c.usedOn)}` : ''}` : L('사용 가능', 'Available')}</span>
            </div>`).join('') : `<div class="empty"><span class="empty-ico">🎫</span>${L('보유한 쿠폰이 없습니다. 강사 사정으로 당일 수업이 취소되면 자동으로 발행됩니다.', 'No coupons yet. One is issued automatically if the teacher cancels a class on the day.')}</div>`}
        </div>
        <div style="margin-top:16px"><a class="btn btn-primary btn-sm" href="#/apply">${L('수강 신청에서 사용하기', 'Use it when enrolling')}</a></div>
      </div>`;
  }


  /* ---------------- 내 교재 탭 (와우파닉스 맛보기) ---------------- */
  function assignedBooks(e) {
    return (e.assignedTextbooks || []).map(bookById).filter(Boolean);
  }

  /* 수강생 — 내 수업 → 학습자료 (강사·관리자가 올린 파일 내려받기) */
  function renderFilesTab(e) {
    const list = filesOf(e);
    return `
      <div class="panel panel-pad">
        <div class="book-hd">
          <div>
            <h2 style="font-size:17px">${L('학습자료 · 숙제', 'Materials & homework')}</h2>
            <p style="font-size:13px;color:#6b7891;margin-top:4px">${L('선생님이 올려 주신 학습자료와 숙제입니다. ‘⬇ 다운로드’로 저장하거나 ‘인쇄’로 뽑을 수 있습니다. 교재(와우파닉스·안녕, 한글!)는 화면 열람 전용이라 내려받을 수 없습니다.', 'Materials and homework from your teacher. Save them with ⬇ Download or print them. Textbooks (Wow! Phonics, Annyeong Hangeul) are view-only and cannot be downloaded.')}</p>
          </div>
          <span class="badge badge-gray">${list.length}${L('개', ' files')}</span>
        </div>
        ${fileListHTML(list, 'student')}
      </div>`;
  }

  function renderBooksTab(e) {
    const books = assignedBooks(e);
    return `
      <div class="panel panel-pad">
        <div class="book-hd">
          <div>
            <h2 style="font-size:17px">${L('내 교재', 'My textbooks')}</h2>
            <p style="font-size:13px;color:#6b7891;margin-top:4px">${L('표지를 누르면 내려받지 않고 사이트 안에서 바로 펼쳐집니다. 지금은 각 권 Unit 1 맛보기만 열려 있습니다.', 'Tap a cover to open the book right here — no download. Each volume shows Unit 1 as a sample.')}</p>
          </div>
        </div>
        ${books.length ? `
        <div class="book-grid-mp" style="margin-top:16px">
          ${books.map(t => `
            <article class="mp-book">
              <button type="button" class="mp-book-cover" data-open-book="${t.id}" aria-label="${esc(tbTitle(t))} ${L('펼쳐 보기', 'Open')}">
                <img src="${t.cover}" alt="${esc(tbTitle(t))} ${L('표지', 'cover image')}" loading="lazy" width="546" height="772" />
                <span class="mp-book-open">${L('펼쳐 보기', 'Open')}</span>
              </button>
              <div class="mp-book-body">
                <strong>${esc(tbTitle(t))}</strong>
                <span>${esc(levelLabel(t.level))} · ${esc(catLabel(t.category))} · ${t.pages}${L('쪽', ' pages')} · ${esc(t.size)}</span>
                <div class="mp-book-btns">
                  <button type="button" class="btn btn-primary btn-sm" data-open-book="${t.id}">${L('열기', 'Open')}</button>
                  <a class="btn btn-line btn-sm" href="${t.file}" download="${esc(t.fileName)}">${L('맛보기 내려받기', 'Sample download')}</a>
                  ${/^tb-wp[1-5]$/.test(String(t.id)) && phonicsVolumeLink(String(t.id).slice(-1)).any
                    ? `<a class="btn btn-line btn-sm" href="${esc(phonicsVolumeLink(String(t.id).slice(-1)).any)}" target="_blank" rel="noopener">🛒 ${L('종이책 구매', 'Buy the book')}</a>`
                    : ''}
                </div>
              </div>
            </article>`).join('')}
        </div>`
        : `<div class="empty" style="padding:26px"><span class="empty-ico">📚</span>${L('아직 배정된 교재가 없습니다. 레벨테스트 후 선생님이 배정해 드립니다.', 'No textbook assigned yet. Your teacher assigns one after the level test.')}</div>`}
      </div>
      ${phonicsBuyCard() ? `<div class="panel panel-pad">${phonicsBuyCard()}</div>` : ''}
      <div class="panel panel-pad">
        <h3 style="font-size:15px;margin-bottom:10px">${L('이번 주 수업 준비', 'Getting ready for class')}</h3>
        <ul class="pay-steps">
          <li><i>1</i><span>${L('배정된 교재의 해당 단원을 미리 읽어 옵니다.', 'Read the unit in your assigned book beforehand.')}</span></li>
          <li><i>2</i><span>${L('모르는 단어는 표시만 해 두고, 수업에서 선생님께 물어봅니다.', 'Mark any words you do not know and ask your teacher in class.')}</span></li>
          <li><i>3</i><span>${L('수업이 끝나면 피드백의 ‘오늘의 표현’을 소리 내어 세 번 읽습니다.', 'After class, read today’s expressions out loud three times.')}</span></li>
        </ul>
      </div>`;
  }

  /* PDF.js 내장 뷰어 — 모바일에서도 다운로드 없이 바로 펼침 */
  let pdfjsLoading = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfjsLoading) return pdfjsLoading;
    const sources = ['assets/vendor/pdf.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'];
    const loadOne = src => new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => window.pdfjsLib ? resolve(window.pdfjsLib) : reject(new Error('pdfjs globals missing'));
      s.onerror = () => reject(new Error(`pdfjs load failed: ${src}`));
      document.head.appendChild(s);
    });
    pdfjsLoading = sources.reduce((p, src) => p.catch(() => loadOne(src)), Promise.reject())
      .then(lib => {
        lib.GlobalWorkerOptions.workerSrc = 'assets/vendor/pdf.worker.min.js';
        return lib;
      })
      .catch(err => { pdfjsLoading = null; throw err; });
    return pdfjsLoading;
  }

  async function openBook(book) {
    const root = openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <div class="bookv-head">
        <h2>${esc(tbTitle(book))}</h2>
        <p>${esc(tbDesc(book))}</p>
      </div>
      <div class="bookv-bar">
        <span id="bookv-status">${L('PDF를 불러오는 중…', 'Loading the PDF…')}</span>
        <a class="btn btn-line btn-sm" href="${book.file}" download="${esc(book.fileName)}">${L('다운로드', 'Download')}</a>
      </div>
      <div class="bookv-scroll" id="bookv-pages"><div class="bookv-loading">${L('잠시만 기다려 주세요.', 'One moment, please.')}</div></div>`, { center: true, cls: 'bookv' });

    const wrap = $('#bookv-pages', root);
    const status = $('#bookv-status', root);
    const fail = err => {
      console.warn('book viewer failed', err);
      if (!wrap || !wrap.isConnected) return;
      wrap.innerHTML = `<div class="bookv-fail">
        <strong>${L('책을 화면에 펼치지 못했습니다.', 'The book could not be opened here.')}</strong>
        <span>${L('다운로드해서 열어 주세요.', 'Please download it to read.')}</span>
        <a class="btn btn-primary btn-sm" href="${book.file}" download="${esc(book.fileName)}">${L('다운로드', 'Download')}</a>
      </div>`;
      if (status) status.textContent = '';
    };
    try {
      const pdfjs = await loadPdfJs();
      const doc = await pdfjs.getDocument({ url: book.file, isEvalSupported: false }).promise;
      if (!wrap.isConnected) return;
      wrap.innerHTML = '';
      const avail = Math.max(240, (wrap.clientWidth || 320) - 28);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      for (let n = 1; n <= doc.numPages; n++) {
        if (!wrap.isConnected) return;
        const page = await doc.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: (avail / base.width) * dpr });
        const canvas = document.createElement('canvas');
        canvas.className = 'bookv-page';
        canvas.dataset.page = String(n);
        canvas.width = Math.floor(vp.width);
        canvas.height = Math.floor(vp.height);
        wrap.appendChild(canvas);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
        if (status) status.textContent = isEn() ? `Page ${n} of ${doc.numPages}` : `${n} / ${doc.numPages}쪽`;
        await new Promise(r => setTimeout(r, 0));
      }
      if (status && wrap.isConnected) status.textContent = doc.numPages === 1
        ? L('전체 1쪽 · 넘겨 보실 수 있습니다.', '1 page — scroll to read.')
        : L(`전체 ${doc.numPages}쪽 · 넘겨 보실 수 있습니다.`, `All ${doc.numPages} pages — scroll to read.`);
    } catch (err) {
      fail(err);
    }
  }

  /* ------------------------------------------------------------------ */
  /* 수업용 교재 뷰어 — 화면 열람 전용 (다운로드·인쇄·저장 차단)          */
  /*   · 원본 PDF는 드라이브 비공개 폴더에 있고, 서버가 조각으로 보냅니다. */
  /*   · 서버 권한 승인 전에는 와우파닉스 Unit 1 맛보기로 뷰어를 보여 줍니다. */
  /* ------------------------------------------------------------------ */
  let teachingCache = { id: '', bytes: null, map: {}, total: 0, max: 60 * 1024 * 1024 };

  function liveCreds() {
    const c = liveCache.cred;
    if (c && c.login) return { login: c.login, pin: c.pin };
    const t = currentTeacher();
    if (t && t.login && t.pin) return { login: t.login, pin: t.pin };
    return null;
  }

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  async function fetchTeachingBookBytes(book, role, ctx, onProgress) {
    if (teachingCache.map[book.id]) { if (onProgress) onProgress(100); return teachingCache.map[book.id]; }
    if (teachingCache.id === book.id && teachingCache.bytes) return teachingCache.bytes;
    if (!liveOn()) { const e = new Error('offline'); e.code = 'offline'; throw e; }
    let base;
    if (role === 'student' && ctx && ctx.student) {
      const phone = phoneKey(ctx.student.phone);
      base = { studentName: ctx.student.name, studentPin: phone.slice(-4), studentContact: phone };
    } else {
      const cred = liveCreds();
      if (!cred) { const e = new Error('offline'); e.code = 'offline'; throw e; }
      base = { login: cred.login, pin: cred.pin };
    }
    let offset = 0, b64 = '', totalBytes = 0;
    for (let i = 0; i < 90; i++) {
      const params = Object.assign({ bookId: book.id, offset: offset }, base);
      const res = await livePost('getBookPdf', params, { timeout: 120000 });
      if (!res || !res.ok) {
        const err = new Error((res && (res.message || res.error)) || 'book_fail');
        err.code = (res && res.error) || 'book_fail';
        throw err;
      }
      if (res.total) totalBytes = Number(res.total) || totalBytes;
      b64 += String(res.base64 || '');
      offset = Number(res.offset || 0) + Number(res.length || 0);
      /* 수업 중 얼마나 남았는지 보이게 — 퍼센트로 알려 줍니다. */
      if (onProgress && totalBytes) onProgress(Math.min(99, Math.round((offset / totalBytes) * 100)));
      if (res.done || !res.length) break;
    }
    const bytes = b64ToBytes(b64);
    teachingCache = { id: book.id, bytes: bytes, map: teachingCache.map, total: teachingCache.total, max: teachingCache.max };
    /* 한 번 연 교재는 이 브라우저 세션에서 다시 열 때 바로 뜨도록 기억해 둡니다(모두 60MB 까지). */
    teachingCache.map[book.id] = bytes;
    teachingCache.total += bytes.length;
    if (teachingCache.total > teachingCache.max) {
      teachingCache.map = {}; teachingCache.map[book.id] = bytes; teachingCache.total = bytes.length;
    }
    if (onProgress) onProgress(100);
    return bytes;
  }

  function openTeachingBook(book, opts) {
    const role = (opts && opts.role) || 'teacher';
    /* 강사가 올린 PDF 자료도 같은 판서 뷰어로 엽니다. (opts.file)
       이때 원본은 강사님 것이므로 워터마크·복사·인쇄 차단 없이 판서에 집중합니다. */
    const fEnt = (opts && opts.file) || null;
    const who = (opts && opts.name) || (currentTeacher() ? teacherDisplayName(currentTeacher()) : '');
    const studentCtx = (opts && opts.student) || (role === 'student' && currentEnrollment ? currentEnrollment() : null);
    const headTitle = fEnt ? (fEnt.name || L('강사 PDF 자료', 'Teacher PDF')) : teachingTitle(book);
    const headSub = fEnt
      ? [fileBytesText(fEnt.size), fmtDate(String(fEnt.uploadedAt || '').slice(0, 10)), L('강사가 올린 자료', 'Uploaded material')].filter(Boolean).join(' · ')
      : `${teachingSeries(book)} ${book.vol} · ${teachingSub(book)} · ${book.pages}${L('쪽', ' pages')}`;
    const root = openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <div class="tbookv-head">
        <div>
          <span class="tbookv-tag">${fEnt ? L('강사 PDF · 판서 뷰어', 'Teacher PDF · annotate') : L('수업용 · 화면 열람 전용', 'Class use · view only')}</span>
          <h2>${esc(headTitle)}</h2>
          <p>${esc(headSub)}</p>
        </div>
        <div class="tbookv-tools">
          <span class="badge badge-gray" id="tbookv-flag">${L('불러오는 중…', 'Loading…')}</span>
          ${(fEnt && canDownloadMaterial(fEnt)) ? `<button type="button" class="btn btn-primary btn-sm" id="tbookv-dl">⬇ ${L('다운로드', 'Download')}</button>` : ''}
          <button type="button" class="btn btn-line btn-sm" id="tbookv-wide" aria-pressed="false">${L('넓게 보기', 'Wide view')}</button>
          <button type="button" class="btn btn-line btn-sm" id="tbookv-full">${L('전체화면', 'Full screen')}</button>
        </div>
      </div>
      <div class="tbookv-bar">
        <button type="button" class="btn btn-line btn-sm" id="tbookv-prev" aria-label="${L('이전 쪽', 'Previous page')}">‹</button>
        <span class="tbookv-page"><input id="tbookv-jump" type="number" min="1" step="1" inputmode="numeric" value="1" aria-label="${L('쪽 번호', 'Page number')}" /> / <span id="tbookv-total">${fEnt ? '–' : book.pages}</span></span>
        <button type="button" class="btn btn-line btn-sm" id="tbookv-next" aria-label="${L('다음 쪽', 'Next page')}">›</button>
        <span class="tbookv-zoom" role="group" aria-label="${L('화면 확대', 'Zoom')}">
          <button type="button" class="btn btn-line btn-sm" id="tbookv-zoom-out" aria-label="${L('축소', 'Zoom out')}">−</button>
          <b id="tbookv-zoom-val">100%</b>
          <button type="button" class="btn btn-line btn-sm" id="tbookv-zoom-in" aria-label="${L('확대', 'Zoom in')}">＋</button>
        </span>
        <span class="tbookv-status" id="tbookv-status">${L('교재를 불러오는 중…', 'Loading the book…')}</span>
      </div>
      <div class="tbookv-anno" id="tbookv-anno" role="toolbar" aria-label="${L('판서 도구', 'Annotation tools')}">
        <div class="tant-grp" role="group" aria-label="${L('도구', 'Tools')}">
          <button type="button" class="tant-btn is-on" data-tool="select" aria-pressed="true" title="${L('마우스 — 교재를 넘기고 판서를 옮깁니다', 'Mouse — turn pages and move notes')}"><b>👆</b><i>${L('마우스', 'Mouse')}</i></button>
          <button type="button" class="tant-btn" data-tool="text" aria-pressed="false" title="${L('텍스트 — 누른 자리에 정답·문장을 타이핑', 'Text — type the answer right where you click')}"><b><span class="tant-t">T</span></b><i>${L('텍스트', 'Text')}</i></button>
        </div>
        <span class="tant-sep" aria-hidden="true"></span>
        <div class="tant-grp" role="group" aria-label="${L('그리기', 'Draw')}">
          <button type="button" class="tant-btn" data-tool="pen" aria-pressed="false" title="${L('펜 — 자유롭게 필기', 'Pen — free handwriting')}"><b>✏️</b><i>${L('펜', 'Pen')}</i></button>
          <button type="button" class="tant-btn" data-tool="hl" aria-pressed="false" title="${L('형광펜 — 반투명으로 칠하기', 'Highlighter — translucent mark')}"><b>🖍️</b><i>${L('형광펜', 'Highlight')}</i></button>
          <button type="button" class="tant-btn" data-tool="line" aria-pressed="false" title="${L('직선 — 밑줄·지시선으로', 'Line — underline')}"><b>📏</b><i>${L('직선', 'Line')}</i></button>
          <button type="button" class="tant-btn" data-tool="box" aria-pressed="false" title="${L('사각형 — 문제·보기를 묶기', 'Rectangle — frame a question')}"><b>▢</b><i>${L('사각형', 'Box')}</i></button>
        </div>
        <span class="tant-sep" aria-hidden="true"></span>
        <div class="tant-grp" role="group" aria-label="${L('스탬프', 'Stamps')}">
          <button type="button" class="tant-btn tant-stamp" data-tool="stamp" data-stamp="check" aria-pressed="false" title="${L('정답 표시 ✔', 'Correct mark ✔')}"><b>✔</b></button>
          <button type="button" class="tant-btn tant-stamp" data-tool="stamp" data-stamp="cross" aria-pressed="false" title="${L('틀림 표시 ✖', 'Wrong mark ✖')}"><b>✖</b></button>
          <button type="button" class="tant-btn tant-stamp" data-tool="stamp" data-stamp="circle" aria-pressed="false" title="${L('동그라미 표시 ⭕', 'Circle mark ⭕')}"><b>⭕</b></button>
        </div>
        <span class="tant-sep" aria-hidden="true"></span>
        <div class="tant-grp" role="group" aria-label="${L('지우개', 'Eraser')}">
          <button type="button" class="tant-btn" data-tool="eraser" aria-pressed="false" title="${L('지우개 — 누르거나 끌어서 지우기', 'Eraser — tap or drag to erase')}"><b>🧹</b><i>${L('지우개', 'Eraser')}</i></button>
        </div>
        <span class="tant-sep" aria-hidden="true"></span>
        <div class="tant-grp tant-fmt" role="group" aria-label="${L('서식 — 색·굵기', 'Format — colour and thickness')}">
          <div class="tant-colors" role="group" aria-label="${L('색', 'Colour')}">
            <button type="button" class="tant-dot is-on" data-color="#e11d2e" style="--c:#e11d2e" aria-label="${L('빨강', 'Red')}" title="${L('빨강', 'Red')}"></button>
            <button type="button" class="tant-dot" data-color="#1d63ea" style="--c:#1d63ea" aria-label="${L('파랑', 'Blue')}" title="${L('파랑', 'Blue')}"></button>
            <button type="button" class="tant-dot" data-color="#0f9d58" style="--c:#0f9d58" aria-label="${L('초록', 'Green')}" title="${L('초록', 'Green')}"></button>
            <button type="button" class="tant-dot" data-color="#f2b705" style="--c:#f2b705" aria-label="${L('노랑', 'Yellow')}" title="${L('노랑', 'Yellow')}"></button>
            <button type="button" class="tant-dot" data-color="#16233d" style="--c:#16233d" aria-label="${L('검정', 'Black')}" title="${L('검정', 'Black')}"></button>
          </div>
          <div class="tant-widths" role="group" aria-label="${L('굵기', 'Thickness')}">
            <button type="button" class="tant-w" data-width="0.0024" aria-label="${L('얇게', 'Thin')}" title="${L('얇게', 'Thin')}"><i style="height:2px"></i></button>
            <button type="button" class="tant-w is-on" data-width="0.0038" aria-label="${L('보통', 'Medium')}" title="${L('보통', 'Medium')}"><i style="height:3px"></i></button>
            <button type="button" class="tant-w" data-width="0.0062" aria-label="${L('굵게', 'Thick')}" title="${L('굵게', 'Thick')}"><i style="height:5px"></i></button>
          </div>
        </div>
        <span class="tant-sep" aria-hidden="true"></span>
        <div class="tant-grp" role="group" aria-label="${L('작업', 'Actions')}">
          <button type="button" class="tant-btn is-off" data-anno="undo" disabled title="${L('되돌리기 (Ctrl+Z)', 'Undo (Ctrl+Z)')}"><b>↩</b><i>${L('되돌리기', 'Undo')}</i></button>
          <button type="button" class="tant-btn is-off" data-anno="redo" disabled title="${L('다시 실행 (Ctrl+Shift+Z)', 'Redo (Ctrl+Shift+Z)')}"><b>↪</b><i>${L('다시 실행', 'Redo')}</i></button>
          <button type="button" class="tant-btn" data-anno="clear" title="${L('이 쪽 판서 지우기', 'Clear this page')}"><b>🗑️</b><i>${L('지우기', 'Clear')}</i></button>
          <button type="button" class="tant-btn" data-anno="hide" aria-pressed="false" title="${L('판서 숨기기 / 보이기', 'Hide / show notes')}"><b data-hide-ico>👁️</b><i data-hide-lbl>${L('숨기기', 'Hide')}</i></button>
        </div>
      </div>
      <div class="tbookv-stage" id="tbookv-stage" tabindex="0"${fEnt ? '' : ' oncontextmenu="return false"'}>
        <div class="tbookv-loading">${L('잠시만 기다려 주세요.', 'One moment, please.')}</div>
      </div>
      <p class="note-line tbookv-note">${fEnt
        ? L('‹ › 또는 페이지 번호로 넘기고, ＋ − 로 확대합니다. 위 판서 툴바에서 펜·형광펜·텍스트·스탬프로 정답을 표시하며 수업하세요. 판서는 쪽마다 그 자리에 남습니다(확대해도 같은 자리). 선생님이 올린 자료라 ⬇ 다운로드로 내려받을 수 있습니다.', 'Turn pages with ‹ › and zoom with ＋ −. Use the annotation bar to mark answers with pen, highlighter, text or stamps — notes stay on their page and in the same place when you zoom. This is a material your teacher uploaded — use ⬇ Download to save a copy.')
        : L('‹ › 또는 페이지 번호로 넘기고, ＋ − 로 확대합니다. ‘전체화면’을 누르면 수업 화면에 크게 띄울 수 있습니다. 위 판서 툴바에서 펜·형광펜·텍스트로 정답을 표시하며 수업하고, 판서는 쪽마다 그 자리에 남습니다(확대해도 같은 자리). 다운로드·인쇄·저장은 막혀 있으니 수업 준비와 수업 중 화면 확인에만 쓰고, 파일을 밖으로 내보내지 말아 주세요.', 'Turn pages with ‹ › or the page number and zoom with ＋ −. Press Full screen to show it large in class. Use the annotation bar to write answers with pen, highlighter or text — notes stay on their page and in the same place when you zoom. Download, print and save are blocked — use it to prepare and teach, and please do not share the file.')}</p>`, { center: true, wide: true, cls: 'tbookv', stack: !!(opts && opts.stack) });
    const modalEl = $('.modal.tbookv', root);
    if (opts && opts.full) setTimeout(() => { try { enterFull(); } catch (e) { /* 사용자가 버튼으로 */ } }, 0);

    if ('oncontextmenu' in root) root.oncontextmenu = ev => {
      if (fEnt) return true;
      ev.preventDefault(); toast(L('이 교재는 화면 열람 전용입니다.', 'This book is for on-screen reading only.'), 'err'); return false;
    };
    const stage = $('#tbookv-stage', root);
    const status = $('#tbookv-status', root);
    const flag = $('#tbookv-flag', root);
    const jumpEl = $('#tbookv-jump', root);
    const totalEl = $('#tbookv-total', root);
    const zoomVal = $('#tbookv-zoom-val', root);
    const fullBtn = $('#tbookv-full', root);
    const wideBtn = $('#tbookv-wide', root);
    let doc = null, pageNo = 1, sample = false, zoom = 1;

    /* ===== Zoom 스타일 판서 툴바 (2026-12-13) =====
       필기·도형은 페이지 위 캔버스에, 타이핑 텍스트는 그 위 DOM 에 얹습니다.
       좌표·굵기·글자 크기는 모두 페이지 대비 0~1 비율로 저장해,
       확대·넓게 보기·전체화면·쪽 이동 뒤에도 교재 글자 위 같은 자리에 남습니다. */
    const ANNO = { tool: 'select', stamp: 'check', color: '#e11d2e', width: 0.0038, hidden: false, pages: {}, undo: {}, redo: {}, seq: 1 };
    const annoBar = $('#tbookv-anno', root);
    const annoUndoBtn = annoBar ? $('[data-anno="undo"]', annoBar) : null;
    const annoRedoBtn = annoBar ? $('[data-anno="redo"]', annoBar) : null;
    const annoHideBtn = annoBar ? $('[data-anno="hide"]', annoBar) : null;
    let annoBox = null, annoCv = null, annoLive = null;
    let annoDrawing = false, annoErasing = false, annoEditor = null, annoSeed = null;

    const annoKey = n => String(n == null ? pageNo : n);
    function annoItems(n) { const k = annoKey(n); if (!ANNO.pages[k]) ANNO.pages[k] = []; return ANNO.pages[k]; }
    function annoCount(n) { return (ANNO.pages[annoKey(n)] || []).length; }
    function annoSnap(n) { return JSON.parse(JSON.stringify(ANNO.pages[annoKey(n)] || [])); }
    function annoPushSnap(n, snap) {
      const k = annoKey(n);
      const st = ANNO.undo[k] || (ANNO.undo[k] = []);
      st.push(snap); if (st.length > 40) st.shift();
      ANNO.redo[k] = [];
    }
    function annoPushUndo(n) { annoPushSnap(n, annoSnap(n)); }
    function annoSyncBar() {
      if (annoUndoBtn) { const can = !!(ANNO.undo[annoKey()] || []).length; annoUndoBtn.disabled = !can; annoUndoBtn.classList.toggle('is-off', !can); }
      if (annoRedoBtn) { const can = !!(ANNO.redo[annoKey()] || []).length; annoRedoBtn.disabled = !can; annoRedoBtn.classList.toggle('is-off', !can); }
    }

    function annoStroke(ctx, s, w, h) {
      ctx.save();
      ctx.strokeStyle = s.color; ctx.fillStyle = s.color;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      /* 스탬프 — ✔ / ✖ / ⭕ 를 누른 자리에 또렷하게 찍습니다. */
      if (s.type === 'stamp') {
        const r = Math.max(7, (s.size || 0.03) * Math.min(w, h) * 1.5);
        const cx = s.x * w, cy = s.y * h;
        ctx.lineWidth = Math.max(2, r * 0.22);
        ctx.beginPath();
        if (s.kind === 'circle') { ctx.arc(cx, cy, r, 0, Math.PI * 2); }
        else if (s.kind === 'cross') {
          ctx.moveTo(cx - r * 0.72, cy - r * 0.72); ctx.lineTo(cx + r * 0.72, cy + r * 0.72);
          ctx.moveTo(cx + r * 0.72, cy - r * 0.72); ctx.lineTo(cx - r * 0.72, cy + r * 0.72);
        } else {
          ctx.moveTo(cx - r * 0.82, cy + r * 0.04); ctx.lineTo(cx - r * 0.18, cy + r * 0.66); ctx.lineTo(cx + r * 0.86, cy - r * 0.72);
        }
        ctx.stroke(); ctx.restore(); return;
      }
      const pts = s.points || [];
      if (!pts.length) { ctx.restore(); return; }
      const X = q => q.x * w, Y = q => q.y * h;
      const base = Math.max(1, (s.width || 0.0038) * w);
      ctx.lineWidth = base;
      if (s.type === 'hl') { ctx.globalAlpha = 0.3; ctx.lineWidth = Math.max(8, base * 3.4); ctx.globalCompositeOperation = 'multiply'; }
      ctx.beginPath();
      if (s.type === 'line' && pts.length > 1) {
        ctx.moveTo(X(pts[0]), Y(pts[0])); ctx.lineTo(X(pts[pts.length - 1]), Y(pts[pts.length - 1]));
      } else if (s.type === 'box' && pts.length > 1) {
        const a = pts[0], b = pts[pts.length - 1];
        ctx.rect(Math.min(X(a), X(b)), Math.min(Y(a), Y(b)), Math.abs(X(b) - X(a)), Math.abs(Y(b) - Y(a)));
      } else if (pts.length === 1) {
        ctx.arc(X(pts[0]), Y(pts[0]), Math.max(0.7, base / 2), 0, Math.PI * 2); ctx.fill(); ctx.restore(); return;
      } else {
        ctx.moveTo(X(pts[0]), Y(pts[0]));
        for (let i = 1; i < pts.length - 1; i++) {
          ctx.quadraticCurveTo(X(pts[i]), Y(pts[i]), (X(pts[i]) + X(pts[i + 1])) / 2, (Y(pts[i]) + Y(pts[i + 1])) / 2);
        }
        ctx.lineTo(X(pts[pts.length - 1]), Y(pts[pts.length - 1]));
      }
      ctx.stroke();
      ctx.restore();
    }

    function annoDraw() {
      if (!annoBox || !annoCv) return;
      const w = annoBox.clientWidth, h = annoBox.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
      if (annoCv.width !== cw || annoCv.height !== ch) { annoCv.width = cw; annoCv.height = ch; }
      annoCv.style.width = w + 'px'; annoCv.style.height = h + 'px';
      const ctx = annoCv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      annoItems().forEach(it => { if (it.type !== 'text') annoStroke(ctx, it, w, h); });
      if (annoLive) annoStroke(ctx, annoLive, w, h);
      annoSyncText(w, h);
      annoSyncBar();
    }

    function annoSyncText(w, h) {
      const tx = annoBox && annoBox.querySelector('.tbookv-anno-tx');
      if (!tx) return;
      const list = annoItems().filter(it => it.type === 'text');
      const seen = {};
      list.forEach(it => {
        seen[it.id] = 1;
        let node = tx.querySelector('[data-id="' + it.id + '"]');
        if (!node) {
          node = document.createElement('div');
          node.className = 'tbookv-anno-text';
          node.dataset.id = it.id;
          annoWireText(node);
          tx.appendChild(node);
        }
        const editing = annoEditor && String(annoEditor.id) === String(it.id);
        node.style.display = editing ? 'none' : '';
        if (!editing && node.textContent !== it.text) node.textContent = it.text;
        node.style.left = (it.x * 100).toFixed(3) + '%';
        node.style.top = (it.y * 100).toFixed(3) + '%';
        node.style.color = it.color;
        node.style.fontSize = Math.max(9, (it.size || 0.034) * h) + 'px';
      });
      Array.from(tx.children).forEach(n => { if (n.dataset && n.dataset.id && !seen[n.dataset.id]) n.remove(); });
    }

    function annoWireText(node) {
      const find = () => annoItems().find(x => String(x.id) === String(node.dataset.id));
      node.addEventListener('pointerdown', ev => {
        if (ANNO.hidden || ANNO.tool !== 'select') return;
        const it = find(); if (!it) return;
        if (ev.pointerType === 'mouse' && ev.button > 0) return;
        ev.preventDefault(); ev.stopPropagation();
        const before = annoSnap();
        const from = annoXY(ev); if (!from) return;
        const start = { x: it.x, y: it.y };
        let moved = false;
        const move = e2 => {
          const p = annoXY(e2); if (!p) return;
          const dx = p.x - from.x, dy = p.y - from.y;
          if (Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002) moved = true;
          it.x = Math.min(0.97, Math.max(0, start.x + dx));
          it.y = Math.min(0.97, Math.max(0, start.y + dy));
          annoDraw();
        };
        const up = () => {
          document.removeEventListener('pointermove', move);
          document.removeEventListener('pointerup', up);
          document.removeEventListener('pointercancel', up);
          if (moved) annoPushSnap(null, before);
          else annoOpenEditor(it, false);
        };
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', up);
      });
    }

    function annoXY(ev) {
      if (!annoCv) return null;
      const r = annoCv.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      return {
        x: Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)),
        y: Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height))
      };
    }

    function annoSegDist(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1, dy = y2 - y1;
      const len = dx * dx + dy * dy;
      let t = len ? ((px - x1) * dx + (py - y1) * dy) / len : 0;
      t = Math.max(0, Math.min(1, t));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    function annoNear(it, p) {
      if (!annoBox) return false;
      const w = annoBox.clientWidth, h = annoBox.clientHeight;
      if (it.type === 'stamp') {
        const r = Math.max(7, (it.size || 0.03) * Math.min(w, h) * 1.5);
        return Math.hypot((it.x * w) - (p.x * w), (it.y * h) - (p.y * h)) <= r + 8;
      }
      const pts = it.points || [];
      if (!pts.length) return false;
      const tol = Math.max(9, ((it.width || 0.004) * w) / 2 + 8);
      const px = p.x * w, py = p.y * h;
      const P = pts.map(q => [q.x * w, q.y * h]);
      if (P.length === 1) return Math.hypot(P[0][0] - px, P[0][1] - py) <= tol;
      const a = P[0], b = P[P.length - 1];
      if (it.type === 'box') {
        const x1 = Math.min(a[0], b[0]), x2 = Math.max(a[0], b[0]);
        const y1 = Math.min(a[1], b[1]), y2 = Math.max(a[1], b[1]);
        return px >= x1 - tol && px <= x2 + tol && py >= y1 - tol && py <= y2 + tol &&
          (Math.abs(px - x1) <= tol || Math.abs(px - x2) <= tol || Math.abs(py - y1) <= tol || Math.abs(py - y2) <= tol);
      }
      for (let i = 1; i < P.length; i++) {
        if (annoSegDist(px, py, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1]) <= tol) return true;
      }
      return false;
    }

    function annoEraseAt(p) {
      if (!annoBox) return false;
      const items = annoItems();
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.type === 'text') {
          const node = annoBox.querySelector('.tbookv-anno-tx [data-id="' + it.id + '"]');
          if (!node || node.style.display === 'none') continue;
          const bb = annoBox.getBoundingClientRect(), nb = node.getBoundingClientRect();
          const pad = 5;
          if (p.x * annoBox.clientWidth >= nb.left - bb.left - pad && p.x * annoBox.clientWidth <= nb.right - bb.left + pad &&
              p.y * annoBox.clientHeight >= nb.top - bb.top - pad && p.y * annoBox.clientHeight <= nb.bottom - bb.top + pad) {
            items.splice(i, 1); return true;
          }
        } else if (annoNear(it, p)) { items.splice(i, 1); return true; }
      }
      return false;
    }

    /* 텍스트 — 누른 자리에 바로 입력칸이 뜨고, Enter·바깥 클릭이면 확정됩니다. */
    function annoOpenEditor(item, isNew) {
      annoCloseEditor(true);
      if (!annoBox) return;
      const tx = annoBox.querySelector('.tbookv-anno-tx');
      const w = annoBox.clientWidth, h = annoBox.clientHeight;
      if (!tx || !w || !h) return;
      const fs = Math.max(10, (item.size || 0.034) * h);
      const ta = document.createElement('textarea');
      ta.className = 'tbookv-anno-edit';
      ta.value = item.text || '';
      ta.spellcheck = false;
      ta.setAttribute('aria-label', L('판서 텍스트', 'Annotation text'));
      ta.style.left = (item.x * 100).toFixed(3) + '%';
      ta.style.top = (item.y * 100).toFixed(3) + '%';
      ta.style.color = item.color;
      ta.style.fontSize = fs + 'px';
      ta.style.minWidth = Math.round(fs * 4.5) + 'px';
      tx.appendChild(ta);
      const fit = () => {
        const lines = String(ta.value || ' ').split('\n');
        const em = Math.max(1, ...lines.map(l => [...l].reduce((s, ch) => s + (/[\u1100-\u11FF\u2E80-\uD7FF\uAC00-\uD7A3\uFF00-\uFFEF]/.test(ch) ? 1 : 0.56), 0)));
        ta.style.width = Math.min(w * 0.9, Math.max(fs * 4.5, em * fs + 22)) + 'px';
        ta.style.height = '1px';
        ta.style.height = Math.min(h * 0.6, Math.max(fs * 1.6, ta.scrollHeight + 2)) + 'px';
      };
      const done = keep => {
        if (!annoEditor || annoEditor.ta !== ta) return;
        const text = keep ? ta.value.replace(/[ \t]+$/gm, '').trim() : (item.text || '');
        annoEditor = null;
        ta.remove();
        const items = annoItems();
        const at = items.findIndex(x => String(x.id) === String(item.id));
        if (isNew) {
          if (keep && text) { annoPushUndo(); item.text = text; items.push(item); }
        } else if (at >= 0) {
          if (keep && !text) { annoPushUndo(); items.splice(at, 1); }
          else if (keep && text !== item.text) { annoPushUndo(); items[at].text = text; }
        }
        annoDraw();
      };
      annoEditor = { ta, close: done, id: item.id };
      ta.addEventListener('input', fit);
      ta.addEventListener('keydown', ev => {
        ev.stopPropagation();
        if (ev.key === 'Escape') { ev.preventDefault(); done(false); }
        else if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); done(true); }
      });
      ta.addEventListener('blur', () => setTimeout(() => { if (annoEditor && annoEditor.ta === ta) done(true); }, 0));
      fit();
      annoDraw();
      setTimeout(() => {
        try { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) { /* 무시 */ }
        fit();
      }, 0);
    }
    function annoCloseEditor(keep) { if (annoEditor && annoEditor.close) annoEditor.close(keep !== false); }
    function annoNewText(p) {
      annoOpenEditor({
        id: 'a' + (ANNO.seq++), type: 'text',
        x: Math.min(p.x, 0.78), y: Math.min(p.y, 0.92),
        text: '', color: ANNO.color, size: 0.034
      }, true);
    }

    function annoApplyMode() {
      if (!annoBox) return;
      const draw = !ANNO.hidden && ANNO.tool !== 'select';
      annoBox.classList.toggle('is-on', draw);
      annoBox.classList.toggle('is-hidden', ANNO.hidden);
      annoBox.classList.toggle('showtext', !ANNO.hidden && ANNO.tool === 'select');
      annoBox.dataset.tool = ANNO.tool;
      if (stage) stage.classList.toggle('is-drawing', draw);
    }

    function annoMount() {
      annoEditor = null; annoLive = null; annoSeed = null;
      annoDrawing = false; annoErasing = false;
      annoBox = null; annoCv = null;
      if (!stage) return;
      const wrap = $('.tbookv-pagewrap', stage);
      const pc = wrap && wrap.querySelector('canvas');
      if (!wrap || !pc || !pc.clientWidth) return;
      let box = wrap.querySelector('.tbookv-anno-box');
      if (!box) {
        box = document.createElement('div');
        box.className = 'tbookv-anno-box';
        box.innerHTML = '<canvas class="tbookv-anno-cv"></canvas><div class="tbookv-anno-tx"></div>';
        wrap.appendChild(box);
        annoWireBox(box);
      }
      box.style.left = pc.offsetLeft + 'px';
      box.style.top = pc.offsetTop + 'px';
      box.style.width = pc.clientWidth + 'px';
      box.style.height = pc.clientHeight + 'px';
      annoBox = box;
      annoCv = box.querySelector('.tbookv-anno-cv');
      annoApplyMode();
      annoDraw();
    }

    function annoWireBox(box) {
      if (!box || box.dataset.wired === '1') return;
      box.dataset.wired = '1';
      box.addEventListener('pointerdown', ev => {
        if (!box.classList.contains('is-on')) return;
        if (ev.pointerType === 'mouse' && ev.button > 0) return;
        const p = annoXY(ev); if (!p) return;
        annoCloseEditor(true);
        ev.preventDefault();
        if (ANNO.tool === 'text') { annoNewText(p); return; }
        if (ANNO.tool === 'stamp') {
          annoPushUndo();
          annoItems().push({ id: 's' + (ANNO.seq++), type: 'stamp', kind: ANNO.stamp, x: p.x, y: p.y, size: 0.03, color: ANNO.color });
          annoDraw();
          return;
        }
        try { box.setPointerCapture(ev.pointerId); } catch (e) { /* 무시 */ }
        if (ANNO.tool === 'eraser') {
          annoErasing = true;
          annoSeed = annoSnap();
          if (annoEraseAt(p)) { annoPushSnap(null, annoSeed); annoSeed = null; annoDraw(); }
          return;
        }
        annoDrawing = true;
        annoLive = { type: ANNO.tool, color: ANNO.color, width: ANNO.width, points: [p] };
        annoDraw();
      });
      box.addEventListener('pointermove', ev => {
        if (!annoDrawing && !annoErasing) return;
        const p = annoXY(ev); if (!p) return;
        if (annoErasing) {
          if (annoEraseAt(p)) { if (annoSeed) { annoPushSnap(null, annoSeed); annoSeed = null; } annoDraw(); }
          return;
        }
        if (!annoLive) return;
        const pts = annoLive.points, last = pts[pts.length - 1];
        if (annoLive.type === 'line' || annoLive.type === 'box') { pts.length = 1; pts.push(p); }
        else if (Math.hypot(p.x - last.x, p.y - last.y) > 0.0012) pts.push(p);
        else return;
        annoDraw();
      });
      const endStroke = () => {
        if (!annoDrawing && !annoErasing) return;
        if (annoDrawing && annoLive) {
          const pts = annoLive.points;
          const a = pts[0], b = pts[pts.length - 1] || a;
          const span = Math.hypot(b.x - a.x, b.y - a.y);
          const ok = (annoLive.type === 'line' || annoLive.type === 'box') ? span >= 0.012 : pts.length >= 1;
          if (ok) { annoPushUndo(); annoItems().push(annoLive); }
        }
        annoDrawing = false; annoErasing = false; annoLive = null; annoSeed = null;
        annoDraw();
      };
      box.addEventListener('pointerup', endStroke);
      box.addEventListener('pointercancel', endStroke);
    }

    function annoUndo() {
      annoCloseEditor(true);
      const k = annoKey();
      const st = ANNO.undo[k];
      if (!st || !st.length) { toast(L('이 쪽은 되돌릴 판서가 없습니다.', 'Nothing to undo on this page.'), ''); return; }
      const now = annoSnap();
      ANNO.pages[k] = st.pop();
      (ANNO.redo[k] || (ANNO.redo[k] = [])).push(now);
      annoDraw();
    }
    function annoRedo() {
      annoCloseEditor(true);
      const k = annoKey();
      const st = ANNO.redo[k];
      if (!st || !st.length) { toast(L('다시 실행할 판서가 없습니다.', 'Nothing to redo on this page.'), ''); return; }
      const now = annoSnap();
      ANNO.pages[k] = st.pop();
      (ANNO.undo[k] || (ANNO.undo[k] = [])).push(now);
      annoDraw();
    }
    function annoClearPage() {
      if (!annoCount()) { toast(L('이 쪽에 지울 판서가 없습니다.', 'Nothing to clear on this page.'), ''); return; }
      annoCloseEditor(true);
      if (!annoCount()) return;
      const n = annoCount();
      annoPushUndo();
      ANNO.pages[annoKey()] = [];
      annoDraw();
      toast(L(`이 쪽 판서 ${n}개를 지웠습니다 · ↩ 되돌리기로 살릴 수 있습니다.`, `Cleared ${n} marks on this page · press Undo to bring them back.`), '');
    }
    function annoSyncHide() {
      if (!annoHideBtn) return;
      annoHideBtn.classList.toggle('is-on', ANNO.hidden);
      annoHideBtn.setAttribute('aria-pressed', ANNO.hidden ? 'true' : 'false');
      const ico = annoHideBtn.querySelector('[data-hide-ico]');
      const lbl = annoHideBtn.querySelector('[data-hide-lbl]');
      if (ico) ico.textContent = ANNO.hidden ? '🙈' : '👁️';
      if (lbl) lbl.textContent = ANNO.hidden ? L('보이기', 'Show') : L('숨기기', 'Hide');
    }
    function annoToggleHide() {
      annoCloseEditor(true);
      ANNO.hidden = !ANNO.hidden;
      annoSyncHide(); annoApplyMode(); annoDraw();
    }
    function annoSetTool(t, stamp) {
      ANNO.tool = t;
      if (t === 'stamp') ANNO.stamp = stamp || ANNO.stamp || 'check';
      if (ANNO.hidden && t !== 'select') { ANNO.hidden = false; annoSyncHide(); }
      annoCloseEditor(true);
      if (annoBar) $$('.tant-btn[data-tool]', annoBar).forEach(b => {
        const on = b.dataset.tool === t && (!b.dataset.stamp || b.dataset.stamp === ANNO.stamp);
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      annoApplyMode(); annoDraw();
    }
    function annoSyncColor() {
      if (!annoBar) return;
      $$('.tant-dot', annoBar).forEach(b => b.classList.toggle('is-on', String(b.dataset.color).toLowerCase() === ANNO.color.toLowerCase()));
    }
    function annoSetColor(c) { ANNO.color = c; annoSyncColor(); }
    function annoSyncWidth() {
      if (!annoBar) return;
      $$('.tant-w', annoBar).forEach(b => b.classList.toggle('is-on', Number(b.dataset.width) === ANNO.width));
    }
    function annoSetWidth(width) { ANNO.width = width; annoSyncWidth(); }
    function annoWireBar() {
      if (!annoBar) return;
      $$('.tant-btn[data-tool]', annoBar).forEach(b => b.addEventListener('click', () => annoSetTool(b.dataset.tool, b.dataset.stamp)));
      $$('.tant-dot', annoBar).forEach(b => b.addEventListener('click', () => annoSetColor(b.dataset.color)));
      $$('.tant-w', annoBar).forEach(b => b.addEventListener('click', () => annoSetWidth(Number(b.dataset.width))));
      const u = $('[data-anno="undo"]', annoBar); if (u) u.addEventListener('click', annoUndo);
      const r = $('[data-anno="redo"]', annoBar); if (r) r.addEventListener('click', annoRedo);
      const c = $('[data-anno="clear"]', annoBar); if (c) c.addEventListener('click', annoClearPage);
      const h = $('[data-anno="hide"]', annoBar); if (h) h.addEventListener('click', annoToggleHide);
      annoSyncColor(); annoSyncWidth(); annoSyncHide(); annoSyncBar();
    }

    function setZoom(z) {
      zoom = Math.max(1, Math.min(3, Math.round(z * 100) / 100));
      if (zoomVal) zoomVal.textContent = Math.round(zoom * 100) + '%';
      renderPage();
    }
    /* 전체화면 — 수업 중 교재를 화면 가득 띄웁니다(브라우저가 막으면 버튼 안내). */
    function enterFull() {
      if (!modalEl || document.fullscreenElement) return;
      const req = modalEl.requestFullscreen || modalEl.webkitRequestFullscreen;
      if (!req) { toast(L('이 브라우저에서는 전체화면이 막혀 있습니다. ‘넓게 보기’를 써 주세요.', 'This browser blocks full screen here — use Wide view.'), 'err'); return; }
      const p = req.call(modalEl);
      if (p && p.catch) p.catch(() => toast(L('전체화면이 막혔습니다. 브라우저 메뉴의 전체화면을 써 주세요.', 'Full screen was blocked — use your browser’s full-screen menu.'), 'err'));
    }
    function exitFull() {
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => { });
    }
    function toggleFull() { if (document.fullscreenElement) exitFull(); else enterFull(); }
    function toggleWide() {
      if (!modalEl) return;
      modalEl.classList.toggle('is-wide');
      if (wideBtn) wideBtn.setAttribute('aria-pressed', modalEl.classList.contains('is-wide') ? 'true' : 'false');
      renderPage();
    }
    const onFullChange = () => {
      if (fullBtn) fullBtn.textContent = document.fullscreenElement ? L('전체화면 닫기', 'Exit full screen') : L('전체화면', 'Full screen');
      setTimeout(() => { try { renderPage(); } catch (e) { /* 무시 */ } }, 60);
    };
    document.addEventListener('fullscreenchange', onFullChange);
    document.addEventListener('webkitfullscreenchange', onFullChange);

    const blockKeys = ev => {
      const k = String(ev.key || '').toLowerCase();
      /* 강사가 올린 PDF는 강사님 원본이라 저장·인쇄를 막지 않습니다. */
      if (!fEnt && (ev.ctrlKey || ev.metaKey) && (k === 's' || k === 'p')) {
        ev.preventDefault(); ev.stopPropagation();
        toast(L('이 교재는 저장·인쇄할 수 없습니다.', 'This book cannot be saved or printed.'), 'err');
        return;
      }
      /* 판서 텍스트를 칠 때는 단축키·쪽 넘김을 가로채지 않습니다. */
      if (annoInEdit(ev)) return;
      if ((ev.ctrlKey || ev.metaKey) && k === 'z' && !ev.shiftKey) { ev.preventDefault(); ev.stopPropagation(); annoUndo(); return; }
      if ((ev.ctrlKey || ev.metaKey) && (k === 'y' || (k === 'z' && ev.shiftKey))) { ev.preventDefault(); ev.stopPropagation(); annoRedo(); return; }
      /* 페이지 번호 칸에 글을 칠 때는 방향키·확대 단축키를 막지 않습니다. */
      if (ev.target === jumpEl) return;
      /* 펜·형광펜 등 판서 도중에는 방향키로 쪽이 넘어가지 않게 합니다. */
      if (ANNO.tool !== 'select' && (k === 'arrowright' || k === 'arrowleft' || k === 'pagedown' || k === 'pageup')) return;
      if (k === 'arrowright' || k === 'pagedown') { ev.preventDefault(); goto(pageNo + 1); }
      if (k === 'arrowleft' || k === 'pageup') { ev.preventDefault(); goto(pageNo - 1); }
      if (k === '+' || k === '=') { ev.preventDefault(); setZoom(zoom + 0.25); }
      if (k === '-' || k === '_') { ev.preventDefault(); setZoom(zoom - 0.25); }
    };
    const blockDrag = ev => ev.preventDefault();
    const annoInEdit = ev => {
      const t = ev && ev.target;
      return !!(t && t.nodeType === 1 && t.closest && t.closest('.tbookv-anno-edit'));
    };
    const blockCopy = ev => {
      if (fEnt || annoInEdit(ev)) return;
      ev.preventDefault(); return false;
    };
    document.addEventListener('keydown', blockKeys, true);
    if (!fEnt) {
      root.addEventListener('dragstart', blockDrag);
      root.addEventListener('copy', blockCopy);
      root.addEventListener('selectstart', blockCopy);
    }
    let mo = null;
    const cleanup = () => {
      document.removeEventListener('keydown', blockKeys, true);
      document.removeEventListener('fullscreenchange', onFullChange);
      document.removeEventListener('webkitfullscreenchange', onFullChange);
      if (mo) { try { mo.disconnect(); } catch (e) { /* 무시 */ } mo = null; }
    };
    const closeBtn = $('[data-close]', root);
    if (closeBtn) closeBtn.addEventListener('click', cleanup);
    /* 닫기·바깥 클릭·Esc 어느 쪽으로 닫혀도 단축키·전체화면 감지를 풀어 둡니다. */
    if (window.MutationObserver) {
      const host = $('#modal-root');
      if (host) {
        mo = new MutationObserver(() => {
          if (!modalEl || !modalEl.isConnected) cleanup();
        });
        mo.observe(host, { childList: true, subtree: true });
      }
    }

    function noteOffline(msgs) {
      if (flag) { flag.textContent = L('데모 모드', 'Demo mode'); flag.className = 'badge badge-yellow'; }
      if (status) status.textContent = '';
      if (!stage) return;
      stage.innerHTML = `<div class="tbookv-fallback">
        <strong>${esc(msgs.title)}</strong>
        <p>${esc(msgs.body)}</p>
        <p class="note-line">${L('대표님이 script.google.com에서 __warmup_ 실행 → 권한 ‘허용’을 한 번 하시면 전체 교재가 이 화면에서 바로 열립니다.', 'Once the director runs __warmup_ in script.google.com and allows the permissions, every book opens right here.')}</p>
      </div>`;
    }

    /* 강사가 올린 PDF를 이 기기에서 바로 펼칠 수 없을 때 — 같은 PDF를 한 번 골라 판서를 시작합니다.
       (올린 자료 자체는 그대로 남아 있고, 고른 파일은 이 기기에만 기억합니다.) */
    function noteFileNeedsPick(f) {
      if (flag) { flag.textContent = L('파일 다시 고르기', 'Pick the file'); flag.className = 'badge badge-yellow'; }
      if (status) status.textContent = '';
      if (!stage) return;
      stage.innerHTML = `<div class="tbookv-fallback">
        <strong>${L('이 PDF를 이 기기에서 한 번만 골라 주세요.', 'Choose this PDF once on this device.')}</strong>
        <p>${L('올려 둔 자료는 그대로 학생에게 남아 있습니다. 여기서 같은 PDF를 고르면 바로 펼쳐져 판서할 수 있고, 이 기기에는 기억해 두어 다음부터는 한 번에 열립니다.', 'The uploaded material stays for the student. Pick the same PDF here to open and annotate it, and this device remembers it for next time.')}</p>
        <label class="btn btn-primary btn-sm tbookv-pick-btn">📄 ${L('PDF 파일 고르기', 'Choose a PDF')}
          <input type="file" accept="application/pdf,.pdf" hidden /></label>
      </div>`;
      const inp = $('input[type=file]', stage);
      if (!inp) return;
      inp.addEventListener('change', async () => {
        const file = inp.files && inp.files[0];
        if (!file) return;
        try {
          const dataUrl = await readAsDataUrl(file);
          const bytes = dataUrlBytes(dataUrl);
          if (!bytes) throw new Error('read');
          pdfIdbPut(f, dataUrl);
          const pdfjs = await loadPdfJs();
          doc = await pdfjs.getDocument({ data: bytes, isEvalSupported: false }).promise;
          if (totalEl) totalEl.textContent = String(doc.numPages);
          if (flag) { flag.textContent = L('강사 PDF', 'Teacher PDF'); flag.className = 'badge badge-mint'; }
          if (status) status.textContent = L(`전체 ${doc.numPages}쪽 · 판서 가능`, `All ${doc.numPages} pages · annotate`);
          await goto(1);
        } catch (err) {
          toast(L('PDF를 열지 못했습니다. 다른 PDF 파일로 다시 시도해 주세요.', 'Could not open that PDF — please try another file.'), 'err');
        }
      });
    }

    let renderToken = 0;
    async function renderPage() {
      if (!doc || !stage) return;
      const my = ++renderToken;
      const page = await doc.getPage(pageNo);
      if (my !== renderToken || !stage.isConnected) return;
      const base = page.getViewport({ scale: 1 });
      const avail = Math.max(240, (stage.clientWidth || 360) - 24);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const vp = page.getViewport({ scale: (avail / base.width) * dpr * zoom });
      annoCloseEditor(true);
      stage.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'tbookv-pagewrap';
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(vp.width);
      canvas.height = Math.floor(vp.height);
      canvas.style.width = `${Math.round(zoom * 100)}%`;
      canvas.style.maxWidth = 'none';
      wrap.appendChild(canvas);
      if (!fEnt) {
        const wm = document.createElement('div');
        wm.className = 'tbookv-wm';
        wm.textContent = [who, L('수업용 · 배포 금지', 'Class use · do not share'), todayISO()].filter(Boolean).join(' · ');
        wrap.appendChild(wm);
      }
      stage.appendChild(wrap);
      await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      if (jumpEl) jumpEl.value = String(pageNo);
      annoMount();
    }

    async function goto(n, keepScroll) {
      if (!doc) return;
      pageNo = Math.max(1, Math.min(doc.numPages, n));
      if (status) status.textContent = '';
      try {
        await renderPage();
        if (!keepScroll && stage) stage.scrollTo({ left: 0, top: 0 });
      } catch (err) { console.warn('render', err); }
    }

    const prevBtn = $('#tbookv-prev', root), nextBtn = $('#tbookv-next', root);
    if (prevBtn) prevBtn.addEventListener('click', () => goto(pageNo - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => goto(pageNo + 1));
    if (jumpEl) {
      const jump = () => { const n = Number(jumpEl.value); if (n) goto(n); };
      jumpEl.addEventListener('change', jump);
      jumpEl.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); jump(); } });
    }
    const zoomOutBtn = $('#tbookv-zoom-out', root), zoomInBtn = $('#tbookv-zoom-in', root);
    if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => setZoom(zoom - 0.25));
    if (zoomInBtn) zoomInBtn.addEventListener('click', () => setZoom(zoom + 0.25));
    if (wideBtn) wideBtn.addEventListener('click', toggleWide);
    if (fullBtn) fullBtn.addEventListener('click', toggleFull);
    /* 강사 업로드 PDF(kind 'file') 바로 다운로드 — 자사 교재(kind 'book') 뷰어에는 이 버튼이 없습니다. */
    const dlBtn = $('#tbookv-dl', root);
    if (dlBtn) dlBtn.addEventListener('click', () => downloadMaterialFile(fEnt, { studentCtx: role === 'student' ? studentCtx : null }));
    annoWireBar();

    (async () => {
      let data = null;
      /* 강사가 올린 PDF — 서버 교재 대신 이 자료의 바이트를 펼칩니다. */
      if (fEnt) {
        if (flag) { flag.textContent = L('강사 PDF', 'Teacher PDF'); flag.className = 'badge badge-mint'; }
        try {
          data = await fileEntryPdfBytes(fEnt, pct => {
            if (status) status.textContent = pct >= 100
              ? L('PDF를 화면에 펼치는 중…', 'Drawing the pages…')
              : L(`PDF를 불러오는 중… ${pct}%`, `Loading the PDF… ${pct}%`);
          }, { studentCtx: role === 'student' ? studentCtx : null });
        } catch (err) {
          noteFileNeedsPick(fEnt);
          return;
        }
        try {
          const pdfjs = await loadPdfJs();
          doc = await pdfjs.getDocument({ data: data, isEvalSupported: false }).promise;
          if (totalEl) totalEl.textContent = String(doc.numPages);
          if (status) status.textContent = L(`전체 ${doc.numPages}쪽 · 판서 가능`, `All ${doc.numPages} pages · annotate`);
          await goto(1);
        } catch (err) {
          noteOffline({ title: L('PDF를 화면에 펼치지 못했습니다.', 'The PDF could not be opened here.'), body: L('PDF 파일이 맞는지 확인하고 다시 시도해 주세요.', 'Please check that the file is a PDF and try again.') });
        }
        return;
      }
      try {
        const bytes = await fetchTeachingBookBytes(book, role, { student: studentCtx }, pct => {
          if (status) status.textContent = pct >= 100
            ? L('교재를 화면에 펼치는 중…', 'Drawing the pages…')
            : L(`교재를 불러오는 중… ${pct}%`, `Loading the book… ${pct}%`);
        });
        data = bytes;
        if (flag) { flag.textContent = L('전체 권', 'Full book'); flag.className = 'badge badge-mint'; }
      } catch (err) {
        const code = err && err.code;
        if (book.sample) {
          sample = true;
          if (flag) { flag.textContent = L('맛보기', 'Sample'); flag.className = 'badge badge-yellow'; }
          if (status) status.textContent = L('실시간 서버 승인 전이라 Unit 1 맛보기만 열립니다.', 'Unit 1 sample only until the live server is allowed.');
          try {
            const pdfjs = await loadPdfJs();
            doc = await pdfjs.getDocument({ url: book.sample, isEvalSupported: false }).promise;
            if (totalEl) totalEl.textContent = String(doc.numPages);
            await goto(1);
            return;
          } catch (e2) { noteOffline({ title: L('책을 화면에 펼치지 못했습니다.', 'The book could not be opened here.'), body: L('잠시 후 다시 시도해 주세요.', 'Please try again in a moment.') }); return; }
        }
        noteOffline({
          title: L('전체 교재 열람은 실시간 서버 권한 승인 후 열립니다.', 'The full book opens after the live server is allowed.'),
          body: code === 'file_missing'
            ? L('드라이브 폴더에 이 교재 파일이 아직 없습니다. (원장님 확인 필요)', 'This file is not in the Drive folder yet (director to check).')
            : L('서버 연결 또는 권한이 아직 열리지 않았습니다. 지금은 이 안내만 보입니다.', 'The server or its permissions are not open yet, so only this note shows.')
        });
        return;
      }
      try {
        const pdfjs = await loadPdfJs();
        doc = await pdfjs.getDocument({ data: data, isEvalSupported: false }).promise;
        if (totalEl) totalEl.textContent = String(doc.numPages);
        if (status) status.textContent = sample ? '' : L(`전체 ${doc.numPages}쪽 · 화면 열람 전용`, `All ${doc.numPages} pages · view only`);
        await goto(1);
      } catch (err) {
        noteOffline({ title: L('책을 화면에 펼치지 못했습니다.', 'The book could not be opened here.'), body: L('잠시 후 다시 시도해 주세요.', 'Please try again in a moment.') });
      }
    })();
  }

  function wireTeachingBooks() {
    $$('[data-open-tbook]').forEach(btn => btn.addEventListener('click', () => {
      const book = teachingBook(btn.dataset.openTbook);
      if (book) openTeachingBook(book, { role: 'teacher' });
    }));
    /* 파닉스 수업 바로 열기 — 누르는 순간 전체화면으로 펼칩니다. */
    $$('[data-open-tbook-full]').forEach(btn => btn.addEventListener('click', () => {
      const book = teachingBook(btn.dataset.openTbookFull);
      if (book) openTeachingBook(book, { role: 'teacher', full: true });
    }));
    /* 강사가 올린 PDF — 수업 교재 탭에서 바로 판서 뷰어로 (서버 자료함 포함) */
    $$('[data-open-pdf-book]').forEach(btn => btn.addEventListener('click', () => {
      const f = teacherMaterialById(btn.dataset.openPdfBook);
      if (f) openPdfAnnotation(f, { role: 'teacher' });
    }));
    if (liveOn() && tfCreds() && !tfState.loaded && !tfState.busy) liveLoadTeacherFiles(false, true).then(() => { if (teacherTab === 'books') renderTeacher(); });
  }

  function renderProfileTab(e) {
    return `
      <div class="panel panel-pad">
        <h2 style="font-size:17px;margin-bottom:16px">${L('내 정보', 'My details')}</h2>
        <div class="form-grid">
          <div class="field"><label>${L('이름', 'Name')}</label><input value="${esc(e.student.name)}" readonly /></div>
          <div class="field"><label>${L('연락처', 'Phone')}</label><input value="${esc(e.student.phone)}" readonly /></div>
          <div class="field"><label>${L('연령 · 학년', 'Age · level')}</label><input value="${esc(e.student.age || '-')}" readonly /></div>
          <div class="field"><label>${L('강사 유형', 'Teacher')}</label><input value="${esc(teacherName(e))}" readonly /></div>
          <div class="field"><label>${L('현재 레벨', 'Current level')}</label><input value="${esc(e.student.level || '-')}" readonly /></div>
          <div class="field full"><label>${L('수업 목표', 'Goal')}</label><input value="${esc(e.student.goal || '-')}" readonly /></div>
          <div class="field full"><label>${L('남기신 말', 'Notes')}</label><textarea readonly>${esc(e.student.note || '')}</textarea></div>
        </div>
        <p class="note-line">${L('정보를 바꾸려면', 'To change anything, write to')} <a href="mailto:${esc(CFG.business.email)}">${esc(CFG.business.email)}</a>${L('으로 알려 주세요.', '.')}</p>
      </div>
      <div class="panel panel-pad">
        <h3 style="font-size:15px;margin-bottom:8px">${L('고정 수업 시간', 'Your regular class time')}</h3>
        <p style="font-size:14px;color:var(--ink2)">${e.fixed ? `${weekdayLabel(e.fixed.weekday)} ${fmtTime(e.fixed.time)} (${isEn() ? `${minutesOf(e)} min` : `${minutesOf(e)}분`})` : L(`아직 정해지지 않았습니다 (${minutesOf(e)}분 수업)`, `Not set yet (${minutesOf(e)}-minute classes)`)}</p>
        <p style="font-size:13px;color:var(--muted);margin-top:8px">${L('희망 시간', 'Preferred times')} · ${prefSummary(e)}</p>
        <p class="note-line">${L('요일·시간은 1개월(4주) 고정 시간표로 진행합니다. 다음 달 시간표는 매월 마지막 주에 담당 선생님과 상의해 조정해 주세요.', 'Your days and time stay fixed for one month (4 weeks). To change next month’s timetable, talk it over with your teacher during the last week of this month.')}</p>
      </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* 수업 액션 (변경·연기·입장·취소)                                      */
  /* ------------------------------------------------------------------ */
  function findBooking(id) { return state.bookings.find(b => b.id === id); }

  function wireLessonActions(e) {
    $$('[data-lesson-change]').forEach(b => b.addEventListener('click', () => openReschedule(findBooking(b.dataset.lessonChange), e)));
    $$('[data-lesson-defer]').forEach(b => b.addEventListener('click', () => deferLesson(findBooking(b.dataset.lessonDefer), e)));
    $$('[data-lesson-cancel]').forEach(b => b.addEventListener('click', () => cancelLesson(findBooking(b.dataset.lessonCancel), e)));
    $$('[data-lesson-latecancel]').forEach(b => b.addEventListener('click', () => openStudentLateCancel(findBooking(b.dataset.lessonLatecancel), e)));
    $$('[data-tab-jump]').forEach(b => b.addEventListener('click', () => { myTab = b.dataset.tabJump; renderMyPage(); }));
  }

  function openReschedule(b, e) {
    if (!b) return;
    const blockMsg = changeBlockMessage(b);
    if (blockMsg) { toast(blockMsg, 'err'); return; }
    const dates = bookableDates();
    let pickDate = b.date;
    if (!dates.includes(pickDate)) pickDate = dates[0];

    const root = openModal(`
      <button class="modal-x" data-close>✕</button>
      <h2>${L('수업 시간 변경', 'Change class time')}</h2>
      <p class="modal-sub">${L(`현재 ${fmtDate(b.date)} ${fmtTime(b.time)} · 수업 하루 전(24시간 전)까지 변경할 수 있습니다.`,
        `Now ${fmtDate(b.date)} ${fmtTime(b.time)} · you can change a class up to 24 hours before it starts.`)}</p>
      ${kstLine()}
      ${changePolicyBox(L('아래 <b>강사 가능 시간표</b>에서 다른 요일·시간을 클릭하면 바로 변경됩니다.',
        'In the <b>teacher’s timetable</b> below, click another day and time to change it. It applies immediately.'))}
      <div class="date-strip" id="rs-dates"></div>
      <div class="slot-grid" id="rs-slots" style="margin-top:10px"></div>
      <div class="modal-foot">
        <button class="btn btn-line" data-close>${L('취소', 'Cancel')}</button>
      </div>`, { center: true, wide: true });

    function paint() {
      $('#rs-dates', root).innerHTML = dates.map(d => `
        <button class="date-chip ${d === pickDate ? 'on' : ''}" data-rs-date="${d}">
          <span class="dc-w">${(isEn() ? DAYS_EN : DAYS)[parseDate(d).getDay()]}</span>
          <span class="dc-d">${parseDate(d).getDate()}</span>
        </button>`).join('');
      $$('[data-rs-date]', root).forEach(el => el.addEventListener('click', () => { pickDate = el.dataset.rsDate; paint(); }));
      $('#rs-slots', root).innerHTML = slotsFor(minutesOf(e), teacherOfEnrollment(e)).map(t => {
        const st = slotState(e, pickDate, t);
        if (st.state === 'mine' && st.booking.id === b.id) return `<button class="slot mine" disabled>${fmtTime(t)}<small>${L('현재 수업', 'current')}</small></button>`;
        if (st.state === 'free') return `<button class="slot" data-rs-slot="${pickDate}|${t}">${fmtTime(t)}<small>${L('가능', 'free')}</small></button>`;
        const rsLabel = st.state === 'unavailable' ? L('강사 불가', 'unavailable') : st.state === 'past' ? L('지난 시간', 'past') : L('마감', 'taken');
        return `<button class="slot busy" disabled>${fmtTime(t)}<small>${rsLabel}</small></button>`;
      }).join('');
      $$('[data-rs-slot]', root).forEach(el => el.addEventListener('click', () => {
        const [d, t] = el.dataset.rsSlot.split('|');
        const prev = { date: b.date, time: b.time };
        b.date = d; b.time = t;
        save();
        log(`${e.student.name} 님 수업 시간 변경 ${fmtDate(prev.date)} ${prev.time} → ${fmtDate(d)} ${fmtTime(t)}`);
        closeModal();
        toast(L('수업 시간이 변경되었습니다.', 'Your class time has been changed.'), 'ok');
        renderMyPage();
      }));
    }
    paint();
  }

  async function deferLesson(b, e) {
    if (!b) return;
    const blockMsg = changeBlockMessage(b);
    if (blockMsg) { toast(blockMsg, 'err'); return; }
    if (deferralsLeft(e) <= 0) {
      toast(L('이번 달 연기 가능 횟수를 모두 사용했습니다.', 'You have used all postponements for this month.'), 'err');
      return;
    }
    const ok = await confirmDialog({
      title: L('수업을 연기할까요?', 'Postpone this class?'),
      message: L(`${fmtDate(b.date)} ${fmtTime(b.time)} 수업을 연기하면 수업권 1회가 돌아오고 <b>보강 쿠폰 1장</b>이 생깁니다. (이번 달 남은 연기 ${deferralsLeft(e)}회)`,
        `Postponing the class on ${fmtDate(b.date)} ${fmtTime(b.time)} returns one class credit and adds <b>one make-up ticket</b>. (${deferralsLeft(e)} postponements left this month.)`),
      okText: L('연기하기', 'Postpone')
    });
    if (!ok) return;
    b.status = 'deferred';
    e.credits.used = Math.max(0, e.credits.used - 1);
    e.coupons += 1;
    e.deferrals.used += 1;
    log(`${e.student.name} 님 ${fmtDate(b.date)} ${fmtTime(b.time)} 수업 연기 → 보강 쿠폰 1장`);
    save();
    toast(L('수업을 연기했습니다. 보강 쿠폰이 1장 생겼어요.', 'Class postponed. One make-up ticket has been added.'), 'ok');
    renderMyPage();
  }

  async function cancelLesson(b, e) {
    if (!b) return;
    const blockMsg = changeBlockMessage(b);
    if (blockMsg) { toast(blockMsg, 'err'); return; }
    const ok = await confirmDialog({
      title: L('예약을 취소할까요?', 'Cancel this booking?'),
      message: L(`${fmtDate(b.date)} ${fmtTime(b.time)} 예약을 취소하면 수업권 1회가 돌아옵니다. (보강 쿠폰은 생기지 않습니다)`,
        `Cancelling the booking on ${fmtDate(b.date)} ${fmtTime(b.time)} returns one class credit. (No make-up ticket is issued.)`),
      okText: L('취소하기', 'Cancel booking'), tone: 'danger'
    });
    if (!ok) return;
    b.status = 'cancelled';
    e.credits.used = Math.max(0, e.credits.used - 1);
    log(`${e.student.name} 님 ${fmtDate(b.date)} ${fmtTime(b.time)} 예약 취소`);
    save();
    toast(L('예약을 취소했습니다.', 'Booking cancelled.'), 'ok');
    renderMyPage();
  }

  async function openStudentLateCancel(b, e) {
    if (!b) return;
    if (!isSameDayLesson(b) || b.status !== 'booked') { toast(L('당일 예정된 수업에만 적용됩니다.', 'This applies only to a class scheduled today.'), 'err'); return; }
    const fee = lessonFee(e);
    const teacherPay = Math.round(fee * CFG.payroll.studentLateCancelPayRate);
    const companyShare = fee - teacherPay;
    const ok = await confirmDialog({
      title: L('당일 취소는 수업 진행으로 간주됩니다', 'A same-day cancellation counts as a class delivered'),
      message: L(`<b>${fmtDate(b.date)} ${fmtTime(b.time)}</b> 수업을 지금 취소하면 <b>환불되지 않습니다.</b><br />수업 1회가 차감되고, 강사 수업료 <b>${won(teacherPay)}</b>(50%)는 강사에게, 나머지 <b>${won(companyShare)}</b>(50%)는 회사 수익으로 정산됩니다.`,
        `If you cancel <b>${fmtDate(b.date)} ${fmtTime(b.time)}</b> now, <b>it is not refunded.</b><br />One class is deducted; 50% of the lesson fee (<b>${won(teacherPay)}</b>) goes to the teacher and 50% (<b>${won(companyShare)}</b>) is kept by the school.`),
      okText: L('당일 취소 확정', 'Cancel today anyway'), tone: 'danger'
    });
    if (!ok) return;
    const t = teacherOfEnrollment(e);
    b.status = 'cancelled_late';
    b.lateCancelAt = new Date().toISOString();
    if (!settlementOfBooking(b.id)) {
      addSettlement({
        bookingId: b.id, enrollmentId: e.id, teacherId: t ? t.id : '', date: b.date, time: b.time,
        minutes: minutesOf(e), studentName: e.student.name, subject: subjectText(e), type: 'student_late_cancel',
        studentRate: fee, baseRate: teacherBasePay(t, minutesOf(e)), payRate: CFG.payroll.studentLateCancelPayRate,
        teacherPay, companyShare, note: '학생 당일취소 · 수업권 1회 차감(환불 불가)'
      });
    }
    log(`${e.student.name} 님 ${fmtDate(b.date)} ${fmtTime(b.time)} 당일 취소 — 수업권 1회 차감 · 강사 ${won(teacherPay)}(50%) / 회사 ${won(companyShare)}(50%)`);
    save();
    toast(L('당일 취소로 처리했습니다. 수업권 1회가 차감되고 정산에 반영되었습니다.', 'Cancelled as a same-day cancellation. One class was deducted and the settlement updated.'), 'ok');
    renderMyPage();
  }

  /* ------------------------------------------------------------------ */
  /* 강사 포털                                                          */
  /* ------------------------------------------------------------------ */
  function currentTeacher() {
    if (!session || session.role !== 'teacher') return null;
    return teacherById(session.teacherId);
  }
  /* 원장님 승인 대기(approved=false) 강사인지 — 포털을 잠그고 안내를 띄웁니다.
     · 서버가 준 pending 값을 우선 보고, 없으면 명부의 approved=false 로 판단합니다. */
  function teacherPending(t) {
    if (!t) return false;
    const me = liveMe();
    if (me && me.teacher && me.teacher.teacherId === t.id) return !!me.pending || me.teacher.approved === false;
    return t.approved === false;
  }
  function money(n) { return won(n); }
  function classSuffix(n) {
    return isEn() ? ` ${Number(n) === 1 ? 'class' : 'classes'}` : '건';
  }
  function teacherEnrollments(t) {
    return state.enrollments.filter(e => teacherKeyOf(e) === t.id);
  }
  function teacherBookingsOf(t) {
    const ids = teacherEnrollments(t).map(e => e.id);
    return state.bookings.filter(b => ids.includes(b.enrollmentId));
  }
  function availCount(t) {
    return CFG.weekdays.reduce((n, d) => n + slotsOfDay(t, d.value).length, 0);
  }
  function teacherTypeName(t) {
    const tt = teacherOf(t.type);
    return typeName(tt);
  }
  /* 강사 배지 — 한국어 대표강사(클라라)는 ‘국내 거주 원어민’ 대신 전용 배지를 씁니다. */
  function teacherTypeLabel(t, detail) {
    if (isKoreanTutor(t)) {
      const c = koreanTutorCfg() || {};
      const b = detail ? (c.badgeDetail || c.badge) : (c.badge || c.badgeDetail);
      const ko = (b && b.ko) || '한국어 전담 · 대표강사';
      const en = (b && b.en) || 'Lead Korean Instructor';
      return isEn() ? en : ko;
    }
    return teacherTypeName(t);
  }
  /* 그 강사의 수강료 — config.js teacherTypes 의 rate(30·50분) */
  function teacherRateOf(t) {
    const tt = (CFG.teacherTypes || []).find(x => x.id === (t && t.type));
    return (tt && tt.rate) ? tt.rate : null;
  }
  function teacherRateText(t) {
    const r = teacherRateOf(t);
    if (!r) return '';
    return isEn()
      ? `30 min ${won(r[30])} · 50 min ${won(r[50])}`
      : `30분 ${won(r[30])} · 50분 ${won(r[50])}`;
  }
  /* 선생님 카드·상세 모달용 — 할인 전 정가 취소선 + 할인중 배지 포함 */
  function teacherRateTextHTML(t) {
    const tt = (CFG.teacherTypes || []).find(x => x.id === (t && t.type));
    if (!tt || !tt.rate) return '';
    return [30, 50].map(m => (isEn() ? `${m} min ` : `${m}분 `) + rateHTML(m, tt.id)).join(' · ');
  }

  /* 📌 강사 필독사항 — 매월 30일까지 출결표 상호 확인 + 월 정산 강사료 30,000원 이하 합산 지급 (2026-12-20) */
  function teacherMustRead() {
    const img = `assets/attendance-example-${isEn() ? 'en' : 'kr'}.png`;
    return `<div class="panel panel-pad must-read must-read-teacher" id="teacher-must-read">
      <div class="must-read-head">
        <span class="must-read-badge">📌 ${L('필독사항', 'Must-Read Notice')}</span>
        <h2>${L('매월 30일까지 — 학생과 수업 출결표를 함께 확인해 주세요', 'By the 30th of every month — confirm the attendance sheet with your student')}</h2>
      </div>
      <p class="must-read-lead">${L('매월 <b>30일까지</b> 마지막 수업 시간에 담당 강사와 <b>수업 출결표(출석·결석·보강·당일취소)</b>를 함께 확인해 주세요. <b>학생이 출결표 확인을 마쳐야 강사료 정산·지급이 진행</b>됩니다.',
        'By the <b>30th of every month</b>, please review and confirm the <b>Attendance &amp; Make-up Sheet</b> (completed, absent, make-up, same-day cancellations) together with your student during the last class of the month. <b>Monthly payout is released after the student confirms the attendance sheet.</b>')}</p>
      <p class="must-read-book">📚 ${L('<b>학생별 수업 교재 업로드</b> — 각 강사는 담당 학생마다 해당 수업 교재를 <b>학생이 다운로드할 수 있도록</b> 올려 두고, <b>첫 정규 수업이 확정되면</b> 해당 교재 자료를 반드시 첨부해 주세요. (<b>📁 Teaching materials → 📚 My teaching materials (library)</b> · 아래 안내 참고)',
        '<b>Upload each student’s class textbook</b> — every teacher uploads the class textbook for each student so the student can download it, and <b>when the first regular class is confirmed</b>, the textbook material must be attached. (<b>📁 Teaching materials → 📚 My teaching materials (library)</b> · see the notice below)')}</p>
      <p class="must-read-pay">🌐 ${L('해외송금수수료 절감을 위해 월 정산 강사료가 <b>30,000원 이하</b>인 경우, <b>다음 달 수업료와 합산하여 그 다음 달 5일</b>에 함께 지급됩니다.',
        'To save on international wire transfer fees, if a monthly payout is <b>KRW 30,000 or less</b>, it will be combined with the following month\'s pay and sent together on the <b>5th of the month after that</b>.')}</p>
      <p class="must-read-tip">🗓️ ${L('이미 정규 결제·예약된 수업의 취소·보강·결석 처리는 <b>🎯 대기·매칭 / 📅 오늘 수업</b>의 수업 카드 버튼에서 하시면 됩니다. (미결제 학생은 취소할 수업이 없어 <b>✏️ Edit schedule</b>에서 시작일만 바꿔 저장하시면 됩니다.)',
        'To cancel a booked class, arrange a make-up or record an absence, use the buttons on the class card in <b>🎯 Standby &amp; matches / 📅 Today</b>. (An unpaid student has no class to cancel — just change the Start Date in <b>✏️ Edit schedule</b> and save.)')}</p>
      <figure class="must-read-fig">
        <a href="${img}" target="_blank" rel="noopener" aria-label="${L('출결표 확인 예시 크게 보기', 'Open the attendance sheet example full size')}">
          <img src="${img}" alt="${L('수업 출결표 확인 예시 — 날짜·출석·보강·당일취소 상태와 확인 체크', 'Attendance &amp; make-up sheet example — dates, completed/make-up/same-day cancel status and the confirm check')}" loading="lazy" decoding="async" />
        </a>
        <figcaption>${L('눌러서 크게 보기 — 학생과 함께 확인하는 출결표 예시', 'Tap to enlarge — the attendance sheet example you check with your student')}</figcaption>
      </figure>
    </div>`;
  }

  /* 📚 학생별 수업 교재 업로드 안내 — 강사 포털 상단 공지 (2026-12-23 대표님 지시)
     · 담당 학생마다 해당 수업 교재를 올려 두어 학생이 내려받을 수 있게 합니다.
     · 첫 정규 수업이 확정되면 해당 교재 자료를 반드시 첨부(업로드)합니다. */
  function teacherMaterialNotice() {
    return `<div class="tp-mat-notice" role="note" id="teacher-material-notice">
      <div class="tp-mat-notice-head">
        <span class="tp-mat-notice-ico" aria-hidden="true">📚</span>
        <div>
          <strong>${L('학생별 수업 교재 업로드 (필독)', 'Upload each student’s class textbook (required)')}</strong>
          <span>${L('담당 학생마다 그 학생의 수업 교재를 올려 두어야 학생이 내려받아 예습할 수 있습니다.', 'Every student needs their own class textbook uploaded so they can download it before class.')}</span>
        </div>
      </div>
      <ol class="tp-mat-notice-steps">
        <li><b>${L('① 내 자료함에 한 번 올리고 → 학생에게 연결', '① Upload once to your library → assign to students')}</b>${L('<b>📁 수업 자료 → 📚 내 수업자료 (자료함)</b>에서 교재(PDF·이미지·문서·음원, 2MB까지)를 한 번 올린 뒤, <b>[👥 학생에게 연결]</b>로 담당 학생에게 연결하세요. 또는 학생 카드의 <b>[📤 직접 업로드]</b>로 바로 올려도 됩니다. 연결된 자료는 그 학생의 <b>내 강의실 → 📎 학습자료</b>와 <b>수업방 📚 버튼</b>에 바로 뜹니다. 2MB가 넘는 파일은 구글 드라이브 링크로 올려 주세요. <i>자사 교재(와우파닉스 · 안녕, 한글!)는 [📚 교재 배정]으로 화면 열람 전용으로 열어 주며, 내려받기·인쇄는 되지 않습니다.</i>', 'In <b>📁 Teaching materials → 📚 My teaching materials (library)</b>, upload the textbook once (PDF, image, document or audio, up to 2MB), then link it to your students with <b>[👥 Assign]</b> — or use <b>[📤 Upload for this student]</b> on the student’s card. Linked materials appear at once in the student’s <b>My Classroom → 📎 Materials</b> and in the classroom <b>📚 button</b>. For files over 2MB, paste a Google Drive link. <i>Our own textbooks (Wow! Phonics · Annyeong, Hangeul!) are assigned with [📚 Assign] as view-only on screen — download and print stay blocked.</i>')}</li>
        <li><b>${L('② 첫 정규 수업 확정 시 교재 자료 첨부', '② When the first regular class is confirmed — attach the textbook material')}</b>${L('<b>첫 정규 수업이 확정되면</b> 첫 수업 전까지 그 학생의 해당 교재 자료를 반드시 올려 주세요. 첫 수업 확정 안내 메일을 받으면 바로 <b>📁 수업 자료</b>에서 교재를 올리고, [✉️ 학생 이메일로 안내 메일 보내기]를 체크해 학생에게도 보내 주세요.', '<b>As soon as a student’s first regular class is confirmed</b>, upload that student’s textbook material before the first class. When the “Congratulations on your first class” email arrives, go to <b>📁 Teaching materials</b>, upload the textbook and keep [✉️ Email this material to the student] ticked.')}</li>
      </ol>
      <div class="tp-mat-notice-actions">
        <button type="button" class="btn btn-primary btn-sm" data-ttab-go="files">📁 ${L('수업 자료에서 교재 올리기', 'Upload in Teaching materials')}</button>
      </div>
    </div>`;
  }

  function renderTeacher() {
    const view = $('#view-teacher');
    const t = currentTeacher();
    if (!t) { view.innerHTML = loginPrompt('teacher'); const mb0 = $('#tp-mobile-bar'); if (mb0) mb0.hidden = true; return; }
    ensureSettlements();
    if (!teacherMonth) teacherMonth = todayISO().slice(0, 7);

    /* 원장님 승인 전에는 ‘수업용 교재(잠금)’와 ‘강사 약관’만 열립니다(도움말 FAQ·1:1 문의는 열림). */
    const pending = teacherPending(t);
    const pendingTabs = ['books', 'policy', 'help', 'ask'];
    if (pending && pendingTabs.indexOf(teacherTab) < 0) teacherTab = 'books';
    const liveSt = teacherLivePill(t);
    const askWait = tpAskWaiting();
    const askBadge = askWait
      ? `<span class="tp-help-dot" title="${askWait} waiting">${askWait}</span>`
      : (qnaState.newReply ? '<span class="tp-help-dot arrived" title="Answer arrived">✓</span>' : '');

    view.innerHTML = `
      ${kstBanner(true)}
      <div class="tp-head">
        <div class="wrap tp-head-in">
          <div class="tp-id">
            <div class="tp-avatar">${t.photo ? `<img src="${esc(t.photo)}" alt="" />` : esc((t.name.en || t.name.ko).slice(0, 1))}</div>
            <div>
              <h1>${T('portal')} ${pending ? `<span class="badge badge-yellow" style="vertical-align:middle;margin-left:6px">⏳ ${L('승인 대기', 'Awaiting approval')}</span>` : ''}${(t.registeredVia === 'invite' && !t.live) ? `<span class="badge badge-red" style="vertical-align:middle;margin-left:6px">⛔ ${L('서버 미연결 · 로컬 임시 저장', 'Not on server · local only')}</span>` : ''}</h1>
              <p>${esc([teacherDisplayName(t), teacherTypeLabel(t), (isEn() ? (t.place.en || t.place.ko) : t.place.ko)].filter(Boolean).join(' · '))} · ${T('loggedInAs')} ${esc(t.login)} <span class="tp-live-pill ${liveSt.cls}"${liveSt.retry ? ' data-tp-retry="1" role="button" tabindex="0"' : ''} title="${esc(liveSt.title || liveSt.label)}">${esc(liveSt.label)}</span></p>
            </div>
          </div>
          <div class="tp-tools">
            <button type="button" class="btn btn-ghost-light btn-sm tp-help-btn ${teacherTab === 'help' ? 'on' : ''}" data-ttab-go="help">❓ ${L('FAQ', 'FAQ')}</button>
            <button type="button" class="btn btn-ghost-light btn-sm tp-help-btn ${teacherTab === 'ask' ? 'on' : ''}" data-ttab-go="ask">💬 ${L('1:1 문의', 'Ask the director')}${askBadge}</button>
            <div class="lang-switch" role="group" aria-label="Language">
              <button type="button" data-tlang="ko" class="${lang === 'ko' ? 'on' : ''}">한국어</button>
              <button type="button" data-tlang="en" class="${lang === 'en' ? 'on' : ''}">English</button>
            </div>
            <button class="btn btn-ghost-light btn-sm" data-action="logout">${T('logout')}</button>
          </div>
        </div>
        <div class="wrap">
          <div class="tp-tabs">
            ${pending ? `
              ${teacherTabBtn('books', '📚', L('수업용 교재', 'Class textbooks'))}
              ${teacherTabBtn('policy', '📄', T('tabPolicy'))}` : `
              ${teacherTabBtn('live', '🎯', L('대기·매칭', 'Standby & matches'))}
              ${teacherTabBtn('today', '📅', T('tabToday'))}
              ${teacherTabBtn('profile', '👤', L('내 프로필', 'My profile'))}
              ${teacherTabBtn('books', '📚', L('수업용 교재', 'Class textbooks'))}
              ${teacherTabBtn('avail', '🕒', T('tabAvail'))}
              ${teacherTabBtn('pay', '💰', T('tabPay'))}
              ${teacherTabBtn('files', '📁', L('수업 자료', 'Teaching materials'))}
              ${teacherTabBtn('agree', '📝', L('수업 협약서', 'Class agreement'))}
              ${teacherTabBtn('policy', '📄', T('tabPolicy'))}`}
          </div>
        </div>
      </div>
      <div class="page tp-body" style="padding-top:0">
        <div class="wrap" id="tp-body">
          ${pending ? '' : '<div id="tp-wait-banner"></div>'}
          ${pending ? '' : withTeacherEn(() => teacherCommentBanner(t))}
          ${pending ? teacherPendingNotice(t) : `
          ${(teacherTab === 'help' || teacherTab === 'ask') ? '' : withTeacherEn(() => teacherRoomBar(t))}
          ${teacherNoticesBlock(t)}
          ${(teacherTab === 'help' || teacherTab === 'ask') ? '' : teacherCheerNotice(t)}`}
          <div id="tp-tab-start"></div>
          ${teacherTabBody(t)}
        </div>
      </div>`;

    wireTeacher(t);
    syncTeacherMobileBar(pending);
    /* 미답변 배지 — 강사 문의 목록을 60초마다 한 번만 조용히 받아 옵니다 (2026-12-29). */
    if (!pending && liveOn() && liveCache.cred && !qnaState.busy) {
      if (qnaState.kind !== 'teacher') { qnaState.kind = 'teacher'; qnaState.list = []; qnaState.at = 0; qnaState.mode = 'form'; qnaState.view = null; }
      if (Date.now() - qnaState.at > 60000) liveLoadInquiries();
    }
    if (!pending) startWaitWatch(t); else stopWaitWatch();
  }

  /* 강사 포털 실시간 연결 상태 — Live / Offline(로컬 저장) / Connecting… (2026-12-29 P1-7) */
  function teacherLivePill(t) {
    const me = liveMe();
    if (liveOn() && me) return { cls: 'on', label: L('실시간 연결됨', 'Live') };
    if (t && t.registeredVia === 'invite' && !t.live) return { cls: 'off', label: L('서버 미연결 · 이 브라우저에 저장', 'Offline — saved in this browser') };
    return { cls: 'wait', label: L('연결 중… · 다시 시도', 'Connecting… · tap to retry'), retry: true, title: L('눌러서 서버에 다시 연결합니다', 'Tap to reconnect to the server') };
  }
  function tpAskWaiting() {
    if (qnaState.kind !== 'teacher') return 0;
    return (qnaState.list || []).filter(r => r.status !== 'done').length;
  }
  function syncTeacherMobileBar(pending) {
    const bar = $('#tp-mobile-bar');
    if (!bar) return;
    const onTeacher = currentRoute() === 'teacher' && !!currentTeacher();
    bar.hidden = !!pending || !onTeacher;
    $$('[data-ttab-go]', bar).forEach(b => b.classList.toggle('on', b.dataset.ttabGo === teacherTab));
    const dot = $('#tp-mb-ask-dot', bar);
    if (dot) {
      const n = tpAskWaiting();
      dot.hidden = !(n || qnaState.newReply);
      dot.textContent = n ? String(n) : (qnaState.newReply ? '✓' : '');
    }
  }
  /* 탭을 누르면 모바일에서 본문이 바로 보이게 스크롤 (#tp-tab-start) */
  function tpScrollToTabs() {
    requestAnimationFrame(() => {
      const el = document.getElementById('tp-tab-start');
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      const need = window.innerWidth <= 960 ? top > 120 : top > window.innerHeight - 120;
      if (need) { try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { el.scrollIntoView(); } }
    });
  }
  async function retryTeacherStatus() {
    if (!liveOn() || !liveCache.cred) { toast(L('실시간 서버에 연결되지 않았습니다. 잠시 후 다시 시도해 주세요.', 'The live server is unreachable. Please try again shortly.'), 'err'); return; }
    try {
      const res = await liveCall('teacherStatus', { login: liveCache.cred.login, pin: liveCache.cred.pin });
      if (res && res.ok) { setLiveMe(res); liveUpsertTeacher(res.teacher); toast(L('서버에 연결되었습니다.', 'Connected to the server.'), 'ok'); }
      else toast(L('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'Could not reach the server — please try again in a moment.'), 'err');
    } catch (e) { toast(L('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'Could not reach the server — please try again in a moment.'), 'err'); }
    if (currentRoute() === 'teacher') renderTeacher();
  }

  /* 승인 대기 강사에게 보이는 안내 — 승인되면 무엇이 열리는지 한 번에 알려 줍니다. */
  function teacherPendingNotice(t) {
    const localOnly = !!(t && t.registeredVia === 'invite' && !t.live);
    return `<div class="panel panel-pad tp-pending" role="status">
      <div style="display:flex;gap:14px;align-items:flex-start">
        <span class="done-ico" style="background:#fff5e0;color:#b7791f;flex:none">⏳</span>
        <div>
          ${localOnly
            ? `<h2 style="font-size:18px;margin-bottom:8px;color:#b7791f">${L('아직 실시간 명부(서버)에 올라가지 않았습니다', 'Not on the live roster yet')}</h2>`
            : `<h2 style="font-size:18px;margin-bottom:8px">${L('원장님 승인 대기 중입니다', 'Waiting for the director’s approval')}</h2>`}
          <p style="color:var(--muted);font-size:14px;line-height:1.7;margin:0">
            ${localOnly
              ? L('등록 정보가 이 브라우저에만 저장되어 있어 원장님 승인 목록에 보이지 않습니다. 아래 버튼을 누르면 사진·경력·소개·가능 시간을 그대로 서버 명부에 올리고 원장님께 알림 메일을 보냅니다. 승인은 원장님이 하십니다.', 'Your registration is saved in this browser only, so it is not in the director’s approval list. The button below sends your photo, experience, introduction and hours to the live roster and emails the director. The director decides the approval.')
              : L('등록은 정상적으로 접수되었습니다. 원장님이 [승인]을 누르는 순간 이 화면이 바로 열리고, 다음이 한꺼번에 적용됩니다.', 'Your registration was received. The moment the director approves, this screen opens and all of the following apply at once.')}
          </p>
          <ul style="margin:10px 0 0 18px;color:var(--muted);font-size:13.5px;line-height:1.9">
            <li>${L('홈페이지 Best Teacher 카드에 사진·강점·가능 시간이 노출됩니다.', 'Your photo, strengths and hours appear on the homepage Best Teacher card.')}</li>
            <li>${L('레벨테스트·수강 신청 시간표에 선생님의 가능 시간이 열립니다.', 'Your available hours open on the level-test and enrolment timetable.')}</li>
            <li>${L('📚 수업용 교재(와우파닉스 1~5권)와 📘 파닉스 수업가이드가 일괄로 열립니다.', '📚 Class textbooks (Wow! Phonics 1–5) and the 📘 phonics teaching guide open together.')}</li>
          </ul>
          <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
            ${localOnly ? `<button type="button" class="btn btn-primary btn-sm" data-push-local="1"${localSync.busy ? ' disabled' : ''}>📤 ${L('실시간 명부에 올리기', 'Send to the live roster')}</button>` : ''}
            <button type="button" class="btn btn-line btn-sm" data-check-approval="1">🔄 ${L('승인 확인', 'Check approval')}</button>
            <button type="button" class="btn btn-line btn-sm" data-ttab-go="books">📚 ${L('수업용 교재', 'Class textbooks')}</button>
          </div>
          ${localOnly && localSync.error ? `<p style="margin-top:8px;font-size:12.5px;color:#b7791f">${L('마지막 시도 실패: ', 'Last attempt failed: ')}${esc(localSync.error)}</p>` : ''}
        </div>
      </div>
    </div>`;
  }

  /* 강사 — [승인 확인] : 서버에서 지금 상태를 다시 받아 승인됐으면 바로 화면을 엽니다. */
  async function checkTeacherApproval(t) {
    if (!liveOn() || !liveCache.cred) {
      toast(L('실시간 서버에 연결되지 않아 승인 상태를 확인할 수 없습니다. 잠시 후 다시 열어 주세요.', 'The live server is unreachable, so approval cannot be checked yet. Please open this again shortly.'), 'err');
      return;
    }
    try {
      const res = await liveCall('teacherStatus', { login: liveCache.cred.login, pin: liveCache.cred.pin });
      if (!res || !res.ok) { toast(L('승인 상태를 확인하지 못했습니다.', 'Could not check the approval status.'), 'err'); return; }
      setLiveMe(res);
      liveUpsertTeacher(res.teacher);
      if (!res.pending) {
        teacherTab = 'books';
        toast(L('승인되었습니다. 수업용 교재와 파닉스 수업가이드가 열렸습니다.', 'Approved — the class textbooks and phonics teaching guide are now open.'), 'ok');
      } else {
        toast(L('아직 승인 대기 중입니다. 원장님이 [승인]을 누르면 바로 열립니다.', 'Still awaiting approval — it opens the moment the director approves.'), '');
      }
      renderTeacher();
    } catch (err) {
      toast(L('서버에 연결하지 못했습니다.', 'Could not reach the server.'), 'err');
    }
  }

  function teacherTabBtn(tab, icon, label) {
    return `<button type="button" data-tteacher-tab="${tab}" class="${teacherTab === tab ? 'on' : ''}">${icon} ${label}</button>`;
  }

  function teacherTabBody(t) {
    if (teacherTab === 'live') return teacherLiveTab(t);
    if (teacherTab === 'books') return teacherBooksTab(t);
    if (teacherTab === 'profile') return teacherProfileTab(t);
    if (teacherTab === 'avail') return teacherAvailTab(t);
    if (teacherTab === 'pay') return teacherPayTab(t);
    if (teacherTab === 'files') return teacherFilesTab(t);
    if (teacherTab === 'help') return withTeacherEn(() => teacherFaqHtml());
    if (teacherTab === 'ask') return teacherAskTab(t);
    if (teacherTab === 'agree') return withTeacherEn(() => teacherAgreeTab(t));
    if (teacherTab === 'policy') return teacherPolicyTab(t);
    return teacherTodayTab(t);
  }

  /* 강사 포털 상단 공지 — 한 줄 <details>로 접어 오늘 수업·배정 카드가 첫 화면에 바로 오게 합니다.
     FAQ·Ask 탭에서는 공지를 숨겨 바로 본문이 보이게 합니다 (2026-12-29 P0-2). */
  function teacherNoticesBlock(t) {
    if (teacherTab === 'help' || teacherTab === 'ask') return '';
    const parts = [];
    const ag = withTeacherEn(() => teacherAgreementNotice(t));
    if (ag) parts.push({ id: 'agreement', label: L('수업 협약서 서명', 'Class agreement'), html: ag });
    if (teacherTab !== 'pay') {
      parts.push({ id: 'mustread', label: L('필독사항', 'Must-read'), html: teacherMustRead() });
      parts.push({ id: 'textbook', label: L('교재 업로드', 'Textbook upload'), html: teacherMaterialNotice() });
    }
    parts.push({ id: 'principle', label: L('기본원칙', 'Principles'), html: teacherPrincipleNotice() });
    parts.push({ id: 'leveltest', label: L('레벨테스트 안내', 'Level-test guide'), html: teacherLevelTestNotice() });
    let open = false;
    try { open = sessionStorage.getItem('talktalk.tp_notices_open') === '1'; } catch (e) { /* ignore */ }
    return `<details class="tp-notices" id="tp-notices"${open ? ' open' : ''}>
      <summary><span aria-hidden="true">📌</span> <b>${L('공지', 'Notices')} (${parts.length})</b> — ${parts.map(p => esc(p.label)).join(' · ')} · <em>${L('눌러서 펼치기', 'tap to open')}</em></summary>
      <div class="tp-notices-body">${parts.map(p => `<div class="tp-notice-item" data-notice="${p.id}">${p.html}</div>`).join('')}</div>
    </details>`;
  }

  /* 강사 포털 맨 위 — 항상 보이는 기본원칙 */
  function teacherPrincipleNotice() {
    return `<div class="tp-principle" role="note">
      <span class="tp-principle-ico" aria-hidden="true">✓</span>
      <div>
        <strong>${L('학생들과의 약속이 수업의 기본원칙입니다.', 'Keeping your promise with students is the basic principle of every lesson.')}</strong>
        <span>${L('수업 시간 엄수 · 하루 전까지 변경 안내 · 수업 후 수업 커멘트(필수) 남기기 · 레벨테스트 신청 시 6시간 이내 확정', 'Be on time · give a day’s notice for changes · submit the mandatory class comment after every class · confirm level test requests within 6 hours')}</span>
        <span class="tp-principle-rules">${L('· 배정 확정: 레벨테스트 신청 알림을 받으면 6시간 이내에 [대기·매칭] 화면에서 [✅ 시간 확정] 필수', '· Class assignment: confirm level test requests within 6 hours in [Standby & matches]')}<br />${L('· 정산: 매월 1일~말일 완료 수업 → 다음 달 5일 송금 (월 정산 강사료 30,000원 이하 → 다음 달과 합산해 그 다음 달 5일 지급)', '· Pay: classes completed 1st–last day → paid on the 5th of the next month (monthly payout KRW 30,000 or less → combined with next month, paid on the 5th of the month after)')}<br />${L('· 수업이 잡힌 시간은 임의로 중지할 수 없고, 변경은 2주 전 원장님께 알리고 인수인계', '· A booked class cannot be stopped at will; give the director 2 weeks’ notice for a handover')}</span>
      </div>
    </div>`;
  }

  /* 무료 레벨테스트 진행 안내 — 강사 포털 맨 위 공지(2026-12-14 대표님 지시).
     · 테스트는 10~15분, 자료실의 ‘Free Level Test Guide’를 열어 연령별 질문지를 씁니다.
     · 마칠 때 희망 시작일·주당 횟수·선호 시간대를 반드시 확인합니다. */
  function teacherLevelTestNotice() {
    return `<div class="tp-lt-notice" role="note">
      <div class="tp-lt-head">
        <span class="tp-lt-ico" aria-hidden="true">🎓</span>
        <div>
          <strong>${L('무료 레벨테스트 진행 안내 (10~15분)', 'Free level test — how to run it (10–15 min)')}</strong>
          <span>${L('새 학생과의 첫 수업은 무료 레벨테스트입니다. 인사부터 마무리까지 10~15분을 넘기지 마세요.', 'Every new student starts with a free level test. Keep it to 10–15 minutes, from hello to goodbye.')}</span>
        </div>
      </div>
      <ul class="tp-lt-steps">
        <li><b>1. ${L('연령별 질문지', 'Age-band questions')}</b>${L('📁 수업 자료의 ‘Free Level Test Guide & Question Bank (10–15 min)’에서 학생 나이에 맞는 질문과 체크 포인트를 열어 쓰세요. (유아 5~7 · 초등 1~3 · 4~6 · 중등 · 고등 · 성인)', 'Open “Free Level Test Guide & Question Bank (10–15 min)” in 📁 Teaching materials and use the band for the student’s age (Pre-K 5–7 · Grades 1–3 · 4–6 · Middle · High · Adult).')}</li>
        <li><b>2. ${L('마칠 때 꼭 확인', 'Before you say goodbye')}</b>${L('희망 시작일 · 주당 횟수(1~7회)와 수업 길이(30·50분) · 선호 요일·시간대 1·2순위(KST)를 확인하고 [✅ 시간 확정]으로 바로 잡아 주세요. 확인한 첫 수업 가능 일정은 결과지의 확정 요일·시작 시간 칸에도 비워 두지 말고 함께 입력해 제출하세요(학생 이탈 방지).', 'Agree the start date, classes per week (1–7) and length (30/50 min), and the first and second choice of days and times (KST), then lock it in with [✅ Confirm time]. When the test ends, do not leave the schedule blank — enter those days and start time in the result sheet too (prevents drop-offs).')}</li>
        <li><b>3. ${L('통화 후 15분 안에 결과지', 'Result within 15 minutes')}</b>${L('테스트가 끝나면 수업방에서 [✓ End class]를 누르면 [📝 결과지 작성 및 전송] 창이 자동으로 바로 열립니다([대기·매칭]에서 직접 열어도 됩니다). 영역별 평가·추천 과정·수업시간·확정 요일·시작 시간을 골라 보내 주세요. 학생은 결과지를 받은 뒤 7일 안에 결제합니다.', 'When the test ends, [✓ End class] in the classroom opens the [📝 Write & send result] sheet automatically right away ([Standby & matches] still opens it too). Send it with the areas, course, length, days and start time. The student enrols within 7 days of receiving it.')}</li>
      </ul>
      <p class="tp-lt-tip" role="note">💡 <b>${L('첫 수업 일정은 테스트 중에 먼저 확인!', 'Confirm the first-class schedule during the test!')}</b> ${L('테스트 중 학생의 첫 수업 가능 일정(요일·시간·희망 시작일)을 먼저 확인하고, 테스트 종료 직후 결과지([📝 결과지 작성 및 전송])의 일정 칸을 비워 두지 말고 함께 입력해 제출하세요. 학생 이탈을 막는 가장 좋은 방법입니다.', 'Ask the student’s first-class availability (days, time and preferred start date) during the test, then fill the schedule fields in the result sheet ([📝 Write & send result]) and send it right after the test — do not leave them blank. It is the best way to prevent drop-offs.')}</p>
      <p class="tp-lt-cheerline">💡 <b>${L('무료 레벨테스트에 대한 한마디', 'A note on free level tests')}</b> — ${L('무료 레벨테스트가 바로 등록으로 이어지지 않을 수 있지만, 모든 학생은 소중한 예상 고객입니다. 따뜻하고 좋은 첫인상을 남길 수 있도록 최선을 다해 주세요!', 'A free level test may not always lead to immediate enrollment, but every student is a potential regular student. Please do your very best to make a warm, great first impression!')}</p>
      <div class="tp-lt-actions">
        <button type="button" class="btn btn-primary btn-sm" data-open-teach-guide="free-level-test-guide" data-guide-lang="${isEn() ? 'en' : 'ko'}">🎓 ${L('레벨테스트 가이드 열기', 'Open the level test guide')}</button>
        <button type="button" class="btn btn-line btn-sm" data-ttab-go="files">📁 ${L('수업 자료에서 보기', 'Open in Teaching materials')}</button>
      </div>
    </div>`;
  }

  /* 수업 예약이 있는 날에만 보이는 응원 공지 */
  function teacherCheerNotice(t) {
    if (!t) return '';
    const today = teacherBookingsOf(t).filter(b => b.date === todayISO() && b.status === 'booked');
    if (!today.length) return '';
    return `<div class="tp-cheer" role="note">
      <span>♡ ${L('오늘도 즐거운 수업 되시길', 'Wishing you a joyful lesson today')} ♡</span>
      <em>${L(`오늘 수업 ${today.length}건`, `${today.length} class${today.length > 1 ? 'es' : ''} today`)}</em>
    </div>`;
  }

  /* 승인 전에 📚 수업용 교재 탭을 열면 보이는 잠금 안내. */
  function teacherBooksLocked() {
    return `<div class="panel panel-pad">
      <div style="display:flex;gap:14px;align-items:flex-start">
        <span class="done-ico" style="background:#eef2f9;color:#5a6b8c;flex:none">🔒</span>
        <div>
          <h2 style="font-size:18px;margin-bottom:8px">${L('수업용 교재는 원장님 승인 후에 열립니다', 'Class textbooks open after the director approves you')}</h2>
          <p style="color:var(--muted);font-size:14px;line-height:1.7;margin:0">
            ${L('지금은 승인 대기 중입니다. 원장님이 [승인]을 누르면 와우파닉스 1~5권 교재 PDF와 📘 파닉스 수업가이드(Phonics Teaching Guide)가 이 탭에 한꺼번에 열립니다.', 'You are waiting for approval. When the director approves, the Wow! Phonics 1–5 PDFs and the 📘 Phonics Teaching Guide open together in this tab.')}
          </p>
          <p class="note-line" style="margin-top:10px">${L('승인되면 이 화면이 저절로 바뀝니다. 바로 확인하고 싶으면 아래 버튼을 눌러 주세요.', 'This screen updates on its own once you are approved — press the button below to check right away.')}</p>
          <button type="button" class="btn btn-primary btn-sm" data-check-approval="1" style="margin-top:12px">🔄 ${L('승인 확인', 'Check approval')}</button>
        </div>
      </div>
    </div>`;
  }

  /* 📘 파닉스 수업가이드(영문) — 대표님이 주실 PDF/링크 자리.
     config.js 의 teachingGuide.url 만 채우면 이 버튼이 바로 그 파일을 엽니다. */
  function teachingGuideCard() {
    const g = (CFG && CFG.teachingGuide) || {};
    const title = bi(g, 'title') || 'Phonics Teaching Guide';
    const sub = bi(g, 'subtitle') || L('파닉스 수업가이드 — 수업 흐름·발음 포인트·활동 예시', 'Phonics teaching guide — lesson flow, sound points and activity ideas');
    const note = bi(g, 'note');
    const url = String((isEn() ? g.url : (g.urlKo || g.url)) || '').trim();
    const ready = !!url;
    return `<div class="panel panel-pad guide-card" id="teaching-guide">
      <div class="tp-sec-head">
        <div>
          <h2>📘 ${esc(title)}</h2>
          <p>${esc(sub)}</p>
        </div>
        <span class="badge ${ready ? 'badge-mint' : 'badge-yellow'}">${ready ? (g.kind === 'link' ? L('링크', 'Link') : 'PDF') : L('준비 중', 'Preparing')}</span>
      </div>
      ${note ? `<p class="note-line">${esc(note)}</p>` : ''}
      ${ready
        ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
            <a class="btn btn-primary btn-sm" href="${esc(url)}" target="_blank" rel="noopener" data-open-guide="${esc(url)}">📘 ${L('수업가이드 열기', 'Open the teaching guide')}</a>
            <button type="button" class="btn btn-line btn-sm" data-copy-guide="${esc(url)}">📋 ${L('링크 복사', 'Copy link')}</button>
          </div>`
        : `<p class="note-line" style="margin-top:8px">${L('원장님이 영문 수업가이드 파일을 올리면 이 자리에서 바로 열립니다. (승인된 강사에게 자동으로 열립니다.)', 'As soon as the director uploads the English guide, it opens right here — automatically for approved teachers.')}</p>`}
      <p class="guide-hint">${L('수업 중에는 교재 PDF와 이 가이드를 나란히 열어 두고 쓰시면 됩니다.', 'During class, keep the textbook PDF and this guide open side by side.')}</p>
    </div>`;
  }

  /* 강사가 자기 수강생에게 올린 PDF 교재 — 📚 수업 교재 탭에 함께 모아 판서 뷰어로 엽니다.
     서버 자료함(tfState)이 있으면 자료함의 PDF 도 함께 보여 줍니다. */
  function teacherMaterialById(id) {
    const f = (state.files || []).find(x => x.id === id);
    if (f) return f;
    const lf = (tfState.library || []).find(x => x.fileId === id);
    return lf ? tfToFile(lf) : null;
  }
  function teacherPdfMaterials(t) {
    const byPhone = {};
    teacherEnrollments(t).forEach(e => { const k = phoneKey(e.student && e.student.phone); if (k) byPhone[k] = e; });
    const out = (state.files || [])
      .filter(f => isPdfFile(f) && !f.bookId && byPhone[phoneKey(f.phone)])
      .map(f => ({ f, student: byPhone[phoneKey(f.phone)].student.name }));
    (tfState.library || []).forEach(lf => {
      if (!isPdfFile(lf)) return;
      const names = (tfState.students || []).filter(s => (s.links || []).some(l => l.fileId === lf.fileId)).map(s => s.name || s.contact);
      out.push({ f: tfToFile(lf), student: names.length ? names.join(', ') : L('자료함', 'Library') });
    });
    return out.sort((a, b) => String(b.f.uploadedAt || '').localeCompare(String(a.f.uploadedAt || '')));
  }

  /* ---------------- 수업용 교재 탭 (강사 전용 · 화면 열람만) ---------------- */
  function teacherBooksTab(t) {
    if (teacherPending(t)) return teacherBooksLocked();
    const series = [
      { id: 'phonics', label: L('와우파닉스 1~5권', 'Wow! Phonics 1–5') },
      { id: 'hangeul', label: L('안녕, 한글! 6권', 'Annyeong, Hangeul! 1–6') }
    ];
    const card = b => `
      <article class="tbook" data-tbook="${b.id}">
        <button type="button" class="tbook-cover" data-open-tbook="${b.id}" aria-label="${esc(teachingTitle(b))} ${L('열람', 'Open')}">
          <img src="${b.cover}" alt="${esc(teachingTitle(b))} ${L('표지', 'cover')}" loading="lazy" width="514" height="772" />
          <span class="tbook-open">${L('화면으로 열람', 'Read on screen')}</span>
        </button>
        <div class="tbook-body">
          <span class="tbook-series">${esc(teachingSeries(b))} ${b.vol}</span>
          <strong>${esc(teachingTitle(b))}</strong>
          <span class="tbook-lvl">${L(`Level ${b.vol}`, `Level ${b.vol}`)} · ${esc(teachingSub(b))}</span>
          <span>${b.pages}${L('쪽', ' pages')} · ${esc(levelLabel(b.level))}</span>
          <button type="button" class="btn btn-primary btn-sm" data-open-tbook="${b.id}">${L('열람하기', 'Open book')}</button>
          ${buyLinkRow(b)}
        </div>
      </article>`;
    return `
      ${teachingGuideCard()}
      <div class="panel panel-pad tbooks-intro">
        <div class="tp-sec-head">
          <div><h2>📚 ${L('수업용 교재', 'Class textbooks')}</h2>
          <p>${L('수업에 바로 쓰는 교재 11권입니다. 화면에서만 펼쳐지고 다운로드·인쇄·저장은 막혀 있습니다.', 'The eleven books you teach from. They open on screen only — download, print and save are blocked.')}</p></div>
          <span class="badge ${liveOn() ? 'badge-mint' : 'badge-gray'}">${liveOn() ? L('실시간 서버 연결', 'Live server') : L('서버 미연결', 'Server offline')}</span>
        </div>
        <p class="note-line">${L('원본 PDF는 사이트에 올리지 않고 대표님 구글 드라이브 비공개 폴더에만 보관합니다. 화면에 보이는 워터마크는 강사님 이름과 날짜입니다.', 'The original PDFs are not on the website — they stay in the director’s private Drive folder. The watermark shows your name and today’s date.')}</p>
        ${coupangReady() ? `<p class="note-line">${L('📙 파닉스 단계 수업은 이 중 『와우파닉스』 1~5권으로만 진행합니다. 수강생에게는 아래 구매 링크를 함께 보내 주세요.', '📙 Phonics classes use these “Wow! Phonics” books 1–5 only. Please send students the purchase link below.')}
          <button type="button" class="btn btn-line btn-sm" data-copy-coupang="1" style="margin-top:6px">📋 ${L('학생에게 보낼 구매 링크 복사', 'Copy the purchase links for a student')}</button></p>` : ''}
      </div>
      <div class="panel panel-pad tbooks-quick">
        <div class="tq-head">
          <strong>🔤 ${L('파닉스 수업 바로 열기', 'Open a phonics book for class')}</strong>
          <span>${L('권 번호를 누르면 바로 펼쳐지고 전체화면으로 뜹니다.', 'Press a book number — it opens straight into full screen.')}</span>
        </div>
        <div class="tq-row">${TEACHING_BOOKS.filter(b => b.series === 'phonics').map(b => `<button type="button" class="btn btn-primary btn-sm" data-open-tbook-full="${b.id}"><b>${b.vol}${L('권', '')}</b><span>${esc(teachingSub(b))}</span></button>`).join('')}</div>
        <ol class="tq-steps">
          <li><i>1</i><span>${L('수업방에서 ‘화면 공유’를 누르고 이 브라우저 창을 고릅니다.', 'In the classroom press Share screen and choose this browser window.')}</span></li>
          <li><i>2</i><span>${L('수업용 교재에서 권 번호를 눌러 교재를 펼칩니다.', 'Press the book number in Class textbooks to open it.')}</span></li>
          <li><i>3</i><span>${L('‹ › 또는 페이지 번호로 넘기고 ＋ − 로 확대하며 수업합니다.', 'Turn pages with ‹ › or the page number and zoom with ＋ −.')}</span></li>
        </ol>
      </div>
      ${series.map(s => `
        <div class="panel panel-pad">
          <h3 class="tbooks-series">${esc(s.label)}</h3>
          <div class="tbooks-grid">${TEACHING_BOOKS.filter(b => b.series === s.id).map(card).join('')}</div>
        </div>`).join('')}
      ${(() => {
        const pdfList = teacherPdfMaterials(t);
        return `<div class="panel panel-pad" id="tp-pdf-books">
        <div class="tp-sec-head">
          <div><h2>📕 ${L('내가 올린 PDF 교재', 'PDF textbooks I uploaded')}</h2>
          <p>${L('회화·비즈니스 등 강사님이 가진 PDF 교재도 자사 교재와 똑같이 판서 뷰어로 열어 펜·형광펜·텍스트로 수업할 수 있습니다.', 'Your own PDFs for conversation or business classes open in the same annotation viewer, with pen, highlighter and text.')}</p></div>
          <button type="button" class="btn btn-line btn-sm" data-ttab-go="files">📁 ${L('수업 자료에서 올리기', 'Upload in Teaching materials')}</button>
        </div>
        ${pdfList.length ? `<ul class="file-list tp-pdf-list">${pdfList.map(({ f, student }) => `
          <li class="file-item file-pdf">
            <span class="fi-ico">📕</span>
            <span class="fi-main"><b>${esc(f.name || 'PDF')}</b>
              <span class="fi-sub">${esc(student)} · ${f.size ? fileBytesText(f.size) + ' · ' : ''}${fmtDate(String(f.uploadedAt || '').slice(0, 10))}${f.note ? ' · ' + esc(f.note) : ''}</span></span>
            <button type="button" class="btn btn-primary btn-sm" data-open-pdf-book="${esc(f.id)}">📖 ${L('판서 뷰어로 열기', 'Annotate')}</button>
          </li>`).join('')}</ul>`
        : `<p class="note-line" style="margin-top:4px">${L('아직 올린 PDF가 없습니다. 📁 수업 자료에서 학생에게 PDF를 올리면 이 자리와 수업방 📚 버튼에 함께 나타납니다.', 'No PDF yet — upload one in Teaching materials and it appears here and in the classroom’s 📚 button.')}</p>`}
      </div>`;
      })()}
      <div class="panel panel-pad">
        <h3 style="font-size:15px;margin-bottom:8px">${L('교재를 수강생에게 배정하기', 'Assign a book to a student')}</h3>
        <p class="note-line" style="margin-top:0">${L('‘📁 수업 자료’ 탭에서 교재를 골라 배정하면 그 학생의 내 수업 → 학습자료에 바로 뜨고, 결제 확인된 학생에게는 안내 메일도 함께 발송됩니다.', 'Assign a book in Teaching materials — it appears in the student’s My Classroom → Materials, and a confirmation email goes out to paid students.')}</p>
        <button type="button" class="btn btn-line btn-sm" data-ttab-go="files">📁 ${L('수업 자료에서 교재 배정', 'Assign in Teaching materials')}</button>
      </div>`;
  }

  /* ❓ FAQ 검색 — 입력한 글자가 질문·답변에 있는 항목만 남기고, 빈 묶음은 숨깁니다 (2026-12-29 P0-1/P1-9). */
  function wireTeacherFaq() {
    const input = $('#tp-faq-search');
    const box = $('#tp-faq');
    if (!input || !box) return;
    const items = $$('.tp-faq-item', box);
    const groups = $$('.tp-faq-group', box);
    const empty = $('#tp-faq-empty');
    const count = $('#tp-faq-count');
    const paint = () => {
      const q = String(input.value || '').trim().toLowerCase();
      let shown = 0;
      items.forEach(it => {
        const ok = !q || ((it.textContent || '') + ' ' + (it.dataset.k || '')).toLowerCase().indexOf(q) >= 0;
        it.hidden = !ok;
        if (ok) shown += 1;
      });
      groups.forEach(g => {
        const n = $$('.tp-faq-item', g).filter(x => !x.hidden).length;
        g.hidden = !n;
        const c = $('.tfg-n', g); if (c) c.textContent = String(n);
      });
      if (count) count.textContent = q ? `${shown} / ${items.length}` : `${items.length} Q&A`;
      if (empty) empty.hidden = shown > 0;
    };
    input.addEventListener('input', paint);
    paint();
  }

  function wireTeacher(t) {
    /* 승인 대기 중에는 승인 여부를 계속 확인합니다(8초) — 승인되는 순간 화면이 열립니다. */
    if (teacherPending(t)) liveStartTeacherPoll();
    else if (teacherTab === 'live' || teacherTab === 'today') { if (teacherTab === 'live') wireTeacherLive(t); liveStartTeacherPoll(); }
    if (teacherTab === 'books' && !teacherPending(t)) wireTeachingBooks();
    if (teacherTab === 'profile') wireTeacherProfile(t);
    if (teacherTab === 'agree') wireTeacherAgree(t);
    if (teacherTab === 'ask') wireTeacherAsk(t);
    if (teacherTab === 'files') {
      wireFilePanels($('#view-teacher'), isEn() ? 'Teacher' : '강사');
      wireTeacherFiles(t);
      if (liveOn() && tfCreds() && !tfState.loaded && !tfState.busy) liveLoadTeacherFiles(false);
    }
    const tpView = $('#view-teacher');
    $$('[data-tteacher-tab]', tpView).forEach(b => b.addEventListener('click', () => { teacherTab = b.dataset.tteacherTab; if (teacherTab !== 'ask') qnaState.prefillTitle = ''; renderTeacher(); tpScrollToTabs(); }));
    $$('[data-tlang]', tpView).forEach(b => b.addEventListener('click', () => {
      try { sessionStorage.setItem('talktalk.teacher_lang_manual', '1'); } catch (e) {}
      setLang(b.dataset.tlang === 'en' ? 'en' : 'ko');
    }));
    /* ‘가능 시간 열기·고치기’ · 상단 FAQ/Ask 버튼 — 어느 탭에 있든 눌리도록 모두 연결합니다. */
    $$('[data-ttab-go]', tpView).forEach(b => b.addEventListener('click', () => { teacherTab = b.dataset.ttabGo; if (teacherTab !== 'ask') qnaState.prefillTitle = ''; renderTeacher(); tpScrollToTabs(); }));
    /* 모바일 강사 하단 바 — 정적 요소라 한 번만 연결합니다. */
    const mb = $('#tp-mobile-bar');
    if (mb && !mb.dataset.wired) {
      mb.dataset.wired = '1';
      $$('[data-ttab-go]', mb).forEach(b => b.addEventListener('click', () => { teacherTab = b.dataset.ttabGo; if (teacherTab !== 'ask') qnaState.prefillTitle = ''; renderTeacher(); tpScrollToTabs(); }));
    }
    /* 공지 접힘 상태 기억 */
    const nt = $('#tp-notices', tpView);
    if (nt) nt.addEventListener('toggle', () => { try { sessionStorage.setItem('talktalk.tp_notices_open', nt.open ? '1' : '0'); } catch (e) { /* ignore */ } });
    /* Connecting… 배지 — 누르면 서버에 다시 연결 */
    $$('[data-tp-retry]', tpView).forEach(b => b.addEventListener('click', () => retryTeacherStatus()));
    /* FAQ‘Ask the director about this’ — Ask 탭으로 넘어가 제목 프리필 */
    $$('[data-faq-ask]', tpView).forEach(b => b.addEventListener('click', () => {
      const idx = Number(b.dataset.faqAsk);
      const f = TEACHER_FAQ[idx];
      qnaState.prefillTitle = f ? `Question about: ${lang === 'ko' ? (f.qKo || f.q) : f.q}` : '';
      qnaState.mode = 'form';
      teacherTab = 'ask';
      renderTeacher(); tpScrollToTabs();
    }));
    if (teacherTab === 'help') wireTeacherFaq();
    /* 승인 대기 → [승인 확인] 버튼 */
    $$('[data-check-approval]').forEach(b => b.addEventListener('click', () => checkTeacherApproval(t)));
    /* 이 브라우저에만 저장된 계정 → [실시간 명부에 올리기] */
    $$('[data-push-local]').forEach(b => b.addEventListener('click', async () => {
      if (b.disabled) return;
      b.disabled = true;
      const res = await pushLocalInviteTeacher(t);
      if (res.ok) {
        toast(L('실시간 명부에 올렸습니다. 원장님 승인만 남았습니다.', 'Sent to the live roster — only the director’s approval is left.'), 'ok');
        renderTeacher();
        liveStartTeacherPoll();
        return;
      }
      b.disabled = false;
      const why = res.reason === 'network' ? L('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'Could not reach the server — please try again in a moment.')
        : res.reason === 'live_off' ? L('실시간 DB 주소가 설정되어 있지 않습니다. 원장님께 알려 주세요.', 'The live database address is not configured — please tell the director.')
          : res.reason === 'no_cred' ? L('이 계정에 강사 ID·PIN이 남아 있지 않아 올릴 수 없습니다. 초대코드로 다시 등록해 주세요.', 'This account has no ID/PIN saved, so it cannot be sent — please register again with the invite code.')
            : String(res.reason || L('올리지 못했습니다.', 'Could not send it.'));
      toast(why, 'err');
      renderTeacher();
    }));
    /* 공용 수업 가이드 · 시험지 — 내장 PDF.js 뷰어로 펼칩니다(인쇄·내려받기 허용).
       · 한국어판/영문판이 둘 다 있는 자료는 누른 버튼의 언어판을 엽니다. */
    $$('[data-open-teach-guide]').forEach(b => b.addEventListener('click', () => {
      const g = teacherSharedGuide(b.dataset.openTeachGuide);
      if (!g) return;
      const wantKo = b.dataset.guideLang ? b.dataset.guideLang === 'ko' : !isEn();
      const file = wantKo ? (g.fileKo || g.file) : g.file;
      const fileName = wantKo ? (g.fileNameKo || g.fileName) : g.fileName;
      if (!file) return;
      const twoLangs = !!(g.fileKo && g.file);
      openBook({
        title: g.title.ko + (twoLangs ? (wantKo ? ' (한국어판)' : ' (영문판)') : ''),
        titleEn: g.title.en + (twoLangs ? (wantKo ? ' (Korean edition)' : ' (English)') : ''),
        desc: g.desc.ko, descEn: g.desc.en,
        file: file, fileName: fileName
      });
    }));

    /* 파닉스 수업가이드 링크 복사 */
    $$('[data-copy-guide]').forEach(b => b.addEventListener('click', () => {
      const url = b.dataset.copyGuide || '';
      if (!url) return;
      copyText(url).then(ok => toast(ok ? L('수업가이드 링크를 복사했습니다.', 'Teaching-guide link copied.') : url, ok ? 'ok' : ''));
    }));

    /* 이 브라우저에만 저장된 초대 강사 계정 — 포털을 열 때 조용히 실시간 명부로 올려 봅니다. */
    if (t.registeredVia === 'invite' && !t.live) autoPushLocalTeacher(t);

    /* 가능 시간 — 셀을 누르면 바로 저장하고, 서버 저장 결과를 배지에 적어 줍니다. */
    const toggleCell = (wd, time) => {
      const w = Number(wd);
      const list = slotsOfDay(t, w).slice();
      const i = list.indexOf(time);
      if (i >= 0) list.splice(i, 1); else list.push(time);
      list.sort((a, b) => toMin(a) - toMin(b));
      t.availability[w] = list;
      /* 강사가 직접 고친 시간은 config.js 의 ‘가능 창’ 대신 고친 값을 그대로 보여 줍니다. */
      delete t.availabilityWindows;
      save();
      scheduleAvailSave(t);
    };
    $$('[data-avail]').forEach(cell => cell.addEventListener('click', () => {
      const [wd, time] = cell.dataset.avail.split('|');
      toggleCell(wd, time);
      const on = isAvailable(t, Number(wd), time);
      cell.classList.toggle('on', on);
      cell.setAttribute('aria-pressed', String(on));
      cell.textContent = on ? '✓' : '';
      const sum = $('#avail-sum');
      if (sum) sum.textContent = T('availSummary', { n: availCount(t) });
    }));
    $$('[data-avail-day]').forEach(btn => btn.addEventListener('click', () => {
      const wd = Number(btn.dataset.availDay);
      const universe = availTimeUniverse(t);
      const full = universe.length > 0 && universe.every(x => isAvailable(t, wd, x)) && slotsOfDay(t, wd).length === universe.length;
      t.availability[wd] = full ? [] : universe.slice();
      delete t.availabilityWindows;
      save();
      renderTeacher();
      scheduleAvailSave(t);
    }));
    $$('[data-avail-all]').forEach(btn => btn.addEventListener('click', () => {
      const all = btn.dataset.availAll === '1';
      const universe = availTimeUniverse(t);
      CFG.weekdays.forEach(d => { t.availability[d.value] = all ? universe.slice() : []; });
      delete t.availabilityWindows;
      save();
      renderTeacher();
      scheduleAvailSave(t);
      toast(T('availSaved'), 'ok');
    }));
    wireAvailQuick(t);

    /* 수업 종료 · 수업 커멘트(필수) — 대기 중인 다음 학생이 바로 입장하게 ‘수업 중’ 신호를 내립니다. */
    $$('[data-end-lesson]').forEach(b => b.addEventListener('click', () => {
      if (liveOn() && t && t.id) liveCall('classEnd', { teacherId: t.id, key: '' }, { timeout: 6000 }).catch(() => {});
      openLessonComment(b.dataset.endLesson);
    }));
    /* 실시간 서버 예약 줄의 [수업 커멘트 작성 (필수)] */
    $$('[data-class-comment]').forEach(b => b.addEventListener('click', () => openLiveClassComment(b.dataset.classComment, b.dataset.ccDate)));

    /* 오늘 수업 취소 */
    $$('[data-tcancel]').forEach(b => b.addEventListener('click', () => openTeacherCancel(b.dataset.tcancel)));

    /* 지난 수업 피드백 작성·수정 (수강생 화면과 같은 내용) */
    $$('[data-feedback]').forEach(b => b.addEventListener('click', () => openFeedback(b.dataset.feedback)));

    /* 정산 월 이동 */
    const sel = $('#tp-month');
    if (sel) sel.addEventListener('change', () => { teacherMonth = sel.value; renderTeacher(); });

    /* 약관 동의 */
    const agree = $('#tp-agree');
    if (agree) agree.addEventListener('click', () => {
      t.policyAgreedAt = new Date().toISOString();
      log(`${t.name.ko} 강사 · 강사 약관 동의`);
      save();
      toast(T('policyAgreedToast'), 'ok');
      renderTeacher();
    });
  }

  /* ------------------------------------------------------------------ */
  /* 서버(Bookings 시트)에 저장된 정규 수업 — 📅 Today 가 함께 읽습니다.  */
  /*   2026-12-18 대표님 지시: 이 브라우저에 저장된 예약(state.bookings)만  */
  /*   읽던 때는 강사가 서버에서 실제로 배정받은 유료 정규 수업이 Today 에  */
  /*   뜨지 않았습니다. 서버 예약은 ‘매주 같은 요일·시간’으로 반복되므로   */
  /*   오늘·앞으로 7일 날짜를 계산해 수업 줄로 바꿉니다.                    */
  /* ------------------------------------------------------------------ */
  /* 예약의 요일들 — '화,수,목' 또는 '2,3,4' → [2,3,4] (일=0) */
  function liveLessonWeekdays(b) {
    const s = String((b && b.days) || '').trim();
    if (!s) return [];
    const out = [];
    s.split(/[,\s\/]+/).forEach(tok => {
      const c = tok.charAt(0);
      if (!c) return;
      if (/^\d$/.test(c)) { const n = Number(c); if (n >= 0 && n <= 6 && out.indexOf(n) < 0) out.push(n); return; }
      const i = DAYS.indexOf(c);
      if (i >= 0 && out.indexOf(i) < 0) out.push(i);
    });
    return out;
  }
  /* 매주 같은 요일·시간 예약이 [fromISO, toISO] 안에 실제로 오는 날짜들 —
     신청 시각·첫 수업일(startDate)보다 앞선 날은 뺍니다. */
  function liveLessonDatesIn(b, fromISO, toISO) {
    const wds = liveLessonWeekdays(b);
    if (!wds.length) return [];
    const time = /^\d{2}:\d{2}$/.test(String(b.time || '')) ? String(b.time) : '';
    const start = /^\d{4}-\d{2}-\d{2}$/.test(String(b.startDate || '')) ? String(b.startDate).slice(0, 10) : '';
    /* 첫 수업 시작일이 정해진 정규 예약은 startDate 이전 날짜만 뺍니다 — 신청·배정 시각(made) 컷은
       시작일이 없는 예전 예약에만 씁니다(2026-12-29: 아침에 배정된 오늘 수업이 빠지던 문제). */
    const made = start ? '' : kstStampOf((b && (b.matchedAt || b.createdAt)) || '');
    const out = [];
    let d = parseDate(fromISO);
    const last = parseDate(toISO);
    for (let guard = 0; d <= last && guard < 62; guard++) {
      const ds = iso(d);
      if (wds.indexOf(d.getDay()) >= 0) {
        let ok = true;
        if (start && ds < start) ok = false;
        if (ok && made && time && (ds + 'T' + time) < made) ok = false;
        if (ok) out.push(ds);
      }
      d = addDays(d, 1);
    }
    return out;
  }
  /* 이 예약의 ‘다음 수업 날짜’ — 신청 시각보다 앞선 날짜는 건너뜀. */
  function liveLessonNextDate(b) {
    return liveLessonDatesIn(b, todayISO(), iso(addDays(new Date(), 14)))[0] || '';
  }
  /* 오늘~7일 안에 오는 서버 정규 수업 — 요일이 여러 개면 그 날짜 모두 [{ b, date }] */
  function liveTeacherLessons(t) {
    const me = liveMe();
    if (!me || !me.bookings) return [];
    const today = todayISO();
    const weekEnd = iso(addDays(new Date(), 7));
    /* 이 브라우저에 저장된 예약이 이미 그 수업을 그리고 있으면 두 번 보이지 않게 건너뜁니다. */
    const mine = {};
    teacherBookingsOf(t).forEach(b => {
      const e = state.enrollments.find(x => x.id === b.enrollmentId);
      if (e && e.live && e.live.bookingId) mine[String(e.live.bookingId)] = 1;
    });
    const rows = [];
    me.bookings
      .filter(b => b && b.bookingId && !looksLikeTestStudent(b.studentName) && !mine[String(b.bookingId)])
      .forEach(b => liveLessonDatesIn(b, today, weekEnd).forEach(date => rows.push({ b, date })));
    return rows.sort((x, y) => (x.date + ' ' + (x.b.time || '')).localeCompare(y.date + ' ' + (y.b.time || '')));
  }

  /* ------------------------------------------------------------------ */
  /* 수업 커멘트(필수) — 서버 teacherStatus.comments 로 오늘 수업의 미작성을 봅니다. */
  /* ------------------------------------------------------------------ */
  function liveComments() {
    const me = liveCache.me;
    return (me && Array.isArray(me.comments)) ? me.comments : [];
  }
  /* 시트 날짜·시간 직렬화 값 정규화 — "2026-12-30T00:00:00" → "2026-12-30", "1899-12-30T10:00:00" → "10:00", "9:05" → "09:05" */
  function normCommentDate(v) {
    return String(v || '').trim().slice(0, 10);
  }
  function normCommentTime(v) {
    const m = /(\d{1,2}):(\d{2})/.exec(String(v || '').trim());
    return m ? (String(Number(m[1])).padStart(2, '0') + ':' + m[2]) : '';
  }
  function commentForClass(bookingId, date, time) {
    const bid = String(bookingId || ''), d = normCommentDate(date), tm = normCommentTime(time);
    return liveComments().find(c => String(c.bookingId) === bid && normCommentDate(c.date) === d
      && ((!normCommentTime(c.classTime)) || !tm || normCommentTime(c.classTime) === tm)) || null;
  }
  /* 그 날짜 수업의 종료 시각(ms) — 수업 시작 + 분(minutes) */
  function liveClassEndMs(b, date) {
    const m = /^(\d{1,2}):(\d{2})/.exec(String((b && b.time) || ''));
    if (!m) return 0;
    const d = parseDate(date);
    d.setHours(Number(m[1]), Number(m[2]), 0, 0);
    return d.getTime() + (Number(b.duration) || 30) * 60000;
  }
  /* 이번 달에 이미 끝났는데 커멘트가 없는 수업들 — 상단 배지·미작성 목록·배너에 씁니다. */
  function liveMissedComments(t) {
    const me = liveMe();
    if (!me || !me.bookings) return [];
    const today = todayISO();
    const monthStart = today.slice(0, 8) + '01';
    const out = [];
    me.bookings.filter(b => b && b.bookingId && !looksLikeTestStudent(b.studentName)).forEach(b => {
      liveLessonDatesIn(b, monthStart, today).forEach(date => {
        if (Date.now() < liveClassEndMs(b, date)) return;   /* 아직 끝나지 않은 수업 */
        if (!commentForClass(b.bookingId, date, b.time)) out.push({ b, date });
      });
    });
    return out.sort((x, y) => (x.date + ' ' + (x.b.time || '')).localeCompare(y.date + ' ' + (y.b.time || '')));
  }
  /* 강사 포털 맨 위 배너 — 미작성 커멘트 건수 */
  function teacherCommentBanner(t) {
    const missed = liveMissedComments(t);
    if (!missed.length) return '';
    const todayCount = missed.filter(x => x.date === todayISO()).length;
    return `<div class="tpc-banner" id="tp-comment-banner" role="alert">
      <div><strong>📝 ${missed.length} pending class comment${missed.length === 1 ? '' : 's'} — required for monthly student reports</strong>
      <span>${todayCount ? `Today’s class comment${todayCount === 1 ? ' is' : 's are'} still missing.` : 'Some classes from this month are still missing a comment.'} Please submit the mandatory class comment right after each class.</span></div>
      <button type="button" class="btn btn-primary btn-sm" data-ttab-go="today">📝 Write comments</button>
    </div>`;
  }

  function teacherTodayTab(t) {
    const enr = teacherEnrollments(t);
    const booked = teacherBookingsOf(t).filter(b => b.status === 'booked');
    const liveLessons = liveTeacherLessons(t);
    const todayList = booked.filter(b => b.date === todayISO()).sort((a, b) => a.time.localeCompare(b.time));
    const liveToday = liveLessons.filter(x => x.date === todayISO());
    const weekEnd = iso(addDays(new Date(), 7));
    const weekList = booked.filter(b => b.date > todayISO() && b.date <= weekEnd);
    const liveWeek = liveLessons.filter(x => x.date > todayISO() && x.date <= weekEnd);
    const upcoming = booked.filter(b => b.date > todayISO()).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 6);
    /* 지난 2주 수업 — 피드백을 작성·수정하는 자리입니다. */
    const pastFrom = iso(addDays(new Date(), -14));
    const pastList = teacherBookingsOf(t)
      .filter(b => b.status === 'completed' && b.date >= pastFrom)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
      .slice(0, 6);
    const allSett = (state.settlements || []).filter(s => s.teacherId === t.id);
    const carrySett = settlementCarryMonths(allSett);
    const monthRows = allSett.filter(s => settlementPayoutMonth(s, carrySett) === todayISO().slice(0, 7));
    const monthPayout = monthRows.reduce((n, r) => n + Number(r.teacherPay || 0) - Number(r.deduction || 0), 0);
    const myCoupons = (state.coupons || []).filter(c => c.teacherId === t.id).length;
    /* 이번 달 이미 끝난 수업 중 커멘트가 없는 것들 — 오늘 탭 배지와 미작성 목록에 씁니다. */
    const missedComments = liveMissedComments(t);

    const row = b => {
      const e = state.enrollments.find(x => x.id === b.enrollmentId) || { student: { name: '?' } };
      const hasC = !!(b.comment && (b.comment.summary || b.comment.line1 || b.comment.line2));
      const due = b.date <= todayISO();
      return `
        <div class="tp-lesson">
          <div class="tpl-time"><strong>${fmtTimeLang(b.time)}</strong><span>${minutesOf(e)}min</span></div>
          <div class="tpl-main">
            <strong>${esc(e.student.name)}${isDemoEnrollment(e) ? ' ' + demoTag() : ''}</strong>
            <span>${esc(subjectText(e))} · ${fmtDateLang(b.date)}</span>
          </div>
          <span class="badge ${b.kind === 'makeup' ? 'badge-blue' : 'badge-gray'}">${b.kind === 'makeup' ? L('보강', 'Make-up') : L('정규', 'Regular')}</span>
          ${hasC ? `<span class="badge badge-mint">✅ ${L('커멘트 완료', 'Comment saved')}</span>` : (due ? `<span class="badge badge-red">⚠ ${L('커멘트 미작성 · 필수', 'Comment missing · required')}</span>` : '')}
          ${b.status === 'booked' ? `<button class="btn btn-primary btn-sm" data-join-room="${b.enrollmentId}">${L('수업방 입장', 'Join classroom')}</button>` : ''}
          ${b.status === 'booked' && due ? `<button class="btn ${hasC ? 'btn-line' : 'btn-primary tpc-need'} btn-sm" data-end-lesson="${b.id}">${hasC ? '✏️ ' + L('커멘트 수정', 'Edit comment') : '📝 ' + L('수업 커멘트 작성 (필수)', 'Write class comment')}</button>` : ''}
          ${b.date === todayISO() && b.status === 'booked'
            ? `<button class="btn btn-danger btn-sm" data-tcancel="${b.id}">${T('cancelToday')}</button>`
            : '<span class="badge badge-mint">' + T('statusBooked') + '</span>'}
        </div>`;
    };
    /* 서버 예약 한 줄 — 날짜가 붙은 정규 수업. 수업방 입장은 서버 예약 번호로 엽니다.
       오늘(또는 지난) 수업은 커멘트 상태 배지와 [수업 커멘트 작성 (필수)] 버튼을 붙입니다. */
    const liveRow = x => {
      const b = x.b;
      const isToday = x.date === todayISO();
      const done = commentForClass(b.bookingId, x.date, b.time);
      const ended = isToday && Date.now() >= liveClassEndMs(b, x.date);
      const needComment = !done && x.date <= todayISO();
      return `
        <div class="tp-lesson">
          <div class="tpl-time"><strong>${fmtTimeLang(b.time)}</strong><span>${Number(b.duration) || 30}min</span></div>
          <div class="tpl-main">
            <strong>${esc(b.studentName)}</strong>
            ${formatAgeForTeacher(b.studentAge) ? `<span style="display:block;font-size:12px;font-weight:800;color:#8a3b00">🎂 Age: ${esc(formatAgeForTeacher(b.studentAge))}</span>` : ''}
            <span>${esc(b.subject || b.program || '')} · ${fmtDateLang(x.date)}</span>
            ${b.note ? `<span class="tp-note-line" title="${esc(b.note)}">📝 ${esc(b.note)}</span>` : ''}
            ${roomLinkRow(b.roomName)}
          </div>
          <span class="badge ${b.status === 'confirmed' ? 'badge-mint' : 'badge-blue'}">${b.status === 'confirmed' ? L('확정', 'Confirmed') : L('자동 배정', 'Auto-matched')}</span>
          ${done ? `<span class="badge badge-mint">✅ ${L('커멘트 완료', 'Comment saved')}</span>`
            : (needComment ? `<span class="badge ${ended ? 'badge-red' : 'badge-orange'} tpc-miss">⚠ ${L('커멘트 미작성 · 필수', 'Comment missing · required')}</span>` : '')}
          <button class="btn btn-primary btn-sm" data-live-join="${esc(b.bookingId)}">🎥 ${L('수업방 입장', 'Join classroom')}</button>
          ${x.date <= todayISO() ? `<button class="btn ${done ? 'btn-line' : 'btn-primary tpc-need'} btn-sm" data-class-comment="${esc(b.bookingId)}" data-cc-date="${x.date}">${done ? '✏️ ' + L('커멘트 수정', 'Edit comment') : '📝 ' + L('수업 커멘트 작성 (필수)', 'Write class comment')}</button>` : ''}
        </div>`;
    };
    /* 오늘 · 다가오는 수업 — 이 브라우저 예약과 서버 예약을 시간 순으로 합칩니다. */
    const merged = (list, live) => list.map(b => ({ key: String(b.time || ''), html: row(b) }))
      .concat(live.map(x => ({ key: String((x.b && x.b.time) || ''), html: liveRow(x) })))
      .sort((a, b) => a.key.localeCompare(b.key));
    const todayRows = merged(todayList, liveToday);
    const upcomingRows = merged(upcoming, liveWeek).slice(0, 6);
    const pastRow = b => {
      const e = state.enrollments.find(x => x.id === b.enrollmentId) || { student: { name: '?' } };
      return `
        <div class="tp-lesson">
          <div class="tpl-time"><strong>${fmtTimeLang(b.time)}</strong><span>${minutesOf(e)}min</span></div>
          <div class="tpl-main">
            <strong>${esc(e.student.name)}${isDemoEnrollment(e) ? ' ' + demoTag() : ''}</strong>
            <span>${esc(subjectText(e))} · ${fmtDateLang(b.date)}</span>
          </div>
          ${b.feedback ? `<span class="badge badge-mint">${L('피드백 완료', 'Feedback sent')}</span>` : `<span class="badge badge-gray">${L('피드백 전', 'No feedback yet')}</span>`}
          ${b.comment ? `<span class="badge badge-blue">${L('커멘트 완료', 'Comment saved')}</span>` : `<button class="btn btn-line btn-sm" data-end-lesson="${b.id}">📝 ${L('수업 커멘트', 'Class comment')}</button>`}
          <button class="btn ${b.feedback ? 'btn-line' : 'btn-primary'} btn-sm" data-feedback="${b.id}">${b.feedback ? L('피드백 수정', 'Edit feedback') : L('피드백 작성', 'Write feedback')}</button>
        </div>`;
    };

    return `
      <div class="tp-kpis">
        <div class="tp-kpi"><span>${T('todayStat')}</span><strong>${todayRows.length}<small>${classSuffix(todayRows.length)}</small></strong></div>
        <div class="tp-kpi"><span>${T('weekStat')}</span><strong>${weekList.length + liveWeek.length}<small>${classSuffix(weekList.length + liveWeek.length)}</small></strong></div>
        <div class="tp-kpi"><span>${T('monthStat')}</span><strong>${money(monthPayout)}</strong></div>
        <div class="tp-kpi"><span>${T('couponStat')}</span><strong>${myCoupons}<small>${classSuffix(myCoupons)}</small></strong></div>
      </div>

      <div class="notice-box info">
        <strong>🎥 ${T('connectTitle')}</strong>
        <p>${T('connectNote')}<br />${T('kakaoId')}: <b>${t.kakaoId ? esc(t.kakaoId) : T('kakaoIdEmpty')}</b></p>
      </div>

      <div class="panel">
        <div class="panel-head"><div><h2>${T('todayClasses')}</h2><p>${T('cancelNote')}</p></div><span class="badge badge-gray">${fmtDateLang(todayISO())}</span></div>
        <div class="panel-pad" style="padding-top:14px">
          ${todayRows.length ? `<div class="tp-lessons">${todayRows.map(x => x.html).join('')}</div>` : `<div class="empty"><span class="empty-ico">☀️</span>${T('noToday')}</div>`}
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><div><h2>${T('upcoming')}</h2><p>${T('upcomingNote')}</p></div></div>
        <div class="panel-pad" style="padding-top:14px">
          ${upcomingRows.length ? `<div class="tp-lessons">${upcomingRows.map(x => x.html).join('')}</div>` : `<div class="empty"><span class="empty-ico">📅</span>${T('noUpcoming')}</div>`}
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><div><h2>${L('지난 수업 · 피드백', 'Past classes · feedback')}</h2><p>${L('수업이 끝난 뒤 피드백을 남기면 수강생 화면에 바로 보입니다. 커멘트는 수업이 끝나면 반드시 남겨 주세요.', 'Write feedback after a class and it shows on the student’s screen right away. A class comment is required after every class.')}</p></div><span class="badge badge-gray">${L('최근 2주', 'Last 2 weeks')}</span></div>
        <div class="panel-pad" style="padding-top:14px">
          ${pastList.length ? `<div class="tp-lessons">${pastList.map(pastRow).join('')}</div>` : `<div class="empty"><span class="empty-ico">📝</span>${L('아직 지난 수업이 없습니다.', 'No past classes yet.')}</div>`}
        </div>
      </div>

      ${missedComments.length ? `<div class="panel" id="tp-comment-missed">
        <div class="panel-head"><div><h2>📝 ${L('커멘트 미작성 수업 (이번 달)', 'Classes missing a comment (this month)')}</h2><p>${L('수업이 끝나면 반드시 커멘트를 남겨 주세요. 커멘트는 월말 학생 리포트로 자동 집계됩니다.', 'Every class needs a comment after it ends. Comments are collected automatically into the monthly student report.')}</p></div><span class="badge badge-red">${missedComments.length}</span></div>
        <div class="panel-pad" style="padding-top:14px">
          <div class="tp-lessons">
            ${missedComments.map(x => `
            <div class="tp-lesson tpc-missed-row">
              <div class="tpl-time"><strong>${fmtTimeLang(x.b.time)}</strong><span>${Number(x.b.duration) || 30}min</span></div>
              <div class="tpl-main">
                <strong>${esc(x.b.studentName)}</strong>
                ${formatAgeForTeacher(x.b.studentAge) ? `<span style="display:block;font-size:12px;font-weight:800;color:#8a3b00">🎂 Age: ${esc(formatAgeForTeacher(x.b.studentAge))}</span>` : ''}
                <span>${esc(x.b.subject || x.b.program || '')} · ${fmtDateLang(x.date)}</span>
              </div>
              <span class="badge badge-red">⚠ ${L('커멘트 미작성 · 필수', 'Comment missing · required')}</span>
              <button class="btn btn-primary btn-sm tpc-need" data-class-comment="${esc(x.b.bookingId)}" data-cc-date="${x.date}">📝 ${L('수업 커멘트 작성 (필수)', 'Write class comment')}</button>
            </div>`).join('')}
          </div>
        </div>
      </div>` : ''}

      <div class="panel panel-pad">
        <h3 style="font-size:15px;margin-bottom:10px">${T('myProfile')}</h3>
        <div class="tp-profile">
          <div><span>${T('teacherId')}</span><strong>${esc(t.login)}</strong></div>
          <div><span>${T('subject')}</span><strong>${esc(teacherTypeLabel(t))}</strong></div>
          <div><span>${T('availCount')}</span><strong>${availCount(t)}</strong></div>
          <div><span>${T('student')}</span><strong>${enr.filter(e => e.status === 'active').length}</strong></div>
          <div><span>${T('kakaoId')}</span><strong>${t.kakaoId ? esc(t.kakaoId) : T('kakaoIdEmpty')}</strong></div>
        </div>
        <p style="font-size:13.5px;color:var(--ink2);margin-top:12px;line-height:1.7">${esc(isEn() ? (t.bio.en || t.bio.ko) : t.bio.ko)}</p>
      </div>`;
  }

  /* ---------------- 내 프로필 — 사진·강점 (첫화면 Best Teacher 카드와 연결) ---------------- */
  function teacherProfileTab(t) {
    const times = teacherTimesText(t);
    const place = (t.place && (t.place.ko || t.place.en)) || '';
    /* 지금 학생에게 보이는 이름 — 이름이 한 칸(문자열)로 저장된 예전 계정도 열리도록 합니다. */
    const curName = (typeof t.name === 'string')
      ? t.name
      : ((t.name && (isEn() ? (t.name.en || t.name.ko) : (t.name.ko || t.name.en))) || '');
    const appealText = (t.appeal && typeof t.appeal === 'object')
      ? (isEn() ? (t.appeal.en || t.appeal.ko) : (t.appeal.ko || t.appeal.en))
      : (t.appeal || '');
    return `
      <div class="panel panel-pad">
        <div class="tp-sec-head">
          <div>
            <h2>👤 ${L('내 프로필', 'My profile')}</h2>
            <p>${(t.registeredVia === 'invite' && !t.live)
              ? L('사진과 강점은 실시간 명부에 올라간 뒤 홈페이지 첫화면 Best Teacher 카드에 나옵니다. 지금은 서버에 저장되지 않아(로컬 임시 저장) 홈페이지에는 보이지 않습니다 — [실시간 명부에 올리기]로 다시 시도해 주세요.', 'Your photo and strengths appear on the Best Teacher card only after they reach the live roster. Right now they are not saved on the server (local temporary copy), so the home page does not show them — use “Send to the live roster” to retry.')
              : L('사진과 강점은 홈페이지 첫화면 Best Teacher 카드에 그대로 나옵니다. 저장하면 바로 반영됩니다.', 'Your photo and strengths appear on the Best Teacher card on the home page — saved changes show up right away.')}</p>
          </div>
          ${(t.registeredVia === 'invite' && !t.live)
            ? `<span class="badge badge-yellow">⛔ ${L('서버 미연결 · 로컬 임시 저장', 'Not on server · local only')}</span>`
            : `<span class="badge ${t.featuredOnHome === false ? 'badge-gray' : 'badge-mint'}">${t.featuredOnHome === false ? L('첫화면 숨김', 'Hidden on home') : L('첫화면 노출', 'Shown on home')}</span>`}
        </div>
        <div class="photo-field" style="margin-top:6px">
          <div class="photo-preview" id="tp-photo-preview">${t.photo ? `<img src="${esc(t.photo)}" alt="" />` : '📷'}</div>
          <div class="photo-actions">
            <label class="btn btn-line btn-sm" for="tp-photo">${L('사진 고르기', 'Choose a photo')}</label>
            <input class="photo-file" id="tp-photo" type="file" accept="image/*" />
            <button type="button" class="btn btn-line btn-sm" id="tp-photo-clear">${L('사진 빼기', 'Remove photo')}</button>
            <span class="hint">${L('자동으로 줄여서 저장합니다. 정면 사진이 좋아요.', 'Resizing is automatic. A front-facing photo works best.')}</span>
          </div>
        </div>
        <div class="field full" style="margin-top:16px">
          <label>${L('표시 이름 (학생에게 보이는 이름)', 'Display name (shown to students)')}</label>
          <input id="tp-name" type="text" maxlength="60" value="${esc(curName)}"
            placeholder="${L('예) Teacher Gi / 김은영', 'e.g. Teacher Gi')}" autocomplete="off" />
          <span class="hint">${L('홈페이지 첫화면 Best Teacher 카드와 수업 시간표에 이 이름으로 나옵니다. 본명 대신 활동명을 써도 되고, 저장하면 바로 바뀝니다. 강사 ID·PIN은 그대로라 로그인은 바뀌지 않습니다.', 'This is the name on your Best Teacher card and the class timetable. A teaching name instead of your legal name is fine, and it changes as soon as you save. Your ID and PIN stay the same, so signing in does not change.')}</span>
        </div>
        <div class="field full">
          <label>${L('경력 (예: 8년)', 'Experience (e.g. 8 years)')}</label>
          <input id="tp-career" type="text" maxlength="40" value="${esc(t.career || '')}"
            placeholder="${L('예) 8년 / 초등 3년·성인 5년', 'e.g. 8 years')}" />
          <span class="hint">${L('원장님이 강사 리스트에서 한눈에 보는 경력입니다.', 'The director sees this experience line in the teacher list.')}</span>
        </div>
        <div class="field full">
          <label>${L('강점 · 전문분야 (한 줄)', 'Strengths · specialities (one line)')}</label>
          <input id="tp-strengths" type="text" maxlength="80" value="${esc(t.strengths || '')}"
            placeholder="${L('예) 회화·발음 교정, 초등 파닉스, 한국어 1:1', 'e.g. conversation, pronunciation, 1:1 Korean')}" />
        </div>
        <div class="field full">
          <label>${L('자기어필 · 수업 이야기 (여러 줄)', 'Self-appeal · your teaching story (several lines)')}</label>
          <textarea id="tp-appeal" rows="6" maxlength="1200"
            placeholder="${L('예) 『안녕, 한글!』 교재를 쓴 사람으로서, 처음 한글을 배우는 분께 자모의 모양과 소리부터 차근차근 가르칩니다.', 'e.g. I have taught conversation and phonics for eight years — I wait until you finish your sentence, then fix one thing at a time.')}">${esc(appealText)}</textarea>
          <span class="hint">${(t && t.registeredVia === 'invite' && !t.live)
            ? L('실시간 명부에 올라간 뒤에 학생들에게 노출됩니다. 지금은 서버에 저장되지 않았습니다.', 'Students see this once it reaches the live roster — right now it is not saved on the server.')
            : L('홈페이지 Best Teacher 상세창에 학생들에게 광고·노출됩니다 (영문/국문 자유 작성)', 'Displayed to students on the homepage Best Teacher showcase — highlight your experience, certifications, and teaching style!')}</span>
        </div>
        <div class="field full">
          <label>${L('거주지', 'Where you are based')}</label>
          <input id="tp-place" type="text" maxlength="60" value="${esc(place)}" placeholder="${L('예) 필리핀 세부 / 서울', 'e.g. Cebu, Philippines / Seoul')}" />
        </div>
        <div class="form-row">
          <div class="field"><label>${L('카카오톡 ID / LINE ID', 'KakaoTalk / LINE ID')}</label>
            <input id="tp-kakao" type="text" maxlength="60" value="${esc(t.kakaoId || '')}"
              placeholder="${L('예) Kakao: myid / LINE: myline', 'e.g. Kakao: myid / LINE: myline')}" autocomplete="off" />
            <span class="hint">${L('둘 다 적어도 됩니다. 수업 연결·연락에 쓰는 메신저 ID이고, 관리자 명부에도 그대로 표시됩니다.', 'You may write both. This is the messenger ID used to reach you and run classes — it also shows in the director’s teacher list.')}</span>
          </div>
          <div class="field"><label>${L('연락처', 'Phone')}</label>
            <input id="tp-phone" type="tel" maxlength="30" value="${esc(t.phone || '')}"
              placeholder="${L('예) 010-0000-0000', 'e.g. 010-0000-0000')}" autocomplete="tel" />
            <span class="hint">${L('문자로도 연락받을 수 있는 번호입니다.', 'A number we can also text you on.')}</span>
          </div>
        </div>
        <div class="field full">
          <label>${L('이메일 (필수 — 수업·리마인더 수신용)', 'Email (required — for class & reminder alerts)')} <span class="req">*</span></label>
          <input id="tp-email" type="email" required aria-required="true" maxlength="120" value="${esc(t.email || '')}"
            placeholder="${L('예) teacher@example.com', 'e.g. teacher@example.com')}" autocomplete="email" spellcheck="false" />
          <span class="hint">${L('승인 안내와 수업·리마인더 메일이 이 주소로 갑니다. 비워 두고 저장할 수 없습니다.', 'Approval notices and class & reminder emails go to this address — it cannot be left empty.')}</span>
        </div>
        <div class="tp-payout-box" id="tp-payout">
          <div class="tp-payout-head">
            <b>💳 ${L('페이 수취 계좌', 'Payout account')}</b>
            <span class="hint">${L('매월 5일에 이 계좌로 강사 페이를 보내 드립니다. 송금이 잘 되는 수단만 골라 주세요.', 'Your pay is sent here on the 5th of each month — choose the option that is easiest to send to.')}</span>
          </div>
          <div class="form-row" style="margin-top:10px">
            <div class="field">
              <label>${L('수취 수단 (은행 / 지갑)', 'Method / bank')}</label>
              <select id="tp-payout-method">
                <option value="">${L('— 선택 —', '— Select —')}</option>
                ${PAYOUT_METHODS.map(m => `<option value="${m}" ${t.payoutMethod === m ? 'selected' : ''}>${esc(payoutMethodLabel(m))}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>${L('계좌번호 / 지갑 번호', 'Account / mobile no.')}</label>
              <input id="tp-payout-account" type="text" inputmode="numeric" maxlength="24" autocomplete="off"
                value="${esc(payoutDigits(t))}" placeholder="${L('예) 09171234567', 'e.g. 09171234567')}" />
              <span class="hint" id="tp-payout-account-hint">${payoutAccountHint(t.payoutMethod)}</span>
            </div>
          </div>
          <div class="field full">
            <label>${L('영문 예금주명 (Account holder)', 'Account holder (English name)')}</label>
            <input id="tp-payout-holder" type="text" maxlength="80" autocomplete="off"
              value="${esc(payoutHolderOf(t))}" placeholder="${L('예) YASSI REYES', 'e.g. YASSI REYES')}" />
            <span class="hint">${L('신분증·계좌에 적힌 철자와 똑같이 적어 주세요. 철자가 다르면 송금이 되돌아옵니다.', 'Spell it exactly as on your ID and bank account — a different spelling sends the transfer back.')}</span>
          </div>
          <div class="tp-payout-foot">
            <button type="button" class="btn btn-navy btn-sm" id="tp-payout-save">💾 ${L('수취 계좌 저장', 'Save payout account')}</button>
            <span class="hint" id="tp-payout-state">${hasPayout(t) ? L('등록됨 — 페이 정산서 위에 표시됩니다.', 'Registered — shown at the top of your payroll page.') : L('아직 등록하지 않았습니다.', 'Not registered yet.')}</span>
          </div>
        </div>
        <div style="border:1px dashed var(--line);border-radius:14px;padding:14px 16px;margin-top:14px">
          <b style="font-size:13.5px">🕒 ${L('가능 시간 (KST)', 'Available times (KST)')}</b>
          ${times.length
            ? times.map(l => `<div style="font-size:13.5px;font-weight:700;color:#22304a;margin-top:4px">${esc(l)}</div>`).join('')
            : `<p style="font-size:13px;color:var(--muted);margin-top:4px">${L('아직 등록하지 않았습니다. 아래에서 요일·시간을 정해 주세요.', 'Not set yet — set your days and hours below.')}</p>`}
          ${availQuickHtml(t)}
          <button type="button" class="btn btn-line btn-sm" data-ttab-go="avail" style="margin-top:10px">${L('30분 단위로 자세히 고치기', 'Fine-tune in 30-minute slots')}</button>
        </div>
        <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">
          <button type="button" class="btn btn-primary" id="tp-profile-save">${L('저장', 'Save')}</button>
          ${(t.registeredVia === 'invite' && !t.live) ? '' : `<button type="button" class="btn btn-line" id="tp-profile-home">${L('첫화면 카드 보기', 'See the home card')}</button>`}
        </div>
        <p class="note-line">${(t.registeredVia === 'invite' && !t.live)
          ? L('지금은 서버에 저장되지 않은 상태(로컬 임시 저장)입니다. [대기·매칭] 탭의 [실시간 명부에 올리기]로 먼저 명부에 올려 주세요. 명부에 올라간 뒤에 홈페이지 카드를 켜고 끌 수 있습니다.', 'Right now nothing is saved on the server (local temporary copy). Send it to the live roster from the Standby tab first; the home-page card can be switched on or off after that.')
          : L('첫화면 노출은 원장님이 관리자 화면(🧑‍🏫 강사 등재·대기)에서 켜고 끌 수 있습니다.', 'The director can turn the home-page card on or off in the admin screen.')}</p>
      </div>
      <div class="panel panel-pad" style="margin-top:16px">
        <div class="tp-sec-head">
          <div>
            <h2>🔑 ${L('PIN 변경', 'Change PIN')}</h2>
            <p>${L('강사 포털에 들어올 때 쓰는 4자리 PIN을 직접 바꿀 수 있습니다. 바꾸면 바로 새 PIN으로 로그인됩니다.',
              'You can change the 4-digit PIN you use to sign in to the teacher portal. The new PIN works right away.')}</p>
          </div>
        </div>
        <div class="field full" style="margin-top:6px">
          <label>${L('현재 PIN', 'Current PIN')}</label>
          <input id="tp-pin-cur" type="password" inputmode="numeric" maxlength="4" autocomplete="current-password"
            placeholder="${L('지금 쓰는 PIN 4자리', 'Your current 4-digit PIN')}" />
        </div>
        <div class="form-row">
          <div class="field"><label>${L('새 PIN (4자리 숫자)', 'New PIN (4 digits)')}</label>
            <input id="tp-pin-new" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="0000" />
          </div>
          <div class="field"><label>${L('새 PIN 확인', 'Confirm new PIN')}</label>
            <input id="tp-pin-new2" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="0000" />
          </div>
        </div>
        <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;align-items:center">
          <button type="button" class="btn btn-navy" id="tp-pin-save">${L('PIN 변경', 'Change PIN')}</button>
          <span class="hint">${L('숫자 4자리입니다. 0으로 시작해도 됩니다 (예: 0225).', 'Four digits — a leading zero is fine (e.g. 0225).')}</span>
        </div>
      </div>`;
  }

  function wireTeacherProfile(t) {
    wirePhotoPicker($('#view-teacher'), '#tp-photo', '#tp-photo-preview', '#tp-photo-clear',
      () => t.photo || '',
      v => { t.photo = v; });
    /* 수취 계좌 — 수단을 바꾸면 안내 문구와 숫자 키패드가 함께 바뀝니다. */
    const pmSel = $('#tp-payout-method');
    const paInp = $('#tp-payout-account');
    if (pmSel && paInp) {
      const paintPayoutHint = () => {
        const h = $('#tp-payout-account-hint');
        if (h) h.textContent = payoutAccountHint(pmSel.value);
        paInp.placeholder = isWalletMethod(pmSel.value) ? '09171234567' : (pmSel.value ? '001234567890' : L('예) 09171234567', 'e.g. 09171234567'));
      };
      pmSel.addEventListener('change', paintPayoutHint);
      paInp.addEventListener('input', () => {
        const v = String(paInp.value || '').replace(/[^0-9]/g, '').slice(0, 24);
        if (paInp.value !== v) paInp.value = v;
      });
      paintPayoutHint();
    }
    const spin = on => ['#tp-profile-save', '#tp-payout-save'].forEach(sel => { const b = $(sel); if (b) b.disabled = on; });
    const saveProfile = async () => {
      const st = $('#tp-strengths');
      const pl = $('#tp-place');
      const ap = $('#tp-appeal');
      const kk = $('#tp-kakao');
      const ph = $('#tp-phone');
      const cr = $('#tp-career');
      const nm = $('#tp-name');
      /* 표시 이름 — 비워 두면 저장하지 않습니다(학생 화면에 이름이 사라지므로). */
      const newName = String(nm ? nm.value : '').replace(/\s+/g, ' ').trim().slice(0, 60);
      if (!newName) {
        toast(L('표시 이름을 입력해 주세요.', 'Please enter your display name.'), 'err');
        if (nm) nm.focus();
        return;
      }
      /* 이메일 필수(2026-12-24 대표님 지시) — 비었거나 형식이 틀리면 저장하지 않습니다. */
      const emInp = $('#tp-email');
      const prevEmail = t.email || '';
      const newEmail = String(emInp ? emInp.value : prevEmail).trim().slice(0, 120);
      if (!newEmail) {
        toast(L('이메일을 입력해 주세요. 승인 안내와 수업·리마인더 메일을 받을 주소입니다.', 'Please enter your email — approval notices and class & reminder emails go there.'), 'err');
        if (emInp) emInp.focus();
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
        toast(L('이메일 주소를 다시 확인해 주세요.', 'Please check the email address.'), 'err');
        if (emInp) emInp.focus();
        return;
      }
      const prevName = t.name;
      t.name = { ko: newName, en: newName };
      t.email = newEmail;
      t.strengths = (st ? st.value : '').trim().slice(0, 80);
      t.appeal = (ap ? ap.value : '').trim().slice(0, 1200);
      t.career = (cr ? cr.value : '').trim().slice(0, 40);
      t.kakaoId = (kk ? kk.value : '').trim().slice(0, 60);
      t.phone = (ph ? ph.value : '').trim().slice(0, 30);
      const place = (pl ? pl.value : '').trim().slice(0, 60);
      t.place = { ko: place, en: place };
      if (t.featuredOnHome === undefined) t.featuredOnHome = true;
      /* 💳 수취 계좌 — 셋 다 비어 있으면 ‘등록 안 함’, 하나라도 적었으면 형식을 봅니다. */
      const prevPay = { m: t.payoutMethod || '', a: payoutDigits(t), h: payoutHolderOf(t) };
      const restorePay = () => { t.payoutMethod = prevPay.m; t.payoutAccount = prevPay.a; t.payoutHolder = prevPay.h; };
      const payMethod = pmSel ? String(pmSel.value || '') : '';
      const paHolder = $('#tp-payout-holder');
      const payAccount = (paInp ? String(paInp.value || '') : '').replace(/[^0-9]/g, '').slice(0, 24);
      const payHolder = (paHolder ? String(paHolder.value || '') : '').replace(/\s+/g, ' ').trim().slice(0, 80);
      if (payMethod || payAccount || payHolder) {
        if (!payMethod) { toast(L('수취 수단(GCash·Maya·은행)을 골라 주세요.', 'Please choose a method (GCash, Maya or a bank).'), 'err'); if (pmSel) pmSel.focus(); return; }
        if (isWalletMethod(payMethod) && !/^09[0-9]{9}$/.test(payAccount)) { toast(L('GCash·Maya 번호는 09로 시작하는 11자리입니다. (예: 09171234567)', 'A GCash or Maya number is 11 digits starting with 09 (e.g. 09171234567).'), 'err'); if (paInp) paInp.focus(); return; }
        if (!isWalletMethod(payMethod) && (payAccount.length < 6 || payAccount.length > 20)) { toast(L('계좌번호를 숫자 6~20자리로 적어 주세요.', 'Enter the account number as 6–20 digits.'), 'err'); if (paInp) paInp.focus(); return; }
        if (!/[A-Za-z]/.test(payHolder)) { toast(L('영문 예금주명을 신분증·계좌와 같은 철자로 적어 주세요.', 'Enter the account holder’s name in English, spelled as on the ID and bank account.'), 'err'); if (paHolder) paHolder.focus(); return; }
      }
      t.payoutMethod = payMethod;
      t.payoutAccount = payAccount;
      t.payoutHolder = payHolder;
      save();
      /* 첫화면 카드가 바로 다시 그려지도록 캐시를 비웁니다. */
      bestTeachers = null; bestTeachersAt = 0;
      /* 이 브라우저에만 있는 초대 강사 계정이면, 저장 전에 실시간 명부로 먼저 올립니다. */
      if (t.registeredVia === 'invite' && !t.live && liveOn()) {
        spin(true);
        await pushLocalInviteTeacher(t);
        spin(false);
      }
      const cred = liveCache.cred;
      if (liveOn() && cred && t.live) {
        spin(true);
        try {
          const res = await livePost('setTeacherProfile', {
            login: cred.login, pin: cred.pin, photo: t.photo || '', strengths: t.strengths,
            appeal: t.appeal || '', career: t.career || '', kakaoId: t.kakaoId || '', phone: t.phone || '',
            email: t.email || '',
            place: t.place.ko, name: newName, availability: t.availability || {},
            payoutMethod: t.payoutMethod || '', payoutAccount: t.payoutAccount || '', payoutHolder: t.payoutHolder || ''
          }, { timeout: 45000 });
          if (res && res.ok && res.teacher) {
            liveUpsertTeacher(res.teacher);
            toast(L('저장했습니다. 첫화면 카드에 바로 반영됩니다.', 'Saved — your home-page card is updated.'), 'ok');
          } else if (res && res.ok === false && (res.error === 'name_empty' || res.error === 'name_too_long' || res.error === 'email_required' || res.error === 'email_format')) {
            /* 이름·이메일이 서버 규칙에 걸렸습니다 — 화면 값을 원래대로 돌려 놓고 이유를 알립니다. */
            t.name = prevName;
            t.email = prevEmail;
            restorePay();
            save();
            toast('⚠️ ' + (res.message || L('표시 이름을 저장하지 못했습니다.', 'Could not save the display name.')), 'err');
          } else if (res && res.ok === false && /^payout_/.test(String(res.error))) {
            /* 수취 계좌가 서버 규칙에 걸렸습니다 — 보내기 전에 다시 확인하도록 원래 값으로 되돌립니다. */
            t.name = prevName;
            t.email = prevEmail;
            restorePay();
            save();
            toast('⚠️ ' + (res.error === 'payout_account' ? L('계좌번호·지갑 번호를 다시 확인해 주세요.', 'Please check the account or mobile number.')
              : res.error === 'payout_holder' ? L('영문 예금주명을 확인해 주세요.', 'Please check the account holder name.')
                : L('수취 수단을 다시 골라 주세요.', 'Please choose the method again.')), 'err');
          } else {
            t.name = prevName;
            t.email = prevEmail;
            restorePay();
            save();
            toast(L('⚠️ 서버에 저장하지 못했습니다(이 브라우저에만 임시 저장). 새로고침 후 다시 저장해 주세요.', '⚠️ Could not save on the server (temporary copy in this browser only). Reload the page and save again.'), 'err');
          }
        } catch (err) {
          t.name = prevName;
          t.email = prevEmail;
          restorePay();
          save();
          toast(L('⚠️ 서버 미연결 — 이 브라우저에만 임시 저장했습니다. 새로고침 후 다시 저장해 주세요.', '⚠️ Server unreachable — saved as a local temporary copy. Reload the page and save again.'), 'err');
        }
        spin(false);
      } else if (t.registeredVia === 'invite' && !t.live) {
        /* 서버에 못 올라간 계정 — 홈페이지 카드에는 나오지 않는다는 것을 분명하게 알립니다. */
        toast(L('⚠️ 서버 미연결 — 이 브라우저에만 임시 저장했습니다. 홈페이지 카드에는 나오지 않습니다. 새로고침 후 [대기·매칭] 탭의 [실시간 명부에 올리기]로 다시 시도해 주세요.', '⚠️ Server unreachable — saved as a local temporary copy, so the home-page card does not show it. Reload the page and retry with “Send to the live roster” in the Standby tab.'), 'err');
      } else {
        toast(L('저장했습니다. 첫화면 카드에 바로 반영됩니다.', 'Saved — your home-page card is updated.'), 'ok');
      }
      bestTeachers = null; bestTeachersAt = 0;
      renderTeacher();
    };
    const btn = $('#tp-profile-save');
    if (btn) btn.addEventListener('click', saveProfile);
    const paySave = $('#tp-payout-save');
    if (paySave) paySave.addEventListener('click', saveProfile);
    const home = $('#tp-profile-home');
    if (home) home.addEventListener('click', () => { location.hash = '#/home'; setTimeout(() => { const el = $('#best-teacher'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 200); });
    wireTeacherPinChange(t);
  }

  /* 강사 본인이 4자리 PIN 을 바꿉니다 — 현재 PIN 확인 → 새 PIN(숫자 4자리) → 서버 저장.
     서버에는 시트 PIN 칸을 텍스트로 잡고 저장하므로 '0225' 처럼 0으로 시작해도 그대로 유지됩니다. */
  function wireTeacherPinChange(t) {
    const cur = $('#tp-pin-cur');
    const n1 = $('#tp-pin-new');
    const n2 = $('#tp-pin-new2');
    const btn = $('#tp-pin-save');
    if (!cur || !n1 || !n2 || !btn) return;
    /* PIN 칸은 숫자만 4자리까지 */
    [cur, n1, n2].forEach(inp => inp.addEventListener('input', () => {
      const v = String(inp.value || '').replace(/[^0-9]/g, '').slice(0, 4);
      if (inp.value !== v) inp.value = v;
    }));
    const pin4 = /^[0-9]{4}$/;
    btn.addEventListener('click', async () => {
      const c = String(cur.value || '').trim();
      const a = String(n1.value || '').trim();
      const b = String(n2.value || '').trim();
      if (!pin4.test(c)) { toast(L('현재 PIN 4자리를 입력해 주세요.', 'Please enter your current 4-digit PIN.'), 'err'); cur.focus(); return; }
      if (!pin4.test(a)) { toast(L('새 PIN은 숫자 4자리로 입력해 주세요.', 'The new PIN must be 4 digits.'), 'err'); n1.focus(); return; }
      if (a !== b) { toast(L('새 PIN 확인이 서로 다릅니다. 다시 입력해 주세요.', 'The two new PIN entries do not match.'), 'err'); n2.focus(); return; }
      if (a === c) { toast(L('지금 쓰는 PIN과 다른 번호로 바꿔 주세요.', 'Please choose a PIN different from the current one.'), 'err'); n1.focus(); return; }

      btn.disabled = true;
      const cred = liveCache.cred;
      if (liveOn() && cred && t.live) {
        try {
          const res = await livePost('changeTeacherPin', { login: cred.login, pin: c, newPin: a }, { timeout: 30000 });
          if (res && res.ok) {
            liveCache.cred.pin = a;
            if (session && session.role === 'teacher') setSession(Object.assign({}, session, { livePin: a }));
            cur.value = ''; n1.value = ''; n2.value = '';
            toast(L('PIN을 바꿨습니다. 다음 로그인부터 새 PIN으로 들어오세요.', 'PIN changed — use the new PIN from your next sign-in.'), 'ok');
          } else {
            const code = String((res && res.error) || '');
            const msg = code === 'login_or_pin' ? L('현재 PIN이 맞지 않습니다. 다시 확인해 주세요.', 'The current PIN is not correct — please check it again.')
              : code === 'pin_same' ? L('지금 쓰는 PIN과 다른 번호로 바꿔 주세요.', 'Please choose a PIN different from the current one.')
                : code === 'not_approved' ? L('아직 정식 등재 전인 강사입니다. 원장님께 문의해 주세요.', 'Your account is not registered yet — please ask the director.')
                  : ((res && res.message) || L('PIN을 바꾸지 못했습니다. 잠시 후 다시 시도해 주세요.', 'Could not change the PIN — please try again in a moment.'));
            toast(msg, 'err');
          }
        } catch (err) {
          toast(L('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'Could not reach the server — please try again in a moment.'), 'err');
        }
        btn.disabled = false;
        return;
      }
      /* 데모·오프라인 계정 — 이 브라우저에만 저장합니다. */
      if (String(t.pin || '') !== c) { toast(L('현재 PIN이 맞지 않습니다. 다시 확인해 주세요.', 'The current PIN is not correct — please check it again.'), 'err'); btn.disabled = false; return; }
      t.pin = a;
      save();
      cur.value = ''; n1.value = ''; n2.value = '';
      toast(L('PIN을 바꿨습니다. (이 브라우저에 저장)', 'PIN changed (saved in this browser).'), 'ok');
      btn.disabled = false;
    });
  }

  /* 가능 시간 — 요일·시간대를 한 번에 정하는 줄（가능 시간 탭·내 프로필 둘 다에 나옵니다） */
  function availQuickHtml(t) {
    const hourSlots = timeSlots().filter(s => s.endsWith(':00'));
    const opt = (sel) => hourSlots.map(s => `<option value="${s}" ${s === sel ? 'selected' : ''}>${fmtTimeLang(s)}</option>`).join('');
    return `
      <div class="avail-quick" id="avail-quick">
        <div class="aq-head">
          <b>⚡ ${T('aqTitle')}</b>
          <span class="aq-state" id="aq-state"></span>
        </div>
        <div class="aq-days">
          ${CFG.weekdays.map(d => `<button type="button" class="aq-day" data-aq-day="${d.value}">${isEn() ? weekdayShort(d.value) : d.label}</button>`).join('')}
        </div>
        <div class="aq-times">
          <select id="aq-from" aria-label="${L('시작', 'From')}">${opt('10:00')}</select>
          <span class="aq-tilde">~</span>
          <select id="aq-to" aria-label="${L('끝', 'To')}">${opt('21:00')}</select>
          <button type="button" class="btn btn-primary btn-sm" id="aq-apply">${T('aqApply')}</button>
          <button type="button" class="btn btn-line btn-sm" id="aq-save">${T('save')}</button>
        </div>
        <p class="hint">${T('aqHint')}</p>
      </div>`;
  }

  function wireAvailQuick(t) {
    const box = $('#avail-quick');
    if (!box) return;
    $$('[data-aq-day]', box).forEach(b => b.addEventListener('click', () => b.classList.toggle('on')));
    const apply = $('#aq-apply', box);
    if (apply) apply.addEventListener('click', async () => {
      const days = $$('[data-aq-day].on', box).map(b => Number(b.dataset.aqDay));
      const from = $('#aq-from', box).value;
      const to = $('#aq-to', box).value;
      if (!days.length) { toast(T('aqDays'), 'err'); return; }
      if (toMin(to) <= toMin(from)) { toast(T('aqRange'), 'err'); return; }
      const slots = timeSlots().filter(s => toMin(s) >= toMin(from) && toMin(s) < toMin(to));
      t.availabilityWindows = t.availabilityWindows || {};
      days.forEach(wd => {
        t.availability[wd] = slots.slice();
        t.availabilityWindows[wd] = { from, to };
      });
      paintAvailCells(t);
      await saveTeacherAvailability(t);
      toast(T('availSaved'), 'ok');
      if (teacherTab === 'profile') renderTeacher();
    });
    const saveBtn = $('#aq-save', box);
    if (saveBtn) saveBtn.addEventListener('click', async () => {
      await saveTeacherAvailability(t);
      toast(T('availSaved'), 'ok');
    });
  }

  /* 표에 보이는 초록 칸·개수를 지금 값에 맞춰 다시 칠합니다(화면을 다시 그리지 않아 고른 요일이 유지됩니다). */
  function paintAvailCells(t) {
    $$('[data-avail]').forEach(cell => {
      const [wd, time] = String(cell.dataset.avail).split('|');
      const on = isAvailable(t, Number(wd), time);
      cell.classList.toggle('on', on);
      cell.setAttribute('aria-pressed', String(on));
      cell.textContent = on ? '✓' : '';
    });
    const sum = $('#avail-sum');
    if (sum) sum.textContent = T('availSummary', { n: availCount(t) });
  }

  /* 셀을 여러 번 누를 때는 0.6초 쉬었다가 한 번에 저장합니다. */
  let scheduleAvailTimer = null;
  function scheduleAvailSave(t) {
    if (!t) return;
    t.availDirty = true;
    paintAvailState(t, 'saving');
    clearTimeout(scheduleAvailTimer);
    scheduleAvailTimer = setTimeout(async () => {
      const res = await pushAvailabilityNow(t);
      paintAvailState(t, res.ok ? 'server' : ((res.reason === 'no_login' || res.reason === 'local_only') ? 'local_login' : 'local'));
    }, 600);
  }

  /* 가능 시간표에 그리는 시간 칸 전체 — 기본 시간표(10:00~21:00)에 이 강사의 확장 시간대
     (예: 클라라 07:00~09:00 · 토 09:00~10:00 · 21:00~23:00)의 30분 칸을 모두 더한 목록입니다.
     2026-12-24 대표님 지시 — ‘전체 선택 / 전체 해제’와 요일 통째 선택이 화면에 실제로 보이는
     모든 시간 칸을 같은 기준으로 켜고 끄도록 이 목록을 씁니다. */
  function availTimeUniverse(t) {
    const step = CFG.rules.slotStepMinutes || 30;
    const set = {};
    timeSlots().forEach(x => { set[x] = 1; });
    const addWindow = w => {
      if (!w || !w.from || !w.to) return;
      for (let m = toMin(w.from); m < toMin(w.to); m += step) set[`${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`] = 1;
    };
    const addWindows = map => {
      if (!map) return;
      Object.keys(map).forEach(d => { const raw = map[d]; (Array.isArray(raw) ? raw : [raw]).forEach(addWindow); });
    };
    addWindows(t && t.availabilityWindows);
    /* 저장값이 없는(전체 해제 뒤) 강사도 처음 연결된 확장 시간대를 같은 기준으로 유지합니다. */
    const baseCfg = (CFG.teachers || []).find(c => String(c.id) === String(t && t.id)) || null;
    const tpl = baseCfg && baseCfg.availabilityTemplate;
    if (tpl && tpl.days) addWindows(tpl.days);
    if (t && isKoreanTutor(t) && CFG.koreanTutor && CFG.koreanTutor.windows) addWindows(CFG.koreanTutor.windows);
    Object.keys((t && t.availability) || {}).forEach(d => (t.availability[d] || []).forEach(x => { set[x] = 1; }));
    return Object.keys(set).sort((a, b) => toMin(a) - toMin(b));
  }

  function teacherAvailTab(t) {
    /* 그 강사가 실제로 열어 둔 시간 칸 — 기본 10:00~21:00 밖(클라라 07:00~09:00 · 21:00~23:00)도 표에 보입니다. */
    const times = availTimeUniverse(t);
    return `
      <div class="panel panel-pad">
        <div class="tp-sec-head">
          <div>
            <h2>${T('availTitle')}</h2>
            <p>${T('availDesc')}</p>
          </div>
          <div class="tp-sec-actions">
            <span class="badge badge-mint" id="avail-state">${T('saved')}</span>
            <button class="btn btn-line btn-sm" data-avail-all="1">${T('selectAll')}</button>
            <button class="btn btn-line btn-sm" data-avail-all="0">${T('clearAll')}</button>
          </div>
        </div>
        <div class="avail-legend"><span class="lg on"></span>${T('availLegend')}<span class="hint">${T('availAuto')}</span></div>
        ${availQuickHtml(t)}
        <div class="avail-wrap">
          <table class="avail-tbl">
            <thead>
              <tr>
                <th class="avail-time">${T('hours')}</th>
                ${CFG.weekdays.map(d => `<th><button type="button" class="avail-day" data-avail-day="${d.value}" title="${T('dayAll')}">${isEn() ? weekdayShort(d.value) : d.label + '요일'}</button></th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${times.map(time => `
                <tr>
                  <th class="avail-time">${fmtTimeLang(time)}</th>
                  ${CFG.weekdays.map(d => {
                    const on = isAvailable(t, d.value, time);
                    return `<td><button type="button" class="avail-cell ${on ? 'on' : ''}" data-avail="${d.value}|${time}" aria-pressed="${on}" aria-label="${weekdayShort(d.value)} ${fmtTimeLang(time)} ${on ? T('available') : T('unavailable')}">${on ? '✓' : ''}</button></td>`;
                  }).join('')}
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
        <div class="avail-foot">
          <p class="note-line">${T('availNote')}</p>
          <p class="note-line" style="color:#b6421f;font-weight:700">ⓘ ${T('availPolicyNote')}</p>
          <span class="avail-sum" id="avail-sum">${T('availSummary', { n: availCount(t) })}</span>
        </div>
      </div>`;
  }

  function teacherPayTab(t) {
    const all = (state.settlements || []).filter(s => s.teacherId === t.id);
    const carry = settlementCarryMonths(all);
    const payoutMonth = s => settlementPayoutMonth(s, carry);
    const months = Array.from(new Set(all.map(payoutMonth))).filter(Boolean).sort().reverse();
    if (!months.includes(teacherMonth)) teacherMonth = months[0] || todayISO().slice(0, 7);
    const rows = all.filter(s => payoutMonth(s) === teacherMonth)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    const normalRows = rows.filter(r => r.type === 'normal');
    const lateRows = rows.filter(r => r.type === 'student_late_cancel');
    const tcRows = rows.filter(r => r.type === 'teacher_late_cancel');
    const sumPay = arr => arr.reduce((n, r) => n + Number(r.teacherPay || 0), 0);
    const sumDed = arr => arr.reduce((n, r) => n + Number(r.deduction || 0), 0);
    const total = sumPay(rows) - sumDed(rows);
    const typeLabel = r => r.type === 'student_late_cancel' ? T('payStudentLateRow') : r.type === 'teacher_late_cancel' ? T('payTeacherLateRow') : T('payNormalRow');
    const rateText = r => r.type === 'teacher_late_cancel' ? '0%' : `${Math.round(Number(r.payRate || 0) * 100)}%`;
    /* 기준 페이는 저장값 대신 지금 config 의 강사 페이 표를 씁니다(수강료가 섞여 보이지 않게). */
    const baseOf = r => teacherBasePay(t, r.minutes) || Number(r.baseRate || 0);
    const monthOptions = months.length ? months : [teacherMonth];

    return `
      ${teacherMustRead()}
      <div class="panel panel-pad tp-pay-head">
        <div class="tp-sec-head">
          <div><h2>${T('payTitle')}</h2><p>${esc(teacherDisplayName(t))} · ${esc(teacherTypeLabel(t))}</p></div>
          <label class="tp-month">${T('month')}
            <select id="tp-month">${monthOptions.map(m => `<option value="${m}" ${m === teacherMonth ? 'selected' : ''}>${m.replace('-', '. ')}</option>`).join('')}</select>
          </label>
        </div>
        <div class="tp-payout-summary ${hasPayout(t) ? 'on' : ''}" id="tp-pay-payout">
          <div>
            <b>💳 ${L('수취 계좌', 'Payout account')}</b>
            ${hasPayout(t)
              ? `<span class="tp-payout-line">${esc(payoutLine(t))}</span>`
              : `<span class="tp-payout-line muted">${L('아직 등록하지 않았습니다. 계좌를 등록해야 페이를 보내 드릴 수 있습니다.', 'Not registered yet — register your account so we can send your pay.')}</span>`}
          </div>
          <button type="button" class="btn ${hasPayout(t) ? 'btn-line' : 'btn-primary'} btn-sm" data-ttab-go="profile">${hasPayout(t) ? L('수취 계좌 수정', 'Edit payout account') : L('내 프로필에서 계좌 등록', 'Register in My profile')}</button>
        </div>
        <div class="tp-kpis" style="margin:16px 0 0">
          <div class="tp-kpi"><span>${T('payNormal')}</span><strong>${money(sumPay(normalRows))}</strong><small>${normalRows.length}${classSuffix(normalRows.length)}</small></div>
          <div class="tp-kpi"><span>${T('payStudentLate')}</span><strong>${money(sumPay(lateRows))}</strong><small>${lateRows.length}${classSuffix(lateRows.length)}</small></div>
          <div class="tp-kpi"><span>${T('payDeduction')}</span><strong style="color:${sumDed(rows) ? '#cf3b3b' : 'inherit'}">${sumDed(rows) ? '−' : ''}${money(sumDed(rows))}</strong><small>${tcRows.length}${classSuffix(tcRows.length)}</small></div>
          <div class="tp-kpi total"><span>${T('payTotal')}</span><strong>${money(total)}</strong></div>
        </div>
        <div class="pay-basis">
          <div><span>${T('payBasis')}</span><strong>30${L('분 ', ' min ')}${money(teacherBasePay(t, 30))} · 50${L('분 ', ' min ')}${money(teacherBasePay(t, 50))}</strong></div>
          <p>${T('payBasisNote')}</p>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><div><h2>${T('payTable')}</h2><p>${teacherMonth.replace('-', '. ')}</p></div><span class="badge badge-gray">${rows.length}${classSuffix(rows.length)}</span></div>
        <div class="table-wrap">
          <table class="tbl tp-tbl" style="min-width:760px">
            <thead><tr><th>${T('date')}</th><th>${T('type')}</th><th>${T('student')}</th><th>${T('baseRate')}</th><th>${T('payRate')}</th><th>${T('payout')}</th><th>${T('payDeduction')}</th><th>${T('net')}</th></tr></thead>
            <tbody>
              ${rows.length ? rows.map(r => `
                <tr>
                  <td>${fmtDateLang(r.date)}<span class="sub">${fmtTimeLang(r.time)}</span>${payoutMonth(r) !== settlementMonth(r) ? `<span class="sub" style="display:block;color:#8a6410">↪ ${L(`${payoutMonth(r).replace('-', '. ')} 합산 이월`, `carried to ${payoutMonth(r)}`)}</span>` : ''}</td>
                  <td><span class="badge ${r.type === 'normal' ? 'badge-gray' : r.type === 'student_late_cancel' ? 'badge-blue' : 'badge-red'}">${typeLabel(r)}</span></td>
                  <td>${esc(r.studentName)}${isDemoEnrollmentId(r.enrollmentId) ? ' ' + demoTag() : ''}</td>
                  <td class="num">${money(baseOf(r))}</td>
                  <td class="num">${rateText(r)}</td>
                  <td class="num">${money(r.teacherPay)}</td>
                  <td class="num">${r.deduction ? `−${money(r.deduction)}` : '-'}</td>
                  <td class="num"><b>${money(Number(r.teacherPay || 0) - Number(r.deduction || 0))}</b></td>
                </tr>`).join('') : `<tr><td colspan="8"><div class="empty" style="padding:24px">${T('payEmpty')}</div></td></tr>`}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel panel-pad">
        <h3 style="font-size:15px;margin-bottom:10px">${T('payRuleTitle')}</h3>
        <ul class="pay-steps">
          <li><i>·</i><span>${T('payRule1')}</span></li>
          <li><i>·</i><span>${T('payRule2')}</span></li>
          <li><i>·</i><span>${T('payRule3')}</span></li>
          <li><i>·</i><span>${T('payRule4', { d: CFG.payroll.payoutDay, c: CFG.payroll.contact })}</span></li>
          <li><i>·</i><span><b>${T('payRule5')}</b></span></li>
        </ul>
      </div>`;
  }

  /* 강사 약관 항목 번호 — 7·8은 대표님 확정(2026-12-12), 9는 파닉스 공식 교재 원칙(2026-12-13)으로 새로 넣은 필독 항목입니다. */
  const POLICY_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  function teacherPolicyTab(t) {
    const agreed = !!t.policyAgreedAt;
    return `
      <div class="panel panel-pad">
        <div class="tp-sec-head">
          <div><h2>${T('policyTitle')}</h2><p>${T('policyDesc')}</p></div>
          <span class="badge ${agreed ? 'badge-mint' : 'badge-red'}">${agreed ? '✓ ' + T('policyAgreed') : T('policyNotAgreed')}</span>
        </div>
        ${teacherLevelTestManual()}
        <div class="tp-policy">
          ${POLICY_NUMBERS.map(n => `<div class="tp-policy-row${n >= 7 ? ' must' : ''}"><h3>${T('p' + n)}${n >= 7 ? `<span class="must-tag">${L('필독', 'Must-read')}</span>` : ''}</h3><p>${T('p' + n + 'b')}</p></div>`).join('')}
        </div>
        <div class="tp-agree-box ${agreed ? 'on' : ''}">
          <div>
            <strong>${agreed ? '✓ ' + T('policyAgreed') : T('policyNotAgreed')}</strong>
            <span>${agreed ? `${T('policyAgreedAt')} · ${new Date(t.policyAgreedAt).toLocaleString(isEn() ? 'en-US' : 'ko-KR')}` : T('policyDesc')}</span>
          </div>
          ${agreed ? '' : `<button class="btn btn-primary" id="tp-agree">${T('policyAgreeBtn')}</button>`}
        </div>
      </div>`;
  }

  /* 강사 매뉴얼 1~11 — 약관·운영 규칙 탭 맨 위 필독(2026-12-13 대표님 지시) */
  function teacherLevelTestManual() {
    const steps = [
      {
        t: L('1) 레벨테스트 일정 확인 — 6시간 이내 확정', '1) Check the level test request — confirm within 6 hours'),
        b: L('학생이 선생님을 선택해 레벨테스트를 신청하면 이메일 알림이 바로 갑니다. 즉시 확인하고 6시간 이내에 [대기·매칭] 화면에서 [✅ 시간 확정]을 눌러 주세요.',
          'When a student books a level test with you, the email arrives right away. Check it at once and press [✅ Confirm time] in [Standby & matches] within 6 hours.')
      },
      {
        t: L('2) 레벨테스트 10~15분 · 희망 시간 확인 → 첫 정규 수업까지 잡기', '2) Test in 10–15 minutes · confirm the schedule, book the first regular class'),
        b: L('테스트는 10~15분입니다. 마칠 때 수업방 상단 [📅 스케줄 / 달력]의 질문(“무슨 요일, 어느 시간이 좋으세요?”)을 학생과 함께 보며 희망 시작일 · 주당 횟수(1~7회)와 수업 길이(30·50분) · 선호 요일·시간 1·2순위(KST)를 확인하고, 최대한 그 자리에서 첫 정규 수업 일정까지 잡아 확정해 주세요. 테스트가 끝나면 결과지의 확정 요일·시작 시간 칸을 비워 두지 말고, 확인한 첫 수업 가능 일정을 함께 입력해 제출하세요(학생 이탈 방지).',
          'The test runs 10–15 minutes. At the end, open [📅 Schedule / calendar] in the classroom and go through it with the student: the start date, classes per week (1–7) and length (30/50 min), and the first and second choice of days and times (KST). Then lock in the first regular class on the spot wherever possible. When the test ends, do not leave the confirmed days and start time blank — enter the first-class schedule you confirmed in the result sheet and send it with the result (prevents drop-offs).')
      },
      {
        t: L('3) 결과지 즉시 전송 — 7일 내 결제 안내', '3) Send the result at once — payment within 7 days'),
        b: L('테스트가 끝나면 수업방에서 [✓ End class]를 누르세요 — [📝 결과지 작성 및 전송] 창이 자동으로 바로 열립니다([대기·매칭]에서 직접 열어도 됩니다). 영역별 평가·추천 과정·추천 수업시간·한줄 코멘트를 골라 보내 주세요. 학생은 결과지를 받은 뒤 7일 이내에 결제해야 하고, 그 뒤 다시 신청하면 유료 테스트(5,000원)가 붙습니다.',
          'When the test ends, press [✓ End class] in the classroom — the [📝 Write & send result] sheet opens automatically right away ([Standby & matches] still opens it too). Send the area scores, recommended course, class length and one-line comment. The student must enrol within 7 days of receiving it; a later re-application carries a paid test fee (KRW 5,000).')
      },
      {
        t: L('4) 수업 5분 전 입장 · 학생 노쇼 기준', '4) Join 5 minutes early · student no-show rule'),
        b: L('수업 시작 5분 전에는 내장 수업방에 미리 들어가 기다려 주세요. 학생이 시작 후 10분이 지나도 들어오지 않으면 노쇼로 기록하고 원장님께 알려 주세요.',
          'Join the built-in classroom and wait from 5 minutes before the start. If the student has not joined 10 minutes after the start, record it as a no-show and tell the director.')
      },
      {
        t: L('5) 수업 인정 기준 — 정해진 시간의 90% 이상 · 이석 10분', '5) A class counts at 90% of its scheduled time · 10-minute absence'),
        b: L('정해진 수업 시간의 90% 이상 진행해야 정상 수업(페이)으로 인정됩니다. 30분 수업은 최소 27분, 50분 수업은 최소 45분입니다. 수업이 시작된 뒤 학생이 자리를 비우고(이석 포함) 10분 넘게 다시 들어오지 않아도 정상 진행된 수업으로 처리하며, 그 회차 페이를 그대로 청구해 주세요.',
          'A class is paid only when at least 90% of the scheduled time is taught: 27 minutes of a 30-minute class, 45 minutes of a 50-minute class. Once the class has started, a student who steps away (including leaving the room) and does not return within 10 minutes still counts as a class held — claim the pay for it.')
      },
      {
        t: L('6) 내장 수업방만 사용 · 외부 앱·직거래 금지', '6) Built-in classroom only · no outside apps or private deals'),
        b: L('수업은 반드시 사이트 내장 수업방으로만 진행합니다. 개인 카카오톡·줌·구글미트 등 외부 앱으로 옮기거나, 학생과 개인 연락처를 주고받고 따로 수업하는 일(직거래)은 금지입니다.',
          'All classes run in the site’s built-in classroom only. Moving to KakaoTalk, Zoom, Google Meet or any outside app, exchanging personal contacts and teaching privately (direct deals) are not allowed.')
      },
      {
        t: L('7) 파닉스는 와우파닉스 1~5권 화면 공유 · 유출 금지', '7) Phonics: share Wow! Phonics 1–5 on screen · never export'),
        b: L('파닉스 단계 수업은 [📚 수업용 교재]의 『와우파닉스』 1~5권 뷰어로 화면 공유해 진행합니다. 교재를 내려받거나 저장·인쇄·배포하는 것은 금지이며, 화면의 워터마크(강사 이름·날짜)는 지울 수 없습니다.',
          'Phonics classes use the “Wow! Phonics” 1–5 viewer in [📚 Class textbooks], shared on screen. Downloading, saving, printing or distributing the books is forbidden, and the on-screen watermark (your name and date) cannot be removed.')
      },
      {
        t: L('8) 매시간 수업 기록 → 월말평가서 자동 생성', '8) Log every class → the monthly report builds itself'),
        b: L('수업이 끝나면 [✓ End class] → 수업 커멘트를 남겨야 합니다(필수). 정규 수업방에서 [✓ End class]를 누르면 이 수업 커멘트 창이 열리고, 무료 레벨테스트 수업방에서는 같은 버튼으로 [📝 결과지 작성 및 전송] 창이 자동으로 바로 열립니다. 오늘 다룬 내용을 15자 이상 쓰지 않으면 수업을 완료 처리할 수 없습니다. 한 달 치 기록이 모이면 월말 종합 평가서(Monthly Report)로 자동 취합되고, 원장님 확인을 거쳐 학생·학부모에게 전달됩니다. 따로 파일을 만들지 않으셔도 됩니다.',
          'When class ends, press [✓ End class] and submit the class comment — it is required. In a regular class room [✓ End class] opens this class comment window; in a free level test room the same button opens the [📝 Write & send result] sheet automatically. The class cannot be marked complete until you describe what you covered today (15+ characters). A month of comments is compiled automatically into the Monthly Report and sent to the student and parents — you do not need to build any file yourself.')
      },
      {
        t: L('9) 수업 시간 엄수 · 하루 전 변경 안내', '9) Be on time · give a day’s notice for changes'),
        b: L('수업 시작 시간은 꼭 지켜 주세요. 변경이 필요하면 하루 전까지 학생과 원장님께 알리고, 수업 후에는 필수 수업 커멘트로 오늘의 수업을 남깁니다.',
          'Always start on time. For any change, tell the student and the director at least a day ahead, and submit the mandatory class comment after each class.')
      },
      {
        t: L('10) 정산 — 매월 1일~말일 수업 → 다음 달 5일 송금', '10) Pay — classes of the 1st–last, paid on the 5th'),
        b: L('정산은 매월 1일부터 말일까지 완료된 수업을 기준으로 하며, 다음 달 5일에 송금됩니다. 강사 포털 [💰 페이] 탭에서 언제든 확인할 수 있습니다. 해외송금수수료 절감을 위해 월 정산 강사료가 30,000원 이하인 경우, 다음 달 수업료와 합산하여 그 다음 달 5일에 함께 지급됩니다.',
          'Pay covers classes completed from the 1st to the last day of the month and is sent on the 5th of the following month. You can check it any time in [💰 Pay]. To save on international wire transfer fees, if a monthly payout is KRW 30,000 or less, it will be combined with the following month’s pay and sent together on the 5th of the month after that.')
      },
      {
        t: L('11) 수업 변경·중단 — 2주 전 인수인계', '11) Changing or stopping a class — hand over two weeks ahead'),
        b: L('이미 잡힌 수업 시간은 임의로 중지할 수 없습니다. 그만두거나 담당을 바꿔야 하면 2주 전에 원장님께 알리고 대체 강사 인수인계를 함께 논의해 주세요.',
          'A booked class cannot be stopped at will. To leave or hand over, tell the director two weeks ahead and agree the handover with the next teacher.')
      }
    ];
    return `<div class="tp-manual" role="note">
      <h3>📋 ${L('샤온 강사 매뉴얼', 'ShaOn teacher manual')} <span class="must-tag">${L('필독', 'Must-read')}</span></h3>
      <p class="tp-manual-lead">${L('레벨테스트부터 정산까지, 수업에서 꼭 지켜야 할 순서입니다.', 'From the level test to pay day — the order to keep in every class.')}</p>
      <ol>
        ${steps.map(s => `<li><b>${esc(s.t)}</b><p>${esc(s.b)}</p></li>`).join('')}
      </ol>
      <p class="tp-lt-tip" role="note">💡 <b>${L('첫 수업 일정은 테스트 중에 확인 → 결과지에 함께 입력!', 'Confirm the first-class schedule during the test → enter it in the result sheet!')}</b> ${L('테스트 중 학생의 첫 수업 가능 일정(요일·시간·희망 시작일)을 먼저 확인하고, 테스트 종료 직후 결과지([📝 결과지 작성 및 전송])의 일정 칸을 비워 두지 말고 함께 입력해 제출하세요. 학생 이탈을 막는 가장 좋은 방법입니다.', 'Confirm the student’s first-class availability (days, time and preferred start date) during the test, then fill the schedule fields in the result sheet ([📝 Write & send result]) and send it right after the test — do not leave them blank. It is the best way to prevent drop-offs.')}</p>
      <p class="tp-manual-note">${L('※ 결과지 전송 후 7일 이내 미등록 시 재신청은 유료 테스트(5,000원)로 진행됩니다.', '※ If you do not enroll within 7 days after receiving your level test result, re-application requires a paid test (KRW 5,000).')}</p>
    </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* 학습자료 — 강사·관리자가 학생에게 파일/링크를 올리고 학생이 내려받기 */
  /* ------------------------------------------------------------------ */
  const FILE_MAX_BYTES = 2 * 1024 * 1024;
  const FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.gif,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.hwp,.hwpx,.mp3,.m4a,.wav';
  const FILE_EXT_RE = /\.(pdf|jpe?g|png|webp|gif|docx?|pptx?|xlsx?|txt|hwpx?|mp3|m4a|wav)$/i;
  const FILE_MIME_RE = /^(application\/(pdf|msword|vnd\..*|x-hwp|x-hwpx|hwp\+zip)|image\/(jpe?g|png|webp|gif)|text\/plain|audio\/(mpeg|mp4|wav|x-wav|m4a|x-m4a))$/i;
  function fileTypeOk(file) {
    if (!file) return true;
    if (!FILE_EXT_RE.test(String(file.name || ''))) return false;
    const m = String(file.type || '').toLowerCase();
    return !m || m === 'application/octet-stream' || FILE_MIME_RE.test(m);
  }
  function fileErrText(res) {
    const er = res && res.error;
    if (er === 'file_too_large') return L('파일은 2MB 이하만 올릴 수 있습니다. 큰 파일은 구글 드라이브 링크로 올려 주세요.', 'Files up to 2MB only. For bigger files, upload a Google Drive link.');
    if (er === 'type_not_allowed') return L('허용되지 않는 형식입니다. PDF·이미지·문서(hwp·hwpx 포함)·음원만 올릴 수 있습니다.', 'Not allowed. Only PDF, images, documents (incl. hwp) and audio.');
    if (er === 'bad_url') return L('http:// 또는 https:// 주소만 넣을 수 있습니다.', 'Only http:// or https:// links are allowed.');
    if (er === 'auth' || er === 'teacher_login') return L('강사 로그인 또는 관리자 확인이 필요합니다. 다시 로그인해 주세요.', 'Teacher login or admin check required. Please sign in again.');
    if (er === 'forbidden') return L('이 자료를 변경할 권한이 없습니다.', 'You do not have permission to change this material.');
    if (er === 'not_your_student') return L('담당 수강생에게만 배정할 수 있습니다.', 'You can only assign to your own students.');
    return (res && (res.message || res.error)) ? String(res.message || res.error) : L('자료 처리에 실패했습니다. 잠시 후 다시 시도해 주세요.', 'The material request failed. Please try again.');
  }
  function fileAuthParams() {
    const c = (typeof liveCreds === 'function') ? liveCreds() : null;
    if (c && c.login) return { login: c.login, pin: c.pin };
    if (session && session.role === 'admin') return { adminPin: String(adminPinNow() || '') };
    return {};
  }
  function fileBytesText(n) {
    const b = Number(n || 0);
    if (b >= 1048576) return `${(b / 1048576).toFixed(1)}MB`;
    if (b >= 1024) return `${Math.round(b / 1024)}KB`;
    return `${b}B`;
  }
  function filesForStudent(student) {
    const key = phoneKey(student && student.phone);
    if (!key) return [];
    return (state.files || []).filter(f => phoneKey(f.phone) === key)
      .sort((a, b) => String(b.uploadedAt || '').localeCompare(String(a.uploadedAt || '')));
  }
  function filesOf(e) { return filesForStudent(e && e.student); }

  /* 서버(드라이브)에 올라온 학습자료를 받아 로컬 목록에 합칩니다 — 학생이 다른 기기로 열어도 보이게.
     연결이 해제·삭제된 서버 자료는 이 기기 목록에서도 내립니다. */
  let filesPullBusy = false;
  async function livePullStudentFiles(e) {
    const phone = phoneKey(e && e.student && e.student.phone);
    if (!liveOn() || filesPullBusy || !phone || !e || !e.student) return;
    filesPullBusy = true;
    try {
      const res = await liveCall('studentFiles', { studentContact: phone, studentPin: String(phone).slice(-4) }, { timeout: 15000 });
      if (res && res.ok && Array.isArray(res.files)) {
        const keep = {};
        res.files.forEach(f => { if (f && (f.fileId || f.url || f.bookId)) keep[f.fileId || f.url] = 1; });
        const before = (state.files || []).length;
        state.files = (state.files || []).filter(x => x.source !== 'server' || !(x.serverId || x.url) || keep[x.serverId || x.url]);
        res.files.forEach(f => {
          if (!f || (!f.url && !f.bookId)) return;
          const hit = (state.files || []).find(x => (x.serverId && x.serverId === f.fileId) || (!f.fileId && x.url && x.url === f.url));
          if (hit) { hit.linkId = f.linkId || ''; if (f.note) hit.note = f.note; if (f.url) hit.url = f.url; return; }
          state.files.push({
            id: f.fileId || uid('file'), serverId: f.fileId || '', linkId: f.linkId || '', phone, enrollmentId: f.enrollmentId || '',
            name: f.name || 'material', mime: f.mime || '', size: Number(f.size || 0),
            note: f.note || '', url: f.url || '', dataUrl: '',
            kind: f.kind || (f.bookId ? 'book' : (f.url ? 'link' : 'file')), bookId: f.bookId || '',
            emailSentAt: f.emailSentAt || '',
            uploadedAt: f.createdAt || new Date().toISOString(), uploadedBy: f.uploadedBy || '', source: 'server'
          });
        });
        if (before !== (state.files || []).length || res.files.length) { save(); if (myTab === 'files') renderMyPage(); }
      }
    } catch (err) { /* 서버에 닿지 않으면 로컬 목록만 */ }
    finally { filesPullBusy = false; }
  }
  function fileHref(f) { return f.dataUrl || f.url || ''; }
  /* PDF인지 — mime 또는 파일 이름(확장자)으로 판단합니다. */
  function isPdfFile(f) {
    if (!f) return false;
    if (String(f.mime || '').toLowerCase() === 'application/pdf') return true;
    return /\.pdf(\?|#|$)/i.test(String(f.name || f.url || ''));
  }
  function isImageFile(f) {
    if (!f) return false;
    if (String(f.mime || '').toLowerCase().indexOf('image/') === 0) return true;
    return /\.(jpe?g|png|webp|gif)(\?|#|$)/i.test(String(f.name || f.url || ''));
  }
  function materialKindOf(f) {
    if (!f) return 'file';
    if (f.kind === 'book' || f.bookId) return 'book';
    if (isPdfFile(f)) return 'pdf';
    if (isImageFile(f)) return 'image';
    if (f.kind === 'link' || (f.url && !f.mime)) return 'link';
    return 'file';
  }
  /* data: URL → 바이트 (base64·퍼센트 인코딩 모두) */
  function dataUrlBytes(src) {
    const s = String(src || '');
    const comma = s.indexOf(',');
    if (comma < 0) return null;
    const meta = s.slice(0, comma), payload = s.slice(comma + 1);
    if (/;base64/i.test(meta)) { try { return b64ToBytes(payload); } catch (e) { return null; } }
    try { return new TextEncoder().encode(decodeURIComponent(payload)); } catch (e) { return null; }
  }
  /* 강사가 올린 PDF 원본을 이 기기에 기억 — 서버(드라이브)에 올린 뒤에도 다시 열 때 바로 펼치도록.
     localStorage 대신 IndexedDB 를 씁니다(2MB 까지의 PDF 도 저장 공간 걱정 없이). */
  let pdfCacheDb = null;
  function pdfCacheOpen() {
    if (pdfCacheDb) return pdfCacheDb;
    pdfCacheDb = new Promise(resolve => {
      try {
        if (!window.indexedDB) { resolve(null); return; }
        const req = indexedDB.open('shaon-pdf-cache', 1);
        req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('pdf')) req.result.createObjectStore('pdf'); };
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    });
    return pdfCacheDb;
  }
  function pdfCacheKey(f) { return String((f && (f.serverId || f.id || f.url || f.name)) || ''); }
  async function pdfIdbGet(f) {
    const db = await pdfCacheOpen();
    const key = pdfCacheKey(f);
    if (!db || !key) return '';
    return new Promise(resolve => {
      try {
        const req = db.transaction('pdf', 'readonly').objectStore('pdf').get(key);
        req.onsuccess = () => resolve(String(req.result || ''));
        req.onerror = () => resolve('');
      } catch (e) { resolve(''); }
    });
  }
  async function pdfIdbPut(f, dataUrl) {
    const db = await pdfCacheOpen();
    const key = pdfCacheKey(f);
    if (!db || !key || !dataUrl) return false;
    return new Promise(resolve => {
      try {
        const tx = db.transaction('pdf', 'readwrite');
        tx.objectStore('pdf').put(dataUrl, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  }
  /* 강사가 올린 PDF 바이트 — ① 이 기기에서 올린 원본 ② 이 기기 기억 ③ 학생이면 서버(studentMaterialPdf) ④ 올린 주소(드라이브) 순서. */
  async function fileEntryPdfBytes(f, onProgress, opts) {
    const local = dataUrlBytes(f && f.dataUrl);
    if (local && local.length) { if (onProgress) onProgress(100); return local; }
    const cached = dataUrlBytes(await pdfIdbGet(f));
    if (cached && cached.length) { if (onProgress) onProgress(100); return cached; }
    const sc = opts && opts.studentCtx;
    if (sc && sc.student && liveOn() && (f.serverId || f.fileId || f.id)) {
      try {
        const contact = phoneKey(sc.student.phone);
        const res = await livePost('studentMaterialPdf', { fileId: f.serverId || f.fileId || f.id, studentContact: contact, studentPin: String(contact).slice(-4), studentName: sc.student.name || '' }, { timeout: 45000 });
        if (res && res.ok && res.base64) {
          const bytes = b64ToBytes(res.base64);
          if (bytes && bytes.length) { if (onProgress) onProgress(100); return bytes; }
        }
      } catch (e) { /* 아래 URL 경로로 */ }
    }
    const url = String((f && f.url) || '');
    if (!url) throw new Error('no_source');
    const tries = [url];
    const m = /[?&]id=([A-Za-z0-9_-]{10,})/.exec(url);
    if (m) tries.push('https://drive.usercontent.google.com/download?id=' + m[1] + '&export=download');
    for (let i = 0; i < tries.length; i++) {
      try {
        const res = await fetch(tries[i], { credentials: 'omit', mode: 'cors' });
        if (!res.ok) continue;
        const buf = new Uint8Array(await res.arrayBuffer());
        /* %PDF 로 시작해야 진짜 PDF — 드라이브가 로그인 화면(HTML)을 주면 다음 경로로 */
        if (buf.length > 4 && buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) {
          if (onProgress) onProgress(100);
          return buf;
        }
      } catch (e) { /* 다음 경로 */ }
    }
    throw new Error('fetch_fail');
  }
  /* 다운로드 가능한 강사 업로드 자료인지 — kind 'file'만. 자사 교재('book')·외부 링크('link')는 내려받지 않습니다. */
  function canDownloadMaterial(f) {
    if (!f || f.kind === 'book' || f.bookId) return false;
    const k = materialKindOf(f);
    return f.kind === 'file' && k !== 'book' && k !== 'link' && !!(f.dataUrl || f.url || f.serverId || f.fileId);
  }
  /* 받은 바이트를 원래 파일 이름 그대로 저장(Blob → <a download>). */
  function saveMaterialBlob(bytes, name, mime) {
    try {
      const url = URL.createObjectURL(new Blob([bytes], { type: mime || 'application/octet-stream' }));
      const a = document.createElement('a');
      a.href = url; a.download = String(name || 'material'); a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) { /* 무시 */ } }, 5000);
      return true;
    } catch (e) { return false; }
  }
  /* 강사 업로드 자료(kind 'file') 바로 다운로드 — 자사 교재(kind 'book')는 화면 열람 전용이라 막습니다.
     · 학생: studentMaterialPdf(연락처·PIN·이름 확인)가 확인해 준 바이트만 저장합니다(다른 학생 자료는 서버가 거절).
     · 강사·관리자: 같은 확인 경로 → 드라이브 링크 순서. · 이 기기에 원본(dataUrl)이 있으면 바로 저장합니다. */
  let materialDlBusy = false;
  async function downloadMaterialFile(f, opts) {
    if (!f) return false;
    if (f.kind === 'book' || f.bookId || !canDownloadMaterial(f)) {
      toast(L('자사 교재는 화면 열람 전용이라 내려받을 수 없습니다.', 'Our own textbooks are view-only and cannot be downloaded.'), 'err');
      return false;
    }
    const sc = (opts && (opts.studentCtx || opts.student)) || (session && session.role === 'student' && currentEnrollment ? currentEnrollment() : null);
    const name = String(f.name || 'material'), mime = f.mime || 'application/octet-stream';
    const saved = bytes => {
      const ok = saveMaterialBlob(bytes, name, mime);
      toast(ok ? L(`‘${name}’을(를) 내려받았습니다.`, `Downloaded “${name}”.`) : L('파일을 저장하지 못했습니다. 다시 시도해 주세요.', 'Could not save the file — please try again.'), ok ? 'ok' : 'err');
      return ok;
    };
    if (materialDlBusy) { toast(L('내려받는 중입니다. 잠시만 기다려 주세요.', 'A download is in progress — one moment.'), ''); return false; }
    materialDlBusy = true;
    try {
      const local = dataUrlBytes(f.dataUrl);
      if (local && local.length) return saved(local);
      if (liveOn() && (f.serverId || f.fileId || f.id)) {
        const phone = sc && sc.student ? phoneKey(sc.student.phone) : '';
        const params = phone
          ? { fileId: f.serverId || f.fileId || f.id, studentContact: phone, studentPin: String(phone).slice(-4), studentName: (sc.student && sc.student.name) || '' }
          : Object.assign({ fileId: f.serverId || f.fileId || f.id }, fileAuthParams());
        if (params.login || params.adminPin || params.studentContact) {
          try {
            const res = await livePost('studentMaterialPdf', params, { timeout: 60000 });
            if (res && res.ok && res.base64) {
              const bytes = b64ToBytes(res.base64);
              if (bytes && bytes.length) return saved(bytes);
            } else if (res && res.ok === false) {
              toast(phone ? L('이 자료를 내려받을 권한이 없습니다.', 'You do not have permission to download this material.') : L((res && res.message) || '자료를 내려받지 못했습니다.', (res && res.message) || 'Could not download the material.'), 'err');
              return false;
            }
          } catch (e) { /* 아래 드라이브 링크로 */ }
        }
      }
      const url = String(f.url || '');
      if (url) {
        const m = /[?&]id=([A-Za-z0-9_-]{10,})/.exec(url);
        const tries = [url]; if (m) tries.push('https://drive.usercontent.google.com/download?id=' + m[1] + '&export=download');
        for (let i = 0; i < tries.length; i++) {
          try {
            const r = await fetch(tries[i], { credentials: 'omit', mode: 'cors' });
            if (!r.ok) continue;
            const buf = new Uint8Array(await r.arrayBuffer());
            if (buf.length) return saved(buf);
          } catch (e) { /* 다음 경로 */ }
        }
        window.open(url, '_blank', 'noopener');
        return true;
      }
      toast(L('내려받을 파일 주소가 없습니다.', 'There is no file to download.'), 'err');
      return false;
    } finally { materialDlBusy = false; }
  }
  /* 강사가 올린 PDF를 판서 뷰어로 — 자사 교재와 같은 뷰어·같은 Zoom 판서 툴바. */
  function openPdfAnnotation(f, opts) {
    if (!f) return;
    openTeachingBook(null, Object.assign({ role: 'teacher' }, opts || {}, { file: f }));
  }
  /* 이미지 자료 — 인라인 미리보기 (수업방 📚 목록에서도 엽니다) */
  function openMaterialImage(f, opts) {
    if (!f) return;
    const src = f.dataUrl || f.url || '';
    let alt = '';
    if (f.url && !f.dataUrl) {
      const m = /[?&]id=([A-Za-z0-9_-]{10,})/.exec(f.url);
      if (m) alt = 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1600';
    }
    const dl = canDownloadMaterial(f);
    const root = openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <h2>🖼️ ${esc(f.name || L('이미지 자료', 'Image'))}</h2>
      <p class="modal-sub">${esc(f.note || '')}</p>
      <div style="text-align:center;background:#f4f6fb;border-radius:12px;padding:10px;overflow:auto;max-height:70vh">
        <img id="mat-img" src="${esc(src)}" alt="${esc(f.name || 'image')}" style="max-width:100%;height:auto;border-radius:8px" />
      </div>
      <div class="modal-foot">
        ${dl ? `<button type="button" class="btn btn-primary" id="mat-dl">⬇ ${L('다운로드', 'Download')}</button>` : ''}
        <a class="btn btn-line" href="${esc(src)}" target="_blank" rel="noopener">${L('새 탭에서 열기', 'Open in new tab')}</a>
        <button type="button" class="btn btn-line" data-close>${L('닫기', 'Close')}</button>
      </div>`, { center: true, wide: true, stack: !!(opts && opts.stack) });
    const img = document.getElementById('mat-img');
    if (img && alt) img.addEventListener('error', () => { if (img.src.indexOf('thumbnail') < 0) img.src = alt; }, { once: true });
    const dlBtn = $('#mat-dl', root);
    if (dlBtn) dlBtn.addEventListener('click', () => downloadMaterialFile(f, opts || {}));
  }
  /* 외부 링크 자료 — 새 탭 열기·링크 복사 안내 */
  function openMaterialLink(f, opts) {
    const url = String((f && (f.url || f.dataUrl)) || '');
    if (!url) return;
    openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <h2>🔗 ${esc((f && f.name) || L('링크 자료', 'Shared link'))}</h2>
      <p class="modal-sub">${esc((f && f.note) || '')}</p>
      <div class="notice-box info"><strong>${L('새 탭에서 열립니다', 'Opens in a new tab')}</strong><p style="word-break:break-all">${esc(url)}</p></div>
      <div class="modal-foot">
        <button type="button" class="btn btn-line" data-copy-text="${esc(url)}">📋 ${L('링크 복사', 'Copy link')}</button>
        <a class="btn btn-primary" href="${esc(url)}" target="_blank" rel="noopener">↗ ${L('새 탭에서 열기', 'Open in new tab')}</a>
        <button type="button" class="btn btn-line" data-close>${L('닫기', 'Close')}</button>
      </div>`, { center: true, stack: !!(opts && opts.stack) });
  }
  /* 자료 종류에 맞게 열기 — 교재·PDF·이미지·링크 */
  function openMaterialFile(f, opts) {
    if (!f) return;
    const k = materialKindOf(f);
    if (k === 'book') { const b = teachingBook(f.bookId); if (b) openTeachingBook(b, { role: (opts && opts.role) || 'student', stack: !!(opts && opts.stack) }); return; }
    if (k === 'pdf') { openPdfAnnotation(f, opts || {}); return; }
    if (k === 'image') { openMaterialImage(f, opts); return; }
    if (k === 'link') { openMaterialLink(f, opts); return; }
    if (canDownloadMaterial(f)) { downloadMaterialFile(f, opts || {}); return; }
    const u = f.dataUrl || f.url || '';
    if (u) window.open(u, '_blank', 'noopener');
  }
  function readAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ''));
      fr.onerror = () => reject(fr.error || new Error('read_failed'));
      fr.readAsDataURL(file);
    });
  }

  /* 파일 하나 또는 링크 하나를 학생에게 붙입니다.
     · 실시간 DB가 살아 있으면 서버(구글 드라이브)에 올리고 링크를 받습니다.
     · 서버에 못 올리면 이 브라우저에 저장합니다(같은 브라우저로 열었을 때 바로 받아집니다). */
  async function addStudentFile(opts) {
    const phone = phoneKey(opts.phone);
    if (!phone) { toast(L('학생 연락처가 없어 파일을 붙일 수 없습니다.', 'This student has no phone number, so files cannot be attached.'), 'err'); return false; }
    const file = opts.file || null;
    const link = String(opts.url || '').trim();
    if (!file && !link) { toast(L('파일을 고르거나 링크를 넣어 주세요.', 'Choose a file or paste a link.'), 'err'); return false; }
    if (file && file.size > FILE_MAX_BYTES) {
      toast(L(`파일은 ${fileBytesText(FILE_MAX_BYTES)} 이하만 올릴 수 있습니다. 큰 파일은 링크로 넣어 주세요.`, `Files up to ${fileBytesText(FILE_MAX_BYTES)} only. For bigger files, paste a link.`), 'err');
      return false;
    }
    if (file && !fileTypeOk(file)) {
      toast(L('허용되지 않는 형식입니다. PDF·이미지·문서(hwp·hwpx 포함)·음원만 올릴 수 있습니다.', 'Not allowed. Only PDF, images, documents (incl. hwp) and audio.'), 'err');
      return false;
    }
    const mail = { notify: !!opts.notify, email: opts.studentEmail || '', paid: !!opts.paid, studentName: opts.studentName || '', includeCoupang: !!opts.includeCoupang };
    const entry = {
      id: uid('file'),
      phone,
      enrollmentId: opts.enrollmentId || '',
      name: file ? file.name : (opts.name || L('링크 자료', 'Shared link')),
      mime: file ? (file.type || '') : '',
      size: file ? file.size : 0,
      note: String(opts.note || '').trim(),
      url: link,
      dataUrl: '',
      uploadedAt: new Date().toISOString(),
      uploadedBy: opts.uploadedBy || '',
      source: link ? 'link' : 'local',
      kind: link ? 'link' : 'file',
      emailSentAt: ''
    };
    let mailResult = null;
    let pdfCopy = '';
    if (file) {
      try { entry.dataUrl = await readAsDataUrl(file); }
      catch (err) { toast(L('파일을 읽지 못했습니다. 다시 시도해 주세요.', 'Could not read the file. Please try again.'), 'err'); return false; }
      /* 서버에 올리면 dataUrl 은 지워지므로, 판서 뷰어용 원본을 미리 이 기기에 남겨 둡니다. */
      if (isPdfFile(entry)) pdfCopy = entry.dataUrl;
    }
    if (liveOn()) {
      try {
        const payload = Object.assign({
          studentContact: phone, enrollmentId: entry.enrollmentId, name: entry.name,
          mime: entry.mime, size: entry.size, note: entry.note,
          uploadedBy: entry.uploadedBy, dataUrl: entry.dataUrl || '', url: link,
          notify: mail.notify, studentEmail: mail.email, paid: mail.paid, studentName: mail.studentName,
          includeCoupang: mail.includeCoupang,
          lang: isEn() ? 'en' : 'ko'
        }, fileAuthParams());
        const res = await livePost('uploadStudentFile', payload, { timeout: 60000 });
        if (res && res.ok && res.file) {
          if (res.file.fileId) entry.serverId = res.file.fileId;
          if (res.file.url) { entry.url = String(res.file.url); entry.source = 'server'; entry.dataUrl = ''; }
          mailResult = res.email || null;
        } else if (res && res.ok === false) {
          toast(fileErrText(res), 'err');
          return false;
        }
      } catch (err) { /* 서버에 못 올리면 브라우저 저장으로 */ }
    }
    if (mailResult && mailResult.sent) entry.emailSentAt = new Date().toISOString();
    /* 올린 PDF는 이 기기에도 기억해 둡니다 — 서버(드라이브)로 올라간 뒤에도 판서 뷰어로 바로 다시 열 수 있게. */
    if (pdfCopy) pdfIdbPut(entry, pdfCopy);
    state.files.unshift(entry);
    const saved = save();
    if (!saved && entry.dataUrl) {
      /* 저장 공간이 부족하면 큰 파일은 붙이지 않고 되돌립니다. */
      state.files = state.files.filter(f => f.id !== entry.id);
      toast(L('브라우저 저장 공간이 부족합니다. 더 작은 파일이나 링크를 써 주세요.', 'Browser storage is full. Use a smaller file or a link.'), 'err');
      return false;
    }
    if (mailResult) {
      if (mailResult.sent) toast(L(`학습자료를 올리고 ‘${mailResult.to || mail.email}’로 안내 메일을 보냈습니다.`, `Material added and emailed to ${mailResult.to || mail.email}.`), 'ok');
      else if (mailResult.reason === 'not_paid') toast(L('미결제 수강생이라 메일은 보내지 않았습니다. 입금 확인 후 다시 올려 주세요.', 'Not paid yet — no email was sent. Upload again after payment is confirmed.'), 'err');
      else if (mailResult.reason === 'no_email') toast(L('학생 이메일이 없어 메일은 보내지 않았습니다.', 'No student email on file, so no email was sent.'), 'err');
      else toast(L('자료는 올렸지만 메일 발송은 실패했습니다. 실시간 서버 권한을 확인해 주세요.', 'The material was added but the email failed. Check the live server permissions.'), 'err');
    } else if (entry.source === 'local') {
      toast(L('이 브라우저에 저장했습니다. 학생이 다른 기기로 열면 링크로 올려 주세요.', 'Saved in this browser. If the student uses another device, upload the file as a link instead.'), 'ok');
    } else {
      toast(L('학습자료를 올렸습니다. 학생이 내 수업 화면에서 바로 볼 수 있습니다.', 'Material added — the student sees it right away in My Classroom.'), 'ok');
    }
    return true;
  }

  /* 대표님 교재를 수강생에게 배정 — 원본 파일은 내보내지 않고 화면 열람만 열어 줍니다. */
  async function assignBookToStudent(e, bookId, opts) {
    const book = teachingBook(bookId);
    if (!book || !e) return false;
    const phone = phoneKey(e.student.phone);
    if (!phone) { toast(L('학생 연락처가 없어 교재를 배정할 수 없습니다.', 'This student has no phone number, so a book cannot be assigned.'), 'err'); return false; }
    const o = opts || {};
    const entry = {
      id: uid('file'), phone, enrollmentId: e.id, name: teachingTitle(book),
      mime: 'application/pdf', size: 0, note: String(o.note || '').trim(), url: '', dataUrl: '',
      uploadedAt: new Date().toISOString(), uploadedBy: o.uploadedBy || '', source: 'book', kind: 'book',
      bookId: book.id, emailSentAt: ''
    };
    let mailResult = null;
    if (liveOn()) {
      try {
        const res = await livePost('assignBook', Object.assign({
          studentContact: phone, enrollmentId: e.id, bookId: book.id, note: entry.note,
          uploadedBy: entry.uploadedBy, notify: !!o.notify, studentEmail: studentEmailOf(e),
          includeCoupang: !!o.includeCoupang || book.series === 'phonics',
          paid: isPaidEnrollment(e), studentName: e.student.name, lang: isEn() ? 'en' : 'ko'
        }, fileAuthParams()), { timeout: 45000 });
        if (res && res.ok && res.file) {
          if (res.file.fileId) entry.serverId = res.file.fileId;
          mailResult = res.email || null;
        } else if (res && res.ok === false) {
          toast(fileErrText(res), 'err');
          return false;
        }
      } catch (err) { /* 서버 미연결 → 브라우저 저장 */ }
    }
    if (mailResult && mailResult.sent) entry.emailSentAt = new Date().toISOString();
    state.files.unshift(entry);
    save();
    if (mailResult && mailResult.sent) toast(L(`‘${teachingTitle(book)}’을(를) 배정하고 안내 메일을 보냈습니다.`, `Assigned “${teachingTitle(book)}” and emailed the student.`), 'ok');
    else if (mailResult && mailResult.reason === 'not_paid') toast(L('교재를 배정했습니다. 미결제 수강생이라 메일은 보내지 않았습니다.', 'Book assigned. No email — the student has not paid yet.'), 'err');
    else toast(L('교재를 배정했습니다. 학생 ‘내 수업 → 학습자료’에서 화면으로 열람합니다.', 'Book assigned — the student reads it in My Classroom → Materials.'), 'ok');
    return true;
  }

  function removeStudentFile(id) {
    const f = (state.files || []).find(x => x.id === id);
    if (!f) return;
    state.files = state.files.filter(x => x.id !== id);
    save();
    if (liveOn() && (f.source === 'server' || f.serverId) && f.url) {
      /* 서버에는 fileId(F…)로 저장되므로 serverId 를 보내야 행과 드라이브 원본이 함께 지워집니다. */
      livePost('deleteStudentFile', Object.assign({ fileId: f.serverId || f.id, studentContact: f.phone, url: f.url }, fileAuthParams()), { timeout: 15000 }).catch(() => { });
    }
    toast(L('학습자료를 삭제했습니다.', 'File removed.'), 'ok');
  }

  /* ------------------------------------------------------------------ */
  /* 강사 개인 자료함 · 학생별 연결 (서버 teacherFiles / FileLinks, 2026-12-28) */
  /*   · 파일은 한 번만 올려 자료함에 두고, 학생에게는 연결(참조)만 합니다.    */
  /* ------------------------------------------------------------------ */
  const tfState = { loaded: false, busy: false, at: 0, library: [], students: [], error: '', admin: false };
  function tfCreds() { const c = liveCreds(); return c && c.login ? { login: c.login, pin: c.pin } : null; }
  function tfToFile(f, extra) {
    return Object.assign({
      id: f.fileId, serverId: f.fileId, fileId: f.fileId, name: f.name || 'material', mime: f.mime || '',
      size: Number(f.size || 0), url: f.url || '', dataUrl: '', note: f.note || '',
      kind: f.kind || (f.url ? 'link' : 'file'), uploadedAt: f.createdAt || '', uploadedBy: f.uploadedBy || '',
      emailSentAt: f.emailSentAt || '', teacherId: f.teacherId || '', scope: f.scope || ''
    }, extra || {});
  }
  function tfFindLib(fileId) { return (tfState.library || []).find(x => x.fileId === fileId) || null; }
  function tfFindStudent(contact) { const k = phoneKey(contact); return (tfState.students || []).find(s => phoneKey(s.contact) === k) || null; }
  function tfFileById(id) {
    const lib = tfFindLib(id);
    if (lib) return tfToFile(lib);
    for (const s of (tfState.students || [])) {
      const l = (s.links || []).find(x => x.fileId === id);
      if (l) return tfToFile(l.file || {}, { linkId: l.linkId });
      const f = (s.files || []).find(x => x.fileId === id);
      if (f) return tfToFile(f);
    }
    return null;
  }
  function tfFilesForStudent(contact) {
    const k = phoneKey(contact);
    if (!k) return [];
    const s = (tfState.students || []).find(x => phoneKey(x.contact) === k);
    if (!s) return [];
    const out = [];
    (s.links || []).forEach(l => { if (l.file) out.push(tfToFile(l.file, { linkId: l.linkId, note: l.note || l.file.note || '' })); });
    (s.files || []).forEach(f => { if (f) out.push(tfToFile(f)); });
    return out;
  }
  async function liveLoadTeacherFiles(force, quiet) {
    const cred = tfCreds();
    if (!liveOn() || !cred) { tfState.loaded = true; tfState.error = 'offline'; return null; }
    if (tfState.busy) return null;
    if (!force && tfState.loaded) return tfState;
    tfState.busy = true;
    try {
      const res = await livePost('teacherFiles', cred, { timeout: 30000 });
      if (res && res.ok) { tfState.library = res.library || []; tfState.students = res.students || []; tfState.loaded = true; tfState.at = Date.now(); tfState.error = ''; }
      else { tfState.error = (res && (res.message || res.error)) || 'error'; tfState.loaded = true; }
    } catch (err) { tfState.error = 'network'; tfState.loaded = true; }
    finally { tfState.busy = false; }
    if (!quiet && teacherTab === 'files' && session && session.role === 'teacher') renderTeacher();
    return tfState;
  }
  function tfOpenAttr(f) {
    const k = materialKindOf(f);
    return k === 'pdf' ? `data-tf-pdf="${esc(f.fileId)}"` : (k === 'image' ? `data-tf-img="${esc(f.fileId)}"` : `data-tf-link="${esc(f.fileId)}"`);
  }
  function tfIco(f) { const k = materialKindOf(f); return k === 'pdf' ? '📕' : (k === 'image' ? '🖼️' : (k === 'link' ? '🔗' : '📎')); }
  function teacherLibraryRowHTML(f) {
    const k = materialKindOf(f);
    const act = k === 'pdf' ? L('📖 판서 뷰어로 열기', 'Annotate') : (k === 'image' ? L('🖼️ 미리보기', 'Preview') : L('🔗 열기', 'Open'));
    return `<li class="file-item" data-tf-row="${esc(f.fileId)}">
      <span class="fi-ico">${tfIco(f)}</span>
      <span class="fi-main"><b>${esc(f.name || L('자료', 'Material'))}</b>
        <span class="fi-sub">${f.size ? fileBytesText(f.size) + ' · ' : ''}${fmtDate(String(f.createdAt || '').slice(0, 10))}${f.note ? ' · ' + esc(f.note) : ''}${f.linkCount ? ' · ' + L(`학생 ${f.linkCount}명 연결`, `linked to ${f.linkCount}`) : ''}</span></span>
      <button type="button" class="btn btn-primary btn-sm" ${tfOpenAttr(f)}>${act}</button>
      <button type="button" class="btn btn-line btn-sm" data-tf-assign="${esc(f.fileId)}">👥 ${L('학생에게 연결', 'Assign')}</button>
      <button type="button" class="btn btn-line btn-sm" data-tf-del="${esc(f.fileId)}">${L('삭제', 'Delete')}</button>
    </li>`;
  }
  function teacherStudentMaterialsHTML(s) {
    const links = s.links || [], legacy = s.files || [];
    const linkItems = links.map(l => {
      const f = l.file || {};
      const k = materialKindOf(f);
      return `<li class="file-item" data-tf-link-row="${esc(l.linkId)}">
        <span class="fi-ico">${tfIco(f)}</span>
        <span class="fi-main"><b>${esc(f.name || L('자료', 'Material'))}</b>
          <span class="fi-sub">${f.size ? fileBytesText(f.size) + ' · ' : ''}${l.note ? esc(l.note) + ' · ' : ''}${L('연결됨', 'Linked')}</span></span>
        <button type="button" class="btn btn-primary btn-sm" ${tfOpenAttr(f)}>${k === 'pdf' ? L('📖 판서', 'Annotate') : (k === 'image' ? L('🖼️ 보기', 'View') : L('🔗 열기', 'Open'))}</button>
        <button type="button" class="btn btn-line btn-sm" data-tf-unassign="${esc(l.linkId)}">${L('연결 해제', 'Unlink')}</button>
      </li>`;
    });
    const legacyItems = legacy.map(f => {
      const k = materialKindOf(f);
      return `<li class="file-item" data-tf-legacy="${esc(f.fileId)}">
        <span class="fi-ico">${tfIco(f)}</span>
        <span class="fi-main"><b>${esc(f.name || L('자료', 'Material'))}</b>
          <span class="fi-sub">${f.size ? fileBytesText(f.size) + ' · ' : ''}${fmtDate(String(f.createdAt || '').slice(0, 10))}${f.note ? ' · ' + esc(f.note) : ''}</span></span>
        <button type="button" class="btn btn-primary btn-sm" ${tfOpenAttr(f)}>${k === 'pdf' ? L('📖 판서', 'Annotate') : (k === 'image' ? L('🖼️ 보기', 'View') : L('🔗 열기', 'Open'))}</button>
        <button type="button" class="btn btn-line btn-sm" data-tf-del="${esc(f.fileId)}">${L('삭제', 'Delete')}</button>
      </li>`;
    });
    const rows = linkItems.concat(legacyItems);
    return `<div class="file-student" data-tf-student="${esc(s.contact)}">
      <div class="fs-head"><b>${esc(s.name || L('학생', 'Student'))}</b><span>${esc(s.contact)}${s.enrollmentId ? ' · ' + esc(s.enrollmentId) : ''}</span>
        <span class="badge badge-gray">${rows.length}${L('개', '')}</span></div>
      ${rows.length ? `<ul class="file-list">${rows.join('')}</ul>` : `<div class="file-empty">${L('연결된 자료가 없습니다.', 'No materials linked yet.')}</div>`}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
        <button type="button" class="btn btn-line btn-sm" data-tf-add-from-lib="${esc(s.contact)}">📚 ${L('내 자료에서 추가', 'Add from library')}</button>
        <button type="button" class="btn btn-line btn-sm" data-tf-direct="${esc(s.contact)}">📤 ${L('직접 업로드', 'Upload for this student')}</button>
      </div>
    </div>`;
  }
  function teacherFilesTabServer() {
    if (!tfState.loaded) return `${teacherMaterialsGuideHTML()}<div class="panel panel-pad"><div class="empty">⏳ ${L('내 수업자료를 불러오는 중입니다…', 'Loading your teaching materials…')}</div></div>`;
    if (tfState.error && tfState.error !== 'offline' && !tfState.library.length && !tfState.students.length) {
      return `${teacherMaterialsGuideHTML()}<div class="panel panel-pad"><div class="empty">⚠️ ${esc(fileErrText({ error: tfState.error }))} <button type="button" class="btn btn-line btn-sm" data-tf-reload>${L('다시 불러오기', 'Reload')}</button></div></div>`;
    }
    const lib = tfState.library || [], stu = tfState.students || [];
    return `
      ${teacherMaterialsGuideHTML()}
      <div class="panel panel-pad" id="tf-library">
        <div class="tp-sec-head">
          <div><h2>📚 ${L('내 수업자료 (자료함)', 'My teaching materials (library)')}</h2>
            <p>${L('한 번 올리면 학생마다 다시 올리지 않고 연결만 해서 나눠 쓸 수 있습니다. 파일은 2MB까지, 큰 파일은 구글 드라이브 링크로 올려 주세요. PDF·이미지·문서(hwp 포함)·음원만 가능합니다.', 'Upload once and link it to any of your students without uploading again. Files up to 2MB; bigger files as a Google Drive link. PDF, images, documents and audio only.')}</p></div>
          <span class="badge badge-mint">${lib.length}${L('개', ' items')}</span>
        </div>
        <form class="file-form" data-tf-lib-form>
          <div class="ff-row">
            <label class="ff-file"><input type="file" data-tf-file accept="${FILE_ACCEPT}" /><span>${L('파일 고르기', 'Choose file')}</span></label>
            <input type="text" data-tf-note maxlength="120" placeholder="${L('메모 (선택) 예) 유닛 1~3 발음 연습', 'Note (optional)')}" />
          </div>
          <div class="ff-row">
            <input type="url" data-tf-link-input placeholder="${L('또는 외부 링크 (드라이브·유튜브·폼 등)', 'or a link (Drive, YouTube, a form…)')}" />
            <button type="submit" class="btn btn-primary btn-sm">📤 ${L('자료함에 올리기', 'Upload')}</button>
          </div>
          <p class="ff-hint">${L(`파일은 ${fileBytesText(FILE_MAX_BYTES)}까지 · PDF·이미지·문서(hwp 포함)·음원`, `Files up to ${fileBytesText(FILE_MAX_BYTES)} · PDF, images, documents (incl. hwp), audio`)}</p>
        </form>
        ${lib.length ? `<ul class="file-list">${lib.map(teacherLibraryRowHTML).join('')}</ul>` : `<div class="file-empty">${L('아직 자료함이 비어 있습니다. 위에서 첫 자료를 올려 보세요.', 'Your library is empty. Upload your first material above.')}</div>`}
      </div>
      <div class="panel panel-pad">
        <div class="tp-sec-head">
          <div><h2>👩‍🎓 ${L('학생별 자료 연결', 'Materials by student')}</h2>
            <p>${L('담당 학생 목록입니다. [내 자료에서 추가]로 자료함의 자료를 연결하거나, 바로 올려 그 학생에게 연결할 수 있습니다. 연결 해제는 자료를 지우지 않고 학생 화면에서만 뺍니다.', 'Your students. Use [Add from library] to link an item, or upload directly for that student. Unlinking only hides it from the student — your library item stays.')}</p></div>
        </div>
        ${stu.length ? stu.map(teacherStudentMaterialsHTML).join('') : `<div class="empty">${L('아직 담당 학생이 없습니다.', 'No students assigned yet.')}</div>`}
      </div>`;
  }
  async function uploadTeacherMaterial(opts) {
    const cred = tfCreds();
    if (!liveOn() || !cred) return { ok: false, error: 'offline' };
    const file = opts.file || null, url = String(opts.url || '').trim();
    if (!file && !url) { toast(L('파일을 고르거나 링크를 넣어 주세요.', 'Choose a file or paste a link.'), 'err'); return { ok: false }; }
    if (file) {
      if (file.size > FILE_MAX_BYTES) { toast(fileErrText({ error: 'file_too_large' }), 'err'); return { ok: false }; }
      if (!fileTypeOk(file)) { toast(fileErrText({ error: 'type_not_allowed' }), 'err'); return { ok: false }; }
    }
    const payload = Object.assign({ name: file ? file.name : (opts.name || ''), mime: file ? (file.type || '') : '', size: file ? file.size : 0, note: String(opts.note || '').trim(), url, dataUrl: '' }, cred);
    if (file) { try { payload.dataUrl = await readAsDataUrl(file); } catch (e) { toast(L('파일을 읽지 못했습니다.', 'Could not read the file.'), 'err'); return { ok: false }; } }
    if (opts.contact) payload.studentContacts = [opts.contact];
    try {
      const res = await livePost('teacherUploadMaterial', payload, { timeout: 60000 });
      if (res && res.ok) return res;
      toast(fileErrText(res), 'err');
      return res || { ok: false };
    } catch (err) { toast(L('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'Could not reach the server. Please try again.'), 'err'); return { ok: false }; }
  }
  function openTfAssignModal(fileId) {
    const f = tfFindLib(fileId);
    if (!f) return;
    const stu = tfState.students || [];
    if (!stu.length) { toast(L('담당 학생이 없습니다.', 'No students assigned.'), 'err'); return; }
    const root = openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <h2>👥 ${L('학생에게 연결', 'Assign to students')}</h2>
      <p class="modal-sub">${esc(f.name || '')} — ${L('여러 명을 한 번에 고를 수 있습니다. 자료는 다시 올리지 않고 연결만 합니다.', 'Pick one or more students — no file is uploaded again.')}</p>
      <div style="display:grid;gap:8px;margin:12px 0">
        ${stu.map(s => `<label class="check-line" style="font-weight:700"><input type="checkbox" data-tf-assign-cb value="${esc(s.contact)}" /> ${esc(s.name || L('학생', 'Student'))} <span style="color:#6b7891;font-weight:600">${esc(s.contact)}</span></label>`).join('')}
      </div>
      <div class="modal-foot">
        <button class="btn btn-line" data-close>${L('취소', 'Cancel')}</button>
        <button class="btn btn-primary" id="tf-assign-go">${L('연결하기', 'Assign')}</button>
      </div>`, { center: true });
    const go = $('#tf-assign-go', root);
    if (go) go.addEventListener('click', async () => {
      const cs = $$('[data-tf-assign-cb]:checked', root).map(x => x.value);
      if (!cs.length) { toast(L('학생을 한 명 이상 골라 주세요.', 'Choose at least one student.'), 'err'); return; }
      go.disabled = true;
      try {
        const res = await livePost('teacherAssignMaterial', Object.assign({ fileId, studentContacts: cs }, tfCreds() || {}), { timeout: 30000 });
        if (res && res.ok) { closeModal(); toast(L('자료를 연결했습니다.', 'Material assigned.'), 'ok'); await liveLoadTeacherFiles(true); }
        else { toast(fileErrText(res), 'err'); go.disabled = false; }
      } catch (err) { toast(L('서버에 연결하지 못했습니다.', 'Could not reach the server.'), 'err'); go.disabled = false; }
    });
  }
  function openTfPickModal(contact) {
    const s = tfFindStudent(contact);
    if (!s) return;
    const linked = {}; (s.links || []).forEach(l => linked[l.fileId] = 1);
    const lib = (tfState.library || []).filter(f => !linked[f.fileId]);
    if (!lib.length) { toast(L('연결할 자료가 없습니다. 먼저 자료함에 올려 주세요.', 'No library items to add. Upload to your library first.'), 'err'); return; }
    const root = openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <h2>📚 ${L('내 자료에서 추가', 'Add from library')}</h2>
      <p class="modal-sub">${esc(s.name || '')} — ${L('연결할 자료를 고르세요.', 'Choose the materials to link.')}</p>
      <div style="display:grid;gap:8px;margin:12px 0">
        ${lib.map(f => `<label class="check-line" style="font-weight:700"><input type="checkbox" data-tf-pick-cb value="${esc(f.fileId)}" /> ${esc(f.name || '')} <span style="color:#6b7891;font-weight:600">${f.size ? fileBytesText(f.size) : ''}</span></label>`).join('')}
      </div>
      <div class="modal-foot">
        <button class="btn btn-line" data-close>${L('취소', 'Cancel')}</button>
        <button class="btn btn-primary" id="tf-pick-go">${L('연결하기', 'Assign')}</button>
      </div>`, { center: true });
    const go = $('#tf-pick-go', root);
    if (go) go.addEventListener('click', async () => {
      const ids = $$('[data-tf-pick-cb]:checked', root).map(x => x.value);
      if (!ids.length) { toast(L('자료를 하나 이상 골라 주세요.', 'Choose at least one material.'), 'err'); return; }
      go.disabled = true;
      try {
        let okAll = true;
        for (const fileId of ids) {
          const res = await livePost('teacherAssignMaterial', Object.assign({ fileId, studentContacts: [contact] }, tfCreds() || {}), { timeout: 30000 });
          if (!res || !res.ok) { okAll = false; toast(fileErrText(res), 'err'); break; }
        }
        if (okAll) { closeModal(); toast(L('자료를 연결했습니다.', 'Material linked.'), 'ok'); await liveLoadTeacherFiles(true); }
        else go.disabled = false;
      } catch (err) { toast(L('서버에 연결하지 못했습니다.', 'Could not reach the server.'), 'err'); go.disabled = false; }
    });
  }
  function openTfDirectModal(contact) {
    const s = tfFindStudent(contact);
    const root = openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <h2>📤 ${L('학생에게 직접 업로드', 'Upload for this student')}</h2>
      <p class="modal-sub">${esc((s && s.name) || '')} — ${L('자료함에도 함께 저장되어 다른 학생에게 연결할 수 있습니다.', 'Saved to your library too, so you can link it to other students.')}</p>
      <form class="file-form" id="tf-direct-form">
        <div class="ff-row">
          <label class="ff-file"><input type="file" id="tf-d-file" accept="${FILE_ACCEPT}" /><span>${L('파일 고르기', 'Choose file')}</span></label>
          <input type="text" id="tf-d-note" maxlength="120" placeholder="${L('메모 (선택)', 'Note (optional)')}" />
        </div>
        <div class="ff-row">
          <input type="url" id="tf-d-link" placeholder="${L('또는 외부 링크', 'or a link')}" />
          <button type="submit" class="btn btn-primary btn-sm">${L('올리기', 'Upload')}</button>
        </div>
        <p class="ff-hint">${L(`파일은 ${fileBytesText(FILE_MAX_BYTES)}까지 · PDF·이미지·문서(hwp 포함)·음원`, `Files up to ${fileBytesText(FILE_MAX_BYTES)} · PDF, images, documents (incl. hwp), audio`)}</p>
      </form>
      <div class="modal-foot"><button class="btn btn-line" data-close>${L('닫기', 'Close')}</button></div>`, { center: true });
    const form = $('#tf-direct-form', root);
    if (form) form.addEventListener('submit', async ev => {
      ev.preventDefault();
      const fi = $('#tf-d-file', form), f = fi && fi.files && fi.files[0] ? fi.files[0] : null;
      const url = ($('#tf-d-link', form) || {}).value || '', note = ($('#tf-d-note', form) || {}).value || '';
      const btn = form.querySelector('button[type=submit]');
      if (btn) btn.disabled = true;
      const res = await uploadTeacherMaterial({ file: f, url, note, contact });
      if (btn) btn.disabled = false;
      if (res && res.ok) { closeModal(); toast(L('자료를 올리고 학생에게 연결했습니다.', 'Uploaded and linked to the student.'), 'ok'); await liveLoadTeacherFiles(true); }
    });
  }
  function wireTeacherFiles(t) {
    const root = $('#view-teacher');
    if (!root) return;
    const form = $('[data-tf-lib-form]', root);
    if (form) form.addEventListener('submit', async ev => {
      ev.preventDefault();
      const fi = $('[data-tf-file]', form), f = fi && fi.files && fi.files[0] ? fi.files[0] : null;
      const url = ($('[data-tf-link-input]', form) || {}).value || '', note = ($('[data-tf-note]', form) || {}).value || '';
      const btn = form.querySelector('button[type=submit]');
      if (btn) btn.disabled = true;
      const res = await uploadTeacherMaterial({ file: f, url, note });
      if (btn) btn.disabled = false;
      if (res && res.ok) { toast(L('자료함에 올렸습니다. 학생에게 연결해 보세요.', 'Added to your library — now assign it to students.'), 'ok'); await liveLoadTeacherFiles(true); }
    });
    $$('[data-tf-reload]', root).forEach(b => b.addEventListener('click', () => liveLoadTeacherFiles(true)));
    ['data-tf-pdf', 'data-tf-img', 'data-tf-link'].forEach(attr => $$('[' + attr + ']', root).forEach(b => b.addEventListener('click', () => { const f = tfFileById(b.getAttribute(attr)); if (f) openMaterialFile(f, { role: 'teacher' }); })));
    $$('[data-tf-assign]', root).forEach(b => b.addEventListener('click', () => openTfAssignModal(b.dataset.tfAssign)));
    $$('[data-tf-add-from-lib]', root).forEach(b => b.addEventListener('click', () => openTfPickModal(b.dataset.tfAddFromLib)));
    $$('[data-tf-direct]', root).forEach(b => b.addEventListener('click', () => openTfDirectModal(b.dataset.tfDirect)));
    $$('[data-tf-unassign]', root).forEach(b => b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        const res = await livePost('teacherUnassignMaterial', Object.assign({ linkId: b.dataset.tfUnassign }, tfCreds() || {}), { timeout: 20000 });
        if (res && res.ok) { toast(L('연결을 해제했습니다. 자료함에는 그대로 남아 있습니다.', 'Unlinked. The library item stays.'), 'ok'); await liveLoadTeacherFiles(true); }
        else { toast(fileErrText(res), 'err'); b.disabled = false; }
      } catch (err) { toast(L('서버에 연결하지 못했습니다.', 'Could not reach the server.'), 'err'); b.disabled = false; }
    }));
    $$('[data-tf-del]', root).forEach(b => b.addEventListener('click', async () => {
      const id = b.dataset.tfDel, f = tfFileById(id);
      const ok = await confirmDialog({
        title: L('자료를 삭제할까요?', 'Delete this material?'),
        message: L(`<b>${esc((f && f.name) || '')}</b> 자료를 삭제하면 연결된 모든 학생의 목록에서도 사라집니다.`, `Deleting <b>${esc((f && f.name) || '')}</b> also removes it from every linked student.`),
        okText: L('삭제', 'Delete'), tone: 'danger'
      });
      if (!ok) return;
      try {
        const res = await livePost('deleteStudentFile', Object.assign({ fileId: id }, tfCreds() || {}), { timeout: 20000 });
        if (res && res.ok) { toast(L('자료를 삭제했습니다.', 'Material deleted.'), 'ok'); await liveLoadTeacherFiles(true); }
        else toast(fileErrText(res), 'err');
      } catch (err) { toast(L('서버에 연결하지 못했습니다.', 'Could not reach the server.'), 'err'); }
    }));
  }

  function fileUploadFormHTML(e) {
    const phone = phoneKey(e && e.student && e.student.phone);
    const paid = isPaidEnrollment(e);
    const email = studentEmailOf(e);
    const canMail = paid && validEmail(email);
    const ph = isPhonicsEnrollment(e);
    const noticeText = paid
      ? (validEmail(email) ? L(`‘${email}’로 안내 메일도 함께 보냅니다.`, `A note is also emailed to ${email}.`) : L('학생 이메일이 없어 메일은 보내지 않습니다. 수강생 정보에 이메일을 넣어 주세요.', 'No student email on file, so no email is sent. Add one in the student details.'))
      : L('미결제(입금 대기) 수강생입니다 — 파일은 올라가지만 안내 메일은 발송되지 않습니다.', 'This student has not paid yet — the file is added, but no email is sent.');
    return `
      <form class="file-form" data-file-form data-enroll="${esc(e ? e.id : '')}" data-phone="${esc(phone)}">
        <div class="ff-row">
          <label class="ff-file"><input type="file" data-file-input accept="${FILE_ACCEPT}" />
            <span>${L('파일 고르기', 'Choose file')}</span></label>
          <input type="text" data-file-note maxlength="120" placeholder="${L('메모 (선택) 예) 이번 주 숙제', 'Note (optional) e.g. this week’s homework')}" />
        </div>
        <div class="ff-row">
          <input type="url" data-file-link placeholder="${L('또는 링크 (구글 드라이브·유튜브 등)', 'or a link (Google Drive, YouTube…)')}" />
          <button type="submit" class="btn btn-primary btn-sm">${L('올리기', 'Upload')}</button>
        </div>
        <label class="check-line ff-notify ${canMail ? '' : 'off'}">
          <input type="checkbox" data-file-notify ${canMail ? 'checked' : 'disabled'} ${paid ? '' : 'data-unpaid="1"'} />
          <span>✉️ ${L('학생 이메일로 안내 메일 보내기', 'Email this material to the student')}</span>
        </label>
        ${coupangReady() ? `<label class="check-line ff-notify ${canMail ? '' : 'off'}">
          <input type="checkbox" data-file-coupang ${canMail && ph ? 'checked' : ''} ${canMail ? '' : 'disabled'} />
          <span>📘 ${L('와우파닉스 구매 링크도 함께 보내기', 'Include the Wow! Phonics purchase link')}</span>
        </label>` : ''}
        <p class="ff-hint">${esc(noticeText)}</p>
        <p class="ff-hint">${L('여기에 올린 자료는 학생이 ‘내 강의실’에서 내려받기·인쇄합니다. PDF는 올린 뒤 📖 판서 뷰어로 열어 수업할 수 있습니다. 자사 교재(와우파닉스·안녕, 한글!)만 화면 열람 전용입니다.', 'Students download or print what you upload here. PDFs can also be opened with the 📖 annotation viewer. Only our own textbooks stay view-only.')}</p>
        <p class="ff-hint">${L(`파일은 ${fileBytesText(FILE_MAX_BYTES)}까지 · PDF·이미지·문서·음원`, `Files up to ${fileBytesText(FILE_MAX_BYTES)} · PDF, images, documents, audio`)}</p>
      </form>`;
  }

  /* 대표님 교재에서 바로 골라 배정 — 원본 파일은 내보내지 않고 화면 열람만 열어 줍니다. */
  function bookAssignFormHTML(e) {
    const paid = isPaidEnrollment(e);
    const email = studentEmailOf(e);
    const canMail = paid && validEmail(email);
    const ph = isPhonicsEnrollment(e);
    return `
      <form class="file-form book-form" data-book-form data-enroll="${esc(e ? e.id : '')}" data-phone="${esc(phoneKey(e && e.student && e.student.phone))}">
        <div class="ff-row">
          <select data-book-pick>
            <option value="">${L('교재 고르기 (11권)', 'Choose a book (11)')}</option>
            <optgroup label="${L('와우파닉스', 'Wow! Phonics')}">
              ${TEACHING_BOOKS.filter(b => b.series === 'phonics').map(b => `<option value="${b.id}">${esc(teachingTitle(b))} — ${esc(teachingSub(b))}</option>`).join('')}
            </optgroup>
            <optgroup label="${L('안녕, 한글!', 'Annyeong, Hangeul!')}">
              ${TEACHING_BOOKS.filter(b => b.series === 'hangeul').map(b => `<option value="${b.id}">${esc(teachingTitle(b))} — ${esc(teachingSub(b))}</option>`).join('')}
            </optgroup>
          </select>
          <input type="text" data-book-note maxlength="120" placeholder="${L('메모 (선택) 예) 3과부터', 'Note (optional) e.g. from Unit 3')}" />
          <button type="submit" class="btn btn-primary btn-sm">📚 ${L('교재 배정', 'Assign')}</button>
        </div>
        <label class="check-line ff-notify ${canMail ? '' : 'off'}">
          <input type="checkbox" data-book-notify ${canMail ? 'checked' : 'disabled'} />
          <span>✉️ ${L('배정 안내 메일도 보내기', 'Email the assignment too')}</span>
        </label>
        ${coupangReady() ? `<label class="check-line ff-notify ${canMail ? '' : 'off'}">
          <input type="checkbox" data-book-coupang ${canMail && ph ? 'checked' : ''} ${canMail ? '' : 'disabled'} />
          <span>📘 ${L('와우파닉스 구매 링크도 함께 보내기', 'Include the Wow! Phonics purchase link')}</span>
        </label>` : ''}
        <p class="ff-hint">${L('배정하면 수강생 ‘내 수업 → 학습자료’에 바로 뜨고, 교재는 화면으로만 펼쳐집니다.', 'Once assigned, it appears in the student’s My Classroom → Materials and opens on screen only.')}</p>
      </form>`;
  }

  function fileListHTML(list, mode) {
    if (!list.length) {
      return `<div class="file-empty">${L('아직 올린 학습자료가 없습니다.', 'No materials uploaded yet.')}</div>`;
    }
    return `<ul class="file-list">${list.map(f => {
      const href = fileHref(f);
      const isLink = !f.dataUrl;
      const book = (f.kind === 'book' || f.bookId) ? teachingBook(f.bookId) : null;
      if (book) {
        return `<li class="file-item file-book" data-file-row="${esc(f.id)}">
          <span class="fi-ico">📚</span>
          <span class="fi-main">
            <b>${esc(teachingTitle(book))}</b>
            <span class="fi-sub">${esc(teachingSeries(book))} ${book.vol} · ${esc(teachingSub(book))} · ${fmtDate(String(f.uploadedAt || '').slice(0, 10))}${f.note ? ' · ' + esc(f.note) : ''}${f.emailSentAt ? ' · ✉️ ' + L('메일 발송', 'emailed') : ''}</span>
          </span>
          ${mode === 'student'
            ? `<button type="button" class="btn btn-primary btn-sm" data-open-tbook-student="${book.id}">${L('화면으로 보기', 'Read on screen')}</button>`
            : `<button type="button" class="btn btn-line btn-sm" data-preview-tbook="${book.id}">${L('미리보기', 'Preview')}</button>`}
          ${mode === 'student' ? '' : `<button type="button" class="btn btn-line btn-sm" data-file-del="${esc(f.id)}">${L('삭제', 'Remove')}</button>`}
        </li>`;
      }
      const pdf = isPdfFile(f);
      return `<li class="file-item${pdf ? ' file-pdf' : ''}" data-file-row="${esc(f.id)}">
        <span class="fi-ico">${pdf ? '📕' : (f.mime && f.mime.indexOf('image/') === 0 ? '🖼️' : isLink ? '🔗' : '📎')}</span>
        <span class="fi-main">
          <b>${esc(f.name || L('자료', 'Material'))}</b>
          <span class="fi-sub">${pdf ? L('PDF · 판서 뷰어로 열 수 있습니다', 'PDF · opens in the annotation viewer') + ' · ' : ''}${f.size ? fileBytesText(f.size) + ' · ' : ''}${fmtDate(String(f.uploadedAt || '').slice(0, 10))}${f.note ? ' · ' + esc(f.note) : ''}${f.uploadedBy ? ' · ' + esc(f.uploadedBy) : ''}${f.emailSentAt ? ' · ✉️ ' + L('메일 발송', 'emailed') : ''}</span>
        </span>
        ${(pdf && mode !== 'student') ? `<button type="button" class="btn btn-primary btn-sm" data-open-pdf-anno="${esc(f.id)}">📖 ${L('판서 뷰어로 열기', 'Annotate')}</button>` : ''}
        ${canDownloadMaterial(f)
          ? `<button type="button" class="btn btn-line btn-sm" data-file-dl="${esc(f.id)}">⬇ ${L('다운로드', 'Download')}</button>`
          : (href ? `<a class="btn btn-line btn-sm" href="${esc(href)}" target="_blank" rel="noopener">🔗 ${L('열기', 'Open')}</a>` : `<span class="badge badge-red">${L('링크 없음', 'No link')}</span>`)}
        ${(mode === 'student' && canDownloadMaterial(f) && href) ? `<a class="btn btn-line btn-sm" href="${esc(href)}" target="_blank" rel="noopener" title="${L('새 창에서 열고 브라우저 인쇄로 뽑으세요', 'Opens in a new window — print from the browser')}">🖨️ ${L('인쇄', 'Print')}</a>` : ''}
        ${mode === 'student' ? '' : `<button type="button" class="btn btn-line btn-sm" data-file-del="${esc(f.id)}">${L('삭제', 'Remove')}</button>`}
      </li>`;
    }).join('')}</ul>`;
  }

  /* 학습자료 폼·교재 배정·삭제·열람 버튼 연결 (강사·관리자·수강생 화면 공통) */
  function wireFilePanels(root, uploader) {
    const scope = root || document;
    $$('[data-file-form]', scope).forEach(form => {
      form.addEventListener('submit', async ev => {
        ev.preventDefault();
        const input = $('[data-file-input]', form);
        const noteEl = $('[data-file-note]', form);
        const linkEl = $('[data-file-link]', form);
        const notifyEl = $('[data-file-notify]', form);
        const coupangEl = $('[data-file-coupang]', form);
        const btn = form.querySelector('button[type=submit]');
        const file = input && input.files && input.files[0] ? input.files[0] : null;
        const e = state.enrollments.find(x => x.id === form.dataset.enroll) || null;
        if (btn) btn.disabled = true;
        const ok = await addStudentFile({
          phone: form.dataset.phone, enrollmentId: form.dataset.enroll, file,
          note: noteEl ? noteEl.value : '', url: linkEl ? linkEl.value : '', uploadedBy: uploader || '',
          notify: !!(notifyEl && notifyEl.checked), studentEmail: studentEmailOf(e),
          includeCoupang: !!(coupangEl && coupangEl.checked),
          studentName: e ? e.student.name : '', paid: isPaidEnrollment(e)
        });
        if (btn) btn.disabled = false;
        if (ok) { if (input) input.value = ''; if (noteEl) noteEl.value = ''; if (linkEl) linkEl.value = ''; router(); }
      });
    });
    /* 교재에서 바로 골라 배정 */
    $$('[data-book-form]', scope).forEach(form => {
      const cou = $('[data-book-coupang]', form);
      const pickNow = $('[data-book-pick]', form);
      /* 교재를 고를 때마다 구매 링크 체크를 파닉스/한글로 맞춥니다(강사가 직접 바꿀 수 있음). */
      if (cou && pickNow) pickNow.addEventListener('change', () => {
        cou.checked = /^tb-wp/.test(String(pickNow.value || ''));
      });
      form.addEventListener('submit', async ev => {
        ev.preventDefault();
        const pick = $('[data-book-pick]', form);
        const noteEl = $('[data-book-note]', form);
        const notifyEl = $('[data-book-notify]', form);
        const bookCoupangEl = $('[data-book-coupang]', form);
        const btn = form.querySelector('button[type=submit]');
        const e = state.enrollments.find(x => x.id === form.dataset.enroll) || null;
        if (!pick || !pick.value) { toast(L('배정할 교재를 골라 주세요.', 'Please choose a book to assign.'), 'err'); return; }
        if (!e) { toast(L('수강생을 먼저 골라 주세요.', 'Please choose a student first.'), 'err'); return; }
        if (btn) btn.disabled = true;
        const ok = await assignBookToStudent(e, pick.value, {
          note: noteEl ? noteEl.value : '', uploadedBy: uploader || '', notify: !!(notifyEl && notifyEl.checked),
          includeCoupang: !!(bookCoupangEl && bookCoupangEl.checked)
        });
        if (btn) btn.disabled = false;
        if (ok) router();
      });
    });
    $$('[data-file-del]', scope).forEach(b => b.addEventListener('click', () => {
      removeStudentFile(b.dataset.fileDel);
      router();
    }));
    /* 강사 업로드 자료(kind 'file') 바로 다운로드 — 자사 교재(kind 'book')는 버튼이 없고 호출해도 막힙니다. */
    $$('[data-file-dl]', scope).forEach(b => b.addEventListener('click', () => {
      const f = (state.files || []).find(x => x.id === b.dataset.fileDl);
      if (f) downloadMaterialFile(f, { studentCtx: session && session.role === 'student' && currentEnrollment ? currentEnrollment() : null });
    }));
    $$('[data-preview-tbook]', scope).forEach(b => b.addEventListener('click', () => {
      const book = teachingBook(b.dataset.previewTbook);
      if (book) openTeachingBook(book, { role: 'teacher' });
    }));
    /* 강사가 올린 PDF → 같은 Zoom 판서 뷰어로 */
    $$('[data-open-pdf-anno]', scope).forEach(b => b.addEventListener('click', () => {
      const f = (state.files || []).find(x => x.id === b.dataset.openPdfAnno);
      if (f) openPdfAnnotation(f, { role: 'teacher' });
    }));
    $$('[data-open-tbook-student]', scope).forEach(b => b.addEventListener('click', () => {
      const book = teachingBook(b.dataset.openTbookStudent);
      if (!book) return;
      const e = currentEnrollment ? currentEnrollment() : null;
      openTeachingBook(book, { role: 'student', name: e ? e.student.name : '' });
    }));
  }

  /* 강사 포털 📁 수업 자료 — 네 가지 용도를 한눈에 구분해 보여 줍니다. */
  function teacherMaterialsGuideHTML() {
    return `
      <div class="panel panel-pad tp-mat-guide">
        <div class="tp-sec-head">
          <div><h2>📁 ${L('수업 자료', 'Teaching materials')}</h2>
            <p>${L('수업을 준비하는 자료와 학생에게 나눠 줄 자료를 이 탭에서 한곳에 모읍니다. 아래 네 가지로 나뉩니다.', 'Everything for preparing and sharing lessons lives here, in four parts.')}</p></div>
          <span class="badge badge-mint">${L('네 가지 용도', 'Four uses')}</span>
        </div>
        <div class="tp-mat-grid">
          <div class="tp-mat-card">
            <b>💡 ${L('수업 팁', 'Teaching tips')}</b>
            <span>${L('수업 흐름·활동 아이디어·발음 포인트처럼 수업하며 참고할 메모와 자료', 'Notes and files you refer to while teaching — lesson flow, activities, sound points')}</span>
          </div>
          <div class="tp-mat-card">
            <b>📘 ${L('교재별 가이드', 'Book guides')}</b>
            <span>${L('와우파닉스 · 안녕, 한글! · 샤온 리딩 교재별 수업가이드', 'Teaching guides for Wow! Phonics, Annyeong Hangeul! and Shaon Reading')}</span>
            <button type="button" class="btn btn-line btn-sm" data-ttab-go="books">📚 ${L('수업 교재에서 보기', 'Open in Class textbooks')}</button>
          </div>
          <div class="tp-mat-card">
            <b>📝 ${L('시험지 · 폼', 'Tests & forms')}</b>
            <span>${L('레벨테스트·진도 확인 시험지, 구글 폼 — 링크로 올리면 학생이 바로 엽니다', 'Level tests, progress checks, Google Forms — upload a link and the student opens it')}</span>
          </div>
          <div class="tp-mat-card is-key">
            <b>📤 ${L('학생 배포용 수업자료', 'Material for students')}</b>
            <span>${L('아래에서 학생별로 교재·자료를 올리면 학생 ‘내 강의실 → 📎 학습자료’에서 내려받기·인쇄합니다. <b>첫 정규 수업이 확정되면 해당 교재를 반드시 올려 주세요.</b> PDF는 📖 판서 뷰어로 열어 수업합니다.', 'Upload below for a student — they download or print it in My Classroom → 📎 Materials. <b>When the first regular class is confirmed, upload that student’s textbook right away.</b> PDFs open in the 📖 annotation viewer.')}</span>
          </div>
        </div>
        ${teacherLibraryHTML()}
        ${teacherSharedGuidesHTML()}
        <p class="note-line">${L('자사 교재(와우파닉스 · 안녕, 한글!)는 📚 수업 교재에서 화면 열람 전용으로 열립니다. 강사님이 올린 PDF는 강사님 원본이라 판서·내려받기·인쇄가 모두 열려 있습니다.', 'Our own textbooks stay view-only in Class textbooks. A PDF you upload is yours, so annotating, downloading and printing are all open.')}</p>
      </div>`;
  }

  /* ================================================================== */
  /* 📚 공용 자료실 — 『샤온 리딩』 1~4단계 · 1·2단계 보충 교재 · 프리토킹 토픽 카드 */
  /*   · 강사룸(📁 수업 자료)의 강사용 목록과 홈페이지 공개 ‘학생 자료실’(#/library)이 */
  /*     같은 데이터를 씁니다.                                                    */
  /*   · PDF 는 공용 드라이브(4tutors2@gmail.com)의 인쇄용 완성본(링크 있는 사용자 보기), */
  /*     음원은 maeumtodak GitHub Pages 의 QR 웹페이지(reading/{권}/)입니다.          */
  /*   · 목록은 누구나 보고, 로그인한 수강생·강사·관리자만 실제 링크가 열립니다.       */
  /* ================================================================== */
  const driveViewHref = id => `https://drive.google.com/file/d/${id}/view`;
  const driveDownloadHref = id => `https://drive.google.com/uc?export=download&id=${id}`;
  const audioHref = vol => `https://shaonenglish.github.io/maeumtodak/reading/${vol}/`;

  const LIBRARY_LEVELS = [
    { level: 1, ko: '샤온 리딩 1단계', en: 'Shaon Reading Level 1',
      descKo: '파닉스 직후 ~ 초등 2·3학년 · 지문 35~55단어 · AR 1.0~1.6 · 권마다 12유닛',
      descEn: 'Right after phonics – Grades 2–3 · 35–55-word passages · AR 1.0–1.6 · 12 units per book' },
    { level: 2, ko: '샤온 리딩 2단계', en: 'Shaon Reading Level 2',
      descKo: '초등 3~5학년 · 지문 65~100단어 · AR 1.6~2.5 · 권마다 12유닛',
      descEn: 'Grades 3–5 · 65–100-word passages · AR 1.6–2.5 · 12 units per book' },
    { level: 3, ko: '샤온 리딩 3단계', en: 'Shaon Reading Level 3',
      descKo: '초등 고학년 ~ 중학생 · 지문 110~150단어 · AR 3.0~3.9 · 권마다 12유닛',
      descEn: 'Upper elementary – middle school · 110–150-word passages · AR 3.0–3.9 · 12 units per book' },
    { level: 4, ko: '샤온 리딩 4단계', en: 'Shaon Reading Level 4',
      descKo: '중학생 ~ 성인 · 지문 160~210단어 · AR 3.6~5.4 · 권마다 12유닛',
      descEn: 'Middle school – adult · 160–210-word passages · AR 3.6–5.4 · 12 units per book' }
  ];

  const LIBRARY_READING = [
    { id: 'sr-1-1', level: 1, vol: '1-1', title: '샤온 리딩 1-1', titleEn: 'Shaon Reading 1-1', sub: '파닉스를 읽기로', subEn: 'From phonics to reading', meta: '지문 35~45단어 · AR 1.0~1.2', metaEn: '35–45-word passages · AR 1.0–1.2', driveId: '1uTZB7Ks-du4y03jJSOCNhwnwm4CRrIC1' },
    { id: 'sr-1-2', level: 1, vol: '1-2', title: '샤온 리딩 1-2', titleEn: 'Shaon Reading 1-2', sub: '짧은 글에서 정보 찾기', subEn: 'Finding information in short texts', meta: '지문 40~50단어 · AR 1.2~1.4', metaEn: '40–50-word passages · AR 1.2–1.4', driveId: '1SsSVIt7zItkD5Tolgcs2RQx_f1z41L94' },
    { id: 'sr-1-3', level: 1, vol: '1-3', title: '샤온 리딩 1-3', titleEn: 'Shaon Reading 1-3', sub: '이유와 순서를 말한다', subEn: 'Explaining why and in what order', meta: '지문 45~55단어 · AR 1.4~1.6', metaEn: '45–55-word passages · AR 1.4–1.6', driveId: '181XlLD5w_er7-YNGryxRN2_q5thfK1Nr' },
    { id: 'sr-2-1', level: 2, vol: '2-1', title: '샤온 리딩 2-1', titleEn: 'Shaon Reading 2-1', sub: '지난 일을 읽는다', subEn: 'Reading about the past', meta: '지문 65~75단어 · AR 1.6~1.9', metaEn: '65–75-word passages · AR 1.6–1.9', driveId: '1pujPh8b5aQd82aH7hVY1fSIGn4zO6bbj' },
    { id: 'sr-2-2', level: 2, vol: '2-2', title: '샤온 리딩 2-2', titleEn: 'Shaon Reading 2-2', sub: '둘을 비교하고 이유를 붙인다', subEn: 'Comparing two things and giving reasons', meta: '지문 75~90단어 · AR 1.9~2.2', metaEn: '75–90-word passages · AR 1.9–2.2', driveId: '1fp1Bt3Vg6Z685bj6yjYS6NmZEBDh5hKI' },
    { id: 'sr-2-3', level: 2, vol: '2-3', title: '샤온 리딩 2-3', titleEn: 'Shaon Reading 2-3', sub: '짧은 문단을 스스로 정리한다', subEn: 'Summarising a short paragraph on your own', meta: '지문 85~100단어 · AR 2.2~2.5', metaEn: '85–100-word passages · AR 2.2–2.5', driveId: '1Gmmf6VNHczF5DrHZIatZn7QioK9TY1J_' },
    { id: 'sr-3-1', level: 3, vol: '3-1', title: '샤온 리딩 3-1', titleEn: 'Shaon Reading 3-1', sub: '중심 생각을 찾아 읽는다', subEn: 'Finding the main idea', meta: '지문 110~125단어 · AR 3.0~3.2', metaEn: '110–125-word passages · AR 3.0–3.2', driveId: '11y3oSaQFUWRn8S5FRI0aDv_Glmcb2AOA' },
    { id: 'sr-3-2', level: 3, vol: '3-2', title: '샤온 리딩 3-2', titleEn: 'Shaon Reading 3-2', sub: '근거를 찾아 추론한다', subEn: 'Finding evidence to infer', meta: '지문 120~135단어 · AR 3.2~3.5', metaEn: '120–135-word passages · AR 3.2–3.5', driveId: '1UTjj89U7LrUoJKLoGvDIRaDxQEni_C01' },
    { id: 'sr-3-3', level: 3, vol: '3-3', title: '샤온 리딩 3-3', titleEn: 'Shaon Reading 3-3', sub: '글쓴이의 생각을 읽는다', subEn: 'Reading the writer’s thoughts', meta: '지문 130~150단어 · AR 3.5~3.9', metaEn: '130–150-word passages · AR 3.5–3.9', driveId: '15xkXuXENFDRbp1CPXd4uAeBlJfgryXlg' },
    { id: 'sr-4-1', level: 4, vol: '4-1', title: '샤온 리딩 4-1', titleEn: 'Shaon Reading 4-1', sub: '사실과 생각을 가려 읽는다', subEn: 'Telling fact from opinion', meta: '지문 160~210단어 · AR 3.6~4.2', metaEn: '160–210-word passages · AR 3.6–4.2', driveId: '14mBiWTuYB2HeryVdk5ljKwNBWtA7WFu5' },
    { id: 'sr-4-2', level: 4, vol: '4-2', title: '샤온 리딩 4-2', titleEn: 'Shaon Reading 4-2', sub: '글의 구조를 따라가며 읽는다', subEn: 'Following the structure of a text', meta: '지문 160~210단어 · AR 4.2~4.8', metaEn: '160–210-word passages · AR 4.2–4.8', driveId: '1ZjDx1xPFQMMmBAsthwfHqPlesc99piNU' },
    { id: 'sr-4-3', level: 4, vol: '4-3', title: '샤온 리딩 4-3', titleEn: 'Shaon Reading 4-3', sub: '필자의 의도와 관점을 읽는다', subEn: 'Reading the writer’s purpose and point of view', meta: '지문 190~210단어 · AR 4.8~5.4', metaEn: '190–210-word passages · AR 4.8–5.4', driveId: '14Jxfmy0-HxzcxsetArpWv-bPdufOYYQq' }
  ];

  const LIBRARY_SUPPLEMENTS = [
    { id: 'sr-guide-12', icon: '📘', badge: { ko: '티칭 가이드', en: 'Teaching guide' }, tone: 'badge-mint',
      title: { ko: '샤온 리딩 1·2단계 60분 티칭가이드', en: 'Shaon Reading Levels 1–2 — 60-minute teaching guide' },
      desc: { ko: '6권 공통 교사용 지침서 · 60분 표준 타임라인(6단계) · 6권 × 12유닛 지도 포인트·발음·흔한 오답·확장 질문 (26쪽)',
        en: 'Teacher guide for all six books · 60-minute timeline · guidance, pronunciation and extension questions for 72 units (26 pages)' },
      pages: 26, driveId: '1_XoIHeZWOcNwsDd5_stWX55M7i_FUK20' },
    { id: 'sr-ws-1', icon: '✏️', badge: { ko: '추가 워크시트', en: 'Extra worksheets' }, tone: 'badge-blue',
      title: { ko: '샤온 리딩 1단계 추가 워크시트', en: 'Shaon Reading Level 1 — Extra worksheets' },
      desc: { ko: '1-1~1-3 · 9세트(Set A·B·C × 3권) × 30문항 — 스펠링·같은 뜻·빈칸·문장 배열·한 줄 문해력·말하기 + 정답 (25쪽)',
        en: 'Books 1-1 to 1-3 · 9 sets × 30 items — spelling, meaning, context blanks, sentence order, one-line literacy, speaking + answer key (25 pages)' },
      pages: 25, driveId: '1LqcGuzHwrgXfUq3dH-RvfvjUj9AzFyMd' },
    { id: 'sr-ws-2', icon: '✏️', badge: { ko: '추가 워크시트', en: 'Extra worksheets' }, tone: 'badge-blue',
      title: { ko: '샤온 리딩 2단계 추가 워크시트', en: 'Shaon Reading Level 2 — Extra worksheets' },
      desc: { ko: '2-1~2-3 · 9세트(Set A·B·C × 3권) × 30문항 — 스펠링·같은 뜻·빈칸·문장 배열·한 줄 문해력·말하기 + 정답 (25쪽)',
        en: 'Books 2-1 to 2-3 · 9 sets × 30 items — spelling, meaning, context blanks, sentence order, one-line literacy, speaking + answer key (25 pages)' },
      pages: 25, driveId: '1RRnN2Q4ahmwC2aSCSypyuXlfr_UT3rMt' },
    { id: 'sr-ft-1', icon: '🏁', badge: { ko: 'Final Test', en: 'Final Test' }, tone: 'badge-blue',
      title: { ko: '샤온 리딩 1단계 Final Test', en: 'Shaon Reading Level 1 — Final Test' },
      desc: { ko: '1-1~1-3 수료용 시험 · 어휘 20 · 음운/어법 10 · 새 지문 독해 24 · 한 줄 문해력 16 · 1:1 구술 30 = 100점 + TEACHER’S KEY·루브릭 (24쪽)',
        en: 'Completion tests for 1-1 to 1-3 · vocabulary 20 · phonics/grammar 10 · new-passage reading 24 · one-line literacy 16 · 1:1 oral 30 = 100 + teacher’s key and rubric (24 pages)' },
      pages: 24, driveId: '1_ZIfzWqHLHRD2-jbMpDUEpoP7J6cHlbo' },
    { id: 'sr-ft-2', icon: '🏁', badge: { ko: 'Final Test', en: 'Final Test' }, tone: 'badge-blue',
      title: { ko: '샤온 리딩 2단계 Final Test', en: 'Shaon Reading Level 2 — Final Test' },
      desc: { ko: '2-1~2-3 수료용 시험 · 어휘 20 · 음운/어법 10 · 새 지문 독해 24 · 한 줄 문해력 16 · 1:1 구술 30 = 100점 + TEACHER’S KEY·루브릭 (24쪽)',
        en: 'Completion tests for 2-1 to 2-3 · vocabulary 20 · phonics/grammar 10 · new-passage reading 24 · one-line literacy 16 · 1:1 oral 30 = 100 + teacher’s key and rubric (24 pages)' },
      pages: 24, driveId: '1aLW_GCdx9ovKuKnauW9vZMyiVMDtdSYy' }
  ];

  const LIBRARY_FREETALKING = {
    id: 'ft-topic-30', icon: '🗣️', badge: { ko: '프리토킹 50분 풀 에디션', en: 'Free talking · 50-min' }, tone: 'badge-mint',
    title: { ko: '샤온잉글리쉬 프리토킹 토픽 카드 30선 — 50분 풀 에디션', en: 'ShaOn English — 30 Free-Talking Topic Cards · 50-Minute Full Edition' },
    desc: { ko: '일상회화 10 · 여행영어 10 · 비즈니스 10 · 유닛당 2쪽 — Review 2(직전 유닛 복습 표현) · Warm-up 4 · Vocabulary 10(한글 뜻·예문) · Expressions 7(어휘와 겹치지 않는 새 표현) · Discussion 7 · Follow-up 3 · Role-Play(힌트·상황 바꾸기) · Mini Debate · Feedback · 모든 질문 한국어 번역 (65쪽)',
      en: 'Daily life 10 · Travel 10 · Work & business 10 · 2 pages per unit — Review 2 (previous unit review), Warm-up 4, Vocabulary 10 (Korean meanings), Expressions 7 (new expressions, no overlap with vocabulary), Discussion 7, Follow-up 3, Role-Play, Mini Debate, Feedback · Korean translation of every question (65 pages)' },
    pages: 65, driveId: '1M67pT7pRK0gDFbJw4qNIb3y0r1TNSe2o' };

  /* 자료실 링크를 실제로 열 수 있는 상태인가 — 로그인한 수강생·강사·관리자만. */
  function libraryAccessOK() {
    return !!(session && (session.role === 'student' || session.role === 'teacher' || session.role === 'admin'));
  }
  function libraryViewerLabel() {
    if (!session) return '';
    if (session.role === 'student') { const e = currentEnrollment(); return e && e.student ? String(e.student.name || '') : ''; }
    if (session.role === 'teacher') { const t = currentTeacher(); return t && t.name ? (isEn() ? (t.name.en || t.name.ko || '') : (t.name.ko || t.name.en || '')) : ''; }
    if (session.role === 'admin') return L('관리자', 'Admin');
    return '';
  }
  /* 비로그인 방문자가 자료를 누르면 뜨는 ‘수강생 전용’ 안내 — 실제 드라이브 링크는 열지 않습니다. */
  function openLibraryLocked(itemName) {
    openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <div class="lib-lock-modal">
        <div class="done-ico" style="background:var(--brand-soft);color:var(--brand);margin:0 auto 14px">🔒</div>
        <h2 style="text-align:center">${L('수강생 전용 자료입니다', 'For enrolled students only')}</h2>
        <p class="modal-sub" style="text-align:center">${L('무료 레벨테스트 및 수강 신청 후 이용하실 수 있습니다.', 'Please take the free level test and enrol to open this material.')}</p>
        ${itemName ? `<p class="lib-lock-item">📘 ${esc(itemName)}</p>` : ''}
        <div class="lib-lock-btns">
          <button type="button" class="btn btn-primary" data-action="leveltest">🎓 ${L('무료 레벨테스트 신청', 'Book a free level test')}</button>
          <a class="btn btn-line" href="#/apply" data-close>✍️ ${L('수강 신청', 'Enrol now')}</a>
          <button type="button" class="btn btn-line" data-action="login">🔑 ${L('이미 수강생이신가요? 로그인', 'Already enrolled? Log in')}</button>
        </div>
        <p class="note-line" style="text-align:center;margin-top:12px">${L('강사님은 강사 포털 → 📁 수업 자료에서도 같은 자료를 여실 수 있습니다.', 'Teachers can also open these materials in Teacher Portal → 📁 Teaching materials.')}</p>
      </div>`, { center: true });
  }

  /* 강사룸 📁 수업 자료 — 샤온 리딩 1~4단계 · 보충 교재 · 프리토킹 토픽 카드 (강사는 바로 열람) */
  function teacherLibraryHTML() {
    const txt = o => (isEn() ? (o.en || o.ko) : o.ko);
    const pdfBtn = id => `<a class="btn btn-primary btn-sm" href="${esc(driveViewHref(id))}" target="_blank" rel="noopener">📄 ${L('PDF 열기', 'Open PDF')}</a>`;
    const dlBtn = id => `<a class="btn btn-line btn-sm" href="${esc(driveDownloadHref(id))}" target="_blank" rel="noopener">⬇ ${L('다운로드', 'Download')}</a>`;
    const rows = LIBRARY_READING.map(v => `<li class="file-item file-pdf" data-lib-row="${v.id}">
      <span class="fi-ico">📘</span>
      <span class="fi-main"><b>${esc(isEn() ? `${v.titleEn} — ${v.subEn}` : `${v.title} — ${v.sub}`)}</b>
        <span class="fi-sub"><span class="badge badge-mint">Level ${v.level}</span> ${esc(isEn() ? v.metaEn : v.meta)} · ${L('인쇄용 PDF 74쪽', 'print PDF · 74 pages')}</span></span>
      ${pdfBtn(v.driveId)}
      <a class="btn btn-line btn-sm" href="${esc(audioHref(v.vol))}" target="_blank" rel="noopener">🎧 ${L('원어민 음성', 'Native audio')}</a>
      ${dlBtn(v.driveId)}
    </li>`).join('');
    const supps = LIBRARY_SUPPLEMENTS.concat([LIBRARY_FREETALKING]).map(s => `<li class="file-item file-pdf" data-lib-row="${s.id}">
      <span class="fi-ico">${s.icon}</span>
      <span class="fi-main"><b>${esc(txt(s.title))}</b>
        <span class="fi-sub"><span class="badge ${s.tone}">${esc(txt(s.badge))}</span> ${esc(txt(s.desc))}</span></span>
      ${pdfBtn(s.driveId)}
      ${dlBtn(s.driveId)}
    </li>`).join('');
    return `
        <div class="tp-guide-block tp-lib-block">
          <div class="tp-guide-head">
            <b>📚 ${L('샤온 리딩 시리즈 · 프리토킹 토픽 카드 (최신 교재)', 'Shaon Reading series · Free-talking topic cards (latest)')}</b>
            <span>${L('모든 강사가 함께 쓰는 최신 교재입니다. 교재 PDF는 공용 드라이브에서 열리고, 🎧 원어민 음성은 QR 음원 웹페이지로 열립니다. 학생에게는 같은 목록이 홈페이지 ‘학생 자료실’에 보입니다.', 'The latest books for every teacher. PDFs open in the shared Drive and 🎧 audio opens the QR audio page. Students see the same list in the public Student Library.')}</span>
          </div>
          <div class="tp-lib-sub"><b>📖 ${L('『샤온 리딩』 1~4단계 · 전 12권', 'Shaon Reading · Levels 1–4 · 12 books')}</b></div>
          <ul class="file-list">${rows}</ul>
          <div class="tp-lib-sub"><b>📝 ${L('1·2단계 보충 교재 · 프리토킹 토픽 카드 30선 (50분 풀 에디션)', 'Levels 1–2 supplements · 30 free-talking topic cards (50-minute edition)')}</b></div>
          <ul class="file-list">${supps}</ul>
        </div>`;
  }

  /* 홈페이지 공개 ‘학생 자료실’ (#/library) — 목록은 누구나, 열람은 로그인한 수강생·강사만. */
  function renderLibrary() {
    const view = $('#view-library');
    if (!view) return;
    const open = libraryAccessOK();
    const viewer = libraryViewerLabel();
    const txt = o => (isEn() ? (o.en || o.ko) : o.ko);

    const statusHTML = open
      ? `<div class="lib-lockbar is-open" role="note">
          <span class="lib-lockico" aria-hidden="true">🔓</span>
          <div><b>${esc(viewer ? L(`${viewer}님, 로그인 중입니다.`, `${viewer}, you are signed in.`) : L('로그인 중입니다.', 'You are signed in.'))}</b>
          <span>${L('아래 자료를 누르면 새 창에서 바로 열람·다운로드됩니다.', 'Tap a material below to open or download it in a new tab.')}</span></div>
        </div>`
      : `<div class="lib-lockbar is-locked" role="note">
          <span class="lib-lockico" aria-hidden="true">🔒</span>
          <div><b>${L('지금은 목록만 보실 수 있습니다.', 'You can browse the list only for now.')}</b>
          <span>${L('자료를 누르면 ‘수강생 전용 자료’ 안내가 뜹니다. 무료 레벨테스트와 수강 신청 후 로그인하시면 교재 PDF와 원어민 음성을 바로 이용하실 수 있습니다.', 'Tap any item and you will see the “for enrolled students” notice. After your free level test and enrolment, sign in to open the PDFs and native audio.')}</span>
          <div class="lib-lock-actions">
            <button type="button" class="btn btn-primary btn-sm" data-action="leveltest">🎓 ${L('무료 레벨테스트 신청', 'Book a free level test')}</button>
            <a class="btn btn-line btn-sm" href="#/apply">✍️ ${L('수강 신청', 'Enrol')}</a>
            <button type="button" class="btn btn-line btn-sm" data-action="login">🔑 ${L('수강생 로그인', 'Student log in')}</button>
          </div>
        </div></div>`;

    const volCard = v => {
      const title = isEn() ? `${v.titleEn} — ${v.subEn}` : `${v.title} — ${v.sub}`;
      const acts = open
        ? `<a class="btn btn-primary btn-sm" href="${esc(driveViewHref(v.driveId))}" target="_blank" rel="noopener">📄 ${L('교재 PDF', 'Textbook PDF')}</a>
           <a class="btn btn-line btn-sm" href="${esc(audioHref(v.vol))}" target="_blank" rel="noopener">🎧 ${L('원어민 음성', 'Native audio')}</a>`
        : `<button type="button" class="btn btn-primary btn-sm" data-lib-locked="1" data-lib-item="${esc(title)}">📄 ${L('교재 PDF', 'Textbook PDF')}</button>
           <button type="button" class="btn btn-line btn-sm" data-lib-locked="1" data-lib-item="${esc(title)}">🎧 ${L('원어민 음성', 'Native audio')}</button>`;
      return `<article class="lib-card${open ? '' : ' is-locked'}" data-lib-card="${v.id}"${open ? '' : ` data-lib-locked="1" data-lib-item="${esc(title)}"`}>
        <div class="lib-card-top"><span class="lib-vol">${esc(v.vol)}</span><span class="badge badge-mint">Level ${v.level}</span></div>
        <h3>${esc(isEn() ? v.titleEn : v.title)}</h3>
        <p class="lib-sub">${esc(isEn() ? v.subEn : v.sub)}</p>
        <p class="lib-meta">${esc(isEn() ? v.metaEn : v.meta)}</p>
        <div class="lib-actions">${acts}</div>
      </article>`;
    };

    const levelsHTML = LIBRARY_LEVELS.map(lv => {
      const vols = LIBRARY_READING.filter(v => v.level === lv.level);
      return `<div class="lib-level">
        <div class="lib-level-head">
          <span class="lib-level-badge">Level ${lv.level}</span>
          <div><h3>${esc(isEn() ? lv.en : lv.ko)}</h3><p>${esc(isEn() ? lv.descEn : lv.descKo)}</p></div>
        </div>
        <div class="lib-grid">${vols.map(volCard).join('')}</div>
      </div>`;
    }).join('');

    const suppRows = LIBRARY_SUPPLEMENTS.concat([LIBRARY_FREETALKING]).map(s => {
      const title = txt(s.title);
      const acts = open
        ? `<a class="btn btn-primary btn-sm" href="${esc(driveViewHref(s.driveId))}" target="_blank" rel="noopener">📄 ${L('PDF 열기', 'Open PDF')}</a>
           <a class="btn btn-line btn-sm" href="${esc(driveDownloadHref(s.driveId))}" target="_blank" rel="noopener">⬇ ${L('다운로드', 'Download')}</a>`
        : `<button type="button" class="btn btn-primary btn-sm" data-lib-locked="1" data-lib-item="${esc(title)}">📄 ${L('PDF 열기', 'Open PDF')}</button>
           <button type="button" class="btn btn-line btn-sm" data-lib-locked="1" data-lib-item="${esc(title)}">⬇ ${L('다운로드', 'Download')}</button>`;
      return `<article class="lib-row${open ? '' : ' is-locked'}" data-lib-card="${s.id}"${open ? '' : ` data-lib-locked="1" data-lib-item="${esc(title)}"`}>
        <span class="lib-row-ico" aria-hidden="true">${s.icon}</span>
        <div class="lib-row-main">
          <div class="lib-row-title"><b>${esc(title)}</b><span class="badge ${s.tone}">${esc(txt(s.badge))}</span></div>
          <p class="lib-row-desc">${esc(txt(s.desc))}</p>
        </div>
        <div class="lib-actions">${acts}</div>
      </article>`;
    }).join('');

    view.innerHTML = `
      <div class="page lib-page">
        <div class="wrap">
          <header class="lib-hero">
            <span class="eyebrow"><span class="pulse"></span>${L('STUDENT LIBRARY', 'STUDENT LIBRARY')}</span>
            <h1>📚 ${L('학생 자료실', 'Student Library')}</h1>
            <p class="lib-lead">${L('샤온잉글리쉬 수강생과 선생님이 함께 쓰는 교재와 보충 자료입니다. 자료 목록은 누구나 볼 수 있고, 교재 PDF·원어민 음성 열람은 수강생 전용입니다.', 'Books and supplements for ShaOn English students and teachers. Anyone can browse the list; the PDFs and native audio are for enrolled students.')}</p>
            <div class="lib-stats">
              <span><b>${LIBRARY_READING.length}</b> ${L('권 · 샤온 리딩 1~4단계', 'books · Shaon Reading Levels 1–4')}</span>
              <span><b>${LIBRARY_SUPPLEMENTS.length}</b> ${L('종 · 1·2단계 보충 교재', 'supplements · Levels 1–2')}</span>
              <span><b>30</b> ${L('주제 · 프리토킹 토픽 카드', 'topics · free-talking cards')}</span>
            </div>
            ${statusHTML}
          </header>

          <section class="lib-sec" id="lib-reading">
            <div class="lib-sec-head">
              <h2>📖 ${L('『샤온 리딩』 1~4단계', 'Shaon Reading · Levels 1–4')}</h2>
              <p>${L('파닉스를 끝낸 학생을 위한 1:1 수업용 리딩 시리즈 · 전 12권 · 권마다 12유닛 · 원어민 음성 QR 웹페이지 수록', 'A 1:1 reading series for students who have finished phonics · 12 books · 12 units each · native audio QR web pages included')}</p>
            </div>
            ${levelsHTML}
          </section>

          <section class="lib-sec" id="lib-supplements">
            <div class="lib-sec-head">
              <h2>📝 ${L('보충 교재 · 프리토킹 토픽 카드', 'Supplements & free-talking topic cards')}</h2>
              <p>${L('1·2단계 60분 티칭가이드 · 추가 워크시트 · Final Test 5종과 프리토킹 토픽 카드 30선 50분 풀 에디션(65쪽)입니다.', 'The Levels 1–2 60-minute teaching guide, extra worksheets and Final Tests (5 PDFs), plus the 65-page 50-minute full-edition 30-topic free-talking card pack.')}</p>
            </div>
            <div class="lib-rows">${suppRows}</div>
          </section>

          ${open ? '' : `<div class="lib-cta">
            <div>
              <b>${L('자료를 열람하고 싶으신가요?', 'Would you like to open the materials?')}</b>
              <p>${L('10~15분 무료 레벨테스트로 시작해 보세요. 수강 신청 후 로그인하면 모든 교재 PDF와 원어민 음성을 이용하실 수 있습니다.', 'Start with a free 10–15-minute level test. After enrolment and sign-in, every PDF and native audio track is available.')}</p>
            </div>
            <div class="lib-actions">
              <button type="button" class="btn btn-primary" data-action="leveltest">🎓 ${L('무료 레벨테스트 신청', 'Book a free level test')}</button>
              <a class="btn btn-line" href="#/apply">✍️ ${L('수강 신청', 'Enrol')}</a>
            </div>
          </div>`}
        </div>
      </div>`;
  }

  /* 📘 공용 수업 가이드 · 시험지 — 모든 강사가 함께 쓰는 자료.
     · 자사 교재(수업용 교재 탭)는 화면 열람 전용이지만, 이 자료들은 인쇄·배포용이라
       열람(내장 PDF.js 뷰어)과 내려받기(download)를 모두 열어 둡니다. */
  const TEACHER_SHARED_GUIDES = [
    {
      id: 'free-level-test-guide',
      icon: '🎓',
      title: { ko: '무료 레벨테스트 가이드 · 질문지 (10~15분)', en: 'Free Level Test Guide & Question Bank (10–15 min)' },
      badge: { ko: '레벨테스트', en: 'Level test' },
      badgeTone: 'badge-blue',
      desc: {
        ko: '진행 타임라인 · 6개 연령대별 질문과 체크 포인트 · 마무리 질문 4가지 · 결과지 작성 안내 (영문 3쪽)',
        en: 'Timeline · questions and check points for six age bands · four closing questions · result sheet (3 pages)'
      },
      file: 'assets/guides/free-level-test-guide.pdf?v=20261214',
      fileName: 'free-level-test-guide.pdf'
    },
    {
      id: 'annyeong-guide',
      icon: '📘',
      title: { ko: '안녕, 한글 — 수업 가이드', en: 'Annyeong Hangul — Teaching guide' },
      badge: { ko: '교재별 가이드', en: 'Book guide' },
      badgeTone: 'badge-mint',
      desc: {
        ko: '전 6권 구성, 50분 수업 흐름, 급별 지도법, 교실 영어 문장 (A4 2쪽)',
        en: 'All six levels, a 50-minute lesson flow, level-by-level guidance and classroom English (2 A4 pages)'
      },
      file: 'assets/guides/annyeong-hangul-teaching-guide.pdf',
      fileName: 'annyeong-hangul-teaching-guide.pdf'
    },
    {
      id: 'wow-phonics-test',
      icon: '📝',
      title: { ko: '와우파닉스 — 단어 시험지 (10문항)', en: 'Wow! Phonics — Word test (10 items)' },
      badge: { ko: '시험지', en: 'Test sheet' },
      badgeTone: 'badge-blue',
      desc: {
        ko: '이름·점수·10문항 칸, A4 한 장에 3매 인쇄용',
        en: 'Name, score and ten item boxes — three copies per A4 sheet'
      },
      file: 'assets/guides/wow-phonics-word-test-10.pdf',
      fileName: 'wow-phonics-word-test-10.pdf'
    },
    {
      id: 'wow-phonics-1-guide',
      icon: '📕',
      title: { ko: '와우파닉스 Book 1 — 티칭 가이드', en: 'Wow! Phonics Book 1 — Teaching guide' },
      badge: { ko: '티칭 가이드', en: 'Teaching guide' },
      badgeTone: 'badge-mint',
      desc: {
        ko: 'Aa–Zz 첫소리 · 8단원 72단어 · 30분 25차시 / 50분 13차시 진도표 (한글 7쪽 · 영문 8쪽)',
        en: 'Beginning sounds Aa–Zz · 8 units, 72 words · 25 classes at 30 min, 13 at 50 min, with pacing tables (English 8 pages · Korean 7)'
      },
      file: 'assets/guides/wow-phonics-1-teacher-guide.pdf',
      fileName: 'wow-phonics-1-teacher-guide.pdf',
      fileKo: 'assets/guides/wow-phonics-1-teacher-guide-ko.pdf',
      fileNameKo: 'wow-phonics-1-teacher-guide-ko.pdf'
    },
    {
      id: 'wow-phonics-2-guide',
      icon: '📕',
      title: { ko: '와우파닉스 Book 2 — 티칭 가이드', en: 'Wow! Phonics Book 2 — Teaching guide' },
      badge: { ko: '티칭 가이드', en: 'Teaching guide' },
      badgeTone: 'badge-mint',
      desc: {
        ko: '단모음 a·e·i·o·u, CVC 단어와 word family · 8단원 72단어 · 30분 25차시 / 50분 13차시 (한글·영문 8쪽)',
        en: 'Short vowels in CVC words and word families · 8 units, 72 words · 25 classes at 30 min, 13 at 50 min (8 pages, English and Korean)'
      },
      file: 'assets/guides/wow-phonics-2-teacher-guide.pdf',
      fileName: 'wow-phonics-2-teacher-guide.pdf',
      fileKo: 'assets/guides/wow-phonics-2-teacher-guide-ko.pdf',
      fileNameKo: 'wow-phonics-2-teacher-guide-ko.pdf'
    },
    {
      id: 'wow-phonics-3-guide',
      icon: '📕',
      title: { ko: '와우파닉스 Book 3 — 티칭 가이드', en: 'Wow! Phonics Book 3 — Teaching guide' },
      badge: { ko: '티칭 가이드', en: 'Teaching guide' },
      badgeTone: 'badge-mint',
      desc: {
        ko: '장모음 — silent e와 이중모음(ai·ay·ee·ea·oa·ow·oo·ou·oi·oy) · 8단원 72단어 · 30분 25차시 / 50분 13차시 (한글·영문 8쪽)',
        en: 'Long vowels: silent e and vowel teams (ai, ay, ee, ea, oa, ow, oo, ou, oi, oy) · 8 units, 72 words · 25 classes at 30 min, 13 at 50 min (8 pages, English and Korean)'
      },
      file: 'assets/guides/wow-phonics-3-teacher-guide.pdf',
      fileName: 'wow-phonics-3-teacher-guide.pdf',
      fileKo: 'assets/guides/wow-phonics-3-teacher-guide-ko.pdf',
      fileNameKo: 'wow-phonics-3-teacher-guide-ko.pdf'
    },
    {
      id: 'wow-phonics-4-guide',
      icon: '📕',
      title: { ko: '와우파닉스 Book 4 — 티칭 가이드', en: 'Wow! Phonics Book 4 — Teaching guide' },
      badge: { ko: '티칭 가이드', en: 'Teaching guide' },
      badgeTone: 'badge-mint',
      desc: {
        ko: 'blends(bl·cr·st…)와 digraphs(sh·ch·th·wh·ph·ng·nk·ck) · 8단원 72단어 · 30분 27차시 / 50분 14차시 (한글·영문 8쪽)',
        en: 'Blends (bl, cr, st…) and digraphs (sh, ch, th, wh, ph, ng, nk, ck) · 8 units, 72 words · 27 classes at 30 min, 14 at 50 min (8 pages, English and Korean)'
      },
      file: 'assets/guides/wow-phonics-4-teacher-guide.pdf',
      fileName: 'wow-phonics-4-teacher-guide.pdf',
      fileKo: 'assets/guides/wow-phonics-4-teacher-guide-ko.pdf',
      fileNameKo: 'wow-phonics-4-teacher-guide-ko.pdf'
    },
    {
      id: 'wow-phonics-5-guide',
      icon: '📕',
      title: { ko: '와우파닉스 Book 5 (Speed Phonics) — 티칭 가이드', en: 'Wow! Phonics Book 5 (Speed Phonics) — Teaching guide' },
      badge: { ko: '티칭 가이드', en: 'Teaching guide' },
      badgeTone: 'badge-mint',
      desc: {
        ko: 'Book 1~4 총복습 16단원 144단어 · 30분 25차시 / 50분 17차시 진도표 (한글 9쪽 · 영문 10쪽)',
        en: 'A full review of Books 1–4 · 16 units, 144 words · 25 classes at 30 min, 17 at 50 min, with pacing tables (English 10 pages · Korean 9)'
      },
      file: 'assets/guides/wow-phonics-5-teacher-guide.pdf',
      fileName: 'wow-phonics-5-teacher-guide.pdf',
      fileKo: 'assets/guides/wow-phonics-5-teacher-guide-ko.pdf',
      fileNameKo: 'wow-phonics-5-teacher-guide-ko.pdf'
    }
  ];

  function teacherSharedGuide(id) {
    return TEACHER_SHARED_GUIDES.find(g => g.id === id) || null;
  }

  function teacherSharedGuidesHTML() {
    const guideUrl = String((CFG && CFG.teachingGuide && CFG.teachingGuide.url) || '').trim();
    const txt = o => (isEn() ? (o.en || o.ko) : o.ko);
    return `
        <div class="tp-guide-block">
          <div class="tp-guide-head">
            <b>📘 ${L('공용 수업 가이드 · 시험지', 'Shared teaching guides & test sheets')}</b>
            <span>${L('모든 강사가 함께 쓰는 자료입니다. ‘열기’로 바로 펼쳐 보고, ‘다운로드’로 인쇄해 쓰세요.', 'For every teacher. Open it here, or download it to print.')}</span>
          </div>
          <ul class="file-list">
            ${TEACHER_SHARED_GUIDES.map(g => {
              const title = txt(g.title);
              const badge = txt(g.badge);
              const desc = txt(g.desc);
              if (g.pending) {
                /* 티칭 가이드 자리 — config.js teachingGuide.url 이 채워지면 그 파일이 바로 열립니다. */
                return `<li class="file-item" data-guide-row="${g.id}">
                  <span class="fi-ico">${g.icon}</span>
                  <span class="fi-main">
                    <b>${esc(title)}</b>
                    <span class="fi-sub"><span class="badge ${g.badgeTone}">${esc(badge)}</span> ${esc(desc)}</span>
                  </span>
                  ${guideUrl ? `<a class="btn btn-line btn-sm" href="${esc(guideUrl)}" target="_blank" rel="noopener">${L('열기', 'Open')}</a>` : `<span class="badge badge-gray">${L('준비 중', 'Preparing')}</span>`}
                </li>`;
              }
              /* 언어별 파일 — 영어 화면은 영문판, 한국어 화면은 한글판을 기본으로 열고
                 반대 언어판은 옆 버튼(EN / KR)으로 언제든 함께 엽니다. */
              const koPrimary = !isEn() && !!g.fileKo;
              const mainFile = koPrimary ? g.fileKo : g.file;
              const mainName = koPrimary ? (g.fileNameKo || g.fileName) : g.fileName;
              const altLang = isEn() ? 'ko' : 'en';
              const altLabel = isEn() ? 'KR' : 'EN';
              const altTitle = isEn() ? '한국어판 열기' : 'Open the English version';
              return `<li class="file-item file-pdf" data-guide-row="${g.id}">
                <span class="fi-ico">${g.icon}</span>
                <span class="fi-main">
                  <b>${esc(title)}</b>
                  <span class="fi-sub"><span class="badge ${g.badgeTone}">${esc(badge)}</span> ${esc(desc)}</span>
                </span>
                <button type="button" class="btn btn-primary btn-sm" data-open-teach-guide="${g.id}" data-guide-lang="${isEn() ? 'en' : 'ko'}">${L('열기', 'Open')}</button>
                <a class="btn btn-line btn-sm" href="${esc(mainFile)}" download="${esc(mainName)}">${L('다운로드', 'Download')}</a>
                ${g.fileKo && g.file ? `<button type="button" class="btn btn-line btn-sm btn-lang" data-open-teach-guide="${g.id}" data-guide-lang="${altLang}" title="${esc(altTitle)}" aria-label="${esc(altTitle)}">${altLabel}</button>` : ''}
              </li>`;
            }).join('')}
          </ul>
        </div>`;
  }

  /* 강사 포털 — 내 수업자료. 서버 로그인이면 자료함·학생별 연결(서버 기준), 데모·로컬이면 예전 화면. */
  function teacherFilesTab(t) {
    return (liveOn() && tfCreds()) ? teacherFilesTabServer() : teacherFilesTabLocal(t);
  }
  function teacherFilesTabLocal(t) {
    const enr = teacherEnrollments(t);
    return `
      ${teacherMaterialsGuideHTML()}
      <div class="panel panel-pad">
        <div class="tp-sec-head">
          <div><h2>📤 ${L('학생 배포용 수업자료', 'Material for students')}</h2><p>${L('학생을 골라 PDF·이미지·문서를 올리면 그 학생의 ‘내 강의실 → 📎 학습자료’에 바로 나타납니다. 결제 확인된 학생에게는 안내 메일이 함께 나갑니다. PDF에는 📖 판서 뷰어로 열기 버튼이 붙습니다. <b>첫 정규 수업이 확정되면 해당 학생의 수업 교재를 이곳에서 꼭 올려 주세요.</b>', 'Upload for a student and it appears in their My Classroom → 📎 Materials; paid students also get an email. PDFs get an Annotate button. <b>When a first regular class is confirmed, upload that student’s textbook here.</b>')}</p></div>
        </div>
        <p class="note-line">${L(`파일은 ${fileBytesText(FILE_MAX_BYTES)}까지 올릴 수 있고, 그보다 큰 파일은 구글 드라이브 링크로 넣어 주세요.`, `Files up to ${fileBytesText(FILE_MAX_BYTES)}; for anything bigger, paste a Google Drive link.`)}</p>
      </div>
      ${enr.length ? enr.map(e => `
        <div class="panel panel-pad file-student">
          <div class="fs-head">
            <b>${esc(e.student.name)}${isDemoEnrollment(e) ? ' ' + demoTag() : ''}</b>
            <span>${esc(subjectText(e))} · ${minutesOf(e)}${L('분', ' min')} · ${esc(e.student.phone)}</span>
            <span class="badge ${isPaidEnrollment(e) ? 'badge-mint' : 'badge-yellow'}">${isPaidEnrollment(e) ? L('결제 확인', 'Paid') : L('입금 대기', 'Unpaid')}</span>
          </div>
          ${fileUploadFormHTML(e)}
          ${bookAssignFormHTML(e)}
          ${fileListHTML(filesOf(e), 'teacher')}
        </div>`).join('') : `<div class="panel panel-pad"><div class="empty">${L('아직 담당 수강생이 없습니다.', 'No students assigned yet.')}</div></div>`}`;
  }

  /* 관리자 — 수강생 선택해서 학습자료 올리기 */
  function adminFilesTab() {
    const list = (state.enrollments || []).slice().sort((a, b) => String(a.student.name).localeCompare(String(b.student.name)));
    const cur = list.find(e => e.id === adminFileEnroll) || list[0] || null;
    return `
      <div class="panel panel-pad">
        <div class="tp-sec-head">
          <div><h2>📎 학습자료 · 숙제 올리기</h2><p>수강생을 골라 학습자료 파일이나 링크를 올립니다. 학생은 ‘내 수업 → 학습자료’에서 바로 내려받습니다.</p></div>
        </div>
        ${list.length ? `
          <label class="tp-month" style="display:inline-flex;gap:8px;align-items:center;margin-bottom:12px">수강생
            <select id="admin-file-enroll">${list.map(e => `<option value="${esc(e.id)}" ${cur && cur.id === e.id ? 'selected' : ''}>${esc(e.student.name)} · ${esc(subjectText(e))} · ${esc(e.student.phone)}</option>`).join('')}</select>
          </label>` : `<div class="empty">수강생이 없습니다.</div>`}
        <p class="note-line">${L(`파일은 ${fileBytesText(FILE_MAX_BYTES)}까지 · 큰 파일은 링크로`, `Files up to ${fileBytesText(FILE_MAX_BYTES)} · bigger files as links`)}</p>
      </div>
      ${cur ? `
        <div class="panel panel-pad file-student">
          <div class="fs-head"><b>${esc(cur.student.name)}</b><span>${esc(subjectText(cur))} · ${esc(cur.student.phone)}</span>
            <span class="badge ${isPaidEnrollment(cur) ? 'badge-mint' : 'badge-yellow'}">${isPaidEnrollment(cur) ? '결제 확인' : '입금 대기'}</span></div>
          ${fileUploadFormHTML(cur)}
          ${bookAssignFormHTML(cur)}
          ${fileListHTML(filesOf(cur), 'admin')}
        </div>` : ''}
      <div class="panel panel-pad">
        <h3 style="font-size:15px;margin-bottom:10px">학생별 올린 자료</h3>
        ${list.filter(e => filesOf(e).length).map(e => `
          <div class="file-student-block">
            <b>${esc(e.student.name)}</b> <span class="sub">${esc(e.student.phone)} · ${filesOf(e).length}개</span>
            ${fileListHTML(filesOf(e), 'admin')}
          </div>`).join('') || `<div class="file-empty">아직 올린 자료가 없습니다.</div>`}
      </div>`;
  }

  /* 강사 당일 취소 — ① 1회권 보강 / ② 차감 선택 → 1,000원 쿠폰 발행 + 강사 페이 차감 */
  function openTeacherCancel(bookingId) {
    const b = findBooking(bookingId);
    if (!b) return;
    const t = currentTeacher();
    const e = state.enrollments.find(x => x.id === b.enrollmentId);
    if (!t || !e) return;
    if (!isSameDayLesson(b) || b.status !== 'booked') { toast(T('cancelToday') + ' — ' + T('noData'), 'err'); return; }
    const fee = lessonFee(e);
    const base = teacherBasePay(t, minutesOf(e));
    let mode = 'makeup';

    const root = openModal(`
      <button class="modal-x" data-close>✕</button>
      <h2>${T('cancelTitle')}</h2>
      <p class="modal-sub">${T('cancelSub')}</p>
      <div class="receipt" style="margin:0 0 14px">
        <div class="sum-row"><span>${T('student')}</span><b>${esc(e.student.name)}</b></div>
        <div class="sum-row"><span>${T('time')}</span><b>${fmtDateLang(b.date)} ${fmtTimeLang(b.time)}</b></div>
        <div class="sum-row"><span>${T('baseRate')}</span><b>${money(base)}</b></div>
      </div>
      <div class="tc-options">
        <button type="button" class="tc-opt on" data-tc-mode="makeup">
          <strong>${T('optMakeup')}</strong>
          <span>${T('optMakeupDesc')}</span>
        </button>
        <button type="button" class="tc-opt" data-tc-mode="deduct">
          <strong>${T('optDeduct')}</strong>
          <span>${T('optDeductDesc')}</span>
        </button>
      </div>
      <div class="notice-box warn" style="margin:14px 0 0">
        <strong>⚠️ ${T('cancelWarnTitle')}</strong>
        <p>${T('cancelWarn')}</p>
      </div>
      <div class="modal-foot">
        <button class="btn btn-line" data-close>${T('cancelBack')}</button>
        <button class="btn btn-danger" id="tc-ok">${T('cancelConfirm')}</button>
      </div>`, { center: true });

    $$('[data-tc-mode]', root).forEach(btn => btn.addEventListener('click', () => {
      mode = btn.dataset.tcMode;
      $$('[data-tc-mode]', root).forEach(x => x.classList.toggle('on', x === btn));
    }));

    $('#tc-ok', root).addEventListener('click', () => {
      b.status = 'cancelled_teacher';
      b.teacherCancelMode = mode;
      b.teacherCancelAt = new Date().toISOString();
      if (mode === 'makeup') e.credits.used = Math.max(0, e.credits.used - 1);
      const coupon = issueCoupon(e, CFG.payroll.lateCancelCoupon, 'teacher_late_cancel',
        L('강사 당일취소 보상 1,000원 할인 쿠폰', '₩1,000 off — teacher same-day cancellation'));
      coupon.teacherId = t.id;
      coupon.bookingId = b.id;
      addSettlement({
        bookingId: b.id, enrollmentId: e.id, teacherId: t.id, date: b.date, time: b.time,
        minutes: minutesOf(e), studentName: e.student.name, subject: subjectText(e), type: 'teacher_late_cancel',
        studentRate: fee, baseRate: base, payRate: 0, teacherPay: 0,
        deduction: CFG.payroll.teacherLateCancelDeduction, couponAmount: CFG.payroll.lateCancelCoupon,
        companyShare: (mode === 'deduct' ? fee : 0) + CFG.payroll.teacherLateCancelDeduction - CFG.payroll.lateCancelCoupon,
        note: mode === 'makeup' ? '강사 당일취소 · 1회권 보강' : '강사 당일취소 · 수업권 차감'
      });
      log(`${t.name.ko} 강사 ${fmtDate(b.date)} ${fmtTime(b.time)} ${e.student.name} 님 수업 당일 취소 (${mode === 'makeup' ? '1회권 보강' : '차감'}) · 1,000원 쿠폰 발행 · 강사 페이 1,000원 공제`);
      save();
      closeModal();
      toast(T('cancelledToast'), 'ok');
      renderTeacher();
    });
  }

  /* ------------------------------------------------------------------ */
  /* 관리자                                                              */
  /* ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------ */
  /* 👩‍🏫 관리자 첫 화면 — 가입 강사 한눈에 요약 (2026-12-12 대표님 지시) */
  /*   스크롤하지 않고 최상단에서 전체·승인·대기 수와 최근 등록 강사를 봅니다. */
  /* ------------------------------------------------------------------ */
  const ADMIN_TEST_TEACHERS = { t_maria: 1, t_david: 1 };   // config.js 의 시험용 계정 — 가입 현황에서 빼 둡니다
  let adminRosterBusy = false;
  let adminRosterAt = 0;

  function adminRosterRows() {
    const server = (liveCache.admin && Array.isArray(liveCache.admin.teachers)) ? liveCache.admin.teachers : null;
    const rows = [];
    if (server) {
      server.forEach(t => rows.push({
        id: String(t.teacherId || ''), name: t.name || '', login: t.login || '',
        type: t.type || '', approved: !!t.approved, createdAt: t.createdAt || '',
        source: 'server', activeCount: Number(t.activeCount || 0),
        koreanTutor: isKoreanTutor({ id: t.teacherId, login: t.login })
      }));
    }
    /* 이 브라우저에만 있는 강사(초대코드 등록·대표강사) — 서버 명부에 있으면 서버 값을 씁니다. */
    (state.teachers || []).forEach(t => {
      if (!t) return;
      const id = String(t.id || '');
      if (ADMIN_TEST_TEACHERS[id]) return;
      const nm = (t.name && (t.name.ko || t.name.en)) || '';
      if (rows.some(r => (r.id && r.id === id) || (nm && r.name === nm))) return;
      const isLocalInvite = t.registeredVia === 'invite';
      if (server) {
        /* 서버 명부를 불러왔으면 그 명부가 기준입니다 — 초대코드로 이 브라우저에만 등록된 강사만 더합니다. */
        if (!isLocalInvite) return;
      } else if (!isLocalInvite && !isKoreanTutor(t)) {
        return;
      }
      rows.push({
        id, name: nm, login: t.login || '', type: t.type || '',
        approved: t.approved !== false, createdAt: t.createdAt || '',
        source: t.live ? 'server' : 'local', activeCount: Number(t.activeCount || 0),
        koreanTutor: isKoreanTutor({ id, login: t.login })
      });
    });
    return rows;
  }

  function adminRosterBodyHtml() {
    const rows = adminRosterRows();
    const approved = rows.filter(r => r.approved).length;
    const pending = rows.length - approved;
    const recent = rows.slice()
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
      .slice(0, 5);
    const connected = !!(liveCache.admin && Array.isArray(liveCache.admin.teachers));
    /* 이 브라우저에만 등록돼 서버 명부에는 없는 강사 수 — 대표님이 ‘등록이 안 됐다’를 바로 알 수 있게. */
    const localOnly = (state.teachers || []).filter(t => t && t.registeredVia === 'invite' && !(t.live))
      .filter(t => !rows.some(r => r.id === t.id)).length;
    const stateLine = connected
      ? ('실시간 운영 DB(구글 시트)의 강사 명부입니다.' + (localOnly ? ` 이 브라우저에만 등록된 강사 ${localOnly}명은 서버에 저장되지 않았습니다.` : ''))
      : (liveCache.adminError === 'admin_pin' || liveCache.adminError === 'admin_pin_missing'
        ? '관리자 비밀번호를 확인하지 못해 명부를 불러오지 않았습니다 — 로그아웃 후 서버에 설정된 비밀번호로 다시 들어와 주세요.'
        : (liveCache.adminError
          ? '실시간 DB에 연결하지 못했습니다 — 이 브라우저에 등록된 강사만 보입니다. (Apps Script 권한 승인 후 자동으로 채워집니다.)'
          : '실시간 DB에서 강사 명부를 불러오는 중입니다…'));
    const shortType = id => {
      const t = (CFG.teacherTypes || []).find(x => x.id === id);
      return t ? (t.short || t.name) : (id || '');
    };
    return `
      <div class="ars-head">
        <div>
          <h2>👩‍🏫 가입 강사 한눈에</h2>
          <p>${esc(stateLine)}</p>
        </div>
        <div class="ars-btns">
          <button type="button" class="btn btn-line btn-sm" data-roster-reload>🔄 새로고침</button>
          <button type="button" class="btn btn-primary btn-sm" data-roster-jump>강사 명부 바로가기 →</button>
        </div>
      </div>
      <div class="ars-kpis">
        <div class="ars-kpi"><span>전체 등록 강사</span><strong>${rows.length}<small> 명</small></strong></div>
        <div class="ars-kpi ok"><span>승인 완료</span><strong>${approved}<small> 명</small></strong></div>
        <div class="ars-kpi wait"><span>승인 대기</span><strong>${pending}<small> 명</small></strong></div>
      </div>
      <div class="ars-recent">
        <b class="ars-recent-title">최근 등록</b>
        ${recent.length
          ? `<ul>${recent.map(r => `
            <li>
              <span class="ars-name">${esc(r.name || '(이름 없음)')}</span>
              <span class="ars-meta">${esc(r.koreanTutor ? '한국어 전담 · 대표강사' : shortType(r.type))}${r.login ? ` · ID ${esc(r.login)}` : ''}</span>
              <span class="ars-date">${esc(r.createdAt ? String(r.createdAt).slice(0, 10).replace(/-/g, '.') : '—')}</span>
              <span class="badge ${r.approved ? 'badge-mint' : 'badge-yellow'}">${r.approved ? '승인' : '대기'}</span>
            </li>`).join('')}</ul>`
          : `<p class="ars-empty">아직 가입한 강사가 없습니다. ${connected ? '실시간 DB(Teachers 시트)가 비어 있습니다 — [강사 명부 바로가기]에서 등록하거나 초대코드로 등록해 주세요.' : '강사 명부와 초대코드로 강사를 등록해 주세요.'}</p>`}
      </div>`;
  }

  function adminRosterSummary() {
    return `<section class="panel admin-roster-summary" id="admin-roster-summary">
      <div id="ars-body">${adminRosterBodyHtml()}</div>
    </section>`;
  }

  function paintAdminRosterSummary() {
    const box = $('#ars-body');
    if (!box) return;
    box.innerHTML = adminRosterBodyHtml();
    wireAdminRosterSummary();
  }

  function wireAdminRosterSummary() {
    $$('[data-roster-jump]').forEach(b => b.addEventListener('click', () => {
      adminTab = 'live';
      renderAdmin();
      const roster = $('#live-roster');
      if (roster) roster.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
    $$('[data-roster-reload]').forEach(b => b.addEventListener('click', () => {
      adminRosterAt = 0;
      liveLoadAdminRoster(true);
    }));
  }

  /* 관리자 화면을 열면 강사 명부를 한 번 불러와 요약 카드를 채웁니다. */
  function liveLoadAdminRoster(force) {
    if (!liveOn() || adminRosterBusy || liveCache.admin) return;
    if (!force && adminRosterAt && Date.now() - adminRosterAt < 20000) return;
    adminRosterBusy = true;
    adminRosterAt = Date.now();
    liveLoadAdmin(false).then(() => {
      adminRosterBusy = false;
      paintAdminRosterSummary();
      if (liveCache.admin) renderAdmin();
    }).catch(() => { adminRosterBusy = false; paintAdminRosterSummary(); });
  }

  function renderAdmin() {
    const view = $('#view-admin');
    if (!session || session.role !== 'admin') { view.innerHTML = loginPrompt('admin'); return; }

    const pending = state.enrollments.filter(e => e.status === 'pending');
    const active = state.enrollments.filter(e => e.status === 'active');
    const newLt = state.levelTests.filter(l => l.status === 'new');
    const todays = state.bookings.filter(b => b.date === todayISO() && !['cancelled', 'deferred', 'cancelled_late', 'cancelled_teacher'].includes(b.status));
    const noFb = state.bookings.filter(b => b.status === 'completed' && !b.feedback);
    /* 메일 링크로 들어온 직후에는 강사 리스트만 크게 — 요약·KPI는 [다른 탭]을 누를 때 돌아옵니다. */
    const focusTeachers = adminFocus && adminTab === 'live';

    view.innerHTML = `
      <div class="admin-head">
        <div class="wrap">
          <div>
            <h1>${focusTeachers ? '새 강사 승인' : '관리자 대시보드'}</h1>
            <p>${focusTeachers ? esc(CFG.brand.ko) + ' · 강사 리스트 — 카드의 [✅ 승인]만 누르면 됩니다' : esc(CFG.business.company) + ' · ' + esc(CFG.brand.ko) + ' 운영 화면'}</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a class="btn btn-ghost-light btn-sm" href="#/home">사이트 보기</a>
            <button class="btn btn-white btn-sm" data-action="logout">로그아웃</button>
          </div>
        </div>
      </div>
      <div class="page" style="padding-top:0">
        <div class="wrap">
          ${focusTeachers ? '' : adminRosterSummary()}
          <div class="admin-tabs after-roster">
            ${adminTabBtn('payments', '💰 입금 확인', pending.length)}
            ${adminTabBtn('leveltests', '🎓 레벨테스트', newLt.length)}
            ${adminTabBtn('schedule', '📅 수업 현황')}
            ${adminTabBtn('students', '👥 수강생 · 피드백', noFb.length)}
            ${adminTabBtn('live', '🧑‍🏫 강사 등재·대기', (liveCache.admin && liveCache.admin.stats) ? liveCache.admin.stats.pending : 0)}
            ${adminTabBtn('settlements', '💳 강사 정산')}
            ${adminTabBtn('files', '📎 학습자료')}
            ${adminTabBtn('monthly', '📋 한 달 코멘트', monthCommentStudents().length)}
            ${adminTabBtn('inquiries', '💬 1:1 문의', inqCache.waiting)}
          </div>

          ${focusTeachers ? '' : `<div class="kpi-grid">
            <div class="kpi"><span>입금 대기</span><strong>${pending.length}<small> 건</small></strong></div>
            <div class="kpi"><span>수강 중</span><strong>${active.length}<small> 명</small></strong></div>
            <div class="kpi"><span>오늘 수업</span><strong>${todays.length}<small> 건</small></strong></div>
            <div class="kpi"><span>피드백 대기</span><strong>${noFb.length}<small> 건</small></strong></div>
          </div>`}

          <div id="admin-body"></div>
        </div>
      </div>`;

    $$('[data-admin-tab]').forEach(b => b.addEventListener('click', () => {
      adminFocus = false;      // 탭을 직접 고르면 평소 관리자 화면으로
      adminTab = b.dataset.adminTab;
      renderAdmin();
    }));
    wireAdminRosterSummary();
    if (session && session.role === 'admin') liveLoadAdminRoster(false);
    const body = $('#admin-body');
    if (adminTab === 'live') body.innerHTML = liveAdminTab();
    else if (adminTab === 'leveltests') body.innerHTML = adminLevelTests();
    else if (adminTab === 'schedule') body.innerHTML = adminSchedule();
    else if (adminTab === 'students') body.innerHTML = adminStudents();
    else if (adminTab === 'settlements') body.innerHTML = adminSettlements();
    else if (adminTab === 'files') body.innerHTML = adminFilesTab();
    else if (adminTab === 'monthly') body.innerHTML = adminMonthComments();
    else if (adminTab === 'inquiries') body.innerHTML = adminInquiriesTab();
    else body.innerHTML = adminPayments();

    wireAdmin();
    if (adminTab === 'files') {
      const sel = $('#admin-file-enroll');
      if (sel) sel.addEventListener('change', () => { adminFileEnroll = sel.value; renderAdmin(); });
      wireFilePanels(body, '원장님');
    }
    if (adminTab === 'monthly') { wireMonthComments(body); }
    if (adminTab === 'inquiries') { wireAdminInquiries(); if (Date.now() - inqCache.at > 15000) liveLoadInquiryAdmin(true); }
    if (adminTab === 'live') { wireInviteAdmin(); wireLiveAdmin(); liveLoadInviteCode(true); if (!liveCache.admin && !liveCache.adminError) liveLoadAdmin(true); }
  }

  function adminTabBtn(tab, label, count) {
    return `<button data-admin-tab="${tab}" class="${adminTab === tab ? 'on' : ''}">${label}${count ? `<span class="cnt">${count}</span>` : ''}</button>`;
  }

  /* ------------------------------------------------------------------ */
  /* 📋 한 달 코멘트 · 🤖 월말 리뷰 자동 생성 — 강사의 필수 수업 커멘트를    */
  /*   학생별·월별로 모아 카톡·이메일로 바로 붙여 넣을 문구로 만듭니다.      */
  /* ------------------------------------------------------------------ */
  let adminCommentMonth = '';
  let adminReviewFor = '';

  function commentMonthNow() {
    return adminCommentMonth || todayISO().slice(0, 7);
  }

  function commentsInMonth(month) {
    const m = month || commentMonthNow();
    return (state.lessonComments || [])
      .filter(c => normCommentDate(c.date).slice(0, 7) === m)
      .sort((a, b) => normCommentDate(a.date).localeCompare(normCommentDate(b.date)));
  }

  function monthCommentStudents(month) {
    const m = month || commentMonthNow();
    const map = new Map();
    commentsInMonth(m).forEach(c => {
      const key = phoneKey(c.phone || '') || String(c.enrollmentId || c.studentName || '');
      if (!map.has(key)) {
        const e = state.enrollments.find(x => x.id === c.enrollmentId)
          || state.enrollments.find(x => phoneKey(x.student.phone) === phoneKey(c.phone || ''))
          || null;
        map.set(key, { key, name: c.studentName, phone: c.phone || '', enrollment: e, comments: [] });
      }
      map.get(key).comments.push(c);
    });
    return Array.from(map.values()).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  }

  function monthReportText(row, month) {
    const e = row.enrollment;
    const t = e ? teacherOfEnrollment(e) : null;
    const teacherName = (t && teacherDisplayName(t)) || (row.comments[0] && row.comments[0].teacherName) || '';
    const [y, mm] = String(month || commentMonthNow()).split('-');
    const lines = [];
    lines.push(`[${CFG.brand.ko}] ${row.name} 님 ${Number(mm)}월 한 달 학습 리포트`);
    const meta = [];
    if (teacherName) meta.push(`담당 ${teacherName} 선생님`);
    if (e) meta.push(`${subjectText(e)} · 주 ${e.weekly}회 · ${minutesOf(e)}분`);
    if (meta.length) lines.push(`· ${meta.join(' · ')}`);
    lines.push(`· 이번 달 코멘트 ${row.comments.length}회`);
    lines.push('');
    row.comments.forEach(c => {
      const d = normCommentDate(c.date).slice(5).replace('-', '/');
      lines.push(`${d} 수업`);
      if (c.summary) {
        lines.push(`· 오늘 다룬 내용: ${c.summary}`);
        if (c.strength) lines.push(`· 잘한 점: ${c.strength}`);
        if (c.correction) lines.push(`· 보완 포인트: ${c.correction}`);
        if (c.homework) lines.push(`· 숙제·다음 방향: ${c.homework}`);
      } else {
        if (c.line1) lines.push(`· ${c.line1}`);
        if (c.line2) lines.push(`· ${c.line2}`);
      }
    });
    lines.push('');
    lines.push(nextMonthCheer(row, month));
    lines.push(`▶ ${CFG.siteUrl || 'https://shaonenglish.github.io/shaon-english/'}`);
    return lines.join('\n');
  }

  function nextMonthCheer(row, month) {
    const [y, mm] = String(month || commentMonthNow()).split('-').map(Number);
    const next = mm === 12 ? 1 : mm + 1;
    const name = row.name;
    return `${next}월에도 ${name} 님과 즐겁게 영어로 말해 봅니다. 궁금한 점은 언제든 편하게 연락 주세요. 감사합니다 ♡`;
  }

  /* 월말 리뷰 — 백엔드 monthlyReview 집계 결과(또는 로컬 코멘트)를 한글·영문 전송용 문구로 만듭니다.
     수업 횟수 · 주요 학습 내용 · 잘한 점 · 보완 포인트 · 다음 달 추천 방향 + 복붙용 카톡/이메일 문구. */
  function monthReviewTexts(r, month) {
    const mm = Number(String(month || commentMonthNow()).slice(5, 7));
    const nextMm = mm === 12 ? 1 : mm + 1;
    const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const nextMonthEn = EN_MONTHS[nextMm - 1];
    /* 강사 이름에 이미 'Teacher'가 들어 있으면(예: Teacher Hanna) 앞에 Teacher 를 또 붙이지 않는다 */
    const tName = String(r.teacher || '').trim();
    const teacherEn = !tName ? '-' : (/^teacher\b/i.test(tName) ? tName : `Teacher ${tName}`);
    const md = d => `${Number(String(d).slice(5, 7))}/${Number(String(d).slice(8, 10))}`;
    const dList = (r.dates || []).map(md).join(', ');
    const S2 = r.strengths || [], C2 = r.focus || [], N2 = r.next || [];
    const sec = (title, arr) => (arr && arr.length) ? ['', `▸ ${title}`].concat(arr.map(s => `· ${s}`)) : [];
    const link = CFG.siteUrl || 'https://shaonenglish.github.io/shaon-english/';
    const ko = [`[${CFG.brand.ko}] ${r.name} 님 ${mm}월 월말 학습 리포트`, '',
      `· 담당 ${r.teacher || '선생님'} · 수업 ${r.count}회 (${dList})`, '',
      '▸ 주요 학습 내용', ...(r.learned && r.learned.length ? r.learned : ['이번 달 수업 내용을 정리했습니다.']).map(s => `· ${s}`),
      ...sec('잘한 점', S2), ...sec('보완 포인트', C2),
      '', '▸ 다음 달 추천 방향',
      ...(N2.length ? N2 : ['이번 달에 배운 표현을 복습하며 짧은 문장으로 말해 보는 연습을 이어갑니다.']).map(s => `· ${s}`),
      '', `${nextMm}월에도 ${r.name} 님과 즐겁게 영어로 말해 봅니다. 궁금한 점은 언제든 편하게 연락 주세요. 감사합니다 ♡`, `▶ ${link}`
    ].join('\n');
    const en = [`[ShaOn English] Monthly Learning Report — ${r.name} (${month})`, '',
      `· ${teacherEn} · ${r.count} class${r.count === 1 ? '' : 'es'} (${dList})`, '',
      '▸ What we covered', ...(r.learned && r.learned.length ? r.learned : ['Monthly summary of our class.']).map(s => `· ${s}`),
      ...sec('What went well', S2), ...sec('Focus next', C2),
      '', '▸ Recommended next month',
      ...(N2.length ? N2 : ['Review this month’s expressions and keep practicing short sentences.']).map(s => `· ${s}`),
      '', `See you in ${nextMonthEn} — great work this month, ${r.name}!`, `▶ ${link}`
    ].join('\n');
    return { ko, en, subject: `[${CFG.brand.ko}] ${r.name} 님 ${mm}월 월말 학습 리포트`, subjectEn: `[ShaOn English] Monthly Learning Report — ${r.name} (${month})` };
  }

  /* 로컬(이 브라우저) 코멘트만으로도 같은 집계 구조를 만듭니다 — 서버 응답이 없을 때 폴백. */
  function reviewFromComments(rows) {
    const groups = new Map();
    (rows || []).forEach(c => {
      const pk = phoneKey(c.phone || '');
      const k = pk ? `${c.studentName}|${pk}` : String(c.bookingId || c.studentName || '');
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(c);
    });
    const uniq = arr => Array.from(new Set(arr.map(s => String(s || '').replace(/\s+/g, ' ').trim()).filter(Boolean)));
    return Array.from(groups.entries()).map(([key, list]) => {
      list.sort((a, b) => (normCommentDate(a.date) + ' ' + normCommentTime(a.classTime)).localeCompare(normCommentDate(b.date) + ' ' + normCommentTime(b.classTime)));
      const items = list.map(c => ({
        d: normCommentDate(c.date), t: normCommentTime(c.classTime),
        su: String(c.summary || c.line1 || ''), st: String(c.strength || ''),
        co: String(c.correction || c.line2 || ''), hw: String(c.homework || '')
      }));
      return {
        key, name: list[0].studentName || '', teacher: uniq(list.map(c => c.teacherName)).join(' / '),
        count: list.length, dates: list.map(c => normCommentDate(c.date)), items,
        learned: uniq(items.map(x => x.su)), strengths: uniq(items.map(x => x.st)),
        focus: uniq(items.map(x => x.co)), next: uniq(items.map(x => x.hw))
      };
    }).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  }

  function monthReviewCardsHtml(reviews, month) {
    if (!reviews.length) return `<div class="empty"><span class="empty-ico">📝</span>이 달에 쌓인 수업 커멘트가 없습니다. 강사가 수업을 마친 뒤 커멘트를 남기면 여기에 자동으로 집계됩니다.</div>`;
    return reviews.map((r, i) => {
      const tx = monthReviewTexts(r, month);
      const sec = (icon, title, arr) => `<div class="mrev-sec"><h4>${icon} ${title}</h4><ul>${(arr && arr.length ? arr : ['—']).map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>`;
      return `<div class="mrev-card" data-mrev-card="${i}">
        <div class="mrev-head">
          <div><b>${esc(r.name)}</b> <span class="badge badge-mint">수업 ${r.count}회</span>${r.teacher ? ` <span class="badge badge-gray">${esc(r.teacher)}</span>` : ''}</div>
          <span class="mrev-dates">${esc((r.dates || []).map(d => String(d).slice(5).replace('-', '/')).join(', '))}</span>
        </div>
        <div class="mrev-grid">
          ${sec('📚', '주요 학습 내용', r.learned)}
          ${sec('👍', '잘한 점', r.strengths)}
          ${sec('🔧', '보완 포인트', r.focus)}
          ${sec('➡️', '다음 달 추천 방향', r.next)}
        </div>
        <div class="mrev-copy-row">
          <span class="mrev-subj">제목: <b>${esc(tx.subject)}</b></span>
          <button type="button" class="btn btn-primary btn-sm" data-mrev-copy="ko-${i}">📋 카톡·문자 문구 복사 (한국어)</button>
          <button type="button" class="btn btn-line btn-sm" data-mrev-copy="en-${i}">📋 Email copy (English)</button>
        </div>
        <div class="mrev-texts">
          <div><h5>한국어 · 카톡/문자용</h5><pre class="month-text" id="mrev-ko-${i}">${esc(tx.ko)}</pre></div>
          <div><h5>English · Email</h5><pre class="month-text" id="mrev-en-${i}">${esc(tx.en)}</pre><p class="note-line">Subject: <b>${esc(tx.subjectEn)}</b></p></div>
        </div>
      </div>`;
    }).join('');
  }

  function adminMonthComments() {
    const month = commentMonthNow();
    const rows = monthCommentStudents(month);
    const months = [];
    for (let i = 0; i < 4; i++) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      months.push(iso(d).slice(0, 7));
    }
    if (!months.includes(month)) months.push(month);
    return `
      <div class="panel panel-pad">
        <div class="tp-sec-head">
          <div><h2>📋 한 달 코멘트</h2>
          <p>강사가 수업이 끝난 뒤 남기는 <b>수업 커멘트(필수)</b>가 학생별·월별로 모입니다. 월 1회 이 화면에서 확인하고 <b>[복사]</b>로 카톡 개별톡에 그대로 붙여 넣으세요.</p></div>
          <label class="tp-month" style="display:inline-flex;gap:8px;align-items:center">월
            <select id="mc-month">${months.map(m => `<option value="${m}" ${m === month ? 'selected' : ''}>${m.slice(0, 4)}년 ${Number(m.slice(5))}월</option>`).join('')}</select>
          </label>
        </div>
        <p class="note-line">${L('강사 포털에서 [수업 종료]·[수업 커멘트 작성 (필수)]을 누르면 커멘트를 쓰기 전에는 수업을 완료 처리할 수 없습니다. 커멘트가 없으면 강사에게 알려 주세요.', 'In the teacher portal, [End class] opens the mandatory class comment — the class cannot be completed without it. If a comment is missing, please remind the teacher.')}</p>
      </div>
      <div class="panel panel-pad mrev-panel" id="mrev-panel">
        <div class="tp-sec-head">
          <div>
            <h2>🤖 월말 리뷰 자동 생성</h2>
            <p>이 달의 수업 커멘트를 학생별로 날짜순 자동 집계해 <b>수업 횟수 · 주요 학습 내용 · 잘한 점 · 보완 포인트 · 다음 달 추천 방향</b>과 복붙용 문구(한국어 카톡 / English email)를 만듭니다.</p>
          </div>
          <span class="badge badge-blue">${rows.length}명</span>
        </div>
        <div class="mrev-controls">
          <label>학생
            <select id="mrev-student">
              <option value="">전체 학생</option>
              ${rows.map(r => `<option value="${esc(r.name)}" ${adminReviewFor === r.name ? 'selected' : ''}>${esc(r.name)} (${r.comments.length}회)</option>`).join('')}
            </select>
          </label>
          <button type="button" class="btn btn-primary" id="mrev-run">🤖 월말 리뷰 자동 생성</button>
        </div>
        <div id="mrev-out" class="mrev-out"></div>
      </div>
      ${rows.length ? rows.map((row, i) => `
        <div class="panel panel-pad month-card" data-month-row="${i}">
          <div class="month-head">
            <div>
              <b>${esc(row.name)}</b>${isDemoCommentRow(row) ? ' ' + demoTag() : ''}
              <span>${esc(row.phone)}${row.enrollment ? ` · ${esc(subjectText(row.enrollment))} · 담당 ${esc(teacherDisplayName(teacherOfEnrollment(row.enrollment)))}` : ''} · 코멘트 ${row.comments.length}회</span>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-copy-month="${i}">📋 복사</button>
          </div>
          <pre class="month-text" data-month-text="${i}">${esc(monthReportText(row, month))}</pre>
        </div>`).join('') : `<div class="panel empty"><span class="empty-ico">📝</span>이 달에 쌓인 수업 커멘트가 없습니다. 강사가 수업을 마치면 이곳에 모입니다.</div>`}
      <div class="panel panel-pad">
        <h3 style="font-size:15px;margin-bottom:8px">보내기 전에</h3>
        <ul class="pay-steps">
          <li><i>1</i><span>학생 이름·담당 선생님·수업 횟수를 한 번만 확인하세요.</span></li>
          <li><i>2</i><span>[복사]를 누르고 카톡 개별톡(또는 문자)에 붙여 넣으면 그대로 전송됩니다.</span></li>
          <li><i>3</i><span>다음 달 문구의 인사말은 자동으로 바뀌어 들어갑니다.</span></li>
        </ul>
      </div>`;
  }

  function wireMonthComments(root) {
    const sel = $('#mc-month', root || document);
    if (sel) sel.addEventListener('change', () => { adminCommentMonth = sel.value; adminReviewFor = ''; renderAdmin(); });
    $$('[data-copy-month]', root || document).forEach(btn => btn.addEventListener('click', async () => {
      const idx = btn.dataset.copyMonth;
      const pre = $(`[data-month-text="${idx}"]`, root || document);
      const text = pre ? pre.textContent : '';
      const ok = await copyText(text);
      toast(ok ? '한 달 코멘트를 복사했습니다. 카톡 개별톡에 붙여 넣으세요.' : '복사하지 못했습니다. 문구를 길게 눌러 복사해 주세요.', ok ? 'ok' : 'err');
    }));
    /* 🤖 월말 리뷰 자동 생성 — 학생·월 선택 시 누적 커멘트로 즉시 리포트 생성 */
    const runBtn = $('#mrev-run', root || document);
    const outBox = $('#mrev-out', root || document);
    if (runBtn && outBox) {
      runBtn.addEventListener('click', async () => {
        const month = commentMonthNow();
        const stuSel = $('#mrev-student', root || document);
        const student = stuSel ? stuSel.value : '';
        adminReviewFor = student;
        runBtn.disabled = true;
        outBox.innerHTML = `<p class="note-line">⏳ 이 달의 수업 커멘트를 모아 월말 리뷰를 만들고 있습니다…</p>`;
        let reviews = null;
        if (liveOn() && adminPinNow()) {
          try {
            const res = await liveCall('monthlyReview', { adminPin: adminPinNow(), month: month, student: student }, { timeout: 25000 });
            if (res && res.ok && Array.isArray(res.reviews)) reviews = res.reviews;
          } catch (err) { reviews = null; }
        }
        if (!reviews) reviews = reviewFromComments(commentsInMonth(month).filter(c => !student || c.studentName === student));
        outBox.innerHTML = monthReviewCardsHtml(reviews, month);
        $$('[data-mrev-copy]', outBox).forEach(btn => btn.addEventListener('click', async () => {
          const pre = $('#' + btn.dataset.mrevCopy, outBox);
          const text = pre ? pre.textContent : '';
          const ok = await copyText(text);
          toast(ok ? '월말 리뷰 문구를 복사했습니다. 카톡·메일에 그대로 붙여 넣으세요.' : '복사하지 못했습니다. 문구를 길게 눌러 복사해 주세요.', ok ? 'ok' : 'err');
        }));
        runBtn.disabled = false;
      });
    }
    /* 실시간 서버에 쌓인 코멘트도 함께 받아 옵니다(새 칸 summary·strength·correction·homework·classTime 포함). */
    if (liveOn() && !liveCache.monthBusy) {
      const month = commentMonthNow();
      const beforeMap = new Map((state.lessonComments || []).filter(c => c.serverId).map(c => [c.serverId, JSON.stringify(c)]));
      liveCache.monthBusy = true;
      livePost('monthComments', { adminPin: adminPinNow(), month: month }, { timeout: 20000 }).then(res => {
        liveCache.monthBusy = false;
        if (!res || !res.ok || !Array.isArray(res.comments)) return;
        let added = 0;
        res.comments.forEach(c => {
          const rec = cacheServerComment(c);
          if (rec && beforeMap.get(c.commentId) !== JSON.stringify(rec)) added++;
        });
        if (added) { save(); renderAdmin(); }
      }).catch(() => { liveCache.monthBusy = false; });
    }
  }

  function adminPayments() {
    const pending = state.enrollments.filter(e => e.status === 'pending')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (!pending.length) return `<div class="panel empty"><span class="empty-ico">✅</span>입금 대기 중인 신청이 없습니다.</div>`;
    return `
      <div class="panel">
        <div class="panel-head"><div><h2>계좌이체 신청 · 입금 확인</h2><p>신청자가 낸 희망 시간 1·2·3순위 중에서 확정할 시간을 고르고 ‘입금 확인 · 수업권 부여’를 누르면 그 시간으로 고정 수업이 잡힙니다.</p></div></div>
        <div class="panel-pad" style="display:grid;gap:14px;padding-top:16px">
          ${pending.map(e => {
            const prefs = prefRows(e.prefs);
            const tch = teacherOfEnrollment(e);
            return `
            <div class="apply-review">
              <div class="ar-head">
                <div>
                  <strong style="font-size:15.5px">${esc(e.student.name)}${isDemoEnrollment(e) ? ' ' + demoTag() : ''}</strong>
                  <span class="sub" style="display:block;font-size:12px;color:var(--muted);margin-top:2px">${fmtDate(dateOfIso(e.createdAt))} 접수 · ${esc(e.code)} · ${esc(e.student.phone)}${e.student.email ? ` · ${esc(e.student.email)}` : ''} · ${esc(e.student.age || '-')}</span>
                </div>
                <span class="badge badge-yellow">입금 대기</span>
              </div>
              <div class="ar-meta">
                <span>분야 <b>${esc(subjectText(e))}</b></span>
                <span>강사 <b>${esc(teacherName(e))}</b></span>
                <span>수업 <b>${minutesOf(e)}분 · 주 ${e.weekly}회 · ${e.months}개월 (${creditsFor(e.weekly, e.months)}회)</b></span>
                <span>입금자명 <b>${esc(e.student.payerName || e.student.name)}</b></span>
                <span>금액 <b>${won(e.totalPrice)}</b></span>
              </div>
              <div class="ar-prefs">
                <span class="ar-label">희망 시간</span>
                ${prefs.length ? prefs.map(p => {
                  const conflict = fixedConflictAt(p.weekday, p.time, minutesOf(e), e.id);
                  const offAvail = tch && !teacherFreeForWeekday(tch, p.weekday, p.time, minutesOf(e));
                  return `<label class="pref-pick">
                    <input type="radio" name="pref-${e.id}" value="${p.rank - 1}" ${p.rank === 1 ? 'checked' : ''} />
                    <span><b>${p.rank}순위</b> ${prefLabel(p)}</span>
                    ${conflict ? '<span class="badge badge-red">겹침</span>' : ''}
                    ${offAvail ? '<span class="badge badge-yellow">강사 불가</span>' : ''}
                  </label>`;
                }).join('') : '<span class="badge badge-red">희망 시간 없음 — 수강생에게 확인 필요</span>'}
              </div>
              <div class="ar-foot">
                <button class="btn btn-primary" data-approve="${e.id}" ${prefs.length ? '' : 'disabled'}>입금 확인 · 수업권 부여</button>
                <button class="btn btn-line" data-copy-member-note="${e.id}">📋 학생 필독 안내문 복사</button>
                <button class="btn btn-line" data-copy-text="${esc(e.student.phone)}">📋 전화번호 복사</button>
                ${e.student.email ? `<button class="btn btn-line" data-copy-text="${esc(e.student.email)}">📋 이메일 복사</button>` : `<button class="btn btn-line" disabled title="${L('수강생 정보에 이메일을 넣어 주세요.', 'Add an email in the student details.')}">이메일 없음</button>`}
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  function focusText(l) {
    return (l.focus === '기타' && l.focusCustom) ? `기타 · ${l.focusCustom}` : (l.focus || '-');
  }

  /* 수업 대상(학습자) 정보 — 2026-12-26 대표님 지시로 무료 레벨테스트 신청서에 추가.
     learnerSame: 'Y' 신청자 본인(기본) / 'N' 자녀·가족 수업 / 빈 값(예전 신청) → 본인.
     칸이 모두 비어 있는 예전 신청은 has:false → 화면에 아무것도 그리지 않습니다. */
  const LT_REL_OPTS = [
    { v: '자녀', ko: '자녀', en: 'Child' }, { v: '배우자', ko: '배우자', en: 'Spouse' },
    { v: '부모님', ko: '부모님', en: 'Parent' }, { v: '기타', ko: '기타', en: 'Other' }
  ];
  function ltLearnerInfo(l) {
    const flag = String(l.learnerSame == null ? '' : l.learnerSame).toUpperCase();
    const same = !(flag === 'N' || flag === '0' || flag === 'FALSE' || flag === 'FAMILY');
    const age = String(l.learnerAge || '').trim();
    const name = String(l.learnerName || '').trim();
    const rel = String(l.learnerRelation || '').trim();
    return { same, age, name, rel, has: !!(String(l.learnerSame || '').trim() || age || name || rel) };
  }
  /* 나이·학년 영문 변환 — 강사 포털 전용(2026-12-31 대표님 지시: 강사에게는 영어로).
     초등5 → 5th grade (Elem) · 중2 → 8th grade (Middle) · 고1 → 10th grade (High)
     성인 → Adult · 18세 → 18 yrs old · 유치원 → Preschool. 영문은 그대로 둡니다. */
  function formatAgeForTeacher(raw) {
    const s = String(raw == null ? '' : raw).trim();
    if (!s) return '';
    const o = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
    return s.replace(/(?:만\s*)?(\d{1,2})\s*[세살]/g, '$1 yrs old')
      .replace(/중\s*[·,/]?\s*고등?|중고등/g, 'Middle & High')
      .replace(/([초중고])(?:등(?:학교)?|학교)?\s*([1-6])?(?:\s*학년?)?/g, (m, a, n) => {
        const i = '초중고'.indexOf(a);
        return n ? o(Number(n) + [0, 6, 9][i]) + ' grade (' + ['Elem', 'Middle', 'High'][i] + ')' : ['Elementary', 'Middle school', 'High school'][i];
      })
      .replace(/유치원|유아/g, 'Preschool')
      .replace(/성인/g, 'Adult').replace(/\s+/g, ' ').trim();
  }
  function ltLearnerLabel(l, en, omitAge) {
    const o = ltLearnerInfo(l);
    if (!o.has) return '';
    const age = o.age ? (en ? formatAgeForTeacher(o.age) : o.age) : '';
    const showAge = age && !omitAge;
    if (o.same) return en ? ('Applicant (self)' + (showAge ? ' · ' + age : '')) : ('본인' + (showAge ? ' (' + age + ')' : ''));
    const relEn = { '자녀': 'Child', '배우자': 'Spouse', '부모님': 'Parent', '기타': 'Other' };
    if (en) return (relEn[o.rel] || o.rel || 'Family') + (o.name ? ' — ' + o.name : '') + (showAge ? ' (' + age + ')' : '');
    return (o.rel || '가족') + (o.name ? ': ' + o.name : '') + (showAge ? ' (' + age + ')' : '');
  }
  function ltLearnerTag(l) {
    const txt = ltLearnerLabel(l, isEn());
    return txt ? `<span class="lt-learn-tag" title="${esc(L('수업 대상(학습자)', 'Who takes the class'))}">👤 ${esc(txt)}</span>` : '';
  }

  function adminLevelTests() {
    const list = [...state.levelTests].sort((a, b) => (a.status === 'new' ? -1 : 1) - (b.status === 'new' ? -1 : 1));
    if (!list.length) return `<div class="panel empty"><span class="empty-ico">🎓</span>레벨테스트 신청이 없습니다.</div>`;
    const badge = s => s === 'new' ? '<span class="badge badge-coral">신규</span>'
      : s === 'contacted' ? '<span class="badge badge-blue">연락 완료</span>'
        : s === 'confirmed' ? '<span class="badge badge-mint">시간 확정</span>'
          : '<span class="badge badge-mint">상담 완료</span>';
    return `
      <div class="panel">
        <div class="panel-head"><div><h2>무료 레벨테스트(데모수업) 접수</h2><p>신청자가 낸 1·2·3순위 중에서 데모수업 시간을 골라 확정해 주세요. 확정한 시간은 문자로 신청자에게 안내해 주세요.</p></div></div>
        <div class="panel-pad lt-grid" id="lt-grid">
          ${list.map(l => {
            const prefs = (l.prefs || []).map((p, i) => ({ ...p, rank: i + 1 }));
            const isOn = p => l.confirmed && l.confirmed.date === p.date && l.confirmed.time === p.time;
            return `
            <div class="lt-card">
              <div class="lt-head">
                <strong style="font-size:15px">${esc(l.name)}${isDemoLevelTest(l) ? ' ' + demoTag() : ''} <span style="font-size:12.5px;color:var(--muted);font-weight:600">${esc(l.age)}</span> ${ltLearnerTag(l)}</strong>
                ${badge(l.status)}
              </div>
              <div class="lt-meta">
                <span>📞 ${esc(l.phone)}</span>
                <button type="button" class="btn btn-line btn-sm" data-copy-text="${esc(l.phone)}" title="${L('전화번호 복사', 'Copy phone')}">📋</button>
                <span>✉️ ${esc(l.email || L('이메일 없음', 'no email'))}</span>
                ${l.email ? `<button type="button" class="btn btn-line btn-sm" data-copy-text="${esc(l.email)}" title="${L('이메일 복사', 'Copy email')}">📋</button>` : ''}
                <span>🎯 ${esc(focusText(l))}</span>
                <span>👩‍🏫 ${esc(teacherOf(l.teacherType || CFG.defaultTeacherType).name)}</span>
              </div>
              ${(l.prefStart || (l.prefDays || []).length || l.prefTime || (l.confirmedDays || []).length || l.confirmedTime) ? `<div class="lt-sched">
                ${((l.prefDays || []).length || l.prefTime) ? `<span>📅 희망 정규 수업: <b>${regularWhen(l.prefDays, l.prefTime)}</b>${l.prefWeekly ? ` · 주 ${l.prefWeekly}회` : ''}${l.prefMinutes ? ` · ${l.prefMinutes}분` : ''}</span>` : ''}
                ${l.prefStart ? `<span>🚀 희망 수업 시작일: <b>${fmtDate(l.prefStart)}</b></span>` : ''}
                ${((l.confirmedDays || []).length || l.confirmedTime) ? `<span>✅ 확정 희망 시간: <b>${regularWhen(l.confirmedDays, l.confirmedTime)}</b></span>` : ''}
              </div>` : ''}
              <div class="lt-prefs">
                <span class="ar-label">가능 시간</span>
                ${prefs.length ? prefs.map((p, i) => `
                  <div class="pref-pick ${isOn(p) ? 'on' : ''}">
                    <span><b>${p.rank}순위</b> ${fmtDate(p.date)} ${fmtTime(p.time)}</span>
                    <button class="btn ${isOn(p) ? 'btn-primary' : 'btn-line'} btn-sm" data-lt-confirm="${l.id}" data-idx="${i}">${isOn(p) ? '확정됨' : '이 시간으로 확정'}</button>
                  </div>`).join('') : '<span class="badge badge-red">가능 시간 없음</span>'}
              </div>
              ${l.confirmed ? `<div class="lt-note">✅ 데모수업 확정 — ${fmtDate(l.confirmed.date)} ${fmtTime(l.confirmed.time)}</div>` : ''}
              ${l.note ? `<div class="lt-note">${esc(l.note)}</div>` : ''}
              <div class="field" style="gap:4px">
                <label style="font-size:12px">관리 메모</label>
                <input type="text" id="lt-note-${l.id}" value="${esc(l.adminNote || '')}" placeholder="예) 12/3 18시 통화 완료" />
              </div>
              <div class="lt-actions">
                <button class="btn btn-line btn-sm" data-lt-note="${l.id}">메모 저장</button>
                ${l.status !== 'contacted' ? `<button class="btn btn-line btn-sm" data-lt-status="${l.id}" data-value="contacted">연락 완료</button>` : ''}
                ${l.status !== 'done' ? `<button class="btn btn-line btn-sm" data-lt-status="${l.id}" data-value="done">상담 완료</button>` : ''}
                <a class="btn btn-ghost btn-sm" href="tel:${esc(l.phone.replace(/[^0-9]/g, ''))}">전화</a>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  function adminSchedule() {
    const dates = [];
    for (let i = -3; i <= 14; i++) dates.push(iso(addDays(new Date(), i)));
    // (수업 현황: 지난 3일 ~ 앞으로 14일)
    const byDate = {};
    state.bookings.forEach(b => {
      if (!dates.includes(b.date)) return;
      if (['cancelled', 'deferred', 'cancelled_late', 'cancelled_teacher'].includes(b.status)) return;
      (byDate[b.date] = byDate[b.date] || []).push(b);
    });
    const days = Object.keys(byDate).sort();
    return `
      <div class="panel">
        <div class="panel-head"><div><h2>전체 수업 예약 현황</h2><p>지난 3일 ~ 앞으로 14일입니다. 필요한 경우 일정을 취소(수업권 반환)할 수 있습니다.</p></div><span class="badge badge-gray">${state.bookings.filter(b => b.status === 'booked').length}건 예약 중</span></div>
        <div class="panel-pad" style="display:grid;gap:16px;padding-top:16px">
          ${days.length ? days.map(d => `
            <div>
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
                <strong style="font-size:14.5px">${fmtDate(d)}</strong>
                <span class="badge ${d === todayISO() ? 'badge-coral' : 'badge-gray'}">${d === todayISO() ? '오늘' : dday(d)}</span>
              </div>
              <div class="lesson-list">
                ${byDate[d].sort((a, b) => a.time.localeCompare(b.time)).map(b => {
                  const e = state.enrollments.find(x => x.id === b.enrollmentId) || { student: { name: '?' }, subjectName: '' };
                  return `
                    <div class="lesson">
                      <div class="l-when"><strong>${fmtTime(b.time)}</strong><span>${b.kind === 'makeup' ? '보강' : '정규'} · ${minutesOf(e)}분</span></div>
                      <div class="l-main"><strong>${esc(e.student.name)}${isDemoEnrollment(e) ? ' ' + demoTag() : ''} <span class="badge ${b.status === 'completed' ? 'badge-gray' : 'badge-mint'}">${b.status === 'completed' ? '완료' : '예정'}</span></strong><p>${esc(subjectText(e))} · ${esc(teacherName(e))}</p></div>
                      <div class="l-actions">
                        ${b.status === 'completed' ? (b.feedback ? '<span class="badge badge-mint">피드백 완료</span>' : `<button class="btn btn-primary btn-sm" data-feedback="${b.id}">피드백 작성</button>`) : `<button class="btn btn-line btn-sm" data-admin-cancel="${b.id}">일정 취소</button>`}
                      </div>
                    </div>`;
                }).join('')}
              </div>
            </div>`).join('') : `<div class="empty"><span class="empty-ico">📅</span>기간 내 예약이 없습니다.</div>`}
        </div>
      </div>`;
  }

  function adminStudents() {
    const list = state.enrollments.filter(e => e.status !== 'ended');
    if (!list.length) return `<div class="panel empty"><span class="empty-ico">👩‍🎓</span>아직 수강생이 없습니다. 수강 신청이 들어오면 이곳에 카드로 쌓입니다.</div>`;
    return `
      <div class="student-grid">
        ${list.map(e => {
          const pending = state.bookings.filter(b => b.enrollmentId === e.id && b.status === 'completed' && !b.feedback);
          const up = state.bookings.filter(b => b.enrollmentId === e.id && b.status === 'booked').sort((a, b) => lessonAt(a) - lessonAt(b));
          return `
            <div class="panel student-card">
              <div class="sc-head">
                <strong>${esc(e.student.name)}${isDemoEnrollment(e) ? ' ' + demoTag() : ''}</strong>
                <span class="badge ${e.status === 'active' ? 'badge-mint' : 'badge-yellow'}">${e.status === 'active' ? '수강 중' : '입금 대기'}</span>
                <span class="badge badge-gray">${esc(e.code)}</span>
              </div>
              <div class="sc-meta">${esc(subjectText(e))} · ${esc(teacherName(e))}${teacherOfEnrollment(e) ? ` (담당 ${esc(teacherNameOf(e))})` : ''} · ${minutesOf(e)}분 · 주 ${e.weekly}회 · ${e.months}개월</div>
              <div class="sc-meta">${e.fixed ? `고정 ${weekdayLabel(e.fixed.weekday)} ${fmtTime(e.fixed.time)}${e.confirmedRank ? ` (${e.confirmedRank}순위 확정)` : ''}` : `희망 ${prefSummary(e)}`}</div>
              <div class="sc-meta">${esc(e.student.phone)} · ${esc(e.student.age || '-')} · ${esc(e.student.level || '레벨 미정')}</div>
              <div class="sc-meta sc-mail">
                <span>✉️ 이메일</span>
                <input type="email" data-student-email="${e.id}" value="${esc(e.student.email || '')}" placeholder="minjun@example.com" />
                <button type="button" class="btn btn-line btn-sm" data-save-email="${e.id}">저장</button>
              </div>
              <div class="sc-stats">
                <div class="sc-stat">
                  <span>잔여 수업</span><strong>${creditsLeft(e)}</strong>
                  <div class="mini-actions"><button data-credit="${e.id}" data-delta="-1" title="1회 차감">−</button><button data-credit="${e.id}" data-delta="1" title="1회 추가">+</button></div>
                </div>
                <div class="sc-stat">
                  <span>보강 쿠폰</span><strong>${e.coupons}</strong>
                  <div class="mini-actions"><button data-coupon="${e.id}" data-delta="-1">−</button><button data-coupon="${e.id}" data-delta="1">+</button></div>
                </div>
                <div class="sc-stat"><span>총 수업권</span><strong>${e.credits.total}</strong></div>
                <div class="sc-stat"><span>다가오는 수업</span><strong>${up.length}</strong></div>
              </div>
              ${pending.length ? `
                <div class="sc-lessons">
                  ${pending.map(b => `
                    <div class="sc-lesson">
                      <span class="grow">${fmtDate(b.date)} ${fmtTime(b.time)} 수업 · 피드백 대기</span>
                      <button class="btn btn-primary btn-sm" data-feedback="${b.id}">피드백 작성</button>
                    </div>`).join('')}
                </div>` : ''}
              <div class="sc-lessons" style="margin-top:10px">
                ${up.slice(0, 2).map(b => `<div class="sc-lesson"><span class="grow">다음 수업 ${fmtDate(b.date)} ${fmtTime(b.time)}</span><span class="badge badge-gray">${b.kind === 'makeup' ? '보강' : '정규'}</span></div>`).join('')}
              </div>
            </div>`;
        }).join('')}
      </div>`;
  }

  /* 강사 정산 — 강사별 정산 내역 + 학생 당일취소 회사 수익(50%) + 발행된 1,000원 쿠폰 */
  function adminSettlements() {
    ensureSettlements();
    const all = state.settlements || [];
    /* 강사별로 월 정산액이 30,000원 이하이면 다음 달로 합산 이월(다다음 달 5일 지급). */
    const byT = {}, carryBy = {};
    all.forEach(s => { const k = s.teacherId || 'none'; (byT[k] = byT[k] || []).push(s); });
    Object.keys(byT).forEach(k => { carryBy[k] = settlementCarryMonths(byT[k]); });
    const payoutMonth = s => settlementPayoutMonth(s, carryBy[s.teacherId || 'none']);
    const months = Array.from(new Set(all.map(payoutMonth))).filter(Boolean).sort().reverse();
    if (!adminSettleMonth || (!months.includes(adminSettleMonth) && months.length)) adminSettleMonth = months[0] || todayISO().slice(0, 7);
    const rows = all.filter(s => payoutMonth(s) === adminSettleMonth)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    const sum = (arr, key) => arr.reduce((n, r) => n + Number(r[key] || 0), 0);
    const normal = rows.filter(r => r.type === 'normal');
    const studentLate = rows.filter(r => r.type === 'student_late_cancel');
    const teacherLate = rows.filter(r => r.type === 'teacher_late_cancel');
    const couponRows = (state.coupons || []).filter(c => dateOfIso(c.issuedAt).slice(0, 7) === adminSettleMonth);
    const byTeacher = {};
    rows.forEach(r => { const k = r.teacherId || 'none'; (byTeacher[k] = byTeacher[k] || []).push(r); });
    /* 강사 이름·유형·수취 계좌 — 실시간 관리자 명부(adminState)를 먼저 보고, 없으면 이 브라우저 명부를 봅니다.
       (관리자 화면에서 강사에게 바로 송금할 수 있도록 계좌를 이 표에 함께 보여 줍니다.) */
    const adminTeacherOf = k => {
      const srv = ((liveCache.admin && liveCache.admin.teachers) || []).find(x => String(x.teacherId) === String(k));
      const loc = teacherById(k);
      return {
        name: (srv && srv.name) || (loc && loc.name && loc.name.ko) || '미지정',
        typeId: (srv && srv.type) || (loc && loc.type) || '',
        payoutMethod: (srv && srv.payoutMethod) || (loc && loc.payoutMethod) || '',
        payoutAccount: payoutDigits(srv) || payoutDigits(loc),
        payoutHolder: payoutHolderOf(srv) || payoutHolderOf(loc)
      };
    };
    const teacherRows = Object.keys(byTeacher).map(k => {
      const list = byTeacher[k];
      const t = adminTeacherOf(k);
      return {
        id: k, name: t.name, type: t.typeId ? teacherOf(t.typeId).name : '-', payout: t,
        normal: list.filter(r => r.type === 'normal'),
        late: list.filter(r => r.type === 'student_late_cancel'),
        tc: list.filter(r => r.type === 'teacher_late_cancel'),
        pay: sum(list, 'teacherPay'), ded: sum(list, 'deduction'), company: sum(list, 'companyShare')
      };
    });

    return `
      <div class="panel panel-pad">
        <div class="panel-head" style="padding:0 0 14px;border:0">
          <div><h2>강사 정산 · 쿠폰 집계</h2><p>강사별 정산 내역과 학생 당일취소 회사 수익(50%), 발행된 1,000원 할인 일괄 집계입니다.</p></div>
          <label class="tp-month">정산 월
            <select id="admin-month">${(months.length ? months : [adminSettleMonth]).map(m => `<option value="${m}" ${m === adminSettleMonth ? 'selected' : ''}>${m.replace('-', '. ')}</option>`).join('')}</select>
          </label>
        </div>
        <div class="kpi-grid" style="margin:14px 0 0">
          <div class="kpi"><span>강사 지급 합계</span><strong style="font-size:21px">${won(sum(rows, 'teacherPay') - sum(rows, 'deduction'))}</strong><small style="font-size:12px;color:var(--muted)"> · 공제 ${won(sum(rows, 'deduction'))}</small></div>
          <div class="kpi"><span>학생 당일취소 · 회사 수익 50%</span><strong style="font-size:21px;color:var(--mint)">${won(sum(studentLate, 'companyShare'))}</strong><small style="font-size:12px;color:var(--muted)"> · ${studentLate.length}건</small></div>
          <div class="kpi"><span>강사 당일취소</span><strong style="font-size:21px">${teacherLate.length}<small> 건</small></strong><small style="font-size:12px;color:var(--muted)"> · 공제 ${won(sum(teacherLate, 'deduction'))}</small></div>
          <div class="kpi"><span>발행된 1,000원 쿠폰</span><strong style="font-size:21px">${couponRows.length}<small> 장</small></strong><small style="font-size:12px;color:var(--muted)"> · ${won(sum(couponRows, 'amount'))}</small></div>
        </div>
      </div>

      <div class="panel" style="margin-top:18px">
        <div class="panel-head"><div><h2>강사별 정산 요약</h2><p>${adminSettleMonth.replace('-', '. ')} · 정상 수업 100% / 학생 당일취소 50% / 강사 당일취소 −1,000원</p></div></div>
        <div class="table-wrap">
          <table class="tbl" style="min-width:980px">
            <thead><tr><th>강사</th><th>유형</th><th>수취 계좌</th><th>정상 수업</th><th>학생 당일취소 (50%)</th><th>강사 당일취소</th><th>공제</th><th>회사 수익</th><th>정산액</th></tr></thead>
            <tbody>
              ${teacherRows.length ? teacherRows.map(r => `
                <tr>
                  <td><strong>${esc(r.name)}</strong></td>
                  <td>${esc(r.type)}</td>
                  <td class="pay-cell">${hasPayout(r.payout)
                    ? `<span class="pay-acc">${esc(payoutLine(r.payout))}</span> <button type="button" class="btn btn-line btn-sm pay-copy" data-copy-text="${esc(payoutDigits(r.payout))}" title="계좌번호만 복사 — 센트비·와이어바알리·한패스에 붙여 넣으세요">📋 복사</button>`
                    : `<span class="pay-none">미등록</span>`}</td>
                  <td class="num">${r.normal.length}건 · ${won(sum(r.normal, 'teacherPay'))}</td>
                  <td class="num">${r.late.length}건 · ${won(sum(r.late, 'teacherPay'))}</td>
                  <td class="num">${r.tc.length}건</td>
                  <td class="num">${r.ded ? `−${won(r.ded)}` : '-'}</td>
                  <td class="num">${won(r.company)}</td>
                  <td class="num"><b>${won(r.pay - r.ded)}</b></td>
                </tr>`).join('') : `<tr><td colspan="9"><div class="empty" style="padding:24px">이 달의 정산 내역이 없습니다.</div></td></tr>`}
            </tbody>
          </table>
        </div>
        <p class="pay-note">🌐 해외송금수수료 절감을 위해 월 정산 강사료가 <b>30,000원 이하</b>인 경우, 다음 달 수업료와 합산하여 그 다음 달 5일에 함께 지급됩니다. (예: 12월 정산분이 30,000원 이하 → 1월 수업분과 합산 → 2월 5일 지급) — 이월된 달은 해당 월 정산에 합산되어 표시됩니다.</p>
        <p class="pay-note">💳 수취 계좌는 강사가 ‘내 프로필’에서 직접 등록합니다. <b>📋 복사</b>를 누르면 계좌번호만 복사되어 센트비·와이어바알리·한패스에 그대로 붙여 넣을 수 있습니다. 미등록 강사에게는 등록을 안내해 주세요.</p>
      </div>

      <div class="panel" style="margin-top:18px">
        <div class="panel-head"><div><h2>건별 정산 내역</h2><p>수업 단위로 강사 지급·공제·회사 수익을 기록합니다.</p></div><span class="badge badge-gray">${rows.length}건</span></div>
        <div class="table-wrap">
          <table class="tbl" style="min-width:820px">
            <thead><tr><th>일자</th><th>강사</th><th>수강생</th><th>구분</th><th>회차 수강료</th><th>강사 지급</th><th>공제</th><th>회사 수익</th><th>비고</th></tr></thead>
            <tbody>
              ${rows.length ? rows.map(r => {
                const t = teacherById(r.teacherId);
                return `
                <tr>
                  <td>${fmtDateShort(r.date)}<span class="sub">${fmtTime(r.time)}</span>${payoutMonth(r) !== settlementMonth(r) ? `<span class="sub" style="display:block;color:#8a6410">↪ ${payoutMonth(r).replace('-', '. ')} 합산 이월</span>` : ''}</td>
                  <td>${esc(t ? t.name.ko : '-')}</td>
                  <td>${esc(r.studentName)}</td>
                  <td><span class="badge ${r.type === 'normal' ? 'badge-gray' : r.type === 'student_late_cancel' ? 'badge-blue' : 'badge-red'}">${settlementTypeLabel(r.type)}</span></td>
                  <td class="num">${won(r.studentRate)}</td>
                  <td class="num">${won(r.teacherPay)}</td>
                  <td class="num">${r.deduction ? `−${won(r.deduction)}` : '-'}</td>
                  <td class="num">${won(r.companyShare)}</td>
                  <td><span class="sub" style="font-size:11.5px;color:var(--muted)">${esc(r.note || (r.type === 'student_late_cancel' ? '강사 50% · 회사 50%' : '-'))}</span></td>
                </tr>`;
              }).join('') : `<tr><td colspan="9"><div class="empty" style="padding:24px">정산 내역이 없습니다. 수업이 완료되면 자동으로 기록됩니다.</div></td></tr>`}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel" style="margin-top:18px">
        <div class="panel-head"><div><h2>발행된 1,000원 할인 쿠폰</h2><p>강사 당일취소로 수강생에게 자동 발행된 쿠폰입니다.</p></div><span class="badge badge-coral">${couponRows.length}장</span></div>
        <div class="table-wrap">
          <table class="tbl" style="min-width:640px">
            <thead><tr><th>발행일</th><th>수강생</th><th>사유</th><th>금액</th><th>상태</th></tr></thead>
            <tbody>
              ${couponRows.length ? couponRows.slice().sort((a, b) => new Date(b.issuedAt) - new Date(a.issuedAt)).map(c => `
                <tr>
                  <td>${c.issuedAt ? fmtDateShort(dateOfIso(c.issuedAt)) : '-'}</td>
                  <td>${esc(c.name)}</td>
                  <td>${esc(c.reasonLabel || '강사 당일취소')}</td>
                  <td class="num">${won(c.amount)}</td>
                  <td><span class="badge ${c.usedAt ? 'badge-gray' : 'badge-mint'}">${c.usedAt ? `사용 완료${c.usedOn ? ` (${esc(c.usedOn)})` : ''}` : '미사용'}</span></td>
                </tr>`).join('') : `<tr><td colspan="5"><div class="empty" style="padding:24px">이 달에 발행된 쿠폰이 없습니다.</div></td></tr>`}
            </tbody>
          </table>
        </div>
      </div>`;
  }


  function wireAdmin() {
    $$('[data-approve]').forEach(b => b.addEventListener('click', () => approveApplication(b.dataset.approve)));
    /* 학생 필독 안내문 복사 — 문자·카톡으로 그대로 붙여 넣어 보냅니다. */
    $$('[data-copy-member-note]').forEach(b => b.addEventListener('click', () => {
      const e = state.enrollments.find(x => x.id === b.dataset.copyMemberNote);
      if (!e) return;
      const wd = e.fixed ? CFG.weekdays.find(w => String(w.value) === String(e.fixed.weekday)) : null;
      const first = e.fixed ? `첫 수업: ${wd ? wd.label : e.fixed.weekday} ${e.fixed.time} (KST)\n` : '';
      const text = `[샤온잉글리쉬] ${e.student.name} 님, 수업이 시작되었습니다. 샤온 멤버로서 꼭 지켜 주세요.\n` +
        '① 수업 시작 5분 전 내장 수업방 입장 (지각·당일 불참 시 회차 차감)\n' +
        '② 일정 변경은 24시간 전까지 카카오톡 채널로\n' +
        '③ 샤온 내장 수업방만 사용 (외부 앱·강사 개인 연락처·직거래 금지)\n' +
        '④ 파닉스는 와우파닉스 종이책 권장, 수업 화면·자료 무단 저장·공유 금지\n' +
        '⑤ 레벨테스트 결과지 후 7일 이내 미등록 시 재테스트 5,000원\n' +
        '⑥ 수업 요일·시간은 1개월(4주) 고정 — 다음 달 시간표는 매월 마지막 주에 상의해 조정\n' +
        `담당 강사: ${teacherName(e)}\n` + first +
        '수업방: https://shaonenglish.github.io/shaon-english/ → 내 강의실\n' +
        '카톡 채널: https://pf.kakao.com/_WTkxmX/chat';
      copyText(text).then(ok => toast(ok ? L('학생 필독 안내문을 복사했습니다. 문자·카톡에 붙여 넣으세요.', 'Member guide copied — paste it into a text or KakaoTalk message.') : L('복사하지 못했습니다.', 'Could not copy.'), ok ? 'ok' : 'err'));
    }));
    $$('[data-lt-confirm]').forEach(b => b.addEventListener('click', () => confirmLevelTest(b.dataset.ltConfirm, Number(b.dataset.idx))));
    $$('[data-lt-status]').forEach(b => b.addEventListener('click', () => {
      const l = state.levelTests.find(x => x.id === b.dataset.ltStatus);
      if (!l) return;
      l.status = b.dataset.value;
      save();
      toast('레벨테스트 상태를 바꿨습니다.', 'ok');
      renderAdmin();
    }));
    $$('[data-lt-note]').forEach(b => b.addEventListener('click', () => {
      const l = state.levelTests.find(x => x.id === b.dataset.ltNote);
      const input = $(`#lt-note-${b.dataset.ltNote}`);
      if (!l || !input) return;
      l.adminNote = input.value.trim();
      save();
      toast('메모를 저장했습니다.', 'ok');
    }));
    $$('[data-feedback]').forEach(b => b.addEventListener('click', () => openFeedback(b.dataset.feedback)));
    $$('[data-admin-cancel]').forEach(b => b.addEventListener('click', () => adminCancel(b.dataset.adminCancel)));
    $$('[data-credit]').forEach(b => b.addEventListener('click', () => adjustCredit(b.dataset.credit, Number(b.dataset.delta))));
    /* 수강생 이메일 저장 — 리뷰·학습자료 자동 발송에 씁니다. */
    $$('[data-save-email]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.saveEmail;
      const inp = $(`[data-student-email="${id}"]`);
      const e = state.enrollments.find(x => x.id === id);
      if (!inp || !e) return;
      const v = inp.value.trim();
      if (v && !validEmail(v)) { toast('이메일 주소를 확인해 주세요.', 'err'); return; }
      e.student.email = v;
      log(`${e.student.name} 님 이메일 저장 (${v || '비움'})`);
      save();
      toast(v ? '이메일을 저장했습니다. 리뷰·학습자료가 이 주소로 발송됩니다.' : '이메일을 비웠습니다.', 'ok');
      renderAdmin();
    }));
    $$('[data-coupon]').forEach(b => b.addEventListener('click', () => adjustCoupon(b.dataset.coupon, Number(b.dataset.delta))));
    const mSel = $('#admin-month');
    if (mSel) mSel.addEventListener('change', () => { adminSettleMonth = mSel.value; renderAdmin(); });
  }

  async function confirmLevelTest(id, idx) {
    const l = state.levelTests.find(x => x.id === id);
    if (!l) return;
    const pref = (l.prefs || [])[idx];
    if (!pref) return;
    const ok = await confirmDialog({
      title: '데모수업 시간을 확정할까요?',
      message: `${esc(l.name)} 님의 <b>${idx + 1}순위</b> — ${fmtDate(pref.date)} ${fmtTime(pref.time)}로 확정합니다.`,
      okText: '이 시간으로 확정'
    });
    if (!ok) return;
    l.confirmed = { date: pref.date, time: pref.time };
    l.confirmedRank = idx + 1;
    l.status = 'confirmed';
    log(`레벨테스트 확정: ${l.name} ${idx + 1}순위 ${fmtDate(pref.date)} ${fmtTime(pref.time)}`);
    save();
    toast(`${l.name} 님 데모수업을 ${idx + 1}순위 시간으로 확정했습니다.`, 'ok');
    renderAdmin();
  }

  async function approveApplication(id) {
    const e = state.enrollments.find(x => x.id === id);
    if (!e) return;
    const prefs = prefRows(e.prefs);
    if (!prefs.length) { toast('희망 시간이 없어 고정 시간을 정할 수 없습니다. 수강생에게 확인해 주세요.', 'err'); return; }
    const chosenInput = $(`input[name="pref-${e.id}"]:checked`);
    const chosen = prefs[Number(chosenInput ? chosenInput.value : 0)] || prefs[0];
    const conflict = fixedConflictAt(chosen.weekday, chosen.time, minutesOf(e), e.id);
    const tch = teacherOfEnrollment(e);
    const offAvail = tch && !teacherFreeForWeekday(tch, chosen.weekday, chosen.time, minutesOf(e));
    const ok = await confirmDialog({
      title: '입금을 확인했나요?',
      message: `${esc(e.student.name)} · ${esc(subjectText(e))} · ${esc(teacherName(e))} · ${minutesOf(e)}분 · 주 ${e.weekly}회 ${e.months}개월<br /><b>${won(e.totalPrice)}</b> 입금 확인 후 수업권 <b>${creditsFor(e.weekly, e.months)}회</b>를 부여하고, 선택한 <b>${chosen.rank}순위 ${prefLabel(chosen)}</b>에 고정 수업 4주치를 잡습니다.${conflict ? '<br /><span style="color:#cf3b3b">다른 수강생과 시간이 겹칩니다. 겹치는 주는 자동으로 건너뜁니다.</span>' : ''}${offAvail ? `<br /><span style="color:#a5730a">담당 ${esc(teacherNameOf(e))} 강사의 가능 시간이 아닙니다. 강사 포털의 가능 시간을 확인해 주세요.</span>` : ''}`,
      okText: '수업권 부여'
    });
    if (!ok) return;
    e.fixed = { weekday: Number(chosen.weekday), time: chosen.time };
    e.confirmedRank = chosen.rank;
    e.status = 'active';
    e.paidAt = new Date().toISOString();
    e.credits = { total: creditsFor(e.weekly, e.months), used: 0 };
    e.deferrals = { used: 0, limit: CFG.rules.deferralLimitPerMonth };
    e.coupons = e.coupons || 0;
    let made = 0;
    for (let w = 0; w < 4; w++) {
      const date = nextWeekdayISO(e.fixed.weekday, w);
      // 고정 수업은 이 수강생의 자리이므로, 다른 수강생과 겹치는 경우만 건너뜁니다.
      if (slotTakenByOthers(date, e.fixed.time, minutesOf(e), e.id) || fixedByOthers(date, e.fixed.time, minutesOf(e), e.id)) continue;
      state.bookings.push({
        id: uid('bk'), enrollmentId: e.id, date, time: e.fixed.time, kind: 'regular',
        status: 'booked', createdAt: new Date().toISOString(), feedback: null
      });
      e.credits.used += 1;
      made += 1;
    }
    log(`${e.student.name} 님 입금 확인 · ${chosen.rank}순위 ${prefLabel(chosen)} 확정 · 수업권 ${e.credits.total}회 부여 (고정 수업 ${made}건 생성)`);
    save();
    /* 입금 확인 = 수업 시작 → 학생 개인 이메일로 ‘샤온 멤버 필독 안내’를 자동 발송합니다
       (대표님 지시 2026-12-13). 이메일이 없으면 조용히 건너뜁니다. */
    const welcomeTo = studentEmailOf(e);
    if (liveOn() && welcomeTo) {
      const wd = CFG.weekdays.find(w => String(w.value) === String(e.fixed.weekday));
      liveCall('sendStudentWelcome', {
        adminPin: String(adminPinNow()),
        studentName: e.student.name, studentEmail: welcomeTo,
        teacherName: teacherName(e),
        teacherId: e.teacherId || '',
        firstClass: e.fixed ? `${wd ? wd.label : e.fixed.weekday} ${e.fixed.time}` : ''
      }, { timeout: 40000 }).then(res => {
        if (res && res.ok) toast(L('학생 이메일로 샤온 멤버 필독 안내도 보냈습니다.', 'The ShaOn member guide was emailed to the student.'), 'ok');
      }).catch(() => {});
    }
    if (made < 4) {
      toast(`${e.student.name} 님 수업권을 부여했습니다. 고정 시간이 다른 수강생과 겹쳐 ${made}건만 잡혔습니다. 수업 현황에서 시간을 조정해 주세요.`, 'err');
    } else {
      toast(`${e.student.name} 님 수업권을 부여했습니다. 고정 수업 ${made}건이 잡혔어요.`, 'ok');
    }
    renderAdmin();
  }

  function adjustCredit(id, delta) {
    const e = state.enrollments.find(x => x.id === id);
    if (!e) return;
    if (delta > 0) {
      e.credits.total += delta;
    } else {
      if (creditsLeft(e) <= 0) { toast('잔여 수업이 0회라 더 줄일 수 없습니다.', 'err'); return; }
      e.credits.total -= 1;
    }
    save();
    renderAdmin();
  }
  function adjustCoupon(id, delta) {
    const e = state.enrollments.find(x => x.id === id);
    if (!e) return;
    e.coupons = Math.max(0, e.coupons + delta);
    save();
    renderAdmin();
  }

  async function adminCancel(id) {
    const b = findBooking(id);
    if (!b) return;
    const e = state.enrollments.find(x => x.id === b.enrollmentId);
    const ok = await confirmDialog({
      title: '일정을 취소할까요?',
      message: `${e ? esc(e.student.name) : ''} 님의 ${fmtDate(b.date)} ${fmtTime(b.time)} 수업을 취소합니다. 수업권 1회가 반환됩니다.`,
      okText: '일정 취소', tone: 'danger'
    });
    if (!ok) return;
    b.status = 'cancelled';
    if (e) e.credits.used = Math.max(0, e.credits.used - 1);
    log(`${e ? e.student.name : ''} 님 ${fmtDate(b.date)} ${fmtTime(b.time)} 수업 관리자 취소`);
    save();
    toast('일정을 취소했습니다.', 'ok');
    renderAdmin();
  }

  function openFeedback(id) {
    const b = findBooking(id);
    if (!b) return;
    const e = state.enrollments.find(x => x.id === b.enrollmentId);
    let stars = b.feedback ? b.feedback.stars : 5;
    const ex = b.feedback ? b.feedback.expressions : [{ en: '', ko: '' }, { en: '', ko: '' }, { en: '', ko: '' }];
    const fbEmail = studentEmailOf(e);
    const fbCanMail = isPaidEnrollment(e) && validEmail(fbEmail);
    const root = openModal(`
      <button class="modal-x" data-close>✕</button>
      <h2>${b.feedback ? L('수업 피드백 수정', 'Edit class feedback') : L('수업 피드백 작성', 'Write class feedback')}</h2>
      <p class="modal-sub">${e ? esc(e.student.name) : ''} · ${fmtDate(b.date)} ${fmtTime(b.time)} ${L('수업', 'class')}</p>
      <div class="modal-form">
        <div class="field">
          <label>${L('수업 만족도', 'How was the class?')}</label>
          <div class="star-input" id="fb-stars">
            ${[1, 2, 3, 4, 5].map(n => `<button type="button" data-star="${n}" class="${n <= stars ? 'on' : ''}">★</button>`).join('')}
          </div>
        </div>
        <div class="field">
          <label>${L('오늘 수업 요약', 'Today’s class summary')} <span class="req">*</span></label>
          <textarea id="fb-summary" placeholder="${L('예) I am / You are 문장으로 자기소개를 끝까지 말했어요.', 'e.g. You finished your self-introduction with I am / You are.')}">${esc(b.feedback ? b.feedback.summary : '')}</textarea>
        </div>
        <div class="field">
          <label>${L('오늘의 표현 3개', 'Three expressions from today')}</label>
          <div class="expr-input">
            ${ex.map((x, i) => `
              <div class="expr-input-row">
                <input type="text" data-expr-en="${i}" placeholder="${L('영어 표현', 'English expression')}" value="${esc(x.en || '')}" />
                <input type="text" data-expr-ko="${i}" placeholder="${L('뜻', 'Meaning')}" value="${esc(x.ko || '')}" />
              </div>`).join('')}
          </div>
        </div>
        <div class="field">
          <label>${L('다음 수업 안내', 'Next lesson guidance')}</label>
          <textarea id="fb-next" rows="3" placeholder="${L('예) 다음 시간에는 This is / That is로 소개하기\n예) 숙제: Unit 1 p.12 따라 읽기', 'e.g. Next class: introduce things with This is / That is\ne.g. Homework: read Unit 1 p.12 aloud')}">${esc(b.feedback ? b.feedback.next : '')}</textarea>
          <span class="hint">${L('여기에 적은 안내가 수강생 메일과 복사할 안내문에 그대로 들어갑니다.', 'What you write here goes into the student email and the copyable note.')}</span>
        </div>
        <div class="field">
          <label class="check-line fb-mail-line ${fbCanMail ? '' : 'off'}">
            <input type="checkbox" id="fb-mail" ${fbCanMail ? 'checked' : ''} ${fbCanMail ? '' : 'disabled'} />
            <span>✉️ ${L('학생 이메일로 리뷰+다음수업 자동 발송', 'Email the review and next lesson to the student')}${fbEmail ? ` · ${esc(fbEmail)}` : ''}</span>
          </label>
          <span class="hint">${fbCanMail
            ? L('저장하면 수강생 메일로 국/영문 안내 메일이 바로 나갑니다.', 'On save, a bilingual note goes to the student right away.')
            : (isPaidEnrollment(e) ? L('학생 이메일이 없어 자동 발송을 켤 수 없습니다. 수강생 정보에 이메일을 넣어 주세요.', 'No student email on file, so auto-send is off. Add one in the student details.') : L('미결제(입금 대기) 수강생은 자동 발송하지 않습니다.', 'Automatic email is off for students who have not paid yet.'))}</span>
        </div>
      </div>
      <div class="modal-foot">
        <button class="btn btn-line" id="fb-copy">📋 ${L('안내문 복사', 'Copy the note')}</button>
        <span class="grow"></span>
        <button class="btn btn-line" data-close>${L('취소', 'Cancel')}</button>
        <button class="btn btn-primary" id="fb-save">${L('피드백 저장', 'Save feedback')}</button>
      </div>`, { center: true, wide: true });

    $$('#fb-stars [data-star]', root).forEach(btn => btn.addEventListener('click', () => {
      stars = Number(btn.dataset.star);
      $$('#fb-stars [data-star]', root).forEach(x => x.classList.toggle('on', Number(x.dataset.star) <= stars));
    }));

    $('#fb-save', root).addEventListener('click', () => {
      const summary = $('#fb-summary', root).value.trim();
      if (summary.length < 5) { toast(L('수업 요약을 조금 더 적어 주세요.', 'Please add a little more to the summary.'), 'err'); return; }
      const expressions = $$('[data-expr-en]', root).map((inp, i) => ({
        en: inp.value.trim(),
        ko: $(`[data-expr-ko="${i}"]`, root).value.trim()
      })).filter(x => x.en);
      const nextVal = $('#fb-next', root).value.trim();
      const prevFb = b.feedback || null;
      b.feedback = {
        stars, summary,
        expressions,
        next: nextVal
      };
      /* 요약이나 다음 목표를 고치면 예전 영어 문장은 지웁니다. 영어 화면은 새로 쓴 글을 그대로 보여 줍니다. */
      if (prevFb && (prevFb.summary !== summary || String(prevFb.next || '') !== nextVal)) {
        delete b.feedback.summaryEn;
        delete b.feedback.nextEn;
      }
      log(`${e ? e.student.name : ''} 님 ${fmtDate(b.date)} 수업 피드백 등록`);
      save();
      const wantMail = $('#fb-mail', root) && $('#fb-mail', root).checked;
      closeModal();
      if (wantMail && liveOn() && e) {
        const t = currentTeacher();
        livePost('sendLessonReview', {
          login: t ? t.login : '', pin: t ? t.pin : '',
          adminPin: (!t && session && session.role === 'admin') ? adminPinNow() : '',
          studentName: e.student.name, studentContact: phoneKey(e.student.phone), studentEmail: fbEmail,
          teacherName: t ? teacherDisplayName(t) : '', date: b.date, stars: stars,
          summary: summary, expressions: expressions, next: nextVal, lang: isEn() ? 'en' : 'ko',
          includeCoupang: isPhonicsEnrollment(e)
        }, { timeout: 30000 }).then(res => {
          if (res && res.ok) {
            b.feedback.emailSentAt = new Date().toISOString();
            save();
            toast(L('피드백을 저장하고 학생 이메일로 리뷰+다음수업을 보냈습니다.', 'Feedback saved and the review emailed to the student.'), 'ok');
          } else {
            toast(L('피드백은 저장했지만 메일 발송은 실패했습니다. 안내문 복사로 문자·카톡에 붙여 넣어 주세요.', 'Feedback saved, but the email failed. Use Copy the note for text or KakaoTalk.'), 'err');
          }
        }).catch(() => toast(L('피드백은 저장했습니다. 메일은 서버 연결 후 발송됩니다.', 'Feedback saved. The email goes out once the server is connected.'), 'err'));
      } else {
        toast(L('피드백을 저장했습니다. 수강생 화면에 바로 보입니다.', 'Feedback saved. It shows on the student’s screen right away.'), 'ok');
      }
      if (session && session.role === 'teacher') renderTeacher();
      else renderAdmin();
    });

    /* 안내문 복사 — 문자·카톡 개별톡에 그대로 붙여 넣습니다. */
    const copyBtn = $('#fb-copy', root);
    if (copyBtn) copyBtn.addEventListener('click', async () => {
      const summary = $('#fb-summary', root).value.trim();
      const expressions = $$('[data-expr-en]', root).map((inp, i) => ({
        en: inp.value.trim(), ko: $(`[data-expr-ko="${i}"]`, root).value.trim()
      })).filter(x => x.en);
      const text = reviewNoteText({
        studentName: e ? e.student.name : '', date: b.date, stars: stars, summary: summary,
        expressions: expressions, next: $('#fb-next', root).value.trim(),
        teacherName: (currentTeacher() ? teacherDisplayName(currentTeacher()) : '') || teacherNameOf(e),
        coupang: isPhonicsEnrollment(e)
      });
      const ok = await copyText(text);
      toast(ok ? L('안내문을 복사했습니다. 문자·카톡에 붙여 넣으세요.', 'Note copied — paste it into a text or KakaoTalk message.') : L('복사하지 못했습니다. 화면의 글을 길게 눌러 복사해 주세요.', 'Could not copy. Press and hold the text to copy.'), ok ? 'ok' : 'err');
    });
  }

  /* 문자·카톡 복붙용 리뷰 안내문 */
  function reviewNoteText(o) {
    const lines = [];
    const stars = Math.max(0, Math.min(5, Number(o.stars || 0)));
    if (isEn()) {
      lines.push(`[${CFG.brand.en}] ${o.studentName} — class review (${o.date})`);
      if (stars) lines.push('★'.repeat(stars) + '☆'.repeat(5 - stars));
      if (o.summary) lines.push('', o.summary);
      if (o.expressions && o.expressions.length) {
        lines.push('', 'Today’s expressions');
        o.expressions.forEach((x, i) => lines.push(`${i + 1}. ${x.en}${x.ko ? ' — ' + x.ko : ''}`));
      }
      if (o.next) lines.push('', 'Next lesson', o.next);
      if (o.teacherName) lines.push('', `— Teacher ${o.teacherName}`);
    } else {
      lines.push(`[${CFG.brand.ko}] ${o.studentName} 님 수업 리뷰 (${fmtDate(o.date)})`);
      if (stars) lines.push('★'.repeat(stars) + '☆'.repeat(5 - stars));
      if (o.summary) lines.push('', o.summary);
      if (o.expressions && o.expressions.length) {
        lines.push('', '오늘의 표현');
        o.expressions.forEach((x, i) => lines.push(`${i + 1}. ${x.en}${x.ko ? ' — ' + x.ko : ''}`));
      }
      if (o.next) lines.push('', '다음 수업 안내', o.next);
      if (o.teacherName) lines.push('', `— ${o.teacherName} 선생님`);
    }
    lines.push('', `▶ ${CFG.siteUrl || 'https://shaonenglish.github.io/shaon-english/'}`);
    if (o.coupang && coupangReady()) lines.push('', coupangNoteText());
    return lines.join('\n');
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) { /* 아래 예비 방법 */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand && document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (err) { return false; }
  }

  /* ------------------------------------------------------------------ */
  /* 레벨테스트 · 약관 모달                                               */
  /* ------------------------------------------------------------------ */
  function openLevelTest(teacherId, preset) {
    /* 첫화면 Best Teacher 카드에서 불렀으면 그 선생님이 고정되고,
       날짜·시간도 그 선생님이 가능한 시간대(이미 예약된 시간 제외)만 보입니다.
       카드 없이 한국어 수업(한글 기초·회화·문법)을 고르면 대표강사 클라라 한 분만 나옵니다.
       (preset = 분야를 바꿔 다시 그릴 때 입력해 둔 값) */
    preset = preset || {};
    /* 수업 대상 — 신청자 본인(기본) / 자녀·가족 수업 (2026-12-26 대표님 지시) */
    let learnerSame = preset.learnerSame !== false;
    /* 2026-12-23 대표님 지시 — 영어 화면에서는 대표강사 클라라 한 분만 보입니다. */
    const claraOnly = enClaraOnly();
    const pool = (bestTeachers || []).concat(localBestTeachers(), (state.teachers || []));
    const picked = teacherId
      ? (pool.find(t => String(t.id || '') === String(teacherId) || String(t.teacherId || '') === String(teacherId))
        || (CFG.teachers || []).find(t => String(t.id) === String(teacherId)) || null)
      : null;
    let pickedModel = picked ? bestModelFromTeacher(picked) : null;
    let focusId0 = preset.focusId || ((picked && picked.subjects && picked.subjects.length) ? picked.subjects[0] : ((CFG.subjects[0] || {}).id));
    /* 영어 화면(클라라 한 분)에서는 기본 분야가 한국어여야 클라라가 그대로 걸립니다
       — 기본값 Daily conversation 으로 열리지 않게 첫 한국어 분야(한글 기초)로 맞춥니다. */
    if (claraOnly && !preset.focusId && !isKoreanSubject(focusId0 || '')) focusId0 = firstKoreanSubjectId() || focusId0;
    /* 국문 화면에는 한국어 분야가 없습니다 — 영어 분야로 돌려 놓습니다. */
    const focusId = (!isEn() && isKoreanSubject(focusId0 || '')) ? (((visibleSubjects()[0] || {}).id) || focusId0) : focusId0;
    const koreanFocus = isKoreanSubject(focusId || '');
    const clara = koreanTutorModel();
    /* 학생에게 닫아 둔 유형(국내 거주 원어민)의 영어 수업 카드로 들어온 경우엔 고정하지 않고
       자동 배정으로 되돌립니다 — 대표님 지시 2026-12-14. */
    let pickedTeacher = picked;
    if (pickedModel && typeClosedFor(pickedModel.type, focusId)) { pickedTeacher = null; pickedModel = null; }
    /* 영어 화면은 클라라 한 분만 — 다른 강사 카드·링크로 들어와도 클라라로 고정합니다. */
    if (claraOnly && pickedModel && !isKoreanTutor(pickedModel)) { pickedTeacher = null; pickedModel = null; }
    /* 카드에서 고른 선생님·한국어 대표강사는 그 한 사람으로 고정됩니다. */
    const fixedTarget = pickedModel || ((koreanFocus || claraOnly) ? clara : null);
    /* 레벨테스트는 30분 — 가능 창(예: 10:00~10:50)을 넘기는 시작 시간은 빼 둡니다. */
    const LT_MINUTES = 30;
    /* 희망 강사를 비워 두면(자동 배정) 승인·대기 ON 강사 전원의 가능 시간을 합쳐 보여 줍니다. */
    const ltTypes = teacherTypesFor(focusId);
    let curType = String((fixedTarget && fixedTarget.type) || preset.teacherType || ((ltTypes[0] || CFG.teacherTypes[0] || {}).id));
    /* 닫아 둔 유형(국내 거주 원어민)이 preset 에 남아 있으면 학생에게 열린 첫 유형으로 돌립니다. */
    if (!fixedTarget && ltTypes.length && !ltTypes.some(t => t.id === curType)) curType = ltTypes[0].id;
    let curSubject = focusId;
    let chosenId = fixedTarget ? String(fixedTarget.id || '') : String(preset.chosenTeacherId || '');
    /* 신청서를 열 때마다 대기 강사 명부를 최신으로 — 방금 대기 ON 한 강사·방금 취소된 레벨테스트 시간도 바로 반영 */
    if (liveOn() && !standbyPoolBusy) refreshStandbyPool(true);
    /* 분야·유형이 맞지 않는 강사가 preset 으로 남아 있으면 자동 배정으로 돌립니다.
       (예: 한국어 상담 중 클라라를 골랐다가 영어 분야로 바꾸면 클라라 선택은 지움) */
    if (!fixedTarget && chosenId && !ltCandidates(curType, curSubject).some(t => t.id === chosenId)) chosenId = '';

    /* 가능 시간을 아직 열지 않은 강사는 ‘제한 없음’으로 봅니다(예전 신청서와 같은 동작). */
    function limitedTime(t) { return !!(t && t.availability && Object.keys(t.availability).length > 0); }
    const busyAtOf = (t, wd, time) => ((t && Array.isArray(t.busy)) ? t.busy : [])
      .some(b => Number(b.weekday) === Number(wd) && spansOverlap(time, LT_MINUTES, b.time, b.minutes || 30));
    /* 이미 잡힌 레벨테스트(활성) 날짜·시간 — 일회성이라 해당 날짜에만 30분 단위로 막습니다.
       정규 수업(Bookings)의 요일 반복 busy 와 섞지 않고, 이 레벨테스트 신청 화면에서만 씁니다. */
    const ltBusyAt = (dateStr, time) => (Array.isArray(ltBusyDates) ? ltBusyDates : [])
      .some(b => String(b.date) === String(dateStr) && spansOverlap(time, LT_MINUTES, b.time, b.minutes || 30));
    /* 그 강사가 그 요일·시간에 30분 레벨테스트를 받을 수 있는지(가능 시간 + 예약 안 됨) */
    function slotOpen(t, wd, time) {
      if (!limitedTime(t)) return false;
      return isAvailable(t, wd, time) && windowFits(t, wd, time, LT_MINUTES) && !busyAtOf(t, wd, time);
    }
    /* 지금 배정 후보 — 특정 선생님을 골랐으면 그 한 사람, 자동 배정이면 조건에 맞는 대기 강사 전원 */
    function chosenOne() {
      if (!chosenId) return null;
      return ltCandidates(curType, curSubject).find(x => x.id === chosenId) || null;
    }
    function candidates() {
      if (fixedTarget) return [fixedTarget];
      const one = chosenOne();
      if (one) return [one];
      return ltCandidates(curType, curSubject);
    }
    /* 자유 시간으로 돌리는 경우 — 고정된 강사가 시간을 안 열었거나, 조건에 맞는 대기 강사가 0명 */
    function freeSelection() {
      if (fixedTarget) return !limitedTime(fixedTarget);
      return candidates().length === 0;
    }
    /* 2026-12-22 대표님 지시: 무료 레벨테스트는 선생님 한 분만 선택하고, 시간은 그 선생님 가능 시간 안에서만 고릅니다.
       대기 중인 선생님이 있는데 아직 고르지 않았으면 시간표·신청 전에 선생님 선택을 먼저 안내합니다. */
    function needPickTeacher() {
      return !fixedTarget && !chosenOne() && ltCandidates(curType, curSubject).length > 0;
    }
    /* 시간 칸 전체 — 기본 시간표(10:00~21:00) 밖의 이른 아침·늦은 밤 시간도
       강사가 열어 두었으면 보여 줍니다(클라라 07:00~09:00 · 21:00~23:00). */
    function slotUniverse(cands) {
      const set = {};
      timeSlots().forEach(t => { set[t] = 1; });
      cands.forEach(t => Object.keys((t && t.availability) || {}).forEach(d => ((t.availability[d]) || []).forEach(x => { set[x] = 1; })));
      return Object.keys(set).sort();
    }
    function slotsForDate(dateStr) {
      let list;
      if (freeSelection()) list = timeSlots();
      else {
        const wd = parseDate(dateStr).getDay();
        const cands = candidates();
        /* 그 시간에 한 명이라도 가능한 강사가 있으면 선택지로 보여 줍니다(합집합). */
        list = slotUniverse(cands).filter(time => cands.some(t => slotOpen(t, wd, time)));
      }
      return list.filter(time => !ltBusyAt(dateStr, time));
    }
    function dateUsable(dateStr) {
      if (freeSelection()) return parseDate(dateStr).getDay() !== 0 && slotsForDate(dateStr).length > 0;
      return slotsForDate(dateStr).length > 0;
    }
    function dateList() {
      const out = [];
      const windowDays = Math.max(14, Number(CFG.rules.bookingWindowDays) || 14);
      for (let i = 1; i <= windowDays; i++) {
        const ds = iso(addDays(new Date(), i));
        if (dateUsable(ds)) out.push(ds);
      }
      return out;
    }
    /* ① 테스트 희망일 — 달력(날짜 칩)에서 날짜를 누르고, 그 날 선생님이 가능한 시간을 누릅니다.
       ② 희망 수업 시작일 · ③ 희망 정규 요일·시간은 신청서에 함께 담아 저장합니다(1개월 고정 시간표). */
    let ltPickDate = String(preset.pickDate || '');
    let ltPickTime = String(preset.pickTime || '');
    let ltStart = String(preset.prefStart || '');
    const ltReg = { days: (preset.prefDays || []).map(Number), time: String(preset.prefTime || '') };
    /* ④ 주당 횟수 · 수업 길이 — 수강료 정산 참고(2026-12-28 대표님 지시). 요일을 고르면 그 수로 자동 맞춤 */
    let ltWeekly = Number(preset.prefWeekly) || 0;
    let ltMinutes = Number(preset.prefMinutes) === 50 ? 50 : 30;
    let ltWeeklyManual = !!ltWeekly;
    function regTimesForDays() {
      const cands = candidates();
      const days = ltReg.days.length ? ltReg.days : [1, 2, 3, 4, 5];
      if (!cands.length) return timeSlots();
      const set = {};
      cands.forEach(t => days.forEach(d => (((t.availability || {})[d] || (t.availability || {})[String(d)]) || []).forEach(x => { set[x] = 1; })));
      const out = Object.keys(set).sort((a, b) => a.localeCompare(b));
      return out.length ? out : timeSlots();
    }
    function availDaySet() {
      const cands = candidates();
      if (!cands.length) return null;
      const set = {};
      cands.forEach(t => Object.keys(t.availability || {}).forEach(d => { set[String(d)] = 1; }));
      return set;
    }
    function firstPickHtml() {
      const dates = dateList();
      if (!dates.length) return '';
      if (ltPickDate && dates.indexOf(ltPickDate) < 0) { ltPickDate = ''; ltPickTime = ''; }
      const sel = ltPickDate || dates[0];
      ltPickDate = sel;
      const sl = slotsForDate(sel);
      if (sl.indexOf(ltPickTime) < 0) ltPickTime = '';
      return `<div class="lt-first">
        <div class="lt-first-label"><b>${L('① 테스트 희망일 · 시간 (1순위)', '① Preferred test date & time (1st choice)')}</b>
          <span class="hint">${L('고르신 선생님이 가능한 시간만 나옵니다. 달력에서 날짜를 누르고, 그 날 가능한 시간을 누르면 1순위로 담깁니다.', 'Only your teacher’s available times are shown. Tap a date, then tap a time to set your first choice.')}</span></div>
        <div class="lt-month"><b>${isEn() ? `${parseDate(sel).getFullYear()}. ${parseDate(sel).getMonth() + 1}` : `${parseDate(sel).getFullYear()}년 ${parseDate(sel).getMonth() + 1}월`}</b></div>
        <div class="date-strip">${dates.map(d => `<button type="button" class="date-chip ${d === sel ? 'on' : ''}" data-lt-pick="${d}"><span class="dc-w">${(isEn() ? DAYS_EN : DAYS)[parseDate(d).getDay()]}</span><span class="dc-d">${parseDate(d).getDate()}</span></button>`).join('')}</div>
        <div class="slot-grid" style="margin-top:8px">${sl.length
          ? sl.map(t => `<button type="button" class="slot ${t === ltPickTime ? 'sel' : ''}" data-lt-slot="${sel}|${t}">${fmtTime(t)}<small>${t === ltPickTime ? L('선택', 'picked') : L('가능', 'free')}</small></button>`).join('')
          : `<p class="hint">${L('이 날은 가능한 시간이 없습니다. 다른 날짜를 눌러 주세요.', 'No time is open on this day — please tap another date.')}</p>`}</div>
        <p class="lt-pick-summary">${ltPickTime ? `1순위: <b>${fmtDate(sel)} ${fmtTime(ltPickTime)}</b> (KST)` : L('아직 고르지 않았습니다. 위에서 날짜와 시간을 눌러 주세요.', 'Not chosen yet — tap a date and time above.')}</p>
      </div>`;
    }
    function regBlockHtml() {
      const times = regTimesForDays();
      if (ltReg.time && times.indexOf(ltReg.time) < 0) ltReg.time = '';
      const daySet = availDaySet();
      return `<div class="lt-reg">
        <div class="lt-first-label"><b>${L('② 희망 수업 시작일', '② Preferred start date for classes')}</b>
          <span class="hint">${L('정규 수업을 시작하고 싶은 날입니다. 테스트 직후도 좋습니다.', 'The day you would like regular classes to start — right after the test is fine.')}</span></div>
        <input type="date" id="lt-start" class="lt-date-input" value="${esc(ltStart)}" min="${iso(addDays(new Date(), 1))}" max="${iso(addDays(new Date(), 120))}" />
        <div class="lt-first-label" style="margin-top:14px"><b>${L('③ 희망 정규 수업 요일 · 시간', '③ Preferred regular days & time')}</b>
          <span class="hint">${L('선생님이 가능한 요일·시간에서 고르세요. 정한 요일·시간은 1개월(4주) 고정 시간표로 진행됩니다.', 'Choose from the days and times your teacher is free. They stay fixed for one month (4 weeks).')}</span></div>
        <div class="lt-daychips">${CFG.weekdays.map(w => `<button type="button" class="lt-daychip ${ltReg.days.indexOf(Number(w.value)) >= 0 ? 'on' : ''}${daySet && !daySet[String(w.value)] ? ' dim' : ''}" data-lt-reg-day="${w.value}">${isEn() ? w.labelEn : w.label}</button>`).join('')}</div>
        <div class="field" style="margin-top:10px"><label>${L('시작 시간 (KST)', 'Start time (KST)')}</label>
          <select id="lt-reg-time"><option value="">${L('— 선택 —', '— Select —')}</option>${times.map(t => `<option value="${t}" ${t === ltReg.time ? 'selected' : ''}>${fmtTime(t)}</option>`).join('')}</select></div>
        <div class="lt-first-label" style="margin-top:14px"><b>${L('④ 희망 주당 횟수 · 수업 시간', '④ Weekly frequency · class length')}</b>
          <span class="hint">${L('수강료 정산에 쓰입니다. 요일을 고르면 고른 요일 수(주 N회)로 자동으로 맞춰지고, 필요하면 바꿀 수 있습니다.', 'Used for tuition settlement — it follows the number of days you pick, and you can change it.')}</span></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div class="field"><label>${L('주 몇 회', 'Classes per week')}</label>
            <select id="lt-weekly"><option value="0">${L('— 선택 —', '— Select —')}</option>${CFG.weeklyOptions.map(w => `<option value="${w}" ${w === ltWeekly ? 'selected' : ''}>${L(`주 ${w}회`, `${w}× a week`)}</option>`).join('')}</select></div>
          <div class="field"><label>${L('수업 시간', 'Class length')}</label>
            <select id="lt-minutes">${[30, 50].map(m => `<option value="${m}" ${m === ltMinutes ? 'selected' : ''}>${L(`${m}분`, `${m} min`)}</option>`).join('')}</select></div>
        </div>
        <p class="lt-pick-summary">${(ltReg.days.length || ltReg.time) ? `${L('희망 정규 수업', 'Regular classes')}: <b>${regularWhen(ltReg.days, ltReg.time)}</b>${ltWeekly ? ` · ${L(`주 ${ltWeekly}회`, `${ltWeekly}×/week`)}` : ''}${ltMinutes ? ` · ${L(`${ltMinutes}분`, `${ltMinutes} min`)}` : ''}` : L('요일과 시간을 골라 주세요.', 'Please choose the days and time.')}</p>
      </div>`;
    }

    /* 2·3순위 시간 칸 — 날짜가 ‘선택 없음’이면 시간 칸을 잠그고 ‘선택 없음’만 보여 줍니다. */
    const prefTimeHtml = (dateValue, pickTime) => {
      if (!dateValue) return `<option value="">${L('선택 없음', 'None')}</option>`;
      const sl = slotsForDate(dateValue);
      if (!sl.length) return `<option value="">${L('가능한 시간 없음', 'No time available')}</option>`;
      const def = (pickTime && sl.includes(pickTime)) ? pickTime : (sl.includes('19:00') ? '19:00' : sl[0]);
      return sl.map(t => `<option value="${t}" ${t === def ? 'selected' : ''}>${fmtTime(t)}</option>`).join('');
    };
    /* 2026-12-18 대표님 지시: 1순위만 가능한 학생이 2·3순위를 억지로 고르지 않도록
       첫 칸에 ‘선택 없음’을 두고 기본값으로 둡니다(날짜를 고르면 시간 칸이 열립니다). */
    const prefRow = (i) => {
      const dates = dateList();
      return `
      <div class="pref-row" data-pref-row="${i}">
        <span class="pref-rank">${isEn() ? `${i + 1}${['st', 'nd', 'rd'][i]} choice` : `${i + 1}순위`}</span>
        <select id="lt-date-${i}">
          <option value="" selected>${L(`${i + 1}순위 선택 없음`, `None — no ${i + 1}${['st', 'nd', 'rd'][i]} choice`)}</option>
          ${dates.map(d => `<option value="${d}">${fmtDate(d)}</option>`).join('')}
        </select>
        <select id="lt-time-${i}" disabled>${prefTimeHtml('')}</select>
      </div>`;
    };

    /* 선택한 선생님의 이력(프로필) 창으로 바로 가는 버튼 — ‘선생님 고르기’ 바로 아래.
       자동 배정일 때는 비활성으로 두고 고르면 열린다고 안내합니다. */
    function teacherDetailRow(id) {
      const tid = String(id || '');
      if (!tid) {
        return `<div class="lt-detail-row">
            <button type="button" class="btn btn-line btn-sm lt-detail-btn" disabled>${L('👩‍🏫 선택한 선생님 이력(프로필) 보기', '👩‍🏫 See the selected teacher’s profile')}</button>
            <span class="hint">${L('선생님을 한 분 고르시면 이력·경력·사진을 바로 볼 수 있습니다.', 'Choose one teacher and their profile opens from here.')}</span>
          </div>`;
      }
      if (!findBestTeacher(tid)) return '';
      return `<div class="lt-detail-row">
            <button type="button" class="btn btn-line btn-sm lt-detail-btn" data-lt-detail="${esc(tid)}">${L('👩‍🏫 선택한 선생님 이력(프로필) 보기', '👩‍🏫 See this teacher’s profile')}</button>
            <span class="hint">${L('이력·경력·사진을 보고 창을 닫으면 그대로 신청서로 돌아옵니다.', 'It opens over this form — close it to carry on where you were.')}</span>
          </div>`;
    }
    /* 희망 강사 — 카드에서 온 신청은 그 선생님으로 고정,
       일반 신청은 유형을 고르고 선생님 한 분을 선택합니다(2026-12-22 대표님 지시 — 한 명만 선택, 시간은 그 안에서). */
    function teacherPickHtml() {
      if (fixedTarget) {
        return `<div class="field"><label>${L('희망 강사', 'Preferred teacher')}</label>
           <div class="locked-teacher">👩‍🏫 <b>${esc(bestTeacherName(fixedTarget))}</b> <span>${esc(teacherTypeLabel(fixedTarget, true))}</span></div>
           <span class="hint">${isKoreanTutor(fixedTarget)
             ? L('한국어 수업은 대표강사 클라라 선생님이 맡습니다.', 'Korean classes are taught by Clara, our lead Korean teacher.')
             : (pickedTeacher ? L('카드에서 고른 선생님으로 신청합니다.', 'You are booking with the teacher you picked.')
               : L('선택하신 분야는 이 선생님이 맡습니다.', 'This subject is taught by the teacher shown.'))}</span>
           ${teacherDetailRow(fixedTarget.id)}
         </div>`;
      }
      const named = ltCandidates(curType, curSubject).map(t => t.name || L('대기 중인 선생님', 'Teacher on standby'));
      const cands = ltCandidates(curType, curSubject);
      const rate = teacherOf(curType).rate || {};
      return `<div class="field"><label>${L('희망 강사', 'Preferred teacher')} <span class="req">*</span></label>
            <select id="lt-type">${teacherTypesFor(curSubject).map(t => `<option value="${t.id}" ${t.id === curType ? 'selected' : ''}>${esc(typeName(t))}</option>`).join('')}</select>
            <span class="hint" id="lt-teacher-rate">${L('회당', 'Per class')} 30 ${L('분', 'min')} ${rateHTML(30, curType)} · 50 ${L('분', 'min')} ${rateHTML(50, curType)}</span>
          </div>
          <div class="field"><label>${L('선생님 고르기 (한 분만)', 'Choose one teacher')} <span class="req">*</span></label>
            <select id="lt-teacher">
              <option value="">${L('— 선생님을 한 분 골라 주세요 —', '— Choose one teacher —')}</option>
              ${cands.map((t, i) => `<option value="${esc(t.id)}" ${t.id === chosenId ? 'selected' : ''}>${esc(named[i])}</option>`).join('')}
            </select>
            <span class="hint">${cands.length
              ? L('무료 레벨테스트는 선생님 한 분만 선택합니다. 한 분을 고르시면 그 선생님이 가능한 시간 안에서 1·2·3순위 시간을 고릅니다.', 'A free level test is with one teacher only. Pick one teacher, then choose your 1st, 2nd and 3rd times within that teacher’s available schedule.')
              : L('지금은 이 유형에 대기 중인 선생님이 없습니다.', 'No teacher of this type is on standby right now.')}</span>
            ${teacherDetailRow(chosenId)}
          </div>`;
    }
    /* 한국어 수업 안내 — 대표강사 이름과 고정 가능 시간(KST)을 그대로 보여 줍니다. */
    const koreanNote = (koreanFocus || (claraOnly && fixedTarget && isKoreanTutor(fixedTarget)))
      ? `<p class="note-line lt-korean-note" id="lt-korean-note">🇰🇷 ${L(
        `한국어 수업은 대표강사 <b>${esc((koreanTutorCfg() || {}).name ? ((koreanTutorCfg().name || {}).ko || '클라라') : '클라라')}</b> 선생님이 맡습니다. 가능 시간(KST): <b>${esc(teacherTimesText(fixedTarget || clara).join(' · ') || '월·화·수 07:00~09:00 · 토 09:00~10:00, 21:00~23:00')}</b>`,
        `Korean classes are taught by <b>${esc(((koreanTutorCfg() || {}).name || {}).en || 'Clara')}</b>. Available times (KST): <b>${esc(teacherTimesText(fixedTarget || clara).join(' · ') || 'Mon–Wed 07:00–09:00 · Sat 09:00–10:00, 21:00–23:00')}</b>`)}</p>`
      : '';
    /* 시간 안내 문구 — 자동 배정/특정 선생님/대기 강사 0명(매칭 대기)을 구분합니다. */
    function timesHintHtml() {
      if (fixedTarget || chosenOne()) {
        return L('고른 선생님이 가능한 요일·시간만 보입니다. 1·2·3순위 모두 이 안에서 골라 주세요. 이미 예약된 시간은 빼 두었습니다.', 'Only this teacher’s available days and times are shown — choose all your 1st, 2nd and 3rd times from them. Already-booked slots are hidden.');
      }
      const cands = candidates();
      if (!cands.length) {
        return standbyPoolBusy
          ? L('선생님 가능 시간을 불러오고 있습니다. 잠시만 기다려 주세요.', 'Loading teacher availability — one moment please.')
          : L('지금은 조건에 맞는 대기 선생님이 없어 ‘매칭 대기’로 접수됩니다. 원하시는 시간을 그대로 골라 신청하시면, 원장님이 담당 선생님을 정해 연락드립니다.', 'No teacher is on standby for this subject yet, so your request is queued. Pick any time that suits you and the director will assign a teacher and get in touch.');
      }
      return L(`지금 대기 중인 선생님 ${cands.length}명이 가능한 시간만 보여 드립니다. 고르신 시간에 맞는 선생님이 바로 배정됩니다.`,
        `Showing the times ${cands.length === 1 ? 'your teacher is' : 'your teachers are'} free — you are matched right away.`);
    }
    function timesBlockHtml() {
      /* 강사가 0명인 트랙 — 시간을 열어 두면 신청이 들어가므로 1:1 문의로 안내합니다. */
      if (!fixedTarget && trackClosed(curType, curSubject)) {
        return `<div style="margin-top:8px">${trackClosedBox('in-modal')}</div>`;
      }
      /* 처음 불러오는 중에는 자유 시간표를 먼저 보여 주면 고를 수 없는 시간이 섞이므로 대기 안내만 봅니다. */
      /* 클라라(한국어 대표강사) 한 분으로 고정된 신청은 가능 시간을 config.js 에서 바로 읽으므로
         대기 강사 명부를 기다리지 않고 시간표를 바로 보여 줍니다. */
      if (standbyPool === null && standbyPoolBusy && liveOn() && !(fixedTarget && isKoreanTutor(fixedTarget))) {
        return `<div class="notice-box info" style="margin-top:8px"><strong>${L('선생님 가능 시간을 불러오고 있습니다', 'Loading teacher availability')}</strong>
          <p>${L('잠시만 기다려 주세요. 대기 중인 선생님이 열어 둔 시간이 곧 표시됩니다.', 'One moment — the times your teachers are free will appear shortly.')}</p></div>`;
      }
      /* 2026-12-22 대표님 지시: 선생님 한 분을 고르기 전에는 시간표를 열지 않고 먼저 선택을 안내합니다. */
      if (needPickTeacher()) {
        return `<div class="notice-box info" style="margin-top:8px"><strong>${L('선생님을 한 분 골라 주세요', 'Please choose one teacher first')}</strong>
          <p>${L('무료 레벨테스트는 선생님 한 분만 선택합니다. 위에서 선생님을 고르면 그 선생님이 가능한 날짜·시간만 보이고, 그 안에서 1·2·3순위를 고를 수 있습니다.', 'A free level test is with one teacher. Pick a teacher above and only their available dates and times appear — choose your 1st, 2nd and 3rd times from them.')}</p></div>`;
      }
      const dates = dateList();
      if (!dates.length) {
        return `<div class="notice-box info" style="margin-top:8px"><strong>${L('지금은 2주 안에 가능한 시간이 없습니다', 'No open time in the next two weeks')}</strong>
          <p>${L('그래도 신청하시면 선생님이 시간을 맞춰 연락드립니다. 다른 선생님을 고르셔도 됩니다.', 'You can still send the request and the teacher will get in touch; you may also choose another teacher.')}</p></div>
          <p class="note-line" style="margin-top:8px">${timesHintHtml()}</p>`;
      }
      return `${kstLine()}
        ${firstPickHtml()}
        <div class="pref-block"><div class="lt-first-label" style="margin-top:14px"><b>${L('2·3순위 (선택)', '2nd & 3rd choice (optional)')}</b> <span class="hint">${L('1순위만 가능해도 됩니다. 다른 시간도 가능하면 함께 남겨 주세요 — 고르지 않으려면 ‘선택 없음’ 그대로 두세요.', 'Your first choice alone is fine. Add another time if it also works — or leave it on “None”.')}</span></div>${[1, 2].map(i => prefRow(i)).join('')}</div>
        <p class="note-line" style="margin-top:10px">${timesHintHtml()}</p>`;
    }
    /* 희망 강사 칸 + 시간표를 한 덩어리로 — 유형·선생님·분야를 바꾸면 이 부분만 다시 그립니다. */
    function dynHtml() {
      return `<div class="form-grid">${teacherPickHtml()}</div>
        ${timesBlockHtml()}
        ${needPickTeacher() ? '' : regBlockHtml()}`;
    }

    const root = openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <h2>${L('무료 레벨테스트 신청', 'Free level test')}</h2>
      <p class="modal-sub">${L('10~15분 정도 걸립니다. 선생님 한 분을 고르고, 그 선생님이 가능한 시간 안에서 1·2·3순위를 남겨 주시면 24시간 안에 확정해 연락드려요.',
        'It takes about 10–15 minutes. Choose one teacher, then leave up to three times from that teacher’s available schedule and we confirm one within 24 hours.')}</p>
      <div class="lt-trust">
        <ol class="lt-trust-steps">
          <li>① ${L('무료 레벨테스트 10~15분', 'Free level test 10–15 min')}</li>
          <li>② ${L('1:1 맞춤 결과지 수령', '1:1 personal result sheet')}</li>
          <li>③ ${L('원할 때만 등록, 강제 결제 없음', 'Enrol only if you want — no forced payment')}</li>
        </ol>
        <p class="lt-trust-for"><b>${L('추천 대상', 'Recommended')}</b> ${L('파닉스 · 초등 · 성인 회화', 'Phonics · Elementary · Adult conversation')}</p>
      </div>
      <form class="modal-form" id="lt-form">
        <div class="form-grid">
          <div class="field"><label>${L('이름', 'Name')} <span class="req">*</span></label><input id="lt-name" type="text" placeholder="${L('예) 김민준', 'e.g. Maria Santos')}" value="${esc(preset.name || '')}" /></div>
          <div class="field"><label>${L('연락처', 'Phone')} <span class="req">*</span></label><input id="lt-phone" type="tel" placeholder="010-0000-0000" value="${esc(preset.phone || '')}" /></div>
          <div class="field full"><label>${L('이메일 (레벨테스트 결과지를 받을 주소)', 'Email (where your level test result goes)')} <span class="req">*</span></label><input id="lt-email" type="email" placeholder="${L('예) hong@example.com', 'e.g. maria@example.com')}" value="${esc(preset.email || '')}" autocomplete="email" spellcheck="false" />
            <span class="hint">${L('결과지는 담당 선생님이 작성해 이 주소로 보내 드립니다.', 'Your teacher writes the result and it is sent to this address.')}</span></div>
          <div class="field full lt-learner-card" id="lt-learner-card">
            <div class="lt-learner-head"><b>🎯 ${L('수업 대상', 'Who takes the class')} <span class="req">*</span></b><span class="hint">${L('누가 수업을 받나요? 이름·연락처는 신청자(보호자) 기준이고, 자녀·가족이면 학습자 정보를 적어 주세요.', 'Who will take the classes? Name and phone are for the applicant; add the learner’s details for a child or family member.')}</span></div>
            <div class="lt-who" id="lt-who" role="radiogroup" aria-label="${L('수업 대상', 'Who takes the class')}">
              <button type="button" class="lt-who-opt${learnerSame ? ' on' : ''}" role="radio" aria-checked="${learnerSame ? 'true' : 'false'}" data-lt-who="same"><b><span aria-hidden="true">👤</span> ${L('신청자 본인', 'Myself')}</b><small>${L('제가 직접 수업 받아요', 'I will take the classes')}</small></button>
              <button type="button" class="lt-who-opt${learnerSame ? '' : ' on'}" role="radio" aria-checked="${learnerSame ? 'false' : 'true'}" data-lt-who="family"><b><span aria-hidden="true">👨‍👩‍👧</span> ${L('자녀·가족 수업', 'Child or family')}</b><small>${L('자녀·가족이 수업 받아요', 'A child or family member will')}</small></button>
            </div>
            <div class="form-grid lt-family-fields" id="lt-family-fields"${learnerSame ? ' hidden' : ''}>
              <div class="field"><label for="lt-learner-name">${L('학습자 이름', 'Learner’s name')} <span class="req">*</span></label><input id="lt-learner-name" type="text" placeholder="${L('예: 강민수', 'e.g. Minsu Kang')}" value="${esc(preset.learnerName || '')}" autocomplete="off" /></div>
              <div class="field"><label for="lt-learner-rel">${L('신청자와의 관계', 'Relationship')}</label>
                <select id="lt-learner-rel">${LT_REL_OPTS.map(r => `<option value="${r.v}" ${String(preset.learnerRelation || '자녀') === r.v ? 'selected' : ''}>${isEn() ? r.en : r.ko}</option>`).join('')}</select>
              </div>
            </div>
            <div class="field lt-age-block">
              <label for="lt-age">${L('학생 나이 · 학년', 'Student’s age · grade')} <span class="req">*</span></label>
              <div class="lt-agechips" role="group" aria-label="${L('나이 빠른 선택', 'Quick pick age group')}">
                ${[['유아', 'Preschool'], ['초등', 'Elementary'], ['중·고등', 'Middle·High'], ['성인', 'Adult']].map(([k, e]) => { const lab = L(k, e); return `<button type="button" class="lt-agechip" data-lt-age-chip="${esc(lab)}">${esc(lab)}</button>`; }).join('')}
              </div>
              <input id="lt-age" type="text" placeholder="${L('예: 초등 5학년 / 18세 / 성인', 'e.g. Grade 5 · age 18 · adult')}" value="${esc(preset.age || '')}" />
              <span class="hint">${L('담당 선생님이 수업을 준비하는 데 꼭 필요해요. 위 칩을 누르거나 학년·나이 중 편한 것만 적어 주세요.', 'Your teacher needs this to prepare the lesson. Tap a chip above, or write a grade or an age.')}</span>
            </div>
          </div>
          <div class="field full"><label>${L('관심 분야', 'Subject you want')}</label>
            <select id="lt-focus">${visibleSubjects().map(s => `<option value="${s.id}" ${s.id === focusId ? 'selected' : ''}>${esc(bi(s, 'name'))}</option>`).join('')}</select>
          </div>
          <div class="field full" id="lt-dyn">${dynHtml()}</div>
          ${koreanNote ? `<div class="full" style="grid-column:1/-1">${koreanNote}</div>` : ''}
          <div class="field full" id="lt-focus-custom-wrap" style="display:none">
            <label>${L('관심 분야 (직접 작성)', 'Subject (write your own)')} <span class="req">*</span></label>
            <input id="lt-focus-custom" type="text" placeholder="${L('예) 비즈니스 이메일, 내신 서술형 대비', 'e.g. Korean for work, K-drama conversation')}" value="${esc(preset.focusCustom || '')}" />
          </div>
        </div>
        <div class="field full" style="margin-top:14px"><label>${L('하고 싶은 말', 'Anything you would like to add')}</label><textarea id="lt-note" placeholder="${L('예) 서술형을 어려워해요. 문장 쓰는 걸 같이 봐 주세요.', 'e.g. I can read Hangul but I freeze when speaking.')}">${esc(preset.note || '')}</textarea></div>
        <p class="lt-48h">${L('※ 결과지 전송 후 7일 이내 미등록 시 재신청은 유료 테스트(5,000원)로 진행됩니다.', '※ If you do not enroll within 7 days after receiving your level test result, re-application requires a paid test (KRW 5,000).')}</p>
        <div class="modal-foot" style="margin-top:4px">
          <button type="button" class="btn btn-line" data-close>${L('취소', 'Cancel')}</button>
          <button type="submit" class="btn btn-primary" ${(!fixedTarget && trackClosed(curType, curSubject)) ? 'disabled' : ''}>${L('신청하기', 'Send request')}</button>
        </div>
      </form>`, { center: true, wide: true });

    const focusSel = $('#lt-focus', root);
    const showCustom = () => {
      const w = $('#lt-focus-custom-wrap', root);
      if (w) w.style.display = focusSel.value === 'etc' ? '' : 'none';
    };
    showCustom();
    focusSel.addEventListener('change', () => {
      showCustom();
      /* 한국어 분야를 고르면 대표강사 클라라 한 분(고정 시간)으로 다시 그리고,
         영어 분야로 바꾸면 다시 강사 유형을 고를 수 있게 돌려놓습니다. */
      const nowKorean = isKoreanSubject(focusSel.value);
      if (nowKorean !== koreanFocus) {
        const val = id => { const el = $(id, root); return el ? el.value : ''; };
        openLevelTest(null, {
          focusId: focusSel.value,
          name: val('#lt-name'), phone: val('#lt-phone'), email: val('#lt-email'), age: val('#lt-age'),
          learnerSame, learnerName: val('#lt-learner-name'), learnerRelation: val('#lt-learner-rel'),
          note: val('#lt-note'), focusCustom: val('#lt-focus-custom'),
          pickDate: ltPickDate, pickTime: ltPickTime, prefStart: ltStart, prefDays: ltReg.days.slice(), prefTime: ltReg.time,
          prefWeekly: ltWeekly, prefMinutes: ltMinutes,
          /* 한국어 상담에서 영어 분야로 돌아오면 유형은 기본값부터 다시 고르게 합니다. */
          teacherType: koreanFocus ? (CFG.defaultTeacherType || curType) : curType,
          chosenTeacherId: chosenId
        });
      } else {
        /* 같은 언어 안에서 분야만 바뀐 경우 — 그 분야를 가르치는 대기강사 시간으로 다시 채웁니다. */
        curSubject = focusSel.value;
        if (chosenId && !ltCandidates(curType, curSubject).some(t => t.id === chosenId)) chosenId = '';
        paint();
      }
    });

    /* 수업 대상 — 신청자 본인(기본) / 자녀·가족 수업 전환 (2026-12-26 대표님 지시) */
    const whoWrap = $('#lt-who', root);
    const familyBox = $('#lt-family-fields', root);
    const ageIn = $('#lt-age', root);
    function paintLearner() {
      $$('[data-lt-who]', root).forEach(b => {
        const on = learnerSame ? b.dataset.ltWho === 'same' : b.dataset.ltWho === 'family';
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      if (familyBox) familyBox.hidden = learnerSame;
      const v = ageIn ? ageIn.value.trim() : '';
      $$('.lt-agechip', root).forEach(c => {
        const cv = c.dataset.ltAgeChip || '';
        c.classList.toggle('on', !!cv && v.indexOf(cv) === 0);
      });
    }
    if (whoWrap) whoWrap.addEventListener('click', ev => {
      const b = ev.target && ev.target.closest ? ev.target.closest('[data-lt-who]') : null;
      if (!b) return;
      learnerSame = b.dataset.ltWho !== 'family';
      paintLearner();
      if (!learnerSame) { const ni = $('#lt-learner-name', root); if (ni && !ni.value) ni.focus(); }
    });
    $$('.lt-agechip', root).forEach(c => c.addEventListener('click', () => {
      if (!ageIn) return;
      ageIn.value = c.dataset.ltAgeChip || '';
      ageIn.focus();
      paintLearner();
    }));
    if (ageIn) ageIn.addEventListener('input', paintLearner);
    paintLearner();

    /* 희망 강사 칸·시간표 다시 그리기 — 유형·선생님을 바꾸거나 대기강사 명부가 늦게 도착했을 때 */
    const dyn = $('#lt-dyn', root);
    function paint() {
      if (!dyn || !document.body.contains(dyn)) return;
      /* 분야를 바꿔 고른 유형이 그 수업에 없으면(예: 국내 거주 차단) 열려 있는 유형으로 돌립니다. */
      if (!fixedTarget) {
        const allowed = teacherTypesFor(curSubject);
        if (allowed.length && !allowed.some(t => t.id === curType)) {
          curType = allowed[0].id;
          if (chosenId && !ltCandidates(curType, curSubject).some(t => t.id === chosenId)) chosenId = '';
        }
      }
      const prev = [1, 2].map(i => {
        const d = $(`#lt-date-${i}`, root);
        const t = $(`#lt-time-${i}`, root);
        return (d && t) ? { date: d.value, time: t.value } : null;
      });
      dyn.innerHTML = dynHtml();
      /* 강사 준비 중 트랙이면 신청 버튼도 잠급니다. */
      const submitBtn = $('#lt-form button[type="submit"]', root);
      if (submitBtn) {
        submitBtn.disabled = !fixedTarget && trackClosed(curType, curSubject);
        submitBtn.setAttribute('aria-disabled', submitBtn.disabled ? 'true' : 'false');
      }
      [1, 2].forEach(i => {
        const p = prev[i - 1];
        const d = $(`#lt-date-${i}`, root);
        const t = $(`#lt-time-${i}`, root);
        if (!p || !d || !t || !p.date) return;   /* ‘선택 없음’으로 둔 칸은 그대로 */
        if (!Array.prototype.some.call(d.options, o => o.value === p.date)) return;
        d.value = p.date;
        t.disabled = !slotsForDate(p.date).length;
        t.innerHTML = prefTimeHtml(p.date, p.time);
      });
    }
    ltRepaint = paint;

    /* 유형·선생님·날짜를 바꾸면 그에 맞는 시간만 다시 채웁니다. */
    if (dyn) dyn.addEventListener('click', ev => {
      const closest = sel => (ev.target && ev.target.closest ? ev.target.closest(sel) : null);
      /* ① 달력의 날짜·시간 버튼 */
      const pick = closest('[data-lt-pick]');
      if (pick) { ltPickDate = pick.dataset.ltPick; ltPickTime = ''; paint(); return; }
      const slotBtn = closest('[data-lt-slot]');
      if (slotBtn) {
        const parts = String(slotBtn.dataset.ltSlot || '').split('|');
        ltPickDate = parts[0] || ltPickDate; ltPickTime = parts[1] || '';
        paint();
        return;
      }
      /* ③ 정규 수업 요일 */
      const regDay = closest('[data-lt-reg-day]');
      if (regDay) {
        const v = Number(regDay.dataset.ltRegDay);
        const i = ltReg.days.indexOf(v);
        if (i >= 0) ltReg.days.splice(i, 1); else ltReg.days.push(v);
        ltReg.days.sort((a, b) => a - b);
        if (!ltWeeklyManual) ltWeekly = ltReg.days.length;
        paint();
        return;
      }
      const b = closest('[data-lt-detail]');
      if (!b || b.disabled) return;
      const id = b.dataset.ltDetail;
      if (!id) return;
      /* 신청서는 그대로 두고 프로필 창만 위에 겹쳐 엽니다 — 닫으면 쓰던 신청서로 돌아옵니다. */
      if (!openTeacherDetail(id, { stack: true })) {
        toast(L('선생님 이력을 찾지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 'We could not open that teacher’s profile — please try again in a moment.'), 'err');
      }
    });
    if (dyn) dyn.addEventListener('change', ev => {
      const el = ev.target;
      const id = (el && el.id) ? el.id : '';
      if (id === 'lt-type') {
        curType = el.value;
        if (chosenId && !ltCandidates(curType, curSubject).some(t => t.id === chosenId)) chosenId = '';
        paint();
        return;
      }
      if (id === 'lt-teacher') {
        chosenId = el.value || '';
        paint();
        return;
      }
      if (id === 'lt-start') { ltStart = String(el.value || ''); return; }
      if (id === 'lt-reg-time') { ltReg.time = String(el.value || ''); paint(); return; }
      if (id === 'lt-weekly') { ltWeekly = Number(el.value) || 0; ltWeeklyManual = true; paint(); return; }
      if (id === 'lt-minutes') { ltMinutes = Number(el.value) === 50 ? 50 : 30; return; }
      const m = /^lt-date-(\d+)$/.exec(id);
      if (!m) return;
      const tSel = $(`#lt-time-${m[1]}`, root);
      if (!tSel) return;
      /* ‘선택 없음’을 고르면 시간 칸을 잠그고, 날짜를 고르면 그 날 가능한 시간을 채웁니다. */
      tSel.disabled = !el.value || !slotsForDate(el.value).length;
      tSel.innerHTML = prefTimeHtml(el.value, tSel.value);
    });

    $('#lt-form', root).addEventListener('submit', ev => {
      ev.preventDefault();
      /* 2026-12-16: 신청 버튼을 한 번 누르면 응답이 올 때까지 잠급니다 — 연타로 같은
         신청이 여러 번 등록되고 메일이 여러 번 나가던 문제(이어인 3건 · 5통)를 막습니다. */
      const sendBtn = $('#lt-form button[type="submit"]', root);
      if (sendBtn && (sendBtn.dataset.busy === '1' || sendBtn.disabled)) return;
      /* 강사 준비 중 트랙은 신청을 받지 않습니다(대표님 지시 2026-12-13). */
      if (!fixedTarget && trackClosed(curType, curSubject)) {
        toast(L('현재 강사 준비 중입니다. 1:1 카카오톡 채널로 문의해 주세요.', 'A teacher for this class is being prepared — please message us on KakaoTalk 1:1 chat.'), 'err');
        return;
      }
      if (needPickTeacher()) { toast(L('선생님을 한 분 골라 주세요.', 'Please choose one teacher.'), 'err'); return; }
      const name = $('#lt-name', root).value.trim();
      const phone = $('#lt-phone', root).value.trim();
      if (name.length < 2 || !/^[0-9()+\-\s]{9,}$/.test(phone)) { toast(L('이름과 연락처를 확인해 주세요.', 'Please check your name and phone number.'), 'err'); return; }
      /* 레벨테스트 결과지를 보낼 이메일 — 대표님 지시(2026-12-13)로 필수입니다. */
      const ltEmail = $('#lt-email', root) ? $('#lt-email', root).value.trim() : '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ltEmail)) {
        toast(L('레벨테스트 결과지를 받으실 이메일 주소를 적어 주세요.', 'Please enter the email address where we send your level test result.'), 'err');
        return;
      }
      /* 수업 대상이 자녀·가족이면 학습자 이름 필수 (2026-12-26 대표님 지시) */
      const learnerNameVal = learnerSame ? '' : ((($('#lt-learner-name', root) || {}).value || '').trim());
      if (!learnerSame && !learnerNameVal) {
        toast(L('학습자 이름을 적어 주세요.', 'Please enter the learner’s name.'), 'err');
        const ni = $('#lt-learner-name', root); if (ni) ni.focus();
        return;
      }
      const learnerAgeVal = ($('#lt-age', root) ? $('#lt-age', root).value.trim() : '');
      if (!learnerAgeVal) {
        toast(L('학생 나이·학년을 적어 주세요. (예: 초등 5학년 / 18세 / 성인)', 'Please enter the student’s age or grade (e.g. Grade 5, 18, adult).'), 'err');
        const ai = $('#lt-age', root); if (ai) ai.focus();
        return;
      }
      const learnerRelVal = learnerSame ? '' : (($('#lt-learner-rel', root) || {}).value || '자녀');
      const focusId = focusSel.value;
      const subject = CFG.subjects.find(s => s.id === focusId) || visibleSubjects()[0] || CFG.subjects[0];
      const focusCustom = $('#lt-focus-custom', root).value.trim();
      if (subject.custom && focusCustom.length < 2) { toast(L('관심 분야를 직접 적어 주세요.', 'Please describe the subject you want.'), 'err'); return; }
      const teacherTypeId = fixedTarget ? fixedTarget.type : curType;
      const teacher = teacherOf(teacherTypeId);
      /* 특정 선생님 — 카드에서 고른 선생님이나 드롭다운에서 이름을 고른 경우 */
      const chosen = (!fixedTarget && chosenOne()) ? chosenOne() : null;
      const specific = fixedTarget
        ? { id: String(fixedTarget.id || ''), name: bestTeacherName(fixedTarget), nameEn: (fixedTarget.name || {}).en || (fixedTarget.name || {}).ko || '' }
        : (chosen ? { id: String(chosen.id), name: poolTeacherName(chosen), nameEn: poolTeacherName(chosen) } : null);
      const hasDates = !!dateList().length;
      const selOf = i => { const d = $(`#lt-date-${i}`, root); const t = $(`#lt-time-${i}`, root); return (d && t) ? { date: d.value, time: t.value } : null; };
      const prefs = hasDates ? [{ date: ltPickDate, time: ltPickTime }].concat([1, 2].map(selOf)).filter(Boolean) : [];
      /* 1·2·3순위 중 같은 시간이 겹치면 앞 순위만 남깁니다(막지 않고 도와줍니다). */
      const filled = [];
      prefs.forEach(p => {
        if (!p.date || !p.time) return;
        const k = `${p.date}|${p.time}`;
        if (filled.some(f => `${f.date}|${f.time}` === k)) return;
        filled.push(p);
      });
      if (hasDates && !filled.length) { toast(L('1순위 시간을 골라 주세요.', 'Please choose a time for your first choice.'), 'err'); return; }
      /* 위 확인을 모두 통과한 뒤에 버튼을 잠급니다(입력 오류는 그대로 고칠 수 있게). */
      if (sendBtn) {
        sendBtn.dataset.busy = '1';
        sendBtn.disabled = true;
        sendBtn.innerHTML = '⏳ ' + L('신청 중…', 'Sending…');
      }
      const item = {
        id: uid('lt'), name, phone,
        email: ltEmail,
        age: learnerAgeVal || '-',
        learnerSame,
        learnerName: learnerNameVal,
        learnerRelation: learnerRelVal,
        learnerAge: learnerAgeVal,
        focus: subject.name,
        focusId,
        focusCustom: subject.custom ? focusCustom : '',
        teacherType: teacherTypeId,
        teacherTypeName: teacher.name,
        teacherId: specific ? specific.id : '',
        teacherName: specific ? specific.name : '',
        prefs: filled,
        note: refTaggedNote($('#lt-note', root).value),
        status: 'new', confirmed: null, adminNote: '', createdAt: new Date().toISOString()
      };
      state.levelTests.push(item);
      if (liveOn()) {
        liveCall('submitLevelTest', {
          name, contact: phone, email: ltEmail, program: focusId, programName: bi(subject, 'name'),
          teacherType: teacherTypeId, duration: 30,
          teacherId: specific ? specific.id : '',
          requestedTeacherName: specific ? specific.name : '',
          /* 날짜까지 함께 보냅니다 — 강사 화면에 ‘12/22 (화) 12:30’처럼 실제 날짜가 보이게. */
          prefs: filled.map(p => ({ weekday: parseDate(p.date).getDay(), time: p.time, date: p.date })),
          note: item.note,
          prefStart: ltStart,
          prefDays: ltReg.days,
          prefTime: ltReg.time,
          prefWeekly: ltWeekly,
          prefMinutes: ltMinutes,
          learnerSame: learnerSame ? 'Y' : 'N',
          learnerName: learnerNameVal,
          learnerRelation: learnerRelVal,
          learnerAge: learnerAgeVal,
          lang: isEn() ? 'en' : 'ko'
        }).then(res => {
          if (!res) return;
          /* 서버가 거절한 신청(예: 같은 연락처로 이미 진행 중인 무료 레벨테스트) — 방금 저장한 로컬 신청을 지우고 안내 */
          if (res.ok === false) {
            state.levelTests = (state.levelTests || []).filter(x => x.id !== item.id);
            save();
            const t = res.activeTest || {};
            const tn = String(t.teacherName || t.matchedTeacherName || t.requestedTeacherName || '');
            const stK = String(t.status || '');
            const stTxt = stK === 'confirmed' ? L('시간 확정', 'Time confirmed')
              : (stK === 'matched' ? L('선생님 배정 · 시간 확정 전', 'Teacher assigned · time not confirmed yet')
                : L('선생님 배정 대기', 'Waiting for a teacher'));
            const isAct = res.error === 'active_leveltest';
            const isSlot = res.error === 'slot_taken';
            const title = isAct ? L('이미 진행 중인 무료 레벨테스트가 있습니다', 'You already have a free level test in progress')
              : (isSlot ? L('이미 예약된 시간입니다', 'That time is already booked')
                : L('신청을 접수하지 못했습니다', 'We could not take your request'));
            const detail = isAct
              ? L(`${tn ? `<b>${esc(tn)}</b> 선생님과 ` : ''}진행 중인 신청이 있습니다.<br /><b>${esc(t.testId || '')}</b> · ${esc(stTxt)}<br />${tn ? `시간을 바꾸거나 다른 선생님으로 바꾸려면 ` : '다른 선생님으로 바꾸려면 '}샤온잉글리쉬 카카오톡 채널로 문의해 주세요.`,
                `${tn ? `Your active request is with <b>${esc(tn)}</b>.` : 'Your request is already with us.'}<br /><b>${esc(t.testId || '')}</b> · ${esc(stTxt)}<br />To change your time within that teacher’s available schedule or switch teachers, message the ShaOn English KakaoTalk channel.`)
              : (isSlot
                ? L(`선택하신 <b>${esc(res.slot || '')}</b> 시간은 이미 다른 레벨테스트가 잡혀 있어 신청할 수 없습니다. 다른 시간을 골라 신청해 주세요.`,
                  `The time <b>${esc(res.slot || '')}</b> (KST) is already taken by another level test. Please choose another time.`)
                : esc(res.message || L('잠시 후 다시 시도해 주세요.', 'Please try again in a moment.')));
            root.innerHTML = `<div class="modal-back mid"><div class="modal centered">
              <div class="done-ico" style="margin:0 auto 18px;background:#fff5e0;color:#b7791f">!</div>
              <h2 style="text-align:center;padding:0">${title}</h2>
              <p style="text-align:center;color:var(--muted);font-size:14px;margin-top:8px;line-height:1.7">${detail}</p>
              <div class="modal-foot" style="justify-content:center">
                <button class="btn btn-primary" data-close>${L('확인', 'OK')}</button>
              </div>
            </div></div>`;
            $$('[data-close]', root).forEach(b => b.addEventListener('click', closeModal));
            const back2 = $('.modal-back', root);
            if (back2) back2.addEventListener('click', e => { if (e.target === back2) closeModal(); });
            return;
          }
          const box = $('#lt-live-result', root);
          if (!box) return;
          if (res.duplicate) {
            box.innerHTML = `<div class="live-match-box waiting"><h3>${L('이미 접수된 신청입니다', 'This request is already in')}</h3><p style="font-size:13px;color:#6b768c">${L('같은 시간으로 이미 신청이 들어와 있습니다. 담당 선생님이 시간을 확정하면 알려 드립니다.', 'The same request is already with us. We will let you know as soon as your teacher confirms a time.')}</p></div>`;
          } else if (res.ok && res.matched && res.levelTest) {
            const nm = esc(res.levelTest.matchedTeacherName || '');
            box.innerHTML = `<div class="live-match-box"><h3>${L(`✅ ${nm} 선생님이 배정되었습니다`, `✅ Your teacher is ${nm}`)}</h3><p style="font-size:13px;color:#4a5568">${esc(preferredTimeLang(res.levelTest))} <b>(KST)</b> · ${L('원장님 확인 후 최종 확정됩니다.', 'Confirmed once the director reviews it.')}</p>${roomLinkRow(res.levelTest.roomName)}</div>`;
          } else {
            box.innerHTML = `<div class="live-match-box waiting"><h3>${L('⏳ 매칭 대기', '⏳ Waiting for a teacher')}</h3><p style="font-size:13px;color:#6b768c">${L('지금은 조건에 맞는 대기 강사가 없습니다. 원장님이 담당 강사를 정해 연락드립니다.', 'No teacher is on standby for that time right now. The director will assign one and get in touch with you.')}</p></div>`;
          }
        }).catch(() => {});
      }
      log(`무료 레벨테스트 신청: ${name} (${specific ? specific.name : `${teacher.name} · 자동 배정`} · ${item.prefs[0] ? `${fmtDate(item.prefs[0].date)} ${fmtTime(item.prefs[0].time)}` : '시간 미정'} · ${item.prefs.length}개 시간)`);
      save();
      const headLine = specific
        ? L(`${esc(name)} 님, <b>${esc(specific.name)}</b> 선생님과의 데모수업 시간을 아래 중에서 정해 드립니다.`,
          `${esc(name)}, we will confirm one of these times with <b>${esc(specific.nameEn || specific.name)}</b>.`)
        : L(`${esc(name)} 님, 신청하신 시간에 맞는 선생님을 배정해 드립니다.`,
          `${esc(name)}, we will assign a teacher for the time you chose.`);
      const learnerLine = ltLearnerLabel({ learnerSame: learnerSame ? 'Y' : 'N', learnerName: learnerNameVal, learnerAge: learnerAgeVal, learnerRelation: learnerRelVal }, isEn());
      root.innerHTML = `<div class="modal-back mid"><div class="modal centered">
        <div class="done-ico" style="margin:0 auto 18px">✓</div>
        <h2 style="text-align:center;padding:0">${L('신청되었습니다', 'Your request is in')}</h2>
        <p style="text-align:center;color:var(--muted);font-size:14px;margin-top:8px">${headLine}<br />${filled.length ? filled.map((p, i) => `${L(`${i + 1}순위`, `#${i + 1}`)} ${fmtDate(p.date)} ${fmtTime(p.time)}`).join('<br />') : L('희망 시간은 선생님과 따로 맞춥니다.', 'The time will be arranged with your teacher.')}${(ltStart || ltReg.days.length || ltReg.time) ? `<br />${L('희망 정규 수업', 'Regular classes')}: ${regularWhen(ltReg.days, ltReg.time)}${ltStart ? ` · ${L('시작일', 'start')} ${fmtDate(ltStart)}` : ''}` : ''}${learnerLine ? `<br />${L('수업 대상', 'Learner')}: <b>${esc(learnerLine)}</b>` : ''}<br /><br />${L('24시간 안에 연락드릴게요.', 'We will be in touch within 24 hours.')}</p>
        <div id="lt-live-result"></div>
        ${isPhonicsId(subject.id) ? `<div style="margin:16px 0 0;text-align:left">${phonicsBuyCard()}</div>` : ''}
        <div class="modal-foot" style="justify-content:center">
          <button class="btn btn-primary" data-close>${L('확인', 'OK')}</button>
          <a class="btn btn-line" href="#/apply" data-close>${L('수강권 보기', 'See plans')}</a>
        </div>
      </div></div>`;
      $$('[data-close]', root).forEach(b => b.addEventListener('click', closeModal));
      const back = $('.modal-back', root);
      if (back) back.addEventListener('click', e => { if (e.target === back) closeModal(); });
    });
  }

  const POLICIES = {
    privacy: {
      title: '개인정보처리방침',
      titleEn: 'Privacy policy',
      body: `
        <p><b>1. 수집하는 정보</b><br />이름, 연락처, 연령·학년, 수업 목표, 입금자명, 수강 기록(예약·피드백)</p>
        <p><b>2. 이용 목적</b><br />레벨테스트 및 상담, 수업 운영과 예약 관리, 입금 확인, 피드백 제공</p>
        <p><b>3. 보유 기간</b><br />수강 종료 후 5년(전자상거래 등에서의 소비자보호에 관한 법률에 따른 계약·대금결제 기록). 상담만 받은 경우 1년.</p>
        <p><b>4. 제3자 제공</b><br />수업 진행을 위해 사이트에 내장된 화상 수업방(Jitsi Meet)을 사용하며, 이때 표시 이름과 수업 시간만 사용합니다. 그 외에는 제공하지 않습니다.</p>
        <p><b>5. 동의 거부</b><br />동의하지 않을 수 있으나, 이 경우 수강 신청과 수업 진행이 어렵습니다.</p>
        <p style="color:var(--muted);font-size:12.5px">문의: ${CFG.business.email}</p>`,
      bodyEn: `
        <p><b>1. What we collect</b><br />Name, phone number, age or level, learning goal, name on the bank transfer, and class records (bookings and feedback).</p>
        <p><b>2. Why we use it</b><br />Level test and consultation, running classes and managing bookings, confirming payment, and writing feedback.</p>
        <p><b>3. How long we keep it</b><br />Five years after the course ends, as required for contract and payment records under Korean e-commerce law. One year if you only took a consultation.</p>
        <p><b>4. Sharing with others</b><br />Classes run in the video room built into this site (Jitsi Meet); only your display name and class time are used there. Nothing else is shared.</p>
        <p><b>5. If you do not agree</b><br />You may refuse, but we then cannot take your application or run your classes.</p>
        <p style="color:var(--muted);font-size:12.5px">Contact: ${CFG.business.email}</p>`
    },
    terms: {
      title: '이용약관',
      titleEn: 'Terms of use',
      body: `
        <p><b>1. 서비스</b><br />${CFG.brand.ko}은 1:1 30분·50분 화상 수업(영어·한국어)을 제공합니다. 수업은 이 사이트에 내장된 화상 수업방에서 진행됩니다.</p>
        <p><b>2. 신청과 결제</b><br />수강 신청 후 계좌이체로 결제하며, 입금 확인 후 수업권이 활성화됩니다.</p>
        <p><b>3. 예약과 변경</b><br />고정 수업 1회와 추가 예약으로 운영됩니다. 수업 하루 전(24시간 전)까지 ‘내 강의실’의 강사 가능 시간표에서 다른 요일·시간을 클릭해 시간 변경·연기가 가능하며, 연기 시 보강 쿠폰이 발급됩니다. <b>당일 취소는 불가하며 환불되지 않습니다.</b></p>
        <p><b>4. 환불</b><br />${CFG.notes.refund}</p>
        <p><b>5. 수업권 유효기간</b><br />수강권은 결제한 기간 동안 사용하며, 남은 횟수의 연장은 문의해 주세요.</p>
        <p style="color:var(--muted);font-size:12.5px">사업자: ${CFG.business.company} · 대표 ${CFG.business.owner} · ${CFG.business.bizNo}</p>`,
      bodyEn: `
        <p><b>1. The service</b><br />${CFG.brand.en} gives one-to-one classes of 30 or 50 minutes, in English or Korean, in the video room built into this site.</p>
        <p><b>2. Enrolment and payment</b><br />You apply, then pay by bank transfer. Your class credits start once the transfer is confirmed.</p>
        <p><b>3. Booking and changes</b><br />Your plan is one regular class plus additional bookings. Up to 24 hours before a class you can move or postpone it in My Classroom by checking your teacher’s available times and clicking another day and time; postponing issues a make-up ticket. <b>A same-day cancellation is not possible and is not refunded.</b></p>
        <p><b>4. Refunds</b><br />${CFG.notes.refundEn}</p>
        <p><b>5. Validity of credits</b><br />Credits are used within the period you paid for. To extend what is left, please contact us.</p>
        <p style="color:var(--muted);font-size:12.5px">Business: ${CFG.business.company} · Owner ${CFG.business.owner} · Reg. no. ${CFG.business.bizNo}</p>`
    },
    refund: {
      title: '환불 규정',
      titleEn: 'Refund policy',
      body: `
        <p>${CFG.notes.refund}</p>
        <p><b>수업 시작 전</b> — 결제일로부터 7일 이내, 수업을 진행하지 않은 경우 전액 환불합니다.</p>
        <p><b>수업 시작 후</b> — 진행한 수업분과 기간 할인 반영분을 공제한 잔여 금액을 환불합니다.</p>
        <p><b>당일 취소·불참</b> — 수업 당일 취소는 불가하며 환불되지 않습니다. 수업을 옮기실 때에는 반드시 하루 전(24시간 전)까지 ‘내 강의실’에서 강사 가능 시간을 확인한 뒤 다른 요일·시간을 클릭해 변경해 주세요.</p>
        <p><b>환불 요청</b> — ${CFG.business.email}로 접수해 주세요. 영업일 기준 3일 이내 처리합니다.</p>`,
      bodyEn: `
        <p>${CFG.notes.refundEn}</p>
        <p><b>Before classes begin</b> — a full refund within 7 days of payment if no class has taken place.</p>
        <p><b>After classes begin</b> — the remaining amount is refunded after deducting classes already taken and the term discount.</p>
        <p><b>Same-day cancellation or no-show</b> — cancelling on the day of a class is not possible and is not refunded. To move a class, change it at least one day (24 hours) before, in My Classroom, by checking your teacher’s available times and clicking another day and time.</p>
        <p><b>Requesting a refund</b> — write to ${CFG.business.email}. We process it within three business days.</p>`
    }
  };

  function openPolicy(key) {
    const p = POLICIES[key];
    if (!p) return;
    openModal(`
      <button class="modal-x" data-close>✕</button>
      <h2>${isEn() ? p.titleEn : p.title}</h2>
      <div style="display:grid;gap:12px;font-size:13.5px;color:var(--ink2);line-height:1.75;margin-top:14px">${isEn() ? p.bodyEn : p.body}</div>
      <div class="modal-foot"><button class="btn btn-line" data-close>${L('닫기', 'Close')}</button></div>`, { center: true, wide: true });
  }

  /* ------------------------------------------------------------------ */
  /* 모달 공통                                                           */
  /* ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------ */
  /* 모바일 화면 높이                                                     */
  /* ------------------------------------------------------------------ */
  /* 삼성 브라우저·크롬 휴대폰은 주소창·하단 툴바가 화면 일부를 덮습니다.
     100vh(레이아웃 높이)로 모달 시트를 띄우면 맨 아래 신청 버튼이 툴바 뒤로
     숨고 스크롤해도 닿지 않습니다. 지금 눈에 보이는 높이(visualViewport)를
     CSS 변수 --vvh 로 넘겨 시트가 보이는 화면 안에만 놓이게 합니다. */
  function syncViewportHeight() {
    const vv = window.visualViewport;
    const h = Math.round((vv && vv.height) || window.innerHeight || document.documentElement.clientHeight || 0);
    const top = Math.round((vv && vv.offsetTop) || 0);
    const root = document.documentElement;
    if (h > 0) root.style.setProperty('--vvh', h + 'px');
    root.style.setProperty('--vv-top', (top > 0 ? top : 0) + 'px');
  }
  function initViewportHeight() {
    syncViewportHeight();
    window.addEventListener('resize', syncViewportHeight);
    window.addEventListener('orientationchange', () => setTimeout(syncViewportHeight, 120));
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', syncViewportHeight);
      vv.addEventListener('scroll', syncViewportHeight);
    }
  }

    /* 모달 겹치기 — 수업방 위에 교재 뷰어를 띄워도 화상 연결이 끊기지 않게 합니다. */
  function openModal(html, opts = {}) {
    syncViewportHeight();
    const root = $('#modal-root');
    const layer = document.createElement('div');
    layer.className = `modal-back ${opts.center ? 'mid' : ''}`;
    layer.innerHTML = `<div class="modal ${opts.wide ? 'wide' : ''} ${opts.center ? 'centered' : ''} ${opts.cls || ''}">${html}</div>`;
    if (!opts.stack) root.innerHTML = '';
    root.appendChild(layer);
    document.body.style.overflow = 'hidden';
    /* 모달이 떠 있으면 토스트를 화면 상단으로 — 저장 버튼을 가리지 않게 (2026-12-29 P0-4) */
    document.body.classList.add('has-modal');
    const back = layer;
    back.addEventListener('click', e => { if (e.target === back) closeModal(); });
    $$('[data-close]', layer).forEach(b => b.addEventListener('click', closeModal));
    document.addEventListener('keydown', escClose);
    return opts.stack ? layer : root;
  }
  function escClose(e) { if (e.key === 'Escape') closeModal(); }
  function closeModal() {
    const root = $('#modal-root');
    const layers = root.querySelectorAll('.modal-back');
    if (layers.length > 1) { layers[layers.length - 1].remove(); return; }
    root.innerHTML = '';
    document.body.style.overflow = '';
    document.body.classList.remove('has-modal');
    document.removeEventListener('keydown', escClose);
  }
  function confirmDialog({ title, message, okText = L('확인', 'OK'), cancelText = L('취소', 'Cancel'), tone = 'primary' }) {
    return new Promise(resolve => {
      const root = openModal(`
        <h2>${title}</h2>
        <p class="modal-sub" style="font-size:14px;color:var(--ink2);line-height:1.7">${message}</p>
        <div class="modal-foot">
          <button class="btn btn-line" data-close>${cancelText}</button>
          <button class="btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}" id="cf-ok">${okText}</button>
        </div>`, { center: true });
      let done = false;
      const finish = v => { if (done) return; done = true; closeModal(); resolve(v); };
      $('#cf-ok', root).addEventListener('click', () => finish(true));
      $$('[data-close]', root).forEach(b => b.addEventListener('click', () => finish(false)));
      $('.modal-back', root).addEventListener('click', e => { if (e.target === e.currentTarget) finish(false); });
    });
  }

  /* ------------------------------------------------------------------ */
  /* 전역 이벤트                                                         */
  /* ------------------------------------------------------------------ */
  function handleAction(action) {
    switch (action) {
      case 'leveltest': openLevelTest(); break;
      case 'posttest': location.hash = '#/posttest'; break;
      case 'login': openLogin('student'); break;
      case 'admin-login': openLogin('admin'); break;
      case 'teacher-login': openLogin('teacher'); break;
      case 'teacher-register': openLogin('teacher', { register: true }); break;
      case 'logout':
        setSession(null);
        setAdminPin('');          // 관리자 PIN 은 로그아웃과 함께 메모리에서 지웁니다
        liveCache.admin = null;
        liveCache.adminError = '';
        toast(L('로그아웃되었습니다.', 'You are logged out.'));
        myTab = 'dashboard';
        location.hash = '#/home';
        if (currentRoute() === 'home') router();
        break;
      case 'copy-notes': {
        const e = currentEnrollment();
        if (!e) break;
        const text = past(e).filter(b => b.feedback)
          .flatMap(b => b.feedback.expressions.map(x => `${x.en} — ${x.ko}`))
          .join('\n');
        navigator.clipboard.writeText(text).then(() => toast(L('복습 표현을 복사했습니다.', 'Review expressions copied.'), 'ok')).catch(() => toast(L('복사하지 못했습니다.', 'Could not copy.'), 'err'));
        break;
      }
      default: break;
    }
  }

  /* 홈 화면 앱(PWA) — https 또는 localhost 에서만 서비스 워커를 등록합니다. */
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
    if (!secure) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => { /* 오프라인 설치를 지원하지 않는 환경 */ });
    });
  }

  /* ================================================================== */
  /* 1:1 비밀 문의 + 온라인 수업 협약서 (2026-12-17 대표님 지시)          */
  /*   · 학생·학부모: 홈페이지 #qna — 이름·연락처·제목·내용 + 4자리 비밀번호 */
  /*   · 강사: #/teacher → 💬 문의 · 📝 협약서 (영어 고정)                */
  /*   · 관리자: 관리자 화면 → 💬 1:1 문의 에서 답변                      */
  /* ================================================================== */
  const qnaState = {
    kind: 'student', list: [], at: 0, busy: false, error: '', msg: '',
    mode: 'list',        // list | form | open
    openId: '', view: null, pwError: '', reply: {}, busyId: '',
    /* 2026-12-29 — 강사 1:1 Ask 인라인 폼: FAQ에서 넘어온 제목 프리필 · 답변 도착 표시 */
    prefillTitle: '', newReply: false, seenDone: null
  };
  /* 1:1 Ask 주제별 제목 템플릿 (2026-12-29) */
  const QNA_TOPIC_TPL = {
    schedule: 'I need to change a class time: [student] [date/time] → [new time]',
    pay: 'Question about my [month] payout',
    student: 'About my student [name]: ',
    other: ''
  };
  function qnaErrText(code) {
    const map = {
      title: L('제목을 적어 주세요.', 'Please add a title.'),
      body: L('문의 내용을 조금 더 적어 주세요.', 'Please write a little more.'),
      name: L('이름을 적어 주세요.', 'Please add your name.'),
      pw: L('비밀번호는 숫자 4자리로 정해 주세요.', 'The password must be 4 digits.'),
      contact: L('연락처나 이메일 중 하나는 남겨 주세요.', 'Leave a phone number or an email.'),
      login_or_pin: L('강사 로그인이 풀렸습니다. 다시 로그인해 주세요.', 'Please sign in again.'),
      not_found: L('문의를 찾지 못했습니다.', 'That inquiry was not found.'),
      accept: L('협약서 내용을 확인하고 동의에 체크해 주세요.', 'Please tick “I agree” after reading.'),
      reply: L('답변 내용을 적어 주세요.', 'Please write the reply.'),
      admin_pin: L('관리자 비밀번호가 서버와 다릅니다. 로그아웃 후 다시 입력해 주세요.', 'The admin password differs from the server.'),
      network: L('서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'Could not reach the server. Please try again.')
    };
    return map[code] || L('처리하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'That did not go through. Please try again.');
  }
  function qnaDateText(v) {
    const s = String(v || '');
    if (!s) return '';
    return isEn() ? s.slice(0, 10) : s.slice(5, 10).replace('-', '/');
  }
  function qnaStatusBadge(st) {
    return st === 'done'
      ? `<span class="qna-badge done">✓ ${L('답변 완료', 'Answered')}</span>`
      : `<span class="qna-badge wait">● ${L('답변 대기', 'Waiting')}</span>`;
  }

  /* ---------------- 학생·학부모 화면 (#qna) ---------------- */
  function renderStudentQna() {
    const box = $('#qna-board');
    if (!box) return;
    /* 강사 포털과 같은 상태를 쓰므로, 학생 화면에서는 학생 목록으로 되돌립니다. */
    if (qnaState.kind !== 'student') {
      qnaState.kind = 'student'; qnaState.list = []; qnaState.at = 0;
      qnaState.mode = 'list'; qnaState.view = null; qnaState.error = ''; qnaState.msg = '';
    }
    box.innerHTML = qnaBoardHtml();
    wireQnaBoard(box, null);
    if (liveOn() && Date.now() - qnaState.at > 30000) liveLoadInquiries();
  }

  function qnaBoardHtml(t) {
    const q = qnaState;
    if (q.mode === 'form') return qnaFormHtml(t || null);
    if (q.mode === 'open') return qnaDetailHtml();
    const rows = q.list || [];
    return `
      <div class="qna-top">
        <button type="button" class="btn btn-primary" data-qna-new>✍️ ${L('문의 남기기', 'Write an inquiry')}</button>
        <button type="button" class="btn btn-line btn-sm" data-qna-refresh ${q.busy ? 'disabled' : ''}>🔄 ${L('새로고침', 'Refresh')}</button>
        <span class="qna-count">${L('답변 대기', 'Waiting')} ${rows.filter(r => r.status !== 'done').length} · ${L('전체', 'All')} ${rows.length}</span>
      </div>
      ${q.msg ? `<p class="qna-flash">${esc(q.msg)}</p>` : ''}
      ${q.error ? `<p class="qna-flash err">${esc(q.error)}</p>` : ''}
      ${rows.length ? `<ul class="qna-list">${rows.map(r => `
        <li class="qna-item">
          ${qnaStatusBadge(r.status)}
          <span class="qna-title">${esc(r.title || '')}</span>
          <span class="qna-meta">${esc(r.name || '')}${r.teacherName ? ' · ' + esc(r.teacherName) : ''} · ${esc(qnaDateText(r.createdAt))}</span>
          <button type="button" class="qna-open" data-qna-open="${esc(r.inquiryId)}">🔒 ${L('열기', 'Open')}</button>
        </li>`).join('')}</ul>`
      : `<p class="qna-empty">${q.busy ? L('불러오는 중…', 'Loading…') : L('아직 등록된 문의가 없습니다. 궁금한 점을 남겨 주세요.', 'No inquiry yet — leave your question here.')}</p>`}
      <p class="note-line">${q.kind === 'teacher'
        ? L('내가 남긴 문의만 보이고, 답변은 이 화면에 바로 뜹니다.', 'Only your own inquiries appear here, and the answer shows right on this screen.')
        : L('작성자 이름과 제목은 가려서 보입니다. 비밀번호를 넣으면 내 글과 답변을 볼 수 있습니다.', 'Names and titles are hidden. Enter your password to read your own inquiry and the answer.')}</p>`;
  }

  function qnaFormHtml(t) {
    /* 2026-12-29 — 강사 Ask 탭은 문의 폼을 처음부터 바로 보여 주고, 주제 칩으로 제목 템플릿을 채웁니다. */
    const preTitle = t ? esc(qnaState.prefillTitle || '') : '';
    const tName = t ? (typeof teacherDisplayName === 'function' ? teacherDisplayName(t) : '') : '';
    return `
      <form class="qna-form" id="qna-form">
        <div class="qna-form-head">
          <h3>${t ? (lang === 'ko' ? '✍️ 새 1:1 문의' : '✍️ New inquiry') : `✍️ ${L('1:1 비밀 문의', '1:1 private inquiry')}`}</h3>
          ${t ? '' : `<button type="button" class="qna-x" data-qna-cancel aria-label="${L('닫기', 'Close')}">✕</button>`}
        </div>
        <div class="qna-grid">
          <label>${L('이름', 'Name')} *<input name="name" maxlength="40" value="${esc(t ? tName : '')}" ${t ? 'readonly' : ''} required /></label>
          ${t ? '' : `<label>${L('휴대폰', 'Phone')}<input name="phone" inputmode="tel" maxlength="40" placeholder="010-0000-0000" /></label>
          <label>${L('이메일 (선택)', 'Email (optional)')}<input name="email" type="email" maxlength="120" placeholder="you@example.com" /></label>`}
          ${t ? `<div class="qna-topics" role="group" aria-label="Topic">
            <button type="button" class="qna-topic" data-qna-topic="schedule">📅 ${lang === 'ko' ? '시간 변경' : 'Schedule'}</button>
            <button type="button" class="qna-topic" data-qna-topic="pay">💰 ${lang === 'ko' ? '페이' : 'Pay'}</button>
            <button type="button" class="qna-topic" data-qna-topic="student">👤 ${lang === 'ko' ? '학생' : 'Student'}</button>
            <button type="button" class="qna-topic" data-qna-topic="other">✏️ ${lang === 'ko' ? '기타' : 'Other'}</button>
          </div>` : ''}
          <label>${L('제목', 'Title')} *<input name="title" maxlength="80" required value="${preTitle}" /></label>
          <label class="qna-wide">${L('문의 내용', 'Your question')} *<textarea name="body" rows="5" maxlength="2000" required placeholder="${L('예) 3월 수강료와 시간 변경 가능 여부가 궁금합니다.', 'e.g. I would like to know the tuition and whether I can change my time.')}"></textarea></label>
          ${t ? '' : `<label>${L('비밀번호 (숫자 4자리)', 'Password (4 digits)')} *<input name="pw" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" placeholder="0000" required /></label>`}
        </div>
        <div class="qna-form-foot">
          <button type="submit" class="btn btn-primary" ${qnaState.busy ? 'disabled' : ''}>${t ? (lang === 'ko' ? '원장님께 보내기' : 'Send to the director') : L('등록하기', 'Submit')}</button>
          ${t ? '' : `<button type="button" class="btn btn-line" data-qna-cancel>${L('취소', 'Cancel')}</button>`}
          ${qnaState.error ? `<span class="qna-flash err">${esc(qnaState.error)}</span>` : ''}
        </div>
        <p class="note-line">${t ? L('원장님만 볼 수 있고, 답변은 이 화면에 바로 뜹니다. 보통 24시간 안에 답변합니다.', 'The director answers here — nobody else sees your message. Usually answered within 24h.')
          : L('등록하면 대표님께 알림 메일이 바로 갑니다. 답변은 이 목록에서 비밀번호로 확인하세요.', 'We are notified by email right away. Read the answer here with your password.')}</p>
      </form>`;
  }

  function qnaDetailHtml() {
    const v = qnaState.view;
    if (!v && qnaState.kind === 'teacher') {
      return `<div class="qna-detail"><div class="qna-form-head"><h3>💬 ${L('문의 열기', 'Opening…')}</h3>
        <button type="button" class="qna-x" data-qna-close aria-label="${L('닫기', 'Close')}">✕</button></div>
        <p class="qna-wait">${L('불러오는 중…', 'Loading…')}</p></div>`;
    }
    if (!v) {
      return `
        <div class="qna-detail">
          <div class="qna-form-head"><h3>🔒 ${L('문의 열기', 'Open your inquiry')}</h3>
            <button type="button" class="qna-x" data-qna-close aria-label="${L('닫기', 'Close')}">✕</button></div>
          <p class="note-line" style="margin-top:0">${L('등록할 때 정한 비밀번호 4자리를 넣어 주세요.', 'Enter the 4-digit password you set.')}</p>
          <div class="qna-pw-row">
            <input id="qna-pw" inputmode="numeric" maxlength="4" placeholder="0000" />
            <button type="button" class="btn btn-primary btn-sm" data-qna-unlock>${L('열기', 'Open')}</button>
          </div>
          ${qnaState.pwError ? `<p class="qna-flash err">${esc(qnaState.pwError)}</p>` : ''}
        </div>`;
    }
    return `
      <div class="qna-detail">
        <div class="qna-form-head">
          <h3>${esc(v.title || '')}</h3>
          <button type="button" class="qna-x" data-qna-close aria-label="${L('닫기', 'Close')}">✕</button>
        </div>
        <div class="qna-detail-meta">${qnaStatusBadge(v.status)} <span>${esc(v.name || '')} · ${esc(String(v.createdAt || '').replace('T', ' ').slice(0, 16))}${v.contact ? ' · ' + esc(v.contact) : ''}</span></div>
        <div class="qna-body">${esc(v.body || '').split('\n').join('<br />')}</div>
        ${v.reply ? `<div class="qna-reply"><b>✓ ${L('샤온잉글리쉬 답변', 'Reply from ShaOn English')}</b>
          <div>${esc(v.reply).split('\n').join('<br />')}</div>
          <em>${esc(String(v.repliedAt || '').replace('T', ' ').slice(0, 16))}</em></div>`
        : `<p class="qna-wait">${L('아직 답변 전입니다. 답변이 등록되면 이 화면에서 바로 볼 수 있습니다.', 'Not answered yet — the answer appears here as soon as it is written.')}</p>`}
      </div>`;
  }

  /* 목록 불러오기 — 학생이면 전체(가림), 강사면 내 글만 */
  async function liveLoadInquiries() {
    if (!liveOn() || qnaState.busy) return;
    const kind = qnaState.kind;
    qnaState.busy = true;
    try {
      const params = kind === 'teacher'
        ? { kind: 'teacher', login: (liveCache.cred || {}).login, pin: (liveCache.cred || {}).pin }
        : { kind: 'student' };
      const res = await liveCall('inquiryList', params, { timeout: 20000 });
      if (res && res.ok) {
        qnaState.list = res.inquiries || [];
        qnaState.at = Date.now();
        qnaState.error = '';
        /* 강사 — 새로 답변이 달린 문의가 있으면 Ask 배지 + 토스트로 알려 줍니다 (2026-12-29). */
        if (kind === 'teacher') {
          const doneIds = qnaState.list.filter(x => x.status === 'done').map(x => x.inquiryId);
          if (qnaState.seenDone) {
            const fresh = doneIds.filter(id => qnaState.seenDone.indexOf(id) < 0);
            if (fresh.length) {
              qnaState.newReply = true;
              toast(L('원장님이 답변했습니다. 💬 1:1 문의에서 확인하세요.', 'The director answered your inquiry — open 💬 Ask to read it.'), 'ok');
            }
          }
          qnaState.seenDone = doneIds;
        }
      } else {
        qnaState.error = qnaErrText((res && res.error) || 'network');
      }
    } catch (err) {
      qnaState.error = qnaErrText('network');
    } finally {
      qnaState.busy = false;
      qnaState.at = Date.now();
      paintQna();
    }
  }
  function paintQna() {
    if (qnaState.kind === 'teacher') {
      if (currentRoute() === 'teacher') renderTeacher();
      return;
    }
    const box = $('#qna-board');
    if (!box) return;
    box.innerHTML = qnaBoardHtml();
    wireQnaBoard(box, null);
  }

  function wireQnaBoard(root, t) {
    $$('[data-qna-new]', root).forEach(b => b.addEventListener('click', () => {
      qnaState.mode = 'form'; qnaState.error = ''; qnaState.msg = ''; paintQna();
    }));
    /* 강사 1:1 Ask — 주제 칩을 누르면 제목 템플릿을 채워 줍니다 (2026-12-29). */
    $$('[data-qna-topic]', root).forEach(b => b.addEventListener('click', () => {
      const form = $('#qna-form', root); if (!form) return;
      const tpl = QNA_TOPIC_TPL[b.dataset.qnaTopic] || '';
      const ti = form.elements && form.elements['title'];
      if (ti) { ti.value = tpl; ti.focus(); try { ti.setSelectionRange(ti.value.length, ti.value.length); } catch (e) { /* ignore */ } }
      $$('[data-qna-topic]', root).forEach(x => x.classList.toggle('on', x === b));
    }));
    $$('[data-qna-refresh]', root).forEach(b => b.addEventListener('click', () => { qnaState.at = 0; liveLoadInquiries(); }));
    $$('[data-qna-cancel]', root).forEach(b => b.addEventListener('click', () => {
      qnaState.mode = 'list'; qnaState.error = ''; paintQna();
    }));
    $$('[data-qna-close]', root).forEach(b => b.addEventListener('click', () => {
      qnaState.mode = 'list'; qnaState.view = null; qnaState.pwError = ''; paintQna();
    }));
    $$('[data-qna-open]', root).forEach(b => b.addEventListener('click', () => {
      qnaState.mode = 'open'; qnaState.openId = b.dataset.qnaOpen; qnaState.view = null; qnaState.pwError = ''; paintQna();
      if (t) openTeacherInquiry(b.dataset.qnaOpen);
    }));
    $$('[data-qna-unlock]', root).forEach(b => b.addEventListener('click', () => unlockQna(t)));
    const pw = $('#qna-pw', root);
    if (pw) pw.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); unlockQna(t); } });
    const form = $('#qna-form', root);
    if (form) form.addEventListener('submit', ev => { ev.preventDefault(); submitQnaForm(form, t); });
  }

  async function unlockQna(t) {
    const pwEl = $('#qna-pw');
    const pw = pwEl ? String(pwEl.value || '').trim() : '';
    if (!/^[0-9]{4}$/.test(pw)) { qnaState.pwError = qnaErrText('pw'); paintQna(); return; }
    qnaState.busy = true;
    try {
      const params = t
        ? { inquiryId: qnaState.openId, login: (liveCache.cred || {}).login, pin: (liveCache.cred || {}).pin }
        : { inquiryId: qnaState.openId, pw: pw };
      const res = await liveCall('inquiryView', params, { timeout: 20000 });
      if (res && res.ok) { qnaState.view = res.inquiry; qnaState.pwError = ''; }
      else qnaState.pwError = qnaErrText((res && res.error) || 'network');
    } catch (err) { qnaState.pwError = qnaErrText('network'); }
    finally { qnaState.busy = false; paintQna(); }
  }

  async function submitQnaForm(form, t) {
    const val = n => String((form.elements[n] || {}).value || '').trim();
    const kind = t ? 'teacher' : 'student';
    const payload = { kind: kind, title: val('title'), body: val('body') };
    if (t) {
      payload.login = (liveCache.cred || {}).login;
      payload.pin = (liveCache.cred || {}).pin;
    } else {
      payload.name = val('name'); payload.phone = val('phone'); payload.email = val('email'); payload.pw = val('pw');
    }
    qnaState.busy = true; qnaState.error = '';
    try {
      const res = await liveCall('submitInquiry', payload, { timeout: 25000 });
      if (res && res.ok) {
        qnaState.mode = 'list';
        if (t) { qnaState.prefillTitle = ''; qnaState.newReply = false; }
        qnaState.msg = t
          ? L('문의를 접수했습니다. 답변이 달리면 이 화면에서 볼 수 있습니다.', 'Your inquiry was sent. The answer appears here.')
          : L('문의를 접수했습니다. 비밀번호로 이 목록에서 확인하실 수 있습니다.', 'Your inquiry was sent — read it here with your password.');
        qnaState.at = 0;
        qnaState.busy = false;          /* 목록 다시 받기 전에 풀어 둡니다(안 그러면 새 글을 못 받아 옵니다) */
        await liveLoadInquiries();
      } else {
        qnaState.error = qnaErrText((res && res.error) || 'network');
      }
    } catch (err) { qnaState.error = qnaErrText('network'); }
    finally { qnaState.busy = false; paintQna(); }
  }

  /* ---------------- 강사 포털: FAQ · 협약서 · 문의 ---------------- */
  const TEACHER_FAQ_GROUPS = [
    { id: 'free', icon: '🎫', t: { en: 'Free level test', ko: '무료 레벨테스트' } },
    { id: 'result', icon: '📝', t: { en: 'Result sheet & first class', ko: '결과지 · 첫 정규 수업' } },
    { id: 'books', icon: '📚', t: { en: 'Textbooks & materials', ko: '교재 · 자료' } },
    { id: 'pay', icon: '💰', t: { en: 'Pay & rules', ko: '페이 · 규칙' } }
  ];
  /* 2026-12-29 — 10문항 그대로(영문 원문 유지) + 묶음(g) + 한국어(qKo/aKo) 추가.
     한글 모드(lang === 'ko')에서는 한국어 FAQ를 보여 줍니다. */
  const TEACHER_FAQ = [
    {
      g: 'free',
      k: 'difference trial regular class free test',
      q: 'What is the difference between a free level test and a regular class?',
      qKo: '무료 레벨테스트와 정규 수업은 어떻게 다른가요?',
      a: 'The free level test is a 10–15 minute first meeting with a new student — you check level, goal and schedule. A regular class is the paid 30 or 50 minute class that runs every week. The free test leads to the regular class; it is not a paid class.',
      aKo: '무료 레벨테스트는 새 학생과의 10~15분 첫 만남입니다 — 레벨·목표·시간표를 확인합니다. 정규 수업은 매주 진행하는 유료 30분 또는 50분 수업입니다. 무료 테스트는 정규 수업으로 이어지는 첫 단계이고 유료 수업은 아닙니다.'
    },
    {
      g: 'free',
      k: 'trial standby matches today where find free test',
      q: 'I can’t see my free level test (trial). Where can I find it?',
      qKo: '무료 레벨테스트(체험)가 보이지 않아요. 어디에서 찾나요?',
      a: '1) The 📅 Today tab — the tab that opens when you sign in — shows only paid regular classes (📘 Regular class). A free level test is not listed there, so an empty 📅 Today does not mean you have no test.\n2) Open the first tab, 🎯 Standby & matches, and scroll down to the “Classes assigned to me” section. Every free level test is there with a yellow 🎫 Free level test badge — a 10–15 minute test with a new student. Confirm the time there within 6 hours of the request email.\n3) If something is still unclear, leave a message in the 💬 1:1 inquiry tab rather than KakaoTalk. The director answers there.',
      aKo: '1) 로그인하면 바로 열리는 📅 Today 탭에는 결제된 정규 수업(📘 Regular class)만 보입니다. 무료 레벨테스트는 Today에 나오지 않으니, Today가 비어 있어도 테스트가 없는 것은 아닙니다.\n2) 첫 번째 탭 🎯 Standby & matches를 열고 아래 “Classes assigned to me” 목록을 보세요. 모든 무료 레벨테스트가 노란 🎫 Free level test 배지와 함께 있습니다 — 새 학생과의 10~15분 테스트입니다. 신청 알림 메일을 받으면 6시간 이내에 그곳에서 시간을 확정해 주세요.\n3) 그래도 궁금한 점이 있으면 카카오톡 대신 💬 1:1 inquiry 탭에 남겨 주세요. 원장님이 그곳에서 답합니다.'
    },
    {
      g: 'free',
      k: 'four steps flow process first class enrolment',
      q: 'What are the four steps from level test to the first regular class?',
      qKo: '레벨테스트에서 첫 정규 수업까지 네 단계는 무엇인가요?',
      a: '1) A student books a free level test with you — an email arrives, confirm the time within 6 hours in [Standby & matches].\n2) Run the test for 10–15 minutes using the Free Level Test Guide.\n3) When the test ends, press [✓ End class] in the classroom — the result sheet window ([📝 Write & send result]) opens automatically right away (or open it in [Standby & matches]). Send it — the student enrols within 7 days. Confirm the student’s first-class schedule (days, time, start date) during the test and enter it in the result sheet instead of leaving it blank.\n4) Once payment is confirmed, the first regular class is booked and you receive a congratulations email with the Class Agreement. Upload the student’s textbook right away (see the next question).',
      aKo: '1) 학생이 선생님의 무료 레벨테스트를 신청합니다 — 메일이 오면 [Standby & matches]에서 6시간 이내에 시간을 확정합니다.\n2) Free Level Test Guide를 열고 10~15분 동안 테스트를 진행합니다.\n3) 테스트가 끝나면 수업방에서 [✓ End class]를 누르세요 — 결과지 창([📝 Write & send result])이 자동으로 바로 열립니다([Standby & matches]에서 직접 열어도 됩니다). 결과지를 보내면 학생은 7일 안에 등록합니다. 테스트 중에 학생의 첫 수업 가능 일정(요일·시간·희망 시작일)을 확인해 결과지 일정 칸을 비워 두지 말고 함께 입력해 제출하세요.\n4) 입금이 확인되면 첫 정규 수업이 잡히고 Class Agreement와 함께 축하 메일이 갑니다. 학생의 교재를 바로 올려 주세요(다음 질문 참고).'
    },
    {
      g: 'books',
      k: 'textbook materials upload assign download library',
      q: 'How do I upload the class textbook for each student so they can download it?',
      qKo: '학생이 내려받을 수 있도록 학생별 수업 교재는 어떻게 올리나요?',
      a: '1) Open 📁 Teaching materials → 📚 My teaching materials (library) and upload the textbook once (PDF, image, document or audio; up to 2MB — for bigger files paste a Google Drive link).\n2) Press [👥 Assign] on that item and tick your student(s) — the file is not uploaded again. Or use [📤 Upload for this student] on a student card.\n3) Linked materials appear at once in the student’s My Classroom → 📎 Materials and in the classroom 📚 button (PDF annotation, image preview, external link).\n4) When a first regular class is confirmed, link that student’s textbook before the first class.\nOur own books (Wow! Phonics · Annyeong, Hangeul!) are assigned with [📚 Assign] as view-only on screen — download and print stay blocked.',
      aKo: '1) 📁 Teaching materials → 📚 My teaching materials (library)를 열고 교재를 한 번 올립니다(PDF·이미지·문서·음원, 2MB까지 — 더 큰 파일은 구글 드라이브 링크).\n2) 그 자료의 [👥 Assign]을 누르고 학생을 체크하세요 — 파일을 다시 올리지 않습니다. 또는 학생 카드의 [📤 Upload for this student]를 써도 됩니다.\n3) 연결된 자료는 학생의 My Classroom → 📎 Materials와 수업방 📚 버튼에 바로 뜹니다(PDF 판서, 이미지 미리보기, 외부 링크).\n4) 첫 정규 수업이 확정되면 첫 수업 전까지 그 학생의 교재를 연결해 주세요.\n자사 교재(와우파닉스 · 안녕, 한글!)는 [📚 Assign]으로 화면 열람 전용으로 배정하며, 다운로드·인쇄는 막혀 있습니다.'
    },
    {
      g: 'result',
      k: 'result sheet schedule first class first class schedule preferred schedule start date confirmed days time not decided blank time empty 첫 수업 일정 첫수업 일정 첫 수업 첫수업 희망 시작일 시작일 일정 입력 요일',
      q: 'The student has not decided the regular schedule yet. What do I put in the result sheet?',
      qKo: '학생이 아직 정규 시간표를 정하지 않았어요. 결과지에는 무엇을 적나요?',
      a: 'First, confirm the student’s first-class availability (days, time and preferred start date) during the test — ask before you say goodbye. If the student can choose, do not leave the schedule fields blank: tap the confirmed days and select the start time in the result sheet right after the test and send it together. Filling the schedule in the result sheet is the best way to prevent drop-offs. Only when the schedule truly cannot be decided after asking, choose “Not decided yet (leave blank)” for the confirmed days and time, leave both fields as they are and send the result. The director fills the schedule in after payment. Never write a made-up time — the time in the result sheet is what the student sees.',
      aKo: '테스트 중에 학생의 첫 수업 가능 일정(요일·시간·희망 시작일)을 먼저 확인하세요 — 마치기 전에 꼭 물어보세요. 학생이 정할 수 있으면 일정 칸을 비워 두지 말고, 테스트 종료 직후 결과지에서 확정 요일을 누르고 시작 시간을 골라 함께 입력해 제출하세요. 결과지에 일정을 함께 적어 보내는 것이 학생 이탈을 막는 가장 좋은 방법입니다. 물어봤는데도 정말 정할 수 없을 때만 확정 요일과 시간을 “아직 미정(비워 두기)”으로 두고 두 칸을 그대로 둔 채 결과지를 보내면 됩니다. 원장님이 입금 후 시간표를 채웁니다. 지어낸 시간은 절대 적지 마세요 — 결과지에 적은 시간이 학생에게 보입니다.'
    },
    {
      g: 'pay',
      k: 'payday pay payout salary 5th gcash maya bdo 30000',
      q: 'How and when am I paid?',
      qKo: '페이는 언제, 어떻게 받나요?',
      a: 'Pay is settled on classes completed from the 1st to the last day of each month, and sent on the 5th of the following month to the GCash/Maya/BDO account in your profile. Check the [💰 Pay] tab any time — it shows the month’s completed classes and the amount.\nTo save on international wire transfer fees, if a monthly payout is KRW 30,000 or less, it will be combined with the following month\'s pay and sent together on the 5th of the month after that. (Example: a December payout of KRW 30,000 or less → combined with January classes → paid on 5 February.)',
      aKo: '매월 1일~말일 완료한 수업을 정산해 다음 달 5일에 프로필에 등록한 GCash/Maya/BDO 계좌로 보냅니다. [💰 Pay] 탭에서 언제든 그 달의 완료 수업과 금액을 확인할 수 있습니다.\n해외송금수수료를 아끼기 위해 월 정산 강사료가 30,000원 이하이면 다음 달 페이와 합산해 그 다음 달 5일에 함께 보냅니다. (예: 12월 페이 30,000원 이하 → 1월 수업과 합산 → 2월 5일 지급)'
    },
    {
      g: 'pay',
      k: 'late no-show absent 10 minutes 90 percent',
      q: 'What if the student is late or does not come?',
      qKo: '학생이 늦거나 오지 않으면 어떻게 되나요?',
      a: 'If the student does not join within 10 minutes after the start, it is a no-show: you are paid the normal class fee for that class. A class counts as held when at least 90% of the time is taught (27 of 30 minutes, 45 of 50 minutes). If the student steps away for more than 10 minutes during class, the class still counts.',
      aKo: '수업 시작 후 10분이 지나도 학생이 들어오지 않으면 노쇼로 보고 그 수업의 정상 수업료를 지급합니다. 수업 시간의 90% 이상(30분 중 27분, 50분 중 45분)을 진행하면 수업으로 인정합니다. 수업 중 학생이 10분 이상 자리를 비워도 수업으로 인정합니다.'
    },
    {
      g: 'pay',
      k: 'stop handover 2 weeks notice quit',
      q: 'Can I stop or hand over a class I have started?',
      qKo: '맡은 수업을 중지하거나 인수인계할 수 있나요?',
      a: 'No — never stop a booked class on your own. If you really must, tell the director at least 2 weeks ahead and hand the student over to the next teacher. Leaving without notice holds your unpaid pay.',
      aKo: '아니요 — 예약된 수업을 임의로 중지하지 마세요. 꼭 필요한 경우에는 최소 2주 전에 원장님께 알리고 다음 선생님께 학생을 인수인계합니다. 예고 없이 나가면 미지급 페이가 보류됩니다.'
    },
    {
      g: 'pay',
      k: 'private message kakao talk facebook whatsapp direct contact poaching',
      q: 'May I message my student privately (KakaoTalk, Facebook, WhatsApp)?',
      qKo: '학생에게 카카오톡·페이스북·왓츠앱으로 개인 연락을 해도 되나요?',
      a: 'No. Do not collect a student’s personal contact, do not contact them privately and never teach them outside ShaOn. The built-in classroom and the website are the only channels. A direct deal ends the contract immediately and unpaid pay is held.',
      aKo: '아니요. 학생의 개인 연락처를 수집하거나, 개인적으로 연락하거나, 샤온 밖에서 수업하지 마세요. 사이트 수업방과 웹사이트만 사용합니다. 직접 거래가 확인되면 계약이 즉시 종료되고 미지급 페이가 보류됩니다.'
    },
    {
      g: 'result',
      k: 'class report comment end class monthly report feedback',
      q: 'Where do I leave the class report?',
      qKo: '수업 리포트는 어디에 남기나요?',
      a: 'Right after every class, press [✓ End class] and submit the class comment — it is required. In a regular class room [✓ End class] opens this class comment window; in a free level test room it opens the [📝 Write & send result] sheet automatically instead. The class cannot be marked complete until you write what you covered today (15+ characters). Attendance and feedback are required for the class to be counted and paid. A month of comments becomes the Monthly Report for the student and parents.',
      aKo: '매 수업 직후 [✓ End class]를 누르고 수업 커멘트를 제출하세요 — 필수입니다. 정규 수업방에서는 [✓ End class]가 이 수업 커멘트 창을 엽니다. 무료 레벨테스트 수업방에서는 같은 버튼으로 [📝 Write & send result] 결과지 창이 자동으로 열립니다. 오늘 다룬 내용(15자 이상)을 적어야 수업이 완료 처리됩니다. 출석과 피드백은 수업 인정·페이 지급에 필요합니다. 한 달 치 커멘트는 학생·학부모용 Monthly Report가 됩니다.'
    }
  ];
  /* ❓ 강사 FAQ — 검색 + 4묶음 아코디언 + 답변마다 ‘Ask the director about this’ (2026-12-29 P0-1/P1-9).
     한글 모드(lang === 'ko')에서는 한국어 문항·답변을 보여 줍니다(강사 포털 기본은 English). */
  function teacherFaqHtml() {
    const ko = lang === 'ko';
    const T2 = (en, kr) => (ko ? kr : en);
    const items = TEACHER_FAQ.map((f, i) => ({ ...f, i }));
    return `<div class="panel panel-pad tp-faq-panel">
      <div class="tp-sec-head"><div><h2>❓ ${T2('Teacher FAQ', '강사 FAQ')}</h2><p>${T2('Level test, result sheet, payday and class rules — the answers to what teachers ask most. Search below or ask the director directly.', '레벨테스트·결과지·페이·수업 규칙 — 강사가 가장 많이 묻는 내용입니다. 아래에서 검색하거나 원장님께 바로 문의하세요.')}</p></div></div>
      <div class="tp-faq-search">
        <input id="tp-faq-search" type="search" autocomplete="off" placeholder="${T2('Search: e.g. level test, payday, textbook', '검색: 예) level test, payday, textbook')}" aria-label="${T2('Search the teacher FAQ', '강사 FAQ 검색')}" />
        <span class="tp-faq-count" id="tp-faq-count">${items.length} Q&amp;A</span>
      </div>
      <div class="faq tp-faq" id="tp-faq">
        ${TEACHER_FAQ_GROUPS.map(g => {
          const list = items.filter(f => f.g === g.id);
          if (!list.length) return '';
          return `<details class="tp-faq-group" data-faq-group="${g.id}" open>
            <summary>${g.icon} ${esc(T2(g.t.en, g.t.ko))} <span class="tfg-n">${list.length}</span></summary>
            ${list.map(f => `<details class="tp-faq-item" data-faq-idx="${f.i}" data-k="${esc(f.k || '')}">
              <summary>${esc(T2(f.q, f.qKo || f.q))}</summary>
              <p style="white-space:pre-line">${esc(T2(f.a, f.aKo || f.a))}</p>
              <div class="tp-faq-ask"><button type="button" data-faq-ask="${f.i}">💬 ${T2('Ask the director about this', '원장님께 이 내용에 대해 문의하기')}</button></div>
            </details>`).join('')}
          </details>`;
        }).join('')}
      </div>
      <p class="tp-faq-empty" id="tp-faq-empty" hidden>${T2('Not found — ask the director directly.', '찾는 내용이 없습니다 — 원장님께 직접 문의해 보세요.')} <button type="button" data-ttab-go="ask">💬 ${T2('Ask the director', '1:1 문의하기')}</button></p>
      <details class="tp-faq-map">
        <summary>🗺️ ${T2('Quick-Start Map (open full size)', '퀵스타트 맵 (전체 크기로 열기)')}</summary>
        <figure class="guide-map tp-guide-map">
          <a href="assets/teacher-guide-map.png?v=20261218b" target="_blank" rel="noopener" aria-label="${T2('Open the teacher quick-start map full size', '강사 퀵스타트 맵 전체 크기로 열기')}">
            <img src="assets/teacher-guide-map.png?v=20261218b" alt="ShaOn English teacher quick-start map — free level test (trial), level test flow, regular classes, payout &amp; schedule rules, 1:1 inquiry" width="2400" height="5316" loading="lazy" decoding="async" />
          </a>
          <figcaption>${T2('Tap the image to open it full size.', '이미지를 누르면 전체 크기로 열립니다.')}</figcaption>
        </figure>
      </details>
    </div>`;
  }

  function teacherAgreementNotice(t) {
    if (!t || t.agreedAt) return '';
    return `<div class="tp-agree-banner" role="note">
      <span class="tp-agree-ico" aria-hidden="true">📝</span>
      <div>
        <strong>Sign the Class Agreement before your first class</strong>
        <span>Read the five class rules and tick “I agree”. Your first regular class starts after that.</span>
      </div>
      <button type="button" class="btn btn-primary btn-sm" data-ttab-go="agree">Open the agreement →</button>
    </div>`;
  }

  function teacherAgreeTab(t) {
    const agreed = !!t.agreedAt;
    return `<div class="panel panel-pad">
      <div class="tp-sec-head">
        <div><h2>📝 Online Class Agreement (ShaOn English)</h2><p>These five rules protect the student, the teacher and the school — please read them before your first class.</p></div>
        <span class="badge ${agreed ? 'badge-mint' : 'badge-yellow'}">${agreed ? '✓ Agreed' : 'Not signed yet'}</span>
      </div>
      <div class="tp-agree-rules">${CLASS_AGREEMENT_RULES.map(r => `
        <div class="tp-agree-rule"><b>${esc(r.t)}</b><p>${esc(r.b)}</p></div>`).join('')}</div>
      <div class="tp-agree-box ${agreed ? 'on' : ''}">
        <div>
          <strong>${agreed ? '✓ You agreed to this agreement' : 'Please tick to agree'}</strong>
          <span>${agreed
            ? `${esc(String(t.agreedAt).replace('T', ' ').slice(0, 16))} · version ${esc(t.agreementVer || '')}`
            : 'The agreement is recorded with the time you tick it, and applies from your first class.'}</span>
        </div>
        ${agreed ? '' : `<label class="tp-agree-check"><input type="checkbox" id="tp-agree-check" /> I have read and agree to all five rules</label>
        <button type="button" class="btn btn-primary" id="tp-agree-submit" disabled>I agree</button>`}
      </div>
      ${agreed ? '' : `<p class="note-line">Your first class cannot start before you agree. If something is unclear, ask in 💬 1:1 inquiry first.</p>`}
    </div>`;
  }
  const CLASS_AGREEMENT_RULES = [
    { t: '1. No-show / late penalty', b: 'Join the classroom 5 minutes before the class. No unannounced lateness over 5 minutes and no no-shows. If it repeats, you are removed from new assignments and that class is not paid.' },
    { t: '2. 2-week handover notice', b: 'Never stop a class you have started on your own. If you must leave for an unavoidable reason, tell the director or manager at least 2 weeks ahead and hand the class over to the next teacher.' },
    { t: '3. No direct contact / poaching', b: 'Do not collect a student’s personal contact, do not contact them privately and never teach them outside ShaOn. If found, the contract ends immediately and unpaid pay is held.' },
    { t: '4. Post-class report', b: 'Right after every class, record the attendance and submit the mandatory class comment for the student (15+ characters on what you covered). A class without a comment is not counted for pay.' },
    { t: '5. Payday', b: 'Pay is settled for classes completed from the 1st to the last day of the month and sent on the 5th of the following month.' }
  ];

  function wireTeacherAgree(t) {
    const chk = $('#tp-agree-check');
    const btn = $('#tp-agree-submit');
    if (chk && btn) chk.addEventListener('change', () => { btn.disabled = !chk.checked; });
    if (btn) btn.addEventListener('click', async () => {
      if (!chk || !chk.checked) return;
      btn.disabled = true;
      try {
        const res = await liveCall('teacherAgree', {
          login: (liveCache.cred || {}).login, pin: (liveCache.cred || {}).pin, accept: true
        }, { timeout: 25000 });
        if (res && res.ok) {
          liveCache.me = liveCache.me || {};
          liveCache.me.teacher = res.teacher;
          liveUpsertTeacher(res.teacher);
          toast('✓ Agreement saved. Thank you!', 'ok');
          renderTeacher();
        } else {
          toast(qnaErrText((res && res.error) || 'network'), 'err');
          btn.disabled = false;
        }
      } catch (err) { toast(qnaErrText('network'), 'err'); btn.disabled = false; }
    });
  }

  /* 💬 1:1 문의 탭 — 문의 폼을 처음부터 바로 보여 주고, 아래에 보낸 문의 목록(상태 배지·답변 미리보기)을 둡니다.
     주제 칩을 누르면 제목 템플릿이 자동으로 들어갑니다 (2026-12-29 P0-1). */
  function teacherAskTab(t) {
    if (qnaState.kind !== 'teacher') { qnaState.kind = 'teacher'; qnaState.at = 0; qnaState.list = []; qnaState.mode = 'form'; qnaState.view = null; }
    const q = qnaState;
    if (q.mode === 'open') {
      return `<div class="panel panel-pad" id="tq-panel">
        <div class="tp-sec-head"><div><h2>💬 1:1 inquiry to the director</h2><p>Ask about your schedule, pay or a student. The director answers here — nobody else sees your message.</p></div></div>
        <div id="tq-board">
          <button type="button" class="btn btn-line btn-sm" data-qna-close style="margin-bottom:12px">← Back to list</button>
          ${withTeacherEn(() => qnaDetailHtml())}
        </div>
      </div>`;
    }
    q.newReply = false;
    if (q.seenDone == null) q.seenDone = (q.list || []).filter(r => r.status === 'done').map(r => r.inquiryId);
    const rows = q.list || [];
    const wait = rows.filter(r => r.status !== 'done').length;
    const listHtml = rows.length ? `<ul class="qna-list tq-list">${rows.map(r => `
        <li class="qna-item">
          ${qnaStatusBadge(r.status)}
          <span class="qna-title">${esc(r.title || '')}</span>
          <span class="qna-meta">${esc(qnaDateText(r.createdAt))}</span>
          <button type="button" class="qna-open" data-qna-open="${esc(r.inquiryId)}">🔒 ${L('열기', 'Open')}</button>
          ${r.reply ? `<span class="sub" style="display:block;flex-basis:100%;font-size:12.5px;color:#0a7a67;margin-top:2px">💬 ${esc(String(r.reply || '').replace(/\s+/g, ' ').slice(0, 120))}</span>` : ''}
        </li>`).join('')}</ul>`
      : `<p class="qna-empty tq-list">${q.busy ? L('불러오는 중…', 'Loading…') : 'No inquiry yet — send your first question above.'}</p>`;
    return `<div class="panel panel-pad" id="tq-panel">
      <div class="tp-sec-head"><div><h2>💬 1:1 inquiry to the director</h2><p>Questions about schedule, pay or a student — only the director sees it. Usually answered within 24h.</p></div>
        <span class="badge ${wait ? 'badge-yellow' : 'badge-mint'}">Waiting ${wait} · All ${rows.length}</span></div>
      <div id="tq-board">
        ${withTeacherEn(() => qnaFormHtml(t))}
        ${q.msg ? `<p class="qna-flash" style="margin-top:12px">${esc(q.msg)}</p>` : ''}
        ${q.error ? `<p class="qna-flash err" style="margin-top:12px">${esc(q.error)}</p>` : ''}
        ${listHtml}
      </div>
    </div>`;
  }
  function wireTeacherAsk(t) {
    const board = $('#tq-board');
    if (!board) return;
    wireQnaBoard(board, t);
    if (qnaState.mode !== 'open' && liveOn() && Date.now() - qnaState.at > 20000) liveLoadInquiries();
  }
  function openTeacherInquiry(id) {
    qnaState.openId = id;
    /* 강사 글은 로그인으로 열립니다 — 비밀번호 입력 없이 바로 본문을 받아 옵니다. */
    const cred = liveCache.cred || {};
    liveCall('inquiryView', { inquiryId: id, login: cred.login, pin: cred.pin }, { timeout: 20000 })
      .then(res => {
        if (res && res.ok) { qnaState.view = res.inquiry; }
        else qnaState.pwError = qnaErrText((res && res.error) || 'network');
      }).catch(() => { qnaState.pwError = qnaErrText('network'); })
      .finally(() => { if (currentRoute() === 'teacher') renderTeacher(); });
  }

  /* ---------------- 관리자: 💬 1:1 문의 ---------------- */
  const inqCache = { at: 0, list: [], waiting: 0, error: '', busy: false };
  async function liveLoadInquiryAdmin(render) {
    if (!liveOn() || inqCache.busy) { if (!liveOn()) inqCache.at = Date.now(); return; }
    if (!adminPinNow()) { inqCache.error = qnaErrText('admin_pin'); inqCache.at = Date.now(); if (render) renderAdmin(); return; }
    inqCache.busy = true;
    try {
      const res = await liveCall('adminInquiries', { adminPin: String(adminPinNow()) }, { timeout: 25000 });
      if (res && res.ok) { inqCache.list = res.inquiries || []; inqCache.waiting = Number(res.waiting || 0); inqCache.at = Date.now(); inqCache.error = ''; }
      else { inqCache.error = qnaErrText((res && res.error) || 'network'); }
    } catch (err) { inqCache.error = qnaErrText('network'); }
    finally { inqCache.busy = false; inqCache.at = Date.now(); if (render) renderAdmin(); }
  }
  function adminInquiriesTab() {
    const rows = inqCache.list || [];
    return `<section class="panel panel-pad">
      <div class="tp-sec-head">
        <div><h2>💬 1:1 문의 <span class="badge ${inqCache.waiting ? 'badge-red' : 'badge-mint'}">답변 대기 ${inqCache.waiting}</span></h2>
        <p>학생·학부모(비밀번호)와 강사(로그인)가 남긴 문의입니다. 답변을 적으면 글쓴이가 사이트에서 바로 확인합니다.</p></div>
        <button type="button" class="btn btn-line btn-sm" data-inq-refresh ${inqCache.busy ? 'disabled' : ''}>🔄 새로고침</button>
      </div>
      ${inqCache.error ? `<p class="qna-flash err">${esc(inqCache.error)}</p>` : ''}
      ${rows.length ? `<ul class="inq-list">${rows.map(r => `
        <li class="inq-item ${r.status === 'done' ? 'done' : 'wait'}">
          <div class="inq-head">
            ${qnaStatusBadge(r.status)}
            <b>${esc(r.title || '')}</b>
            <span class="inq-meta">${r.kind === 'teacher' ? '강사' : '학생·학부모'} · ${esc(r.name || '')}${r.contact ? ' · ' + esc(r.contact) : ''}${r.email ? ' · ' + esc(r.email) : ''} · ${esc(String(r.createdAt || '').replace('T', ' ').slice(5, 16))} · ${esc(r.inquiryId || '')}</span>
          </div>
          <div class="inq-body">${esc(r.body || '').split('\n').join('<br />')}</div>
          ${r.reply ? `<div class="qna-reply"><b>✓ 내 답변</b><div>${esc(r.reply).split('\n').join('<br />')}</div><em>${esc(String(r.repliedAt || '').replace('T', ' ').slice(0, 16))}</em></div>` : ''}
          <div class="inq-actions">
            <textarea data-inq-reply="${esc(r.inquiryId)}" rows="3" placeholder="답변을 적어 주세요">${esc(r.reply || '')}</textarea>
            <button type="button" class="btn btn-primary btn-sm" data-inq-send="${esc(r.inquiryId)}" ${inqCache.busy ? 'disabled' : ''}>${r.reply ? '답변 수정' : '답변 등록'}</button>
            <button type="button" class="btn btn-line btn-sm" data-inq-del="${esc(r.inquiryId)}" ${inqCache.busy ? 'disabled' : ''}>🗑 삭제</button>
          </div>
        </li>`).join('')}</ul>`
      : `<p class="qna-empty">${inqCache.busy ? '불러오는 중…' : '아직 문의가 없습니다.'}</p>`}
    </section>`;
  }
  function wireAdminInquiries() {
    $$('[data-inq-refresh]').forEach(b => b.addEventListener('click', () => liveLoadInquiryAdmin(true)));
    /* 테스트·광고성 문의 정리 — 지우기 전에 한 번 묻습니다. */
    $$('[data-inq-del]').forEach(b => b.addEventListener('click', async () => {
      const id = b.dataset.inqDel;
      if (!confirm('이 문의를 지울까요? 되돌릴 수 없습니다. (' + id + ')')) return;
      b.disabled = true;
      try {
        const res = await liveCall('adminDelete', { adminPin: String(adminPinNow()), kind: 'inquiry', id: id }, { timeout: 20000 });
        if (res && res.ok) { toast('문의를 지웠습니다.', 'ok'); await liveLoadInquiryAdmin(true); }
        else { toast(qnaErrText((res && res.error) || 'network'), 'err'); b.disabled = false; }
      } catch (err) { toast(qnaErrText('network'), 'err'); b.disabled = false; }
    }));
    $$('[data-inq-send]').forEach(b => b.addEventListener('click', async () => {
      const id = b.dataset.inqSend;
      const ta = $(`[data-inq-reply="${id}"]`);
      const reply = ta ? String(ta.value || '').trim() : '';
      if (!reply) { toast('답변 내용을 적어 주세요.', 'err'); return; }
      b.disabled = true;
      try {
        const res = await liveCall('adminReply', { adminPin: String(adminPinNow()), inquiryId: id, reply: reply }, { timeout: 25000 });
        if (res && res.ok) {
          toast(res.mail && res.mail.sent ? '답변을 등록하고 메일로도 보냈습니다.' : '답변을 등록했습니다.', 'ok');
          await liveLoadInquiryAdmin(true);
        } else { toast(qnaErrText((res && res.error) || 'network'), 'err'); b.disabled = false; }
      } catch (err) { toast(qnaErrText('network'), 'err'); b.disabled = false; }
    }));
  }

  /* ================================================================== */
  /* 실시간 운영 레이어 — Google 시트 + Apps Script 웹앱                 */
  /*   · 정식 강사 등재(관리자) → 강사 대기 ON/OFF → 학생 신청 자동 매칭 */
  /* ================================================================== */
  const liveCache = {
    at: 0,
    admin: null,          // 관리자: { teachers, bookings, levelTests, stats, inviteCode }
    adminPin: '',         // 관리자 로그인 때 입력한 PIN — 이 탭 메모리에만 둠(서버 ADMIN_PIN 과 대조)
    adminError: '',       // 관리자 화면 — 실시간 DB 를 못 불러온 이유
    inviteCode: '',       // 실시간 DB(ScriptProperties)에 저장된 초대코드
    me: null,             // 강사: { teacher, bookings, levelTests }
    cred: null,           // 강사 로그인 정보 { login, pin }
    student: null         // 학생: { bookings, levelTests }
  };
  let liveTimer = null;

  /* teacherLogin/teacherStatus 응답을 liveCache.me 로 — 수업 커멘트(comments)도 함께 보관합니다. */
  function setLiveMe(res) {
    if (!res) return liveCache.me;
    liveCache.me = {
      teacher: res.teacher, bookings: res.bookings || [], levelTests: res.levelTests || [],
      comments: res.comments || [], pending: !!res.pending
    };
    return liveCache.me;
  }

  const liveUrl = () => String((CFG.live && CFG.live.apiUrl) || '').trim();
  const liveOn = () => /^https:\/\/script\.google\.com\//.test(liveUrl());
  const livePollMs = () => Number((CFG.live && CFG.live.pollMs) || 8000);

  /* JSONP 호출 — Apps Script 웹앱(doGet)에 action·p(JSON)를 보내고 JSON을 받습니다. */
  function liveCall(action, params, opts) {
    return new Promise((resolve, reject) => {
      const base = liveUrl();
      if (!base) { reject(new Error('live_off')); return; }
      const cb = '__live_cb_' + Math.random().toString(36).slice(2);
      const q = new URLSearchParams();
      q.set('action', action);
      if (params) q.set('p', JSON.stringify(params));
      q.set('callback', cb);
      q.set('t', String(Date.now()));
      const script = document.createElement('script');
      let done = false;
      const timer = setTimeout(() => {
        if (done) return;
        done = true; cleanup(); reject(new Error('timeout'));
      }, (opts && opts.timeout) || 20000);
      function cleanup() {
        clearTimeout(timer);
        try { delete window[cb]; } catch (e) { window[cb] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      window[cb] = data => { if (done) return; done = true; cleanup(); resolve(data || {}); };
      script.onerror = () => { if (done) return; done = true; cleanup(); reject(new Error('network')); };
      script.src = base + (base.indexOf('?') >= 0 ? '&' : '?') + q.toString();
      document.head.appendChild(script);
    });
  }

  /* 파일처럼 큰 자료는 GET(JSONP) 대신 POST 로 보냅니다. (Apps Script doPost · text/plain 본문) */
  async function livePost(action, params, opts) {
    const base = liveUrl();
    if (!base) throw new Error('live_off');
    const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, (opts && opts.timeout) || 45000);
    try {
      const res = await fetch(base, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, p: params || {} }),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (!res.ok) throw new Error('http_' + res.status);
      const text = await res.text();
      try { return JSON.parse(text); } catch (err) { throw new Error('bad_json'); }
    } finally { clearTimeout(timer); }
  }

  /* 강사 1명을 앱의 강사 목록(state.teachers)에 넣거나 갱신합니다. */
  function liveTeacherToState(t) {
    const pay = ((CFG.live || {}).payByType || {})[t.type] || {};
    const av = {};
    if (t.availability) {
      Object.keys(t.availability).forEach(wd => { av[Number(wd)] = (t.availability[wd] || []).slice(); });
    }
    return {
      id: t.teacherId,
      login: t.login || '',
      pin: '',
      name: { ko: t.name || '', en: t.name || '' },
      type: t.type,
      place: { ko: t.place || '', en: t.place || '' },
      since: '',
      pay: { 30: Number(pay[30] || 0), 50: Number(pay[50] || 0) },
      kakaoId: t.kakaoId || '',
      phone: t.phone || '',
      photo: t.photo || '',
      strengths: t.strengths || '',
      appeal: t.appeal || '',
      career: t.career || '',
      featuredOnHome: (t.featuredOnHome === true || String(t.featuredOnHome).toUpperCase() === 'TRUE') ? true
        : ((t.featuredOnHome === false || String(t.featuredOnHome).toUpperCase() === 'FALSE') ? false : undefined),
      subjects: (t.subjects || []).slice(),
      availability: av,
      standby: t.standby,
      approved: t.approved,
      activeCount: Number(t.activeCount || 0),
      email: t.email || '',
      /* 페이 수취 계좌 — 서버가 강사 본인·관리자에게만 내려줍니다(학생 공개 목록에는 없음). */
      payoutMethod: t.payoutMethod || '',
      payoutAccount: payoutDigits(t),
      payoutHolder: payoutHolderOf(t),
      agreedAt: t.agreedAt || '',
      agreementVer: t.agreementVer || '',
      live: true
    };
  }
  function liveUpsertTeacher(t) {
    if (!t || !t.teacherId) return null;
    const mapped = liveTeacherToState(t);
    const i = (state.teachers || []).findIndex(x => x.id === mapped.id);
    const prev = i >= 0 ? state.teachers[i] : null;
    if (i >= 0) state.teachers[i] = Object.assign({}, state.teachers[i], mapped);
    else state.teachers.push(mapped);
    const m = state.teachers[i >= 0 ? i : state.teachers.length - 1];
    /* 서버 응답에 없는 화면용 값(사진·소개·가능 분야)은 기존 값을 그대로 둡니다. */
    if (prev) {
      if (!m.photo && prev.photo) m.photo = prev.photo;
      if (!m.strengths && prev.strengths) m.strengths = prev.strengths;
      if (!m.appeal && prev.appeal) m.appeal = prev.appeal;
      if (!m.career && prev.career) m.career = prev.career;
      if (m.featuredOnHome === undefined && prev.featuredOnHome !== undefined) m.featuredOnHome = prev.featuredOnHome;
      /* 아직 서버에 못 올린 가능 시간이 있으면, 폴링이 서버의 예전 시간으로 되돌리지 않게 합니다. */
      if (prev.availDirty && prev.availability) {
        m.availability = prev.availability;
        m.availabilityWindows = prev.availabilityWindows;
        m.availDirty = true;
      }
    }
    if (!m.bio || typeof m.bio !== 'object') m.bio = { ko: '', en: '' };
    if (!m.availability) m.availability = {};
    if (!Array.isArray(m.subjects)) m.subjects = [];
    return m;
  }

  /* 강사 화면의 가능 시간을 서버에 저장합니다.
     · 저장 중인 값이 서버 폴링(8초)으로 되돌아가지 않도록 availDirty 로 표시합니다. */
  let liveAvailTimer = null;
  function livePushAvailability(t, immediate) {
    if (!t) return;
    t.availDirty = true;
    clearTimeout(liveAvailTimer);
    liveAvailTimer = setTimeout(() => { pushAvailabilityNow(t); }, immediate ? 0 : 500);
  }
  /* 서버 저장 결과를 돌려줍니다 — 화면에 ‘서버에 저장됨 / 이 기기에만’을 보여 주기 위해. */
  async function pushAvailabilityNow(t) {
    if (!t) return { ok: false, reason: 'no_teacher' };
    if (!liveOn()) return { ok: false, reason: 'live_off' };
    const cred = liveCache.cred;
    if (!cred) return { ok: false, reason: 'no_login' };
    if (!t.live) return { ok: false, reason: 'local_only' };
    try {
      const res = await liveCall('setAvailability', { login: cred.login, pin: cred.pin, availability: t.availability || {} });
      if (res && res.ok) {
        t.availDirty = false;
        if (res.teacher) liveUpsertTeacher(res.teacher);
        return { ok: true };
      }
      return { ok: false, reason: (res && res.error) || 'server' };
    } catch (err) {
      return { ok: false, reason: 'network' };
    }
  }
  /* 가능 시간 저장 — 이 기기에 먼저 저장하고 서버에 밀어 넣은 뒤, 결과를 화면에 적어 줍니다. */
  async function saveTeacherAvailability(t) {
    if (!t) return false;
    save();
    t.availDirty = true;
    paintAvailState(t, 'saving');
    const res = await pushAvailabilityNow(t);
    if (res.ok) { paintAvailState(t, 'server'); return true; }
    if (res.reason === 'live_off' || res.reason === 'network' || res.reason === 'server') {
      paintAvailState(t, 'local');
    } else if (res.reason === 'no_login' || res.reason === 'local_only') {
      paintAvailState(t, 'local_login');
    } else {
      paintAvailState(t, 'local');
    }
    return false;
  }
  function paintAvailState(t, kind) {
    const text = kind === 'saving' ? T('savingAvail')
      : kind === 'server' ? T('savedServer')
        : kind === 'local_login' ? T('savedLocalLogin')
          : T('savedLocal');
    const tone = kind === 'server' ? 'ok' : (kind === 'saving' ? 'wait' : 'warn');
    ['#avail-state', '#aq-state'].forEach(sel => {
      const el = $(sel);
      if (!el) return;
      el.textContent = text;
      el.className = (el.className || '').replace(/\b(ok|wait|warn)\b/g, '').trim() + ' ' + tone;
    });
  }

  /* ------------------------------------------------------------------ */
  /* KST 안내 배너                                                      */
  /* ------------------------------------------------------------------ */
  function kstBanner(sticky) {
    return `<div class="kst-banner${sticky ? ' sticky' : ''}" role="note" aria-label="시간 기준 안내">
      <span class="kst-line">⏰ 모든 수업·대기 시간은 <b>한국 시간(KST, UTC+9)</b> 기준입니다. <span class="kst-sub">필리핀 PHT +1시간 · 예: 19:00 KST = 18:00 PHT</span></span>
      <span class="kst-line en">⏰ All schedules &amp; standby slots are in <b>Korea Standard Time (KST, UTC+9)</b>. <span class="kst-sub">(Philippines PHT +1 hr · e.g. 19:00 KST = 18:00 PHT)</span></span>
    </div>`;
  }
  /* 학생 화면용 — 시간 안내는 한국 시간(KST) 기준 한 줄로만 (대표님 지시 2026-12-13).
     필리핀 PHT +1시간 같은 강사용 안내는 강사 포털(kstBanner)에만 남깁니다. */
  function kstLine() {
    return `<p class="kst-one-line" role="note" aria-label="시간 기준 안내">${L('⏰ 모든 수업 시간은 한국 시간(KST) 기준입니다.', '⏰ All class times are in Korea Standard Time (KST).')}</p>`;
  }

  /* ------------------------------------------------------------------ */
  /* 학생 — 신청·레벨테스트를 서버로 보내고 자동 매칭 결과를 받습니다.   */
  /* ------------------------------------------------------------------ */
  async function liveSubmitBooking(e) {
    if (!liveOn() || !e) return null;
    const payload = {
      studentName: e.student.name,
      studentContact: e.student.phone,
      studentAge: e.student.age || '',
      program: e.subjectId || ((e.subjectIds || [])[0] || ''),
      subject: (e.subjectNames && e.subjectNames.length ? e.subjectNames.join(', ') : (e.subjectName || '')),
      subjects: e.subjectIds || [],
      duration: minutesOf(e),
      teacherType: e.teacherType,
      preferredTeacherId: e.preferredTeacherId || '',
      prefs: (e.prefs || []).map(p => ({ weekday: Number(p.weekday), time: p.time })),
      weekly: e.weekly,
      months: e.months,
      startDate: e.startDate || '',
      classDays: e.classDays || [],
      price: e.totalPrice,
      priceBase: e.priceBase || '',
      ownCouponDiscount: e.couponDiscount || 0,
      note: e.student.note || ''
    };
    try {
      const res = await liveCall('submitBooking', payload);
      if (res && res.ok && res.booking) {
        e.live = {
          bookingId: res.booking.bookingId,
          status: res.booking.status,
          matchedTeacherId: res.booking.matchedTeacherId,
          matchedTeacherName: res.booking.matchedTeacherName,
          roomName: res.booking.roomName,
          days: res.booking.days,
          time: res.booking.time,
          at: new Date().toISOString(),
          message: res.message || ''
        };
        if (res.booking.matchedTeacherId) e.teacherId = res.booking.matchedTeacherId;
        save();
      }
      return res;
    } catch (err) { return null; }
  }

  /* 학생 로그인 뒤, 서버에 배정된 강사·수업방을 다시 받아 옵니다. */
  async function liveRefreshStudent(e) {
    if (!liveOn() || !e) return null;
    const pin = String(e.student.phone || '').replace(/[^0-9]/g, '').slice(-4);
    try {
      const res = await liveCall('studentLookup', { name: e.student.name, pin });
      if (!res || !res.ok) return null;
      liveCache.student = res;
      const list = res.bookings || [];
      const hit = list.find(b => e.live && b.bookingId === e.live.bookingId) || list[list.length - 1];
      if (hit) {
        const changed = !e.live || e.live.status !== hit.status || e.live.matchedTeacherName !== hit.matchedTeacherName;
        e.live = {
          bookingId: hit.bookingId, status: hit.status,
          matchedTeacherId: hit.matchedTeacherId, matchedTeacherName: hit.matchedTeacherName,
          roomName: hit.roomName, days: hit.days, time: hit.time,
          at: (e.live && e.live.at) || new Date().toISOString()
        };
        if (hit.matchedTeacherId) e.teacherId = hit.matchedTeacherId;
        if (changed) save();
      }
      return res;
    } catch (err) { return null; }
  }

  function liveMatchBox(e, opts) {
    if (!e || !e.live) return '';
    /* 입금 대기 학생에게도 수업방은 열어 둡니다(대표님 지시 ‘입금대기여도 수업방은 운영되게해두고’).
       대신 ‘입금 확인 후 정규 확정’ 상태를 문구로 분명히 적어 혼란을 없앱니다 (2026-12-29 P1-5). */
    const pendingPay = !!(opts && opts.pending);
    const ok = e.live.status !== 'waiting' && e.live.matchedTeacherName;
    if (!ok) {
      return `<div class="live-match-box waiting">
        <h3>⏳ ${L('매칭 대기 — 담당 강사를 정하고 있습니다', 'Waiting for a teacher — we are assigning one')}</h3>
        <p style="font-size:13.5px;color:#6b768c">${L('조건에 맞는 대기 강사가 없어 접수되었습니다. 원장님이 직접 배정하면 이 화면에 담당 강사와 수업방이 나타납니다.', 'No teacher was on standby for that time, so your request is queued. As soon as the director assigns one, your teacher and classroom appear here.')}</p>
      </div>`;
    }
    const wd = e.live.days ? e.live.days : '';
    return `<div class="live-match-box${pendingPay ? ' pending-pay' : ''}">
      <h3>${pendingPay
        ? `⏳ ${L('담당 강사가 배정되었습니다 — 입금 확인 후 정규 확정', 'Your teacher is assigned — confirmed once payment is received')}`
        : `✅ ${L('담당 강사가 배정되었습니다', 'Your teacher is assigned')}`}</h3>
      ${pendingPay ? `<p class="note-line" style="margin:8px 0 0;color:#8a6410;font-weight:800">⏳ ${L('지금은 <b>입금 대기</b> 상태입니다. 입금이 확인되면 이 선생님·시간으로 정규 수업이 확정됩니다. 수업방은 미리 열어 볼 수 있습니다.', '<b>Payment is still pending.</b> Once your transfer is confirmed, the regular class is locked in with this teacher and time. The classroom is already open to look around.')}</p>` : ''}
      <div class="receipt" style="margin-top:8px">
        <div class="sum-row"><span>${L('담당 강사', 'Teacher')}</span><b>${esc(e.live.matchedTeacherName)}</b></div>
        <div class="sum-row"><span>${L('수업 시간', 'Class time')}</span><b>${esc(wd)} ${esc(e.live.time || '')} <span style="color:#6b768c;font-weight:600">(KST)</span></b></div>
        <div class="sum-row"><span>${L('수업방', 'Classroom')}</span><b>${esc(e.live.roomName || '-')}</b></div>
      </div>
      ${roomLinkRow(e.live.roomName)}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="button" class="btn btn-primary btn-sm" data-live-join="${esc(e.live.bookingId)}">🎥 ${L('수업방 입장', 'Join classroom')}</button>
        <a class="btn btn-line btn-sm" href="#/mypage">${L('내 강의실에서 보기', 'Open My Classroom')}</a>
      </div>
      <p class="note-line" style="margin-top:8px;color:#8a6410;font-weight:800">⏰ ${esc(L(ROOM_OVERLAP_KO, ROOM_OVERLAP_EN))}</p>
    </div>`;
  }

  /* 라이브 배정 건으로 수업방 열기 */
  function liveBookingToEnrollment(b) {
    const me = liveMe();
    const mine = me && me.bookings ? me.bookings.find(x => x.bookingId === b.bookingId) : null;
    return {
      id: b.bookingId,
      teacherId: b.matchedTeacherId,
      teacherType: b.teacherType,
      student: { name: b.studentName || '', phone: b.studentContact || (mine && mine.studentContact) || '' },
      days: b.days || (mine && mine.days) || '',
      time: b.time || (mine && mine.time) || '',
      minutes: Number(b.duration) || Number(mine && mine.duration) || 30,
      liveRoomName: b.roomName || ''
    };
  }
  function openLiveClassroom(b) {
    if (!b) return;
    enterClassroom(liveBookingToEnrollment(b), session && session.role === 'teacher' ? 'teacher' : 'student');
  }

  /* ------------------------------------------------------------------ */
  /* 강사 포털 — 대기 · 매칭 탭                                          */
  /* ------------------------------------------------------------------ */
  function liveMe() { return liveCache.me || null; }
  function liveStandbyOf(t) {
    const me = liveMe();
    if (me && me.teacher && me.teacher.teacherId === t.id) return me.teacher.standby;
    return t.standby;
  }

  /* 강사 포털 탭은 영어 전용 — 배지·안내문·요일·버튼까지 언어 설정과 무관하게 영어로 그립니다
     (강사는 필리핀 원어민 · 2026-12-16 대표님 지시). */
  /* 강사 포털 맨 위 — 내 고정 수업방 링크(인터뷰·레벨테스트·정규 수업 공통) + 복사 버튼 + 겹침 방지 안내. */
  /* 강사 포털 상단 — 다음 학생이 대기 중이면 눈에 띄는 알림 배너(8초마다 확인). */
  let tpWaitTimer = null;
  function stopWaitWatch() { if (tpWaitTimer) { clearInterval(tpWaitTimer); tpWaitTimer = null; } }
  function startWaitWatch(t) {
    stopWaitWatch();
    const me = liveMe();
    const tid = (me && me.teacher && me.teacher.teacherId) || (t && t.id) || '';
    if (!tid || !liveOn()) return;
    const paint = async () => {
      const box = document.getElementById('tp-wait-banner');
      if (!box) { stopWaitWatch(); return; }
      let r = null;
      try { r = await liveCall('classStatus', { teacherId: tid }, { timeout: 8000 }); } catch (err) { r = null; }
      if (!r || !r.ok) return;
      const names = (r.waiting || []).map(x => x.n).filter(Boolean);
      if (!names.length) { box.innerHTML = ''; return; }
      const list = names.join(', ');
      box.innerHTML = `<div class="notice-box" style="background:#fff4e0;border:2px solid #f0a000;border-radius:12px;padding:12px 16px;margin-bottom:14px;font-weight:800;color:#7a4a00" role="alert">⏰ ${esc(withTeacherEn(() => L(`${list} 학생이 대기 중입니다. 정시 종료 부탁드립니다.`, `${list} is waiting for the next class. Please finish on time.`)))}</div>`;
    };
    paint();
    tpWaitTimer = setInterval(paint, 8000);
  }
  function teacherRoomBar(t) {
    const me = liveMe();
    const tid = (me && me.teacher && me.teacher.teacherId) || (t && t.id) || '';
    const room = teacherRoomName(tid);
    if (!room) return '';
    const plainUrl = roomUrlOfName(room);
    /* Open room 은 수업방 모달의 [새 탭에서 수업방 열기] 와 같은 해시 URL —
       prejoin 대기화면을 건너뛰고 화면공유(desktop) 버튼을 켭니다 (2026-12-24). */
    const url = roomJoinUrlOfName(room, t ? teacherDisplayName(t) : '');
    return `<div class="panel tp-room-bar" role="note">
      <div class="tp-room-row">
        <strong class="tp-room-title">🎥 My fixed classroom</strong>
        <span class="tp-room-url">${esc(plainUrl)}</span>
        <a class="btn btn-line btn-sm" id="tp-open-room" href="${esc(url)}" target="_blank" rel="noopener">Open room</a>
        <button type="button" class="btn btn-primary btn-sm" data-copy-text="${esc(plainUrl)}">📋 Copy link</button>
      </div>
      <p class="tp-room-note">⏰ ${esc(ROOM_OVERLAP_EN)} <span>· The same room for free level tests, interviews and regular classes.</span></p>
    </div>`;
  }
  function teacherLiveTab(t) { return withTeacherEn(() => teacherLiveTabHTML(t)); }
  function teacherLiveTabHTML(t) {
    const me = liveMe();
    const myB = ((me && me.bookings) || []).filter(b => !looksLikeTestStudent(b.studentName));
    /* 자동 정리('merged')·취소된 신청은 강사에게 아예 보이지 않게 거릅니다(2026-12-25). */
    const myT = ((me && me.levelTests) || []).filter(l => !['merged', 'auto_cleared', 'cancelled', 'removed'].includes(l.status));
    /* 테스트로 넣은 접수(이름이 ‘테스트학생’ 등)는 강사 화면에서 숨깁니다 — 강사가 실제
       수강생으로 오해하지 않도록(2026-12-16 대표님 지시). 관리자 화면에는 그대로 남습니다. */
    /* 같은 신청이 연타로 여러 번 등록된 경우(2026-12-16 이어인 3건) 카드 한 장만 보여 주고
       ‘같은 신청 N건’ 이라고 적어 둡니다 — 확정된 건이 있으면 그걸 대표로 씁니다. */
    const groups = [];
    const byKey = {};
    const atOf = v => { const d = Date.parse(String(v || '').replace(' ', 'T')); return Number.isNaN(d) ? 0 : d; };
    myT.forEach(l => {
      if (looksLikeTestStudent(l.name)) return;
      /* 이름·희망 시간이 같고 24시간 안에 들어온 신청만 같은 건으로 봅니다
         (한 달 뒤 다시 낸 진짜 신청까지 묶지 않도록). */
      const key = `${String(l.name || '').replace(/\s+/g, '')}|${JSON.stringify(l.prefs || [])}`;
      const g = byKey[key];
      if (!g || Math.abs(atOf(l.createdAt) - atOf(g.main.createdAt)) > 24 * 36e5) {
        const fresh = { main: l, rest: 0 };
        byKey[key] = fresh;
        groups.push(fresh);
        return;
      }
      g.rest += 1;
      if (l.status === 'confirmed' && g.main.status !== 'confirmed') g.main = l;
    });
    const testHidden = myT.filter(l => looksLikeTestStudent(l.name)).length + ((me && me.bookings) || []).filter(b => looksLikeTestStudent(b.studentName)).length;
    const dupTests = groups.reduce((n, g) => n + g.rest, 0);
    const standby = liveStandbyOf(t) === 'ON';
    const subs = (me && me.teacher && me.teacher.subjects) || t.subjects || [];
    return `
      ${(t.registeredVia === 'invite' && !t.live) ? `
      <div class="notice-box info" style="margin-bottom:16px">
        <strong>🔑 ${L('아직 실시간 명부(서버)에 올라가지 않은 계정입니다', 'This account is not on the live roster yet')}</strong>
        <p>${L('이 브라우저에만 저장된 계정이라 원장님 화면의 승인 대기 목록에 보이지 않습니다. 아래 버튼을 누르면 사진·경력·가능 시간을 그대로 실시간 명부에 올리고 원장님께 알림 메일을 보냅니다(승인은 원장님 몫입니다).', 'It is saved in this browser only, so the director cannot see it in the approval list. The button below sends this profile — photo, experience, hours — to the live roster and emails the director. Approval stays with the director.')}</p>
        <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-primary btn-sm" data-push-local="1"${localSync.busy ? ' disabled' : ''}>📤 ${L('실시간 명부에 올리기', 'Send to the live roster')}</button>
        </div>
        ${localSync.error ? `<p style="margin-top:8px;font-size:12.5px;color:#b7791f">${L('마지막 시도 실패: ', 'Last attempt failed: ')}${esc(localSync.error)}</p>` : ''}
      </div>` : ''}
      <div class="panel panel-pad" style="margin-bottom:16px">
        <div class="standby-card">
          <div>
            <h2 style="font-size:19px;margin-bottom:6px">${L('지금 수업 받을 수 있나요?', 'Can you take a class now?')}</h2>
            <p style="font-size:13.5px;color:var(--muted)">${L('대기 ON 이면 학생이 신청한 시간에 자동으로 배정됩니다. OFF 이면 새 배정을 받지 않습니다.', 'Standby ON means students can be matched to you automatically. OFF pauses new assignments.')}</p>
            <div style="margin-top:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <span class="live-pill ${standby ? '' : 'off'}"><span class="dot"></span>${standby ? L('대기 ON', 'Standby ON') : L('대기 OFF', 'Standby OFF')}</span>
              <span class="badge badge-gray">${L('배정', 'Assigned')} ${Number(t.activeCount || 0)}${L('건', '')}</span>
              ${(t.registeredVia === 'invite' && !t.live)
                ? `<span class="badge badge-yellow">⛔ ${L('서버 미연결 · 로컬 임시 저장', 'Not on server · local only')}</span>`
                : (t.approved === false
                  ? `<span class="badge badge-yellow">⏳ ${L('승인 대기', 'Awaiting approval')}</span>`
                  : `<span class="badge badge-gray">${L('정식 등재', 'Registered')}</span>`)}
            </div>
          </div>
          <button type="button" class="standby-switch ${standby ? 'on' : ''}" data-live-standby="1" aria-pressed="${standby}">
            <span class="track"></span><b>${standby ? 'ON' : 'OFF'}</b>
          </button>
        </div>
      </div>

      <div class="panel panel-pad" style="margin-bottom:16px">
        <h2 style="font-size:16px;margin-bottom:4px">${L('담당 분야', 'Subjects I teach')}</h2>
        <p style="font-size:13px;color:var(--muted);margin-bottom:10px">${L('켜 둔 분야의 학생만 나에게 배정됩니다.', 'Only students of the subjects you switch on are matched to you.')}</p>
        <div class="live-chips" id="live-subject-chips">
          ${selectableSubjects().filter(s => !s.custom).map(s => `<button type="button" class="live-chip ${subs.indexOf(s.id) >= 0 ? 'on' : ''}" data-live-subject="${esc(s.id)}">${esc(bi(s, 'name'))}</button>`).join('')}
        </div>
        <p class="note-line" style="margin-top:10px">${L('가능한 요일·시간은 ‘가능 시간’ 탭에서 30분 단위로 켜고 끌 수 있습니다.', 'Day and time availability is set in the Availability tab in 30-minute slots.')} <button type="button" class="linklike" data-ttab-go="avail" style="color:var(--brand);text-decoration:underline;font-weight:800">${L('가능 시간 열기', 'Open availability')}</button></p>
      </div>

      <div class="panel panel-pad">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
          <div>
            <h2 style="font-size:16px">${L('자동 배정된 수업', 'Classes assigned to me')}</h2>
            <p style="font-size:13px;color:var(--muted)">${L('학생이 신청하면 조건에 맞는 대기 강사 중 배정이 가장 적은 강사에게 바로 배정됩니다.', 'A new request goes straight to the matching teacher with the fewest classes.')}</p>
          </div>
          <span class="live-pill ${teacherLivePill(t).cls === 'on' ? '' : 'off'}"><span class="dot"></span>${esc(teacherLivePill(t).label)}</span>
        </div>
        <div class="tp-lt-cheer" role="note">
          <strong>💡 ${L('무료 레벨테스트에 대한 한마디', 'A note on free level tests')}</strong>
          <p>${L('무료 레벨테스트가 바로 등록으로 이어지지 않을 수 있지만, 모든 학생은 소중한 예상 고객입니다. 따뜻하고 좋은 첫인상을 남길 수 있도록 최선을 다해 주세요!', 'A free level test may not always lead to immediate enrollment, but every student is a potential regular student. Please do your very best to make a warm, great first impression!')}</p>
        </div>
        <div class="notice-box info" role="note">
          <strong>ℹ️ ${L('레벨테스트 자동 정리 안내', 'About level-test requests being cleared')}</strong>
          <p>${L('같은 학생의 레벨테스트 시간이 한 번 확정되면, 그 학생의 다른 미확정 신청은 <b>학생이 취소한 것이 아니라</b> 시스템에서 자동으로 정리되어 목록에서 사라집니다. 따로 확인하시거나 답장하실 필요가 없습니다.', 'Once a student’s level-test time is confirmed, any other unconfirmed request from the same student is <b>cleared automatically and removed from your list — the student did not cancel it</b>. No action or reply is needed from you.')}</p>
        </div>
        ${(myB.length || groups.length) ? `<p class="kind-legend">
          <span class="badge badge-teal">📘 ${L('정규 수업', 'Regular class')} ${myB.length}</span>
          <span class="badge badge-yellow">🎫 ${L('무료 레벨테스트', 'Free level test')} ${groups.length}</span>
          <span>${L('이름 옆 배지로 구분됩니다 — 정규 수업은 등록한 수업, 무료 레벨테스트는 10~15분 테스트입니다.', 'The badge next to each name shows which is which — Regular class is a course you teach, Free level test is a 10–15 minute test.')}</span>
        </p>` : ''}
        <div class="live-grid" id="live-my-classes">
          ${(testHidden || dupTests) ? `<p class="note-line" style="margin:0 0 2px">${[testHidden ? `Test requests (${testHidden}) are hidden.` : '', dupTests ? `${dupTests} duplicate request${dupTests > 1 ? 's are' : ' is'} hidden — one card per request is shown. (Delete the extras in the admin screen.)` : ''].filter(Boolean).join(' ')}</p>` : ''}
          ${myB.length || groups.length ? [].concat(
            myB.map(b => `<div class="live-class-card">
              <div>
                <strong style="font-size:14.5px">${esc(b.studentName)} <span class="badge badge-teal kind-badge" style="margin-left:6px">📘 ${L('정규 수업', 'Regular class')}</span></strong>
                <span class="sub" style="display:block;font-size:12px;color:var(--muted);margin-top:3px">${esc(b.subject || b.program || '')} · ${Number(b.duration) || 30}${L('분', ' min')} · ${esc(b.days || '')} ${esc(b.time || '')} <b>(KST)</b> · ${esc(b.studentContact || '')}</span>
                ${formatAgeForTeacher(b.studentAge) ? `<span class="sub" style="display:block;font-size:12px;font-weight:800;color:#8a3b00;margin-top:2px">🎂 Age: ${esc(formatAgeForTeacher(b.studentAge))}</span>` : ''}
                ${b.note ? `<span class="tp-note-line" title="${esc(b.note)}">📝 ${esc(b.note)}</span>` : ''}
                ${roomLinkRow(b.roomName)}
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                <span class="badge ${b.status === 'confirmed' ? 'badge-mint' : 'badge-blue'}">${b.status === 'confirmed' ? L('확정', 'Confirmed') : L('자동 배정', 'Auto-matched')}</span>
                <button type="button" class="btn btn-primary btn-sm" data-live-join="${esc(b.bookingId)}">🎥 ${L('수업방 입장', 'Join')}</button>
              </div>
            </div>`),
            groups.map(g => teacherLtCard(g.main, g.rest))
          ).join('') : `<div class="live-empty">${L('아직 배정된 수업이 없습니다. 대기 ON 이면 학생이 신청하는 즉시 여기에 나타납니다.', 'No class assigned yet. With standby ON, new classes appear here the moment a student signs up.')}</div>`}
        </div>
      </div>`;
  }

  /* ------------------------------------------------------------------ */
  /* 강사 카드 — 레벨테스트 한 건                                        */
  /*   2026-12-16 대표님 지시: 1지망·2지망·3지망과 실제 날짜를 카드 한 장 */
  /*   안에 모두 보여 주고, 지망마다 [이 시간으로 확정] 버튼을 둡니다.    */
  /*   확정된 뒤에도 확정 시간 + 원래 1·2·3지망을 참고로 남깁니다.       */
  /* 강사 카드 — 레벨테스트 한 건                                        */
  /*   2026-12-16 대표님 지시: 1지망·2지망·3지망과 실제 날짜를 카드 한 장 */
  /*   안에 모두 보여 주고, 지망마다 [✅ Confirm this time] 버튼을 둡니다. */
  /*   확정된 뒤에도 확정 시간 + 원래 1·2·3지망을 참고로 남깁니다.       */
  /*   이 카드는 필리핀 원어민 강사가 읽는 화면이라 문구를 영어로만 씁니다 */
  /*   — withTeacherEn() 이 날짜·요일·지망 표기까지 영어로 맞춰 줍니다.  */
  /* ------------------------------------------------------------------ */
  /* 테스트로 넣은 접수인지 — 이름이 ‘테스트학생·테스트 학습자·test student’ */
  function looksLikeTestStudent(name) {
    const s = String(name || '').replace(/\s+/g, '').toLowerCase();
    return s === '테스트학생' || s === '테스트학습자' || s === '테스트수강생' || s === 'teststudent';
  }

  function teacherLtCard(l, dupRest) {
    return withTeacherEn(() => {
      const prefs = prefRows(l.prefs || []);
      const confirmed = l.status === 'confirmed';
      const cRank = Number(l.confirmedRank) || 0;
      const prefRaw = p => `${weekdayShort(p.weekday)} ${String(p.time || '')}`.trim();
      /* 예전에 확정된 건은 확정 지망(confirmedRank)이 비어 있습니다 — 신청 때 배정된 시간 */
      /* (preferredTime, 예: ‘화 12:30’)과 같은 지망을 골라 확정으로 표시합니다. 언어와 무관하게 */
      /* 시간·요일 값으로 맞춥니다. */
      const ptText = String(l.preferredTime || '').trim();
      const ptTime = (ptText.match(/(\d{1,2}:\d{2})/) || [])[1] || '';
      const ptDay = DAYS.indexOf(ptText.charAt(0));
      const pickIdx = prefs.findIndex((p, i) => (cRank
        ? cRank === i + 1
        : (prefRaw(p) === ptText || (!!ptTime && String(p.time) === ptTime && (ptDay < 0 || Number(p.weekday) === ptDay)))));
      const pickRank = cRank || (pickIdx >= 0 ? pickIdx + 1 : 0);
      /* 희망 정규 시간 — ‘Preferred regular: Tue · Thu 19:00 (KST) · Start Dec 22 (Tue)’ */
      const daysEnOf = list => (list || []).map(d => {
        const w = CFG.weekdays.find(x => Number(x.value) === Number(d));
        return w ? (w.labelEn || '') : '';
      }).filter(Boolean).join(' · ');
      /* 결과지를 보낸 테스트는 확정 정규 일정(confirmedDays·Time)을 맨 위에 보여 줍니다 — Edit schedule로 바꾼 값도 즉시 반영. */
      const confSchedEn = ((l.confirmedDays || []).length || l.confirmedTime)
        ? [daysEnOf(l.confirmedDays), String(l.confirmedTime || '')].filter(Boolean).join(' ')
        : '';
      const confirmedWhen = confirmed
        ? (l.reportSentAt && confSchedEn
          ? confSchedEn + ' (KST)'
          : (String(l.confirmedSlot || '') || (pickIdx >= 0 ? ltSlotText(prefs[pickIdx], l.createdAt) : '') || preferredTimeLang(l)) + ' KST')
        : '';
      const regularWanted = [daysEnOf(l.prefDays), String(l.prefTime || '')].filter(Boolean).join(' ');
      const regularLine = ((l.prefDays || []).length || l.prefTime || l.prefStart || (l.confirmedDays || []).length || l.confirmedTime)
        ? `<span class="sub" style="display:block;font-size:11.5px;color:#41506b;margin-top:5px">${[
          regularWanted ? `Preferred regular: ${esc(regularWanted)}${l.prefTime ? ' (KST)' : ''}${l.prefWeekly ? ` · ${l.prefWeekly}×/week` : ''}${l.prefMinutes ? ` · ${l.prefMinutes} min` : ''}` : '',
          l.prefStart ? `Start ${esc(ltDateEnShort(l.prefStart))}` : '',
          ((l.confirmedDays || []).length || l.confirmedTime) ? `✅ confirmed ${esc([daysEnOf(l.confirmedDays), String(l.confirmedTime || '')].filter(Boolean).join(' '))}${l.confirmedTime ? ' (KST)' : ''}${l.confirmedStartDate ? ' · start ' + esc(ltDateEnShort(l.confirmedStartDate)) : ''}` : ''
        ].filter(Boolean).join(' · ')}</span>`
        : '';
      const reportLine = l.reportSentAt
        ? `<span class="sub" style="display:block;font-size:11.5px;color:#0b7a4b;margin-top:3px">${`Result sent · ${String(l.reportSentAt).slice(0, 10)} · ${esc(l.reportTo || '')}`}</span>`
        : '';
      /* 2026-12-18 대표님 지시: 시간을 확정한 뒤에는 확정된 1개 시간만 카드에 또렷하게 남기고,
         나머지 1·2·3지망 후보는 카드에서 감춥니다 — 확정 시간과 후보가 한 카드에 섞여
         강사가 어느 시간으로 확정된 것인지 헷갈리던 문제(이어인 님 12/22 건)를 정리했습니다. */
      const choices = confirmed
        ? `<div class="lt-choices-hidden">Other times the student offered are hidden — this test is confirmed.</div>`
        : (prefs.length
          ? `<div class="lt-choices-title">Preferred slots — tap a slot below to confirm (KST)</div>
        <div class="lt-choices">
          ${prefs.map((p, i) => {
            const slot = ltSlotText(p, l.createdAt);
            return `<div class="lt-choice">
              <span class="lt-choice-rank">${esc(ltRankChip(i))}</span>
              <span class="lt-choice-when">${esc(slot)} <small>KST</small></span>
              <span class="lt-choice-act"><button type="button" class="btn btn-primary btn-sm" data-lt-confirm="${esc(l.testId)}" data-lt-rank="${i + 1}" data-lt-slot="${esc(slot)}">✅ Confirm this time</button></span>
            </div>`;
          }).join('')}
        </div>`
          : `<span class="sub" style="display:block;font-size:12px;color:#8a6410;margin-top:5px">No preferred time was recorded — please check with the student.</span>`);
      const ltLegacy = !!LT_LEGACY_ROOMS[l.testId];
      /* 2026-12-31 — 학생 나이·학년을 강사 카드에 영문으로 눈에 띄게(Age: ...). 영문 입력은 그대로, 한글은 영문으로 바꿉니다. */
      const learnerAgeEn = formatAgeForTeacher(ltLearnerInfo(l).age);
      return `<div class="live-class-card lt-card${confirmed ? ' done' : ''}">
      <div style="flex:1 1 260px;min-width:0">
        <strong style="font-size:14.5px">${esc(l.name)} <span class="badge badge-yellow kind-badge" style="margin-left:6px">🎫 Free level test</span>${dupRest ? ` <span class="badge badge-gray">${dupRest + 1} duplicate requests merged</span>` : ''}</strong>
        <span class="sub" style="display:block;font-size:12px;color:var(--muted);margin-top:3px">${esc(l.program || '')} · ${l.hasEmail ? '✉️ Result email on file' : '✉️ No student email'}</span>
        ${ltLearnerLabel(l, true, true) ? `<span class="lt-learn-tag" style="display:inline-block;margin-top:5px">👤 Learner: ${esc(ltLearnerLabel(l, true, true))}</span>` : ''}
        ${learnerAgeEn ? `<span class="lt-learn-tag lt-age-tag" style="display:inline-block;margin-top:5px;background:#fff3e0;border:1px solid #f0a04b;color:#8a3b00;font-weight:800">🎂 Age: ${esc(learnerAgeEn)}</span>` : ''}
        ${confirmed ? `<span class="lt-confirmed">✅ Confirmed: <b>${esc(confirmedWhen)}</b>${pickRank && !(l.reportSentAt && confSchedEn) ? ` <span class="lt-confirmed-rank">${esc(ltRankChip(pickRank - 1))}</span>` : ''}</span>` : ''}
        ${choices}
        ${regularLine}
        ${l.note ? `<span class="tp-note-line" title="${esc(l.note)}">📝 ${esc(l.note)}</span>` : ''}
        ${reportLine}
        ${roomLinkRow(l.roomName)}
      </div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <span class="badge ${confirmed ? 'badge-mint' : 'badge-blue'}">${confirmed ? 'Confirmed' : 'Auto-matched'}</span>
        <button type="button" class="btn btn-primary btn-sm" data-lt-join="${esc(l.testId)}">🎥 Join classroom</button>
        ${confirmed ? `<button type="button" class="btn btn-line btn-sm" data-lt-resched="${esc(l.testId)}">⏰ ${L('시간 변경', 'Reschedule')}</button>` : ''}
        ${ltLegacy ? '<span class="sub" style="font-size:11px;color:#8a6410">Existing link for this session (already emailed)</span>' : ''}
        <button type="button" class="btn ${l.reportSentAt ? 'btn-line' : 'btn-primary'} btn-sm" data-report-open="${esc(l.testId)}">${l.reportSentAt ? '📄 Result sheet' : '📝 Write & send result'}</button>
        ${l.reportSentAt ? `<button type="button" class="btn btn-line btn-sm" data-sched-edit="${esc(l.testId)}">✏️ Edit schedule</button>` : ''}
        ${confirmed ? '' : (prefs.length ? '' : `<button type="button" class="btn btn-primary btn-sm" data-lt-confirm="${esc(l.testId)}" data-lt-rank="0" data-lt-slot="">✅ Confirm time</button>`)}
        <button type="button" class="btn btn-line btn-sm" data-lt-schedule="1">📅 Schedule</button>
      </div>
    </div>`;
    });
  }

  /* 레벨테스트 결과지 — 추천 과정 목록 (api.js 의 REPORT_COURSES_ 와 같은 id) */
  const REPORT_COURSES = [
    { id: 'phonics1', ko: '와우파닉스 1권', en: 'Wow! Phonics 1' },
    { id: 'phonics2', ko: '와우파닉스 2권', en: 'Wow! Phonics 2' },
    { id: 'phonics3', ko: '와우파닉스 3권', en: 'Wow! Phonics 3' },
    { id: 'phonics4', ko: '와우파닉스 4권', en: 'Wow! Phonics 4' },
    { id: 'phonics5', ko: '와우파닉스 5권', en: 'Wow! Phonics 5' },
    { id: 'conv-basic', ko: '기초회화', en: 'Basic conversation' },
    { id: 'reading', ko: '독해', en: 'Reading' },
    { id: 'freetalk', ko: '프리토킹', en: 'Free talking' },
    { id: 'korean', ko: '한국어', en: 'Korean' }
  ];
  const REPORT_AREAS_UI = [
    { id: 'pron', ko: '발음', en: 'Pronunciation' },
    { id: 'speak', ko: '말하기', en: 'Speaking' },
    { id: 'listen', ko: '듣기', en: 'Listening' },
    { id: 'vocab', ko: '어휘', en: 'Vocabulary' }
  ];
  const REPORT_LEVEL_UI = [
    { id: 'low', ko: '초급', en: 'Beginner' },
    { id: 'mid', ko: '중급', en: 'Intermediate' },
    { id: 'high', ko: '상급', en: 'Advanced' }
  ];

  /* 확정 시작 시간 — 09:00~23:30, 30분 간격 + 맨 앞 ‘아직 미정’(빈 값)
     2026-12-17 긴급 수정: 수업 날짜·시간이 미정인 학생이 많습니다. 예전에는 미정 옵션이
     없어 select 가 기본으로 09:00 을 골라 버렸고, 요일을 비운 채 전송하면
     ‘요일과 시작 시간을 함께’ 오류로 결과지가 막혔습니다. 이제 빈 값 옵션이 기본입니다. */
  function rptTimeOptions(cur) {
    const curVal = String(cur || '').trim();
    const out = [''];
    for (let h = 9; h <= 23; h++) { out.push(String(h).padStart(2, '0') + ':00'); out.push(String(h).padStart(2, '0') + ':30'); }
    /* 예전에 저장된 값이 목록 밖(예: 08:00)이면 그 값을 그대로 남겨 둡니다 — 조용히 바뀌지 않도록. */
    if (curVal && out.indexOf(curVal) < 0) out.push(curVal);
    return out.map(t => `<option value="${t}" ${t === curVal ? 'selected' : ''}>${t ? fmtTime(t) : L('아직 미정 (비워 두기)', 'Not decided yet (leave blank)')}</option>`).join('');
  }

  /* 결과지 작성 모달 — 객관식(영역별 평가·추천 과정·수업시간·확정 요일·시간) + 한줄 코멘트 → 학생·대표님께 메일 */
  function openReportSheet(t, lt) {
    if (!lt) return;
    const rep = lt.report || {};
    const levels = rep.levels || {};
    const toEmail = lt.email || '';
    const opts = (list, cur, key) => list.map(o => `<option value="${o.id}" ${o.id === cur ? 'selected' : ''}>${esc(isEn() ? o.en : o.ko)}</option>`).join('');
    const root = openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <h2>📝 ${L('레벨테스트 결과지', 'Level test result sheet')} — ${esc(lt.name || '')}</h2>
      <p class="modal-sub">${esc(lt.program || '')} · ${esc(prefRows(lt.prefs || []).length ? ltSlotText(prefRows(lt.prefs || [])[0], lt.createdAt) : preferredTimeLang(lt))} <b>(KST)</b></p>
      <form class="modal-form" id="rpt-form">
        <div class="form-grid">
          ${REPORT_AREAS_UI.map(a => `<div class="field"><label>${esc(isEn() ? a.en : a.ko)}</label>
            <select data-rpt-area="${a.id}">${opts(REPORT_LEVEL_UI, levels[a.id] || 'mid')}</select></div>`).join('')}
          <div class="field"><label>${L('추천 과정', 'Recommended course')} <span class="req">*</span></label>
            <select data-rpt-course>${opts(REPORT_COURSES, rep.course || 'conv-basic')}</select></div>
          <div class="field" id="rpt-book-field" hidden><label>${L('와우파닉스 권', 'Wow! Phonics volume')} <span class="req">*</span></label>
            <select data-rpt-book>${PHONICS_VOLUMES.map(n => `<option value="${n}">${L(`와우파닉스 ${n}권`, `Wow! Phonics ${n}`)}</option>`).join('')}</select>
            <span class="hint">${L('파닉스 수업은 와우파닉스 1~5권만 씁니다(다른 파닉스 교재 사용 불가). 고른 권의 종이책 구매 링크가 결과지와 학생 화면에 함께 나갑니다.', 'Phonics classes use Wow! Phonics 1–5 only (no other phonics book). The buy link for the chosen volume goes into the result and the student screen.')}</span>
            <span class="hint" id="rpt-book-link"></span>
          </div>
          <div class="field"><label>${L('추천 수업시간', 'Recommended length')}</label>
            <select data-rpt-minutes><option value="30" ${Number(rep.minutes) === 50 ? '' : 'selected'}>${L('30분', '30 min')}</option><option value="50" ${Number(rep.minutes) === 50 ? 'selected' : ''}>${L('50분', '50 min')}</option></select></div>
          <p class="rpt-tip" role="note">💡 ${L('테스트 중 학생의 첫 수업 가능 일정(요일·시간·희망 시작일)을 먼저 확인하고, 결과지의 일정 칸을 비워 두지 말고 함께 입력해 제출하세요! (학생 이탈 방지)', 'Tip: Confirm the student’s preferred first class schedule during the test and fill it in here to prevent drop-offs!')}</p>
          <div class="field full">
            <label>${L('확정 수업 요일 (Confirmed class days)', 'Confirmed class days')}</label>
            <div class="lt-daychips" id="rpt-days">${CFG.weekdays.map(w => `<button type="button" class="lt-daychip ${(rep.confirmedDays || []).map(Number).indexOf(Number(w.value)) >= 0 ? 'on' : ''}" data-rpt-day="${w.value}">${isEn() ? w.labelEn : w.label}</button>`).join('')}</div>
            <span class="hint">${L('테스트 중 학생과 정한 요일을 눌러 주세요. 정한 요일·시간은 1개월(4주) 고정 시간표로 진행됩니다.', 'Tap the days you agreed with the student during the test. The days and time then stay fixed for one month (4 weeks).')}</span>
          </div>
          <div class="field">
            <label>${L('확정 시작 시간 (KST)', 'Confirmed start time (KST)')}</label>
            <select data-rpt-time>${rptTimeOptions(rep.confirmedTime || '')}</select>
            <span class="hint">${L('학생과 정한 시작 시간입니다. 결과지 메일과 관리자 레벨테스트 목록에 함께 표시됩니다. 테스트 중에 정하지 못했을 때만 그대로 ‘아직 미정’으로 두세요(그때는 요일도 비워 둡니다).', 'The start time you agreed on — it also appears in the result email and the director’s level-test list. Only if it cannot be decided during the test, leave it on “Not decided yet” (and leave the days empty too).')}</span>
          </div>
          <div class="field full"><label>${L('학생 이메일 (결과지 받을 주소)', 'Student email (where the result goes)')} ${lt.hasEmail ? '' : '<span class="req">*</span>'}</label>
            ${lt.hasEmail
              ? `<p class="note-line" style="margin:0;font-size:12.5px">${L('학생이 신청할 때 적은 이메일로 보냅니다. (강사 화면에는 주소가 보이지 않습니다)', 'Sent to the email the student gave. (The address is not shown to teachers.)')}</p>`
              : `<input data-rpt-email type="email" value="" placeholder="${L('학생에게 받은 이메일', 'the email the student gave')}" spellcheck="false" />
            <span class="hint">${L('학생에게 받아 적어 주세요. 보내면 대표님께도 사본이 갑니다.', 'Ask the student for it. A copy also goes to the director.')}</span>`}</div>
          <div class="field full"><label>${L('강사 한줄 코멘트', 'One-line comment')}</label>
            <input data-rpt-comment type="text" maxlength="300" value="${esc(rep.comment || '')}" placeholder="${L('예) 발음이 또렷해요. 문장 끝까지 말하는 연습을 하면 좋겠습니다.', 'e.g. Clear pronunciation — let us practise finishing whole sentences.')}" /></div>
        </div>
        <p class="lt-48h">${L('※ 결과지 전송 후 7일 이내 미등록 시 재신청은 유료 테스트(5,000원)로 진행됩니다.', '※ If you do not enroll within 7 days after receiving your level test result, re-application requires a paid test (KRW 5,000).')}</p>
        <div class="modal-foot" style="margin-top:6px">
          <button type="button" class="btn btn-line" data-close>${L('닫기', 'Close')}</button>
          <button type="submit" class="btn btn-primary">✉️ ${L('결과지 이메일 전송', 'Send the result by email')}</button>
        </div>
      </form>`, { center: true, wide: true, cls: 'rpt' });

    /* 파닉스 과정을 고르면 ‘와우파닉스 권’을 반드시 고르게 — 다른 파닉스 교재는 쓰지 않습니다. */
    const rptCourse = $('[data-rpt-course]', root);
    const rptBookField = $('#rpt-book-field', root);
    const rptBook = $('[data-rpt-book]', root);
    const rptBookLink = $('#rpt-book-link', root);
    const paintBook = () => {
      const ph = /^phonics[1-5]$/.test(String((rptCourse || {}).value || ''));
      if (rptBookField) rptBookField.hidden = !ph;
      if (!ph) return;
      const n = Number(String(rptCourse.value).replace('phonics', '')) || 1;
      if (rptBook) rptBook.value = String(n);
      const link = phonicsVolumeLink(n);
      if (rptBookLink) rptBookLink.innerHTML = link.any
        ? `${L('종이책 구매', 'Buy the book')}: <a href="${esc(link.any)}" target="_blank" rel="noopener" style="color:#1d4f91;font-weight:800;text-decoration:underline">${esc(link.any)}</a>`
        : '';
    };
    $$('[data-rpt-day]', root).forEach(b => b.addEventListener('click', () => b.classList.toggle('on')));
    if (rptCourse) rptCourse.addEventListener('change', paintBook);
    if (rptBook) rptBook.addEventListener('change', () => {
      if (rptCourse) rptCourse.value = 'phonics' + rptBook.value;
      paintBook();
    });
    paintBook();

    $('#rpt-form', root).addEventListener('submit', async ev => {
      ev.preventDefault();
      const courseId = ($('[data-rpt-course]', root) || {}).value || '';
      const isPhCourse = /^phonics[1-5]$/.test(String(courseId));
      const phonicsVol = isPhCourse ? Number(($('[data-rpt-book]', root) || {}).value || String(courseId).replace('phonics', '')) : 0;
      if (isPhCourse && !(phonicsVol >= 1 && phonicsVol <= 5)) {
        toast(L('파닉스는 와우파닉스 1~5권 중 한 권을 골라야 합니다.', 'Phonics needs one Wow! Phonics volume (1–5).'), 'err');
        return;
      }
      /* 확정 수업 요일·시간 — 둘 다 있거나 둘 다 비어 있어야 합니다(하나만 적으면 다시 확인). */
      const cDays = $$('[data-rpt-day]', root).filter(b => b.classList.contains('on')).map(b => Number(b.dataset.rptDay));
      const cTimeSel = $('[data-rpt-time]', root);
      const cTime = cTimeSel ? cTimeSel.value : '';
      if (!!cDays.length !== !!cTime) {
        toast(L('확정 수업 요일과 시작 시간을 함께 골라 주세요.', 'Please choose both the class days and the start time.'), 'err');
        return;
      }
      const emailEl = $('[data-rpt-email]', root);
      const email = emailEl ? String(emailEl.value || '').trim() : '';
      if (emailEl && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        toast(L('학생 이메일 주소를 확인해 주세요.', 'Please check the student’s email address.'), 'err');
        return;
      }
      if (!liveOn() || !liveCache.cred) { toast(L('실시간 서버에 연결되지 않아 결과지를 보낼 수 없습니다.', 'The live server is unreachable, so the result card cannot be sent.'), 'err'); return; }
      const btn = $('#rpt-form button[type=submit]', root);
      if (btn) { btn.disabled = true; }
      const levelsOut = {};
      REPORT_AREAS_UI.forEach(a => { const sel = $(`[data-rpt-area='${a.id}']`, root); levelsOut[a.id] = sel ? sel.value : 'mid'; });
      try {
        const res = await liveCall('sendLevelTestReport', {
          testId: lt.testId, login: liveCache.cred.login, pin: liveCache.cred.pin,
          studentEmail: email, levels: levelsOut,
          course: courseId,
          bookId: phonicsVol ? 'tb-wp' + phonicsVol : '',
          bookTitle: phonicsVol ? `와우파닉스 ${phonicsVol}권` : '',
          bookUrl: phonicsVol ? phonicsVolumeLink(phonicsVol).any : '',
          minutes: Number(($('[data-rpt-minutes]', root) || {}).value || 30),
          comment: String(($('[data-rpt-comment]', root) || {}).value || '').trim(),
          confirmedDays: cDays, confirmedTime: cTime
        }, { timeout: 40000 });
        if (res && res.ok) {
          toast(res.message || L('결과지를 보냈습니다.', 'The result was sent.'), 'ok');
          closeModal();
          const st = await liveCall('teacherStatus', { login: liveCache.cred.login, pin: liveCache.cred.pin }).catch(() => null);
          if (st && st.ok) {
            setLiveMe(st);
            liveUpsertTeacher(st.teacher);
          }
          renderTeacher();
        } else {
          toast((res && res.message) || (res && res.error) || L('결과지를 보내지 못했습니다.', 'Could not send the result.'), 'err');
          if (btn) btn.disabled = false;
        }
      } catch (err) {
        toast(L('서버에 연결하지 못했습니다.', 'Could not reach the server.'), 'err');
        if (btn) btn.disabled = false;
      }
    });
  }

  /* 이 학생이 이미 정식 수강 신청(결제·등록)을 마쳤는지 — 서버 예약 명부로 판단합니다.
     미결제 학생에게만 일정 변경·결제 안내 메일을 보냅니다(2026-12-20 대표님 지시). */
  function ltHasBooking(lt, mode) {
    const list = mode === 'admin' ? ((liveCache.admin && liveCache.admin.bookings) || []) : ((liveCache.me && liveCache.me.bookings) || []);
    const nm = String(lt.name || '').replace(/\s+/g, ''), ct = String(lt.contact || '').replace(/[^0-9]/g, '');
    return list.some(b => (nm && String(b.studentName || '').replace(/\s+/g, '') === nm) || (ct && String(b.studentContact || '').replace(/[^0-9]/g, '') === ct));
  }
  /* 일정 변경 안내에 쓸 금액 계산 — 바뀐 요일·시간·시작일 기준(마지막 주면 ①·② 두 금액). */
  function schedNotice(lt, days, time, startDate) {
    /* 안내 메일·복사 문구는 한국 학생에게 가므로 강사 화면 언어와 관계없이 국문(요일·금액 '원')으로 적습니다. */
    const dayTxt = days.map(d => { const w = CFG.weekdays.find(x => Number(x.value) === Number(d)) || {}; return w.label || ''; }).join('·');
    const when = `${dayTxt} ${time} (KST)`;
    const wonKo = n => `${Number(n).toLocaleString('ko-KR')}원`;
    const minutes = Number(lt.minutes) || Number((lt.report && lt.report.minutes) || 0) || CFG.rules.lessonMinutes;
    const ty = lt.teacherType || CFG.defaultTeacherType;
    const wk = Math.max(1, days.length), monthly = priceFor(wk, 1, minutes, ty);
    const pr = ymdOk(startDate) ? prCalc(startDate, days, minutes, wk, ty) : null;
    const alt = (pr && pr.bundle) ? prCalc(prFirstClassNextMonth(pr.start, days), days, minutes, wk, ty) : null;
    return { when, minutes, ty, wk, monthly, pr, alt, wonKo };
  }
  /* 변경·결제 안내 이메일 본문 — 학생 이름·요일·시간·시작일·금액·링크({{LINK}}는 서버가 PIN 붙여 치환). */
  function schedMailParts(lt, days, time, startDate) {
    const s = schedNotice(lt, days, time, startDate), nm = String(lt.name || '');
    const subject = `[샤온 레벨테스트] ${nm} 님 수업 일정이 변경되었습니다 — ${s.when}`;
    const rows = [['확정 요일·시간', s.when]];
    if (ymdOk(startDate)) rows.push(['첫 수업 시작일', startDate]);
    if (s.pr) {
      let pay;
      if (s.pr.bundle && s.alt) {
        pay = `① 이번 달 남은 수업 ${s.pr.count}회(${s.wonKo(s.pr.amount)}) + 다음 달 한 달(${s.wonKo(s.monthly)}) = ${s.wonKo(s.pr.amount + s.monthly)} (추천)\n` +
          `② ${s.alt.start} 첫 수업 시작 · 한 달 정규 ${s.wonKo(s.alt.amount)}\n` +
          `두 방법 모두 다음 결제일은 ${prNextPayDate(s.pr)}입니다.`;
      } else {
        pay = `${s.pr.count}회 · ${s.wonKo(s.pr.amount)} · 다음 결제일 ${prNextPayDate(s.pr)}`;
      }
      rows.push(['결제 금액 안내', pay]);
    }
    const cells = rows.map(r => `<tr><th style="text-align:left;padding:7px 10px 7px 0;color:#7a859c;font-weight:700;white-space:nowrap;vertical-align:top">${esc(r[0])}</th><td style="padding:7px 0;color:#1c2740;border-bottom:1px solid #eef2f8">${esc(r[1]).replace(/\n/g, '<br />')}</td></tr>`).join('');
    const html = `<p style="margin:0 0 12px"><b>${esc(nm)}</b> 님, 확정된 수업 일정이 아래와 같이 바뀌었습니다.</p>` +
      `<table style="width:100%;border-collapse:collapse;font-size:14px">${cells}</table>` +
      `<p style="margin:14px 0 0">아래 수강 신청 화면에서 바뀐 일정과 결제 금액을 확인해 주세요.</p>` +
      `<p style="margin:8px 0 0"><a href="{{LINK}}" style="color:#1d4f91;font-weight:700;word-break:break-all">{{LINK}}</a></p>`;
    return { subject, html };
  }
  /* 카톡·문자용 안내 문구 — 비용 0원으로 그대로 붙여 넣을 수 있는 평문. */
  function schedCopyText(lt, days, time, startDate) {
    const s = schedNotice(lt, days, time, startDate);
    const base = CFG.siteUrl || 'https://shaonenglish.github.io/shaon-english/';
    const lines = [`[샤온잉글리쉬] ${lt.name || ''} 님, 수업 일정이 변경되었습니다.`, `· 확정 일정: ${s.when}`];
    if (ymdOk(startDate)) lines.push(`· 첫 수업 시작일: ${startDate}`);
    if (s.pr) {
      if (s.pr.bundle && s.alt) {
        lines.push('· 결제 금액 안내 (둘 중 하나를 골라 주세요)');
        lines.push(`  ① 이번 달 남은 수업 ${s.pr.count}회(${s.wonKo(s.pr.amount)}) + 다음 달 한 달(${s.wonKo(s.monthly)}) = ${s.wonKo(s.pr.amount + s.monthly)} (추천)`);
        lines.push(`  ② ${s.alt.start} 첫 수업 시작 · 한 달 정규 ${s.wonKo(s.alt.amount)}`);
        lines.push(`  → 두 방법 모두 다음 결제일은 ${prNextPayDate(s.pr)}입니다.`);
      } else {
        lines.push(`· 결제 금액: ${s.pr.count}회 ${s.wonKo(s.pr.amount)} · 다음 결제일 ${prNextPayDate(s.pr)}`);
      }
    }
    lines.push(`· 수강 신청 화면: ${base}#/posttest (휴대폰 뒷자리 4자리 입력)`);
    return lines.join('\n');
  }

  /* 확정 일정(요일·시간·첫 수업 시작일) 변경 — 결과지 메일 재발송 없음(2026-12-19). 담당 강사·관리자 공용.
     2026-12-20: 첫 수업 시작일 칸 + 미결제 학생 변경·결제 안내 이메일 옵션 + 카톡·문자용 문구 복사. */
  function openScheduleEdit(lt, mode, after) {
    const curDays = (lt.confirmedDays || []).map(Number);
    const curTime = String(lt.confirmedTime || '');
    if (!curTime && (lt.prefDays || []).length) {
      /* 확정 전이면 희망값을 기본으로 */
      curDays.splice(0, curDays.length, ...(lt.prefDays || []).map(Number));
    }
    const curStart = String(lt.confirmedStartDate || lt.prefStart || '').slice(0, 10);
    const paid = ltHasBooking(lt, mode);
    const readForm = () => ({
      days: $$('[data-sched-day]', root).filter(b => b.classList.contains('on')).map(b => Number(b.dataset.schedDay)),
      time: String(($('[data-sched-time]', root) || {}).value || ''),
      startDate: String(($('#sched-start', root) || {}).value || '').trim()
    });
    const root = openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <h2>🗓️ ${L('확정 일정 변경', 'Edit schedule')} — ${esc(lt.name || '')}</h2>
      <p class="modal-sub">${L('확정 요일·시간·첫 수업 시작일을 바꿉니다. 결과지 메일은 다시 보내지 않으며, 학생의 인터뷰 후 수강신청 화면에 바로 반영됩니다.', 'Change the confirmed days, time and first class start date. No result email is sent again, and the student’s enrolment page updates at once.')}</p>
      <p class="sched-tip">💡 ${L('아직 미결제인 학생은 취소할 수업이 없어요. 아래 첫 수업 시작일만 바꾸고 저장하세요.', "If the student hasn't paid yet, no classes exist to cancel — just change the Start Date below and save.")}</p>
      <form class="modal-form" id="sched-form">
        <div class="field full">
          <label>${L('확정 수업 요일', 'Confirmed class days')}</label>
          <div class="lt-daychips" id="sched-days">${CFG.weekdays.map(w => `<button type="button" class="lt-daychip ${curDays.indexOf(Number(w.value)) >= 0 ? 'on' : ''}" data-sched-day="${w.value}">${isEn() ? w.labelEn : w.label}</button>`).join('')}</div>
        </div>
        <div class="field">
          <label>${L('확정 시작 시간 (KST)', 'Confirmed start time (KST)')}</label>
          <select data-sched-time>${rptTimeOptions(curTime)}</select>
        </div>
        <div class="field">
          <label for="sched-start">${L('첫 수업 시작일 (KST)', 'First class start date (KST)')}</label>
          <input type="date" id="sched-start" class="lt-date-input" value="${esc(curStart)}" />
          <span class="hint">${L('비워 두면 학생 화면은 확정 요일 기준 가장 가까운 수업일을 자동으로 고릅니다.', 'Leave blank and the student page picks the nearest class day automatically.')}</span>
        </div>
        <div class="field full">
          <label class="check-line"${paid ? ' style="opacity:.65"' : ''}>
            <input type="checkbox" id="sched-notify" ${paid ? 'disabled' : 'checked'} />
            <span><b>${L('변경·결제 안내 이메일 발송 (미결제 학생 전용)', 'Send the change & payment notice email (unpaid students only)')}</b>
            <span class="hint">${paid
              ? L('이미 결제·등록을 마친 학생이라 보내지 않습니다.', 'This student has already paid and enrolled — the email is not sent.')
              : L('저장하면 학생 이메일로 바뀐 요일·시간·시작일과 금액 안내(마지막 주면 ① 합산·② 다음 달 시작 선택 포함)를 보냅니다.', 'On save, the student is emailed the new days, time, start date and amount (including the ① bundle vs ② next-month start choices for a last-week start).')}</span></span>
          </label>
        </div>
        <div class="modal-foot" style="margin-top:6px;flex-wrap:wrap">
          <button type="button" class="btn btn-soft" id="sched-copy">📋 ${L('카톡·문자용 안내 문구 복사', 'Copy KakaoTalk/SMS notice')}</button>
          <button type="button" class="btn btn-line" data-close>${L('취소', 'Cancel')}</button>
          <button type="submit" class="btn btn-primary">💾 ${L('일정 저장', 'Save schedule')}</button>
        </div>
      </form>`, { center: true });
    $$('[data-sched-day]', root).forEach(b => b.addEventListener('click', () => b.classList.toggle('on')));
    const copyBtn = $('#sched-copy', root);
    if (copyBtn) copyBtn.addEventListener('click', async () => {
      const f = readForm();
      const txt = schedCopyText(lt, f.days, f.time, f.startDate);
      const ok = await copyText(txt);
      toast(ok ? L('카톡·문자용 안내 문구를 복사했습니다. 그대로 붙여 넣어 보내 주세요.', 'The KakaoTalk/SMS notice was copied — paste it as it is.') : txt, ok ? 'ok' : 'err');
    });
    $('#sched-form', root).addEventListener('submit', async ev => {
      ev.preventDefault();
      const f = readForm(), days = f.days, time = f.time, startDate = f.startDate;
      if (!days.length || !/^\d{2}:\d{2}$/.test(time)) { toast(L('요일과 시간을 함께 골라 주세요.', 'Please choose the days and the time.'), 'err'); return; }
      if (!liveOn()) { toast(L('실시간 서버에 연결되지 않았습니다.', 'The live server is unreachable.'), 'err'); return; }
      const btn = $('#sched-form button[type=submit]', root);
      if (btn) btn.disabled = true;
      const cred = mode === 'admin'
        ? { adminPin: String(adminPinNow()) }
        : { login: liveCache.cred.login, pin: liveCache.cred.pin };
      const notifyEl = $('#sched-notify', root);
      const notify = !!(notifyEl && notifyEl.checked && !notifyEl.disabled);
      const payload = Object.assign({ testId: lt.testId, confirmedDays: days, confirmedTime: time, startDate: startDate }, cred);
      if (notify) {
        const mp = schedMailParts(lt, days, time, startDate);
        payload.notify = true; payload.mailSubject = mp.subject; payload.mailHtml = mp.html;
      }
      try {
        const res = await liveCall('updateConfirmedSchedule', payload, { timeout: 30000 });
        if (res && res.ok) {
          const mail = res.mail || null;
          const mailMsg = !notify ? '' : (mail && mail.sent
            ? L(' 변경 안내 메일도 보냈습니다.', ' The change notice email was sent too.')
            : (mail && mail.reason === 'no_email' ? L(' (학생 이메일이 없어 메일은 보내지 않았습니다.)', ' (No student email on file — the email was not sent.)')
              : (mail && mail.reason === 'paid' ? L(' (이미 결제된 학생이라 메일은 보내지 않았습니다.)', ' (Already paid — the email was not sent.)')
                : L(' (메일을 보내지 못했습니다.)', ' (The email could not be sent.)'))));
          toast(L(`확정 일정을 ${res.message || ''}(으)로 바꿨습니다.`, `Schedule updated to ${res.message || ''}.`) + mailMsg, 'ok');
          closeModal();
          if (after) await after(res);
        } else {
          const er = String((res && res.error) || '');
          const msg = er === 'schedule_required' ? L('요일과 시간을 함께 골라 주세요.', 'Please choose the days and the time.')
            : er === 'bad_start_date' ? L('첫 수업 시작일 날짜를 확인해 주세요.', 'Please check the first class start date.')
              : er === 'not_your_test' ? L('내게 배정된 레벨테스트가 아닙니다.', 'This level test is not assigned to you.')
                : er === 'not_found' ? L('레벨테스트 신청을 찾지 못했습니다.', 'Could not find that level test.')
                  : ((res && res.message) || er || L('일정을 바꾸지 못했습니다.', 'Could not update the schedule.'));
          toast(msg, 'err');
          if (btn) btn.disabled = false;
        }
      } catch (err) {
        toast(L('서버에 연결하지 못했습니다.', 'Could not reach the server.'), 'err');
        if (btn) btn.disabled = false;
      }
    });
  }

  /* 확정 레벨테스트 시간 변경(2026-12-30) — 담당 강사·관리자 공용.
     날짜·시간을 골라 confirmedSlot 을 바꿉니다. 이전 시간은 서버 ltBusyList_ 에서 바로 풀리고 새 시간이 잡힙니다.
     체크박스(기본 켜짐)를 끄면 메일 없이 시간만 바꿉니다. */
  function openLtReschedule(lt, mode, after) {
    const curSlot = String(lt.confirmedSlot || '');
    const dm = curSlot.match(/(\d{1,2})\/(\d{1,2})/);
    const tm = curSlot.match(/([0-2][0-9]):([0-5][0-9])/);
    const today = iso(new Date());
    let curDate = '';
    if (dm) {
      const now = new Date();
      let y = now.getFullYear();
      const gapDays = (new Date(y, Number(dm[1]) - 1, Number(dm[2])) - now) / 86400000;
      if (gapDays < -180) y += 1; else if (gapDays > 180) y -= 1;
      const d = `${y}-${pad2(Number(dm[1]))}-${pad2(Number(dm[2]))}`;
      curDate = d >= today ? d : '';
    }
    const curTime = tm ? `${tm[1]}:${tm[2]}` : '';
    const times = [];
    for (let mm = 7 * 60; mm <= 23 * 60 + 30; mm += 30) times.push(`${pad2(Math.floor(mm / 60))}:${pad2(mm % 60)}`);
    if (curTime && times.indexOf(curTime) < 0) times.push(curTime);
    const defDate = curDate || today;
    const defTime = curTime || '';
    const hasEmail = mode === 'admin' ? !!lt.email : !!lt.hasEmail;
    const notifyHint = hasEmail
      ? L('체크하면 학생에게 새 시간 안내 메일 1통이 가고 대표님께 사본이 갑니다. 관리자가 바꾸면 담당 강사도 참조합니다.', 'When checked, the student gets one change notice email with the director CC’d. If an admin makes the change, the teacher is CC’d too.')
      : L('학생 이메일이 없어 메일은 보내지 않습니다.', 'No student email on file — no email will be sent.');
    const root = openModal(`
      <button class="modal-x" data-close aria-label="${L('닫기', 'Close')}">✕</button>
      <h2>⏰ ${L('레벨테스트 시간 변경', 'Reschedule level test')} — ${esc(lt.name || '')}</h2>
      <p class="modal-sub">${L('확정된 레벨테스트 날짜·시간을 바꿉니다. 저장하면 이전 시간은 다른 학생에게 열리고, 새 시간은 다른 레벨테스트와 겹치지 않을 때만 저장됩니다.', 'Change the confirmed date and time of this level test. The old time is released and the new time is locked — it is saved only if no other level test holds it.')}</p>
      <p class="sched-tip">⏰ ${L('지금 확정', 'Current')}: <b>${esc(curSlot || lt.preferredTime || '-')} (KST)</b></p>
      <form class="modal-form" id="ltr-form">
        <div class="field">
          <label for="ltr-date">${L('새 날짜 (KST)', 'New date (KST)')}</label>
          <input type="date" id="ltr-date" class="lt-date-input" value="${esc(defDate)}" min="${today}" />
        </div>
        <div class="field">
          <label for="ltr-time">${L('새 시작 시간 (KST)', 'New start time (KST)')}</label>
          <select id="ltr-time">
            ${defTime ? '' : `<option value="">${L('— 선택 —', '— Select —')}</option>`}
            ${times.map(t => `<option value="${t}" ${t === defTime ? 'selected' : ''}>${fmtTime(t)}</option>`).join('')}
          </select>
        </div>
        <div class="field full">
          <label class="check-line"${hasEmail ? '' : ' style="opacity:.65"'}>
            <input type="checkbox" id="ltr-notify" ${hasEmail ? 'checked' : 'disabled'} />
            <span><b>${L('변경 안내 메일 발송 (학생 + 대표님 참조)', 'Send change notice email (student + director CC)')}</b>
            <span class="hint">${notifyHint}</span></span>
          </label>
        </div>
        <div class="modal-foot" style="margin-top:6px">
          <button type="button" class="btn btn-line" data-close>${L('취소', 'Cancel')}</button>
          <button type="submit" class="btn btn-primary">💾 ${L('시간 변경 저장', 'Save new time')}</button>
        </div>
      </form>`, { center: true });
    $('#ltr-form', root).addEventListener('submit', async ev => {
      ev.preventDefault();
      const date = String(($('#ltr-date', root) || {}).value || '').trim();
      const time = String(($('#ltr-time', root) || {}).value || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) { toast(L('새 날짜와 시간을 골라 주세요.', 'Please choose the new date and time.'), 'err'); return; }
      const btn = $('#ltr-form button[type=submit]', root);
      if (!btn || btn.disabled || btn.dataset.busy === '1') return;
      if (!liveOn()) { toast(L('실시간 서버에 연결되지 않았습니다.', 'The live server is unreachable.'), 'err'); return; }
      const label = btn.innerHTML;
      btn.disabled = true; btn.dataset.busy = '1';
      btn.innerHTML = '⏳ ' + L('변경 중…', 'Saving…');
      const cred = mode === 'admin' ? { adminPin: String(adminPinNow()) } : { login: liveCache.cred.login, pin: liveCache.cred.pin };
      const notifyEl = $('#ltr-notify', root);
      const notify = !!(notifyEl && notifyEl.checked && !notifyEl.disabled);
      try {
        const res = await liveCall('rescheduleTest', Object.assign({ testId: lt.testId, date, time, notify }, cred), { timeout: 30000 });
        if (res && res.ok) {
          const mail = res.mail || null;
          const mailMsg = !notify ? '' : (mail && mail.sent
            ? L(' 변경 안내 메일도 보냈습니다.', ' The change notice email was sent too.')
            : (mail && mail.reason === 'no_email' ? L(' (학생 이메일이 없어 메일은 보내지 않았습니다.)', ' (No student email on file — the email was not sent.)')
              : L(' (메일을 보내지 못했습니다.)', ' (The email could not be sent.)')));
          toast(L(`레벨테스트 시간을 ${res.message || ''}(으)로 바꿨습니다. 이전 시간은 해제됩니다.`, `Level test rescheduled to ${res.message || ''}. The old time is released.`) + mailMsg, 'ok');
          closeModal();
          if (after) await after(res);
        } else {
          const er = String((res && res.error) || '');
          const msg = er === 'slot_taken' ? L(`이미 다른 레벨테스트가 잡혀 있는 시간입니다.${res.slot ? ` (${res.slot} KST)` : ''}`, `Another level test is already booked at that time.${res.slot ? ` (${res.slot} KST)` : ''}`)
            : er === 'same_slot' ? L('지금 확정된 시간과 같습니다.', 'That is the same time as now.')
              : er === 'not_confirmed' ? L('확정된 레벨테스트만 시간을 바꿀 수 있습니다.', 'Only confirmed level tests can be rescheduled.')
                : er === 'past_date' ? L('지난 날짜로는 바꿀 수 없습니다.', 'The new date cannot be in the past.')
                  : er === 'slot_required' ? L('새 날짜와 시간을 골라 주세요.', 'Please choose the new date and time.')
                    : er === 'not_your_test' ? L('내게 배정된 레벨테스트가 아닙니다.', 'This level test is not assigned to you.')
                      : er === 'not_found' ? L('레벨테스트 신청을 찾지 못했습니다.', 'Could not find that level test.')
                        : ((res && res.message) || er || L('시간을 바꾸지 못했습니다.', 'Could not reschedule.'));
          toast(msg, 'err');
          btn.disabled = false; btn.dataset.busy = ''; btn.innerHTML = label;
        }
      } catch (err) {
        toast(L('서버에 연결하지 못했습니다.', 'Could not reach the server.'), 'err');
        btn.disabled = false; btn.dataset.busy = ''; btn.innerHTML = label;
      }
    });
  }

  function wireTeacherLive(t) {
    /* 확정 일정 변경 — 결과지 재발송 없이 요일·시간만 수정합니다. */
    $$('[data-sched-edit]').forEach(b => b.addEventListener('click', () => {
      const me = liveMe();
      const lt = ((me && me.levelTests) || []).find(x => String(x.testId) === String(b.dataset.schedEdit));
      if (!lt) { toast(L('레벨테스트 신청을 찾지 못했습니다.', 'Could not find that level test.'), 'err'); return; }
      withTeacherEn(() => openScheduleEdit(lt, 'teacher', async () => {
        const st = await liveCall('teacherStatus', { login: liveCache.cred.login, pin: liveCache.cred.pin }).catch(() => null);
        if (st && st.ok) {
          setLiveMe(st);
          liveUpsertTeacher(st.teacher);
        }
        renderTeacher();
      }));
    }));
    /* 확정 레벨테스트 시간 변경 — 확정된 카드의 ⏰ Reschedule 버튼. */
    $$('[data-lt-resched]').forEach(b => b.addEventListener('click', () => {
      const me = liveMe();
      const lt = ((me && me.levelTests) || []).find(x => String(x.testId) === String(b.dataset.ltResched));
      if (!lt) { toast(L('레벨테스트 신청을 찾지 못했습니다.', 'Could not find that level test.'), 'err'); return; }
      withTeacherEn(() => openLtReschedule(lt, 'teacher', async () => {
        const st = await liveCall('teacherStatus', { login: liveCache.cred.login, pin: liveCache.cred.pin }).catch(() => null);
        if (st && st.ok) {
          setLiveMe(st);
          liveUpsertTeacher(st.teacher);
        }
        renderTeacher();
      }));
    }));
    /* 레벨테스트 수업방 입장 — 이미 안내된 4건은 예전 링크, 나머지는 내 고정 방. */
    $$('[data-lt-join]').forEach(b => b.addEventListener('click', () => {
      const me = liveMe();
      const lt = ((me && me.levelTests) || []).find(x => String(x.testId) === String(b.dataset.ltJoin));
      if (!lt) { toast(L('레벨테스트 신청을 찾지 못했습니다.', 'Could not find that level test.'), 'err'); return; }
      const slot = String(lt.confirmedSlot || ''), tm = slot.match(/(\d{1,2}):(\d{2})/) || [], dm = slot.match(/(\d{1,2})\/(\d{1,2})/) || [], now = new Date();
      const timeOk = tm.length && (!dm.length || (Number(dm[1]) === now.getMonth() + 1 && Number(dm[2]) === now.getDate()));
      enterClassroom({ id: lt.testId, teacherId: lt.matchedTeacherId, teacherType: lt.teacherType, student: { name: lt.name }, time: timeOk ? tm[1] + ':' + tm[2] : '', minutes: 15 }, 'teacher', { leveltest: true });
    }));
    /* 레벨테스트 결과지 — 내게 배정된 테스트만 작성·전송합니다. */
    $$('[data-report-open]').forEach(b => b.addEventListener('click', () => {
      const me = liveMe();
      const lt = ((me && me.levelTests) || []).find(x => String(x.testId) === String(b.dataset.reportOpen));
      if (!lt) { toast(L('레벨테스트 신청을 찾지 못했습니다.', 'Could not find that level test.'), 'err'); return; }
      openReportSheet(t, lt);
    }));
    /* 레벨테스트 스케줄/달력 — 학생과 화면을 보며 시간을 맞춥니다. */
    $$('[data-lt-schedule]').forEach(b => b.addEventListener('click', () => openScheduleModal(true)));
    /* 레벨테스트 시간 확정 — 6시간 이내 확정 지침
       2026-12-16: 지망(1·2·3)을 골라 그 시간으로 확정합니다.
       ① 한 번 누르면 응답이 올 때까지 잠그고 ‘확정 중…’을 보여 줍니다(연타·중복 메일 방지).
       ② 이미 확정된 신청은 서버가 메일을 다시 보내지 않고 그대로 알려 줍니다. */
    $$('[data-lt-confirm]').forEach(b => b.addEventListener('click', async () => {
      if (b.dataset.busy === '1' || b.disabled) return;
      if (!liveOn() || !liveCache.cred) { toast(L('실시간 서버에 연결되지 않아 확정할 수 없습니다.', 'The live server is unreachable, so it cannot be confirmed.'), 'err'); return; }
      const card = b.closest('.lt-card') || document;
      const peers = $$('[data-lt-confirm]', card);
      const label = b.innerHTML;
      b.dataset.busy = '1';
      peers.forEach(x => { x.disabled = true; });
      b.innerHTML = '⏳ ' + withTeacherEn(() => L('확정 중…', 'Confirming…'));
      const release = () => {
        peers.forEach(x => { x.disabled = false; x.dataset.busy = ''; });
        b.innerHTML = label;
      };
      try {
        const res = await liveCall('teacherConfirmTest', {
          testId: b.dataset.ltConfirm,
          rank: Number(b.dataset.ltRank) || 0,
          slot: String(b.dataset.ltSlot || ''),
          login: liveCache.cred.login, pin: liveCache.cred.pin
        }, { timeout: 30000 });
        if (res && res.ok) {
          const mail = res.mail || {};
          const mrg = Number(res.merged) || 0;
          const dupMsg = mrg
            ? L(` 같은 학생의 다른 미확정 신청 ${mrg}건은 자동으로 정리했습니다. (학생 취소 아님)`, ` ${mrg} other unconfirmed request${mrg > 1 ? 's' : ''} for this student ${mrg > 1 ? 'were' : 'was'} cleared automatically — not a student cancellation.`)
            : '';
          toast((res.already
            ? L('이미 확정된 레벨테스트입니다. 메일은 다시 보내지 않았습니다.', 'This level test was already confirmed — no second email was sent.')
            : (mail.sent
              ? L('확정했습니다. 학생에게 확정 안내 메일도 보냈습니다.', 'Confirmed, and the student has been emailed.')
              : L('확정했습니다. (학생 이메일이 없어 안내 메일은 못 보냈습니다)', 'Confirmed — no student email, so no notice was sent.'))) + dupMsg, 'ok');
          const st = await liveCall('teacherStatus', { login: liveCache.cred.login, pin: liveCache.cred.pin }).catch(() => null);
          if (st && st.ok) {
            setLiveMe(st);
            liveUpsertTeacher(st.teacher);
          }
          renderTeacher();
        } else {
          toast((res && res.message) || (res && res.error) || L('확정하지 못했습니다.', 'Could not confirm.'), 'err');
          release();
        }
      } catch (err) { toast(L('서버에 연결하지 못했습니다.', 'Could not reach the server.'), 'err'); release(); }
    }));
    const sw = $('[data-live-standby]');
    if (sw) sw.addEventListener('click', async () => {
      const me = liveMe();
      const next = liveStandbyOf(t) === 'ON' ? 'OFF' : 'ON';
      sw.classList.toggle('on', next === 'ON');
      sw.setAttribute('aria-pressed', String(next === 'ON'));
      const b = sw.querySelector('b'); if (b) b.textContent = next === 'ON' ? 'ON' : 'OFF';
      const pill = $('.live-pill');
      if (pill) { pill.classList.toggle('off', next !== 'ON'); pill.innerHTML = `<span class="dot"></span>${next === 'ON' ? L('대기 ON', 'Standby ON') : L('대기 OFF', 'Standby OFF')}`; }
      if (!me || !liveOn() || !liveCache.cred) {
        t.standby = next; save();
        toast(next === 'ON'
          ? L('대기 ON — 이 브라우저에 저장했습니다. 실시간 DB가 연결되면 서버에도 저장됩니다.', 'Standby ON — saved in this browser. It syncs to the server once the live database is back.')
          : L('대기 OFF — 이 브라우저에 저장했습니다.', 'Standby OFF — saved in this browser.'), 'ok');
        return;
      }
      try {
        const res = await liveCall('setStandby', { login: liveCache.cred.login, pin: liveCache.cred.pin, standby: next });
        if (res && res.ok) {
          me.teacher.standby = res.standby;
          t.standby = res.standby;
          toast(res.standby === 'ON' ? L('대기 ON — 이제 학생이 배정됩니다.', 'Standby ON — students can be matched to you.') : L('대기 OFF — 새 배정을 받지 않습니다.', 'Standby OFF — no new assignments.'), 'ok');
        } else if (res && (res.error === 'login_or_pin' || res.error === 'not_approved')) {
          toast((res && res.message) || L('대기 상태를 바꾸지 못했습니다.', 'Could not change standby.'), 'err');
        } else {
          /* 서버가 권한·시트 오류로 응답하면 이 브라우저에 저장합니다. */
          t.standby = next; save();
          toast(L('실시간 DB 대신 이 브라우저에 저장했습니다.', 'Saved in this browser instead of the live database.'), 'ok');
        }
      } catch (err) {
        t.standby = next; save();
        toast(L('서버에 연결하지 못해 이 브라우저에 저장했습니다.', 'Could not reach the server — saved in this browser.'), 'ok');
      }
    });

    $$('[data-live-subject]').forEach(btn => btn.addEventListener('click', async () => {
      const me = liveMe();
      btn.classList.toggle('on');
      const picked = $$('[data-live-subject]').filter(x => x.classList.contains('on')).map(x => x.dataset.liveSubject);
      const saveLocal = () => {
        t.subjects = picked; save();
        toast(L('담당 분야를 이 브라우저에 저장했습니다. 실시간 DB가 연결되면 서버에도 저장됩니다.', 'Subjects saved in this browser — they sync once the live database is back.'), 'ok');
      };
      if (!me || !liveOn() || !liveCache.cred) { saveLocal(); return; }
      try {
        const res = await liveCall('setAvailability', { login: liveCache.cred.login, pin: liveCache.cred.pin, subjects: picked });
        if (res && res.ok) { me.teacher.subjects = picked; t.subjects = picked; toast(L('담당 분야를 저장했습니다.', 'Subjects saved.'), 'ok'); }
        else if (res && (res.error === 'login_or_pin' || res.error === 'not_approved')) { toast((res && res.message) || L('저장하지 못했습니다.', 'Could not save.'), 'err'); }
        else saveLocal();
      } catch (err) { saveLocal(); }
    }));

  }

  /* ------------------------------------------------------------------ */
  /* 관리자 — 강사 등재 · 대기 현황 · 수동 배정                          */
  /* ------------------------------------------------------------------ */
  const LIVE_SLOTS = () => {
    const out = [];
    const from = toMin(((CFG.live || {}).defaultFrom) || '10:00');
    const to = toMin(((CFG.live || {}).defaultTo) || '21:00');
    for (let m = from; m <= to; m += 30) out.push(`${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`);
    return out;
  };

  /* 관리자 강사 카드 — 사진·이름·경력(경력 연수 + 한 줄 소개)·가능 시간을 한눈에 보고
     [✅ 승인]만 누르면 되는 형태. 승인 대기 카드를 맨 위에 둡니다. */
  function adminTeacherWhen(t) {
    const days = (t.availableDays || []).map(d => {
      const w = CFG.weekdays.find(x => String(x.value) === String(Number(d)));
      return w ? w.label : String(d);
    });
    const slots = (t.availableSlots || []).slice().sort((a, b) => toMin(a) - toMin(b));
    const span = slots.length
      ? (slots[0] !== slots[slots.length - 1] ? `${slots[0]}~${slots[slots.length - 1]}` : slots[0])
      : '';
    return [days.join('·'), span].filter(Boolean).join(' ') || L('가능 시간 미정', 'no hours yet');
  }

  function adminTeacherCard(t) {
    const id = esc(t.teacherId);
    const approved = !!t.approved;
    const typeLabel = isKoreanTutor({ id: t.teacherId, login: t.login })
      ? L('한국어 전담 · 대표강사', 'Korean lead teacher')
      : ((CFG.teacherTypes.find(x => x.id === t.type) || {}).short || t.type);
    const place = String(t.place || '').trim();
    const career = String(t.career || '').trim();
    const strengths = String(t.strengths || '').trim();
    const appeal = String(t.appeal || '').replace(/\s+/g, ' ').trim();
    const initial = String(t.name || '?').trim().slice(0, 1);
    const photo = String(t.photo || '').trim();
    const subjects = (t.subjects || []).map(sid => ((CFG.subjects.find(s => s.id === sid) || {}).name || sid)).join(' · ');
    return `<article class="tcard ${approved ? '' : 'pending'}" data-teacher-card="${id}" data-adm-row="teacher" data-adm-status="${approved ? 'approved' : 'pending'}${t.standby === 'ON' ? ' standby' : ''}">
      <div class="tcard-photo">${photo ? `<img src="${esc(photo)}" alt="" loading="lazy" />` : `<span>${esc(initial)}</span>`}</div>
      <div class="tcard-main">
        <div class="tcard-top">
          <div class="tcard-name">
            <b>${esc(t.name)}</b>
            ${approved ? '<span class="badge badge-mint">✅ 등재</span>' : '<span class="badge badge-yellow">⏳ 승인 대기</span>'}
            ${career ? `<span class="tcard-chip">${L('경력', 'Experience')} ${esc(career)}</span>` : ''}
            <p class="tcard-sub">${esc(typeLabel)}${place ? ' · ' + esc(place) : ''} · ID ${esc(t.login)} · PIN ${esc(t.pin || '')}</p>
          </div>
          <div class="tcard-actions">
            ${approved ? '' : `<button type="button" class="btn btn-primary tcard-approve" data-live-approve="${id}" data-approved="0">✅ ${L('승인', 'Approve')}</button>`}
            ${(!approved && t.email) ? `<button type="button" class="btn btn-line btn-sm" data-live-approve-mail="${id}" title="${L('승인하고 그 강사에게 안내 메일도 보냅니다.', 'Approve and also email the teacher.')}">✉️ ${L('승인+메일', 'Approve+mail')}</button>` : ''}
            ${approved
              ? `<button type="button" class="btn btn-line btn-sm" data-live-del-teacher="${id}">${L('삭제', 'Delete')}</button>`
              : `<button type="button" class="btn btn-line tcard-reject" data-live-del-teacher="${id}" data-reject="1">${L('거부·삭제', 'Reject')}</button>`}
          </div>
        </div>
        <p class="tcard-line">${strengths ? esc(strengths) : `<span style="color:#8a93a6">${L('한 줄 소개 미작성', 'no one-line intro yet')}</span>`}</p>
        ${appeal ? `<p class="tcard-appeal">${esc(appeal)}</p>` : ''}
        <div class="tcard-meta">
          <span><span class="k">${L('분야', 'Subjects')}</span> ${esc(subjects || '-')}</span>
          <span><span class="k">${L('가능', 'Hours')}</span> ${esc(adminTeacherWhen(t))} <span class="k">KST</span></span>
          <button type="button" class="live-pill live-pill-btn ${t.standby === 'ON' ? '' : 'off'}" data-live-toggle-standby="${id}" data-standby="${esc(t.standby || 'OFF')}" title="${L('눌러서 대기 ON/OFF를 바꿉니다', 'Tap to switch standby ON/OFF')}" aria-label="${L('대기 상태 바꾸기', 'Toggle standby')}"><span class="dot"></span>${t.standby === 'ON' ? L('대기 ON', 'Standby ON') : L('대기 OFF', 'Standby OFF')}<i class="pill-ico" aria-hidden="true">↻</i></button>
          <span class="tcard-payout"><span class="k">💳 ${L('수취 계좌', 'Payout')}</span> ${hasPayout(t) ? `${esc(payoutLine(t))} <button type="button" class="btn btn-line btn-sm" data-copy-text="${esc(payoutDigits(t))}" title="${L('계좌번호 복사', 'Copy account number')}">📋</button>` : `<span class="pay-none">${L('미등록', 'not registered')}</span>`}</span>
          <span><span class="k">✉️ ${L('이메일', 'Email')}</span> ${t.email ? esc(t.email) : `<span class="pay-none">${L('미등록 — 수업·리마인더 메일을 받을 수 없습니다. 강사에게 포털 [내 프로필]에서 이메일을 입력하라고 안내해 주세요.', 'not registered — no class or reminder emails. Ask the teacher to add it in their portal profile.')}</span>`}</span>
          <span><span class="k">${L('배정', 'Classes')}</span> ${t.activeCount || 0}${L('건', '')}</span>
        </div>
        <div class="tcard-more" hidden>
          <button type="button" class="btn btn-line btn-sm" data-live-toggle-standby="${id}" data-standby="${esc(t.standby)}">${t.standby === 'ON' ? L('대기 OFF', 'Standby OFF') : L('대기 ON', 'Standby ON')}</button>
          <button type="button" class="btn ${t.featuredOnHome ? 'btn-soft' : 'btn-line'} btn-sm" data-live-feature="${id}" data-on="${t.featuredOnHome ? '1' : '0'}">${t.featuredOnHome ? L('⭐ 첫화면 ON', '⭐ Home ON') : L('첫화면 OFF', 'Home OFF')}</button>
          ${approved ? `<button type="button" class="btn btn-line btn-sm" data-live-approve="${id}" data-approved="1">${L('비활성', 'Deactivate')}</button>` : ''}
          ${t.kakaoId ? `<span class="tcard-kakao">💬 ${esc(t.kakaoId)}</span><button type="button" class="btn btn-line btn-sm" data-copy-text="${esc(t.kakaoId)}">📋</button>` : ''}
        </div>
        <button type="button" class="btn btn-line btn-sm tcard-more-btn" data-tcard-more="${id}">⚙️ ${L('더보기', 'More')}</button>
      </div>
    </article>`;
  }

  /* 🧑‍🏫 강사 등재·대기 라이브 탭 — 클라이언트 검색·상태 필터 (2026-12-29 P1-6) */
  let adminLiveQ = '';
  let adminLiveStatus = '';
  function admFilterHtml() {
    return `<div class="panel panel-pad adm-filter" style="margin-bottom:16px">
      <div class="adm-filter-row">
        <input id="adm-q" type="search" value="${esc(adminLiveQ)}" autocomplete="off" placeholder="🔍 이름 · 연락처 · 메모 · 예약번호 검색" aria-label="검색" />
        <select id="adm-status" aria-label="상태 필터">
          <option value="">상태 전체</option>
          <option value="waiting">매칭 대기</option>
          <option value="matched">배정됨</option>
          <option value="confirmed">확정</option>
          <option value="pending">승인 · 입금 대기</option>
          <option value="sent">결과지 전송</option>
          <option value="closed">자동 정리 · 취소</option>
        </select>
        <span class="adm-count" id="adm-count"></span>
      </div>
      <p class="note-line" style="margin:8px 0 0">표시된 행은 위 검색어·상태로 바로 걸러집니다. 검색어가 비어 있으면 전체가 보입니다.</p>
    </div>`;
  }
  function applyAdminLiveFilter() {
    const rows = $$('[data-adm-row]');
    const q = String(adminLiveQ || '').trim().toLowerCase();
    let shown = 0;
    rows.forEach(el => {
      const text = String(el.textContent || '').toLowerCase();
      const st = String(el.dataset.admStatus || '').split(' ');
      const okQ = !q || text.indexOf(q) >= 0;
      const okS = !adminLiveStatus || st.indexOf(adminLiveStatus) >= 0;
      const ok = okQ && okS;
      el.hidden = !ok;
      if (ok) shown += 1;
    });
    const c = $('#adm-count');
    if (c) c.textContent = `Showing ${shown} / ${rows.length}`;
  }

  function liveAdminTab() {
    const d = liveCache.admin;
    const pinProblem = liveCache.adminError === 'admin_pin' || liveCache.adminError === 'admin_pin_missing';
    const invite = inviteAdminPanel(!!d, pinProblem);
    const local = inviteLocalRoster();
    if (!liveOn()) {
      return invite + local + `<div class="panel empty"><span class="empty-ico">🔌</span>실시간 백엔드 주소가 설정되지 않았습니다. <code>config.js</code>의 <code>live.apiUrl</code>에 Apps Script 웹앱 주소를 넣어 주세요.</div>`;
    }
    if (!d) {
      if (liveCache.adminError) {
        const pinProblem = liveCache.adminError === 'admin_pin' || liveCache.adminError === 'admin_pin_missing';
        const msg = liveCache.adminError === 'admin_pin_missing'
          ? L('관리자 비밀번호를 이 탭에서 확인하지 못했습니다(새로고침됨).', 'The admin password is no longer held in this tab (page was reloaded).')
          : (liveCache.adminError === 'admin_pin'
            ? L('관리자 비밀번호가 서버(Apps Script 속성 ADMIN_PIN)와 다릅니다.', 'The admin password differs from the server (Apps Script property ADMIN_PIN).')
            : liveCache.adminError);
        const tip = pinProblem
          ? `<br /><button type="button" class="btn btn-line btn-sm" data-action="admin-login" style="margin-top:10px">🔑 ${L('관리자 비밀번호 다시 입력', 'Enter the admin password again')}</button>`
          : '<br /><span style="font-size:12.5px;color:#8a5a00">초대코드 등록은 위 코드로 이 브라우저에서 바로 시험할 수 있습니다(등록된 강사는 이 브라우저에 저장).</span>';
        return invite + local + `<div class="panel empty"><span class="empty-ico">🔌</span><b>실시간 운영 DB에 연결하지 못했습니다.</b><br /><span style="font-size:12.5px">${esc(msg)}</span>${tip}</div>`;
      }
      return invite + local + `<div class="panel empty"><span class="empty-ico">⏳</span>실시간 운영 DB를 불러오는 중입니다…</div>`;
    }
    const st = d.stats || {};
    const teachers = d.teachers || [];
    const bookings = d.bookings || [];
    const tests = d.levelTests || [];
    const waiting = bookings.filter(b => b.status === 'waiting');
    /* 승인 대기 강사를 맨 위로 — 대표님이 위에서부터 [✅ 승인]만 누르면 되도록. */
    const pendingCards = teachers.filter(t => !t.approved);
    const rosterList = teachers.slice().sort((a, b) => {
      const pa = a.approved ? 1 : 0, pb = b.approved ? 1 : 0;
      if (pa !== pb) return pa - pb;
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });

    /* 강사 카드 패널 — 메일 링크로 들어오면 맨 위에, 평소에는 명부 자리에 둡니다. */
    const rosterPanel = `<div class="panel" style="margin-bottom:16px">
        <div class="panel-head"><div><h2>🧑‍🏫 강사 등재 · 대기</h2><p>사진·이름·경력을 한눈에 보고, 초대코드로 들어온 강사는 <b>[✅ 승인]</b>만 누르면 홈페이지·시간표에 바로 나오고 수업용 교재가 열립니다. 카드의 <b>● 대기 ON/OFF</b> 배지를 <b>직접 눌러</b> 바로 바꿀 수 있고, 첫화면 노출은 <b>⚙️ 더보기</b>에 있습니다.</p></div></div>
        <div class="panel-pad" style="padding-top:12px" id="live-roster">
          ${teachers.length ? `
            ${pendingCards.length ? `<div class="tcard-callout">⏳ <b>승인 대기 ${pendingCards.length}명</b> — 아래 카드에서 <b>[✅ 승인]</b>만 누르면 됩니다.</div>` : ''}
            <div class="tcard-list">${rosterList.map(adminTeacherCard).join('')}</div>` : '<div class="live-empty">아직 등재된 강사가 없습니다. 위에서 첫 강사를 등재해 주세요.</div>'}
        </div>
      </div>`;

    return `
      ${adminFocus ? rosterPanel : invite}
      ${admFilterHtml()}
      <div class="kpi-grid" id="live-kpis">
        <div class="kpi"><span>정식 등재 강사</span><strong>${st.approved || 0}<small> 명</small></strong></div>
        <div class="kpi"><span>승인 대기</span><strong>${teachers.filter(t => !t.approved).length}<small> 명</small></strong></div>
        <div class="kpi"><span>대기 ON</span><strong>${st.standby || 0}<small> 명</small></strong></div>
        <div class="kpi"><span>배정된 수업</span><strong>${st.booked || 0}<small> 건</small></strong></div>
        <div class="kpi"><span>매칭 대기</span><strong>${st.waiting || 0}<small> 건</small></strong></div>
      </div>

      <details class="panel" style="margin-bottom:16px" ${teachers.length ? '' : 'open'}>
        <summary style="cursor:pointer;padding:16px 18px;font-weight:800;font-size:15px">➕ 정식 강사 등재 (인터뷰 합격자)</summary>
        <div class="panel-pad" style="padding-top:0">
          <p style="font-size:13px;color:var(--muted);margin-bottom:12px">여기서 등재한 강사만 강사 포털에 로그인할 수 있고, 대기 ON 인 강사에게 학생이 자동 배정됩니다.</p>
          <form id="live-teacher-form" class="live-form-grid">
            <div class="field"><label>이름 <span class="req">*</span></label><input name="name" type="text" placeholder="예) 마리아" required /></div>
            <div class="field"><label>강사 ID <span class="req">*</span></label><input name="login" type="text" placeholder="예) maria (영문·숫자 3~20)" required /></div>
            <div class="field"><label>초기 PIN (4자리) <span class="req">*</span></label><input name="pin" type="text" inputmode="numeric" placeholder="예) 4821" maxlength="4" required /></div>
            <div class="field"><label>강사 유형</label>
              <select name="type">${CFG.teacherTypes.map(tt => `<option value="${tt.id}">${esc(tt.name)}</option>`).join('')}</select>
              <span class="hint" id="live-new-pay">강사 페이 30분 ${won(payOfType('ph', 30))} · 50분 ${won(payOfType('ph', 50))}</span>
            </div>
            <div class="field"><label>거주지</label><input name="place" type="text" placeholder="예) 필리핀 세부 / 서울" /></div>
            <div class="field"><label>카카오톡 ID / LINE ID</label><input name="kakaoId" type="text" placeholder="예) Kakao: myid / LINE: myline" /></div>
            <div class="field full" style="grid-column:1/-1"><label>담당 분야</label>
              <div class="live-chips" id="live-new-subjects">${selectableSubjects().filter(s => !s.custom).map(s => `<button type="button" class="live-chip ${['conv'].indexOf(s.id) >= 0 ? 'on' : ''}" data-new-subject="${esc(s.id)}">${esc(s.name)}</button>`).join('')}</div>
            </div>
            <div class="field full" style="grid-column:1/-1"><label>가능 요일 (한국 시간 KST)</label>
              <div class="live-chips" id="live-new-days">${CFG.weekdays.map(d => `<button type="button" class="live-chip on" data-new-day="${d.value}">${d.label}</button>`).join('')}</div>
            </div>
            <div class="field"><label>가능 시작</label><select name="from">${LIVE_SLOTS().filter(t => t.endsWith(':00')).map(t => `<option value="${t}" ${t === (CFG.live.defaultFrom || '10:00') ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
            <div class="field"><label>가능 종료</label><select name="to">${LIVE_SLOTS().filter(t => t.endsWith(':00')).map(t => `<option value="${t}" ${t === (CFG.live.defaultTo || '21:00') ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
            <div class="field"><label>등재 직후 대기</label><select name="standby"><option value="ON">ON (바로 배정 받기)</option><option value="OFF">OFF</option></select></div>
            <div class="field full" style="grid-column:1/-1;display:flex;align-items:end">
              <button type="submit" class="btn btn-primary">✅ 정식 강사로 등재</button>
            </div>
          </form>
        </div>
      </details>

      ${adminFocus ? '' : rosterPanel}

      <div class="panel" style="margin-bottom:16px">
        <div class="panel-head"><div><h2>학생 신청 · 자동 매칭 결과</h2><p>매칭이 안 된 신청은 오른쪽에서 강사를 골라 직접 배정할 수 있습니다.</p></div></div>
        <div class="panel-pad" style="padding-top:12px" id="live-requests">
          ${bookings.length ? bookings.map(b => {
            const tt = (CFG.teacherTypes.find(x => x.id === b.teacherType) || {}).short || b.teacherType;
            const cands = teachers.filter(t => t.type === b.teacherType && t.approved);
            return `<div class="live-row" style="grid-template-columns:1.5fr 1fr 1fr auto" data-booking-row="${esc(b.bookingId)}" data-adm-row="booking" data-adm-status="${esc([b.status, b.status === 'waiting' ? 'waiting' : 'matched'].filter(Boolean).join(' '))}">
              <div>
                <b>${esc(b.studentName)}</b> <span class="sub">${esc(b.studentContact)} · ${esc(b.subject || b.program)} · ${b.duration}분 · ${esc(tt)}</span>
                <span class="sub" style="display:block;margin-top:2px">🎂 학생 나이: ${b.studentAge ? esc(b.studentAge) : '<b style="color:#c0392b">미입력</b>'} <input type="text" data-age-input="booking" data-age-id="${esc(b.bookingId)}" value="${esc(b.studentAge || '')}" placeholder="예: 초등5 / 성인 / 18세" maxlength="40" style="font-size:12px;padding:3px 6px;width:130px" /> <button type="button" class="btn btn-line btn-sm" data-age-save="booking" data-age-id="${esc(b.bookingId)}">나이 저장</button></span>
                <span class="sub" style="display:block">희망 ${(b.prefs || []).map(p => `${CFG.weekdays.find(w => w.value === Number(p.weekday)) ? CFG.weekdays.find(w => w.value === Number(p.weekday)).label : p.weekday} ${p.time}`).join(' / ')} (KST)</span>
                ${b.note ? `<span class="sub" style="display:block;color:#7a4a00;font-weight:700">📝 ${esc(b.note)}</span>` : ''}
                ${b.price ? `<span class="sub" style="display:block">💳 ${won(b.price)}${b.couponCode ? ` · 🎟️ ${esc(b.couponCode)} (-${won(b.couponDiscount || 0)})` : ''}${b.ownCouponDiscount ? ` · ${L('보유 쿠폰', 'my coupon')} (-${won(b.ownCouponDiscount)})` : ''}</span>` : ''}
              </div>
              <div>${b.status === 'waiting' ? '<span class="badge badge-yellow">매칭 대기</span>' : `<span class="badge badge-mint">${esc(b.matchedTeacherName)}</span>`}<span class="sub" style="display:block">${esc(b.days || '')} ${esc(b.time || '')}</span></div>
              <div class="sub">${b.roomName ? roomLinkRow(b.roomName) : '-'}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <select data-live-assign="${esc(b.bookingId)}" data-kind="booking" style="font-size:12.5px;padding:6px">
                  <option value="">— 강사 선택 —</option>
                  ${cands.map(t => `<option value="${esc(t.teacherId)}" ${b.matchedTeacherId === t.teacherId ? 'selected' : ''}>${esc(t.name)} (${t.activeCount}건)</option>`).join('')}
                </select>
                <button type="button" class="btn btn-line btn-sm" data-live-del-booking="${esc(b.bookingId)}">삭제</button>
              </div>
            </div>`;
          }).join('') : '<div class="live-empty">아직 신청이 없습니다.</div>'}
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><div><h2>무료 레벨테스트 · 자동 매칭</h2><p>레벨테스트도 같은 규칙으로 대기 강사에게 배정됩니다.</p></div></div>
        <div class="panel-pad" style="padding-top:12px">
          ${tests.length ? tests.map(l => `
            <div class="live-row" style="grid-template-columns:1.5fr 1fr 1fr auto${l.status === 'merged' || l.status === 'auto_cleared' || l.status === 'cancelled' ? ';opacity:.55' : ''}" data-test-row="${esc(l.testId)}" data-adm-row="test" data-adm-status="${esc([l.status, ['merged', 'auto_cleared', 'cancelled'].includes(l.status) ? 'closed' : '', l.reportSentAt ? 'sent' : ''].filter(Boolean).join(' '))}">
              <div><b>${esc(l.name)}</b> ${ltLearnerTag(l)} <span class="sub">📞 ${esc(l.contact)}</span>
                <button type="button" class="btn btn-line btn-sm" data-copy-text="${esc(l.contact)}">📋</button>
                <span class="sub">✉️ ${esc(l.email || L('없음', 'none'))}</span>
                ${l.email ? `<button type="button" class="btn btn-line btn-sm" data-copy-text="${esc(l.email)}">📋</button>` : ''}
                <span class="sub" style="display:block;margin-top:2px">🎂 학생 나이: ${l.learnerAge ? esc(l.learnerAge) : '<b style="color:#c0392b">미입력</b>'} <input type="text" data-age-input="leveltest" data-age-id="${esc(l.testId)}" value="${esc(l.learnerAge || '')}" placeholder="예: 초등5 / 성인 / 18세" maxlength="40" style="font-size:12px;padding:3px 6px;width:130px" /> <button type="button" class="btn btn-line btn-sm" data-age-save="leveltest" data-age-id="${esc(l.testId)}">나이 저장</button></span>
                <span class="sub" style="display:block">${esc(l.program || '')}${l.reportSentAt ? ' · 📄 ' + L('결과지 전송', 'result sent') : ''}</span>
                ${((l.prefDays || []).length || l.prefTime || l.prefStart || (l.confirmedDays || []).length || l.confirmedTime || l.confirmedStartDate) ? `<span class="sub" style="display:block;color:#41506b">${[((l.prefDays || []).length || l.prefTime) ? `${L('희망 정규 수업', 'Wanted regular')} <b>${esc(regularWhen(l.prefDays, l.prefTime))}</b>${l.prefWeekly ? ` · ${L(`주 ${l.prefWeekly}회`, `${l.prefWeekly}×/week`)}` : ''}${l.prefMinutes ? ` · ${L(`${l.prefMinutes}분`, `${l.prefMinutes} min`)}` : ''}` : '', l.prefStart ? `${L('희망 수업 시작일', 'start')} <b>${fmtDate(l.prefStart)}</b>` : '', ((l.confirmedDays || []).length || l.confirmedTime) ? `✅ ${L('확정 희망 시간', 'confirmed')} <b>${esc(regularWhen(l.confirmedDays, l.confirmedTime))}</b>` : '', l.confirmedStartDate ? `${L('확정 시작일', 'start')} <b>${fmtDate(l.confirmedStartDate)}</b>` : ''].filter(Boolean).join(' · ')}</span>` : ''}${roomLinkRow(l.roomName)}</div>
              <div>${l.status === 'merged' || l.status === 'auto_cleared'
                  ? `<span class="badge badge-blue">${L('자동 정리 · 시간 확정', 'Auto-cleared · time confirmed')}</span>`
                  : (l.status === 'cancelled'
                    ? `<span class="badge badge-red">${L('취소 (학생 요청)', 'Cancelled (student)')}</span>`
                    : (l.status === 'waiting' ? '<span class="badge badge-yellow">매칭 대기</span>' : `<span class="badge badge-mint">${esc(l.matchedTeacherName)}</span>`))}<span class="sub" style="display:block">${esc(l.confirmedSlot || l.preferredTime || '')} (KST)${l.confirmedSlot ? ' · ✅ ' + L('강사 확정', 'confirmed') : ''}</span></div>
              <div class="sub">${esc(l.note || '')}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <select data-live-assign="${esc(l.testId)}" data-kind="leveltest" style="font-size:12.5px;padding:6px">
                  <option value="">— 강사 선택 —</option>
                  ${teachers.filter(t => t.approved).map(t => `<option value="${esc(t.teacherId)}" ${l.matchedTeacherId === t.teacherId ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
                </select>
                ${l.status === 'confirmed' ? `<button type="button" class="btn btn-line btn-sm" data-lt-resched="${esc(l.testId)}">⏰ ${L('레테 시간 변경', 'Reschedule test')}</button>` : ''}
                ${(l.status === 'merged' || l.status === 'auto_cleared' || l.status === 'cancelled') ? '' : `<button type="button" class="btn btn-line btn-sm" data-sched-edit="${esc(l.testId)}">🗓️ ${L('일정 변경', 'Edit schedule')}</button>`}
                <button type="button" class="btn btn-line btn-sm" data-live-del-test="${esc(l.testId)}">삭제</button>
              </div>
            </div>`).join('') : '<div class="live-empty">아직 레벨테스트 신청이 없습니다.</div>'}
        </div>
      </div>
      ${local}`;
  }

  /* 관리자 화면 — 초대코드 확인·변경 */
  function inviteAdminPanel(serverOk, pinProblem) {
    const code = liveCache.inviteCode
      || ((serverOk && liveCache.admin && liveCache.admin.inviteCode) ? String(liveCache.admin.inviteCode) : '')
      || inviteCodeNow();
    const stateLine = liveCache.inviteCode
      ? L(`실시간 DB에 저장된 코드입니다 — 지인 휴대폰을 비롯한 모든 브라우저에 ‘${liveCache.inviteCode}’가 적용됩니다.`, `Stored in the live database — “${liveCache.inviteCode}” is the code on every browser, including a friend’s phone.`)
      : (pinProblem
        ? L('관리자 비밀번호를 다시 입력하면 서버(실시간 DB)의 초대코드를 확인합니다.', 'Enter the admin password again to check the invite code stored on the server.')
        : (serverOk
        ? (code
          ? L('실시간 DB에 저장된 코드입니다 — 지인 휴대폰을 비롯한 모든 브라우저에 이 코드가 적용됩니다.', 'Stored in the live database — this code works on every browser, including a friend’s phone.')
          : L('아직 서버에 초대코드가 없습니다 — 아래 칸에서 코드를 정하면 그때부터 초대 등록이 열립니다.', 'No invite code is set on the server yet — set one in the box below and friend registration opens.'))
        : (!liveCache.adminError && liveOn()
          ? L('실시간 DB에서 현재 코드를 확인하는 중입니다…', 'Checking the current code in the live database…')
          : L('지금은 실시간 DB에 연결되지 않아 이 브라우저 기준 코드입니다. 지인에게는 아래 코드를 알려 주세요.', 'The live database is unreachable, so this is the code for this browser only. For now, give friends the code shown below.'))));
    return `
      <div class="panel panel-pad invite-admin" id="invite-admin">
        <div class="invite-admin-head">
          <div>
            <h2>🔑 초대코드 — 지인이 직접 강사 등록</h2>
            <p>이 코드를 알려 준 지인은 <b>강사 로그인 → ‘초대코드로 강사 등록’</b>에서 스스로 계정을 만들 수 있습니다. 등록하면 <b>승인 대기</b>로 명부와 관리자 화면에 바로 오르고 대표님께 알림 메일이 가며, <b>[✅ 승인]</b>을 누르면 홈페이지·시간표에 노출되고 수업용 교재와 파닉스 수업가이드가 열립니다.</p>
          </div>
        </div>
        <div class="invite-admin-row">
          <div class="invite-now"><span>${L('지금 초대코드', 'Current code')}</span><strong id="invite-now">${code ? esc(code) : '—'}</strong></div>
          <div class="invite-btns">
            <button type="button" class="btn btn-line btn-sm" data-invite-copy="${esc(code)}">📋 ${L('코드 복사', 'Copy code')}</button>
            <button type="button" class="btn btn-line btn-sm" data-invite-link="${esc(code)}">🔗 ${L('초대 링크 복사', 'Copy invite link')}</button>
          </div>
        </div>
        <div class="invite-admin-edit">
          <input id="invite-input" type="text" maxlength="24" value="${esc(code)}" placeholder="${L('새 초대코드 (영문·숫자 4자 이상)', 'New code (4+ letters or numbers)')}" class="code-input" aria-label="${L('새 초대코드', 'New invite code')}" />
          <button type="button" class="btn btn-primary btn-sm" id="invite-save">${L('코드 바꾸기', 'Change code')}</button>
        </div>
        <p class="invite-state" id="invite-state">${esc(stateLine)}</p>
      </div>`;
  }

  /* 관리자 화면 — 이 브라우저에 초대코드로 등록된 강사 */
  function inviteLocalRoster() {
    const inv = (state.teachers || []).filter(t => t.registeredVia === 'invite');
    if (!inv.length) return '';
    return `
      <div class="panel" style="margin-bottom:16px">
        <div class="panel-head"><div><h2>🔑 초대코드로 등록된 강사</h2><p>이 브라우저에 저장된 강사입니다. 실시간 DB에 연결되면 서버 명부에도 함께 나타납니다.</p></div></div>
        <div class="panel-pad" style="padding-top:12px">
          ${inv.map(t => `
            <div class="live-row" style="grid-template-columns:1.5fr 1fr .8fr .7fr auto">
              <div><b>${esc(t.name.ko || t.name.en)}</b> ${t.approved === false ? '<span class="badge badge-yellow">⏳ 승인 대기</span>' : ''} ${t.email ? '' : '<span class="badge badge-red">✉️ 이메일 미등록</span>'} <span class="sub">${esc((CFG.teacherTypes.find(x => x.id === t.type) || {}).short || t.type)} · ID ${esc(t.login)} · PIN ${esc(t.pin || '')}${t.kakaoId ? ` · 💬 ${esc(t.kakaoId)}` : ''}${t.email ? ` · ✉️ ${esc(t.email)}` : ''}</span></div>
              <div class="sub">${(t.subjects || []).map(id => esc(((CFG.subjects.find(s => s.id === id) || {}).name || id))).join(' · ') || '-'}</div>
              <div class="sub">${Object.keys(t.availability || {}).map(d => (CFG.weekdays.find(w => w.value === Number(d)) || {}).label || d).join(' ')}</div>
              <div><span class="live-pill ${t.standby === 'ON' ? '' : 'off'}"><span class="dot"></span>${esc(t.standby || 'OFF')}</span></div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${t.approved === false ? `<button type="button" class="btn btn-primary btn-sm" data-invite-approve="${esc(t.id)}">✅ 승인</button>` : ''}
                <button type="button" class="btn ${t.featuredOnHome === false ? 'btn-line' : 'btn-soft'} btn-sm" data-invite-feature="${esc(t.id)}" data-on="${t.featuredOnHome === false ? '0' : '1'}" title="${L('클릭하면 첫화면 노출을 켜고 끕니다.', 'Click to turn the home-page card on or off.')}">${t.featuredOnHome === false ? '첫화면 OFF' : '⭐ 첫화면 ON'}</button>
                <button type="button" class="btn btn-line btn-sm" data-invite-del="${esc(t.id)}">${L('삭제', 'Delete')}</button>
              </div>
            </div>`).join('')}
        </div>
      </div>`;
  }

  /* 실시간 DB(ScriptProperties)의 초대코드를 읽어 이 브라우저와 맞춥니다.
     시트 권한이 없어도 이 호출은 되므로, 명부를 못 불러와도 현재 코드는 정확히 보입니다. */
  let inviteReadBusy = false;
  async function liveLoadInviteCode(render) {
    if (!liveOn() || inviteReadBusy) return;
    inviteReadBusy = true;
    try {
      const res = await liveCall('adminGetInviteCode', { adminPin: String(adminPinNow()) }, { timeout: 12000 });
      if (res && res.ok) {
        const serverCode = String(res.inviteCode || '').trim();
        if (!serverCode) {
          /* 서버에 아직 코드가 없습니다 — 예전에 이 브라우저에 저장된 코드는 지웁니다(대체값 없음). */
          if (liveCache.inviteCode || (state && state.inviteCode)) {
            liveCache.inviteCode = '';
            state.inviteCode = '';
            save();
            if (render) renderAdmin();
          }
        } else {
        const had = !!liveCache.inviteCode;
        liveCache.inviteCode = serverCode;
        let localChanged = false;
        if (codeKey(liveCache.inviteCode) !== codeKey(inviteCodeNow())) {
          state.inviteCode = liveCache.inviteCode;
          save();
          localChanged = true;
        }
        /* 서버 코드를 처음 받았거나 이 브라우저 코드를 맞췄을 때만 다시 그립니다(반복 방지). */
        if (render && (!had || localChanged)) renderAdmin();
        }
      }
    } catch (err) { /* 서버에 닿지 않으면 이 브라우저 코드를 그대로 보여 줍니다 */ }
    finally { inviteReadBusy = false; }
  }

  function wireInviteAdmin() {
    const copyBtn = $('[data-invite-copy]');
    if (copyBtn) copyBtn.addEventListener('click', () => {
      const code = copyBtn.dataset.inviteCopy || inviteCodeNow();
      if (!code) { toast(L('아직 초대코드가 없습니다. 아래 칸에서 먼저 정해 주세요.', 'There is no invite code yet — set one in the box below first.'), 'err'); return; }
      const say = () => toast(L(`초대코드 ‘${code}’를 복사했습니다. 지인에게 그대로 보내 주세요.`, `Invite code “${code}” copied — send it to your friend.`), 'ok');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(say).catch(() => toast(code, 'ok'));
      else toast(code, 'ok');
    });
    const linkBtn = $('[data-invite-link]');
    if (linkBtn) linkBtn.addEventListener('click', () => {
      const url = inviteLink(linkBtn.dataset.inviteLink || inviteCodeNow());
      if (!String(linkBtn.dataset.inviteLink || inviteCodeNow())) { toast(L('아직 초대코드가 없습니다. 아래 칸에서 먼저 정해 주세요.', 'There is no invite code yet — set one in the box below first.'), 'err'); return; }
      const say = () => toast(L('초대 링크를 복사했습니다. 링크를 받은 지인은 코드가 채워진 등록 화면을 봅니다.', 'Invite link copied — your friend opens the register form with the code filled in.'), 'ok');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(say).catch(() => toast(url, 'ok'));
      else toast(url, 'ok');
    });
    const saveBtn = $('#invite-save');
    if (saveBtn) saveBtn.addEventListener('click', async () => {
      const input = $('#invite-input');
      const code = codeKey(input ? input.value : '');
      if (code.length < 4) { toast(L('초대코드는 영문·숫자 4자 이상으로 정해 주세요.', 'Use at least 4 letters or numbers.'), 'err'); return; }
      const label = L('코드 바꾸기', 'Change code');
      saveBtn.disabled = true; saveBtn.textContent = L('저장 중…', 'Saving…');
      let onServer = false, pinErr = false;
      if (liveOn()) {
        try {
          const res = await liveCall('adminSetInviteCode', { adminPin: String(adminPinNow()), code }, { timeout: 12000 });
          onServer = !!(res && res.ok);
          pinErr = !!(res && res.error === 'admin_pin');
        } catch (err) { /* 서버에 닿지 않으면 이 브라우저에만 저장 */ }
      }
      saveBtn.disabled = false; saveBtn.textContent = label;
      if (pinErr) { toast(L('관리자 비밀번호가 서버(ADMIN_PIN)와 달라 코드를 저장하지 못했습니다.', 'The admin password differs from the server (ADMIN_PIN), so the code was not saved there.'), 'err'); return; }
      state.inviteCode = code;
      if (onServer) liveCache.inviteCode = code;
      if (liveCache.admin) liveCache.admin.inviteCode = code;
      log(`초대코드를 ${code} 로 바꿨습니다 (${onServer ? '실시간 DB' : '이 브라우저'}).`);
      save();
      toast(onServer
        ? L(`초대코드를 ${code} 로 바꿨습니다 — 모든 브라우저에 적용됩니다.`, `Invite code changed to ${code} — it applies on every browser.`)
        : L(`초대코드를 ${code} 로 바꿨습니다 — 실시간 DB에 연결되지 않아 이 브라우저에만 적용됩니다.`, `Invite code changed to ${code} — saved in this browser only, as the live database is unreachable.`), onServer ? 'ok' : '');
      renderAdmin();
    });
    /* 첫화면 Best Teacher 노출 ON/OFF — 이 브라우저에 등록한 강사 */
    $$('[data-invite-feature]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.inviteFeature;
      const t = teacherById(id);
      if (!t) return;
      t.featuredOnHome = b.dataset.on !== '1';
      save();
      bestTeachers = null; bestTeachersAt = 0;
      renderAdmin();
      toast(t.featuredOnHome ? L('첫화면 Best Teacher에 노출합니다.', 'Shown on the home-page Best Teacher section.') : L('첫화면에서 뺐습니다.', 'Removed from the home page.'), 'ok');
    }));
    /* 이 브라우저에만 등록된 강사 — 승인 */
    $$('[data-invite-approve]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.inviteApprove;
      const t = teacherById(id);
      if (!t) return;
      t.approved = true;
      save();
      bestTeachers = null; bestTeachersAt = 0;
      renderAdmin();
      toast(L('승인했습니다 — 홈페이지·시간표에 노출되고 수업용 교재·파닉스 수업가이드가 열렸습니다.', 'Approved — now on the homepage and timetable, with the textbooks and phonics guide open.'), 'ok');
    }));
    $$('[data-invite-del]').forEach(b => b.addEventListener('click', async () => {
      const id = b.dataset.inviteDel;
      const t = teacherById(id);
      if (!t) return;
      const ok = await confirmDialog({
        title: L('등록한 강사를 명부에서 지울까요?', 'Remove this teacher?'),
        message: L(`${esc(t.name.ko || t.name.en)}(${esc(t.login)}) 강사를 명부에서 지웁니다. 이 브라우저에 저장된 계정만 지워집니다.`, `Removes ${esc(t.name.ko || t.name.en)} (${esc(t.login)}) from this browser’s list.`),
        okText: L('삭제', 'Delete'), tone: 'danger'
      });
      if (!ok) return;
      state.teachers = state.teachers.filter(x => x.id !== id);
      if (session && session.role === 'teacher' && session.teacherId === id) setSession(null);
      log(`${t.name.ko} 강사(초대 등록)를 명부에서 지웠습니다.`);
      save();
      renderAdmin();
      toast(L('명부에서 지웠습니다.', 'Removed.'), 'ok');
    }));
  }

  async function liveLoadAdmin(render) {
    if (!liveOn()) return;
    if (!adminPinNow()) {
      liveCache.admin = null;
      liveCache.adminError = 'admin_pin_missing';
      if (render) renderAdmin();
      return;
    }
    try {
      const res = await liveCall('adminState', { adminPin: String(adminPinNow()) });
      if (res && res.ok) {
        liveCache.admin = res;
        liveCache.adminError = '';
        if (res.inviteCode && codeKey(res.inviteCode) !== codeKey(inviteCodeNow())) {
          state.inviteCode = String(res.inviteCode).trim();
          save();
        }
        if (render) renderAdmin();
      } else if (res && res.error === 'admin_pin') {
        if (liveCache.adminError !== 'admin_pin') { liveCache.adminError = 'admin_pin'; toast(L('관리자 비밀번호가 서버(Apps Script 속성 ADMIN_PIN)와 다릅니다. 로그아웃 후 다시 입력해 주세요.', 'The admin password differs from the server (Apps Script property ADMIN_PIN). Please log out and enter it again.'), 'err'); if (render) renderAdmin(); }
      } else if (res && res.error) {
        const msg = String(res.error).slice(0, 180);
        if (liveCache.adminError !== msg) { liveCache.adminError = msg; if (render) renderAdmin(); }
      }
    } catch (err) {
      const msg = '서버에 연결하지 못했습니다(응답 없음).';
      if (liveCache.adminError !== msg) { liveCache.adminError = msg; if (render) renderAdmin(); }
    }
  }

  function wireLiveAdmin() {
    /* 검색·상태 필터 (2026-12-29 P1-6) — 값은 변수에 남겨 두어 자동 새로고침 뒤에도 유지합니다. */
    const admQ = $('#adm-q');
    if (admQ) admQ.addEventListener('input', () => { adminLiveQ = admQ.value; applyAdminLiveFilter(); });
    const admS = $('#adm-status');
    if (admS) { admS.value = adminLiveStatus; admS.addEventListener('change', () => { adminLiveStatus = admS.value; applyAdminLiveFilter(); }); }
    applyAdminLiveFilter();
    const form = $('#live-teacher-form');
    if (form) {
      const newSubs = () => $$('#live-new-subjects [data-new-subject]').filter(b => b.classList.contains('on')).map(b => b.dataset.newSubject);
      const newDays = () => $$('#live-new-days [data-new-day]').filter(b => b.classList.contains('on')).map(b => Number(b.dataset.newDay));
      $$('#live-new-subjects [data-new-subject]').forEach(b => b.addEventListener('click', () => b.classList.toggle('on')));
      $$('#live-new-days [data-new-day]').forEach(b => b.addEventListener('click', () => b.classList.toggle('on')));
      /* 강사 유형을 바꾸면 지급 페이(수강료가 아닌 강사 페이)를 보여 줍니다. */
      const newType = form.querySelector('select[name=type]');
      const newPay = $('#live-new-pay');
      if (newType && newPay) {
        const paintPay = () => { newPay.textContent = `강사 페이 30분 ${won(payOfType(newType.value, 30))} · 50분 ${won(payOfType(newType.value, 50))}`; };
        newType.addEventListener('change', paintPay);
        paintPay();
      }
      form.addEventListener('submit', async ev => {
        ev.preventDefault();
        const f = new FormData(form);
        const from = toMin(String(f.get('from')));
        const to = toMin(String(f.get('to')));
        const days = newDays();
        const slots = LIVE_SLOTS().filter(t => toMin(t) >= from && toMin(t) <= to);
        const availability = {};
        days.forEach(d => { availability[d] = slots.slice(); });
        const btn = form.querySelector('button[type=submit]');
        if (btn) { btn.disabled = true; btn.textContent = '등재 중…'; }
        try {
          const res = await liveCall('adminRegisterTeacher', {
            adminPin: String(adminPinNow()),
            name: String(f.get('name') || '').trim(),
            login: String(f.get('login') || '').trim(),
            pin: String(f.get('pin') || '').trim(),
            type: String(f.get('type') || 'ph'),
            place: String(f.get('place') || '').trim(),
            kakaoId: String(f.get('kakaoId') || '').trim(),
            subjects: newSubs(),
            standby: String(f.get('standby') || 'ON'),
            availability
          });
          if (res && res.ok) {
            toast(`${res.teacher.name} 강사를 정식 등재했습니다. (ID ${res.teacher.login} · PIN ${res.teacher.pin})`, 'ok');
            form.reset();
            await liveLoadAdmin(true);
          } else {
            toast((res && res.error) || '등재하지 못했습니다.', 'err');
          }
        } catch (err) { toast('서버에 연결하지 못했습니다.', 'err'); }
        if (btn) { btn.disabled = false; btn.textContent = '✅ 정식 강사로 등재'; }
      });
    }

    $$('[data-live-toggle-standby]').forEach(btn => btn.addEventListener('click', async () => {
      const id = btn.dataset.liveToggleStandby;
      const next = btn.dataset.standby === 'ON' ? 'OFF' : 'ON';
      btn.disabled = true;
      try {
        const res = await liveCall('adminUpdateTeacher', { adminPin: String(adminPinNow()), teacherId: id, standby: next });
        if (res && res.ok) { toast(`대기 ${next} 로 바꿨습니다.`, 'ok'); await liveLoadAdmin(true); }
        else toast((res && res.error) || '바꾸지 못했습니다.', 'err');
      } catch (err) { toast('서버에 연결하지 못했습니다.', 'err'); }
      btn.disabled = false;
    }));

    $$('[data-live-approve]').forEach(btn => btn.addEventListener('click', async () => {
      const id = btn.dataset.liveApprove;
      const next = btn.dataset.approved === '1' ? false : true;
      btn.disabled = true;
      try {
        /* 승인할 때는 수업 대기(standby)도 함께 ON — 승인 후 신청서 ‘선생님 고르기’에 바로 뜨도록. */
        const res = await liveCall('adminUpdateTeacher', Object.assign(
          { adminPin: String(adminPinNow()), teacherId: id, approved: next },
          next ? { standby: 'ON' } : null));
        if (res && res.ok) {
          toast(next
            ? L('승인했습니다 — 수업 대기도 함께 ON이라 신청서에 바로 뜨고, 홈페이지·시간표에 노출되며 수업용 교재와 파닉스 수업가이드가 열렸습니다.', 'Approved — class standby is on as well, so the teacher appears on the form straight away, on the homepage and timetable, and the textbooks and phonics guide are open.')
            : L('비활성화했습니다(매칭 풀에서 빠집니다).', 'Deactivated (removed from matching).'), 'ok');
          await liveLoadAdmin(true);
        } else if (res && res.error === 'teacher not found') {
          /* 이 브라우저에만 등록된 강사 — 브라우저 명부에서 승인합니다. */
          const local = teacherById(id);
          if (local) {
            local.approved = next;
            save();
            bestTeachers = null; bestTeachersAt = 0;
            renderAdmin();
            toast(next ? L('이 브라우저 명부에서 승인했습니다.', 'Approved in this browser’s roster.') : L('비활성화했습니다.', 'Deactivated.'), 'ok');
          } else toast(L('강사를 찾지 못했습니다.', 'Teacher not found.'), 'err');
        } else toast((res && res.error) || '바꾸지 못했습니다.', 'err');
      } catch (err) { toast('서버에 연결하지 못했습니다.', 'err'); }
      btn.disabled = false;
    }));

    /* 승인 + 안내 메일 — 강사 이메일이 있을 때만 나오는 버튼 */
    $$('[data-live-approve-mail]').forEach(btn => btn.addEventListener('click', async () => {
      const id = btn.dataset.liveApproveMail;
      btn.disabled = true;
      try {
        /* 승인 + 대기 ON + 안내 메일 */
        const res = await liveCall('adminUpdateTeacher', { adminPin: String(adminPinNow()), teacherId: id, approved: true, standby: 'ON', notifyEmail: true });
        if (res && res.ok) {
          const mail = res.mail || {};
          toast(mail.sent
            ? L(`승인하고 ${mail.to || '강사'} 에게 안내 메일을 보냈습니다.`, `Approved and emailed ${mail.to || 'the teacher'}.`)
            : L('승인했습니다. 다만 안내 메일은 보내지 못했습니다 — ' + (mail.reason === 'no_email' ? '이메일이 등록되어 있지 않습니다.' : (mail.error || '메일 권한을 확인해 주세요.')), 'Approved, but the email could not be sent.'), mail.sent ? 'ok' : 'err');
          await liveLoadAdmin(true);
        } else toast((res && res.error) || '승인하지 못했습니다.', 'err');
      } catch (err) { toast('서버에 연결하지 못했습니다.', 'err'); }
      btn.disabled = false;
    }));

    /* 서버 명부의 강사 — 첫화면 노출 ON/OFF */
    $$('[data-live-feature]').forEach(btn => btn.addEventListener('click', async () => {
      const id = btn.dataset.liveFeature;
      const next = btn.dataset.on !== '1';
      const arr = (liveCache.admin && liveCache.admin.teachers) || [];
      const row = arr.find(x => String(x.teacherId) === String(id));
      const local = (state.teachers || []).find(x => String(x.id) === String(id));
      const apply = () => {
        if (row) row.featuredOnHome = next;
        if (local) local.featuredOnHome = next;
        save();
        bestTeachers = null; bestTeachersAt = 0;
        renderAdmin();
      };
      btn.disabled = true;
      try {
        const res = await liveCall('adminSetFeatured', { adminPin: String(adminPinNow()), teacherId: id, on: next });
        if (res && res.ok) {
          apply();
          toast(next ? L('첫화면 Best Teacher에 노출합니다.', 'Shown on the home-page Best Teacher section.') : L('첫화면에서 뺐습니다.', 'Removed from the home page.'), 'ok');
        } else {
          apply();
          toast(L('실시간 DB에 저장하지 못했습니다. 연결되면 다시 시도해 주세요.', 'Could not save to the live database — please try again once it is reachable.'), 'err');
        }
      } catch (err) {
        apply();
        toast(L('서버에 연결하지 못했습니다.', 'Could not reach the server.'), 'err');
      }
      btn.disabled = false;
    }));

    $$('[data-live-del-teacher]').forEach(btn => btn.addEventListener('click', async () => {
      const id = btn.dataset.liveDelTeacher;
      const reject = btn.dataset.reject === '1';
      const ok = await confirmDialog(reject
        ? { title: '이 강사 등록을 거부할까요?', message: '명부에서 지웁니다. 승인 전 등록이라 홈페이지·시간표에는 나온 적이 없습니다.', okText: '거부', tone: 'danger' }
        : { title: '강사를 삭제할까요?', message: '명부에서 지웁니다. 그 강사의 수업은 남지만 담당 강사 표시가 비워집니다.', okText: '삭제', tone: 'danger' });
      if (!ok) return;
      try {
        const res = await liveCall('adminDelete', { adminPin: String(adminPinNow()), kind: 'teacher', id });
        if (res && res.ok) { toast(reject ? '등록을 거부해 명부에서 지웠습니다.' : '삭제했습니다.', 'ok'); await liveLoadAdmin(true); }
      } catch (err) { toast('서버에 연결하지 못했습니다.', 'err'); }
    }));

    /* 강사 카드의 ⚙️ 더보기 — 대기 ON/OFF·첫화면·비활성·카톡 ID는 접어 둡니다. */
    $$('[data-tcard-more]').forEach(btn => btn.addEventListener('click', () => {
      const card = btn.closest('.tcard');
      const box = card ? card.querySelector('.tcard-more') : null;
      if (!box) return;
      box.hidden = !box.hidden;
      btn.textContent = box.hidden ? '⚙️ 더보기' : '⚙️ 접기';
    }));

    $$('[data-live-assign]').forEach(sel => sel.addEventListener('change', async () => {
      const id = sel.dataset.liveAssign;
      const kind = sel.dataset.kind;
      try {
        const res = await liveCall('adminAssign', { adminPin: String(adminPinNow()), kind, id, teacherId: sel.value });
        if (res && res.ok) { toast(sel.value ? '담당 강사를 바꿨습니다.' : '배정을 비웠습니다(매칭 대기).', 'ok'); await liveLoadAdmin(true); }
        else toast((res && res.error) || '배정하지 못했습니다.', 'err');
      } catch (err) { toast('서버에 연결하지 못했습니다.', 'err'); }
    }));

    $$('[data-live-del-booking]').forEach(btn => btn.addEventListener('click', async () => {
      const id = btn.dataset.liveDelBooking;
      const ok = await confirmDialog({ title: '신청을 삭제할까요?', message: '테스트로 넣은 신청을 지울 때 사용하세요. 구글 시트에서도 함께 지워집니다.', okText: '삭제', tone: 'danger' });
      if (!ok) return;
      try {
        const res = await liveCall('adminDelete', { adminPin: String(adminPinNow()), kind: 'booking', id });
        if (res && res.ok) { toast('삭제했습니다.', 'ok'); await liveLoadAdmin(true); }
      } catch (err) { toast('서버에 연결하지 못했습니다.', 'err'); }
    }));

    /* 확정 일정 변경 — 결과지 재발송 없이 확정 요일·시간만 수정합니다. */
    $$('[data-sched-edit]').forEach(btn => btn.addEventListener('click', () => {
      const lt = ((liveCache.admin && liveCache.admin.levelTests) || []).find(x => String(x.testId) === String(btn.dataset.schedEdit));
      if (!lt) return;
      openScheduleEdit(lt, 'admin', () => liveLoadAdmin(true));
    }));

    /* 확정 레벨테스트 시간 변경 — 관리자 화면의 ⏰ 레테 시간 변경 버튼. */
    $$('[data-lt-resched]').forEach(btn => btn.addEventListener('click', () => {
      const lt = ((liveCache.admin && liveCache.admin.levelTests) || []).find(x => String(x.testId) === String(btn.dataset.ltResched));
      if (!lt) return;
      openLtReschedule(lt, 'admin', () => liveLoadAdmin(true));
    }));

    /* 학생 나이·학년 저장(2026-12-31) — 관리자만, 그 칸 하나만 바꿉니다. */
    $$('[data-age-save]').forEach(btn => btn.addEventListener('click', async () => {
      const kind = btn.dataset.ageSave, id = btn.dataset.ageId;
      const inp = $$('[data-age-input="' + kind + '"]').find(x => x.dataset.ageId === id);
      const age = inp ? String(inp.value || '').trim() : '';
      const sheet = kind === 'leveltest' ? 'LevelTests' : 'Bookings';
      try {
        const res = await liveCall('adminSetAge', { adminPin: String(adminPinNow()), sheet, id, age });
        if (res && res.ok) { toast(`학생 나이를 저장했습니다: ${age || '(비움)'}`, 'ok'); await liveLoadAdmin(true); }
        else toast((res && res.error) || '저장하지 못했습니다.', 'err');
      } catch (err) { toast('서버에 연결하지 못했습니다.', 'err'); }
    }));

    $$('[data-live-del-test]').forEach(btn => btn.addEventListener('click', async () => {
      const id = btn.dataset.liveDelTest;
      const ok = await confirmDialog({ title: '레벨테스트 신청을 삭제할까요?', message: '테스트 신청을 지웁니다.', okText: '삭제', tone: 'danger' });
      if (!ok) return;
      try {
        const res = await liveCall('adminDelete', { adminPin: String(adminPinNow()), kind: 'leveltest', id });
        if (res && res.ok) { toast('삭제했습니다.', 'ok'); await liveLoadAdmin(true); }
      } catch (err) { toast('서버에 연결하지 못했습니다.', 'err'); }
    }));

    /* 실시간 새로고침 — 폼 입력을 지우지 않도록 목록 영역만 갱신합니다. */
    if (liveTimer) clearInterval(liveTimer);
    liveTimer = setInterval(async () => {
      if (!session || session.role !== 'admin' || currentRoute() !== 'admin' || adminTab !== 'live') { clearInterval(liveTimer); liveTimer = null; return; }
      if (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
      await liveLoadAdmin(true);
    }, livePollMs());
  }

  /* ------------------------------------------------------------------ */
  /* 처음 열 때 — 강사 로그인·학생 내 강의실의 실시간 정보를 채웁니다.   */
  /* ------------------------------------------------------------------ */
  async function liveBoot() {
    if (!liveOn()) return;
    if (session && session.role === 'teacher') {
      if (!liveCache.cred && session.liveLogin && session.livePin) liveCache.cred = { login: session.liveLogin, pin: session.livePin };
      if (liveCache.cred) {
        /* 2026-12-29 P1-7 — 첫 teacherStatus 가 실패하면 2초 뒤 한 번 더 시도하고,
           그래도 실패하면 포털 상태 배지가 ‘Connecting… · tap to retry’로 남습니다. */
        const fetchStatus = async (retry) => {
          let ok = false;
          try {
            const res = await liveCall('teacherStatus', { login: liveCache.cred.login, pin: liveCache.cred.pin });
            if (res && res.ok) {
              ok = true;
              setLiveMe(res);
              liveUpsertTeacher(res.teacher);
            }
          } catch (err) { ok = false; }
          if (ok) { if (currentRoute() === 'teacher') renderTeacher(); return; }
          if (retry) setTimeout(() => fetchStatus(false), 2000);
          else if (currentRoute() === 'teacher') renderTeacher();
        };
        await fetchStatus(true);
      }
    }
    if (session && session.role === 'student') {
      const en = currentEnrollment();
      if (en) {
        const res = await liveRefreshStudent(en);
        if (res && currentRoute() === 'mypage') renderMyPage();
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* 강사 포털 실시간 폴링                                              */
  /* ------------------------------------------------------------------ */
  function liveStartTeacherPoll() {
    if (liveTimer) { clearInterval(liveTimer); liveTimer = null; }
    if (!liveOn() || !liveCache.cred) return;
    liveTimer = setInterval(async () => {
      if (!session || session.role !== 'teacher' || currentRoute() !== 'teacher') { clearInterval(liveTimer); liveTimer = null; return; }
      try {
        const res = await liveCall('teacherStatus', { login: liveCache.cred.login, pin: liveCache.cred.pin });
        if (res && res.ok) {
          const prev = liveCache.me || {};
          const hadMe = !!liveCache.me;
          const before = JSON.stringify(prev.bookings || []);
          const beforeC = JSON.stringify(prev.comments || []);
          const wasPending = !!prev.pending || (prev.teacher && prev.teacher.approved === false);
          setLiveMe(res);
          liveUpsertTeacher(res.teacher);
          const nowPending = !!res.pending || res.teacher.approved === false;
          if (wasPending && !nowPending) {
            toast(L('원장님 승인이 완료되었습니다. 수업용 교재와 파닉스 수업가이드가 열렸습니다.', 'The director approved you — the class textbooks and phonics teaching guide are open.'), 'ok');
            teacherTab = 'books';
            renderTeacher();
            return;
          }
          if (wasPending !== nowPending) { renderTeacher(); return; }
          /* Connecting… 배지 → Live 로 바로 바꿔 줍니다. */
          if (!hadMe) { renderTeacher(); return; }
          if ((JSON.stringify(liveCache.me.bookings) !== before || JSON.stringify(liveCache.me.comments) !== beforeC) && (teacherTab === 'live' || teacherTab === 'today')) renderTeacher();
        }
      } catch (err) { }
    }, livePollMs());
  }

  /* ================================================================== */
  /* 🤖 24시간 자동 상담 도우미 — 강사 포털(#/teacher) · 내 강의실(#/mypage) */
  /*   · 무료 클라이언트 전용: 빠른 버튼 + 자유 질문 검색(한/영 키워드 점수)  */
  /*   · 답변의 [바로가기] 버튼 → 해당 탭 / 1:1 문의로 이동                  */
  /*   · 백엔드·유료 API 없음. 기존 1:1 카톡 버튼(kakao-fab) 위에 쌓입니다.   */
  /* ================================================================== */
  const AIH_STOP = new Set([
    'a', 'an', 'the', 'is', 'are', 'am', 'was', 'were', 'be', 'been', 'being', 'to', 'for', 'of', 'in', 'on', 'at',
    'and', 'or', 'but', 'with', 'without', 'from', 'by', 'about', 'as', 'into', 'over', 'after', 'before', 'up', 'down',
    'out', 'off', 'i', 'me', 'my', 'mine', 'you', 'your', 'we', 'our', 'us', 'he', 'she', 'it', 'its', 'they', 'them',
    'their', 'this', 'that', 'these', 'those', 'there', 'here', 'do', 'does', 'did', 'done', 'doing', 'have', 'has',
    'had', 'can', 'could', 'will', 'would', 'should', 'shall', 'may', 'might', 'must', 'how', 'what', 'when', 'where',
    'who', 'whom', 'whose', 'why', 'which', 'if', 'then', 'than', 'so', 'too', 'very', 'just', 'also', 'now', 'please',
    'tell', 'show', 'give', 'need', 'want', 'know', 'get', 'got', 'any', 'some', 'one', 'yes', 'no', 'not',
    '은', '는', '이', '가', '을', '를', '에', '에서', '에게', '의', '로', '으로', '와', '과', '도', '만', '좀', '요',
    '및', '수', '거', '것', '때', '그', '저', '내', '제', '나', '정말', '어떻게', '어디', '어디서', '뭐', '뭔',
    '뭔가요', '무엇', '뭐예요', '하나요', '해요', '인가요', '나요', '까요', '있나요', '있어요', '되나요', '하는', '할',
    '한', '이거', '그거', '저거', '이게', '그게', '알려줘', '알려주세요', '궁금해요', '궁금합니다'
  ]);
  const AIH_TITLE_SKIP = new Set(['class', 'classes', 'test', 'lesson', 'lessons', 'student', 'students', 'teacher', 'teachers', 'how', 'and', 'the']);

  /* ---------------- 강사용 지식베이스 (13문항) ---------------- */
  const AIH_TEACHER = [
    {
      id: 't-today',
      t: { ko: '예약된 정규 수업은 어디서 보나요?', en: 'Where are my booked regular classes?' },
      k: ['booked class', 'booked classes', 'regular class', 'regular classes', 'my classes', 'class schedule', 'timetable',
        'today tab', 'today', 'upcoming class', 'see booked', 'where is my class', 'booked',
        '정규수업', '정규 수업', '예약된 수업', '오늘 수업', '오늘수업', '시간표', '수업 목록', '수업목록', '내 수업', '내수업',
        '수업 어디', '어디서 봐', '예약'],
      a: {
        ko: ['로그인하면 바로 열리는 **📅 Today** 탭에서 결제가 끝난 정규 수업(📘 Regular class)의 날짜·시간·학생 이름을 모두 볼 수 있습니다.',
          '무료 레벨테스트는 Today에 나오지 않습니다 — **🎯 Standby & matches → Classes assigned to me**에서 확인하세요.'],
        en: ['Open the **📅 Today** tab — it is the tab that opens when you sign in. Every paid regular class (📘 Regular class) is listed there with its date, time and student name.',
          'Free level tests are not shown in Today — see **🎯 Standby & matches → Classes assigned to me** instead.']
      },
      acts: [{ type: 'tab', v: 'today', primary: true, label: { ko: '📅 Today 탭 열기', en: '📅 Open the Today tab' } }]
    },
    {
      id: 't-lt',
      t: { ko: '무료 레벨테스트는 어디서 보나요?', en: 'Where are free level tests?' },
      k: ['free level test', 'free level tests', 'level test', 'level tests', 'standby', 'standby & matches',
        'standby and matches', 'matches', 'classes assigned to me', 'assigned to me', 'assigned classes', 'trial',
        '레벨테스트', '레벨 테스트', '레테', '무료 레벨테스트', '무료레벨테스트', '대기', '매칭', '배정', '배정된 수업', '수업 배정'],
      a: {
        ko: ['**🎯 Standby & matches** 탭을 열고 아래 **“Classes assigned to me”** 목록을 보세요. 무료 레벨테스트는 이름 옆에 노란 **🎫 Free level test** 배지가 붙습니다(10~15분 테스트).',
          '신청 알림 메일을 받으면 **6시간 이내**에 그 카드에서 [✅ 시간 확정]을 눌러 주세요. 📅 Today에는 결제된 정규 수업만 보입니다.',
          '같은 학생의 다른 시간이 확정되면 그 학생의 나머지 미확정 신청은 **학생이 취소한 것이 아니라** 시스템에서 자동으로 정리되어 목록에서 사라집니다.'],
        en: ['Open **🎯 Standby & matches** and scroll to **“Classes assigned to me”**. Every free level test carries the yellow **🎫 Free level test** badge — a 10–15 minute test with a new student.',
          'When the request email arrives, confirm the time on that card with [✅ Confirm time] **within 6 hours**. 📅 Today lists paid regular classes only.',
          'If another time for the same student is confirmed, any remaining unconfirmed request is cleared automatically and disappears from the list — **the student did not cancel it**.']
      },
      acts: [{ type: 'tab', v: 'live', primary: true, label: { ko: '🎯 Standby & matches 열기', en: '🎯 Open Standby & matches' } }]
    },
    {
      id: 't-upload',
      t: { ko: '학생에게 교재·PDF는 어떻게 올리나요?', en: 'How do I upload a textbook for a student?' },
      k: ['upload', 'upload file', 'upload textbook', 'upload pdf', 'send file', 'textbook', 'textbooks', 'materials', 'material',
        'material for students', 'pdf', 'file', 'files', 'student material', 'share file',
        '교재', '교재 올리기', '교재올리기', '업로드', '자료', '자료 올리기', '파일', '파일 올리기', '학생 교재', '배포', '올리기'],
      a: {
        ko: ['**📁 Teaching materials → 📚 My teaching materials (library)**에서 교재(PDF·이미지·문서·음원, 2MB까지)를 한 번 올린 뒤 **[👥 Assign]**으로 학생에게 연결하세요(또는 학생 카드의 **[📤 Upload for this student]**). 2MB가 넘는 파일은 **Google Drive 링크**로 올려 주세요.',
          '연결된 자료는 학생의 **My Classroom → 📎 Materials**와 **수업방 📚**에 바로 나타나고, 학생이 내려받기·인쇄할 수 있습니다. 자사 교재(와우파닉스 · 안녕, 한글!)는 **📚 Class textbooks → [📚 Assign]**으로 배정하는 **화면 열람 전용**입니다.'],
        en: ['In **📁 Teaching materials → 📚 My teaching materials (library)**, upload the textbook once (PDF, image, document or audio, up to 2MB) and link it with **[👥 Assign]** — or use **[📤 Upload for this student]** on a student card. For files over 2MB, paste a **Google Drive link** instead.',
          'Linked materials appear at once in the student’s **My Classroom → 📎 Materials** and the classroom **📚 button**, where they can download or print them. Our own textbooks (Wow! Phonics · Annyeong, Hangeul!) are assigned in **📚 Class textbooks → [📚 Assign]** and are **view-only on screen**.']
      },
      acts: [
        { type: 'tab', v: 'files', primary: true, label: { ko: '📁 Teaching materials 열기', en: '📁 Open Teaching materials' } },
        { type: 'tab', v: 'books', label: { ko: '📚 Class textbooks', en: '📚 Class textbooks' } }
      ]
    },
    {
      id: 't-adult',
      t: { ko: '10대·성인 교재는 무엇으로 하나요?', en: 'What about books for teens & adults?' },
      k: ['teen', 'teens', 'adult', 'adults', 'middle school', 'high school', 'older students', 'own materials', 'own textbook',
        'own book', 'have a book', 'experience', 'wow phonics', 'phonics', 'book', 'books',
        '10대', '십대', '성인', '어른', '중등', '고등', '중학생', '고등학생', '와우파닉스', '파닉스', '보유 교재', '보유교재',
        '가지고 있는 교재', '교재 뭐', '교재 뭘'],
      a: {
        ko: ['**와우파닉스(Wow! Phonics)**는 초급·어린이 파닉스용 교재로, 국내 학생도 구매할 수 있습니다.',
          '그 밖의 레벨(10대·성인 등)은 강사님이 보유한 교재(experience & own materials)로 수업하시고, 그 **PDF를 학생별로 📁 Teaching materials → 📤 Material for students**에서 올려 주세요.'],
        en: ['**Wow! Phonics** is for beginners and young learners, and students in Korea can buy it.',
          'For other levels (teens, adults, etc.), teach with the textbook you already have (experience & own materials) and upload the **PDF per student in 📁 Teaching materials → 📤 Material for students**.']
      },
      acts: [{ type: 'tab', v: 'files', primary: true, label: { ko: '📤 교재 업로드하러 가기', en: '📤 Upload a textbook' } }]
    },
    {
      id: 't-room',
      t: { ko: '내 수업방 링크(고정 방)는 어디에 있나요?', en: 'Where is my classroom link? (Fixed room)' },
      k: ['classroom link', 'my classroom link', 'fixed room', 'fixed classroom', 'room link', 'class link', 'classroom',
        'video room', 'jitsi', 'room', '수업방', '수업방 링크', '고정방', '고정 방', '고정 수업방', '링크', '화상방', '수업 링크', '주소'],
      a: {
        ko: ['강사마다 **고정 개인 수업방 1개**가 있습니다. 레벨테스트·인터뷰·정규 수업 모두 같은 방을 씁니다.',
          '강사 포털 맨 위의 **🎥 My fixed classroom link** 카드나 각 수업 카드의 **[🎥 Join classroom]** 버튼으로 들어가세요. 이미 예전 링크를 안내받은 레거시 학생만 기존 링크를 그대로 씁니다.'],
        en: ['Every teacher has **one fixed personal classroom**. Free level tests, interviews and regular classes all use the same room.',
          'Use the **🎥 My fixed classroom link** card at the top of the teacher portal, or **[🎥 Join classroom]** on each class card. Only legacy students who were already sent an older link keep that link.']
      },
      acts: [{ type: 'tab', v: 'today', label: { ko: '📅 Today 탭으로', en: 'Go to 📅 Today' } }]
    },
    {
      id: 't-screenshare',
      t: { ko: '화면공유가 안 보여요 (학생이 못 봐요)', en: 'Screen share isn’t visible for the student' },
      k: ['screen share', 'screen sharing', 'share screen', 'share tab', 'share a tab', 'chrome tab', 'black screen',
        'blank screen', 'no screen', 'not visible', 'cannot see', 'can’t see', 'can\'t see', 'new tab', 'open in new tab',
        'screen', 'sharing',
        '화면공유', '화면 공유', '공유', '화면공유 안됨', '화면 공유 안됨', '화면공유 안 보임', '안보여', '안 보여', '안보임', '안 보임',
        '화면 안 보임', '화면 안보임', '블랙스크린', '블랙 스크린', '검은 화면', '검은화면', '새 탭', '새탭', '새 창', '새창',
        '크롬 탭', '화면', '공유가 안'],
      a: {
        ko: ['학생이 화면공유를 못 보면 수업방 위 **[새 탭에서 수업방 열기]** 버튼으로 PC **Chrome·Edge**의 새 탭에서 열어 주세요. 임베드 창 밖으로 나오면 공유 화면이 잘 보입니다.',
          '공유할 때는 **[화면 공유]**에서 **‘Chrome 탭’**을 고르고 보여 줄 탭을 선택하세요. 학생은 **F5**로 새로고침해 보고, 그래도 안 되면 **Google Meet**이나 **카카오톡 페이스톡**으로 연결해 주세요.'],
        en: ['If the student cannot see your screen share, press **[Open in new tab]** at the top of the classroom and use the room in a **Chrome or Edge** tab on a PC — screen share shows properly outside the embedded window.',
          'When sharing, choose the **“Chrome tab”** in Share screen and pick the tab to show. Ask the student to refresh with **F5**; if it still does not show, continue on **Google Meet** or **KakaoTalk FaceTalk**.']
      },
      acts: []
    },
    {
      id: 't-result',
      t: { ko: '레벨테스트 직후에는 무엇을 하나요? (결과지·등록)', en: 'What do I do right after a level test? (Result sheet)' },
      k: ['result sheet', 'result', 'results', 'write result', 'send result', 'after level test', 'after the test', 'right after',
        'end class', 'end class button', 'finish class', 'room end', 'test end',
        'first class schedule', 'first class', 'preferred first class', 'start date', 'confirmed schedule', 'schedule input',
        'report', 'feedback', 'enrollment', 'enrolment', 'enrol', 'enroll', 'register student', 'not decided yet', 'leave blank',
        '결과지', '결과지 작성', '결과지 전송', '레벨테스트 후', '레테 후', '수업 후', '등록', '수강', '미정', '비워', '작성',
        '첫 수업 일정', '첫수업 일정', '첫 수업', '첫수업', '희망 시작일', '시작일', '확정 일정', '일정 입력',
        '수업 종료', '수업종료', '종료 버튼', '레테 종료', '레벨테스트 종료'],
      a: {
        ko: ['테스트가 끝나면 수업방에서 **[✓ End class]**를 누르세요. 그러면 **[📝 Write & send result]** 결과지 작성 창이 자동으로 바로 열립니다. (예전처럼 **🎯 Standby & matches**에서 [📝 Write & send result]를 눌러 열어도 됩니다.)',
          '결과지 작성 창에서 영역별 평가·추천 과정·수업시간·한 줄 코멘트를 보내 주세요. **15분 안에** 보내는 것을 권장합니다. **확정 요일·시작 시간**도 비워 두지 말고 함께 골라 주세요 — 테스트 중에 학생의 **첫 수업 가능 일정(요일·시간·희망 시작일)**을 먼저 확인해 그대로 입력하면 학생 이탈을 막을 수 있습니다.',
          '물어봤는데도 정규 스케줄이 아직 정해지지 않았으면 **“Not decided yet (leave blank)”**를 고르세요. 학생은 결과지를 받은 뒤 **7일 이내** 스스로 결정해 등록하므로, 강사님이 따로 등록을 재촉하거나 수강료를 안내하지 않으셔도 됩니다.',
          '정규 수업방에서 **[✓ End class]**를 누르면 기존대로 필수 수업 코멘트 창이 열립니다. 결과지 작성 창이 자동으로 열리는 것은 무료 레벨테스트 수업방뿐입니다.'],
        en: ['When the test ends, press **[✓ End class]** in the classroom. The **[📝 Write & send result]** sheet opens automatically right away. (You can still open it in **🎯 Standby & matches** by pressing [📝 Write & send result], as before.)',
          'In the result sheet, send the area scores, recommended course, class length and a one-line comment — within **15 minutes** is recommended. **Confirm the student’s first-class schedule (days, time, preferred start date) during the test, and enter the confirmed days and start time in the result sheet instead of leaving them blank — it prevents drop-offs.**',
          'Only if the regular schedule is still not decided after asking, choose **“Not decided yet (leave blank)”**. The student decides and enrols by themselves **within 7 days** of receiving it, so you do not need to push enrolment or quote tuition.',
          'In a regular class room, **[✓ End class]** still opens the mandatory class comment window. The result sheet opens automatically only in a free level test room.']
      },
      acts: [{ type: 'tab', v: 'live', primary: true, label: { ko: '🎯 Standby & matches에서 결과지 쓰기', en: '🎯 Write it in Standby & matches' } }]
    },
    {
      id: 't-pay',
      t: { ko: '정산일과 30,000원 이월 규정은?', en: 'When is payday & what is the ₩30,000 rule?' },
      k: ['payday', 'pay', 'payout', 'salary', 'wage', 'settlement', 'settle', 'paid', 'when paid', '30000', '30,000',
        '30,000 won', '30k', 'payroll', '이월', '정산', '정산일', '급여', '월급', '페이', '지급', '3만원', '30000원', '30,000원'],
      a: {
        ko: ['1일~말일까지 완료한 수업분을 **다음 달 5일**에 정산·송금합니다.',
          '월 정산 강사료가 **30,000원 이하**이면 해외 송금 수수료를 아끼기 위해 **다음 달 급여와 합산**해 그다음 달 5일에 함께 지급합니다.'],
        en: ['Classes completed from the 1st to the last day of the month are settled and sent on the **5th of the next month**.',
          'If a monthly payout is **KRW 30,000 or less**, it is combined with the next month’s pay and sent together on the **5th of the month after** (to save on overseas transfer fees).']
      },
      acts: [{ type: 'tab', v: 'pay', primary: true, label: { ko: '💰 Pay 탭 열기', en: '💰 Open the Pay tab' } }]
    },
    {
      id: 't-noshow',
      t: { ko: '노쇼·지각·당일 취소 기준은?', en: 'Student no-show, late or cancellation rules' },
      k: ['no-show', 'no show', 'noshow', 'late', 'lateness', 'absent', 'student absent', 'cancel', 'cancellation',
        'same-day cancel', 'penalty', '노쇼', '노 쇼', '지각', '결석', '취소', '당일 취소', '당일취소', '무단', '페널티'],
      a: {
        ko: ['수업 **시작 5분 전**에 입장해 주세요. 학생이 **10분 지각**하면 노쇼로 처리됩니다 — 정규 수업은 **100% 인정**, 무료 레벨테스트는 기본 **무급**입니다.',
          '강사님이 안내 없이 **5분을 넘겨 지각**하거나 노쇼하면 해당 수업은 **미지급**이고 신규 배정에서 제외됩니다. 수업을 **90% 이상** 진행하면 수업으로 인정됩니다.'],
        en: ['Join the classroom **5 minutes before** the start. If the student is **10 minutes late**, it counts as a no-show — a regular class is **paid 100%**; a free level test is **unpaid** by default.',
          'If you are more than **5 minutes late without notice** or do not show up, the class is **not paid** and you are excluded from new assignments. If **90% or more** of the class was held, it counts as taught.']
      },
      acts: [{ type: 'tab', v: 'agree', primary: true, label: { ko: '📝 Class agreement (5조항) 보기', en: '📝 See the Class agreement' } }]
    },
    {
      id: 't-attend',
      t: { ko: '월말 출결표 확인과 필독사항은?', en: 'Monthly attendance sheet & MUST-READ' },
      k: ['attendance', 'attendance sheet', 'monthly sheet', 'monthly attendance', 'must-read', 'must read', 'confirm attendance',
        '30th', 'month end', '출결', '출결표', '출석', '월말', '30일', '매월 30일', '필독', '필독사항', '확인서'],
      a: {
        ko: ['매월 **30일까지** 마지막 수업 시간에 학생과 함께 **출결표**(Completed / Make-up / Same-day cancel / Absent)를 확인해 주세요. **학생이 확인을 마쳐야** 강사료 정산·지급이 진행됩니다.',
          '아래 버튼으로 출결표 예시 이미지를 크게 열어 볼 수 있습니다.'],
        en: ['By the **30th of every month**, review the **attendance sheet** (Completed / Make-up / Same-day cancel / Absent) together with your student during the last class. **Payout is released after the student confirms it.**',
          'Use the button below to open the attendance sheet example full size.']
      },
      acts: [{ type: 'open', primary: true, href: { ko: 'assets/attendance-example-kr.png', en: 'assets/attendance-example-en.png' }, label: { ko: '🖼️ 출결표 예시 크게 보기', en: '🖼️ Open the attendance sheet example' } }]
    },
    {
      id: 't-edit',
      t: { ko: '일정 변경·취소는 어떻게 하나요?', en: 'How do I change or cancel a schedule?' },
      k: ['change schedule', 'edit schedule', 'reschedule', 'change time', 'cancel class', 'cancel a class', 'schedule change',
        'start date', 'start-date', 'move class', 'change', 'edit', '결제',
        '일정 변경', '일정변경', '시간 변경', '시간변경', '스케줄 변경', '취소', '취소하기', '수업 취소', '시작일', '미결제', '변경', '옮기기'],
      a: {
        ko: ['**🎯 Standby & matches / 📅 Today**의 수업 카드 버튼으로 취소·보강·결석을 처리하거나, **[✏️ Edit schedule]**에서 일정을 바꿀 수 있습니다.',
          '아직 결제하지 않은 학생은 취소할 수업이 없으므로 **Start Date(첫 수업 시작일)만** 바꾸고 저장하세요. 진행 중인 수업을 중단·변경할 때는 최소 **2주 전**에 원장님께 알려 주세요.'],
        en: ['Use the buttons on the class card in **🎯 Standby & matches / 📅 Today** to cancel, arrange a make-up or record an absence — or open **[✏️ Edit schedule]** to change the schedule.',
          'An unpaid student has no class to cancel: change only the **Start Date** and save. To stop or change an ongoing class, tell the director at least **2 weeks ahead**.']
      },
      acts: [
        { type: 'tab', v: 'live', primary: true, label: { ko: '🎯 Standby & matches 열기', en: '🎯 Open Standby & matches' } },
        { type: 'tab', v: 'today', label: { ko: '📅 Today 탭', en: '📅 Today tab' } }
      ]
    },
    {
      id: 't-map',
      t: { ko: '그림으로 보는 빠른 시작 안내(이미지 맵)가 있나요?', en: 'Is there a visual quick-start guide? (Map)' },
      k: ['map', 'guide map', 'quick start', 'quick-start', 'visual guide', 'image map', 'flow chart', 'flowchart', 'guide',
        'teacher map', '가이드', '맵', '이미지맵', '이미지 맵', '빠른 시작', '흐름도', '순서도', '안내도', '매뉴얼'],
      a: {
        ko: ['네 — **Teacher Quick-Start Map**(레벨테스트 → 정규 수업 → 정산·일정 규칙 → 1:1 문의)과 **출결표 예시**를 바로 열어 볼 수 있습니다.'],
        en: ['Yes — open the **Teacher Quick-Start Map** (level test → regular class → payout & schedule rules → 1:1 inquiry) and the **attendance sheet example**.']
      },
      acts: [
        { type: 'open', primary: true, href: 'assets/teacher-guide-map.png?v=20261218b', label: { ko: '🗺️ Teacher Quick-Start Map 열기', en: '🗺️ Open the Teacher Quick-Start Map' } },
        { type: 'open', href: { ko: 'assets/attendance-example-kr.png', en: 'assets/attendance-example-en.png' }, label: { ko: '🖼️ 출결표 예시', en: '🖼️ Attendance sheet example' } }
      ]
    },
    {
      id: 't-ask',
      t: { ko: '여기서 답을 못 찾았어요 — 어디에 물어보나요?', en: 'Still need help? (1:1 inquiry)' },
      k: ['help', 'inquiry', 'question', 'contact', 'kakao', 'kakaotalk', 'talk', 'ask', 'director', 'message', 'human', 'still need help',
        '문의', '질문', '도움', '카톡', '카카오', '카카오톡', '원장님', '상담', '연락', '메시지', '물어보기', '문의하기'],
      a: {
        ko: ['카카오톡 대신 강사 포털의 **💬 1:1 inquiry** 탭에 남겨 주세요. 나와 원장님만 볼 수 있고, 답변도 그 화면에 바로 올라옵니다.'],
        en: ['Instead of KakaoTalk, leave a message in the **💬 1:1 inquiry** tab in your portal. Only you and the director can see it, and the answer appears right there.']
      },
      acts: [{ type: 'ask', primary: true, label: { ko: '💬 1:1 문의 탭 열기', en: '💬 Open the 1:1 inquiry tab' } }]
    }
  ];

  /* ---------------- 학생용 지식베이스 (9문항) ---------------- */
  const AIH_STUDENT = [
    {
      id: 's-room',
      t: { ko: '수업방 입장은 어떻게 하나요?', en: 'How do I join the classroom?' },
      k: ['join classroom', 'join class', 'enter classroom', 'enter room', 'classroom', 'video room', 'video class', 'how to join',
        'jitsi', 'camera', 'microphone', 'mic', 'join',
        '수업방', '수업방 입장', '입장', '화상', '화상수업', '화상 통화', '들어가기', '수업 참여', '카메라', '마이크', '줌', '수업 시작'],
      a: {
        ko: ['**내 강의실** 대시보드의 수업 안내에서 **[🎥 수업방 입장]** 버튼을 누르면 바로 수업방으로 들어갑니다. 별도 앱 설치 없이 브라우저에서 열리고, 처음에는 **마이크·카메라 권한을 허용**해 주세요.',
          '수업 **시작 5분 전**에 입장하세요. 앞 수업이 진행 중이면 **대기 화면**(종료 시각 표시)이 뜨고, 끝나면 자동으로 입장됩니다.'],
        en: ['On your **My Classroom** dashboard, press **[🎥 Join classroom]** in the class notice to enter the room. It opens in the browser with no app to install — allow **microphone and camera** permission the first time.',
          'Join **5 minutes before** the class starts. If the previous class is still in progress, a **waiting screen** shows the end time and you enter automatically when it finishes.']
      },
      acts: [{ type: 'tab', v: 'dashboard', primary: true, label: { ko: '🏠 대시보드에서 수업방 입장', en: '🏠 Join from the Dashboard' } }]
    },
    {
      id: 's-screenshare',
      t: { ko: '화면공유가 안 보여요 (검은 화면)', en: 'I can’t see the screen share (black screen)' },
      k: ['screen share', 'screen sharing', 'share screen', 'share tab', 'share a tab', 'chrome tab', 'black screen',
        'blank screen', 'no screen', 'not visible', 'cannot see', 'can’t see', 'can\'t see', 'new tab', 'open in new tab',
        'screen', 'sharing', 'f5', 'refresh', 'google meet', 'facetime',
        '화면공유', '화면 공유', '공유', '안보여', '안 보여', '안보임', '안 보임', '화면 안 보임', '화면 안보임', '블랙스크린', '블랙 스크린',
        '검은 화면', '검은화면', '새 탭', '새탭', '새 창', '새창', '크롬 탭', '새로고침', 'f5', '구글 미트', '미트', '페이스톡'],
      a: {
        ko: ['화면공유가 안 보이면 선생님이 수업방 위 **[새 탭에서 수업방 열기]**로 열어 PC **Chrome·Edge**에서 보시면 됩니다. 선생님이 공유할 때 **‘Chrome 탭’**을 골라야 공유 화면이 보입니다.',
          '그래도 검은 화면이면 **F5**(새로고침)를 눌러 보고, 계속 안 되면 **Google Meet**이나 **카카오톡 페이스톡**으로 수업을 이어 가세요.'],
        en: ['If screen share is not visible, ask your teacher to use **[Open in new tab]** at the top of the classroom in **Chrome or Edge** on a PC — the teacher must choose the **“Chrome tab”** when sharing.',
          'If it is still black, press **F5** to refresh. If it still does not show, continue the class on **Google Meet** or **KakaoTalk FaceTalk**.']
      },
      acts: []
    },
    {
      id: 's-materials',
      t: { ko: '교재와 학습자료는 어디서 받나요?', en: 'Where do I download textbooks and materials?' },
      k: ['download', 'materials', 'material', 'textbook', 'textbooks', 'print', 'pdf', 'homework', 'file', 'files', 'study materials',
        '교재', '학습자료', '자료', '다운로드', '내려받기', '인쇄', '숙제', '교재 다운로드', '교재다운로드', '받기'],
      a: {
        ko: ['**내 강의실 → 📎 학습자료**에서 선생님이 올려 주신 자료를 **[내려받기]**하거나 **[인쇄]**할 수 있습니다.',
          '**📚 내 교재**(와우파닉스 · 안녕, 한글! 등)는 내려받기가 아니라 **화면 열람 전용**입니다 — 표지를 누르면 사이트 안에서 바로 펼쳐집니다.'],
        en: ['In **My Classroom → 📎 Materials**, you can **[Download]** or **[Print]** the files your teacher uploaded.',
          '**📚 My textbooks** (Wow! Phonics · Annyeong, Hangeul!, etc.) are **view-only on screen** — tap a cover to open it right in the site.']
      },
      acts: [
        { type: 'tab', v: 'files', primary: true, label: { ko: '📎 학습자료 열기', en: '📎 Open Materials' } },
        { type: 'tab', v: 'books', label: { ko: '📚 내 교재 열기', en: '📚 Open My textbooks' } }
      ]
    },
    {
      id: 's-leveltest',
      t: { ko: '무료 레벨테스트는 어떻게 진행되나요?', en: 'How does the free level test work?' },
      k: ['level test', 'free level test', 'free test', 'leveltest', 'result', 'result sheet', 'enrol', 'enroll', 'after test',
        '레벨테스트', '레벨 테스트', '레테', '무료 레벨테스트', '무료레벨테스트', '결과지', '신청', '절차', '확정', '강사 선택', '7일', '7일 이내'],
      a: {
        ko: ['**선생님 한 명**을 고르고, 그 선생님의 가능한 시간 중에서 원하는 시간을 선택합니다. 신청은 **6시간 안에** 확정됩니다.',
          '테스트는 10~15분이고, 끝난 뒤 **결과지를 메일·링크**로 받습니다. 결과지를 받은 날부터 **7일 안에** 수강을 결정해 주세요. 7일이 지나 다시 신청하면 유료 레벨테스트(5,000원)로 진행됩니다.'],
        en: ['Choose **one teacher** and pick a time from that teacher’s available times. Your request is confirmed **within 6 hours**.',
          'The test takes 10–15 minutes, and you receive the **result sheet by email/link**. Please decide whether to enrol **within 7 days** of receiving it — a re-application after 7 days is a paid test (KRW 5,000).']
      },
      acts: []
    },
    {
      id: 's-tuition',
      t: { ko: '수강료와 결제일·일할 계산은 어떻게 되나요?', en: 'Tuition, monthly payment date and prorated first month' },
      k: ['tuition', 'fee', 'fees', 'price', 'payment', 'pay', 'payday', 'monthly', 'first month', 'prorated', 'prorate',
        'pro rata', 'bank', 'account', 'shinhan', 'refund',
        '수강료', '요금', '결제', '결제일', '입금', '계좌', '은행', '신한', '일할', '일할 계산', '첫 달', '첫달', '매월 1일', '마지막 주', '합산', '환불'],
      a: {
        ko: ['수강료는 **매월 1일** 결제·갱신합니다. 첫 달은 시작일부터 그 달 말일까지 **남은 수업 횟수만큼 일할 계산**합니다.',
          '다음 달이 5주라면 마지막 주는 **합산 결제**(예: 180,000원) 또는 **다음 주 첫 수업부터 시작**(예: 144,000원) 중 선택할 수 있습니다.',
          '입금 계좌: **신한은행 110-516-687712** (예금주 김은영 · 스토어1900)'],
        en: ['Tuition is billed and renewed on the **1st of each month**. The first month is **prorated** for the classes left from your start date to the end of that month.',
          'When the next month has 5 weeks, you can choose either the **bundled payment** (e.g. ₩180,000) or **start from the first class of next month** (e.g. ₩144,000).',
          'Account: **Shinhan Bank 110-516-687712** (holder Eunyeong Kim · Store1900)']
      },
      acts: [{ type: 'tab', v: 'pass', primary: true, label: { ko: '🎟️ 내 수강권 보기', en: '🎟️ Open My credits' } }]
    },
    {
      id: 's-change',
      t: { ko: '결석·시간 변경·보강 규정이 궁금해요', en: 'Absence, time change and make-up rules' },
      k: ['absent', 'absence', 'cancel', 'cancellation', 'same-day', 'change time', 'reschedule', 'makeup', 'make-up', 'make up',
        'postpone', 'late', 'refund', 'change',
        '결석', '당일 취소', '당일취소', '취소', '시간 변경', '시간변경', '보강', '연기', '지각', '규정', '변경', '옮기기'],
      a: {
        ko: ['수업 **하루 전(24시간 전)까지** ‘시간 변경’을 눌러 다른 요일·시간으로 옮기거나 연기할 수 있습니다. 연기하면 수업권이 돌아오고 **보강 쿠폰 1장**이 생깁니다.',
          '**당일 취소는 불가**(환불 불가)이며 수업 1회가 차감됩니다. 선생님 사정으로 당일 수업이 취소되면 **1회권 보강** 또는 **1,000원 할인 쿠폰**으로 보상됩니다.'],
        en: ['Up to **24 hours (one day) before** the class, press **Change time** to move it to another day or time, or postpone it. A postponed class returns your credit and gives you **one make-up ticket**.',
          'A **same-day cancellation** is not possible (not refunded) and one class is deducted. If your teacher cancels on the day, you receive a **make-up ticket** or a **₩1,000 discount coupon**.']
      },
      acts: [{ type: 'tab', v: 'booking', primary: true, label: { ko: '📅 수업 예약에서 시간 변경', en: '📅 Change time in Book a class' } }]
    },
    {
      id: 's-attend',
      t: { ko: '월말 출결표 확인은 언제 하나요?', en: 'When do I check the monthly attendance sheet?' },
      k: ['attendance', 'attendance sheet', 'monthly', '30th', 'month end', 'check sheet',
        '출결', '출결표', '출석', '월말', '30일', '매월 30일', '필독', '필독사항', '확인서'],
      a: {
        ko: ['매월 **30일까지** 마지막 수업 시간에 담당 선생님과 함께 **출결표**(출석·결석·보강·당일취소)를 확인합니다. 내 강의실 맨 위 **📌 필독사항**에서 예시를 볼 수 있습니다.',
          '학생이 출결표 확인을 마쳐야 강사료 정산이 진행됩니다.'],
        en: ['By the **30th of every month**, review the **attendance sheet** (completed, absent, make-up, same-day cancel) together with your teacher during the last class. See the **📌 Must-Read Notice** at the top of My Classroom for an example.',
          'Payout to the teacher is processed after you confirm the attendance sheet.']
      },
      acts: [
        { type: 'tab', v: 'dashboard', primary: true, label: { ko: '🏠 내 강의실 맨 위로', en: '🏠 Top of My Classroom' } },
        { type: 'open', href: { ko: 'assets/attendance-example-kr.png', en: 'assets/attendance-example-en.png' }, label: { ko: '🖼️ 출결표 예시 보기', en: '🖼️ See the attendance sheet example' } }
      ]
    },
    {
      id: 's-ask',
      t: { ko: '선생님·수업 문의는 어디에 남기나요?', en: 'How do I ask a question or contact my teacher?' },
      k: ['inquiry', 'question', 'contact', 'ask', 'teacher', 'kakao', 'kakaotalk', 'talk', 'help', 'message', 'consult',
        '문의', '질문', '상담', '연락', '선생님', '카톡', '카카오', '카카오톡', '도움', '메시지', '1:1 문의', '1:1', '물어보기'],
      a: {
        ko: ['홈페이지 **1:1 문의** 게시판에 **비밀글로 질문**을 남길 수 있습니다. 이름·제목은 가려지고, 직접 정한 **4자리 비밀번호**로 내 글과 답변을 확인합니다.',
          '수업 일정·내용에 대한 문의는 담당 선생님과 상의해 조율합니다. 답변은 사이트 1:1 문의 게시판에 올라옵니다.'],
        en: ['Leave a **private question** on the **1:1 inquiry** board on the home page. Names and titles are hidden, and you read your own question and its answer with the **4-digit password** you choose.',
          'For class schedule or lesson questions, check with your teacher. The answer is posted on the 1:1 inquiry board.']
      },
      acts: [{ type: 'qna', primary: true, label: { ko: '✍️ 1:1 문의에 질문 남기기', en: '✍️ Ask on the 1:1 inquiry board' } }]
    },
    {
      id: 's-feedback',
      t: { ko: '수업 피드백과 오늘의 표현은 어디서 보나요?', en: 'Where do I see class feedback and today’s expressions?' },
      k: ['feedback', 'expression', 'expressions', 'note', 'notes', 'comment', 'review', 'report', 'progress', 'summary',
        '피드백', '표현', '오늘의 표현', '후기', '코멘트', '리뷰', '수업 노트', '노트', '결과지'],
      a: {
        ko: ['**내 강의실** 대시보드의 **‘수업 피드백’**에서 선생님이 남긴 오늘의 표현과 다음 목표를 볼 수 있습니다. 수업이 끝나면 이곳에 쌓입니다.',
          '레벨테스트 결과지는 별도로 **메일·링크**로 받습니다.'],
        en: ['On your **My Classroom** dashboard, open **Class feedback** to see today’s expressions and next goal written by your teacher. It appears here after each class.',
          'Your level-test result sheet arrives separately by **email/link**.']
      },
      acts: [{ type: 'tab', v: 'dashboard', primary: true, label: { ko: '🏠 대시보드 열기', en: '🏠 Open the Dashboard' } }]
    }
  ];

  /* ---------------- 상태 · 언어 · 역할 ---------------- */
  const aihState = { open: false, msgs: [], langOverride: null, route: '' };

  function aihRouteActive() {
    const r = currentRoute();
    if (r === 'teacher') return !!(session && session.role === 'teacher' && currentTeacher());
    if (r === 'mypage') return !!(session && session.role === 'student' && currentEnrollment());
    return false;
  }
  function aihRole() { return currentRoute() === 'teacher' ? 'teacher' : 'student'; }
  /* 강사 포털은 기본 영어(포털을 국문으로 바꾸면 국문), 내 강의실은 기본 한국어(영문 화면이면 영문). */
  function aihLang() {
    if (aihState.langOverride) return aihState.langOverride;
    if (currentRoute() === 'teacher') return lang === 'ko' ? 'ko' : 'en';
    return lang === 'en' ? 'en' : 'ko';
  }
  function aihCfg(role) { return role === 'teacher' ? AIH_TEACHER : AIH_STUDENT; }

  /* ---------------- 검색 — 한/영 키워드·동의어·부분일치·오타 점수 ---------------- */
  function aihNorm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9가-힣]+/g, ' ').trim().replace(/\s+/g, ' ');
  }
  function aihEdit(a, b) {
    const m = a.length, n = b.length;
    if (Math.abs(m - n) > 2) return 3;
    const dp = [];
    for (let i = 0; i <= m; i++) dp.push([i]);
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return dp[m][n];
  }
  function aihScoreItem(it, q) {
    const qTokens = q.split(' ').filter(t => t && !AIH_STOP.has(t));
    let score = 0;
    (it.k || []).forEach(raw => {
      const k = aihNorm(raw);
      if (!k) return;
      /* 여러 단어짜리 표현(영문·국문)은 구절 그대로 들어 있으면 크게 가산 */
      if (k.indexOf(' ') >= 0) {
        if (q.indexOf(k) >= 0) score += 8 + Math.min(6, k.length * 0.35);
        return;
      }
      /* 영문 키워드 — 낱말 일치 / 어간 일치 / 한 글자 오타까지 */
      if (/^[a-z0-9]+$/.test(k)) {
        for (let i = 0; i < qTokens.length; i++) {
          const t = qTokens[i];
          if (t === k) { score += 5; break; }
          if (k.length >= 4 && (t.indexOf(k) === 0 || (t.length >= 5 && k.indexOf(t) === 0))) { score += 3.5; break; }
          if (t.length >= 4 && k.length >= 4 && aihEdit(t, k) <= (Math.max(t.length, k.length) >= 7 ? 2 : 1)) { score += 2; break; }
        }
        return;
      }
      /* 한글 키워드 — 조사가 붙어도 찾도록 부분일치 */
      if (qTokens.indexOf(k) >= 0) { score += 5; return; }
      if (k.length >= 2 && q.indexOf(k) >= 0) { score += 4; return; }
      if (k.length >= 2 && qTokens.some(t => t.length >= 2 && (t.indexOf(k) >= 0 || k.indexOf(t) >= 0))) score += 2.5;
    });
    /* 질문 제목에 들어 있는 낱말이면 보너스 */
    const title = aihNorm(it.t.ko + ' ' + it.t.en);
    qTokens.forEach(t => { if (t.length >= 2 && !AIH_TITLE_SKIP.has(t) && title.indexOf(t) >= 0) score += 2; });
    return score;
  }
  function aihSearch(role, text, min) {
    const cfg = aihCfg(role);
    const q = aihNorm(text);
    if (!q) return [];
    const floor = min == null ? 3 : min;
    const out = [];
    cfg.forEach((it, idx) => {
      const s = aihScoreItem(it, q);
      if (s >= floor) out.push({ item: it, score: s, idx });
    });
    out.sort((a, b) => b.score - a.score || a.idx - b.idx);
    return out;
  }
  function aihSuggest(role, text) {
    const weak = aihSearch(role, text, 0.5).slice(0, 3).map(r => r.item.id);
    const def = role === 'teacher' ? ['t-today', 't-lt', 't-upload'] : ['s-room', 's-materials', 's-tuition'];
    def.forEach(id => { if (weak.length < 3 && weak.indexOf(id) < 0) weak.push(id); });
    return weak.slice(0, 3);
  }

  /* ---------------- 렌더 — 플로팅 버튼 · 채팅형 드로어 ---------------- */
  function aihFmt(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  }
  function aihActHtml(a, lg) {
    const lab = esc(typeof a.label === 'string' ? a.label : (a.label[lg] || a.label.en || a.label.ko || ''));
    const cls = 'aih-act' + (a.primary ? ' primary' : '') + (a.type === 'ask' || a.type === 'qna' ? ' ask' : '');
    if (a.type === 'tab') return `<button type="button" class="${cls}" data-aih-tab="${esc(a.v)}">${lab}</button>`;
    if (a.type === 'ask') return `<button type="button" class="${cls}" data-aih-act="ask">${lab}</button>`;
    if (a.type === 'qna') return `<button type="button" class="${cls}" data-aih-act="qna">${lab}</button>`;
    if (a.type === 'open') {
      const href = typeof a.href === 'string' ? a.href : (a.href[lg] || a.href.en || a.href.ko || '');
      return `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener">${lab}</a>`;
    }
    return '';
  }
  function aihInquiryBtn(role, lg) {
    const en = lg === 'en';
    const type = role === 'teacher' ? 'ask' : 'qna';
    const label = role === 'teacher' ? (en ? '💬 Ask in 1:1 inquiry' : '💬 1:1 문의에 질문 남기기') : (en ? '💬 Ask in 1:1 inquiry' : '💬 1:1 문의에 질문 남기기');
    return `<button type="button" class="aih-act ask" data-aih-act="${type}">${label}</button>`;
  }
  function aihBotBubbles(m, role, lg) {
    const cfg = aihCfg(role);
    const en = lg === 'en';
    if (m.miss) {
      const chips = (m.sugg || []).map(id => {
        const it = cfg.find(x => x.id === id);
        return it ? `<button type="button" class="aih-act" data-aih-topic="${esc(it.id)}">${esc(it.t[lg])}</button>` : '';
      }).join('');
      return `<div class="aih-bubble"><p>${en
        ? 'I could not find an exact answer. Try one of these, or leave your question in 1:1 inquiry.'
        : '딱 맞는 답을 찾지 못했어요. 아래 질문을 눌러 보시거나 1:1 문의에 질문을 남겨 주세요.'}</p>
        <div class="aih-acts">${chips}${aihInquiryBtn(role, lg)}</div></div>`;
    }
    return (m.items || []).map(id => {
      const it = cfg.find(x => x.id === id);
      if (!it) return '';
      const paras = (it.a[lg] || it.a.en || it.a.ko || []).map(p => `<p>${aihFmt(p)}</p>`).join('');
      const acts = (it.acts || []).map(a => aihActHtml(a, lg)).join('');
      const head = (m.items.length > 1) ? `<div class="aih-ans-title">${esc(it.t[lg])}</div>` : '';
      return `<div class="aih-bubble">${head}${paras}${acts ? `<div class="aih-acts">${acts}</div>` : ''}</div>`;
    }).join('');
  }
  function aihMessagesHtml(role, lg) {
    const cfg = aihCfg(role);
    const en = lg === 'en';
    const msgs = aihState.msgs;
    let out = `<div class="aih-msg bot"><div class="aih-ava sm" aria-hidden="true">🤖</div><div class="aih-col"><div class="aih-bubble">
        <p>${en
          ? 'Hi! Pick a question below or type your own — I answer 24/7 with the ShaoOn rules.'
          : '안녕하세요! 아래에서 질문을 고르거나 직접 입력해 보세요. 샤온 규칙대로 24시간 바로 답해 드려요.'}</p>
      </div></div></div>`;
    if (!msgs.length) {
      out += `<div class="aih-quick" aria-label="${en ? 'Frequently asked questions' : '자주 묻는 질문'}">${cfg.map(it => `<button type="button" class="aih-chip" data-aih-topic="${esc(it.id)}"><span>${esc(it.t[lg])}</span><em aria-hidden="true">→</em></button>`).join('')}</div>`;
    }
    msgs.forEach(m => {
      if (m.role === 'user') {
        out += `<div class="aih-msg user"><div class="aih-bubble">${esc(m.text)}</div></div>`;
      } else if (m.role === 'bot') {
        out += `<div class="aih-msg bot"><div class="aih-ava sm" aria-hidden="true">🤖</div><div class="aih-col">${aihBotBubbles(m, role, lg)}</div></div>`;
      }
    });
    if (msgs.length) {
      out += `<div class="aih-more"><button type="button" data-aih-reset="1">↺ ${en ? 'See all questions' : '질문 목록 다시 보기'}</button></div>`;
    }
    return out;
  }
  function aihRender() {
    const root = $('#ai-help-root');
    if (!root) return;
    if (!aihState.open) { root.hidden = true; return; }
    const lg = aihLang();
    const role = aihRole();
    const en = lg === 'en';
    const prev = $('#aih-body');
    const keepTop = prev ? prev.scrollTop : 0;
    root.hidden = false;
    root.innerHTML = `
      <div class="aih-back" data-aih-close="1"></div>
      <aside class="aih-drawer" role="dialog" aria-modal="true" aria-labelledby="aih-title">
        <header class="aih-head">
          <div class="aih-ava" aria-hidden="true">🤖</div>
          <div class="aih-head-t">
            <h2 id="aih-title">${en ? '24h Helper' : '24시간 자동 상담'}</h2>
            <p>${role === 'teacher'
              ? (en ? 'ShaoOn teacher portal · quick answers (EN / KR)' : '샤온 강사 포털 자주 묻는 질문 · 영/국문')
              : (en ? 'My Classroom · quick answers' : '내 강의실 자주 묻는 질문 · 24시간')}</p>
          </div>
          <div class="aih-lang" role="group" aria-label="Language">
            <button type="button" data-aih-lang="en" class="${en ? 'on' : ''}" aria-pressed="${en}">EN</button>
            <button type="button" data-aih-lang="ko" class="${!en ? 'on' : ''}" aria-pressed="${!en}">KR</button>
          </div>
          <button type="button" class="aih-x" data-aih-close="1" aria-label="${en ? 'Close' : '닫기'}">✕</button>
        </header>
        <div class="aih-body" id="aih-body" role="log" aria-live="polite">${aihMessagesHtml(role, lg)}</div>
        <form class="aih-form" id="aih-form" autocomplete="off">
          <label class="aih-sr" for="aih-input">${en ? 'Ask a question' : '질문 입력'}</label>
          <input id="aih-input" type="text" maxlength="120" enterkeyhint="send" placeholder="${en ? 'Type a question… e.g. payday, upload pdf' : '질문을 입력하세요… 예) payday, 교재 다운로드, 결제'}" />
          <button type="submit" class="aih-send" aria-label="${en ? 'Send' : '보내기'}">➤</button>
        </form>
      </aside>`;
    const body = $('#aih-body');
    if (body) body.scrollTop = keepTop;
  }
  function aihScrollBottom() {
    const b = $('#aih-body');
    if (b) b.scrollTop = b.scrollHeight;
  }
  function aihOpen() {
    if (!aihRouteActive()) return;
    aihState.open = true;
    aihRender();
    aihScrollBottom();
    setTimeout(() => { const inp = $('#aih-input'); if (inp) inp.focus(); }, 60);
  }
  function aihClose() {
    if (!aihState.open) return;
    aihState.open = false;
    const root = $('#ai-help-root');
    if (root) root.hidden = true;
    const fab = $('#ai-help-fab');
    if (fab && !fab.hidden) { try { fab.focus(); } catch (e) { /* ignore */ } }
  }
  function aihAsk(raw, topicId) {
    const role = aihRole();
    const lg = aihLang();
    const cfg = aihCfg(role);
    if (topicId) {
      const it = cfg.find(x => x.id === topicId);
      if (!it) return;
      aihState.msgs.push({ role: 'user', text: it.t[lg] });
      aihState.msgs.push({ role: 'bot', items: [it.id] });
    } else {
      const text = String(raw || '').trim();
      if (!text) return;
      aihState.msgs.push({ role: 'user', text });
      const res = aihSearch(role, text, 3);
      if (res.length) {
        const top = res[0].score;
        let hits = res.filter(r => r.score >= top * 0.62).slice(0, 2);
        if (hits.length > 1 && hits[1].score < 4) hits = hits.slice(0, 1);
        aihState.msgs.push({ role: 'bot', items: hits.map(h => h.item.id) });
      } else {
        aihState.msgs.push({ role: 'bot', miss: true, sugg: aihSuggest(role, text) });
      }
    }
    aihRender();
    aihScrollBottom();
    const inp = $('#aih-input');
    if (inp) { inp.value = ''; try { inp.focus(); } catch (e) { /* ignore */ } }
  }
  /* 답변의 [바로가기] — 강사 포털/내 강의실의 해당 탭으로 이동 */
  function aihGoTab(tab) {
    const r = currentRoute();
    aihClose();
    if (r === 'teacher') { teacherTab = tab; renderTeacher(); }
    else if (r === 'mypage') { myTab = tab; renderMyPage(); }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function onAiHelperClick(ev) {
    const el = ev.target && ev.target.closest
      ? ev.target.closest('[data-aih-close],[data-aih-lang],[data-aih-topic],[data-aih-tab],[data-aih-act],[data-aih-reset]')
      : null;
    if (!el) return;
    if (el.hasAttribute('data-aih-close')) { aihClose(); return; }
    if (el.hasAttribute('data-aih-lang')) {
      aihState.langOverride = el.getAttribute('data-aih-lang') === 'ko' ? 'ko' : 'en';
      aihRender();
      aihScrollBottom();
      return;
    }
    if (el.hasAttribute('data-aih-reset')) {
      aihState.msgs = [];
      aihRender();
      aihScrollBottom();
      return;
    }
    if (el.hasAttribute('data-aih-topic')) { aihAsk('', el.getAttribute('data-aih-topic')); return; }
    if (el.hasAttribute('data-aih-tab')) { aihGoTab(el.getAttribute('data-aih-tab')); return; }
    const act = el.getAttribute('data-aih-act');
    if (act === 'ask') { aihGoTab('ask'); return; }
    if (act === 'qna') { aihClose(); goScroll('#qna'); return; }
  }
  /* 라우터가 바뀔 때마다 플로팅 버튼을 보이거나 숨기고, 열려 있던 도우미를 정리합니다. */
  function syncAiHelper(route) {
    const fab = $('#ai-help-fab');
    const root = $('#ai-help-root');
    if (!fab || !root) return;
    if (aihState.route !== route) {
      aihState.route = route;
      aihState.msgs = [];
      aihState.langOverride = null;
      aihState.open = false;
    }
    const active = aihRouteActive();
    fab.hidden = !active;
    if (!active) {
      aihState.open = false;
      root.hidden = true;
      return;
    }
    const lg = aihLang();
    const tEl = $('#ai-help-fab-t');
    const sEl = $('#ai-help-fab-s');
    if (tEl) tEl.textContent = lg === 'en' ? 'Ask Helper' : '자동 상담';
    if (sEl) sEl.textContent = lg === 'en' ? '24h · instant answers' : '24시간 바로 답변';
    fab.setAttribute('aria-label', lg === 'en' ? 'Open the 24h self-service helper' : '24시간 자동 상담 도우미 열기');
    if (aihState.open) aihRender();
    else root.hidden = true;
  }

  function boot() {
    state = loadState();
    /* 2026-12-29 — 직전에 받은 강사 목록이 있으면 먼저 보여 주고(즉시 표시) 최신 목록은 뒤에서 갱신 */
    bestTeachers = readBestTeachersCache();
    teacherLang = lang;
    document.documentElement.setAttribute('lang', lang);
    applyStaticLang();
    session = loadSession();
    if (session && session.role === 'teacher' && session.liveLogin && session.livePin) liveCache.cred = { login: session.liveLogin, pin: session.livePin };
    liveBoot();
    autoComplete();
    ensureSettlements();
    updateHeader();
    /* 홈페이지 온라인서점 — 와우파닉스 1~5권 구매 버튼을 config 링크로 채압니다. */
    $$('[data-book-buy]').forEach(el => { el.innerHTML = phonicsVolumeGridHTML(); });

    document.addEventListener('click', ev => {
      /* 공개 ‘학생 자료실’ — 비로그인 방문자가 자료를 누르면 수강생 전용 안내만 띄웁니다(드라이브 링크는 열지 않음). */
      const libLocked = ev.target.closest('[data-lib-locked]');
      if (libLocked) { ev.preventDefault(); openLibraryLocked(libLocked.dataset.libItem || ''); return; }
      const scrollEl = ev.target.closest('[data-scroll]');
      if (scrollEl) { ev.preventDefault(); goScroll(scrollEl.dataset.scroll); return; }
      const actionEl = ev.target.closest('[data-action]');
      if (actionEl) { ev.preventDefault(); handleAction(actionEl.dataset.action); return; }
      const policyEl = ev.target.closest('[data-policy]');
      if (policyEl) { ev.preventDefault(); openPolicy(policyEl.dataset.policy); return; }
      const langEl = ev.target.closest('[data-setlang]');
      if (langEl) { ev.preventDefault(); setLang(langEl.dataset.setlang); return; }
      const joinEl = ev.target.closest('[data-join-room]');
      if (joinEl) {
        ev.preventDefault();
        const en = state.enrollments.find(x => x.id === joinEl.dataset.joinRoom);
        if (!en) { toast(L('수업 정보를 찾지 못했습니다.', 'Could not find that class.'), 'err'); return; }
        const isTeacherView = session && session.role === 'teacher';
        enterClassroom(en, isTeacherView ? 'teacher' : 'student');
        return;
      }
      const liveJoin = ev.target.closest('[data-live-join]');
      if (liveJoin) {
        ev.preventDefault();
        const bid = liveJoin.dataset.liveJoin;
        const mine = currentEnrollment();
        const fromCache = ((liveCache.student && liveCache.student.bookings) || []).find(x => x.bookingId === bid)
          || (((liveCache.me && liveCache.me.bookings) || []).find(x => x.bookingId === bid));
        if (fromCache) openLiveClassroom(fromCache);
        else if (mine && mine.live) openLiveClassroom({ bookingId: mine.live.bookingId, matchedTeacherId: mine.live.matchedTeacherId, teacherType: mine.teacherType, student: { name: mine.student.name }, roomName: mine.live.roomName, days: mine.live.days, time: mine.live.time, duration: minutesOf(mine) });
        return;
      }
      const copyAny = ev.target.closest('[data-copy-text]');
      if (copyAny) {
        ev.preventDefault();
        const v = String(copyAny.dataset.copyText || '');
        copyText(v).then(ok => toast(ok ? L(`${v} 복사했습니다.`, `Copied ${v}.`) : v, ok ? 'ok' : 'err'));
        return;
      }
      /* 수강권·요금 영역의 ‘계좌번호 복사’ — config.js 의 계좌를 그대로 복사합니다. */
      const copyAcct = ev.target.closest('[data-copy-account]');
      if (copyAcct) {
        ev.preventDefault();
        const acct = String((CFG.bank && CFG.bank.account) || '');
        const doneMsg = L(`${CFG.bank.bank} ${acct} (예금주 ${CFG.bank.holder}) 계좌번호를 복사했습니다.`,
          `${CFG.bank.bankEn} ${acct} (holder ${CFG.bank.holderEn}) — account number copied.`);
        const label = $('[data-copy-label]', copyAcct);
        const prevLabel = label ? label.textContent : '';
        copyText(acct).then(ok => {
          toast(ok ? doneMsg : L(`계좌번호 ${acct}`, `Account ${acct}`), ok ? 'ok' : 'err');
          if (!ok || !label) return;
          label.textContent = L('복사됨', 'Copied');
          copyAcct.classList.add('is-copied');
          setTimeout(() => { label.textContent = prevLabel; copyAcct.classList.remove('is-copied'); }, 1700);
        });
        return;
      }
      const copyKakao = ev.target.closest('[data-copy-kakao]');
      if (copyKakao) {
        ev.preventDefault();
        const id = copyKakao.dataset.copyKakao || '';
        const done = () => toast(L(`카카오톡 ID ‘${id}’를 복사했습니다. 카카오톡에서 검색해 페이스톡을 거세요.`, `KakaoTalk ID “${id}” copied. Search for it in KakaoTalk and start a FaceTalk call.`), 'ok');
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(id).then(done).catch(() => toast(`카카오톡 ID: ${id}`, 'ok'));
        else toast(`카카오톡 ID: ${id}`, 'ok');
        return;
      }
      /* 와우파닉스 구매 링크 복사 — 학생·학부모에게 문자·카톡으로 그대로 붙여 넣습니다. */
      const copyLink = ev.target.closest('[data-copy-link]');
      if (copyLink) {
        ev.preventDefault();
        const v = String(copyLink.dataset.copyLink || '');
        if (!v) { toast(L('구매 링크가 설정되어 있지 않습니다.', 'No purchase link is set.'), 'err'); return; }
        copyText(v).then(ok => toast(ok ? L('구매 링크를 복사했습니다.', 'Buy link copied.') : v, ok ? 'ok' : 'err'));
        return;
      }
      const copyCoupang = ev.target.closest('[data-copy-coupang]');
      if (copyCoupang) {
        ev.preventDefault();
        const text = coupangNoteText();
        if (!text) { toast(L('구매 링크가 설정되어 있지 않습니다.', 'No purchase link is set.'), 'err'); return; }
        copyText(text).then(ok => {
          toast(ok ? L('와우파닉스 구매 링크를 복사했습니다. 문자·카톡에 붙여 넣으세요.', 'Purchase links copied — paste them into a text or KakaoTalk message.')
            : L('복사하지 못했습니다. 화면의 링크를 길게 눌러 복사해 주세요.', 'Could not copy. Press and hold a link to copy it.'), ok ? 'ok' : 'err');
        });
        return;
      }
    });

    const burger = $('#burger');
    burger.addEventListener('click', () => {
      const nav = $('#main-nav');
      const open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
    });

    window.addEventListener('scroll', () => {
      $('#site-header').classList.toggle('scrolled', window.scrollY > 8);
    }, { passive: true });

    $('#reset-demo').addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: L('데모 데이터를 초기화할까요?', 'Reset the demo data?'),
        message: L('지금까지 만든 신청·예약이 모두 지워지고 처음 상태로 돌아갑니다.', 'Every application and booking you added is removed and the demo returns to its first state.'),
        okText: L('초기화', 'Reset'), tone: 'danger'
      });
      if (!ok) return;
      localStorage.removeItem(STORE_KEY);
      localStorage.removeItem(SESSION_KEY);
      state = loadState();
      session = null;
      resetApply();
      myTab = 'dashboard'; adminTab = 'payments'; adminLandingTab = ''; adminFocus = false; adminSettleMonth = ''; makeupMode = false; bookingDate = null; teacherTab = 'today';
      updateHeader();
      location.hash = '#/home';
      router();
      toast(L('데모 데이터를 초기화했습니다.', 'Demo data reset.'), 'ok');
    });

    /* 🤖 24시간 자동 상담 도우미 — 플로팅 버튼 · 드로어 이벤트 */
    const aihFab = $('#ai-help-fab');
    if (aihFab) aihFab.addEventListener('click', aihOpen);
    const aihRoot = $('#ai-help-root');
    if (aihRoot) {
      aihRoot.addEventListener('click', onAiHelperClick);
      aihRoot.addEventListener('submit', ev => {
        if (!ev.target || ev.target.id !== 'aih-form') return;
        ev.preventDefault();
        const inp = $('#aih-input');
        const v = inp ? String(inp.value || '') : '';
        if (!v.trim()) return;
        aihAsk(v);
      });
    }
    document.addEventListener('keydown', ev => {
      if (ev.key === 'Escape' && aihState.open) { ev.preventDefault(); aihClose(); }
    });

    window.addEventListener('hashchange', router);
    initViewportHeight();
    applyChannelLinks();
    router();
    openFromQuery();
    registerServiceWorker();

    /* 초대 링크(?invite=코드#/teacher)로 들어오면 등록 화면을 바로 열어 줍니다. */
    if (inviteFromUrl() && currentRoute() === 'teacher' && !(session && session.role === 'teacher')) {
      setTimeout(() => openLogin('teacher', { register: true }), 150);
    }
  }

  /* 유입 출처 태그 — ?ref=daangn 처럼 주소로 들어온 출처(sessionStorage['shaon.ref'])를
     레벨테스트 신청 메모 끝에 ' [ref:daangn]' 형태로 한 번만 붙입니다.
     · 출처가 없으면 메모를 그대로 둡니다.
     · 메모가 비어 있으면 '[ref:daangn]'만 남습니다.
     · 이미 [ref:...] 태그가 있으면 두 번 붙이지 않습니다. */
  function refTaggedNote(note) {
    const base = String(note == null ? '' : note).trim();
    let ref = '';
    try { ref = String(sessionStorage.getItem('shaon.ref') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24); } catch (e) {}
    if (!ref) return base;
    if (/\[ref:[a-z0-9_-]+\]/i.test(base)) return base;
    const tag = `[ref:${ref}]`;
    return base ? `${base} ${tag}` : tag;
  }

  /* QR·링크로 바로 열기
     · ?modal=leveltest 또는 ?leveltest=1 — 무료 레벨테스트 신청 모달을 바로 엽니다(국문·영문 공통).
     · ?ref=daangn (광고·당근 유입) — 유입 출처를 세션에 기록하고, 홈으로 들어오면 무료 레벨테스트 신청서를 바로 엽니다.
       (?ref=daangn#/apply 처럼 다른 화면을 지정하면 그 화면을 그대로 둡니다.)
     · ?modal=admin&tab=teachers — 새 강사 등록 알림 메일의 [강사 리스트에서 바로 승인] 링크.
       홈 화면에 머물지 않고 관리자 강사 리스트(사진·이름·경력 + [✅ 승인])로 들어가며,
       관리자 인증이 없으면 PIN 입력창을 먼저 띄우고, 입력 직후 그 리스트가 바로 열립니다. */
  function openFromQuery() {
    let q;
    try { q = new URLSearchParams(location.search); } catch (e) { return; }
    /* 유입 출처(광고·당근 등) — 주소의 ?ref= 값을 세션에만 기록하고, 당근 유입이면 히어로에 안내를 띄웁니다. */
    const ref = String(q.get('ref') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24);
    if (ref) {
      try { sessionStorage.setItem('shaon.ref', ref); } catch (e) {}
      document.documentElement.setAttribute('data-ref', ref);
      const refEl = $('#hero-ref');
      if (refEl) refEl.hidden = ref !== 'daangn';
    }
    const modal = String(q.get('modal') || '').toLowerCase();
    if (modal === 'admin' || modal === 'teachers') { openAdminDeepLink(q); return; }
    const fromRef = ref === 'daangn' && currentRoute() === 'home';
    const wantLevelTest = modal === 'leveltest' || modal === 'level-test' || String(q.get('leveltest') || '') === '1' || fromRef;
    if (!wantLevelTest) return;
    /* 초대 링크(?invite=…#/teacher)처럼 다른 화면을 여는 값과 겹치면 그쪽을 먼저 둡니다. */
    if (q.get('invite')) return;
    setTimeout(() => {
      if ($('#modal-root .modal')) return;   // 이미 다른 창이 떠 있으면 그대로 둡니다
      openLevelTest();
    }, 300);
  }

  /* 관리자 직행 링크 — tab=teachers(또는 modal=teachers)면 강사 리스트 탭으로. */
  function adminDeepLinkTab(q) {
    const tab = String(q.get('tab') || '').toLowerCase();
    if (['teachers', 'teacher', 'live', 'roster'].indexOf(tab) >= 0) return 'live';
    if (['inquiries', 'inquiry', 'qna'].indexOf(tab) >= 0) return 'inquiries';
    return String(q.get('modal') || '').toLowerCase() === 'teachers' ? 'live' : '';
  }

  /* 주소창의 modal·tab 은 한 번 쓰고 지웁니다 — 새로고침해도 PIN 창이 또 뜨지 않게. */
  function clearDeepLinkQuery() {
    try {
      const url = new URL(location.href);
      url.searchParams.delete('modal');
      url.searchParams.delete('tab');
      history.replaceState(null, '', url.pathname + (url.search || '') + url.hash);
    } catch (e) { /* ignore */ }
  }

  function openAdminDeepLink(q) {
    const tab = adminDeepLinkTab(q);
    clearDeepLinkQuery();
    adminLandingTab = tab;
    adminFocus = !!tab;
    if (session && session.role === 'admin' && adminPinNow()) {
      if (tab) adminTab = tab;
      adminLandingTab = '';
      location.hash = '#/admin';
      if (currentRoute() === 'admin') router();
      return;
    }
    /* 관리자 인증이 없으면 PIN 입력창을 바로 띄웁니다 — 입력 직후 강사 리스트가 열립니다. */
    setTimeout(() => {
      if ($('#modal-root .modal')) return;
      openLogin('admin');
    }, 300);
  }

  /* 카카오톡 채널 링크 — config.js 의 brand.kakao 주소를 [data-kakao-channel] 에 붙입니다.
     주소가 비어 있으면 그 링크는 숨깁니다(2026-12-12 채널 개설). */
  function applyChannelLinks() {
    const url = String((CFG.brand && CFG.brand.kakao) || '').trim();
    $$('[data-kakao-channel]').forEach(el => {
      if (url) {
        el.href = url;
        el.hidden = false;
        el.style.display = '';
      } else {
        el.hidden = true;
        el.style.display = 'none';
      }
    });
    /* 1:1 문의 버튼 — config.js 의 1:1 채팅 주소(없으면 채널 홈)로 */
    const chat = String((CFG.brand && (CFG.brand.kakaoChat || CFG.brand.kakao)) || '').trim();
    $$('[data-kakao-chat]').forEach(el => {
      if (chat) {
        el.href = chat;
        el.hidden = false;
        el.style.display = '';
      } else {
        el.hidden = true;
        el.style.display = 'none';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
