/* 샤온잉글리쉬 실시간 운영 DB — API 본문 (Apps Script가 불러와 실행합니다)
   원본: backend/Code.gs · 배포: https://shaonenglish.github.io/shaon-english/backend/api.js */
function (e) {
  /* GET(JSONP) 과 POST(text/plain 본문) 둘 다 받습니다.
     파일(base64)처럼 큰 자료는 URL 길이 제한 때문에 POST 로 보냅니다. */
  if (e && e.postData && e.postData.contents) {
    var body = {};
    try { body = JSON.parse(e.postData.contents) || {}; } catch (err) { body = {}; }
    var act = body.action || ((e.parameter || {}).action) || 'ping';
    return route_(act, body.p || {}, (e.parameter || {}).callback || '');
  }
/* =========================================================================
   샤온잉글리쉬 (ShaOn English) — 실시간 운영 DB 백엔드
   Google Apps Script 웹앱 (doGet / doPost · JSON)
   -------------------------------------------------------------------------
   · 구글 시트 「샤온잉글리쉬 실시간 운영 DB」
       Teachers   — 정식 강사 명부(등재·대기·가능 시간·PIN·배정 건수)
       Bookings   — 학생 수강 신청 · 자동 매칭 결과
       LevelTests — 무료 레벨테스트 신청 · 자동 매칭 결과
   · 첫 호출 때 시트가 없으면 스스로 만들고, 탭·머리글이 없으면 채웁니다.
   · 웹앱 배포: 실행 계정 '나', 액세스 권한 '모든 사용자'.
   · 모든 응답은 JSON. callback 파라미터가 있으면 JSONP로 답합니다.
   ========================================================================= */

var DB_NAME = '샤온잉글리쉬 실시간 운영 DB';
var PROP_SS_ID = 'SS_ID';
var PROP_INVITE = 'INVITE_CODE';       // 지인 강사가 스스로 등록할 때 쓰는 초대코드
var DEFAULT_INVITE_CODE = 'SHAON1900';
var ADMIN_PIN = '1900';          // 관리자 비밀번호 (config.js 의 adminPin 과 같게 유지)
var ROOM_PREFIX = 'shaon';
var VERSION = '2026-12-12-live-2';

var SHEETS = {
  Teachers: [
    'teacherId', 'name', 'email', 'type', 'subjects', 'availableDays', 'availableSlots',
    'standby', 'pin', 'approved', 'activeCount', 'createdAt',
    'login', 'kakaoId', 'availabilityJson', 'place', 'note', 'updatedAt', 'phone'
  ],
  Bookings: [
    'bookingId', 'studentName', 'studentContact', 'studentPin', 'program', 'duration', 'days', 'time',
    'teacherType', 'matchedTeacherId', 'matchedTeacherName', 'roomName', 'roomSecret', 'status', 'createdAt',
    'subject', 'studentAge', 'prefs', 'weekly', 'months', 'price', 'matchedAt', 'note', 'updatedAt'
  ],
  LevelTests: [
    'testId', 'name', 'contact', 'preferredTime', 'program', 'matchedTeacherId', 'matchedTeacherName',
    'status', 'createdAt',
    'studentPin', 'teacherType', 'prefs', 'matchedAt', 'note', 'updatedAt'
  ],
  Files: [
    'fileId', 'studentContact', 'enrollmentId', 'name', 'mime', 'size', 'url', 'note', 'uploadedBy', 'createdAt', 'driveId'
  ]
};

var ACTIVE_STATUS = { matched: 1, confirmed: 1, active: 1 };
var DAY_LABEL = { 1: '월', 2: '화', 3: '수', 4: '목', 5: '금', 6: '토', 0: '일' };
/* 요일 값이 실제로 골라졌는지 — 일요일은 0이라 거짓으로 판정되므로 따로 봅니다. */
function hasDay_(v) { return v !== '' && v !== null && v !== undefined && !isNaN(Number(v)); }
function dayLabel_(v) { return hasDay_(v) ? (DAY_LABEL[Number(v)] || '') : ''; }

function route_(action, p, callback) {
  var res;
  try {
    res = handle_(action, p || {});
  } catch (err) {
    res = { ok: false, error: String((err && err.message) || err) };
  }
  res.action = action;
  res.version = VERSION;
  return out_(res, callback);
}

function out_(obj, callback) {
  var json = JSON.stringify(obj);
  if (callback) {
    return ContentService.createTextOutput(callback + '(' + json + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

/* ------------------------------------------------------------------ */
/* 라우터                                                             */
/* ------------------------------------------------------------------ */
function handle_(action, p) {
  switch (action) {
    /* --- 공용 --- */
    case 'ping': return { ok: true, time: nowIso_(), db: getDb_().getId() };
    case 'pool': return { ok: true, pool: pool_() };
    case 'submitBooking': return submitBooking_(p);
    case 'submitLevelTest': return submitLevelTest_(p);
    case 'studentLookup': return studentLookup_(p);
    case 'inviteRegisterTeacher': return inviteRegisterTeacher_(p);

    /* --- 강사 포털 --- */
    case 'teacherLogin': return teacherLogin_(p);
    case 'teacherStatus': return teacherStatus_(p);
    case 'setStandby': return setStandby_(p);
    case 'setAvailability': return setAvailability_(p);

    /* --- 학습자료 (파일) --- */
    case 'studentFiles': return studentFiles_(p);
    case 'uploadStudentFile': return uploadStudentFile_(p);
    case 'deleteStudentFile': return deleteStudentFile_(p);

    /* --- 관리자 --- */
    case 'adminState': return adminState_(p);
    case 'adminRegisterTeacher': return adminRegisterTeacher_(p);
    case 'adminSetInviteCode': return adminSetInviteCode_(p);
    case 'adminGetInviteCode': return adminGetInviteCode_(p);
    case 'adminUpdateTeacher': return adminUpdateTeacher_(p);
    case 'adminAssign': return adminAssign_(p);
    case 'adminDelete': return adminDelete_(p);
    default: return { ok: false, error: 'unknown action: ' + action };
  }
}

/* ------------------------------------------------------------------ */
/* 시트 열기 · 만들기                                                 */
/* ------------------------------------------------------------------ */
function getDb_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(PROP_SS_ID);
  if (id) {
    try {
      var ss = SpreadsheetApp.openById(id);
      ensureTabs_(ss);
      return ss;
    } catch (err) { /* 지워졌으면 새로 만듭니다 */ }
  }
  var created = SpreadsheetApp.create(DB_NAME);
  props.setProperty(PROP_SS_ID, created.getId());
  ensureTabs_(created);
  return created;
}

function ensureTabs_(ss) {
  Object.keys(SHEETS).forEach(function (name) {
    var sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.getRange(1, 1, 1, SHEETS[name].length).setValues([SHEETS[name]]);
      sh.setFrozenRows(1);
      return;
    }
    var last = sh.getLastColumn();
    var head = last ? sh.getRange(1, 1, 1, last).getValues()[0].map(String) : [];
    if (head.join('') === '') {
      sh.getRange(1, 1, 1, SHEETS[name].length).setValues([SHEETS[name]]);
      sh.setFrozenRows(1);
      return;
    }
    var missing = SHEETS[name].filter(function (h) { return head.indexOf(h) < 0; });
    if (missing.length) {
      sh.getRange(1, head.length + 1, 1, missing.length).setValues([missing]);
    }
  });
  /* 기본 Sheet1 이 남아 있으면 정리 */
  var def = ss.getSheetByName('Sheet1');
  if (def && ss.getSheets().length > 3) {
    try { ss.deleteSheet(def); } catch (err) {}
  }
}

function sheet_(name) {
  var ss = getDb_();
  return ss.getSheetByName(name);
}

function headerOf_(sh) {
  var last = sh.getLastColumn();
  if (!last) return [];
  return sh.getRange(1, 1, 1, last).getValues()[0].map(String);
}

function readRows_(name) {
  var sh = sheet_(name);
  var values = sh.getDataRange().getValues();
  if (!values || values.length < 2) return [];
  var head = values[0].map(String);
  var out = [];
  for (var i = 1; i < values.length; i++) {
    var r = values[i];
    var joined = r.join('');
    if (!String(joined).trim()) continue;
    var o = { _row: i + 1 };
    for (var c = 0; c < head.length; c++) o[head[c]] = norm_(r[c]);
    out.push(o);
  }
  return out;
}

function norm_(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Seoul', "yyyy-MM-dd'T'HH:mm:ss");
  return v;
}

function append_(name, obj) {
  var sh = sheet_(name);
  var head = headerOf_(sh);
  var row = head.map(function (h) {
    var v = obj[h];
    return (v === undefined || v === null) ? '' : v;
  });
  sh.appendRow(row);
  return obj;
}

function updateById_(name, key, id, patch) {
  var sh = sheet_(name);
  var head = headerOf_(sh);
  var rows = readRows_(name);
  var hit = null;
  for (var i = 0; i < rows.length; i++) { if (String(rows[i][key]) === String(id)) { hit = rows[i]; break; } }
  if (!hit) return null;
  var merged = {};
  head.forEach(function (h) { merged[h] = hit[h]; });
  Object.keys(patch).forEach(function (k) { if (head.indexOf(k) >= 0) merged[k] = patch[k]; });
  merged.updatedAt = nowIso_();
  sh.getRange(hit._row, 1, 1, head.length).setValues([head.map(function (h) { return merged[h]; })]);
  return merged;
}

function deleteById_(name, key, id) {
  var sh = sheet_(name);
  var rows = readRows_(name);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][key]) === String(id)) { sh.deleteRow(rows[i]._row); return true; }
  }
  return false;
}

