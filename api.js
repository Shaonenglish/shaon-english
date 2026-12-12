/* 샤온잉글리쉬 실시간 운영 DB — API 본문 (Apps Script가 불러와 실행합니다)
   원본: backend/Code.gs · 배포: https://shaonenglish.github.io/shaon-english/backend/api.js */
function (e) {
  /* GET(JSONP) 과 POST(text/plain 본문) 둘 다 받습니다.
     파일(base64)처럼 큰 자료는 URL 길이 제한 때문에 POST 로 보냅니다.
     중요: POST 본문은 여기서 읽어 두기만 하고, 아래 var 선언이 모두 끝난
     맨 끝에서 처리합니다. (여기서 바로 return 하면 BOOK_CATALOG·ADMIN_PIN
     같은 값이 아직 undefined 입니다.) */
  var __postBody = null;
  if (e && e.postData && e.postData.contents) {
    var __raw = String(e.postData.contents);
    var __parsed = {};
    try { __parsed = JSON.parse(__raw) || {}; } catch (err) { __parsed = {}; }
    __postBody = __parsed;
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
var VERSION = '2026-12-13-live-9';
/* 무료 레벨테스트 신청 알림 메일 받는 곳 — 대표님 지시(2026-12-12) */
var LEVELTEST_NOTIFY_TO = '4tutors2@gmail.com';
var SITE_URL = 'https://shaonenglish.github.io/shaon-english/';
var BRAND = { ko: '샤온잉글리쉬', en: 'ShaOn English', email: '4tutors@kakao.com' };
/* 와우파닉스 종이책 — 쿠팡 판매 링크 (config.js 의 bookstore.coupang 과 같은 주소)
   · 수강생 메일(학습자료·수업 리뷰) 끝에 구매 안내를 붙입니다.
   · 주소가 바뀌면 config.js 와 이 값을 함께 고쳐 주세요. */
var PHONICS_COUPANG = {
  all: 'https://www.coupang.com/vp/products/16504361161',
  set: 'https://www.coupang.com/vp/products/16504383280',
  v5: 'https://www.coupang.com/vp/products/16504458373'
};

var SHEETS = {
  Teachers: [
    'teacherId', 'name', 'email', 'type', 'subjects', 'availableDays', 'availableSlots',
    'standby', 'pin', 'approved', 'activeCount', 'createdAt',
    'login', 'kakaoId', 'availabilityJson', 'place', 'note', 'updatedAt', 'phone',
    /* 첫화면 Best Teacher 카드 — 사진(작게 압축한 data URL 또는 주소) · 강점 · 노출 여부
       appeal — 자기어필(여러 줄). 강사가 직접 쓴 소개로 첫화면 상세창에 그대로 나옵니다. */
    'photo', 'strengths', 'featuredOnHome', 'appeal'
  ],
  Bookings: [
    'bookingId', 'studentName', 'studentContact', 'studentPin', 'program', 'duration', 'days', 'time',
    'teacherType', 'matchedTeacherId', 'matchedTeacherName', 'roomName', 'roomSecret', 'status', 'createdAt',
    'subject', 'studentAge', 'prefs', 'weekly', 'months', 'price', 'matchedAt', 'note', 'updatedAt'
  ],
  LevelTests: [
    'testId', 'name', 'contact', 'preferredTime', 'program', 'matchedTeacherId', 'matchedTeacherName',
    'status', 'createdAt',
    'studentPin', 'teacherType', 'prefs', 'matchedAt', 'note', 'updatedAt',
    /* 첫화면 Best Teacher 카드에서 신청한 경우 — 어느 선생님을 골랐는지 함께 남깁니다. */
    'requestedTeacherId', 'requestedTeacherName'
  ],
  Files: [
    'fileId', 'studentContact', 'enrollmentId', 'name', 'mime', 'size', 'url', 'note', 'uploadedBy', 'createdAt', 'driveId',
    'kind', 'bookId', 'emailSentAt', 'emailTo'
  ],
  Comments: [
    'commentId', 'teacherId', 'teacherName', 'studentName', 'studentContact', 'enrollmentId', 'bookingId',
    'date', 'week', 'line1', 'line2', 'createdAt'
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
    case 'setTeacherProfile': return setTeacherProfile_(p);
    case 'changeTeacherPin': return changeTeacherPin_(p);
    /* --- 공용: 첫화면 Best Teacher (민감 정보 없이 사진·강점·가능 시간만) --- */
    case 'publicTeachers': return publicTeachers_(p);

    /* --- 학습자료 (파일) --- */
    case 'studentFiles': return studentFiles_(p);
    case 'uploadStudentFile': return uploadStudentFile_(p);
    case 'deleteStudentFile': return deleteStudentFile_(p);
    case 'assignBook': return uploadStudentFile_(p);

    /* --- 수업용 교재 (강사 전용 열람) --- */
    case 'bookCatalog': return bookCatalog_(p);
    case 'getBookPdf': return getBookPdf_(p);

    /* --- 수업 리뷰 · 다음 수업 안내 메일 --- */
    case 'sendLessonReview': return sendLessonReview_(p);

    /* --- 주별 2줄 코멘트 · 한 달 코멘트 --- */
    case 'saveLessonComment': return saveLessonComment_(p);
    case 'monthComments': return monthComments_(p);

    /* --- 권한 예열 (__warmup_ 이 부르는 자리) --- */
    case 'warmup': return warmup_(p);

    /* --- 관리자 --- */
    case 'adminState': return adminState_(p);
    case 'adminTestNotify': return adminTestNotify_(p);
    case 'adminRegisterTeacher': return adminRegisterTeacher_(p);
    case 'adminSetInviteCode': return adminSetInviteCode_(p);
    case 'adminGetInviteCode': return adminGetInviteCode_(p);
    case 'adminUpdateTeacher': return adminUpdateTeacher_(p);
    case 'adminSetFeatured': return adminSetFeatured_(p);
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

/* PIN 은 '0225' 처럼 0 으로 시작할 수 있습니다. 셀 서식을 텍스트(@)로 잡아 두지 않으면
   시트가 숫자 225 로 바꿔 저장해 로그인이 막힙니다. rowIndex 를 주면 그 행의 PIN 칸만,
   주지 않으면 PIN 열 전체를 텍스트로 바꿉니다. */
function pinColumn_(sh) {
  var head = headerOf_(sh);
  for (var i = 0; i < head.length; i++) { if (String(head[i]).trim() === 'pin') return i + 1; }
  return 0;
}
function pinCellAsText_(sh, rowIndex) {
  var col = pinColumn_(sh);
  if (!col) return;
  try {
    if (rowIndex && rowIndex > 1) sh.getRange(rowIndex, col).setNumberFormat('@');
    else sh.getRange(2, col, Math.max(sh.getMaxRows() - 1, 1), 1).setNumberFormat('@');
  } catch (err) { /* 서식 지정이 막혀도 저장 자체는 계속합니다 */ }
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
  /* PIN 칸은 텍스트 서식으로 먼저 잡아 둡니다 — appendRow 는 사용자가 입력한 것처럼
     해석해서 '0225' 를 숫자 225 로 바꿔 저장하기 때문입니다. */
  if (obj && obj.pin !== undefined) pinCellAsText_(sh, sh.getLastRow() + 1);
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
  /* PIN 을 함께 저장할 때는 그 칸을 텍스트(@)로 먼저 바꿉니다 — 앞자리 0 보존. */
  if (patch && patch.pin !== undefined) pinCellAsText_(sh, hit._row);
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

/* 첫화면 카드에서 '이미 예약된 시간'을 빼고 보여 주기 위한 목록 — 요일·시작·수업시간. */
function busyList_(teacherId) {
  var out = [];
  readRows_('Bookings').forEach(function (b) {
    if (String(b.matchedTeacherId) !== String(teacherId)) return;
    if (!ACTIVE_STATUS[String(b.status)]) return;
    var mins = Number(b.duration || 30);
    list_(b.days).forEach(function (d) {
      if (!hasDay_(d)) return;
      out.push({ weekday: Number(d), time: String(b.time), minutes: mins });
    });
  });
  return out;
}

/* 자기어필 — 강사가 쓴 여러 줄 소개. 시트 한 칸에 넉넉히 들어가도록 길이만 막습니다. */
var APPEAL_LIMIT = 1200;
function appealOf_(v) { return String(v == null ? '' : v).slice(0, APPEAL_LIMIT); }

/* 첫화면 노출 여부 — 관리자가 끈 강사(FALSE)는 빼고, 따로 정하지 않았으면 정식 등재 강사를 보여 줍니다.
   (대표님 지시: 테스트 계정 clara 도 함께 노출합니다. 끄고 싶으면 관리자 화면 토글로 FALSE.) */
function featuredFlag_(t) {
  var raw = t && t.featuredOnHome;
  var s = String(raw == null ? '' : raw).trim().toUpperCase();
  if (s === 'TRUE' || s === 'ON' || s === 'Y' || s === 'YES' || s === '1') return true;
  if (s === 'FALSE' || s === 'OFF' || s === 'N' || s === 'NO' || s === '0') return false;
  return isTrue_(t && t.approved);
}

function findTeacherById_(id) {
  var rows = readRows_('Teachers');
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].teacherId) === String(id)) return rows[i];
  }
  return null;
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

/* ------------------------------------------------------------------ */
/* 첫화면 Best Teacher — 공용 조회                                       */
/*   · 로그인·PIN·연락처·이메일은 절대 내보내지 않습니다.                */
/*   · 사진 · 강점 · 가능 요일/시간 · 이미 예약된 시간만 돌려줍니다.       */
/* ------------------------------------------------------------------ */
function publicTeachers_() {
  var rows = readRows_('Teachers');
  var out = [];
  rows.forEach(function (t) {
    if (!isTrue_(t.approved)) return;
    if (!featuredFlag_(t)) return;
    var av = availabilityOf_(t);
    out.push({
      teacherId: t.teacherId,
      name: t.name,
      type: t.type,
      subjects: list_(t.subjects),
      strengths: String(t.strengths || ''),
      appeal: String(t.appeal || ''),
      photo: String(t.photo || ''),
      place: String(t.place || ''),
      availability: av,
      days: Object.keys(av).map(Number).sort(function (a, b) { return a - b; }),
      busy: busyList_(t.teacherId),
      featuredOnHome: featuredFlag_(t),
      activeCount: Number(t.activeCount) || 0
    });
  });
  out.sort(function (a, b) {
    var ca = Number(a.activeCount) || 0, cb = Number(b.activeCount) || 0;
    if (ca !== cb) return ca - cb;
    return String(a.teacherId) < String(b.teacherId) ? -1 : 1;
  });
  return { ok: true, teachers: out };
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
  /* 사이트는 배열을 그대로 보냅니다(JSONP·POST 모두). 예전에는 시트에 적힌 문자열만
     받아서, 배열로 온 1·2·3순위가 빈 값이 되던 문제가 있었습니다(2026-12-12 수정). */
  if (Object.prototype.toString.call(v) === '[object Array]') return v;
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

/* ------------------------------------------------------------------ */
/* 무료 레벨테스트 신청 알림 메일                                      */
/*   · 새 신청이 저장되면 대표님(LEVELTEST_NOTIFY_TO)께 바로 보냅니다. */
/*   · MailApp 을 씁니다 — 대표님이 script.google.com 에서 __warmup_ 을 */
/*     한 번 실행해 메일 권한을 승인하면 그때부터 실제로 나갑니다.      */
/*   · 이 함수는 절대 throw 하지 않습니다(신청 저장을 막지 않기 위해). */
/* ------------------------------------------------------------------ */
var PROGRAM_NAMES_ = {
  'conv': '일상회화', 'reading': '독해', 'grammar': '문법', 'phonics': '파닉스',
  'ko-hangul': '한국어 · 한글 기초', 'ko-conv': '한국어 · 회화', 'ko-grammar': '한국어 · 문법·읽기', 'etc': '기타'
};
var TEACHER_TYPE_NAMES_ = { ph: '필리핀 현지 원어민', kr: '국내 거주 원어민' };

function levelTestMail_(row, prefs, opt) {
  var o = opt || {};
  var programName = String(o.programName || '') || (PROGRAM_NAMES_[String(row.program || '')] || String(row.program || ''));
  var isPhonics = String(row.program || '') === 'phonics' || programName.indexOf('파닉스') >= 0;
  var teacherName = String(o.requestedName || row.requestedTeacherName || row.matchedTeacherName || '');
  var when = (prefs || []).map(function (p, i) {
    if (!p || !hasDay_(p.weekday) || !p.time) return '';
    return (i + 1) + '순위 ' + dayLabel_(p.weekday) + ' ' + String(p.time);
  }).filter(function (x) { return !!x; }).join(' · ');
  var email = String(o.email || '');
  var typeName = TEACHER_TYPE_NAMES_[String(row.teacherType || '')] || String(row.teacherType || '');
  var statusText = (String(row.status) === 'matched')
    ? ('자동 배정 — ' + String(row.matchedTeacherName || ''))
    : '매칭 대기 (관리자 페이지에서 배정)';
  var timeText = Utilities.formatDate(new Date(String(row.createdAt || nowIso_())), 'Asia/Seoul', 'yyyy-MM-dd HH:mm');
  var rows = [
    ['이름', String(row.name || '')],
    ['연락처', String(row.contact || '')],
    ['이메일', email || '(없음)'],
    ['희망 분야', programName],
    ['희망 강사', teacherName ? (teacherName + (typeName ? ' (' + typeName + ')' : '')) : '(자동 배정)'],
    ['희망 시간', when || '(미정)'],
    ['메모', String(row.note || '') || '(없음)'],
    ['접수 시각', timeText + ' (KST)'],
    ['상태', statusText]
  ];
  var subject = '[' + BRAND.ko + '] 무료 레벨테스트 신청 — ' + String(row.name || '') + ' · ' + programName;
  var text = subject + '\n\n' + rows.map(function (r) { return '· ' + r[0] + ': ' + r[1]; }).join('\n') +
    '\n\n관리자 페이지 → 🎓 레벨테스트에서 확인하고 시간을 확정해 주세요.\n' + SITE_URL;
  var bodyHtml = '<p style="margin:0 0 12px">샤온잉글리쉬에 <b>새 무료 레벨테스트 신청</b>이 들어왔습니다.</p>' +
    '<table style="width:100%;border-collapse:collapse;font-size:14px">' +
    rows.map(function (r) {
      return '<tr><th style="text-align:left;padding:7px 10px 7px 0;color:#7a859c;font-weight:700;white-space:nowrap;vertical-align:top;border-bottom:1px solid #eef2f8">' +
        esc_(r[0]) + '</th><td style="padding:7px 0;color:#1c2740;border-bottom:1px solid #eef2f8">' +
        esc_(r[1]).split('\n').join('<br />') + '</td></tr>';
    }).join('') + '</table>' +
    '<p style="margin:16px 0 0;color:#41506b">관리자 페이지 → <b>🎓 레벨테스트</b>에서 확인하고 1·2·3순위 중 시간을 확정해 주세요.</p>';
  /* 파닉스 신청이면 대표님이 학생에게 바로 보낼 수 있는 교재 링크를 함께 넣습니다. */
  if (isPhonics) {
    bodyHtml += '<div style="margin:16px 0 0;background:#fff8e8;border:1px solid #f0dfb6;border-radius:12px;padding:14px 16px">' +
      '<div style="font-size:12px;font-weight:800;color:#8a6410;letter-spacing:.08em;margin-bottom:6px">파닉스 수업 — 학생에게 보낼 교재 링크</div>' +
      '<p style="margin:0 0 6px;color:#41506b">파닉스 단계 수업은 『와우파닉스』 1~5권으로 진행합니다. 강사는 <b>강사 포털 → 📚 수업용 교재</b>에서 무료로 열람하고, 학생에게는 아래 종이책 링크를 보내 주세요.</p>' +
      '<p style="margin:0;font-size:13px;line-height:1.8">· 1~5권(권 선택): ' + PHONICS_COUPANG.all + '<br />· 1~4권 전권 세트: ' + PHONICS_COUPANG.set + '<br />· 5권 속성 파닉스: ' + PHONICS_COUPANG.v5 + '</p></div>';
    text += '\n\n[파닉스 교재 링크]\n· 1~5권: ' + PHONICS_COUPANG.all + '\n· 1~4권 세트: ' + PHONICS_COUPANG.set + '\n· 5권: ' + PHONICS_COUPANG.v5;
  }
  /* GmailApp 이 이 프로젝트에서 이미 승인돼 있습니다(gmail: ok). MailApp 은
     script.send_mail 권한이 없어 실패할 수 있으므로 GmailApp 을 먼저 쓰고,
     안 되면 MailApp 으로 한 번 더 시도합니다(2026-12-12 실측). */
  var mailOpts = {
    htmlBody: mailShell_(subject, bodyHtml, '관리자 페이지 열기'),
    name: BRAND.ko, replyTo: BRAND.email
  };
  var firstErr = null;
  try {
    GmailApp.sendEmail(LEVELTEST_NOTIFY_TO, subject, text, mailOpts);
    return { sent: true, to: LEVELTEST_NOTIFY_TO, via: 'GmailApp' };
  } catch (err1) {
    firstErr = String((err1 && err1.message) || err1);
  }
  try {
    MailApp.sendEmail(LEVELTEST_NOTIFY_TO, subject, text, mailOpts);
    return { sent: true, to: LEVELTEST_NOTIFY_TO, via: 'MailApp' };
  } catch (err2) {
    return { sent: false, reason: 'mail', error: String((err2 && err2.message) || err2), gmailError: firstErr };
  }
}

/* 관리자 — 알림 메일이 실제로 나가는지 시험 발송합니다. */
function adminTestNotify_(p) {
  if (!checkAdmin_(p)) return { ok: false, error: 'admin_pin' };
  var sample = {
    testId: 'LT-TEST', name: '알림 메일 시험', contact: '010-0000-0000',
    program: 'ko-hangul', teacherType: 'kr', status: 'waiting',
    createdAt: nowIso_(), note: '대표님이 관리자 화면에서 보낸 시험 메일입니다.'
  };
  var res = levelTestMail_(sample, [{ weekday: 1, time: '10:00' }, { weekday: 6, time: '18:00' }], {
    programName: '한국어 · 한글 기초', requestedName: '클라라', email: 'test@example.com'
  });
  res.ok = !!res.sent;
  return res;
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
    /* 첫화면 Best Teacher 카드에서 신청했으면 그 선생님으로 접수합니다(자동 매칭보다 우선). */
    var requested = null;
    if (p.teacherId) {
      var rt = findTeacherById_(p.teacherId);
      if (rt && isTrue_(rt.approved)) requested = rt;
    }
    var match = requested ? { teacher: requested, pref: (prefs[0] || {}) } : matchTeacher_(p.teacherType, p.program, prefs, minutes, p.subjects);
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
      updatedAt: nowIso_(),
      requestedTeacherId: requested ? String(requested.teacherId) : '',
      requestedTeacherName: requested ? String(requested.name || '') : ''
    };
    append_('LevelTests', row);

    /* 새 레벨테스트 신청 → 대표님 메일로 즉시 알림.
       메일이 실패해도 신청 저장(위 append_)은 그대로 둡니다 — 알림은 덤입니다. */
    var notify;
    try {
      notify = levelTestMail_(row, prefs, {
        programName: p.programName || '',
        requestedName: requested ? requested.name : String(p.requestedTeacherName || ''),
        email: String(p.email || p.studentEmail || ''),
        lang: String(p.lang || '')
      });
    } catch (err) {
      notify = { sent: false, reason: 'error', error: String((err && err.message) || err) };
    }
    refreshCounts_();

    var saved = publicTest_(row);
    saved.prefRank = pref.rank || '';
    saved.waiting = !teacher;
    return {
      ok: true,
      levelTest: saved,
      matched: !!teacher,
      notify: notify,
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
    photo: String(t.photo || ''),
    strengths: String(t.strengths || ''),
    appeal: String(t.appeal || ''),
    featuredOnHome: featuredFlag_(t),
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

/* 강사가 자기 프로필(사진·강점)을 저장합니다. 첫화면 Best Teacher 카드에 그대로 나옵니다.
   · 사진은 브라우저에서 줄여서 보낸 작은 data URL(또는 주소)입니다. 시트 한 칸 한도(50,000자)를 넘지 않게 막습니다. */
var PHOTO_LIMIT = 48000;
function setTeacherProfile_(p) {
  var t = findTeacherByLogin_(p.login, p.pin);
  if (!t) return { ok: false, error: 'login_or_pin' };
  if (!isTrue_(t.approved)) return { ok: false, error: 'not_approved' };
  var patch = { updatedAt: nowIso_() };
  if (p.photo !== undefined) {
    var photo = String(p.photo || '').trim();
    if (photo.length > PHOTO_LIMIT) return { ok: false, error: 'photo_too_large', message: '사진이 너무 큽니다. 더 작은 사진으로 올려 주세요.' };
    patch.photo = photo;
  }
  if (p.strengths !== undefined) patch.strengths = String(p.strengths || '').slice(0, 160);
  if (p.appeal !== undefined) patch.appeal = appealOf_(p.appeal);
  /* 메신저 ID — 카카오톡과 LINE 을 한 칸에 함께 적을 수 있습니다(예: Kakao: myid / LINE: myline). */
  if (p.kakaoId !== undefined) patch.kakaoId = String(p.kakaoId || '').slice(0, 60);
  if (p.phone !== undefined) patch.phone = String(p.phone || '').slice(0, 30);
  if (p.place !== undefined) patch.place = String(p.place || '').slice(0, 60);
  if (p.name !== undefined && String(p.name).trim()) patch.name = String(p.name).trim().slice(0, 40);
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
  var saved = updateById_('Teachers', 'teacherId', t.teacherId, patch) || t;
  return { ok: true, teacher: teacherView_(saved) };
}

/* 강사가 스스로 PIN 을 바꿉니다 — 강사 ID + 지금 쓰는 PIN 이 맞아야 합니다.
   · 새 PIN 은 숫자 4자리. 앞자리 0('0225')이 사라지지 않도록 시트 PIN 칸을 텍스트로 먼저 잡습니다.
   · 관리자(원장님)가 모르는 사이에 바뀌지 않도록 현재 PIN 을 반드시 함께 받습니다. */
function changeTeacherPin_(p) {
  var t = findTeacherByLogin_(p.login, p.pin);
  if (!t) return { ok: false, error: 'login_or_pin', message: '강사 ID 또는 현재 PIN이 맞지 않습니다.' };
  if (!isTrue_(t.approved)) return { ok: false, error: 'not_approved', message: '아직 정식 등재가 완료되지 않은 강사입니다. 원장님께 등재를 요청해 주세요.' };
  var newPin = String(p.newPin === undefined || p.newPin === null ? '' : p.newPin).trim();
  if (!/^[0-9]{4}$/.test(newPin)) return { ok: false, error: 'pin_format', message: '새 PIN은 숫자 4자리입니다.' };
  if (newPin === String(t.pin === undefined || t.pin === null ? '' : t.pin).trim()) {
    return { ok: false, error: 'pin_same', message: '지금 쓰는 PIN과 다른 번호로 바꿔 주세요.' };
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var saved = updateById_('Teachers', 'teacherId', t.teacherId, { pin: newPin });
    if (!saved) return { ok: false, error: 'teacher not found' };
    return { ok: true, pinChanged: true, message: 'PIN을 바꿨습니다. 다음 로그인부터 새 PIN으로 들어오세요.' };
  } finally {
    try { lock.releaseLock(); } catch (err) {}
  }
}

/* 관리자가 강사별로 첫화면 노출을 켜고 끕니다. */
function adminSetFeatured_(p) {
  if (!checkAdmin_(p)) return { ok: false, error: 'admin_pin' };
  var id = String(p.teacherId || '');
  if (!id) return { ok: false, error: 'teacherId required' };
  var on = isTrue_(p.on) || isOn_(p.on) || String(p.on) === 'true';
  var saved = updateById_('Teachers', 'teacherId', id, { featuredOnHome: on ? 'TRUE' : 'FALSE', updatedAt: nowIso_() });
  if (!saved) return { ok: false, error: 'teacher not found' };
  var v = teacherView_(saved);
  v.featuredOnHome = on;
  return { ok: true, teacher: v };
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
    enrollmentId: r.enrollmentId,
    kind: r.kind || (r.bookId ? 'book' : (r.url ? 'link' : 'file')),
    bookId: r.bookId || '', emailSentAt: r.emailSentAt || '', emailTo: r.emailTo || ''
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

/* 강사·관리자 화면 — 파일·링크·교재 하나를 학생에게 올리기
   · p.bookId 가 있으면 대표님 교재(비공개 드라이브)를 배정합니다. (원본 링크는 내보내지 않음)
   · p.notify 가 켜져 있고 결제 확인된 학생이면 등록된 이메일로 안내 메일을 함께 보냅니다. */
function uploadStudentFile_(p) {
  var contact = digits_(p.studentContact);
  if (!contact) return { ok: false, error: 'studentContact required' };
  var bookId = String(p.bookId || '').trim();
  var book = bookId ? bookById_(bookId) : null;
  if (bookId && !book) return { ok: false, error: 'unknown book: ' + bookId };
  var name = String(book ? book.title : (p.name || 'material')).slice(0, 120);
  var note = String(p.note || '').slice(0, 200);
  var who = String(p.uploadedBy || '').slice(0, 40);
  var fileId = 'F' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyMMddHHmmss') + rand_(4);
  var row = null;

  if (book) {
    /* 교재 배정 — 학생은 사이트 ‘내 수업 → 학습자료’에서 화면으로만 열람합니다. */
    row = {
      fileId: fileId, studentContact: contact, enrollmentId: String(p.enrollmentId || ''),
      name: name, mime: 'application/pdf', size: 0, url: '', note: note, uploadedBy: who, createdAt: nowIso_(),
      kind: 'book', bookId: book.id
    };
  } else if (!p.dataUrl && p.url) {
    /* 링크만 올리는 경우 — 파일 저장 없이 주소만 남깁니다. */
    row = {
      fileId: fileId, studentContact: contact, enrollmentId: String(p.enrollmentId || ''),
      name: name, mime: '', size: 0, url: String(p.url), note: note, uploadedBy: who, createdAt: nowIso_(),
      kind: 'link'
    };
  } else {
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
      row = {
        fileId: fileId, studentContact: contact, enrollmentId: String(p.enrollmentId || ''),
        name: name, mime: mime, size: bytes.length,
        url: 'https://drive.google.com/uc?export=download&id=' + file.getId(),
        note: note, uploadedBy: who, createdAt: nowIso_(), driveId: file.getId(),
        kind: 'file'
      };
    } catch (err) {
      return { ok: false, error: String((err && err.message) || err) };
    }
  }
  append_('Files', row);
  var res = { ok: true, file: fileRow_(row) };

  /* 결제 확인된 학생에게만 안내 메일 — 미결제(pending)에게는 보내지 않습니다. */
  if (isTrue_(p.notify)) {
    if (!isTrue_(p.paid)) {
      res.email = { sent: false, reason: 'not_paid' };
    } else {
      res.email = sendMaterialMail_(p, row, book);
    }
  }
  return res;
}

/* 학습자료·교재 안내 메일 (화면 언어에 맞춰 국문 또는 영문) */
function sendMaterialMail_(p, row, book) {
  var to = String(p.studentEmail || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { sent: false, reason: 'no_email' };
  var ko = String(p.lang || '') !== 'en';
  var student = String(p.studentName || '').slice(0, 40);
  var material = row.name;
  var what = book ? (ko ? '수업 교재' : 'Class textbook') : (ko ? '학습자료' : 'Learning material');
  var note = row.note ? ('<p style="margin:8px 0 0;color:#41506b;font-size:14px">' + esc_(row.note) + '</p>') : '';
  /* 파닉스 교재 배정·자료 안내에는 종이책 구매 링크를 함께 보냅니다. */
  var wantCoupang = !!(p.includeCoupang || (book && book.series === 'phonics'));
  var subject = ko
    ? '[' + BRAND.ko + '] ' + student + ' 님 ' + what + '가 도착했습니다 — ' + material
    : '[' + BRAND.en + '] ' + what + ' for ' + student + ' — ' + material;
  var body = ko
    ? '<p style="margin:0 0 10px">' + esc_(student) + ' 님, 안녕하세요.</p>' +
      '<p style="margin:0 0 10px">샤온잉글리쉬에서 ' + what + ' <b>' + esc_(material) + '</b>을(를) 올렸습니다.</p>' + note +
      '<p style="margin:0 0 10px">아래 버튼으로 사이트에 들어가 <b>내 수업 → 학습자료</b>에서 바로 펼쳐 보세요.</p>' +
      '<p style="margin:0 0 4px;color:#7a859c;font-size:12.5px">· 다운로드·인쇄는 막혀 있으니 화면에서만 봐 주세요.</p>' +
      '<p style="margin:0;color:#7a859c;font-size:12.5px">· 문의: ' + BRAND.email + '</p>'
    : '<p style="margin:0 0 10px">Hello ' + esc_(student) + ',</p>' +
      '<p style="margin:0 0 10px">Your ' + what.toLowerCase() + ' <b>' + esc_(material) + '</b> is ready in ShaOn English.</p>' + note +
      '<p style="margin:0 0 10px">Open the site and go to <b>My Classroom → Materials</b> to read it.</p>' +
      '<p style="margin:0 0 4px;color:#7a859c;font-size:12.5px">· Downloading and printing are disabled — please read it on screen.</p>' +
      '<p style="margin:0;color:#7a859c;font-size:12.5px">· Contact: ' + BRAND.email + '</p>';
  if (wantCoupang && body.indexOf('coupang.com/vp/products/') < 0) body += coupangBlock_(ko);
  try {
    GmailApp.sendEmail(to, subject, subject + '\n' + SITE_URL, {
      htmlBody: mailShell_(subject, body, ko ? '학습자료 열기' : 'Open my materials'),
      name: BRAND.ko, replyTo: BRAND.email, bcc: BRAND.email
    });
    updateById_('Files', 'fileId', row.fileId, { emailSentAt: nowIso_(), emailTo: to });
    return { sent: true, to: to };
  } catch (err) {
    return { sent: false, reason: 'gmail', error: String((err && err.message) || err) };
  }
}

/* 파닉스 교재 구매 안내 블록 — 본문에 이미 링크가 있으면 두 번 붙이지 않습니다. */
function coupangBlock_(ko) {
  if (!PHONICS_COUPANG.all) return '';
  var rows = [];
  if (PHONICS_COUPANG.all) rows.push([ko ? '와우파닉스 1~5권 (권 선택)' : 'Wow! Phonics 1–5 (choose a level)', PHONICS_COUPANG.all]);
  if (PHONICS_COUPANG.set) rows.push([ko ? '와우파닉스 1~4권 전권 세트' : 'Wow! Phonics 1–4 full set', PHONICS_COUPANG.set]);
  if (PHONICS_COUPANG.v5) rows.push([ko ? '와우파닉스 5권 속성 파닉스' : 'Wow! Phonics 5 · Speed Phonics', PHONICS_COUPANG.v5]);
  var lis = rows.map(function (r) {
    return '<li style="margin:5px 0"><a href="' + r[1] + '" style="color:#1d4f91;font-weight:700">' + esc_(r[0]) + '</a>' +
      '<br /><span style="color:#7a859c;font-size:12px">' + r[1] + '</span></li>';
  }).join('');
  return '<div style="margin:16px 0 0;background:#fff8e8;border:1px solid #f0dfb6;border-radius:12px;padding:14px 16px">' +
    '<div style="font-size:12px;font-weight:800;color:#8a6410;letter-spacing:.08em;margin-bottom:6px">' + (ko ? '교재 구매 · 쿠팡' : 'BUY THE BOOKS · COUPANG') + '</div>' +
    '<ul style="margin:0;padding-left:18px">' + lis + '</ul>' +
    '<p style="margin:8px 0 0;color:#7a859c;font-size:12px">' + (ko ? '쿠팡에서 ‘와우파닉스’로 검색하셔도 됩니다.' : 'You can also search “와우파닉스” in Coupang.') + '</p></div>';
}

/* 공통 메일 틀 — 네이비·골드 */
function mailShell_(title, bodyHtml, btnText) {
  return '<div style="margin:0;padding:0;background:#eef2f9">' +
    '<div style="max-width:560px;margin:0 auto;padding:28px 18px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif">' +
    '<div style="background:#0f2547;border-radius:16px 16px 0 0;padding:22px 24px;color:#fff">' +
    '<div style="font-size:12px;letter-spacing:.18em;color:#d9b566;font-weight:700">SHAON ENGLISH</div>' +
    '<div style="font-size:19px;font-weight:800;margin-top:6px">' + esc_(title) + '</div></div>' +
    '<div style="background:#fff;padding:24px;border-radius:0 0 16px 16px;color:#1c2740;font-size:15px;line-height:1.7">' + bodyHtml +
    '<div style="margin:22px 0 4px"><a href="' + SITE_URL + '" style="display:inline-block;background:#ff5a3c;color:#fff;text-decoration:none;font-weight:800;padding:12px 20px;border-radius:10px">' + esc_(btnText) + ' →</a></div>' +
    '<div style="margin-top:18px;padding-top:14px;border-top:1px solid #e6ebf3;color:#7a859c;font-size:12px">' + BRAND.ko + ' · ' + BRAND.en + ' · ' + BRAND.email + '</div>' +
    '</div></div></div>';
}

function esc_(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* 링크가 없는 교재 배정 행은 학생 목록에서 bookId 로 찾습니다. */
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
/* 수업용 교재 — 강사 전용 화면 열람                                   */
/*   · 원본 PDF 11권은 공개 저장소에 두지 않고, 구글 드라이브의       */
/*     비공개 폴더 「샤온잉글리쉬 수업교재」에만 둡니다.               */
/*   · 파일은 잘게 나누어(base64 조각) 내려보내고, 사이트는 PDF.js 로  */
/*     화면에만 그립니다. 다운로드·인쇄·저장은 화면에서 막혀 있습니다. */
/* ------------------------------------------------------------------ */
var BOOKS_FOLDER = '샤온잉글리쉬 수업교재';
var BOOK_CHUNK = 3600000;   /* 3의 배수 — 조각을 이어 붙여도 base64 가 깨지지 않게
                                (2026-12-13: 720,000 → 3,600,000. 조각마다 드라이브 PDF 를 다시 읽어
                                 내려보내므로 조각을 키우면 교재가 훨씬 빨리 열립니다.) */

var BOOK_CATALOG = [
  { id: 'tb-wp1', series: 'phonics', vol: 1, title: '와우파닉스 1권 · 알파벳 음가', titleEn: 'Wow! Phonics 1 · Alphabet sounds', fileName: '와우파닉스-1권.pdf', pages: 78 },
  { id: 'tb-wp2', series: 'phonics', vol: 2, title: '와우파닉스 2권 · 단모음', titleEn: 'Wow! Phonics 2 · Short vowels', fileName: '와우파닉스-2권.pdf', pages: 78 },
  { id: 'tb-wp3', series: 'phonics', vol: 3, title: '와우파닉스 3권 · 장모음', titleEn: 'Wow! Phonics 3 · Long vowels', fileName: '와우파닉스-3권.pdf', pages: 84 },
  { id: 'tb-wp4', series: 'phonics', vol: 4, title: '와우파닉스 4권 · 이중자음', titleEn: 'Wow! Phonics 4 · Consonant blends', fileName: '와우파닉스-4권.pdf', pages: 84 },
  { id: 'tb-wp5', series: 'phonics', vol: 5, title: '와우파닉스 5권 · 속성 파닉스', titleEn: 'Wow! Phonics 5 · Speed phonics', fileName: '와우파닉스-5권.pdf', pages: 84 },
  { id: 'tb-ah1', series: 'hangeul', vol: 1, title: '안녕, 한글! 초급 1', titleEn: 'Annyeong, Hangeul! Beginner 1', fileName: '안녕한글-초급1.pdf', pages: 36 },
  { id: 'tb-ah2', series: 'hangeul', vol: 2, title: '안녕, 한글! 초급 2', titleEn: 'Annyeong, Hangeul! Beginner 2', fileName: '안녕한글-초급2.pdf', pages: 40 },
  { id: 'tb-ah3', series: 'hangeul', vol: 3, title: '안녕, 한글! 중급 1', titleEn: 'Annyeong, Hangeul! Intermediate 1', fileName: '안녕한글-중급1.pdf', pages: 24 },
  { id: 'tb-ah4', series: 'hangeul', vol: 4, title: '안녕, 한글! 중급 2', titleEn: 'Annyeong, Hangeul! Intermediate 2', fileName: '안녕한글-중급2.pdf', pages: 24 },
  { id: 'tb-ah5', series: 'hangeul', vol: 5, title: '안녕, 한글! 고급 1', titleEn: 'Annyeong, Hangeul! Advanced 1', fileName: '안녕한글-고급1.pdf', pages: 24 },
  { id: 'tb-ah6', series: 'hangeul', vol: 6, title: '안녕, 한글! 고급 2', titleEn: 'Annyeong, Hangeul! Advanced 2', fileName: '안녕한글-고급2.pdf', pages: 28 }
];

function bookById_(id) {
  var key = String(id || '');
  for (var i = 0; i < BOOK_CATALOG.length; i++) {
    if (BOOK_CATALOG[i].id === key) return BOOK_CATALOG[i];
  }
  return null;
}

function booksFolder_() {
  var it = DriveApp.getFoldersByName(BOOKS_FOLDER);
  if (it.hasNext()) return it.next();
  return DriveApp.createFolder(BOOKS_FOLDER);
}

function bookFile_(book) {
  if (!book) return null;
  var it = booksFolder_().getFilesByName(book.fileName);
  if (it.hasNext()) return it.next();
  return null;
}

/* 강사 확인 — 승인된 강사만 교재를 열 수 있습니다. */
function teacherAuth_(p) {
  var t = findTeacherByLogin_(p.login, p.pin);
  if (!t) return null;
  if (!isTrue_(t.approved)) return null;
  return t;
}

function bookCatalog_(p) {
  var t = teacherAuth_(p);
  if (!t) return { ok: false, error: 'teacher_login' };
  var list = BOOK_CATALOG.map(function (b) {
    var f = null;
    try { f = bookFile_(b); } catch (err) { f = null; }
    return {
      id: b.id, series: b.series, vol: b.vol, title: b.title, titleEn: b.titleEn,
      fileName: b.fileName, pages: b.pages,
      ready: !!f, size: f ? f.getSize() : 0
    };
  });
  return { ok: true, books: list, folder: BOOKS_FOLDER, teacher: t.name };
}

/* PDF 조각 내려주기 — 강사(로그인·PIN) 또는 교재를 배정받은 학생(이름·PIN) */
function getBookPdf_(p) {
  var book = bookById_(p.bookId);
  if (!book) return { ok: false, error: 'unknown book: ' + String(p.bookId || '') };

  var allowed = false, who = '';
  var t = teacherAuth_(p);
  if (t) { allowed = true; who = 'teacher'; }
  if (!allowed && p.studentName && p.studentPin) {
    var name = String(p.studentName).replace(/\s/g, '');
    var pin = digits_(p.studentPin);
    var contact = digits_(p.studentContact);
    var owns = readRows_('Files').some(function (r) {
      return String(r.bookId || '') === book.id && samePhone_(r.studentContact, contact);
    });
    var inBookings = readRows_('Bookings').some(function (b) {
      return String(b.studentName).replace(/\s/g, '') === name && String(b.studentPin) === pin &&
        samePhone_(b.studentContact, contact);
    });
    if (owns && inBookings) { allowed = true; who = 'student'; }
  }
  if (!allowed) return { ok: false, error: 'auth', message: '교재 열람 권한이 없습니다. 강사 로그인 또는 배정된 수강생으로 다시 들어와 주세요.' };

  var file = bookFile_(book);
  if (!file) return { ok: false, error: 'file_missing', message: '교재 파일이 아직 드라이브 폴더에 없습니다. (' + book.fileName + ')' };

  var offset = Math.max(0, Math.floor(Number(p.offset || 0)));
  var len = Math.floor(Math.min(Number(p.len || BOOK_CHUNK), BOOK_CHUNK) / 3) * 3;
  if (len < 3) len = BOOK_CHUNK;
  try {
    var bytes = file.getBlob().getBytes();
    var total = bytes.length;
    var part = bytes.slice(offset, Math.min(total, offset + len));
    return {
      ok: true, bookId: book.id, name: file.getName(), mime: 'application/pdf',
      total: total, offset: offset, length: part.length, who: who,
      base64: Utilities.base64Encode(part), done: (offset + part.length) >= total
    };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err) };
  }
}

/* ------------------------------------------------------------------ */
/* 수업 리뷰 + 다음 수업 안내 자동 메일                               */
/* ------------------------------------------------------------------ */
function sendLessonReview_(p) {
  var t = teacherAuth_(p);
  /* 관리자 화면에서 피드백을 쓸 때는 관리자 비밀번호로 발송합니다. */
  if (!t && checkAdmin_(p)) {
    t = { teacherId: 'admin', name: String(p.teacherName || '원장님'), approved: 'TRUE' };
  }
  if (!t) return { ok: false, error: 'teacher_login' };
  var to = String(p.studentEmail || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { ok: false, error: 'no_email' };
  var contact = digits_(p.studentContact);
  var student = String(p.studentName || '').slice(0, 40);
  if (contact) {
    var known = readRows_('Bookings').some(function (b) { return samePhone_(b.studentContact, contact); }) ||
      readRows_('Files').some(function (r) { return samePhone_(r.studentContact, contact); });
    if (!known) return { ok: false, error: 'unknown_student', message: '이 강사에게 배정된 수강생이 아닙니다.' };
  }
  var ko = String(p.lang || '') !== 'en';
  var dateText = String(p.date || '');
  var stars = Math.max(0, Math.min(5, Number(p.stars || 0)));
  var exprs = Array.isArray(p.expressions) ? p.expressions.slice(0, 5) : [];
  var summary = String(p.summary || '').slice(0, 800);
  var next = String(p.next || '').slice(0, 400);
  var teacherName = String((t.name || p.teacherName || '')).slice(0, 40);

  var exprHtml = exprs.filter(function (x) { return x && x.en; }).map(function (x) {
    return '<li style="margin:4px 0"><b>' + esc_(x.en) + '</b>' + (x.ko ? ' — ' + esc_(x.ko) : '') + '</li>';
  }).join('');
  var starsText = stars ? ('★'.repeat(stars) + '☆'.repeat(5 - stars)) : '';
  var subject = ko
    ? '[' + BRAND.ko + '] ' + student + ' 님 수업 리뷰 · 다음 수업 안내 (' + dateText + ')'
    : '[' + BRAND.en + '] Class review & next lesson for ' + student + ' (' + dateText + ')';

  var html = '';
  if (ko) {
    html =
      '<p style="margin:0 0 4px;color:#7a859c;font-size:12.5px">' + esc_(dateText) + ' 수업 · 담당 ' + esc_(teacherName) + '</p>' +
      (starsText ? '<p style="margin:6px 0 14px;color:#d9a021;font-size:17px;letter-spacing:2px">' + starsText + '</p>' : '') +
      '<div style="background:#f6f8fc;border-radius:12px;padding:16px 18px;margin:0 0 14px">' +
      '<div style="font-size:12px;font-weight:800;color:#0f2547;letter-spacing:.08em;margin-bottom:6px">오늘 수업은 이랬어요</div>' +
      '<div style="color:#1c2740">' + esc_(summary).split('\n').join('<br />') + '</div></div>' +
      (exprHtml ? '<div style="margin:0 0 14px"><div style="font-size:12px;font-weight:800;color:#0f2547;letter-spacing:.08em;margin-bottom:6px">오늘의 표현</div><ul style="margin:0;padding-left:18px">' + exprHtml + '</ul></div>' : '') +
      (next ? '<div style="background:#fff8e8;border:1px solid #f0dfb6;border-radius:12px;padding:14px 16px;margin:0 0 6px"><div style="font-size:12px;font-weight:800;color:#8a6410;letter-spacing:.08em;margin-bottom:4px">다음 수업 안내</div><div>' + esc_(next).split('\n').join('<br />') + '</div></div>' : '') +
      '<p style="margin:14px 0 0;color:#41506b">다음 시간에 봬요. 오늘도 수고하셨어요!</p>';
  } else {
    html =
      '<p style="margin:0 0 4px;color:#7a859c;font-size:12.5px">' + esc_(dateText) + ' class · ' + esc_(teacherName) + '</p>' +
      (starsText ? '<p style="margin:6px 0 14px;color:#d9a021;font-size:17px;letter-spacing:2px">' + starsText + '</p>' : '') +
      '<div style="background:#f6f8fc;border-radius:12px;padding:16px 18px;margin:0 0 14px">' +
      '<div style="font-size:12px;font-weight:800;color:#0f2547;letter-spacing:.08em;margin-bottom:6px">TODAY\u2019S CLASS</div>' +
      '<div style="color:#1c2740">' + esc_(summary).split('\n').join('<br />') + '</div></div>' +
      (exprHtml ? '<div style="margin:0 0 14px"><div style="font-size:12px;font-weight:800;color:#0f2547;letter-spacing:.08em;margin-bottom:6px">EXPRESSIONS</div><ul style="margin:0;padding-left:18px">' + exprHtml + '</ul></div>' : '') +
      (next ? '<div style="background:#fff8e8;border:1px solid #f0dfb6;border-radius:12px;padding:14px 16px;margin:0 0 6px"><div style="font-size:12px;font-weight:800;color:#8a6410;letter-spacing:.08em;margin-bottom:4px">NEXT LESSON</div><div>' + esc_(next).split('\n').join('<br />') + '</div></div>' : '') +
      '<p style="margin:14px 0 0;color:#41506b">See you in the next class — well done today!</p>';
  }
  if (p.includeCoupang && html.indexOf('coupang.com/vp/products/') < 0) html += coupangBlock_(ko);
  try {
    GmailApp.sendEmail(to, subject, subject + '\n' + SITE_URL, {
      htmlBody: mailShell_(subject, html, ko ? '내 수업 보기' : 'Open my classroom'),
      name: BRAND.ko, replyTo: BRAND.email, bcc: BRAND.email
    });
    return { ok: true, sent: true, to: to };
  } catch (err) {
    return { ok: false, error: 'gmail', message: String((err && err.message) || err) };
  }
}

/* ------------------------------------------------------------------ */
/* 주별 2줄 코멘트 — 관리자 ‘한 달 코멘트’ 로 모입니다               */
/* ------------------------------------------------------------------ */
function mondayOf_(iso) {
  var d = new Date(String(iso || nowIso_()).slice(0, 10) + 'T00:00:00+09:00');
  if (isNaN(d.getTime())) d = new Date();
  var wd = (d.getDay() + 6) % 7;   /* 월=0 */
  d.setDate(d.getDate() - wd);
  return Utilities.formatDate(d, 'Asia/Seoul', 'yyyy-MM-dd');
}

function saveLessonComment_(p) {
  var t = teacherAuth_(p);
  if (!t && checkAdmin_(p)) {
    t = { teacherId: 'admin', name: String(p.teacherName || '원장님'), approved: 'TRUE' };
  }
  if (!t) return { ok: false, error: 'teacher_login' };
  var line1 = String(p.line1 || '').slice(0, 200).trim();
  var line2 = String(p.line2 || '').slice(0, 200).trim();
  if (!line1 && !line2) return { ok: false, error: 'empty' };
  var date = String(p.date || '').slice(0, 10) || Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  var commentId = 'C' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyMMddHHmmss') + rand_(3);
  var row = {
    commentId: commentId, teacherId: t.teacherId, teacherName: t.name,
    studentName: String(p.studentName || '').slice(0, 40), studentContact: digits_(p.studentContact),
    enrollmentId: String(p.enrollmentId || ''), bookingId: String(p.bookingId || ''),
    date: date, week: mondayOf_(date), line1: line1, line2: line2, createdAt: nowIso_()
  };
  append_('Comments', row);
  return { ok: true, comment: row };
}

function monthComments_(p) {
  if (!checkAdmin_(p)) return { ok: false, error: 'admin_pin' };
  var month = String(p.month || Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM')).slice(0, 7);
  var rows = readRows_('Comments').filter(function (r) { return String(r.date).slice(0, 7) === month; });
  rows.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
  return { ok: true, month: month, comments: rows };
}

/* ------------------------------------------------------------------ */
/* 권한 예열 — 대표님이 __warmup_ 을 한 번 실행하면 이 자리가 돕니다. */
/*   · 시트를 만들고, 학습자료·교재 폴더를 확인하고, 지메일 권한을     */
/*     실제로 불러 봅니다(메일은 보내지 않음).                        */
/* ------------------------------------------------------------------ */
function warmup_(p) {
  var out = { ok: true, version: VERSION };
  try { out.db = getDb_().getId(); } catch (e1) { out.db = 'ERR ' + String(e1); }
  try { out.filesFolder = filesFolder_().getId(); } catch (e2) { out.filesFolder = 'ERR ' + String(e2); }
  try {
    var f = booksFolder_();
    out.booksFolder = f.getId();
    out.books = BOOK_CATALOG.map(function (b) { var x = bookFile_(b); return b.id + ':' + (x ? 'ok' : 'missing'); });
  } catch (e3) { out.booksFolder = 'ERR ' + String(e3); }
  try { out.gmail = GmailApp.getAliases().length >= 0 ? 'ok' : 'ok'; } catch (e4) { out.gmail = 'ERR ' + String(e4); }
  /* 무료 레벨테스트 알림 메일(MailApp) 권한이 열렸는지 — 오늘 남은 발송 한도로 확인합니다. */
  try { out.gmailSend = GmailApp.getAliases().length >= 0 ? 'ok' : 'ok'; } catch (e5) { out.gmailSend = 'ERR ' + String(e5); }
  try { out.mail = 'ok · 남은 발송 ' + MailApp.getRemainingDailyQuota() + '통'; } catch (e6) { out.mail = 'ERR ' + String(e6); }
  out.notifyTo = LEVELTEST_NOTIFY_TO;
  return out;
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
      kakaoId: String(p.kakaoId || '').slice(0, 60),
      phone: String(p.phone || '').slice(0, 30),
      availabilityJson: JSON.stringify(av),
      place: p.place || '',
      note: '초대코드로 직접 등록',
      updatedAt: nowIso_(),
      photo: String(p.photo || '').slice(0, PHOTO_LIMIT),
      strengths: String(p.strengths || '').slice(0, 160),
      appeal: appealOf_(p.appeal),
      featuredOnHome: 'TRUE'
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
    o.requestedTeacherId = l.requestedTeacherId || '';
    o.requestedTeacherName = l.requestedTeacherName || '';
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
      kakaoId: String(p.kakaoId || '').slice(0, 60),
      availabilityJson: JSON.stringify(av),
      place: p.place || '',
      note: p.note || '',
      updatedAt: nowIso_(),
      phone: String(p.phone || '').slice(0, 30),
      photo: String(p.photo || '').slice(0, PHOTO_LIMIT),
      strengths: String(p.strengths || '').slice(0, 160),
      appeal: appealOf_(p.appeal),
      featuredOnHome: 'TRUE'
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
  if (p.photo !== undefined) {
    var photo = String(p.photo || '').trim();
    if (photo.length > PHOTO_LIMIT) return { ok: false, error: 'photo too large' };
    patch.photo = photo;
  }
  if (p.strengths !== undefined) patch.strengths = String(p.strengths || '').slice(0, 160);
  if (p.appeal !== undefined) patch.appeal = appealOf_(p.appeal);
  if (p.featuredOnHome !== undefined) patch.featuredOnHome = featuredFlag_({ featuredOnHome: p.featuredOnHome, approved: true }) ? 'TRUE' : 'FALSE';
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
  /* POST 로 온 요청은 모든 선언이 끝난 지금 처리합니다. */
  if (__postBody) {
    var act = __postBody.action || q.action || 'ping';
    return route_(act, __postBody.p || {}, q.callback || '');
  }
  var payload = {};
  if (q.p) { try { payload = JSON.parse(q.p) || {}; } catch (err) { payload = {}; } }
  return route_(q.action || 'ping', payload, q.callback || '');
}