/* ------------------------------------------------------------------ */
/* 작은 도구들                                                        */
/* ------------------------------------------------------------------ */
function nowIso_() {
  return Utilities.formatDate(new Date(), 'Asia/Seoul', "yyyy-MM-dd'T'HH:mm:ss");
}
function isTrue_(v) {
  var s = String(v).toLowerCase();
  return v === true || s === 'true' || s === '1' || s === 'y' || s === 'yes' || s === 'on';
}
function isOn_(v) {
  var s = String(v).trim().toUpperCase();
  return s === 'ON' || s === 'TRUE' || s === 'Y' || s === 'YES' || s === '1';
}
function list_(v) {
  if (!v) return [];
  if (Object.prototype.toString.call(v) === '[object Array]') return v.map(String);
  return String(v).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
}
function toMin_(t) {
  var parts = String(t || '0:0').split(':');
  return (Number(parts[0]) || 0) * 60 + (Number(parts[1]) || 0);
}
function pad2_(n) { return (n < 10 ? '0' : '') + n; }
function hash_(str) {
  var h = 2166136261;
  var v = String(str);
  for (var i = 0; i < v.length; i++) { h ^= v.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
function rand_(n) {
  var chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  var s = '';
  for (var i = 0; i < n; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
  return s;
}
function digits_(v) { return String(v || '').replace(/[^0-9]/g, ''); }
function pinOf_(contact) {
  var d = digits_(contact);
  return d.length >= 4 ? d.slice(-4) : d;
}
function seqId_(sheetName, key, prefix, idField) {
  var rows = readRows_(sheetName);
  var n = rows.length + 1;
  var base = prefix + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyMMdd') + '-';
  var taken = {};
  rows.forEach(function (r) { taken[String(r[idField])] = 1; });
  var id;
  do { id = base + ('00' + n).slice(-3); n++; } while (taken[id]);
  return id;
}

/* ------------------------------------------------------------------ */
/* 강사 가능 시간                                                     */
/* ------------------------------------------------------------------ */
function availabilityOf_(t) {
  var out = {};
  if (t.availabilityJson) {
    try {
      var parsed = JSON.parse(String(t.availabilityJson));
      if (parsed && typeof parsed === 'object') {
        Object.keys(parsed).forEach(function (wd) {
          out[String(wd)] = (parsed[wd] || []).map(String);
        });
        return out;
      }
    } catch (err) { /* 아래 기본값으로 */ }
  }
  var days = list_(t.availableDays).map(Number).filter(function (n) { return !isNaN(n); });
  var slots = list_(t.availableSlots);
  days.forEach(function (wd) { out[String(wd)] = slots.slice(); });
  return out;
}

function availAt_(t, weekday, time, minutes) {
  var av = availabilityOf_(t);
  var slots = av[String(weekday)] || [];
  var step = 30;
  var start = toMin_(time);
  var end = start + Number(minutes || 30);
  for (var m = start; m < end; m += step) {
    if (slots.indexOf(pad2_(Math.floor(m / 60)) + ':' + pad2_(m % 60)) < 0) return false;
  }
  return true;
}

function busyAt_(teacherId, weekday, time, minutes) {
  var rows = readRows_('Bookings');
  var start = toMin_(time);
  var end = start + Number(minutes || 30);
  for (var i = 0; i < rows.length; i++) {
    var b = rows[i];
    if (String(b.matchedTeacherId) !== String(teacherId)) continue;
    if (!ACTIVE_STATUS[String(b.status)]) continue;
    var days = list_(b.days).map(function (d) { return String(d); });
    if (days.indexOf(String(weekday)) < 0 && String(b.days).indexOf(DAY_LABEL[weekday]) < 0) continue;
    var bStart = toMin_(b.time);
    var bEnd = bStart + Number(b.duration || 30);
    if (start < bEnd && bStart < end) return true;
  }
  return false;
}

function activeCountOf_(teacherId) {
  var rows = readRows_('Bookings');
  var n = 0;
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].matchedTeacherId) === String(teacherId) && ACTIVE_STATUS[String(rows[i].status)]) n++;
  }
  return n;
}

function refreshCounts_() {
  var teachers = readRows_('Teachers');
  var counts = {};
  var rows = readRows_('Bookings');
  rows.forEach(function (b) {
    if (ACTIVE_STATUS[String(b.status)]) {
      var id = String(b.matchedTeacherId);
      counts[id] = (counts[id] || 0) + 1;
    }
  });
  var sh = sheet_('Teachers');
  var head = headerOf_(sh);
  var col = head.indexOf('activeCount') + 1;
  if (!col) return;
  teachers.forEach(function (t) {
    var n = counts[String(t.teacherId)] || 0;
    if (String(t.activeCount) !== String(n)) sh.getRange(t._row, col).setValue(n);
  });
}

/* ------------------------------------------------------------------ */
/* 자동 매칭                                                          */
/* ------------------------------------------------------------------ */
function candidates_(type, subject, subjects) {
  /* subjects 가 오면(수강 신청에서 분야를 여러 개 골랐을 때) 그중 하나라도 가르칠 수 있는 강사를 고릅니다. */
  var wanted = list_(subjects).map(String).filter(function (s) { return s && s !== 'etc'; });
  if (!wanted.length && subject && subject !== 'etc') wanted = [String(subject)];
  var rows = readRows_('Teachers');
  return rows.filter(function (t) {
    if (!isTrue_(t.approved)) return false;
    if (!isOn_(t.standby)) return false;
    if (String(t.type) !== String(type)) return false;
    var subs = list_(t.subjects);
    if (wanted.length && subs.length && !wanted.some(function (w) { return subs.indexOf(w) >= 0; })) return false;
    return true;
  });
}

/* 희망 1·2·3순위를 차례로 보며, 가능 시간이 있고 그 시간에 비어 있는 강사 중
   배정 건수가 가장 적은 강사를 고릅니다. */
function matchTeacher_(type, subject, prefs, minutes, subjects) {
  var cands = candidates_(type, subject, subjects);
  if (!cands.length) return null;
  for (var i = 0; i < prefs.length; i++) {
    var p = prefs[i];
    if (!p || !hasDay_(p.weekday) || !p.time) continue;
    var wd = Number(p.weekday);
    var time = String(p.time);
    var free = cands.filter(function (t) {
      if (!availAt_(t, wd, time, minutes)) return false;
      if (busyAt_(t.teacherId, wd, time, minutes)) return false;
      return true;
    });
    if (!free.length) continue;
    free.sort(function (a, b) {
      var ca = Number(a.activeCount) || 0, cb = Number(b.activeCount) || 0;
      if (ca !== cb) return ca - cb;
      var da = String(a.createdAt || ''), db = String(b.createdAt || '');
      if (da !== db) return da < db ? -1 : 1;
      return String(a.teacherId) < String(b.teacherId) ? -1 : 1;
    });
    return { teacher: free[0], pref: { weekday: wd, time: time, rank: i + 1 } };
  }
  return null;
}

function roomNameFor_(bookingId, teacherId, secret) {
  var token = hash_(bookingId + '|' + (teacherId || '') + '|' + secret).slice(0, 8);
  var who = String(bookingId).replace(/[^a-zA-Z0-9]/g, '').slice(-6).toLowerCase() || 'class';
  return ROOM_PREFIX + '-' + who + '-' + token;
}

/* ------------------------------------------------------------------ */
/* 공용 조회                                                          */
/* ------------------------------------------------------------------ */
/* 학생 신청 화면에서 '지금 대기 중인 강사가 가능한 시간'을 보여 줄 때 씁니다.
   개인정보(이름·연락처·PIN)는 내보내지 않고 유형·분야·가능 시간만 보냅니다. */
function pool_() {
  var rows = readRows_('Teachers');
  var out = [];
  rows.forEach(function (t) {
    out.push({
      teacherId: t.teacherId,
      type: t.type,
      subjects: list_(t.subjects),
      days: Object.keys(availabilityOf_(t)).map(Number),
      slots: list_(t.availableSlots),
      availability: availabilityOf_(t),
      standby: isOn_(t.standby) ? 'ON' : 'OFF',
      approved: isTrue_(t.approved)
    });
  });
  return out;
}

function studentLookup_(p) {
  var name = String(p.name || '').replace(/\s/g, '');
  var pin = digits_(p.pin);
  if (!name || !pin) return { ok: false, error: 'name and pin required' };
  var bookings = readRows_('Bookings').filter(function (b) {
    return String(b.studentName).replace(/\s/g, '') === name && String(b.studentPin) === pin;
  }).map(publicBooking_);
  var tests = readRows_('LevelTests').filter(function (l) {
    return String(l.name).replace(/\s/g, '') === name && String(l.studentPin) === pin;
  }).map(publicTest_);
  return { ok: true, bookings: bookings, levelTests: tests };
}

function publicBooking_(b) {
  return {
    bookingId: b.bookingId,
    studentName: b.studentName,
    program: b.program,
    subject: b.subject || '',
    duration: Number(b.duration) || 30,
    days: b.days,
    time: b.time,
    teacherType: b.teacherType,
    matchedTeacherId: b.matchedTeacherId || '',
    matchedTeacherName: b.matchedTeacherName || '',
    roomName: b.roomName || '',
    status: b.status,
    createdAt: b.createdAt,
    prefs: parsePrefs_(b.prefs),
    note: b.note || ''
  };
}

function publicTest_(l) {
  return {
    testId: l.testId,
    name: l.name,
    program: l.program,
    preferredTime: l.preferredTime,
    teacherType: l.teacherType || '',
    matchedTeacherId: l.matchedTeacherId || '',
    matchedTeacherName: l.matchedTeacherName || '',
    status: l.status,
    createdAt: l.createdAt,
    prefs: parsePrefs_(l.prefs),
    note: l.note || ''
  };
}

function parsePrefs_(v) {
  if (!v) return [];
  try {
    var a = JSON.parse(String(v));
    return Object.prototype.toString.call(a) === '[object Array]' ? a : [];
  } catch (err) { return []; }
}

/* ------------------------------------------------------------------ */
/* 학생 — 수강 신청 · 레벨테스트                                      */
/* ------------------------------------------------------------------ */
function submitBooking_(p) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var name = String(p.studentName || '').trim();
    var contact = String(p.studentContact || '').trim();
    if (name.length < 2) return { ok: false, error: 'studentName required' };
    if (digits_(contact).length < 4) return { ok: false, error: 'studentContact required' };

    var prefs = parsePrefs_(p.prefs);
    if (!prefs.length && hasDay_(p.weekday) && p.time) prefs = [{ weekday: Number(p.weekday), time: String(p.time) }];
    var minutes = Number(p.duration) || 30;

    var bookingId = seqId_('Bookings', 'bookingId', 'BK', 'bookingId');
    var secret = rand_(6);
    var match = matchTeacher_(p.teacherType, p.program, prefs, minutes, p.subjects);
    var teacher = match ? match.teacher : null;
    var pref = match ? match.pref : (prefs[0] || {});

    var row = {
      bookingId: bookingId,
      studentName: name,
      studentContact: contact,
      studentPin: pinOf_(contact),
      program: p.program || '',
      subject: p.subject || '',
      duration: minutes,
      days: dayLabel_(pref.weekday),
      time: pref.time || '',
      teacherType: p.teacherType || '',
      matchedTeacherId: teacher ? teacher.teacherId : '',
      matchedTeacherName: teacher ? teacher.name : '',
      roomName: teacher ? roomNameFor_(bookingId, teacher.teacherId, secret) : '',
      roomSecret: teacher ? secret : '',
      status: teacher ? 'matched' : 'waiting',
      createdAt: nowIso_(),
      studentAge: p.studentAge || '',
      prefs: JSON.stringify(prefs),
      weekly: p.weekly || '',
      months: p.months || '',
      price: p.price || '',
      matchedAt: teacher ? nowIso_() : '',
      note: String(p.note || '').slice(0, 500),
      updatedAt: nowIso_()
    };
    append_('Bookings', row);
    refreshCounts_();

    var saved = publicBooking_(row);
    saved.prefRank = pref.rank || '';
    saved.waiting = !teacher;
    return {
      ok: true,
      booking: saved,
      matched: !!teacher,
      message: teacher
        ? pref.rank + '순위(' + DAY_LABEL[pref.weekday] + ' ' + pref.time + ')로 ' + teacher.name + ' 강사님이 배정되었습니다.'
        : '조건에 맞는 대기 강사가 없어 매칭 대기로 접수되었습니다. 원장님이 직접 배정합니다.'
    };
  } finally {
    try { lock.releaseLock(); } catch (err) {}
  }
}

function submitLevelTest_(p) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var name = String(p.name || '').trim();
    var contact = String(p.contact || '').trim();
    if (name.length < 2) return { ok: false, error: 'name required' };
    if (digits_(contact).length < 4) return { ok: false, error: 'contact required' };

    var prefs = parsePrefs_(p.prefs);
    var minutes = Number(p.duration) || 30;
    var testId = seqId_('LevelTests', 'testId', 'LT', 'testId');
    var match = matchTeacher_(p.teacherType, p.program, prefs, minutes, p.subjects);
    var teacher = match ? match.teacher : null;
    var pref = match ? match.pref : (prefs[0] || {});

    var row = {
      testId: testId,
      name: name,
      contact: contact,
      preferredTime: dayLabel_(pref.weekday) ? (dayLabel_(pref.weekday) + ' ' + pref.time) : '',
      program: p.program || '',
      matchedTeacherId: teacher ? teacher.teacherId : '',
      matchedTeacherName: teacher ? teacher.name : '',
      status: teacher ? 'matched' : 'waiting',
      createdAt: nowIso_(),
      studentPin: pinOf_(contact),
      teacherType: p.teacherType || '',
      prefs: JSON.stringify(prefs),
      matchedAt: teacher ? nowIso_() : '',
      note: String(p.note || '').slice(0, 500),
      updatedAt: nowIso_()
    };
    append_('LevelTests', row);
    refreshCounts_();

    var saved = publicTest_(row);
    saved.prefRank = pref.rank || '';
    saved.waiting = !teacher;
    return {
      ok: true,
      levelTest: saved,
      matched: !!teacher,
      message: teacher
        ? teacher.name + ' 강사님이 배정되었습니다.'
        : '조건에 맞는 대기 강사가 없어 매칭 대기로 접수되었습니다.'
    };
  } finally {
    try { lock.releaseLock(); } catch (err) {}
  }
}

/* ------------------------------------------------------------------ */
/* 강사 포털                                                          */
/* ------------------------------------------------------------------ */
function findTeacherByLogin_(login, pin) {
  var rows = readRows_('Teachers');
  var id = String(login || '').trim().toLowerCase();
  for (var i = 0; i < rows.length; i++) {
    var t = rows[i];
    if (String(t.login || '').trim().toLowerCase() === id && String(t.pin) === String(pin || '').trim()) return t;
  }
  return null;
}

function teacherView_(t) {
  return {
    teacherId: t.teacherId,
    name: t.name,
    email: t.email || '',
    type: t.type,
    subjects: list_(t.subjects),
    availableDays: list_(t.availableDays),
    availableSlots: list_(t.availableSlots),
    availability: availabilityOf_(t),
    standby: isOn_(t.standby) ? 'ON' : 'OFF',
    approved: isTrue_(t.approved),
    activeCount: activeCountOf_(t.teacherId),
    login: t.login || '',
    kakaoId: t.kakaoId || '',
    phone: t.phone || '',
    place: t.place || '',
    createdAt: t.createdAt || ''
  };
}

function teacherBookings_(teacherId) {
  return readRows_('Bookings').filter(function (b) {
    return String(b.matchedTeacherId) === String(teacherId) && ACTIVE_STATUS[String(b.status)];
  }).map(function (b) {
    var o = publicBooking_(b);
    o.studentContact = b.studentContact;
    o.prefs = parsePrefs_(b.prefs);
    return o;
  });
}

function teacherTests_(teacherId) {
  return readRows_('LevelTests').filter(function (l) {
    return String(l.matchedTeacherId) === String(teacherId) && ACTIVE_STATUS[String(l.status)];
  }).map(function (l) {
    var o = publicTest_(l);
    o.contact = l.contact;
    return o;
  });
}

function teacherLogin_(p) {
  var t = findTeacherByLogin_(p.login, p.pin);
  if (!t) return { ok: false, error: 'login_or_pin', message: '강사 ID 또는 PIN이 맞지 않습니다.' };
  if (!isTrue_(t.approved)) {
    return {
      ok: false, error: 'not_approved',
      message: '아직 정식 등재가 완료되지 않은 강사입니다. 원장님께 등재를 요청해 주세요.'
    };
  }
  return {
    ok: true,
    teacher: teacherView_(t),
    bookings: teacherBookings_(t.teacherId),
    levelTests: teacherTests_(t.teacherId)
  };
}

function teacherStatus_(p) {
  var t = findTeacherByLogin_(p.login, p.pin);
  if (!t) return { ok: false, error: 'login_or_pin' };
  if (!isTrue_(t.approved)) return { ok: false, error: 'not_approved' };
  return {
    ok: true,
    teacher: teacherView_(t),
    bookings: teacherBookings_(t.teacherId),
    levelTests: teacherTests_(t.teacherId)
  };
}

function setStandby_(p) {
  var t = findTeacherByLogin_(p.login, p.pin);
  if (!t) return { ok: false, error: 'login_or_pin' };
  if (!isTrue_(t.approved)) return { ok: false, error: 'not_approved' };
  var standby = isOn_(p.standby) ? 'ON' : 'OFF';
  updateById_('Teachers', 'teacherId', t.teacherId, { standby: standby });
  return { ok: true, standby: standby, teacher: teacherView_(updateById_('Teachers', 'teacherId', t.teacherId, { standby: standby }) || t) };
}

function setAvailability_(p) {
  var t = findTeacherByLogin_(p.login, p.pin);
  if (!t) return { ok: false, error: 'login_or_pin' };
  if (!isTrue_(t.approved)) return { ok: false, error: 'not_approved' };
  var patch = { updatedAt: nowIso_() };
  if (p.availability && typeof p.availability === 'object') {
    var av = {};
    var days = [];
    var allSlots = {};
    Object.keys(p.availability).forEach(function (wd) {
      var slots = (p.availability[wd] || []).map(String).filter(Boolean);
      if (slots.length) { av[String(wd)] = slots; days.push(Number(wd)); }
      slots.forEach(function (s) { allSlots[s] = 1; });
    });
    patch.availabilityJson = JSON.stringify(av);
    patch.availableDays = days.sort(function (a, b) { return a - b; }).join(',');
    patch.availableSlots = Object.keys(allSlots).sort(function (a, b) { return toMin_(a) - toMin_(b); }).join(',');
  }
  if (p.availableDays) patch.availableDays = list_(p.availableDays).join(',');
  if (p.availableSlots) patch.availableSlots = list_(p.availableSlots).join(',');
  if (p.subjects) patch.subjects = list_(p.subjects).join(',');
  var saved = updateById_('Teachers', 'teacherId', t.teacherId, patch) || t;
  return { ok: true, teacher: teacherView_(saved) };
}

/* ------------------------------------------------------------------ */
/* 학습자료 — 강사·관리자가 학생에게 파일/링크를 올리고 학생이 내려받기 */
/*   · 파일은 구글 드라이브 「샤온잉글리쉬 학습자료」 폴더에 저장합니다. */
/*   · 파일 메타정보는 시트 Files 탭에 남기고, 학생은 연락처로 찾습니다.  */
/* ------------------------------------------------------------------ */
var FILES_FOLDER = '샤온잉글리쉬 학습자료';

function filesFolder_() {
  var it = DriveApp.getFoldersByName(FILES_FOLDER);
  if (it.hasNext()) return it.next();
  return DriveApp.createFolder(FILES_FOLDER);
}

function samePhone_(a, b) {
  var x = digits_(a), y = digits_(b);
  if (!x || !y) return false;
  if (x === y) return true;
  if (x.length >= 8 && y.length >= 8) return x.slice(-8) === y.slice(-8);
  return x.slice(-4) === y.slice(-4);
}

function fileRow_(r) {
  return {
    fileId: r.fileId, name: r.name, mime: r.mime, size: Number(r.size || 0),
    url: r.url, note: r.note, uploadedBy: r.uploadedBy, createdAt: r.createdAt,
    enrollmentId: r.enrollmentId
  };
}

/* 학생 화면 — 내 연락처로 올라온 자료 목록 */
function studentFiles_(p) {
  var contact = digits_(p.studentContact);
  if (!contact) return { ok: false, error: 'studentContact required' };
  var rows = readRows_('Files').filter(function (r) { return samePhone_(r.studentContact, contact); });
  rows.sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
  return { ok: true, files: rows.map(fileRow_) };
}

/* 강사·관리자 화면 — 파일(또는 링크) 하나를 학생에게 올리기 */
function uploadStudentFile_(p) {
  var contact = digits_(p.studentContact);
  if (!contact) return { ok: false, error: 'studentContact required' };
  var name = String(p.name || 'material').slice(0, 120);
  var note = String(p.note || '').slice(0, 200);
  var who = String(p.uploadedBy || '').slice(0, 40);
  var fileId = 'F' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyMMddHHmmss') + rand_(4);

  /* 링크만 올리는 경우 — 파일 저장 없이 주소만 남깁니다. */
  if (!p.dataUrl && p.url) {
    var linkRow = {
      fileId: fileId, studentContact: contact, enrollmentId: String(p.enrollmentId || ''),
      name: name, mime: '', size: 0, url: String(p.url), note: note, uploadedBy: who, createdAt: nowIso_()
    };
    append_('Files', linkRow);
    return { ok: true, file: fileRow_(linkRow) };
  }

  var dataUrl = String(p.dataUrl || '');
  var m = /^data:([^;]*);base64,([\s\S]*)$/.exec(dataUrl);
  if (!m) return { ok: false, error: 'dataUrl required' };
  try {
    var bytes = Utilities.base64Decode(m[2]);
    if (bytes.length > 5 * 1024 * 1024) return { ok: false, error: 'file too large (max 5MB)' };
    var mime = String(p.mime || m[1] || 'application/octet-stream');
    var blob = Utilities.newBlob(bytes, mime, name);
    var folder = filesFolder_();
    var file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    var row = {
      fileId: fileId, studentContact: contact, enrollmentId: String(p.enrollmentId || ''),
      name: name, mime: mime, size: bytes.length,
      url: 'https://drive.google.com/uc?export=download&id=' + file.getId(),
      note: note, uploadedBy: who, createdAt: nowIso_(), driveId: file.getId()
    };
    append_('Files', row);
    return { ok: true, file: fileRow_(row) };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err) };
  }
}

function deleteStudentFile_(p) {
  var id = String(p.fileId || '');
  if (!id) return { ok: false, error: 'fileId required' };
  var rows = readRows_('Files');
  var hit = null;
  for (var i = 0; i < rows.length; i++) { if (String(rows[i].fileId) === id) { hit = rows[i]; break; } }
  if (!hit) return { ok: false, error: 'not found' };
  try {
    if (hit.url) {
      var mm = /[?&]id=([^&]+)/.exec(String(hit.url));
      if (mm) { try { DriveApp.getFileById(mm[1]).setTrashed(true); } catch (e1) {} }
    }
  } catch (e2) {}
  deleteById_('Files', 'fileId', id);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* 관리자                                                             */
/* ------------------------------------------------------------------ */
function checkAdmin_(p) {
  return String(p.adminPin || '') === String(ADMIN_PIN);
}

/* ------------------------------------------------------------------ */
/* 초대코드 — 지인 강사가 스스로 등록                                  */
/*   · 코드는 ScriptProperties 에 둡니다(INVITE_CODE). 없으면 기본값.  */
/*   · 코드를 공개하는 API 는 없습니다 — 검증은 서버 안에서만 합니다.  */
/* ------------------------------------------------------------------ */
function codeKey_(s) {
  return String(s == null ? '' : s).replace(/\s+/g, '').toUpperCase();
}

function inviteCode_() {
  var v = '';
  try { v = PropertiesService.getScriptProperties().getProperty(PROP_INVITE) || ''; } catch (err) { v = ''; }
  return codeKey_(v || DEFAULT_INVITE_CODE);
}

function adminSetInviteCode_(p) {
  if (!checkAdmin_(p)) return { ok: false, error: 'admin_pin' };
  var code = codeKey_(p.code);
  if (code.length < 4 || code.length > 24) return { ok: false, error: 'code must be 4-24 letters/numbers' };
  PropertiesService.getScriptProperties().setProperty(PROP_INVITE, code);
  return { ok: true, inviteCode: code };
}

/* 관리자만 읽을 수 있는 현재 초대코드 — 시트 권한이 없어도 ScriptProperties 만으로 답합니다. */
function adminGetInviteCode_(p) {
  if (!checkAdmin_(p)) return { ok: false, error: 'admin_pin' };
  return { ok: true, inviteCode: inviteCode_() };
}

/* 초대코드가 맞으면 바로 정식 강사(approved=TRUE)로 등재하고 그 강사를 돌려줍니다. */
function inviteRegisterTeacher_(p) {
  if (codeKey_(p.code) !== inviteCode_()) return { ok: false, error: 'invite_code', message: '초대코드가 맞지 않습니다.' };
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var name = String(p.name || '').trim();
    var login = String(p.login || '').trim().toLowerCase();
    var pin = String(p.pin || '').trim();
    if (name.length < 1) return { ok: false, error: 'name required' };
    if (!/^[a-z0-9._-]{3,20}$/.test(login)) return { ok: false, error: 'login_format', message: '강사 ID는 영문·숫자 3~20자입니다.' };
    if (!/^[0-9]{4}$/.test(pin)) return { ok: false, error: 'pin_format', message: 'PIN은 숫자 4자리입니다.' };
    var rows = readRows_('Teachers');
    var dup = rows.filter(function (t) { return String(t.login || '').toLowerCase() === login; });
    if (dup.length) return { ok: false, error: 'login already used', message: '이미 쓰고 있는 강사 ID입니다.' };

    var av = {};
    if (p.availability && typeof p.availability === 'object') {
      Object.keys(p.availability).forEach(function (wd) {
        var slots = (p.availability[wd] || []).map(String).filter(Boolean);
        if (slots.length) av[String(wd)] = slots;
      });
    }
    var allSlots = {};
    Object.keys(av).forEach(function (wd) { av[wd].forEach(function (s) { allSlots[s] = 1; }); });

    var teacherId = 'T' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyMMddHHmmss');
    var row = {
      teacherId: teacherId,
      name: name,
      email: '',
      type: p.type || 'ph',
      subjects: list_(p.subjects).join(','),
      availableDays: Object.keys(av).map(Number).sort(function (a, b) { return a - b; }).join(','),
      availableSlots: Object.keys(allSlots).sort(function (a, b) { return toMin_(a) - toMin_(b); }).join(','),
      standby: isOn_(p.standby === undefined ? 'ON' : p.standby) ? 'ON' : 'OFF',
      pin: pin,
      approved: true,
      activeCount: 0,
      createdAt: nowIso_(),
      login: login,
      kakaoId: p.kakaoId || '',
      phone: p.phone || '',
      availabilityJson: JSON.stringify(av),
      place: p.place || '',
      note: '초대코드로 직접 등록',
      updatedAt: nowIso_()
    };
    append_('Teachers', row);
    var v = teacherView_(row);
    return { ok: true, teacher: v, message: '초대코드 확인 — 정식 강사로 등록했습니다.' };
  } finally {
    try { lock.releaseLock(); } catch (err) {}
  }
}

function adminState_(p) {
  if (!checkAdmin_(p)) return { ok: false, error: 'admin_pin' };
  refreshCounts_();
  var teachers = readRows_('Teachers').map(function (t) {
    var v = teacherView_(t);
    v.pin = String(t.pin);
    v.note = t.note || '';
    return v;
  });
  var bookings = readRows_('Bookings').map(function (b) {
    var o = publicBooking_(b);
    o.studentContact = b.studentContact;
    o.studentPin = b.studentPin;
    o.prefs = parsePrefs_(b.prefs);
    o.weekly = b.weekly; o.months = b.months; o.price = b.price;
    o.matchedAt = b.matchedAt || '';
    return o;
  }).sort(function (a, b) { return String(b.createdAt) < String(a.createdAt) ? -1 : 1; });
  var levelTests = readRows_('LevelTests').map(function (l) {
    var o = publicTest_(l);
    o.contact = l.contact;
    return o;
  }).sort(function (a, b) { return String(b.createdAt) < String(a.createdAt) ? -1 : 1; });

  return {
    ok: true,
    teachers: teachers,
    bookings: bookings,
    levelTests: levelTests,
    inviteCode: inviteCode_(),
    stats: {
      teachers: teachers.length,
      approved: teachers.filter(function (t) { return t.approved; }).length,
      standby: teachers.filter(function (t) { return t.standby === 'ON' && t.approved; }).length,
      waiting: bookings.filter(function (b) { return b.status === 'waiting'; }).length,
      booked: bookings.filter(function (b) { return ACTIVE_STATUS[b.status]; }).length
    }
  };
}

function adminRegisterTeacher_(p) {
  if (!checkAdmin_(p)) return { ok: false, error: 'admin_pin' };
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var name = String(p.name || '').trim();
    var login = String(p.login || '').trim().toLowerCase();
    var pin = String(p.pin || '').trim();
    if (name.length < 1) return { ok: false, error: 'name required' };
    if (!/^[a-z0-9._-]{3,20}$/.test(login)) return { ok: false, error: 'login must be 3-20 letters/numbers' };
    if (!/^[0-9]{4}$/.test(pin)) return { ok: false, error: 'pin must be 4 digits' };
    var rows = readRows_('Teachers');
    var dup = rows.filter(function (t) { return String(t.login || '').toLowerCase() === login; });
    if (dup.length) return { ok: false, error: 'login already used' };

    var av = {};
    if (p.availability && typeof p.availability === 'object') {
      Object.keys(p.availability).forEach(function (wd) {
        var slots = (p.availability[wd] || []).map(String).filter(Boolean);
        if (slots.length) av[String(wd)] = slots;
      });
    } else {
      var days = list_(p.availableDays).map(Number);
      var slots = list_(p.availableSlots);
      days.forEach(function (d) { av[String(d)] = slots.slice(); });
    }
    var allSlots = {};
    Object.keys(av).forEach(function (wd) { av[wd].forEach(function (s) { allSlots[s] = 1; }); });

    var teacherId = 'T' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyMMddHHmmss');
    var row = {
      teacherId: teacherId,
      name: name,
      email: p.email || '',
      type: p.type || 'ph',
      subjects: list_(p.subjects).join(','),
      availableDays: Object.keys(av).map(Number).sort(function (a, b) { return a - b; }).join(','),
      availableSlots: Object.keys(allSlots).sort(function (a, b) { return toMin_(a) - toMin_(b); }).join(','),
      standby: isOn_(p.standby) ? 'ON' : 'OFF',
      pin: pin,
      approved: true,
      activeCount: 0,
      createdAt: nowIso_(),
      login: login,
      kakaoId: p.kakaoId || '',
      availabilityJson: JSON.stringify(av),
      place: p.place || '',
      note: p.note || '',
      updatedAt: nowIso_()
    };
    append_('Teachers', row);
    var v = teacherView_(row);
    v.pin = pin;
    return { ok: true, teacher: v };
  } finally {
    try { lock.releaseLock(); } catch (err) {}
  }
}

function adminUpdateTeacher_(p) {
  if (!checkAdmin_(p)) return { ok: false, error: 'admin_pin' };
  var id = String(p.teacherId || '');
  if (!id) return { ok: false, error: 'teacherId required' };
  var patch = {};
  if (p.name !== undefined && String(p.name).trim()) patch.name = String(p.name).trim();
  if (p.email !== undefined) patch.email = String(p.email);
  if (p.type) patch.type = String(p.type);
  if (p.subjects !== undefined) patch.subjects = list_(p.subjects).join(',');
  if (p.approved !== undefined) patch.approved = isTrue_(p.approved);
  if (p.standby !== undefined) patch.standby = isOn_(p.standby) ? 'ON' : 'OFF';
  if (p.pin !== undefined) {
    if (!/^[0-9]{4}$/.test(String(p.pin))) return { ok: false, error: 'pin must be 4 digits' };
    patch.pin = String(p.pin);
  }
  if (p.login !== undefined && String(p.login).trim()) {
    var login = String(p.login).trim().toLowerCase();
    var rows = readRows_('Teachers');
    var dup = rows.filter(function (t) { return t.teacherId !== id && String(t.login || '').toLowerCase() === login; });
    if (dup.length) return { ok: false, error: 'login already used' };
    patch.login = login;
  }
  if (p.kakaoId !== undefined) patch.kakaoId = String(p.kakaoId);
  if (p.place !== undefined) patch.place = String(p.place);
  if (p.note !== undefined) patch.note = String(p.note);
  if (p.availability && typeof p.availability === 'object') {
    var av = {};
    var allSlots = {};
    Object.keys(p.availability).forEach(function (wd) {
      var slots = (p.availability[wd] || []).map(String).filter(Boolean);
      if (slots.length) { av[String(wd)] = slots; slots.forEach(function (s) { allSlots[s] = 1; }); }
    });
    patch.availabilityJson = JSON.stringify(av);
    patch.availableDays = Object.keys(av).map(Number).sort(function (a, b) { return a - b; }).join(',');
    patch.availableSlots = Object.keys(allSlots).sort(function (a, b) { return toMin_(a) - toMin_(b); }).join(',');
  }
  var saved = updateById_('Teachers', 'teacherId', id, patch);
  if (!saved) return { ok: false, error: 'teacher not found' };
  return { ok: true, teacher: teacherView_(saved) };
}

/* 관리자가 매칭 강사를 직접 바꾸거나(teacherId), 배정을 비웁니다(teacherId 없음). */
function adminAssign_(p) {
  if (!checkAdmin_(p)) return { ok: false, error: 'admin_pin' };
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var kind = String(p.kind || 'booking');
    var id = String(p.id || '');
    var sheetName = kind === 'leveltest' ? 'LevelTests' : 'Bookings';
    var key = kind === 'leveltest' ? 'testId' : 'bookingId';
    var rows = readRows_(sheetName);
    var target = null;
    rows.forEach(function (r) { if (String(r[key]) === id) target = r; });
    if (!target) return { ok: false, error: 'not found' };

    var teacherId = String(p.teacherId || '');
    var patch = {};
    if (!teacherId) {
      patch.matchedTeacherId = '';
      patch.matchedTeacherName = '';
      patch.status = 'waiting';
      if (kind !== 'leveltest') { patch.roomName = ''; patch.roomSecret = ''; }
    } else {
      var teacher = null;
      readRows_('Teachers').forEach(function (t) { if (String(t.teacherId) === teacherId) teacher = t; });
      if (!teacher) return { ok: false, error: 'teacher not found' };
      patch.matchedTeacherId = teacher.teacherId;
      patch.matchedTeacherName = teacher.name;
      patch.status = 'confirmed';
      patch.matchedAt = nowIso_();
      if (kind !== 'leveltest') {
        var secret = rand_(6);
        patch.roomSecret = secret;
        patch.roomName = roomNameFor_(id, teacher.teacherId, secret);
      }
    }
    updateById_(sheetName, key, id, patch);
    refreshCounts_();
    var saved = null;
    readRows_(sheetName).forEach(function (r) { if (String(r[key]) === id) saved = r; });
    return {
      ok: true,
      booking: kind === 'leveltest' ? null : (saved ? publicBooking_(saved) : null),
      levelTest: kind === 'leveltest' ? (saved ? publicTest_(saved) : null) : null
    };
  } finally {
    try { lock.releaseLock(); } catch (err) {}
  }
}

function adminDelete_(p) {
  if (!checkAdmin_(p)) return { ok: false, error: 'admin_pin' };
  var kind = String(p.kind || 'booking');
  var id = String(p.id || '');
  var sheetName = kind === 'leveltest' ? 'LevelTests' : (kind === 'teacher' ? 'Teachers' : 'Bookings');
  var key = kind === 'leveltest' ? 'testId' : (kind === 'teacher' ? 'teacherId' : 'bookingId');
  var removed = deleteById_(sheetName, key, id);
  refreshCounts_();
  return { ok: removed, removed: removed };
}

/* ------------------------------------------------------------------ */
/* 처음 한 번 실행해도 되는 초기 설정 (편집기에서 Run)                */
/* ------------------------------------------------------------------ */
function setup() {
  var ss = getDb_();
  var info = ss.getSheetByName('안내');
  if (!info) info = ss.insertSheet('안내');
  info.getRange(1, 1, 11, 2).setValues([
    ['샤온잉글리쉬 실시간 운영 DB', ''],
    ['만든 날', nowIso_()],
    ['Teachers', '정식 강사 명부 — 관리자 화면에서 등재한 강사와 초대코드로 직접 등록한 강사(approved=TRUE)'],
    ['Bookings', '학생 수강 신청과 자동 매칭 결과 (status: matched 자동배정 / confirmed 관리자 확정 / waiting 매칭 대기 / cancelled)'],
    ['LevelTests', '무료 레벨테스트 신청과 자동 매칭 결과'],
    ['매칭 규칙', 'approved=TRUE + standby=ON + 강사유형 일치 + 분야 일치 + 희망 1·2·3순위 중 가능 시간 + 그 시간에 미배정 → 배정 건수(activeCount)가 가장 적은 강사'],
    ['초대코드', inviteCode_() + ' — 지인 강사가 스스로 등록할 때 쓰는 코드(관리자 화면에서 변경)'],
    ['시간 기준', '모든 수업·대기 시간은 한국 시간(KST, UTC+9) 기준입니다.'],
    ['웹앱', '배포 > 웹앱 > 실행 계정: 나 / 액세스: 모든 사용자'],
    ['관리자 비밀번호', ADMIN_PIN],
    ['버전', VERSION]
  ]);
  return 'ok: ' + ss.getUrl();
}

  var q = (e && e.parameter) || {};
  var payload = {};
  if (q.p) { try { payload = JSON.parse(q.p) || {}; } catch (err) { payload = {}; } }
  return route_(q.action || 'ping', payload, q.callback || '');
}
