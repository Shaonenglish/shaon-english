/* 샤온잉글리쉬 실시간 운영 DB — API 본문 (Apps Script가 불러와 실행합니다)
   원본: backend/Code.gs · 배포: https://shaonenglish.github.io/shaon-english/backend/api.js */
function (e) {
  /* 반복되는 HTML·문구 조각 — api.js 용량 한도(2026-12-28). */
  var S_F01_=' style="margin:', S_F02_='color:#7a859c;font-size:1', S_F03_=';border-radius:12px;padding:1', S_F04_=' 수업용 교재와 파닉스 수업가이드가 열립니다.', S_F05_=';font-weight:', S_F06_='border-bottom:1px solid #eef2f8', S_F07_='Wow! Phonics ', S_F08_='font-size:1', S_F09_=';line-height:1.', S_F10_='background:#', S_F11_=' style="color:#', S_F12_='Annyeong, Hangeul!', S_F13_='coupang.com/vp/products/', S_F14_='<div style="', S_F15_='0 0 12px">샤온잉글리쉬에 <b>새 ', S_F16_='강사 포털 → 📚 수업용 교재', S_F17_='color:#41506b', S_F18_=';color:#1c2740', S_F19_=' 레벨테스트 결과지', S_F20_=';letter-spacing:.08em;margin-bottom:', S_F21_=';border:1px solid #', S_F22_='무료 레벨테스트 신청';
  /* 반복되는 시트 이름·문구를 한 곳에 모읍니다 — api.js 용량 한도(2026-12-28). */
  var S_LT_='LevelTests', S_DIV_='<div style="', S_BK_='Bookings', S_TC_='Teachers', S_LVT_='leveltest', S_P_='<p style="', S_P12B_='<p'+S_F01_+'0 0 12px"><b>', S_INQ_='Inquiries', S_P10_='<p'+S_F01_+'0 0 10px">', S_NEM_='no_email', S_TNF_='teacher not found', S_BID_='bookingId', S_CMT_='Comments', S_ASIA_='Asia/Seoul', S_TIR_='teacherId required', S_NAP_='not_approved', S_TID_='teacherId', S_IID_='inquiryId', S_CAT_='createdAt', S_SCR_='studentContact required', S_TLG_='teacher_login', S_YY_='yyMMddHHmmss', S_DD_='</div></div>', S_LAU_='login already used', S_ADM_='4tutors2@gmail.com', S_SC_='studentContact', S_ER_='email_required', S_OA_='[object Array]', S_PA_='payoutAccount', S_NYT_='not_your_test', S_NR_='name required', S_STY_='"'+S_F11_+'1d4f91'+S_F05_+'700">', S_CS_='"'+S_F11_+'1d4f91">', S_EM1_='이메일을 입력해 주세요. 승인 안내·수업·리마인더 메일을 받을 주소입니다.', S_EM2_='이메일 주소 형식을 확인해 주세요.';
  /* GET(JSONP) 과 POST(text/plain 본문) 둘 다 받습니다.
     파일(base64)처럼 큰 자료는 URL 길이 제한 때문에 POST 로 보냅니다.
     중요: POST 본문은 여기서 읽어 두기만 하고, 아래 var 선언이 모두 끝난
     맨 끝에서 처리합니다. (여기서 바로 return 하면 BOOK_CATALOG 같은 값이
     아직 undefined 입니다.) */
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
/* 비밀값은 코드(공개 저장소)에 적지 않습니다 — Apps Script 속성(ScriptProperties)에만 둡니다.
     ADMIN_PIN   관리자 비밀번호 — 없으면 관리자 로그인이 되지 않습니다(대체값 없음).
     INVITE_CODE 지인 강사 초대코드 — 없으면 초대 등록이 되지 않습니다(대체값 없음).
   설정: Apps Script 편집기 > 프로젝트 설정 > 스크립트 속성에서 이름과 값을 넣습니다. */
var PROP_ADMIN_PIN = 'ADMIN_PIN';     // 관리자 비밀번호를 담는 속성 이름
var PROP_INVITE = 'INVITE_CODE';       // 지인 강사가 스스로 등록할 때 쓰는 초대코드
var ROOM_PREFIX = 'shaon';
/* 강사별 고정 수업방(2026-12-22) — config.js media.roomSecret 과 같은 값. app.js teacherRoomName 과 같은 계산입니다. */
var ROOM_SECRET = 'shaon-room-1900';
var ROOM_DOMAIN = 'https://jitsi.riot.im/';
/* 대표님이 직접 정한 강사 고정 방(2026-12-22): Teacher Gi 는 이미 안내한 방을 그대로 고정 방으로 씁니다. */
var FIXED_TEACHER_ROOMS_ = { 'T261212223537': 'shaon-222006-1gaf8ft' };
/* 이미 안내 메일이 나간 레벨테스트 4건은 그때 보낸 방 링크를 그대로 씁니다. */
var LEGACY_LT_ROOM_ = {
  'LT261216-004': 'shaon-216004-1gse8p4',
  'LT261221-005': 'shaon-221005-1urgo89',
  'LT261222-006': 'shaon-222006-1gaf8ft',
  'LT261222-007': 'shaon-222007-ynh6uw'
};
/* 무료 Jitsi 방에는 대기실이 없습니다 — 앞 수업과 겹치지 않게 정시 입장 안내. */
var OVL_KO_ = '앞 수업이 진행 중일 수 있으니 정시(또는 1~2분 전)에 입장해 주세요.';
var OVL_EN_ = 'Another class may be in session right before yours — please join right on time (or 1–2 minutes early).';
var VERSION = '2026-12-31-live-53';
/* 수강료 표 — config.js 의 teacherTypes.rate · termOptions · rules.monthlyWeeks 와 같은 값입니다.
   서버에서도 같은 금액을 계산합니다(클라이언트가 보낸 금액을 그대로 믿지 않음).
   config.js 의 단가·기간 할인을 고치면 이 표도 함께 고쳐 주세요. */
var RATE_TABLE_ = { ph: { 30: 8000, 50: 12000 }, kr: { 30: 13000, 50: 25000 } };
var TERM_DISCOUNT_ = { 1: 0, 3: 0.05, 6: 0.1 };
var MONTHLY_WEEKS_ = 4;
function priceOf_(weekly, months, minutes, teacherType) {
  var rate = ((RATE_TABLE_[String(teacherType || '')] || {})[Number(minutes)]) || 0;
  var w = Number(weekly) || 0, m = Number(months) || 0;
  if (!rate || !w || !m) return 0;
  return Math.round(rate * w * MONTHLY_WEEKS_ * m * (1 - (TERM_DISCOUNT_[m] || 0)) / 100) * 100;
}
/* 첫 달 일할 계산 (2026-12-19 대표님 지시 — 매월 1일 결제·갱신)
   시작일~그 달 말일의 실제 수업 날짜 수 × 회당 단가. 정규 1개월 수강료를 넘지 않게 합니다.
   app.js 의 prCalc 와 같은 규칙입니다. */
function prorate_(start, days, rate, monthly, weekly) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(start || '')), ds = list_(days).map(Number), n = 0;
  if (!m || !ds.length || !rate) return null;
  var y = Number(m[1]), mo = Number(m[2]), last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  for (var d = Number(m[3]); d <= last; d++) {
    if (ds.indexOf(new Date(Date.UTC(y, mo - 1, d)).getUTCDay()) >= 0) n++;
  }
  var wk = Number(weekly) || ds.length;
  if (ds.length < wk) n = n * wk;   /* 선택 요일 하나 + 주 n회 (app.js prCalc 와 같은 규칙) */
  /* 마지막 주(남은 수업 4회 이하) 시작 — 다음 달 1개월 수강료를 합산하는 선택지(①)의 기준. */
  return { count: n, amount: Math.min(n * rate, monthly), bundle: n > 0 && n <= 4 };
}
/* 무료 레벨테스트 신청 알림 메일 받는 곳 — 대표님 지시(2026-12-12) */
var LEVELTEST_NOTIFY_TO = S_ADM_;
/* 새 강사 등록(승인 대기) 알림·승인 안내 메일 — 대표님 지시(2026-12-13) */
var TEACHER_NOTIFY_TO = S_ADM_;
/* 두 알림 모두 카카오메일로도 함께 받습니다 — 2026-12-13 대표님("카톡메일이면 내가잘보는데") */
var NOTIFY_CC = '4tutors@kakao.com';
/* 샤온이 보내는 모든 메일 제목 말머리 — 메일함 자동 정리용(2026-12-13 대표님 지시) */
var MAIL_TAG = {
  reg: '[샤온 등록]',
  lt: '[샤온 레벨테스트]',
  pay: '[샤온 결제]',
  lesson: '[샤온 수업]'
};
var SITE_URL = 'https://shaonenglish.github.io/shaon-english/';
/* 새 강사 알림 메일의 바로가기 — 홈 화면을 거치지 않고 관리자 PIN → 강사 리스트(사진·이름·경력·[승인])로
   바로 들어갑니다(2026-12-13 대표님: "강사승인메일와서 들어가니 그냥저거뜨는데 / 바로 강사리스트"). */
var ADMIN_TEACHERS_URL = SITE_URL + '?modal=admin&tab=teachers';
/* 새 1:1 문의 알림 메일의 바로가기 — 관리자 화면의 💬 1:1 문의 탭으로 직행합니다. */
var ADMIN_INQUIRIES_URL = SITE_URL + '?modal=admin&tab=inquiries';
var KAKAO_CHAT_URL = 'https://pf.kakao.com/_WTkxmX/chat';   // 카카오톡 1:1 채널(문의·일정 변경)
var BRAND = { ko: '샤온잉글리쉬', en: 'ShaOn English', email: '4tutors@kakao.com' };
/* 메일 표의 머리칸(th) 공통 서식 — 여러 메일이 같은 값을 씁니다. */
var TH = 'text-align:left;padding:7px 10px 7px 0;color:#7a859c'+S_F05_+'700;white-space:nowrap';
/* 와우파닉스 종이책 — 쿠팡 판매 링크 (config.js 의 bookstore.coupang 과 같은 주소)
   · 수강생 메일(학습자료·수업 리뷰) 끝에 구매 안내를 붙입니다.
   · 주소가 바뀌면 config.js 와 이 값을 함께 고쳐 주세요. */
var PHONICS_COUPANG = {
  all: 'https://www.'+S_F13_+'9873319361',
  set: 'https://www.'+S_F13_+'9872860543?itemId=29576636578&vendorItemId=96481072402',
  v5: 'https://www.'+S_F13_+'9872943231?itemId=29576934080&vendorItemId=96481361629'
};

var SHEETS = {
  Teachers: [
    S_TID_, 'name', 'email', 'type', 'subjects', 'availableDays', 'availableSlots',
    'standby', 'pin', 'approved', 'activeCount', S_CAT_,
    'login', 'kakaoId', 'availabilityJson', 'place', 'note', 'updatedAt', 'phone',
    /* 첫화면 Best Teacher 카드 — 사진(작게 압축한 data URL 또는 주소) · 강점 · 노출 여부
       appeal — 자기어필(여러 줄). 강사가 직접 쓴 소개로 첫화면 상세창에 그대로 나옵니다.
       career — 경력 연수(‘8년’처럼 강사가 적은 그대로). 관리자 강사 리스트 카드에 표시합니다. */
    'photo', 'strengths', 'featuredOnHome', 'appeal', 'career',
    /* 페이 수취 계좌 — 강사 본인·관리자에게만 내려갑니다(학생 공개 목록에는 넣지 않음).
       payoutMethod — GCash/Maya/BDO/BPI/Metrobank/UnionBank · payoutAccount — 번호 · payoutHolder — 영문 예금주 */
    'payoutMethod', S_PA_, 'payoutHolder',
    /* 온라인 수업 협약서 동의 — 강사가 포털에서 동의한 시각과 협약서 판(version). */
    'agreedAt', 'agreementVer'
  ],
  Bookings: [
    S_BID_, 'studentName', S_SC_, 'studentPin', 'program', 'duration', 'days', 'time',
    'teacherType', 'matchedTeacherId', 'matchedTeacherName', 'roomName', 'roomSecret', 'status', S_CAT_,
    'subject', 'studentAge', 'prefs', 'weekly', 'months', 'price', 'matchedAt', 'note', 'updatedAt',
    /* 할인 — priceBase 할인 전 정가 / ownCouponDiscount 보유 쿠폰(강사 당일취소 보상) 할인액.
       couponCode·couponDiscount 는 예전 쿠폰 코드 기록(2026-12-21 쿠폰 종료 뒤 신규 저장은 빈 값·0, 기존 행 보존용). */
    'priceBase', 'couponCode', 'couponDiscount', 'ownCouponDiscount',
    /* 매월 1일 결제·갱신 — 첫 수업 시작일 / 다음 달 1일부터 낼 월 수강료(기간 할인 반영) */
    'startDate', 'monthlyPrice',
    /* teacherMailAt — 첫 수업 축하·협약서 안내 메일을 보낸 시각(같은 수업에 두 번 보내지 않기 위해) */
    'teacherMailAt'
  ],
  LevelTests: [
    'testId', 'name', 'contact', 'preferredTime', 'program', 'matchedTeacherId', 'matchedTeacherName',
    'status', S_CAT_,
    'studentPin', 'teacherType', 'prefs', 'matchedAt', 'note', 'updatedAt',
    /* 첫화면 Best Teacher 카드에서 신청한 경우 — 어느 선생님을 골랐는지 함께 남깁니다. */
    'requestedTeacherId', 'requestedTeacherName',
    /* 결과지 — 학생 이메일(결과지 받을 주소) / 강사가 쓴 결과지 / 발송 시각 */
    'email', 'reportJson', 'reportSentAt', 'reportTo',
    /* 신청 때 고른 희망 수업 시작일·정규 요일·시간 / 결과지에서 강사가 학생과 정한 확정 요일·시간 */
    'prefStart', 'prefDays', 'prefTime', 'confirmedDays', 'confirmedTime',
    /* 강사가 확정한 레벨테스트 시간 — 몇 지망(1·2·3) · ‘12/22 (화) 12:30’ 처럼 날짜까지 적은 값 */
    'confirmedRank', 'confirmedSlot',
    /* 예전 쿠폰 코드 기록 — 2026-12-21 쿠폰 종료 뒤 신규 신청은 빈 값(기존 행 보존용 열) */
    'couponCode',
    /* Edit schedule 에서 정한 첫 수업 시작일 — 학생 #/posttest 기본 시작일로 자동 선택됩니다(2026-12-20). */
    'confirmedStartDate',
    /* 수업 대상(학습자) — 2026-12-26 대표님 지시. learnerSame: Y 신청자 본인(기본) / N 자녀·가족 수업
       learnerName 학습자 이름 · learnerRelation 자녀/배우자/부모님/기타 · learnerAge 나이·학년 자유 입력.
       예전 신청 행은 이 칸들이 비어 있고, 화면·메일은 빈 값을 그대로 ‘표시 없음’으로 다룹니다. */
    'learnerSame', 'learnerName', 'learnerRelation', 'learnerAge',
    /* 희망 정규 수업 주당 횟수(prefWeekly) · 수업 길이 분(prefMinutes) — 2026-12-28 대표님 지시(수강료 정산 참고). */
    'prefWeekly', 'prefMinutes'
  ],
  Files: [
    'fileId', S_SC_, 'enrollmentId', 'name', 'mime', 'size', 'url', 'note', 'uploadedBy', S_CAT_, 'driveId',
    'kind', 'bookId', 'emailSentAt', 'emailTo',
    /* 강사 자료함(P0-4) — 기존 열 뒤에 덧붙여 하위 호환 100%.
       teacherId 소유 강사 · scope: teacher_library(개인 자료함) | student(학생 직접 자료) · deletedAt soft delete */
    S_TID_, 'scope', 'deletedAt'
  ],
  /* 자료함 항목 ↔ 학생 연결(P0-4) — 같은 파일을 다시 올리지 않고 참조로 배정·해제합니다. */
  FileLinks: ['linkId', 'fileId', S_TID_, S_SC_, S_BID_, 'assignedAt', 'assignedBy', 'note', 'active'],
  Comments: [
    'commentId', S_TID_, 'teacherName', 'studentName', S_SC_, 'enrollmentId', S_BID_,
    'date', 'week', 'line1', 'line2', S_CAT_,
    /* 수업 커멘트 의무화(2026-12-26 대표님 지시) — 필수 요약(summary) + 잘한 점·교정·숙제 + 월(month)·수업 시간(classTime)·분(minutes).
       기존 12칸(line1·line2 포함)은 그대로 두고 뒤에 덧붙입니다 — 예전 행·월간 리포트와 하위 호환. */
    'summary', 'strength', 'correction', 'homework', 'month', 'classTime', 'minutes'
  ],
  /* 1:1 비밀 문의 — 학생/학부모(비밀번호로 본인 글 열람)와 강사(로그인)가 함께 씁니다.
     · kind: student | teacher · status: wait(답변 대기) | done(답변 완료)
     · pw — 학생 글의 4자리 비밀번호를 hash_ 로 바꿔 저장(원문은 저장하지 않음). 강사 글은 로그인으로 확인하므로 비웁니다.
     · reply — 원장님(관리자) 답변 · replyAt — 답변 시각 */
  Inquiries: [
    S_IID_, 'kind', 'name', 'phone', 'email', 'title', 'body', 'pw', 'status',
    'reply', 'replyAt', S_CAT_, S_TID_, 'teacherName', 'updatedAt'
  ]
};

var ACTIVE_STATUS = { matched: 1, confirmed: 1, active: 1 };
/* 강사·학생 화면에서 숨기는 레벨테스트 상태 — 'merged' 는 다른 시간 확정으로 자동 정리된 신청(학생 취소 아님). */
var LT_DEAD_ = { merged: 1, auto_cleared: 1, cancelled: 1, removed: 1 };
/* 연락처 비교용 열쇠 — 시트가 숫자로 저장해 앞 0이 빠진 번호(1034334123)와
   학생이 입력한 010-3433-4123 이 같은 사람으로 묶이도록 뒤 10자리만 씁니다. */
function phoneKey_(v) { var d = dg_(v); return d.length > 10 ? d.slice(-10) : d.replace(/^0+/, ''); }
var DAY_LABEL = { 1: '월', 2: '화', 3: '수', 4: '목', 5: '금', 6: '토', 0: '일' };
var DAY_LABEL_EN = { 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat', 0: 'Sun' };
/* 요일 값이 실제로 골라졌는지 — 일요일은 0이라 거짓으로 판정되므로 따로 봅니다. */
function hasDay_(v) { return v !== '' && v !== null && v !== undefined && !isNaN(Number(v)); }
/* 시트가 시간 값을 Date(1899-12-30T10:00:00)로 돌려줄 때 'HH:MM'만 골라 냅니다. */
function hhmm_(v) { var m = /([0-2][0-9]):([0-5][0-9])/.exec(String(v || '')); return m ? m[1] + ':' + m[2] : ''; }
function dayLabel_(v) { return hasDay_(v) ? (DAY_LABEL[Number(v)] || '') : ''; }

function route_(action, p, callback) {
  var res;
  try {
    res = handle_(action, p || {});
  } catch (err) {
    res = { ok: false, error: eMsg_(err) };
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
/* 라우터 — action 이름 → 함수. 모두 (p) 하나만 받습니다. */
var ROUTES_ = {
  submitBooking: submitBooking_,
  submitLevelTest: submitLevelTest_,
  studentLookup: studentLookup_,
  postTestLookup: postTestLookup_,
  inviteRegisterTeacher: inviteRegisterTeacher_,
  submitInquiry: submitInquiry_,
  inquiryList: inquiryList_,
  inquiryView: inquiryView_,
  teacherAgree: teacherAgree_,
  teacherLogin: teacherLogin_,
  teacherStatus: teacherStatus_,
  setStandby: setStandby_,
  setAvailability: setAvailability_,
  setTeacherProfile: setTeacherProfile_,
  changeTeacherPin: changeTeacherPin_,
  publicTeachers: publicTeachers_,
  studentFiles: studentFiles_,
  uploadStudentFile: uploadStudentFile_,
  deleteStudentFile: deleteStudentFile_,
  assignBook: uploadStudentFile_,
  teacherFiles: teacherFiles_,
  teacherUploadMaterial: teacherUploadMaterial_,
  teacherAssignMaterial: teacherAssignMaterial_,
  teacherUnassignMaterial: teacherUnassignMaterial_,
  studentMaterialPdf: studentMaterialPdf_,
  bookCatalog: bookCatalog_,
  getBookPdf: getBookPdf_,
  sendLessonReview: sendLessonReview_,
  sendLevelTestReport: sendLevelTestReport_,
  updateConfirmedSchedule: updateConfirmedSchedule_,
  teacherConfirmTest: teacherConfirmTest_,
  rescheduleTest: rescheduleTest_,
  sendStudentWelcome: sendStudentWelcome_,
  saveLessonComment: saveLessonComment_,
  monthComments: monthComments_,
  monthlyReview: monthlyReview_,
  warmup: warmup_,
  adminCheck: adminCheck_,
  adminSetStatus: adminSetStatus_,
  adminSetAge: adminSetAge_,
  adminSetAdminPin: adminSetAdminPin_,
  adminState: adminState_,
  adminRegisterTeacher: adminRegisterTeacher_,
  adminSetInviteCode: adminSetInviteCode_,
  adminGetInviteCode: adminGetInviteCode_,
  adminUpdateTeacher: adminUpdateTeacher_,
  adminSendTeacherApprovalMail: adminSendTeacherApprovalMail_,
  adminSetFeatured: adminSetFeatured_,
  adminAssign: adminAssign_,
  adminDelete: adminDelete_,
  adminInquiries: adminInquiries_,
  adminReply: adminReply_,
  classStatus: classStatus_,
  classEnter: classEnter_,
  classEnd: classEnd_,
  classLeave: classLeave_,
  ping: function (p) { return { ok: true, time: nw_(), db: getDb_().getId() }; },
  pool: function (p) { return { ok: true, pool: pool_(), ltBusy: ltBusyList_() }; }
};
function handle_(action, p) {
  var f = ROUTES_[action];
  return f ? f(p || {}) : { ok: false, error: 'unknown action: ' + action };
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

/* PIN('0225')·계좌번호('0917…')처럼 0 으로 시작하는 칸은 셀 서식을 텍스트(@)로 잡아 두지 않으면
   시트가 숫자로 바꿔 저장해 로그인이 막히거나 앞자리 0이 사라집니다. rowIndex 를 주면 그 행의 칸만,
   주지 않으면 그 열 전체를 텍스트로 바꿉니다. */
function textCell_(sh, name, rowIndex) {
  var col = headerOf_(sh).indexOf(name) + 1;
  if (!col) return;
  try {
    if (rowIndex && rowIndex > 1) sh.getRange(rowIndex, col).setNumberFormat('@');
    else sh.getRange(2, col, Math.max(sh.getMaxRows() - 1, 1), 1).setNumberFormat('@');
  } catch (err) { /* 서식 지정이 막혀도 저장 자체는 계속합니다 */ }
}

function rd_(name) {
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
  if (v instanceof Date) return Utilities.formatDate(v, S_ASIA_, "yyyy-MM-dd'T'HH:mm:ss");
  return v;
}

function append_(name, obj) {
  var sh = sheet_(name);
  var head = headerOf_(sh);
  var row = head.map(function (h) {
    var v = obj[h];
    return (v === undefined || v === null) ? '' : v;
  });
  /* appendRow 는 값을 사용자가 입력한 것처럼 해석해 '0023'·'0225' 같은 앞자리 0 PIN 을
     숫자로 바꿔 저장하고, 그 행의 셀 서식도 지웁니다(서식을 미리 잡아 둬도 소용없음).
     그래서 다음 빈 행의 PIN 칸을 텍스트(@)로 잡아 두고 → setValues 로 해석 없이 쓰고
     → 쓴 뒤에도 다시 텍스트(@) 서식으로 확실히 잡아 둡니다. */
  var at = sh.getLastRow() + 1;
  if (at > sh.getMaxRows()) sh.insertRowAfter(sh.getMaxRows());
  if (obj && obj.pin !== undefined) textCell_(sh, 'pin', at);
  if (obj && obj.payoutAccount !== undefined) textCell_(sh, S_PA_, at);
  if (obj && obj.studentPin !== undefined) textCell_(sh, 'studentPin', at);
  sh.getRange(at, 1, 1, head.length).setValues([row]);
  if (obj && obj.pin !== undefined) textCell_(sh, 'pin', at);
  if (obj && obj.payoutAccount !== undefined) textCell_(sh, S_PA_, at);
  if (obj && obj.studentPin !== undefined) textCell_(sh, 'studentPin', at);
  return obj;
}

function updateById_(name, key, id, patch) {
  var sh = sheet_(name);
  var head = headerOf_(sh);
  var rows = rd_(name);
  var hit = null;
  for (var i = 0; i < rows.length; i++) { if (String(rows[i][key]) === String(id)) { hit = rows[i]; break; } }
  if (!hit) return null;
  var merged = {};
  head.forEach(function (h) { merged[h] = hit[h]; });
  Object.keys(patch).forEach(function (k) { if (head.indexOf(k) >= 0) merged[k] = patch[k]; });
  merged.updatedAt = nw_();
  /* 행 전체를 setValues 로 다시 쓰면 patch 에 없는 칸도 함께 저장됩니다 — 그 칸이 텍스트(@) 서식이 아니면
     setValues 가 '0919' 같은 값을 숫자 919 로 바꿔 앞자리 0 이 또 사라집니다(2026-12-29 Hannah Molina).
     그래서 어떤 칸을 고치든 PIN·계좌·학생PIN 칸의 텍스트 서식을 먼저 잡아 둡니다. */
  ['pin', S_PA_, 'studentPin'].forEach(function (c) {
    var ci = head.indexOf(c);
    if (ci >= 0) { try { sh.getRange(hit._row, ci + 1).setNumberFormat('@'); } catch (err) {} }
  });
  sh.getRange(hit._row, 1, 1, head.length).setValues([head.map(function (h) { return merged[h]; })]);
  return merged;
}

/* 시트를 고칠 때는 잠금을 잡고 합니다 — 같은 순간의 두 요청이 같은 번호를 만들지 않게. */
function locked_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return fn(); } finally { try { lock.releaseLock(); } catch (err) {} }
}

/* 시트에서 key 칸이 id 인 행 하나를 찾습니다(없으면 null). */
function findRow_(name, key, id) {
  var hit = null;
  rd_(name).forEach(function (r) { if (String(r[key]) === String(id)) hit = r; });
  return hit;
}

function deleteById_(name, key, id) {
  var sh = sheet_(name);
  var rows = rd_(name);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][key]) === String(id)) { sh.deleteRow(rows[i]._row); return true; }
  }
  return false;
}

/* ------------------------------------------------------------------ */
/* 작은 도구들                                                        */
/* ------------------------------------------------------------------ */
function nw_() {
  return kstNow_("yyyy-MM-dd'T'HH:mm:ss");
}
function tr_(v) {
  var s = String(v).toLowerCase();
  return v === true || s === 'true' || s === '1' || s === 'y' || s === 'yes' || s === 'on';
}
function isOn_(v) {
  var s = String(v).trim().toUpperCase();
  return s === 'ON' || s === 'TRUE' || s === 'Y' || s === 'YES' || s === '1';
}
function list_(v) {
  if (!v) return [];
  if (Object.prototype.toString.call(v) === S_OA_) return v.map(String);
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
function dg_(v) { return String(v || '').replace(/[^0-9]/g, ''); }
function pinOf_(contact) {
  var d = dg_(contact);
  return d.length >= 4 ? d.slice(-4) : d;
}
/* 학생 메모 중 강사에게 보여 줄 영문 메모 — 유입 태그([ref:daangn])를 빼고,
   한글이 있으면 LanguageApp 으로 영문 번역합니다(실패·미지원 환경은 태그만 뺀 원문).
   강사 포털은 8초마다 teacherStatus 를 부르므로 번역 결과는 6시간 캐시합니다. */
function noteEn_(s) {
  var t = String(s == null ? '' : s).replace(/\s*\[ref:[^\]]*\]/gi, '').trim().slice(0, 500);
  if (!/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(t)) return t;
  try {
    var c = CacheService.getScriptCache(), k = 'ne_' + hash_(t), en = c.get(k);
    if (!en) { en = String(LanguageApp.translate(t, 'ko', 'en') || '').trim(); if (en) c.put(k, en, 21600); }
    return en || t;
  } catch (err) { return t; }
}
function seqId_(sheetName, key, prefix, idField) {
  var rows = rd_(sheetName);
  var n = rows.length + 1;
  var base = prefix + kstNow_('yyMMdd') + '-';
  var taken = {};
  rows.forEach(function (r) { taken[String(r[idField])] = 1; });
  var id;
  do { id = base + ('00' + n).slice(-3); n++; } while (taken[id]);
  return id;
}

/* ------------------------------------------------------------------ */
/* 강사 가능 시간                                                     */
/* ------------------------------------------------------------------ */
function av_(t) {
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

/* 가능 시간(요일별 30분 칸)을 시트 세 칸(JSON·요일·시각)으로 만듭니다 — 강사 저장·관리자 수정이 함께 씁니다. */
function availCols_(a) {
  var av = {}, slots = {}, days = [];
  Object.keys(a || {}).forEach(function (wd) {
    var s = (a[wd] || []).map(String).filter(Boolean);
    if (s.length) { av[String(wd)] = s; days.push(Number(wd)); s.forEach(function (x) { slots[x] = 1; }); }
  });
  return {
    availabilityJson: JSON.stringify(av),
    availableDays: days.sort(function (x, y) { return x - y; }).join(','),
    availableSlots: Object.keys(slots).sort(function (x, y) { return toMin_(x) - toMin_(y); }).join(',')
  };
}

function availPatch_(patch, p) { if (p.availability && typeof p.availability === 'object') Object.assign(patch, availCols_(p.availability)); }
function byNew_(a, b) { return String(b.createdAt) < String(a.createdAt) ? -1 : 1; }

function availAt_(t, weekday, time, minutes) {
  var av = av_(t);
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
  var rows = rd_(S_BK_);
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
  rd_(S_BK_).forEach(function (b) {
    if (String(b.matchedTeacherId) !== String(teacherId)) return;
    if (!ACTIVE_STATUS[String(b.status)]) return;
    var mins = Number(b.duration || 30);
    list_(b.days).forEach(function (d) {
      /* 시트에는 요일이 숫자(2)로도, 이름(‘화’)으로도 들어 있습니다 — 둘 다 읽습니다. */
      var wd = hasDay_(d) ? Number(d) : '일월화수목금토'.indexOf(String(d).trim());
      if (wd < 0) return;
      out.push({ weekday: wd, time: String(b.time), minutes: mins });
    });
  });
  return out;
}

/* 레벨테스트 시간 중복 방지(2026-12-28) — 활성 레벨테스트의 ‘날짜·시간’만(일회성).
   Bookings 요일 반복 busyList_ 와 섞지 않습니다(정규 수업·강사 소개는 레벨테스트로 막지 않음).
   cancelled·completed·done·report_sent·merged 등 종료·무효 상태는 빠지므로 상태를 바꾸면 즉시 다시 열립니다. */
var LT_OFF_ = { cancelled: 1, completed: 1, done: 1, report_sent: 1, merged: 1, rejected: 1, declined: 1, expired: 1, noshow: 1, auto_cleared: 1, removed: 1 };
/* 'M/D ... HH:MM' 글자(확정 시간 confirmedSlot)를 날짜·시간으로 — prefs 의 ISO 날짜를 먼저 맞추고, 없으면 createdAt 기준으로 연도를 정합니다(12월→1월 넘김). */
function ltMd_(s, at, prefs) {
  var m = /(\d{1,2})\/(\d{1,2})/.exec(String(s || '')), t = hhmm_(s);
  if (!m || !t) return null;
  var mm = pad2_(Number(m[1])), dd = pad2_(Number(m[2])), i, pd;
  for (i = 0; i < (prefs || []).length; i++) {
    pd = String((prefs[i] || {}).date || '').slice(0, 10);
    if (pd.length === 10 && pd.slice(5) === mm + '-' + dd) return { date: pd, time: t };
  }
  var am = /^(\d{4})-(\d{2})/.exec(String(at || ''));
  var y = am ? Number(am[1]) : Number(kstNow_('yyyy')), amm = am ? Number(am[2]) : 0;
  if (amm && Number(m[1]) < amm - 6) y++;
  else if (amm && Number(m[1]) > amm + 6) y--;
  return { date: y + '-' + mm + '-' + dd, time: t };
}
/* 희망 1건 → 날짜·시간(일회성). 날짜가 없으면 신청 시각(createdAt) 이후 가장 가까운 그 요일(앱 표시 규칙과 같음). */
function ltWhen_(p, at) {
  if (!p) return null;
  var t = hhmm_(p.time), own = String(p.date || ''), d = own.slice(0, 10);
  if (!t) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return { date: d, time: t };
  if (/\d{1,2}\/\d{1,2}/.test(own)) return ltMd_(own, at, []);
  if (!hasDay_(p.weekday)) return null;
  var b = /^\d{4}-/.test(String(at || '')) ? String(at).slice(0, 10) : kstNow_('yyyy-MM-dd');
  var dt = new Date(b + 'T00:00:00Z');
  dt.setUTCDate(dt.getUTCDate() + (Number(p.weekday) - dt.getUTCDay() + 7) % 7);
  d = dt.toISOString().slice(0, 10);
  if (String(at || '').replace('T', ' ').slice(0, 16) >= (d + ' ' + t)) { dt.setUTCDate(dt.getUTCDate() + 7); d = dt.toISOString().slice(0, 10); }
  return { date: d, time: t };
}
/* 한 행이 막는 날짜·시간 — 확정(confirmed)은 확정된 시간만, 그 전(대기·배정)은 유효한 희망 prefs 전부. */
function ltWhens_(l) {
  var ps = parsePrefs_(l.prefs), at = String(l.createdAt || ''), o = [], i, w;
  if (String(l.status) === 'confirmed') {
    w = ltMd_(l.confirmedSlot, at, ps) || ltWhen_(ps[(Number(l.confirmedRank) || 1) - 1], at);
    if (w) return [w];
  }
  for (i = 0; i < ps.length; i++) { w = ltWhen_(ps[i], at); if (w) o.push(w); }
  return o;
}
/* 활성 레벨테스트가 잡고 있는 날짜·시간 목록(오늘 이후만) — 레벨테스트 신청 화면에서만 씁니다. */
function ltBusyList_() {
  var today = kstNow_('yyyy-MM-dd'), o = [], seen = {};
  rd_(S_LT_).forEach(function (l) {
    if (!l || LT_OFF_[String(l.status)]) return;
    ltWhens_(l).forEach(function (w) {
      if (w.date < today || seen[w.date + w.time]) return;
      seen[w.date + w.time] = 1;
      o.push(w);
    });
  });
  return o;
}
function ltHit_(list, w) {
  if (!w) return null;
  for (var i = 0, a = toMin_(w.time), b; i < list.length; i++) {
    b = toMin_(list[i].time);
    if (list[i].date === w.date && a < b + 30 && b < a + 30) return list[i];
  }
  return null;
}

/* 자기어필 — 강사가 쓴 여러 줄 소개. 시트 한 칸에 넉넉히 들어가도록 길이만 막습니다. */
var APPEAL_LIMIT = 1200;
function appealOf_(v) { return String(v == null ? '' : v).slice(0, APPEAL_LIMIT); }

/* 강사 페이 수취 계좌 — 대표님이 센트비·와이어바알리·한패스로 필리핀 강사 페이를 보낼 때
   송금이 잘 되는 수단만 엽니다(2026-12-13 대표님 지시). 현금픽업·지방 소형은행은 뻄니다.
   · GCash·Maya — 09XXXXXXXXX(11자리) · 은행 4곳 — 계좌번호(숫자) */
var PAYOUT_METHODS = ['GCash', 'Maya', 'BDO', 'BPI', 'Metrobank', 'UnionBank'];
function payoutMethodOf_(v) {
  var s = String(v == null ? '' : v).trim().toLowerCase(), m = '';
  for (var i = 0; i < PAYOUT_METHODS.length; i++) if (PAYOUT_METHODS[i].toLowerCase() === s) m = PAYOUT_METHODS[i];
  return m;
}
function isWallet_(m) { return m === 'GCash' || m === 'Maya'; }
/* 강사 포털·관리자 화면에만 내려주는 수취 계좌 값(학생 공개 목록에는 넣지 않음).
   시트가 앞자리 0을 지워 9171234567(10자리)로 저장해 둔 경우 09XXXXXXXXX 로 되돌립니다. */
function payoutOf_(t) {
  var m = payoutMethodOf_(t && t.payoutMethod);
  var a = String((t && t.payoutAccount) || '').replace(/[^0-9]/g, '').slice(0, 24);
  if (isWallet_(m) && a.length === 10 && a.charAt(0) === '9') a = '0' + a;
  var h = String((t && t.payoutHolder) || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  return { payoutMethod: m, payoutAccount: a, payoutHolder: h };
}
/* 강사·관리자가 보낸 수취 계좌 검사 — 셋 다 비면 ‘등록 안 함’, 수단을 골랐으면 번호·예금주를 함께 봅니다. */
function payoutPatch_(p) {
  if (p.payoutMethod === undefined && p.payoutAccount === undefined && p.payoutHolder === undefined) return null;
  var v = payoutOf_(p), m = v.payoutMethod, a = v.payoutAccount;
  if (!m && !a && !v.payoutHolder) return { patch: v };
  if (!m) return { error: 'payout_method' };
  if (isWallet_(m)) { if (!/^09[0-9]{9}$/.test(a)) return { error: 'payout_account' }; }
  else if (a.length < 6 || a.length > 20) return { error: 'payout_account' };
  if (!/[A-Za-z]/.test(v.payoutHolder)) return { error: 'payout_holder' };
  return { patch: v };
}

/* 첫화면 노출 여부 — 관리자가 끈 강사(FALSE)는 빼고, 따로 정하지 않았으면 정식 등재 강사를 보여 줍니다.
   (대표님 지시: 테스트 계정 clara 도 함께 노출합니다. 끄고 싶으면 관리자 화면 토글로 FALSE.) */
function featuredFlag_(t) {
  var raw = t && t.featuredOnHome;
  var s = String(raw == null ? '' : raw).trim().toUpperCase();
  if (s === 'TRUE' || s === 'ON' || s === 'Y' || s === 'YES' || s === '1') return true;
  if (s === 'FALSE' || s === 'OFF' || s === 'N' || s === 'NO' || s === '0') return false;
  return tr_(t && t.approved);
}

function findTeacherById_(id) {
  var rows = rd_(S_TC_);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].teacherId) === String(id)) return rows[i];
  }
  return null;
}

function activeCountOf_(teacherId) {
  var rows = rd_(S_BK_);
  var n = 0;
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].matchedTeacherId) === String(teacherId) && ACTIVE_STATUS[String(rows[i].status)]) n++;
  }
  return n;
}

function rf_() {
  var teachers = rd_(S_TC_);
  var counts = {};
  var rows = rd_(S_BK_);
  rows.forEach(function (b) {
    if (ACTIVE_STATUS[String(b.status)]) {
      var id = String(b.matchedTeacherId);
      counts[id] = (counts[id] || 0) + 1;
    }
  });
  var sh = sheet_(S_TC_);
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
  var rows = rd_(S_TC_);
  return rows.filter(function (t) {
    if (!tr_(t.approved)) return false;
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

/* 강사별 고정 수업방 — 인터뷰·레벨테스트·정규 수업 모두 같은 방을 씁니다(2026-12-22).
   app.js 의 teacherRoomName 과 같은 계산이어야 합니다. */
function teacherRoom_(teacherId) {
  var id = String(teacherId || '');
  if (!id) return '';
  if (FIXED_TEACHER_ROOMS_[id]) return FIXED_TEACHER_ROOMS_[id];
  var who = id.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toLowerCase() || 'teacher';
  return ROOM_PREFIX + '-t-' + who + '-' + hash_('teacher|' + id + '|' + ROOM_SECRET).slice(0, 8);
}
/* 메일 고정 수업방 링크 — 모바일에서 Jitsi 앱으로 튕기지 않게 disableDeepLinking, 앱 설치 배너를 끄게 MOBILE_APP_PROMO=false 를 해시로 붙입니다(2026-12-30 · app.js roomJoinParams 와 같은 값). */
function roomUrl_(room) { return ROOM_DOMAIN + room + '#config.disableDeepLinking=true&interfaceConfig.MOBILE_APP_PROMO=false'; }
/* 레벨테스트 방 — 이미 안내된 4건은 예전 링크, 나머지는 강사 고정 방. */
function testRoom_(lt) {
  return LEGACY_LT_ROOM_[String((lt && lt.testId) || '')] || teacherRoom_(lt && lt.matchedTeacherId);
}
function overlapHtml_(ko) {
  return '<p'+S_F01_+'10px 0 0;color:#8a6410;'+S_F08_+'3px'+S_F09_+'6"><b>' + (ko ? OVL_KO_ : OVL_EN_) + '</b></p>';
}

/* ---- 수업 중 / 대기 신호 (무료 Jitsi 대기실 대체 · 2026-12-22) ----
   CacheService 에만 둡니다(시트 그대로). cls:<teacherId> = 수업 중, clsw:<teacherId> = 대기 학생 목록. */
function clsNow_() { return new Date().getTime(); }
function clsActive_(tid) {
  var c = CacheService.getScriptCache(), k = 'cls:' + tid, a = null;
  try { a = JSON.parse(c.get(k) || 'null'); } catch (err) { a = null; }
  if (a && a.e && clsNow_() >= a.e) { c.remove(k); a = null; }
  return a;
}
function clsWaits_(tid) {
  var w = [];
  try { w = JSON.parse(CacheService.getScriptCache().get('clsw:' + tid) || '[]') || []; } catch (err) { w = []; }
  var cut = clsNow_() - 15 * 60000;
  return w.filter(function (x) { return x && x.t > cut; }).slice(0, 8);
}
function clsSave_(tid, w) { CacheService.getScriptCache().put('clsw:' + tid, JSON.stringify(w || []), 3600); }
function clsActivePut_(tid, o) {
  var left = o.e ? Math.ceil((o.e - clsNow_()) / 1000) + 300 : 1800;
  CacheService.getScriptCache().put('cls:' + tid, JSON.stringify(o), Math.max(60, Math.min(21600, left)));
}
function classStatus_(p) {
  var tid = String(p.teacherId || '').slice(0, 60);
  if (!tid) return NF_(S_TIR_);
  var a = clsActive_(tid), w = clsWaits_(tid);
  if (!a && w.length) { clsSave_(tid, []); w = []; }
  return { ok: true, active: a, waiting: w };
}
function classEnter_(p) {
  var tid = String(p.teacherId || '').slice(0, 60), key = String(p.key || '').slice(0, 80);
  if (!tid || !key) return NF_('teacherId and key required');
  var now = clsNow_(), end = Number(p.end) || 0;
  if (end && end < now) end = 0;
  var name = String(p.name || '').slice(0, 40) || 'Student';
  var a = clsActive_(tid);
  if (a && a.k !== key && !tr_(p.teacher)) {
    var w = clsWaits_(tid).filter(function (x) { return x.k !== key; });
    w.unshift({ n: name, k: key, t: now });
    clsSave_(tid, w.slice(0, 8));
    return { ok: true, busy: true, active: a, waiting: w.slice(0, 8) };
  }
  var cur = a;
  if (!a || a.k !== key || tr_(p.teacher)) { cur = { s: name, k: key, e: end, t: now }; clsActivePut_(tid, cur); }
  var keep = clsWaits_(tid).filter(function (x) { return x.k !== key; });
  clsSave_(tid, keep);
  return { ok: true, busy: false, active: cur, waiting: keep };
}
function classEnd_(p) {
  var tid = String(p.teacherId || '').slice(0, 60);
  if (!tid) return NF_(S_TIR_);
  var c = CacheService.getScriptCache(), a = clsActive_(tid);
  if (!a || !p.key || String(a.k) === String(p.key)) c.remove('cls:' + tid);
  clsSave_(tid, []);
  return { ok: true };
}
function classLeave_(p) {
  var tid = String(p.teacherId || '').slice(0, 60), key = String(p.key || '').slice(0, 80);
  if (!tid || !key) return NF_('teacherId and key required');
  clsSave_(tid, clsWaits_(tid).filter(function (x) { return x.k !== key; }));
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* 공용 조회                                                          */
/* ------------------------------------------------------------------ */
/* 학생 신청 화면에서 '지금 대기 중인 강사가 가능한 시간'을 보여 줄 때 씁니다.
   개인정보(이름·연락처·PIN)는 내보내지 않고 유형·분야·가능 시간만 보냅니다. */
function pool_() {
  var rows = rd_(S_TC_);
  var out = [];
  rows.forEach(function (t) {
    out.push({
      teacherId: t.teacherId,
      /* 이름 — 신청서 ‘선생님 고르기’에 ‘대기 중인 선생님’ 대신 실제 이름이 뜨도록.
         (Best Teacher 에 이미 공개되는 이름이라 공개 목록에 넣어도 됩니다.) */
      name: t.name,
      type: t.type,
      subjects: list_(t.subjects),
      days: Object.keys(av_(t)).map(Number),
      slots: list_(t.availableSlots),
      availability: av_(t),
      standby: isOn_(t.standby) ? 'ON' : 'OFF',
      approved: tr_(t.approved)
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
  var rows = rd_(S_TC_);
  var out = [];
  rows.forEach(function (t) {
    if (!tr_(t.approved)) return;
    if (!featuredFlag_(t)) return;
    var av = av_(t);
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
  return { ok: true, teachers: out, ltBusy: ltBusyList_() };
}

function studentLookup_(p) {
  var name = String(p.name || '').replace(/\s/g, '');
  var pin = dg_(p.pin);
  if (!name || !pin) return NF_('name and pin required');
  var bookings = rd_(S_BK_).filter(function (b) {
    return String(b.studentName).replace(/\s/g, '') === name && String(b.studentPin) === pin;
  }).map(publicBooking_);
  var tests = rd_(S_LT_).filter(function (l) {
    return String(l.name).replace(/\s/g, '') === name && String(l.studentPin) === pin;
  }).map(publicTest_);
  return { ok: true, bookings: bookings, levelTests: tests };
}

function publicBooking_(b) {
  return {
    bookingId: b.bookingId,
    studentName: b.studentName,
    /* 학생 나이·학년 — 강사 포털·관리자 화면에 영문/한글로 표시(2026-12-31). */
    studentAge: b.studentAge || '',
    program: b.program,
    subject: b.subject || '',
    duration: Number(b.duration) || 30,
    days: b.days,
    time: b.time,
    teacherType: b.teacherType,
    matchedTeacherId: b.matchedTeacherId || '',
    matchedTeacherName: b.matchedTeacherName || '',
    roomName: teacherRoom_(b.matchedTeacherId) || b.roomName || '',
    status: b.status,
    createdAt: b.createdAt,
    /* 배정된 시각 — app.js 가 ‘오늘 수업’을 가를 때 createdAt 대신 씁니다(2026-12-29). */
    matchedAt: b.matchedAt || '',
    prefs: parsePrefs_(b.prefs),
    price: b.price === '' || b.price == null ? '' : Number(b.price),
    priceBase: b.priceBase ? Number(b.priceBase) : '',
    startDate: b.startDate || '',
    monthlyPrice: b.monthlyPrice ? Number(b.monthlyPrice) : '',
    couponCode: b.couponCode || '',
    couponDiscount: Number(b.couponDiscount) || 0,
    ownCouponDiscount: Number(b.ownCouponDiscount) || 0,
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
    roomName: testRoom_(l),
    status: l.status,
    createdAt: l.createdAt,
    prefs: parsePrefs_(l.prefs),
    note: l.note || '',
    prefStart: l.prefStart || '',
    prefDays: list_(l.prefDays).map(Number),
    prefTime: hhmm_(l.prefTime),
    confirmedDays: list_(l.confirmedDays).map(Number),
    confirmedTime: hhmm_(l.confirmedTime),
    confirmedStartDate: String(l.confirmedStartDate || '').slice(0, 10),
    minutes: Number((parseReport_(l.reportJson) || {}).minutes) || 0,
    confirmedRank: Number(l.confirmedRank) || 0,
    confirmedSlot: String(l.confirmedSlot || ''),
    learnerSame: String(l.learnerSame || ''),
    learnerName: l.learnerName || '',
    learnerRelation: l.learnerRelation || '',
    learnerAge: l.learnerAge || '',
    prefWeekly: Number(l.prefWeekly) || 0,
    prefMinutes: Number(l.prefMinutes) || 0
  };
}

/* 나이·학년 영문 변환 — 강사 메일용(2026-12-31). 초등5 → 5th grade (Elem) · 성인 → Adult ·
   18세 → 18 yrs old · 중2 → 8th grade (Middle) · 고1 → 10th grade (High). 영문은 그대로 둡니다. */
function ageEn_(v) {
  var s = String(v || '').trim();
  var o = function (n) { return n + (['th', 'st', 'nd', 'rd'][n] || 'th'); };
  return s.replace(/(?:만\s*)?(\d{1,2})\s*[세살]/g, '$1 yrs old')
    .replace(/중\s*[·,/]?\s*고등?|중고등/g, 'Middle & High')
    .replace(/([초중고])(?:등(?:학교)?|학교)?\s*([1-6])?(?:\s*학년?)?/g, function (m, a, n) {
      var i = '초중고'.indexOf(a);
      return n ? o(Number(n) + [0, 6, 9][i]) + ' grade (' + ['Elem', 'Middle', 'High'][i] + ')' : ['Elementary', 'Middle school', 'High school'][i];
    })
    .replace(/유치원|유아/g, 'Preschool')
    .replace(/성인/g, 'Adult').replace(/\s+/g, ' ').trim();
}

/* 수업 대상(학습자) 한 줄 — ‘본인 (성인)’ 또는 ‘자녀: 강민수 (초등 2학년)’.
   칸이 모두 빈 예전 신청은 빈 문자열 → 메일·화면에 아무것도 넣지 않습니다. */
function whoText_(l, en) {
  var s = String(l.learnerSame || '').toUpperCase() !== 'N';
  var age = String(l.learnerAge || '').trim();
  var nm = String(l.learnerName || '').trim();
  var rel = String(l.learnerRelation || '').trim();
  if (!l.learnerSame && !age && !nm && !rel) return '';
  if (s) return en ? ('Applicant (self)' + (age ? ' · ' + ageEn_(age) : '')) : ('본인' + (age ? ' (' + age + ')' : ''));
  if (en) {
    var r = ({ '자녀': 'Child', '배우자': 'Spouse', '부모님': 'Parent', '기타': 'Other' })[rel] || rel || 'Family';
    return r + (nm ? ' — ' + nm : '') + (age ? ' (' + ageEn_(age) + ')' : '');
  }
  return (rel || '가족') + (nm ? ': ' + nm : '') + (age ? ' (' + age + ')' : '');
}

/* 희망 정규 수업 — 요일·시간·주당 횟수·수업 길이를 메일과 화면에 같은 말로 적습니다(2026-12-28). */
function regDays_(v, en) {
  return list_(v).map(Number).filter(function (n) { return n >= 0 && n <= 6; })
    .map(function (n) { return (en ? DAY_LABEL_EN : DAY_LABEL)[n] || ''; }).filter(Boolean).join(en ? ', ' : '·');
}
function regWhen_(v, time, en) {
  var d = regDays_(v, en), t = hhmm_(time);
  return d && t ? (en ? d + ' at ' + t : d + ' ' + t) : (d || t);
}
function regFreq_(w, m, en) {
  w = Number(w) || 0; m = Number(m) || 0;
  if (!w && !m) return '';
  return en ? (w ? w + '×/week' : '') + (w && m ? ' · ' : '') + (m ? m + ' min/class' : '')
    : (w ? '주 ' + w + '회' : '') + (w && m ? ' · ' : '') + (m ? '회당 ' + m + '분' : '');
}

/* ------------------------------------------------------------------ */
/* 인터뷰(레벨테스트) 후 수강신청 조회 — 휴대폰 뒷자리 4자리           */
/*   · 결과지를 받은 학생이 ‘인터뷰 후 수강신청’ 코너에서 조회합니다.    */
/*   · 나가는 것: 담당 강사 이름·가능 시간·이미 예약된 시간·7일 기한.    */
/*   · 나가지 않는 것: 연락처 전체, 이메일, 학생 이름 전체(첫 글자만).   */
/*   · 같은 뒷자리로 여러 명이면 이름을 함께 받아 한 명만 고릅니다.      */
/*   · api.js 100KB 한도 때문에 응답 키를 짧게 씁니다(app.js 가 풀어 씀). */
/* ------------------------------------------------------------------ */
var PT_DAYS_ = 7;   // 결과지 수령 후 7일 이내 정상 수강신청
function ptMask_(s) {
  s = String(s || '').trim();
  if (!s) return '';
  return /[가-힣]/.test(s) ? s.charAt(0) + s.slice(1).replace(/./g, '○') : s.slice(0, 2) + '***';
}
function postTestLookup_(p) {
  var pin = dg_(p.pin).slice(-4);
  if (pin.length !== 4) return NF_('pin');
  /* 같은 뒷자리로 짧은 시간에 여러 번 찍어 보는 것을 막습니다(추측 방지). */
  var c = CacheService.getScriptCache(), ck = 'ptq_' + pin, n = Number(c.get(ck) || 0);
  if (n > 9) return NF_('too_many');
  c.put(ck, String(n + 1), 600);
  var nm = String(p.name || '').replace(/\s/g, '');
  var rs = rd_(S_LT_).filter(function (l) {
    /* 자동 정리('merged')·취소된 신청은 빼고 확정된 신청을 보여 줍니다(2026-12-25). */
    if (LT_DEAD_[String(l.status)]) return false;
    return String(dg_(l.studentPin)) === pin && (!nm || String(l.name || '').replace(/\s/g, '') === nm);
  });
  if (!rs.length) return { ok: true, found: false };
  if (!nm && rs.some(function (x) { return String(x.name) !== String(rs[0].name); })) return { ok: true, found: false, needName: true };
  var l = rs[0];
  rs.forEach(function (x) { if (String(x.createdAt) > String(l.createdAt)) l = x; });
  var t = l.matchedTeacherId ? findTeacherById_(l.matchedTeacherId) : null;
  var b = String(l.reportSentAt || l.createdAt || '').slice(0, 10);
  var due = b ? new Date(Date.parse(b + 'T00:00:00Z') + PT_DAYS_ * 864e5).toISOString().slice(0, 10) : '';
  var ty = t ? { id: String(t.teacherId), n: String(t.name || ''), ty: String(t.type || ''), av: av_(t), bz: busyList_(t.teacherId), st: isOn_(t.standby) ? 1 : 0 } : null;
  /* 테스트 때 학생과 이미 정한 정규 수업 일정·시작일 — 있으면 화면이 시간표 대신 이 일정을 보여 줍니다. */
  /* 시트는 '18:00' 을 시간 값으로 저장해 날짜가 붙어 옵니다(1899-12-30T18:00:00) — 시:분만 골라 냅니다. */
  var ctMat = /([0-2][0-9]):([0-5][0-9])/.exec(String(l.confirmedTime || ''));
  var cd = list_(l.confirmedDays).map(Number), ct = ctMat ? ctMat[1] + ':' + ctMat[2] : '', cs = String(l.confirmedStartDate || l.prefStart || '').slice(0, 10);
  /* 레벨테스트 신청 때 학생이 적은 희망 정규 수업 요일·시간 — 강사가 결과지에서 확정하지
     않았더라도 화면은 이 값을 ‘확정’으로 보여 줍니다(2026-12-17 대표님 지시). */
  var ptMat = /([0-2][0-9]):([0-5][0-9])/.exec(String(l.prefTime || ''));
  var pd = list_(l.prefDays).map(Number).filter(function (n) { return n >= 0 && n <= 6; });
  var ptm = ptMat ? ptMat[1] + ':' + ptMat[2] : '';
  var rp = parseReport_(l.reportJson), mi = Number(rp && rp.minutes) === 50 ? 50 : (rp && rp.minutes ? 30 : 0);
  return {
    ok: true, found: true, n: ptMask_(l.name), pg: String(l.program || ''), due: due, t: ty,
    confirmedDays: cd, confirmedTime: ct, confirmedStartDate: cs, minutes: mi,
    pfD: pd, pfT: ptm, ag: l.learnerAge || ''
  };
}

function parsePrefs_(v) {
  if (!v) return [];
  /* 사이트는 배열을 그대로 보냅니다(JSONP·POST 모두). 예전에는 시트에 적힌 문자열만
     받아서, 배열로 온 1·2·3순위가 빈 값이 되던 문제가 있었습니다(2026-12-12 수정). */
  if (Object.prototype.toString.call(v) === S_OA_) return v;
  try {
    var a = JSON.parse(String(v));
    return Object.prototype.toString.call(a) === S_OA_ ? a : [];
  } catch (err) { return []; }
}

/* ------------------------------------------------------------------ */
/* 학생 — 수강 신청 · 레벨테스트                                      */
/* ------------------------------------------------------------------ */
function submitBooking_(p) {
  return locked_(function () {
    var name = String(p.studentName || '').trim();
    var contact = String(p.studentContact || '').trim();
    if (name.length < 2) return NF_('studentName required');
    if (dg_(contact).length < 4) return NF_(S_SCR_);

    var prefs = parsePrefs_(p.prefs);
    if (!prefs.length && hasDay_(p.weekday) && p.time) prefs = [{ weekday: Number(p.weekday), time: String(p.time) }];
    var minutes = Number(p.duration) || 30;

    var bookingId = seqId_(S_BK_, S_BID_, 'BK', S_BID_);
    /* ‘인터뷰 후 수강신청’에서 온 신청 — 테스트를 본 담당 강사가 그 시간에 비어 있으면
       그 선생님으로 바로 배정합니다(자동 매칭보다 우선). 쉬는 중(OFF)·미승인이거나
       그 시간이 비어 있지 않으면 평소처럼 자동 매칭으로 넘깁니다. */
    var p1 = prefs[0] || {}, wd0 = Number(p1.weekday), tm0 = String(p1.time || '');
    var pt = p.preferredTeacherId ? findTeacherById_(String(p.preferredTeacherId)) : null;
    /* 테스트 강사 = 수업 강사(2026-12-17 대표님 지시). 새 학생 자동 배정을 쉬는 중(OFF)인
       선생님이라도 이 학생은 테스트를 함께 본 선생님으로 배정합니다. 그 시간이 이미
       예약됐거나 가능 시간이 아니면 다른 선생님으로 바꾸지 않고 배정 대기로 접수합니다. */
    var pref0 = pt && tr_(pt.approved) && (!p.teacherType || String(pt.type) === String(p.teacherType)) &&
      hasDay_(wd0) && tm0 && availAt_(pt, wd0, tm0, minutes) && !busyAt_(pt.teacherId, wd0, tm0, minutes)
      ? { teacher: pt, pref: { weekday: wd0, time: tm0, rank: 1 } } : null;
    var match = pref0 || (p.preferredTeacherId ? null : matchTeacher_(p.teacherType, p.program, prefs, minutes, p.subjects));
    var teacher = match ? match.teacher : null;
    var pref = match ? match.pref : (prefs[0] || {});

    /* 금액은 서버에서 다시 계산합니다 — 보유 쿠폰(강사 당일취소 보상) 할인만 반영하고 최소 0원 밑으로
       내려가지 않게 합니다. 화면이 보낸 price 는 참고용으로만 쓰고 저장은 서버 계산값으로 합니다. */
    /* 첫 달 일할 계산 — 시작일·수업 요일이 오면 그 달 말일까지의 실제 수업 횟수 × 회당 단가로
       서버에서 다시 계산합니다(정규 1개월 수강료 상한). 없으면 기존 기간 금액 그대로. */
    var monthlyOne = priceOf_(p.weekly, 1, minutes, p.teacherType);
    var rateOne = ((RATE_TABLE_[String(p.teacherType || '')] || {})[minutes]) || 0;
    var pr = prorate_(p.startDate, p.classDays, rateOne, monthlyOne, p.weekly);
    var termFee = Math.round(monthlyOne * (1 - (TERM_DISCOUNT_[Number(p.months) || 1] || 0)) / 100) * 100;
    var basePrice = pr ? pr.amount + (pr.bundle ? termFee : 0) : priceOf_(p.weekly, p.months, minutes, p.teacherType);
    if (!basePrice) basePrice = Number(p.priceBase) > 0 ? Number(p.priceBase) : (Number(p.price) || 0);
    var ownDiscount = Math.max(0, Number(p.ownCouponDiscount) || 0);
    if (ownDiscount > basePrice) ownDiscount = Math.max(0, basePrice);
    var payPrice = Math.max(0, basePrice - ownDiscount);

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
      roomName: teacher ? teacherRoom_(teacher.teacherId) : '',
      roomSecret: '',
      status: teacher ? 'matched' : 'waiting',
      createdAt: nw_(),
      studentAge: p.studentAge || '',
      prefs: JSON.stringify(prefs),
      weekly: p.weekly || '',
      months: p.months || '',
      startDate: pr ? String(p.startDate) : '',
      monthlyPrice: pr ? termFee : '',
      price: payPrice,
      priceBase: basePrice,
      couponCode: '',
      couponDiscount: 0,
      ownCouponDiscount: ownDiscount,
      matchedAt: teacher ? nw_() : '',
      note: String(p.note || '').slice(0, 500),
      updatedAt: nw_()
    };
    append_(S_BK_, row);
    rf_();
    /* 첫 정규 수업이 배정된 강사에게 — 축하 + 핵심 규정 + 협약서 링크 메일(수업당 한 번).
       메일이 실패해도 신청·배정은 그대로 둡니다. */
    var teacherMail = null;
    if (teacher) {
      try { teacherMail = teacherClassNotify_(row); } catch (err) { teacherMail = { sent: false, reason: 'error' }; }
    }

    var saved = publicBooking_(row);
    saved.prefRank = pref.rank || '';
    saved.waiting = !teacher;
    return {
      ok: true,
      booking: saved,
      matched: !!teacher,
      teacherMail: teacherMail,
      message: teacher
        ? pref.rank + '순위(' + DAY_LABEL[pref.weekday] + ' ' + pref.time + ')로 ' + teacher.name + ' 강사님이 배정되었습니다.'
        : '조건에 맞는 대기 강사가 없어 매칭 대기로 접수되었습니다. 원장님이 직접 배정합니다.'
    };
  });
}

/* ------------------------------------------------------------------ */
/* 무료 레벨테스트 신청 알림 메일                                      */
/*   · 새 신청이 저장되면 대표님(LEVELTEST_NOTIFY_TO)께 바로 보냅니다. */
/*   · MailApp 을 씁니다 — 대표님이 script.google.com 에서 __warmup_ 을 */
/*     한 번 실행해 메일 권한을 승인하면 그때부터 실제로 나갑니다.      */
/*   · 이 함수는 절대 throw 하지 않습니다(신청 저장을 막지 않기 위해). */
/* ------------------------------------------------------------------ */
/* 분야 이름 표 — 신규 선택지가 아니라 저장된 값의 이름을 적는 표입니다.
   'grammar'(문법)는 2026-12-14 대표님 지시로 신청 선택지에서 뺐지만, 그 전에 저장된
   레벨테스트·수강 신청이 이름 없이 나오지 않도록 표에는 남겨 둡니다. */
var PROGRAM_NAMES_ = {
  'conv': '일상회화', 'reading': '독해', 'grammar': '문법', 'phonics': '파닉스',
  'ko-hangul': '한국어 · 한글 기초', 'ko-conv': '한국어 · 회화', 'ko-grammar': '한국어 · 문법·읽기', 'etc': '기타'
};
var TEACHER_TYPE_NAMES_ = { ph: '필리핀 현지 원어민', kr: '국내 거주 원어민' };

/* 메일 주소 형식 — 결과지·안내 메일 받을 곳을 확인합니다. */
function eo_(v) {
  var s = String(v == null ? '' : v).trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : '';
}

function levelTestMail_(row, prefs, opt) {
  var o = opt || {};
  var programName = String(o.programName || '') || (PROGRAM_NAMES_[String(row.program || '')] || String(row.program || ''));
  var isPhonics = String(row.program || '') === 'phonics' || programName.indexOf('파닉스') >= 0;
  var teacherName = String(o.requestedName || row.requestedTeacherName || row.matchedTeacherName || '');
  var when = (prefs || []).map(function (p, i) {
    if (!p || !hasDay_(p.weekday) || !p.time) return '';
    var d = String(p.date || '').slice(0, 10);
    return (i + 1) + '순위 ' + (d ? d.slice(5).replace('-', '/') + ' ' : '') + dayLabel_(p.weekday) + ' ' + String(p.time);
  }).filter(function (x) { return !!x; }).join(' · ');
  var email = String(o.email || row.email || '');
  var typeName = TEACHER_TYPE_NAMES_[String(row.teacherType || '')] || String(row.teacherType || '');
  var statusText = (String(row.status) === 'matched')
    ? ('자동 배정 — ' + String(row.matchedTeacherName || ''))
    : '매칭 대기 (관리자 페이지에서 배정)';
  var timeText = Utilities.formatDate(new Date(String(row.createdAt || nw_())), S_ASIA_, 'yyyy-MM-dd HH:mm');
  var who = whoText_(row, false);
  var age = String(row.learnerAge || '').trim();
  var regW = regWhen_(row.prefDays, row.prefTime, false);
  var freq = regFreq_(Number(row.prefWeekly) || list_(row.prefDays).length, row.prefMinutes, false);
  /* 2026-12-28 대표님 지시 — 학습자·정규 희망 정보를 메일 맨 위에 굵게(노란 줄) 보여 줍니다. */
  var rows = [
    ['이름', String(row.name || '')],
    ['연락처', String(row.contact || '')],
    ['이메일', email || '(없음)']
  ];
  if (who) rows.push(['수업 대상', who, 1]);
  if (age) rows.push(['학습자 나이·학년', age, 1]);
  rows.push(
    ['희망 수업 분야', programName, 1],
    ['희망 시간', when || '(미정)', 1],
    ['정규 희망 시작일', row.prefStart || '(미정)', 1],
    ['주당 수업 횟수', freq || '(미정)', 1],
    ['희망 정규 수업일', regW ? regW + ' (KST)' : '(미정)', 1],
    ['희망 강사', teacherName ? (teacherName + (typeName ? ' (' + typeName + ')' : '')) : '(자동 배정)'],
    ['메모', String(row.note || '') || '(없음)'],
    ['접수 시각', timeText + ' (KST)'],
    ['상태', statusText]
  );
  var subject = MAIL_TAG.lt + ' '+S_F22_+' — ' + String(row.name || '') + ' · ' + programName;
  var bodyHtml = S_DIV_ + MW_ + '">' +
    S_DIV_ + S2_ + '">학생</div>' +
    S_DIV_ + S5_ + '">' + esc_(String(row.name || '')) + '</div>' +
    S_DIV_ + S6_ + '">' + esc_(String(row.contact || '')) + (email || row.email ? ' · ' + esc_(String(email || row.email)) : '') + '</div>' +
    '</div>' +
    '<p'+S_F01_+S_F15_+S_F22_+'</b>이 들어왔습니다.</p>' +
    tbRows_(rows) +
    S_P_ + S7_ + '">관리자 페이지 → <b>🎓 레벨테스트</b>에서 확인하고 1·2·3순위 중 시간을 확정해 주세요.</p>';
  /* 파닉스 신청이면 대표님이 학생에게 바로 보낼 수 있는 교재 링크를 함께 넣습니다. */
  if (isPhonics) {
    bodyHtml += S_P_ + S7_ + '">파닉스 단계는 『와우파닉스』 1~5권으로 수업합니다. 강사는 <b>'+S_F16_+'</b>에서 무료 열람하고, 학생에게는 아래 구매 링크를 보내 주세요.</p>' + coupangBlock_(true);
  }
  /* GmailApp 이 이 프로젝트에서 이미 승인돼 있습니다(gmail: ok). MailApp 은
     script.send_mail 권한이 없어 실패할 수 있으므로 GmailApp 을 먼저 쓰고,
     안 되면 MailApp 으로 한 번 더 시도합니다(2026-12-12 실측). */
  var mailOpts = {
    htmlBody: mailShell_(subject, bodyHtml, '관리자 페이지 열기'),
    name: BRAND.ko, replyTo: BRAND.email,
    /* 대표님 카카오메일로도 함께 받습니다("카톡메일이면 내가잘보는데", 2026-12-13). */
    cc: NOTIFY_CC
  };
  var text = subject + '\n\n' + plainOf_(bodyHtml);
  return send1_(LEVELTEST_NOTIFY_TO, subject, text, mailOpts);
}

/* ------------------------------------------------------------------ */
/* 강사에게 가는 레벨테스트 신청 알림 메일 (영문)                      */
/*   · 학생이 신청해 강사가 배정되면 그 강사에게 즉시 영문으로 알립니다. */
/*   · 개인정보 보호: 학생 연락처·이메일은 넣지 않습니다.              */
/*     (학생 이름 · 희망 분야 · 희망 시간(KST) · 메모만)               */
/*   · 이 함수는 절대 throw 하지 않습니다(신청 저장을 막지 않기 위해).  */
/* ------------------------------------------------------------------ */
var PROGRAM_NAMES_EN_ = {
  'conv': 'Daily conversation', 'reading': 'Reading', 'grammar': 'Grammar', 'phonics': 'Phonics',
  'ko-hangul': 'Korean – Hangul basics', 'ko-conv': 'Korean – Conversation',
  'ko-grammar': 'Korean – Grammar & reading', 'etc': 'Other'
};

function teacherLevelTestNotifyMail_(row, prefs, teacher) {
  try {
    var to = eo_(teacher && teacher.email);
    if (!to) return { sent: false, reason: S_NEM_ };
    var teacherName = String((teacher && teacher.name) || '').trim();
    var studentName = String(row.name || '').trim() || 'A student';
    var programName = PROGRAM_NAMES_EN_[String(row.program || '')] || String(row.program || '').trim() || 'Not specified';
    /* 1·2·3순위 — 요일·시간만 English 로 적고 한국 시간임을 분명히 합니다. */
    var slots = (prefs || []).map(function (p) {
      if (!p || !hasDay_(p.weekday) || !p.time) return '';
      return (DAY_LABEL_EN[Number(p.weekday)] || '') + ' ' + String(p.time) + ' (KST)';
    }).filter(function (x) { return !!x; });
    var note = noteEn_(row.note);
    var subject = '[ShaOn English] New Free Level Test Request — Please confirm within 6 hours';
    var ask = 'Please log in to the Teacher Portal and confirm the time in [Standby & matches] within 6 hours.';
    var portalUrl = SITE_URL + '#/teacher';

    var rows = [['Student', studentName]];
    var whoEn = whoText_(row, true);
    var ageEn = String(row.learnerAge || '').trim();
    if (whoEn) rows.push(['Learner', whoEn]);
    if (ageEn) rows.push(['Age / Grade', ageEn_(ageEn)]);
    rows.push(['Subject', programName]);
    if (slots.length) {
      slots.forEach(function (s, i) { rows.push(['Preferred time ' + (i + 1), s]); });
    } else {
      rows.push(['Preferred time', 'To be arranged with the student']);
    }
    var freqEn = regFreq_(Number(row.prefWeekly) || list_(row.prefDays).length, row.prefMinutes, true);
    var regEn = regWhen_(row.prefDays, row.prefTime, true);
    rows.push(['Preferred regular start date', row.prefStart || 'To be arranged']);
    rows.push(['Frequency / regular days & time', [freqEn, regEn ? regEn + ' (KST)' : ''].filter(function (x) { return !!x; }).join(' · ') || 'To be arranged']);
    rows.push(['Note', note || '(none)']);
    var room = teacherRoom_(teacher && teacher.teacherId);
    if (room) rows.push(['Classroom (fixed link)', roomUrl_(room)]);


    var bodyHtml = S_P10_ + (teacherName ? ('Hello, <b>' + esc_(teacherName) + '</b>.') : 'Hello.') + '</p>' +
      S_P_ + S3_ + '">A student has booked a <b>free level test</b> with you.</p>' +
      tbRows_(rows) +
      S_F14_+'margin:16px 0 0;'+S_F10_+'fff8e8'+S_F21_+'f0dfb6'+S_F03_+'3px 15px;color:#8a6410'+S_F09_+'6">' +
      esc_(ask) + '</div>' + overlapHtml_(0);
    var text = subject + '\n\n' + plainOf_(bodyHtml) + '\n\nTeacher Portal: ' + portalUrl;
    return sendNoticeMail_(to, subject, text, bodyHtml, 'Open Teacher Portal', '', portalUrl);
  } catch (err) {
    return mailErr_(err);
  }
}
/* ------------------------------------------------------------------ */
/* 강사 등록 알림·승인 안내 메일                                        */
/*   · 새 강사가 초대코드로 스스로 등록하면(승인 대기) 대표님께 바로 보냅니다. */
/*   · 대표님이 [승인]을 누르면 강사 이메일이 있을 때 그 강사에게 안내합니다.  */
/*   · 두 함수 모두 절대 throw 하지 않습니다(등록·승인을 막지 않기 위해).     */
/* ------------------------------------------------------------------ */
function availSummary_(av) {
  var days = Object.keys(av || {}).map(Number).sort(function (a, b) { return a - b; });
  if (!days.length) return '(없음)';
  return days.map(function (d) {
    var slots = (av[String(d)] || []).slice().sort(function (a, b) { return toMin_(a) - toMin_(b); });
    if (!slots.length) return '';
    var first = String(slots[0]);
    var last = String(slots[slots.length - 1]);
    var endMin = toMin_(last) + 30;
    var end = (Math.floor(endMin / 60) < 10 ? '0' : '') + Math.floor(endMin / 60) + ':' +
      ((endMin % 60) < 10 ? '0' : '') + (endMin % 60);
    return dayLabel_(d) + ' ' + first + '~' + end;
  }).filter(function (x) { return !!x; }).join(' · ');
}

function subjectNames_(list) {
  return list_(list).map(function (id) {
    return PROGRAM_NAMES_[String(id)] || String(id);
  }).join(' · ') || '(없음)';
}

/* 메일 발송 한 곳 — GmailApp 이 이 프로젝트에서 이미 승인돼 있어 먼저 쓰고,
   안 되면 MailApp 으로 한 번 더 시도합니다(2026-12-12 실측). 모든 메일이 이 함수를 거칩니다. */
function send1_(to, subject, text, opts, cc) {
  var o = opts || {};
  if (cc) o.cc = cc;
  try {
    GmailApp.sendEmail(to, subject, text, o);
    return { sent: true, to: to, cc: cc || o.cc || '', via: 'GmailApp' };
  } catch (err1) {
    var firstErr = String((err1 && err1.message) || err1);
    try {
      MailApp.sendEmail(to, subject, text, o);
      return { sent: true, to: to, cc: cc || o.cc || '', via: 'MailApp' };
    } catch (err2) {
      return { sent: false, to: to, reason: 'mail', error: String((err2 && err2.message) || err2), gmailError: firstErr };
    }
  }
}

/* 메일 표 공통 조각 — 여러 메일이 같은 HTML 을 쓰므로 한 곳에 모읍니다(api.js 100KB 한도). */
var MW_ = 'margin:0 0 14px;'+S_F10_+'f6f8fc'+S_F03_+'2px 14px'+S_F09_+'7';
var TB_ = '<table style="width:100%;border-collapse:collapse;'+S_F08_+'4px">';
var TC_ = 'padding:7px 0'+S_F18_+';'+S_F06_;
function tbRows_(rows) {
  return TB_ + rows.map(function (r) {
    return '<tr><th style="' + TH + ';vertical-align:top;'+S_F06_+'">' + esc_(r[0]) +
      '</th><td style="' + (r[2] ? RB_ + ';background:#fff8e8' : TC_) + '">' + esc_(r[1]).split('\n').join('<br />') + '</td></tr>';
  }).join('') + '</table>';
}

/* 되풀이되는 style 값 — 메일 HTML 조각마다 같은 문자열을 다시 쓰지 않게. */
var FW_ = S_F10_+'f6f8fc'+S_F03_+'4px 16px';
var S1_ = 'margin:16px 0 0;' + FW_ + S_F18_+S_F09_+'75';
var S2_ = S_F08_+'1.5px;letter-spacing:.08em;color:#7a859c'+S_F05_+'800;margin-bottom:2px';
var S3_ = 'margin:0 0 14px;'+S_F17_;
var S4_ = 'margin:14px 0 0;'+S_F02_+'2.5px';
var S5_ = S_F08_+'5px'+S_F05_+'800;color:#0f2547';
var S6_ = S_F17_+';'+S_F08_+'3.5px';
var S7_ = 'margin:16px 0 0;'+S_F17_;
var S8_ = 'margin:0;padding-left:18px';
/* 오류 응답 — NF_('code') / NFM_('code', '안내') 로 짧게 씁니다. */
function NF_(e) { return { ok: false, error: e }; }
function eMsg_(err) { return String((err && err.message) || err); }
function mailErr_(err) { return { sent: false, reason: 'mail', error: eMsg_(err) }; }
function NFM_(e, m) { var o = NF_(e); o.message = m; return o; }
function lp_() { return NF_('login_or_pin'); }
function NP_() { return NF_('admin_pin'); }
/* HTML 메일에서 평문 본문을 만듭니다 — 같은 내용을 두 번 적지 않으려고. */
function plainOf_(html) {
  return String(html).replace(/<br\s*\/?>/g, '\n').replace(/<\/th>/g, ' ').replace(/<\/td>/g, '\n')
    .replace(/<\/(p|div|tr|li|h[1-6])>/g, '\n')
    .replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n').replace(/[ \t]+\n/g, '\n').trim();
}

/* 메일에서 되풀이되는 서식 — 조각을 이름으로 모아 api.js 크기를 줄입니다. */
var RB_ = 'padding:7px 0'+S_F18_+S_F05_+'800';
var RD_ = 'padding:7px 0'+S_F18_;
var BD_ = 'border-bottom:1px solid #eef2f8';
var FB_ = 'margin:16px 0 0;' + FW_ + S_F18_+S_F09_+'8';
var N48S_ = 'color:#8a6410;'+S_F08_+'2.5px;'+S_F10_+'fff8ea'+S_F21_+'f3e2bd;border-radius:10px;padding:9px 12px';
var N48_ = 'margin:0;' + N48S_;
var SM_ = 'margin:10px 0 0;'+S_F02_+'1.5px'+S_F09_+'5';
var LK_ = 'color:#1d4f91';
var BTN_ = 'display:inline-block;'+S_F10_+'ff5a3c;color:#fff;text-decoration:none'+S_F05_+'800;padding:12px 20px;border-radius:10px';
var H2_ = S_F08_+'2px'+S_F05_+'800;color:#0f2547'+S_F20_+'6px';
var H2G_ = S_F08_+'2px'+S_F05_+'800;color:#8a6410'+S_F20_+'4px';
var FB2_ = S_F10_+'f6f8fc'+S_F03_+'6px 18px;margin:0 0 14px';
var YB_ = S_F10_+'fff8e8'+S_F21_+'f0dfb6'+S_F03_+'4px 16px;margin:0 0 6px';
/* 표 한 줄 — rw_(제목, 값, 굵게) */
function rw_(k, v, b) {
  return '<tr><th style="' + TH + ';' + BD_ + '">' + k + '</th><td style="' + (b ? RB_ : RD_) + '">' + v + '</td></tr>';
}

function sendNoticeMail_(to, subject, text, bodyHtml, btnText, cc, href) {
  return send1_(to, subject, text, { htmlBody: mailShell_(subject, bodyHtml, btnText, href), name: BRAND.ko, replyTo: BRAND.email }, cc);
}

function teacherPendingMail_(row, av) {
  try {
    var name = String(row.name || '');
    var typeName = TEACHER_TYPE_NAMES_[String(row.type || '')] || String(row.type || '');
    var when = availSummary_(av || {});
    var subjects = subjectNames_(row.subjects);
    var login = String(row.login || '');
    var kakao = String(row.kakaoId || '');
    var phone = String(row.phone || '');
    var appeal = String(row.appeal || '').slice(0, 1200);
    var strengths = String(row.strengths || '');
    var career = String(row.career || '');
    var at = Utilities.formatDate(new Date(String(row.createdAt || nw_())), S_ASIA_, 'yyyy-MM-dd HH:mm');
    var subject = MAIL_TAG.reg + ' 새 강사 등록 대기 — ' + name + ' (' + String(row.teacherId || '') + ')';
    var rows = [
      ['이름', name],
      ['강사 ID', login],
      ['트랙', typeName],
      ['경력', career || '(없음)'],
      ['가능 요일·시간 (KST)', when],
      ['분야', subjects],
      ['강점', strengths || '(없음)'],
      ['자기소개', appeal || '(없음)'],
      ['카카오톡 / LINE', kakao || '(없음)'],
      ['연락처', phone || '(없음)'],
      ['등록 시각', at + ' (KST)'],
      ['상태', '승인 대기 (홈페이지·시간표에 아직 노출되지 않음)']
    ];
    var bodyHtml = '<p'+S_F01_+S_F15_+'강사가 등록 대기</b>로 들어왔습니다.</p>' +
      tbRows_(rows) +
      S_F14_+'margin:16px 0 0;'+S_F10_+'f6f8fc'+S_F03_+'3px 15px;'+S_F17_+'">' +
      '<b'+S_F11_+'0f2547">아래 링크 = 이 강사의 카드가 있는 관리자 강사 리스트</b><br />' +
      '<a href="' + ADMIN_TEACHERS_URL + '"'+S_F11_+'1d4f91'+S_F05_+'700;word-break:break-all">' + ADMIN_TEACHERS_URL + '</a><br />' +
      '<span style="'+S_F08_+'2.5px">관리자 비밀번호를 넣으면 강사 리스트가 뜨고, 카드의 <b>[✅ 승인]</b>만 누르면 홈페이지·시간표·수업용 교재가 함께 열립니다.</span></div>';
    var text = subject + '\n\n' + plainOf_(bodyHtml) + '\n\n' + ADMIN_TEACHERS_URL;
    return sendNoticeMail_(TEACHER_NOTIFY_TO, subject, text, bodyHtml, '강사 리스트에서 바로 승인', NOTIFY_CC, ADMIN_TEACHERS_URL);
  } catch (err) {
    return mailErr_(err);
  }
}

function teacherApprovalMail_(row) {
  try {
    var to = String((row && row.email) || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { sent: false, reason: S_NEM_ };
    var name = String(row.name || '');
    var login = String(row.login || '');
    var subject = MAIL_TAG.reg + ' 강사 등록이 승인되었습니다 — ' + name;
    var rows = [
      ['이름', name],
      ['강사 ID', login],
      ['수업용 교재', S_F16_+' (와우파닉스 1~5권 열람)'],
      ['파닉스 수업가이드', S_F16_+' → 📘 Phonics Teaching Guide'],
      ['로그인', SITE_URL + ' → 강사 로그인 (강사 ID와 등록할 때 정한 PIN)']
    ];
    var bodyHtml = '<p'+S_F01_+'0 0 12px">안녕하세요, <b>' + esc_(name) + '</b> 선생님. 샤온잉글리쉬 강사 등록이 <b>승인</b>되었습니다.</p>' +
      S_P_ + S3_ + '">이제 홈페이지 Best Teacher 카드와 시간표에 선생님의 가능 시간이 노출됩니다. <b>📚 수업용 교재</b>에서 와우파닉스 1~5권과 <b>📘 Phonics Teaching Guide</b>를 열람할 수 있습니다.</p>' +
      tbRows_(rows) +
      '<p'+S_F01_+'16px 0 0;'+S_F02_+'3px">PIN은 메일로 보내지 않습니다. 등록할 때 정한 4자리를 그대로 쓰시고, 잊으셨다면 원장님께 알려 주세요.</p>';
    var text = subject + '\n\n' + plainOf_(bodyHtml);
    return sendNoticeMail_(to, subject, text, bodyHtml, '강사 포털 열기', '');
  } catch (err) {
    return mailErr_(err);
  }
}

/* 관리자 — 승인된 강사에게 승인 안내 메일을 (다시) 보냅니다. */
function adminSendTeacherApprovalMail_(p) {
  if (!ck_(p)) return NP_();
  var t = findTeacherById_(String(p.teacherId || ''));
  if (!t) return NF_(S_TNF_);
  if (!tr_(t.approved)) return NFM_(S_NAP_, '먼저 [승인]을 눌러 주세요.');
  var mail = teacherApprovalMail_(t);
  return { ok: !!mail.sent, mail: mail, teacher: tv_(t) };
}

/* ------------------------------------------------------------------ */
/* 무료 레벨테스트 결과지 — 강사가 쓰고 학생·대표님께 바로 보냅니다.  */
/*   · 강사는 배정된 테스트만 결과지를 쓸 수 있습니다(승인 강사 한정).  */
/*   · 학생 메일로 보내고, 대표님 두 주소(4tutors2·4tutors@kakao)에도   */
/*     같은 결과지를 CC 로 보내 정리가 되게 합니다.                    */
/* ------------------------------------------------------------------ */
var REPORT_COURSES_ = {
  'phonics1': { ko: '와우파닉스 1권', en: S_F07_+'Book 1', phonics: 1 },
  'phonics2': { ko: '와우파닉스 2권', en: S_F07_+'Book 2', phonics: 2 },
  'phonics3': { ko: '와우파닉스 3권', en: S_F07_+'Book 3', phonics: 3 },
  'phonics4': { ko: '와우파닉스 4권', en: S_F07_+'Book 4', phonics: 4 },
  'phonics5': { ko: '와우파닉스 5권', en: S_F07_+'Book 5', phonics: 5 },
  'conv-basic': { ko: '기초회화', en: 'Basic conversation' },
  'reading': { ko: '독해', en: 'Reading' },
  /* 'grammar-reading'(문법·독해)은 2026-12-14 선택지에서 뺐습니다(대표님 지시).
     그 전에 보낸 결과지의 과정 이름이 사라지지 않게 표에는 남겨 둡니다. */
  'grammar-reading': { ko: '문법·독해', en: 'Grammar & reading' },
  'freetalk': { ko: '프리토킹', en: 'Free talking' },
  'korean': { ko: '한국어', en: 'Korean' }
};
var REPORT_LEVELS_ = { low: '초급', mid: '중급', high: '상급' };
var REPORT_AREAS_ = { pron: '발음', speak: '말하기', listen: '듣기', vocab: '어휘' };
var REPORT_48H_KO = '※ 결과지 전송 후 7일 이내 미등록 시 재신청은 유료 테스트(5,000원)로 진행됩니다.';
var REPORT_48H_EN = '※ If you do not enroll within 7 days after receiving your level test result, re-application requires a paid test (KRW 5,000).';
/* 수강료 입금 계좌 — config.js 의 bank 와 같게 유지합니다. */
var BANK_INFO = { bank: '신한은행', account: '110-516-687712', holder: '김은영', biz: '스토어1900' };
var PAY_NOTICE_KO = '무료 레벨테스트 결과를 보내드립니다. 확인 후 7일 이내 아래 계좌로 수강료 납부 및 수강신청을 부탁드립니다. (7일 이후 재신청 시 유료 테스트 5,000원 부과)';
var PAY_NOTICE_EN = 'Here is your free level test result. Within 7 days, please pay the tuition to the account below and send your enrolment. (A re-application after 7 days carries a paid test fee of KRW 5,000.) Tuition is billed and renewed on the 1st of each month; the first month is prorated by the remaining classes.';

function sendLevelTestReport_(p) {
  var t = teacherAuth_(p);
  var asAdmin = ck_(p);
  if (!t && !asAdmin) {
    var raw = tLogin_(p);
    if (raw && !tr_(raw.approved)) return NFM_('pending', '원장님 승인 후 결과지를 작성할 수 있습니다.');
    return NFM_(S_TLG_, '강사 로그인 후 결과지를 작성할 수 있습니다.');
  }
  var testId = String(p.testId || '');
  if (!testId) return NF_('testId required');
  var lt = findRow_(S_LT_, 'testId', testId);
  if (!lt) return NFM_('not found', '레벨테스트 신청을 찾지 못했습니다.');
  if (!asAdmin && String(lt.matchedTeacherId) !== String(t.teacherId)) {
    return NFM_(S_NYT_, '내게 배정된 레벨테스트가 아닙니다.');
  }

  var courseId = String(p.course || '');
  var course = REPORT_COURSES_[courseId];
  if (!course) return NFM_('course required', '추천 과정을 골라 주세요.');
  var minutes = Number(p.minutes) === 50 ? 50 : 30;
  /* 강사가 테스트 중 학생과 정한 확정 수업 요일·시간(1개월 고정) — 결과지·메일·관리자 목록에 함께 남깁니다. */
  var cDays = list_(p.confirmedDays).map(Number).filter(function (n) { return n >= 0 && n <= 6; });
  var cTime = String(p.confirmedTime || '').trim().slice(0, 5);
  var cWhen = /^[0-2][0-9]:[0-5][0-9]$/.test(cTime) ? (cDays.map(dayLabel_).join('·') + ' ' + cTime).replace(/^ /, '') + ' (KST)' : '';
  var levelsIn = (p.levels && typeof p.levels === 'object') ? p.levels : {};
  var levels = {};
  Object.keys(REPORT_AREAS_).forEach(function (k) {
    var v = String(levelsIn[k] || 'mid');
    levels[k] = REPORT_LEVELS_[v] ? v : 'mid';
  });
  var comment = String(p.comment || '').trim().slice(0, 300);
  var studentName = String(lt.name || '');
  var to = eo_(p.studentEmail) || eo_(lt.email);
  if (!to) {
    return {
      ok: false, error: S_NEM_,
      message: '학생 이메일이 없습니다. 학생에게 받은 이메일을 적고 다시 보내 주세요.'
    };
  }

  var teacherName = asAdmin ? String(p.teacherName || lt.matchedTeacherName || '원장님') : String(t.name || '');
  var subject = MAIL_TAG.lt + ' ' + studentName + ' 님'+S_F19_+' — ' + course.ko + ' / ' + minutes + '분';
  var levelRows = Object.keys(REPORT_AREAS_).map(function (k) {
    return REPORT_AREAS_[k] + ' ' + REPORT_LEVELS_[levels[k]];
  }).join(' · ');
  var bookLine;
  /* 권별 종이책 링크 — 프론트(config.js store.volumes)가 골라 보낸 주소를 우선 씁니다.
     오지 않으면 쿠팡 1~5권 옵션 상품 주소로 대신합니다. (2026-12-13) */
  var bookUrl = /^https?:\/\/[^\s<>"']+$/i.test(String(p.bookUrl || '')) ? String(p.bookUrl).slice(0, 300) : '';
  var bookTitle = String(p.bookTitle || '').replace(/[<>]/g, '').slice(0, 40);
  if (course.phonics) {
    bookLine = (bookTitle || ('와우파닉스 ' + course.phonics + '권')) +
      ' (종이책 구매: ' + (bookUrl || PHONICS_COUPANG.all) + ') · 강사가 수업 화면으로 함께 펼칩니다.';
  } else if (courseId === 'korean') {
    bookLine = '『안녕, 한글!』 교재(수업 진도에 맞춰 안내) · 1:1 한국어 수업';
  } else {
    bookLine = '샤온 추천 교재와 수업 자료를 첫 수업 전에 보내 드립니다.';
  }
  /* 결과지 버튼은 인터뷰 후 수강신청(#/posttest)으로 — 학생 휴대폰 뒷자리 4자리를 함께 넘겨
     화면이 바로 조회해 확정 일정·수강료·입금 계좌를 열 수 있게 합니다(2026-12-19 대표님 지시). */
  var pin4 = dg_(lt.studentPin).slice(-4);
  if (pin4.length !== 4) pin4 = pinOf_(lt.contact);
  var applyUrl = SITE_URL + '#/posttest?pin=' + pin4;

  var levelHtml = Object.keys(REPORT_AREAS_).map(function (k) {
    return rw_(REPORT_AREAS_[k], REPORT_LEVELS_[levels[k]], 1);
  }).join('');
  var bookLink = bookUrl || PHONICS_COUPANG.all;
  var bodyHtml = S_DIV_ + MW_ + '">' +
    S_DIV_ + S2_ + '">학생</div>' +
    S_DIV_ + S5_ + '">' + esc_(studentName) + '</div>' +
    S_DIV_ + S6_ + '">' + esc_(String(lt.contact || '')) + ' · ' + esc_(to) + S_DD_ +
    S_P12B_ + esc_(studentName) + '</b> 님,'+S_F19_+'입니다.</p>' +
    '<p'+S_F01_+'0 0 12px'+S_F18_+'">' + esc_(PAY_NOTICE_KO) + '</p>' +
    TB_ + levelHtml +
    rw_('추천 과정', esc_(course.ko), 1) +
    rw_('추천 교재', esc_(bookLine)) +
    (course.phonics && bookLink ? rw_('종이책 구매', '<a href="' + esc_(bookLink) + '" style="' + LK_ + S_F05_+'800">' + esc_(bookLink) + '</a>') : '') +
    rw_('추천 수업시간', minutes + '분', 1) +
    (cWhen ? rw_('확정 수업 요일·시간', esc_(cWhen), 1) : '') +
    rw_('담당 강사', esc_(teacherName)) + '</table>' +
    (comment ? S_DIV_ + FB_ + '">“' + esc_(comment) + '”</div>' : '') +
    '<p'+S_F01_+'16px 0 6px;'+S_F17_+'">' + (cWhen ? '테스트 때 선생님과 정하신 일정으로 바로 수강 신청과 입금 안내를 확인하실 수 있습니다. 첫 달은 수업 시작일부터 그 달 말일까지 남은 수업 횟수만큼 일할 계산하고, 다음 달부터 매월 1일 결제·갱신합니다.' : '아래 버튼으로 수강 신청을 바로 하실 수 있습니다. 담당 강사와 시간은 신청 후 확정해 드립니다. 매월 1일 결제·갱신이며, 첫 달은 남은 수업 횟수만큼 일할 계산합니다.') + '</p>' +
    S_F14_+'margin:0 0 14px"><a href="' + applyUrl + '" style="' + BTN_ + '">수강 신청하기 →</a></div>' +
    S_DIV_ + FB_ + '">' +
    '<b>입금 계좌</b>　' + esc_(BANK_INFO.bank + ' ' + BANK_INFO.account) +
    '<br /><span'+S_F11_+'5b6b86;'+S_F08_+'3px">예금주 ' + esc_(BANK_INFO.holder) + ' · ' + esc_(BANK_INFO.biz) + '</span>' +
    '<br /><b>수강 신청</b>　<a href="' + applyUrl + '" style="' + LK_ + '">' + applyUrl + '</a>' +
    '<br /><b>카톡 채널</b>　<a href="' + KAKAO_CHAT_URL + '" style="' + LK_ + '">' + KAKAO_CHAT_URL + '</a></div>' +
    S_P_ + SM_ + '">' + PAY_NOTICE_EN + '</p>' +
    S_P_ + N48_ + '">' + REPORT_48H_KO + '</p>' +
    '<p'+S_F01_+'6px 0 0;'+S_F02_+'1.5px'+S_F09_+'5">' + REPORT_48H_EN + '</p>';

  var text = subject + '\n\n' + plainOf_(bodyHtml);
  var mailOpts = {
    htmlBody: mailShell_(subject, bodyHtml, ''),
    name: BRAND.ko, replyTo: BRAND.email,
    cc: TEACHER_NOTIFY_TO + ',' + NOTIFY_CC
  };
  var sent = send1_(to, subject, text, mailOpts);
  if (!sent.sent) return NFM_('mail', '메일을 보내지 못했습니다. ' + String(sent.error || ''));


  var report = { levels: levels, course: courseId, courseName: course.ko, minutes: minutes, comment: comment, teacherName: teacherName, confirmedDays: cDays, confirmedTime: cTime, confirmedWhen: cWhen, sentAt: nw_() };
  var patch = { reportJson: JSON.stringify(report), reportSentAt: nw_(), reportTo: to, updatedAt: nw_(),
    confirmedDays: cDays.join(','), confirmedTime: cTime };
  if (eo_(p.studentEmail)) patch.email = eo_(p.studentEmail);
  updateById_(S_LT_, 'testId', testId, patch);
  return {
    ok: true, sent: true, to: to, cc: mailOpts.cc, via: sent.via, report: report,
    message: '결과지를 ' + to + ' 로 보냈습니다. 대표님께도 사본이 함께 갔습니다.'
  };
}

/* 확정 요일·시간·첫 수업 시작일만 수정 — 결과지 메일 재발송 없음(2026-12-19). 담당 강사 또는 관리자.
   p.notify=true 이면 미결제 학생에게 변경·결제 안내 메일을 보냅니다(2026-12-20 대표님 지시). */
function updateConfirmedSchedule_(p) {
  var t = teacherAuth_(p), a = ck_(p), id = String(p.testId || ''), lt = findRow_(S_LT_, 'testId', id);
  if (!t && !a) return lp_();
  if (!lt) return NF_('not_found');
  if (!a && String(lt.matchedTeacherId) !== String(t.teacherId)) return NF_(S_NYT_);
  var d = list_(p.confirmedDays).map(Number).filter(function (n, i, x) { return n >= 0 && n <= 6 && x.indexOf(n) === i; }).sort();
  var tm = String(p.confirmedTime || '').trim().slice(0, 5), when = d.map(dayLabel_).join('·') + ' ' + tm + ' (KST)';
  if (!d.length || !/^[0-2][0-9]:[0-5][0-9]$/.test(tm)) return NF_('schedule_required');
  var sd = p.startDate === undefined ? null : String(p.startDate || '').trim().slice(0, 10);
  if (sd && !/^\d{4}-\d{2}-\d{2}$/.test(sd)) return NF_('bad_start_date');
  var rp = parseReport_(lt.reportJson), patch = { confirmedDays: d.join(','), confirmedTime: tm };
  if (sd !== null) patch.confirmedStartDate = sd;
  if (rp) { rp.confirmedDays = d; rp.confirmedTime = tm; rp.confirmedWhen = when; if (sd !== null) rp.confirmedStartDate = sd; patch.reportJson = JSON.stringify(rp); }
  var saved = updateById_(S_LT_, 'testId', id, patch) || lt;
  var mail = null;
  if (p.notify) {
    /* 미결제 학생 전용 — 이미 정식 수강 신청(Bookings)이 있는 학생에게는 보내지 않습니다.
       메일 본문·제목은 화면(app.js)이 금액까지 계산해 보내고, 여기서는 링크의 PIN 만 채워 발송합니다. */
    var to = eo_(saved.email), bh = String(p.mailHtml || '').slice(0, 8000), sub = String(p.mailSubject || '').slice(0, 140);
    var paid = rd_(S_BK_).some(function (b) { return ACTIVE_STATUS[String(b.status)] && dg_(b.studentContact) === dg_(saved.contact); });
    if (!to) mail = { sent: false, reason: S_NEM_ };
    else if (paid) mail = { sent: false, reason: 'paid' };
    else if (!bh || !sub) mail = { sent: false, reason: 'no_content' };
    else {
      var url = SITE_URL + '#/posttest?pin=' + (dg_(saved.studentPin).slice(-4) || pinOf_(saved.contact));
      bh = bh.split('{{LINK}}').join(url);
      mail = send1_(to, sub, plainOf_(bh), { htmlBody: mailShell_(sub, bh, '수강 신청 화면 열기', url), name: BRAND.ko, replyTo: BRAND.email }, TEACHER_NOTIFY_TO + ',' + NOTIFY_CC);
    }
  }
  return { ok: true, levelTest: publicTest_(saved), mail: mail, message: when };
}

/* 시간이 확정된 레벨테스트와 같은 학생의 다른 미확정 신청을 '자동 정리'합니다(2026-12-25 대표님 지시).
   · 학생이 취소한 것이 아닙니다 — 시트 행은 지우지 않고 status 'merged' + 내부 메모만 남깁니다.
   · 강사 화면(teacherTests_)과 postTestLookup_ 은 'merged' 를 숨깁니다.
   · 같은 이름+연락처(숫자만) 이거나 같은 이메일이면 같은 학생으로 봅니다. 7일 안 신청만, 최대 10건. */
function clearDupLevelTests_(lt, keepId) {
  var id = String(keepId || (lt && lt.testId) || ''), merged = 0;
  if (!lt || !id) return 0;
  var nm = String(lt.name || '').replace(/\s+/g, '');
  var ct = phoneKey_(lt.contact);
  var em = String(eo_(lt.email) || '').toLowerCase();
  var nowAt = Date.parse(nw_().replace(' ', 'T'));
  rd_(S_LT_).forEach(function (l) {
    if (merged > 9 || String(l.testId) === id) return;
    if (String(l.status) !== 'waiting' && String(l.status) !== 'matched') return;
    var same = (!!ct && phoneKey_(l.contact) === ct && String(l.name || '').replace(/\s+/g, '') === nm) ||
      (!!em && String(eo_(l.email) || '').toLowerCase() === em);
    if (!same) return;
    var at = Date.parse(String(l.createdAt || '').replace(' ', 'T'));
    if (!isNaN(at) && !isNaN(nowAt) && Math.abs(nowAt - at) > 7 * 864e5) return;
    var note = String(l.note || '');
    updateById_(S_LT_, 'testId', l.testId, {
      status: 'merged',
      note: (note ? note + ' ' : '') + '[타 시간 확정 자동 정리 (' + id + ') · 취소 아님]'
    });
    merged++;
  });
  return merged;
}

/* 강사가 배정된 레벨테스트 시간을 본인이 확인하고 확정합니다(6시간 이내 확정 지침).
   · 확정되면 학생 메일로 확정 안내가 가고, 대표님께도 사본이 갑니다. */
function teacherConfirmTest_(p) {
  var t = teacherAuth_(p);
  if (!t) {
    var raw = tLogin_(p);
    if (raw && !tr_(raw.approved)) return NFM_('pending', '원장님 승인 후 확정할 수 있습니다.');
    return lp_();
  }
  var testId = String(p.testId || '');
  var lt = findRow_(S_LT_, 'testId', testId);
  if (!lt) return NFM_('not found', '레벨테스트 신청을 찾지 못했습니다.');
  if (String(lt.matchedTeacherId) !== String(t.teacherId)) {
    return NFM_(S_NYT_, '내게 배정된 레벨테스트가 아닙니다.');
  }
  var lst = String(lt.status);
  /* 이미 확정된 신청이면 메일을 다시 보내지 않고 그대로 알려 줍니다
     (2026-12-16: 확정 버튼 연타로 확정 메일이 5통 나갔습니다). */
  if (lst === 'confirmed') {
    return { ok: true, already: true, levelTest: publicTest_(lt), mail: { sent: false, reason: 'already' }, message: '이미 확정된 레벨테스트입니다.' };
  }
  /* 다른 시간이 확정되어 자동 정리된 신청 — 학생 취소가 아니므로 강사가 확정하지 못하게 막습니다(2026-12-25). */
  if (LT_DEAD_[lst]) return NFM_('cleared', '이미 다른 시간이 확정되어 자동 정리된 신청입니다. (학생 취소 아님)');
  /* 강사가 고른 지망 — rank(1~3) 와 화면에 보이던 시간 글자(slot)를 함께 적어 둡니다.
     확정 안내 메일은 이 값으로 나가므로 학생이 보는 시간과 강사가 누른 지망이 같아집니다. */
  var patch = {
    status: 'confirmed',
    matchedAt: String(lt.matchedAt || '') || nw_(),
    updatedAt: nw_()
  };
  var rank = Number(p.rank) || 0;
  var slot = String(p.slot || '').slice(0, 40);
  if (rank >= 1 && rank <= 3) patch.confirmedRank = rank;
  if (slot) patch.confirmedSlot = slot;
  var saved = updateById_(S_LT_, 'testId', testId, patch) || lt;
  /* 같은 학생의 다른 미확정 신청은 자동 정리(숨김) — 학생이 취소한 것이 아닙니다(2026-12-25). */
  var merged = clearDupLevelTests_(lt, testId);
  if (merged) rf_();
  var mail = null;
  var to = eo_(lt.email);
  if (to) mail = levelTestConfirmMail_(saved, t, to);
  return { ok: true, merged: merged, levelTest: publicTest_(saved), mail: mail, message: '레벨테스트 시간을 확정했습니다.' + (merged ? ' 같은 학생의 다른 미확정 신청 ' + merged + '건 자동 정리(취소 아님)' : '') };
}

/* 확정된 레벨테스트 시간 변경 — 담당 강사 또는 관리자(2026-12-30).
   confirmedSlot·updatedAt 만 바꾸고 이전 시간은 note 에 남깁니다.
   ltBusyList_ 는 시트 행에서 바로 계산하므로 이전 시간은 풀리고 새 시간이 잡힙니다.
   notify=true 이면 학생에게 변경 안내 메일 1통(대표님 참조, 관리자가 바꾼 경우 담당 강사도 참조). */
function rescheduleTest_(p) {
  var t = teacherAuth_(p), a = ck_(p);
  if (!t && !a) return lp_();
  var id = String(p.testId || ''), lt = findRow_(S_LT_, 'testId', id);
  if (!lt) return NF_('not_found');
  if (!a && String(lt.matchedTeacherId) !== String(t.teacherId)) return NF_(S_NYT_);
  if (String(lt.status) !== 'confirmed') return NFM_('not_confirmed', '확정된 레벨테스트만 시간을 바꿀 수 있습니다.');
  var sd = String(p.date || '').slice(0, 10), tm = hhmm_(p.time), own = ltWhens_(lt)[0];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(sd) || !tm) return NF_('slot_required');
  if (sd < kstNow_('yyyy-MM-dd')) return NFM_('past_date', '지난 날짜로는 바꿀 수 없습니다.');
  if (own && own.date === sd && own.time === tm) return NFM_('same_slot', '지금 확정된 시간과 같습니다.');
  var clash = ltHit_(ltBusyList_().filter(function (x) { return !own || x.date !== own.date || x.time !== own.time; }), { date: sd, time: tm });
  if (clash) {
    var cl = clash.date.slice(5).replace('-', '/') + ' ' + clash.time;
    return { ok: false, error: 'slot_taken', slot: cl, message: '이미 다른 레벨테스트가 잡혀 있는 시간입니다. (' + cl + ' KST)' };
  }
  var slot = Number(sd.slice(5, 7)) + '/' + Number(sd.slice(8, 10)) + ' (' + DAY_LABEL_EN[new Date(sd + 'T00:00:00Z').getUTCDay()] + ') ' + tm;
  var old = String(lt.confirmedSlot || ''), note = String(lt.note || '');
  var saved = updateById_(S_LT_, 'testId', id, { confirmedSlot: slot, note: (note ? note + ' ' : '') + '[시간 변경: ' + (old || '미정') + ' → ' + slot + ']' }) || lt;
  var mail = null;
  if (p.notify) {
    var to = eo_(saved.email), tt = t || findTeacherById_(lt.matchedTeacherId);
    mail = to ? levelTestConfirmMail_(saved, tt, to, old, t ? '' : String((tt && tt.email) || '')) : { sent: false, reason: S_NEM_ };
  }
  return { ok: true, levelTest: publicTest_(saved), mail: mail, message: slot, prevSlot: old };
}

/* 레벨테스트 확정 안내 — 학생에게, 대표님 두 주소에 사본. */
function levelTestConfirmMail_(lt, t, to, prev, tcc) {
  try {
    var name = String(lt.name || '');
    var when = String(lt.confirmedSlot || lt.preferredTime || ''), vrb = prev === undefined ? '확정' : '변경';
    var subject = MAIL_TAG.lt + ' ' + name + ' 님 레벨테스트 시간이 ' + vrb + '되었습니다 — ' + when + ' (KST)';
    var rows = [
      ['이름', name],
      ['일시', when + ' (KST)'],
      ['담당 강사', String((t && t.name) || lt.matchedTeacherName || '')],
      ['진행 시간', '10~15분'],
      ['결과지', '테스트 직후 담당 강사가 이메일로 보내 드립니다.'],
      ['안내', '결과지 수령 후 7일 이내에 등록해 주세요. 이후 재신청은 유료 테스트(5,000원)입니다.']
    ];
    if (prev) rows.splice(2, 0, ['이전 시간', prev + ' (KST)']);
    var room = testRoom_(lt) || teacherRoom_(t && t.teacherId);
    var bodyHtml = S_P12B_ + esc_(name) + '</b> 님, 레벨테스트 시간이 ' + vrb + '되었습니다.</p>' +
      tbRows_(rows) +
      (room ? '<p'+S_F01_+'14px 0 0"><b>수업방 링크</b> <a href="' + roomUrl_(room) + S_STY_ + roomUrl_(room) + '</a></p>' : '') +
      overlapHtml_(1) +
      '<p'+S_F01_+'14px 0 0;' + N48S_ + '">' + REPORT_48H_KO + '</p>';
    var text = subject + '\n\n' + plainOf_(bodyHtml) + '\n\n' + SITE_URL;
    return sendNoticeMail_(to, subject, text, bodyHtml, '사이트 열기', TEACHER_NOTIFY_TO + ',' + NOTIFY_CC + (tcc ? ',' + tcc : ''));
  } catch (err) {
    return mailErr_(err);
  }
}

/* 입금 확인·수업 시작 시 학생 개인 이메일로 보내는 ‘샤온 멤버 필독 안내’.
   · 관리자 화면에서 입금 확인을 누를 때 자동으로 부탁니다.
   · 학생 이메일이 없으면 보내지 않고 이유를 돌려줍니다. */
function sendStudentWelcome_(p) {
  if (!ck_(p)) return NP_();
  var to = eo_(p.studentEmail);
  if (!to) return NFM_(S_NEM_, '학생 이메일이 없어 안내 메일을 보내지 않았습니다. 수강생 정보에 이메일을 넣어 주세요.');
  var name = String(p.studentName || '수강생').slice(0, 40);
  var teacher = String(p.teacherName || '').slice(0, 40);
  var first = String(p.firstClass || '').slice(0, 80);
  var room = teacherRoom_(p.teacherId);
  var subject = MAIL_TAG.lesson + ' 샤온 멤버로서 꼭 지켜 주세요 — 첫 수업 시작 안내';
  var rules = [
    ['① 수업 시작 5분 전 입장', '수업 시작 5분 전에 사이트 내장 수업방에 미리 들어와 주세요. 지각하거나 당일에 참석하지 못하면 수업 1회가 차감됩니다.'],
    ['② 일정 변경은 24시간 전까지', '일정을 바꾸려면 수업 24시간 전까지 카카오톡 채널로 알려 주세요. 당일 취소는 불가(환불 없음)합니다.'],
    ['③ 내장 수업방만 사용', '수업은 샤온 사이트의 내장 수업방으로만 진행합니다. 외부 앱(개인 카톡·줌·구글미트 등)이나 강사 개인 연락처 교환·직거래는 금지입니다.'],
    ['④ 파닉스는 와우파닉스 종이책', '파닉스 단계는 『와우파닉스』 1~5권으로 수업합니다. 종이책 준비를 권장하며, 수업 화면·자료를 무단으로 저장·공유할 수 없습니다.'],
    ['⑤'+S_F19_+' 후 7일', '무료'+S_F19_+'를 받은 뒤 7일 이내에 등록해 주세요. 이후 재테스트는 유료(5,000원)입니다.']
  ];
  var bodyHtml = S_P12B_ + esc_(name) + '</b> 님, 샤온잉글리쉬 수업이 시작되었습니다. 샤온 멤버로서 아래를 꼭 지켜 주세요.</p>' +
    tb2_(rules) +
    (teacher || first ? '<p'+S_F01_+'14px 0 0'+S_F18_+'">' + (teacher ? '담당 강사 <b>' + esc_(teacher) + '</b>' : '') +
      (first ? (teacher ? ' · ' : '') + '첫 수업 <b>' + esc_(first) + '</b> (KST)' : '') + '</p>' : '') +
    S_F14_+'margin:16px 0 0;' + FW_ + ';'+S_F17_+'">' +
    '<b'+S_F11_+'0f2547">수업방 입장</b><br />' + SITE_URL + ' → <b>내 강의실</b> → 수업 시간에 ‘수업방 입장’을 누르면 사이트 안에서 바로 열립니다.<br />' +
    (room ? '<b'+S_F11_+'0f2547">고정 수업방 링크</b> <a href="' + roomUrl_(room) + S_CS_ + roomUrl_(room) + '</a><br />' : '') +
    '<b'+S_F11_+'0f2547">카카오톡 채널</b> <a href="' + KAKAO_CHAT_URL + S_CS_ + KAKAO_CHAT_URL + '</a></div>' +
    overlapHtml_(1) +
    '<p'+S_F01_+'12px 0 0;' + N48S_ + '">' + REPORT_48H_KO + '</p>';
  var text = subject + '\n\n' + plainOf_(bodyHtml);
  var mail = sendNoticeMail_(to, subject, text, bodyHtml, '내 강의실 열기', '');
  return { ok: !!mail.sent, mail: mail };
}
/* 진행 중(대기·배정·확정)인 레벨테스트를 연락처 숫자만으로 찾습니다. 30일이 지난 신청은 봐 주지 않습니다. */
function activeLevelTest_(contact) {
  var ct = phoneKey_(contact), now = Date.parse(nw_().replace(' ', 'T')), hit = null;
  if (ct.length < 4) return null;
  rd_(S_LT_).forEach(function (l) {
    if (hit || !/^(waiting|matched|confirmed)$/.test(String(l.status)) || phoneKey_(l.contact) !== ct) return;
    var at = Date.parse(String(l.createdAt || '').replace(' ', 'T'));
    if (!(at && now && now - at > 30 * 864e5)) hit = l;
  });
  return hit;
}
function submitLevelTest_(p) {
  return locked_(function () {
    var name = String(p.name || '').trim();
    var contact = String(p.contact || '').trim();
    if (name.length < 2) return NF_(S_NR_);
    if (dg_(contact).length < 4) return NF_('contact required');

    /* 무료 레벨테스트는 연락처(숫자만)당 선생님 한 분·진행 중 신청 1건만(2026-12-22 대표님 지시).
       같은 연락처에 대기·배정·확정 상태의 신청이 있으면 새로 만들지 않고 안내만 돌려줍니다. */
    var act = activeLevelTest_(contact);
    if (act) {
      var tn = String(act.matchedTeacherName || act.requestedTeacherName || '');
      var ast = String(act.status);
      var stKo = ast === 'confirmed' ? '시간 확정' : (ast === 'matched' ? '선생님 배정 · 확정 전' : '선생님 배정 대기');
      return {
        ok: false, error: 'active_leveltest',
        activeTest: { testId: act.testId, status: ast, teacherName: tn },
        message: '이미 ' + (tn ? tn + ' 선생님과 ' : '') + '진행 중인 무료 레벨테스트가 있습니다. (' +
          (tn ? tn + ' · ' : '') + act.testId + ' · ' + stKo + ') ' +
          (tn ? tn + ' 선생님 가능 시간 안에서 시간을 바꾸거나 ' : '') +
          '다른 선생님으로 바꾸려면 샤온잉글리쉬 카카오톡 채널로 문의해 주세요.'
      };
    }

    var prefs = parsePrefs_(p.prefs);
    var minutes = Number(p.duration) || 30;
    /* 이미 잡힌 레벨테스트 날짜·시간은 서버에서도 거절합니다(2026-12-28) — 화면 ltBusy 와 같은 규칙. */
    var busy = ltBusyList_(), clash = null, nowStr = nw_();
    for (var pi = 0; pi < prefs.length && !clash; pi++) clash = ltHit_(busy, ltWhen_(prefs[pi], nowStr));
    if (clash) {
      var cl = clash.date.slice(5).replace('-', '/') + ' ' + clash.time;
      return { ok: false, error: 'slot_taken', slot: cl, message: '이미 다른 레벨테스트가 잡혀 있는 시간입니다. (' + cl + ' KST)' };
    }
    var testId = seqId_(S_LT_, 'testId', 'LT', 'testId');
    /* 첫화면 Best Teacher 카드에서 신청했으면 그 선생님으로 접수합니다(자동 매칭보다 우선). */
    var requested = null;
    if (p.teacherId) {
      var rt = findTeacherById_(p.teacherId);
      if (rt && tr_(rt.approved)) requested = rt;
    }
    var match = requested ? { teacher: requested, pref: (prefs[0] || {}) } : matchTeacher_(p.teacherType, p.program, prefs, minutes, p.subjects);
    var teacher = match ? match.teacher : null;
    var pref = match ? match.pref : (prefs[0] || {});

    /* 수업 대상(학습자) — learnerSame: Y 신청자 본인(기본) / N 자녀·가족 수업 */
    var sameL = !(p.learnerSame === false || /^(N|0|false|family)$/i.test(String(p.learnerSame || '')));
    var row = {
      testId: testId,
      name: name,
      contact: contact,
      preferredTime: dayLabel_(pref.weekday) ? (dayLabel_(pref.weekday) + ' ' + pref.time) : '',
      program: p.program || '',
      matchedTeacherId: teacher ? teacher.teacherId : '',
      matchedTeacherName: teacher ? teacher.name : '',
      status: teacher ? 'matched' : 'waiting',
      createdAt: nw_(),
      studentPin: pinOf_(contact),
      teacherType: p.teacherType || '',
      prefs: JSON.stringify(prefs),
      matchedAt: teacher ? nw_() : '',
      note: String(p.note || '').slice(0, 500),
      updatedAt: nw_(),
      requestedTeacherId: requested ? String(requested.teacherId) : '',
      requestedTeacherName: requested ? String(requested.name || '') : '',
      /* 결과지 받을 학생 이메일 — 비어 있으면 강사가 결과지 화면에서 채울 수 있습니다. */
      email: eo_(p.email || p.studentEmail),
      /* 희망 정규 수업 — 시작일·요일·시간(1개월 고정 시간표의 기준) */
      prefStart: String(p.prefStart || '').slice(0, 10),
      prefDays: list_(p.prefDays).join(','),
      prefTime: String(p.prefTime || '').slice(0, 5),
      prefWeekly: Number(p.prefWeekly) || list_(p.prefDays).length || 0,
      prefMinutes: Number(p.prefMinutes) === 50 ? 50 : 30,
      learnerSame: sameL ? 'Y' : 'N',
      learnerName: sameL ? '' : String(p.learnerName || '').trim().slice(0, 40),
      learnerRelation: sameL ? '' : (String(p.learnerRelation || '').trim().slice(0, 20) || '자녀'),
      learnerAge: String(p.learnerAge || '').trim().slice(0, 40)
    };
    append_(S_LT_, row);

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
      notify = { sent: false, reason: 'error', error: eMsg_(err) };
    }
    /* 배정된 강사에게도 즉시 영문 알림 — 6시간 안에 [대기·매칭]에서 시간을 확정하도록.
       학생 연락처·이메일은 넣지 않고 이름·분야·희망 시간(KST)·메모만 보냅니다.
       메일 실패는 신청 저장에 영향을 주지 않습니다. */
    var notifyTeacher = null;
    if (teacher) {
      try {
        notifyTeacher = teacherLevelTestNotifyMail_(row, prefs, teacher);
      } catch (err2) {
        notifyTeacher = { sent: false, reason: 'error', error: String((err2 && err2.message) || err2) };
      }
    }
    rf_();

    var saved = publicTest_(row);
    saved.prefRank = pref.rank || '';
    saved.waiting = !teacher;
    return {
      ok: true,
      levelTest: saved,
      matched: !!teacher,
      notify: notify,
      notifyTeacher: notifyTeacher,
      message: teacher
        ? teacher.name + ' 강사님이 배정되었습니다.'
        : '조건에 맞는 대기 강사가 없어 매칭 대기로 접수되었습니다.'
    };
  });
}

/* ------------------------------------------------------------------ */
/* 1:1 비밀 문의 + 온라인 수업 협약서 (2026-12-17 대표님 지시)        */
/*   · 학생·학부모: 이름/연락처/제목/내용 + 4자리 비밀번호로 글을 남기고, */
/*     목록은 가림 처리된 이름·제목만 보이며 비밀번호로 본인 글+답변을 봅니다. */
/*   · 강사: 로그인한 상태로 영어 문의를 남기고 자기 글과 답변을 포털에서 봅니다. */
/*   · 새 문의는 대표님(4tutors2@gmail.com)께 알림 메일로 바로 갑니다.          */
/* ------------------------------------------------------------------ */
var INQUIRY_NOTIFY_TO = S_ADM_;
var INQUIRY_MAX = 40;          /* 목록에 보여 줄 최근 글 수 */

function maskName_(v) { var s = String(v == null ? '' : v).trim(); return s ? s.charAt(0) + '＊＊＊' : ''; }
function maskTitle_(v) { var s = String(v == null ? '' : v).trim(); return s.length > 14 ? s.slice(0, 14) + '…' : s; }

/* 목록·열람에 내보내는 모양 — f=false 면 이름·제목을 가리고 본문·답변을 비웁니다. */
function inquiryOut_(r, f) {
  return {
    inquiryId: String(r.inquiryId || ''),
    kind: String(r.kind || '') === 'teacher' ? 'teacher' : 'student',
    title: f ? String(r.title || '') : maskTitle_(r.title),
    name: f ? String(r.name || '') : maskName_(r.name),
    contact: f ? String(r.phone || '') : '',
    email: f ? String(r.email || '') : '',
    body: f ? String(r.body || '') : '',
    reply: f ? String(r.reply || '') : '',
    status: String(r.status || '') === 'done' ? 'done' : 'wait',
    createdAt: String(r.createdAt || ''),
    repliedAt: String(r.replyAt || ''),
    teacherName: String(r.teacherName || '')
  };
}

function findInquiry_(id) { return findRow_(S_INQ_, S_IID_, id); }

/* 비밀번호는 글 번호를 섞어 hash_ 로 저장합니다(원문은 저장하지 않음). */
function inquiryPw_(pw, id) { return hash_(String(pw || '').trim() + '|' + String(id)); }

function submitInquiry_(p) {
  var kind = String(p.kind || '') === 'teacher' ? 'teacher' : 'student';
  return locked_(function () {
    var title = String(p.title || '').trim().slice(0, 80);
    var body = String(p.body || '').trim().slice(0, 2000);
    if (title.length < 2) return NF_('title');
    if (body.length < 5) return NF_('body');
    var t = null, name = '', phone = '', email = '', pw = '', tid = '';
    if (kind === 'teacher') {
      t = tLogin_(p);
      if (!t) return lp_();
      name = String(t.name || '').slice(0, 40);
      phone = String(t.phone || '').slice(0, 40);
      email = eo_(t.email);
      tid = String(t.teacherId || '');
    } else {
      name = String(p.name || '').trim().slice(0, 40);
      phone = String(p.phone || '').trim().slice(0, 40);
      email = eo_(p.email);
      pw = String(p.pw || '').trim();
      if (!name) return NF_('name');
      if (!/^[0-9]{4}$/.test(pw)) return NF_('pw');
      if (dg_(phone).length < 4 && !email) return NF_('contact');
    }
    /* 버튼 연타 — 같은 사람이 같은 제목·내용을 10분 안에 두 번 올리면 새로 넣지 않습니다. */
    var dup = null, now = Date.now();
    rd_(S_INQ_).forEach(function (r) {
      if (dup || String(r.kind || 'student') !== kind || String(r.title) !== title || String(r.body) !== body) return;
      if (dg_(r.phone) !== dg_(phone) && String(r.email || '') !== String(email || '')) return;
      var at = Date.parse(String(r.createdAt || '').replace(' ', 'T'));
      if (!isNaN(at) && Math.abs(now + 9 * 3600000 - at) < 600000) dup = r;
    });
    if (dup) return { ok: true, duplicate: true, inquiry: inquiryOut_(dup, true), mail: { sent: false, reason: 'duplicate' } };
    var id = seqId_(S_INQ_, S_IID_, 'QN', S_IID_);
    var row = {
      inquiryId: id, kind: kind, name: name, phone: phone, email: email, title: title, body: body,
      pw: pw ? inquiryPw_(pw, id) : '', status: 'wait', reply: '', replyAt: '',
      createdAt: nw_(), teacherId: tid, teacherName: kind === 'teacher' ? name : '', updatedAt: nw_()
    };
    append_(S_INQ_, row);
    var mail = null;
    try { mail = inquiryNotifyMail_(row); } catch (err) { mail = { sent: false, reason: 'error' }; }
    return { ok: true, inquiry: inquiryOut_(row, true), mail: mail };
  });
}

function inquiryList_(p) {
  var kind = String(p.kind || '') === 'teacher' ? 'teacher' : 'student';
  var rows = rd_(S_INQ_).filter(function (r) { return String(r.kind || 'student') === kind; });
  if (kind === 'teacher') {
    var t = tLogin_(p);
    if (!t) return lp_();
    rows = rows.filter(function (r) { return String(r.teacherId) === String(t.teacherId); });
  }
  rows = rows.slice(-INQUIRY_MAX).reverse();
  return {
    ok: true, kind: kind,
    inquiries: rows.map(function (r) { return inquiryOut_(r, kind === 'teacher'); }),
    waiting: rows.filter(function (r) { return String(r.status) !== 'done'; }).length
  };
}

/* 비밀번호(학생) 또는 강사 로그인으로 본인 글 + 관리자 답변을 엽니다. */
function inquiryView_(p) {
  var row = findInquiry_(p.inquiryId);
  if (!row) return NF_('not_found');
  if (String(row.kind || 'student') === 'teacher') {
    var t = tLogin_(p);
    if (!t || String(row.teacherId) !== String(t.teacherId)) return lp_();
  } else if (String(row.pw || '') !== inquiryPw_(p.pw, row.inquiryId)) {
    return NF_('pw');
  }
  return { ok: true, inquiry: inquiryOut_(row, true) };
}

/* 관리자 — 전체 문의(답변 대기 먼저)와 답변 달기. */
function adminInquiries_(p) {
  if (!ck_(p)) return NP_();
  var all = rd_(S_INQ_).map(function (r) { return inquiryOut_(r, true); });
  all.sort(function (a, b) {
    if (a.status !== b.status) return a.status === 'wait' ? -1 : 1;
    return String(b.createdAt).localeCompare(String(a.createdAt));
  });
  return {
    ok: true, inquiries: all.slice(0, 60), total: all.length,
    waiting: all.filter(function (r) { return r.status !== 'done'; }).length
  };
}

function adminReply_(p) {
  if (!ck_(p)) return NP_();
  var id = String(p.inquiryId || '');
  var reply = String(p.reply || '').trim().slice(0, 2000);
  if (!reply) return NF_('reply');
  var row = findInquiry_(id);
  if (!row) return NF_('not_found');
  var saved = updateById_(S_INQ_, S_IID_, id, { reply: reply, status: 'done', replyAt: nw_(), updatedAt: nw_() }) || row;
  var mail = null;
  if (eo_(saved.email)) {
    try { mail = inquiryReplyMail_(saved); } catch (err) { mail = { sent: false, reason: 'error' }; }
  }
  return { ok: true, inquiry: inquiryOut_(saved, true), mail: mail };
}

/* 대표님 알림 메일 — 새 문의가 들어오면 바로 보냅니다. */
function inquiryNotifyMail_(row) {
  var isT = String(row.kind) === 'teacher';
  var subject = '[샤온 문의] ' + (isT ? '강사' : '학생·학부모') + ' 1:1 문의 — ' + String(row.name || '') + ' · ' + String(row.title || '');
  var rows = [
    ['구분', isT ? '강사 문의' : '학생·학부모 문의'],
    ['이름', String(row.name || '')],
    ['연락처', String(row.phone || '') || '-'],
    ['이메일', String(row.email || '') || '-'],
    ['제목', String(row.title || '')],
    ['번호', String(row.inquiryId || '') + ' · ' + String(row.createdAt || '') + ' (KST)']
  ];
  var bodyHtml = '<p'+S_F01_+S_F15_+'1:1 문의</b>가 들어왔습니다.</p>' + tbRows_(rows) +
    S_DIV_ + S1_ + '">' +
    String(row.body || '').split('\n').join('<br />') + '</div>' +
    S_P_ + S4_ + '">글쓴이는 비밀번호(강사는 로그인)로 답변을 확인합니다.</p>';
  var text = subject + '\n\n' + plainOf_(bodyHtml) + '\n\n' + ADMIN_INQUIRIES_URL;
  return send1_(INQUIRY_NOTIFY_TO, subject, text, {
    htmlBody: mailShell_(subject, bodyHtml, '관리자 화면에서 답변하기', ADMIN_INQUIRIES_URL),
    name: BRAND.ko, replyTo: BRAND.email, cc: NOTIFY_CC
  });
}

/* 이메일을 남긴 글쓴이에게 답변을 메일로도 알려 줍니다. */
function inquiryReplyMail_(row) {
  var to = eo_(row.email);
  if (!to) return { sent: false, reason: S_NEM_ };
  var subject = '[샤온 답변] ' + String(row.title || '');
  var bodyHtml = S_P12B_ + esc_(String(row.name || '')) + '</b> 님, 문의하신 내용에 답변이 등록되었습니다.</p>' +
    tbRows_([['문의', String(row.title || '')], ['내용', String(row.body || '').slice(0, 600)]]) +
    S_DIV_ + S1_ + '">' +
    esc_(String(row.reply || '')).split('\n').join('<br />') + '</div>' +
    S_P_ + S4_ + '">사이트 문의 게시판에서도 비밀번호로 다시 보실 수 있습니다.</p>';
  var text = subject + '\n\n' + plainOf_(bodyHtml) + '\n\n' + SITE_URL + '#/home';
  return send1_(to, subject, text, { htmlBody: mailShell_(subject, bodyHtml, '사이트 열기', SITE_URL + '#/home'), name: BRAND.ko, replyTo: BRAND.email });
}

/* ------------------------------------------------------------------ */
/* 온라인 수업 협약서 — 강사 동의 기록                                */
/* ------------------------------------------------------------------ */
var AGREEMENT_VERSION = '2026-12-17';
function teacherAgree_(p) {
  var t = tLogin_(p);
  if (!t) return lp_();
  if (!(p.accept === true || String(p.accept) === 'true' || String(p.accept) === '1')) return NF_('accept');
  var saved = upT_(t.teacherId, { agreedAt: nw_(), agreementVer: AGREEMENT_VERSION }) || t;
  return { ok: true, teacher: tv_(saved), agreementVer: AGREEMENT_VERSION };
}

/* 규정 표(①~⑤) HTML — 학생 필독 안내와 강사 첫 수업 메일이 함께 씁니다. */
function tb2_(rows) {
  return TB_ + rows.map(function (r) {
    return '<tr><th style="text-align:left;padding:8px 10px 8px 0;color:#0f2547'+S_F05_+'800;white-space:nowrap;vertical-align:top;'+S_F06_+'">' +
      esc_(r[0]) + '</th><td style="padding:8px 0;'+S_F17_+';'+S_F06_+S_F09_+'65">' + esc_(r[1]) + '</td></tr>';
  }).join('') + '</table>';
}

/* 강사 규정(영문) — 첫 수업 메일과 협약서가 같은 문장을 씁니다. */
var CLASS_RULES_EN_ = [
  ['1. No-show / late penalty', 'Join 5 minutes before class. No unannounced lateness over 5 minutes and no no-shows. If it repeats you are removed from new assignments and that class is not paid.'],
  ['2. 2-week handover notice', 'Never stop a class you have started on your own. If you must leave, tell the director at least 2 weeks ahead and hand the class over.'],
  ['3. No direct contact / poaching', 'Do not collect a student’s personal contact, contact them privately or teach them outside ShaOn. If found, the contract ends at once and unpaid pay is held.'],
  ['4. Post-class report', 'Right after every class, record the attendance and leave your feedback for the student.'],
  ['5. Payday', 'Pay covers classes completed 1st–last day of the month and is sent on the 5th of the next month.'],
  ['6. Sign the agreement', 'Open Teacher Portal → 📝 Class agreement and tick “I agree” before your first class. Class cannot start before that.']
];

/* 예약의 수업 요일 전체(영문 'Tue/Wed/Thu') — b.days('화,수,목'·'2,3,4')에 같은 시간의 희망 요일(prefs)을
   더합니다. 2026-12-29: 화·수·목 주 3회 학생의 첫 수업 메일이 첫 요일(Tue)만 적던 것을 고침. */
function classDaysEn_(b) {
  var out = [], tm = hhmm_(b && b.time);
  function add(n) { if (n >= 0 && n <= 6 && out.indexOf(n) < 0) out.push(n); }
  String((b && b.days) || '').split(/[,\s\/·]+/).forEach(function (tok) {
    if (!tok) return;
    if (/^[0-6]$/.test(tok)) { add(Number(tok)); return; }
    var i = '일월화수목금토'.indexOf(tok.charAt(0));
    if (i >= 0) add(i);
  });
  parsePrefs_(b && b.prefs).forEach(function (p) {
    if (p && hasDay_(p.weekday) && (!tm || hhmm_(p.time) === tm)) add(Number(p.weekday));
  });
  return out.map(function (n) { return DAY_LABEL_EN[n] || ''; }).filter(Boolean).join('/');
}

/* 첫 정규 수업이 배정·확정된 강사에게 — 축하 + 핵심 규정 + 협약서 링크. */
function teacherClassMail_(b, t) {
  try {
    var to = eo_(t && t.email);
    if (!to) return { sent: false, reason: S_NEM_ };
    var name = String(t.name || '');
    var when = (classDaysEn_(b) + ' ' + String(b.time || '')).trim();
    var subject = '[샤온 수업] Congratulations on your first class — ' + String(b.studentName || '') + (when ? ' (' + when + ' KST)' : '');
    var rows = [
      ['Teacher', name],
      ['Student', String(b.studentName || '')],
      ['Class time (KST)', when || 'To be confirmed'],
      ['Class length', String(b.duration || '') + ' min']
    ];
    var room = teacherRoom_(t && t.teacherId);
    if (room) rows.push(['Classroom (fixed link)', roomUrl_(room)]);
    var bodyHtml = '<p'+S_F01_+'0 0 12px">Hello <b>' + esc_(name) + '</b>,</p>' +
      S_P_ + S3_ + '">Congratulations — your <b>first regular class is booked</b>. Please read the rules and sign the class agreement before class.</p>' +
      tbRows_(rows) + overlapHtml_(0) +
      S_F14_+'margin:14px 0 0;padding:12px 14px;border-radius:10px;'+S_F10_+'e9fbf2'+S_F21_+'17a673;color:#0b3d2e'+S_F09_+'65"><b>📚 Before the first class — upload the class textbook for this student.</b><br />Open Teacher Portal → <b>📁 Teaching materials → 📤 Material for students</b>, upload the class textbook for ' + esc_(String(b.studentName || 'your student')) + ' before the first class and keep <b>[✉️ Email this material to the student]</b> ticked, so the student can download and print it in <b>My Classroom → 📎 Materials</b>. Our own books ('+S_F07_+'· '+S_F12_+') are assigned with [📚 Assign] as view-only on screen.</div>' +
      S_F14_+'margin:14px 0 0">' + tb2_(CLASS_RULES_EN_) + '</div>';
    var text = subject + '\n\n' + plainOf_(bodyHtml) + '\n\nTeacher Portal: ' + SITE_URL + '#/teacher';
    return send1_(to, subject, text, {
      htmlBody: mailShell_(subject, bodyHtml, 'Open Class Agreement', SITE_URL + '#/teacher'),
      name: BRAND.ko, replyTo: BRAND.email
    });
  } catch (err) {
    return mailErr_(err);
  }
}

/* 배정된 정규 수업의 강사에게 첫 수업 메일을 수업당 한 번만 보냅니다. */
function teacherClassNotify_(b) {
  if (!b || !b.matchedTeacherId || String(b.teacherMailAt || '')) return null;
  var t = findTeacherById_(String(b.matchedTeacherId));
  if (!t) return null;
  var mail = teacherClassMail_(b, t);
  if (mail && mail.sent) updateById_(S_BK_, S_BID_, b.bookingId, { teacherMailAt: nw_() });
  return mail;
}

/* ------------------------------------------------------------------ */
/* 강사 포털                                                          */
/* ------------------------------------------------------------------ */
/* 같은 인자 반복을 줄이는 짧은 이름 (api.js 100KB 한도) */
function kstNow_(f) { return Utilities.formatDate(new Date(), S_ASIA_, f); }
function upT_(id, patch) { return updateById_(S_TC_, S_TID_, id, patch); }
function tRows_() { return rd_(S_TC_); }
function tLogin_(p) { return findTeacherByLogin_(p.login, p.pin); }
function findTeacherByLogin_(login, pin) {
  var rows = tRows_();
  var id = String(login || '').trim().toLowerCase();
  for (var i = 0; i < rows.length; i++) {
    var t = rows[i];
    if (String(t.login || '').trim().toLowerCase() === id && String(t.pin) === String(pin || '').trim()) return t;
  }
  return null;
}

function tv_(t) {
  var pv = payoutOf_(t);
  return {
    teacherId: t.teacherId,
    name: t.name,
    email: t.email || '',
    type: t.type,
    subjects: list_(t.subjects),
    availableDays: list_(t.availableDays),
    availableSlots: list_(t.availableSlots),
    availability: av_(t),
    standby: isOn_(t.standby) ? 'ON' : 'OFF',
    approved: tr_(t.approved),
    activeCount: activeCountOf_(t.teacherId),
    login: t.login || '',
    kakaoId: t.kakaoId || '',
    phone: t.phone || '',
    photo: String(t.photo || ''),
    strengths: String(t.strengths || ''),
    appeal: String(t.appeal || ''),
    career: String(t.career || ''),
    featuredOnHome: featuredFlag_(t),
    place: t.place || '',
    createdAt: t.createdAt || '',
    /* 수취 계좌 — 강사 본인 포털과 관리자 화면에만 나갑니다(publicTeachers_·pool_ 에는 없음). */
    payoutMethod: pv.payoutMethod,
    payoutAccount: pv.payoutAccount,
    payoutHolder: pv.payoutHolder,
    /* 온라인 수업 협약서 동의 여부 — 강사 포털 첫 화면 안내와 [📝 협약서] 탭이 이 값을 봅니다. */
    agreedAt: String(t.agreedAt || ''),
    agreementVer: String(t.agreementVer || '')
  };
}

function teacherBookings_(teacherId) {
  return rd_(S_BK_).filter(function (b) {
    return String(b.matchedTeacherId) === String(teacherId) && ACTIVE_STATUS[String(b.status)];
  }).map(function (b) {
    var o = publicBooking_(b);
    o.studentContact = b.studentContact;
    o.prefs = parsePrefs_(b.prefs);
    o.note = noteEn_(o.note);
    return o;
  });
}

function teacherTests_(teacherId) {
  return rd_(S_LT_).filter(function (l) {
    return String(l.matchedTeacherId) === String(teacherId) && ACTIVE_STATUS[String(l.status)];
  }).map(function (l) {
    var o = publicTest_(l);
    o.note = noteEn_(o.note);
    /* 강사 화면에는 학생 연락처·이메일을 내보내지 않습니다(직거래 방지).
       결과지는 서버가 저장된 이메일로 보내므로 강사는 주소를 몰라도 됩니다. */
    o.hasEmail = !!eo_(l.email);
    o.reportSentAt = String(l.reportSentAt || '');
    o.reportTo = String(l.reportTo || '');
    o.report = parseReport_(l.reportJson);
    return o;
  });
}

/* 강사가 쓴 결과지(JSON) — 잘못된 값은 빈 객체로. */
function parseReport_(v) {
  if (!v) return null;
  try {
    var o = JSON.parse(String(v));
    return (o && typeof o === 'object') ? o : null;
  } catch (err) { return null; }
}

function teacherLogin_(p) {
  var t = tLogin_(p);
  if (!t) return NFM_('login_or_pin', '강사 ID 또는 PIN이 맞지 않습니다.');
  /* 승인 전(대기)에도 로그인은 됩니다 — 포털에 ‘원장님 승인 대기’ 안내만 보이고
     수업·레벨테스트·교재는 열리지 않습니다. (학생 연락처가 담긴 목록은 내보내지 않습니다.) */
  if (!tr_(t.approved)) {
    return {
      ok: true, pending: true,
      teacher: tv_(t),
      bookings: [],
      levelTests: [],
      message: '원장님 승인 대기 중입니다. 승인되면 홈페이지·시간표에 노출되고'+S_F04_
    };
  }
  return {
    ok: true,
    teacher: tv_(t),
    bookings: teacherBookings_(t.teacherId),
    levelTests: teacherTests_(t.teacherId),
    comments: teacherComments_(t.teacherId)
  };
}

function teacherStatus_(p) {
  var t = tLogin_(p);
  if (!t) return lp_();
  if (!tr_(t.approved)) {
    return { ok: true, pending: true, teacher: tv_(t), bookings: [], levelTests: [], comments: [] };
  }
  return {
    ok: true,
    teacher: tv_(t),
    bookings: teacherBookings_(t.teacherId),
    levelTests: teacherTests_(t.teacherId),
    comments: teacherComments_(t.teacherId)
  };
}

function setStandby_(p) {
  var t = tLogin_(p);
  if (!t) return lp_();
  if (!tr_(t.approved)) return NF_(S_NAP_);
  var standby = isOn_(p.standby) ? 'ON' : 'OFF';
  upT_(t.teacherId, { standby: standby });
  return { ok: true, standby: standby, teacher: tv_(upT_(t.teacherId, { standby: standby }) || t) };
}

/* 강사가 자기 프로필(사진·강점)을 저장합니다. 첫화면 Best Teacher 카드에 그대로 나옵니다.
   · 사진은 브라우저에서 줄여서 보낸 작은 data URL(또는 주소)입니다. 시트 한 칸 한도(50,000자)를 넘지 않게 막습니다. */
var PHOTO_LIMIT = 48000;
function setTeacherProfile_(p) {
  var t = tLogin_(p);
  if (!t) return lp_();
  if (!tr_(t.approved)) return NF_(S_NAP_);
  var patch = { updatedAt: nw_() };
  if (p.photo !== undefined) {
    var photo = String(p.photo || '').trim();
    if (photo.length > PHOTO_LIMIT) return NFM_('photo_too_large', '사진이 너무 큽니다. 더 작은 사진으로 올려 주세요.');
    patch.photo = photo;
  }
  if (p.strengths !== undefined) patch.strengths = String(p.strengths || '').slice(0, 160);
  if (p.appeal !== undefined) patch.appeal = appealOf_(p.appeal);
  if (p.career !== undefined) patch.career = String(p.career || '').slice(0, 40);
  /* 메신저 ID — 카카오톡과 LINE 을 한 칸에 함께 적을 수 있습니다(예: Kakao: myid / LINE: myline). */
  if (p.kakaoId !== undefined) patch.kakaoId = String(p.kakaoId || '').slice(0, 60);
  if (p.phone !== undefined) patch.phone = String(p.phone || '').slice(0, 30);
  if (p.place !== undefined) patch.place = String(p.place || '').slice(0, 60);
  /* 이메일 필수(2026-12-24 대표님 지시) — 비었거나 형식이 틀리면 저장하지 않습니다. */
  if (p.email !== undefined) {
    var em = String(p.email || '').trim().slice(0, 120);
    if (!em) return NFM_(S_ER_, S_EM1_);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return NFM_('email_format', S_EM2_);
    patch.email = em;
  }
  /* 수취 계좌 — 강사가 직접 등록합니다. 형식이 틀리면 저장하지 않고 이유를 돌려줍니다. */
  var pv = payoutPatch_(p);
  if (pv && pv.error) return NF_(pv.error);
  if (pv && pv.patch) Object.assign(patch, pv.patch);
  /* 표시 이름 — 학생 화면·첫화면 Best Teacher 카드에 그대로 나오는 이름입니다.
     · 본명 대신 활동명(예: Teacher Gi)을 써도 됩니다. 강사 ID(login)·PIN 은 그대로라 로그인은 바뀌지 않습니다.
     · 빈 이름으로는 바꿀 수 없고(다른 칸만 저장), 60자를 넘으면 거절합니다(조용히 잘라 저장하지 않음). */
  if (p.name !== undefined) {
    var newName = String(p.name === null ? '' : p.name).replace(/\s+/g, ' ').trim();
    if (!newName) return NFM_('name_empty', '표시 이름을 입력해 주세요.');
    if (newName.length > 60) return NFM_('name_too_long', '표시 이름은 60자까지 쓸 수 있습니다.');
    patch.name = newName;
  }
  availPatch_(patch, p);
  var saved = upT_(t.teacherId, patch) || t;
  return { ok: true, teacher: tv_(saved) };
}

/* 강사가 스스로 PIN 을 바꿉니다 — 강사 ID + 지금 쓰는 PIN 이 맞아야 합니다.
   · 새 PIN 은 숫자 4자리. 앞자리 0('0225')이 사라지지 않도록 시트 PIN 칸을 텍스트로 먼저 잡습니다.
   · 관리자(원장님)가 모르는 사이에 바뀌지 않도록 현재 PIN 을 반드시 함께 받습니다. */
function changeTeacherPin_(p) {
  var t = tLogin_(p);
  if (!t) return NFM_('login_or_pin', '강사 ID 또는 현재 PIN이 맞지 않습니다.');
  if (!tr_(t.approved)) return NFM_(S_NAP_, '아직 정식 등재가 완료되지 않은 강사입니다. 원장님께 등재를 요청해 주세요.');
  var newPin = String(p.newPin === undefined || p.newPin === null ? '' : p.newPin).trim();
  if (!/^[0-9]{4}$/.test(newPin)) return NFM_('pin_format', '새 PIN은 숫자 4자리입니다.');
  if (newPin === String(t.pin === undefined || t.pin === null ? '' : t.pin).trim()) {
    return NFM_('pin_same', '지금 쓰는 PIN과 다른 번호로 바꿔 주세요.');
  }
  return locked_(function () {
    var saved = upT_(t.teacherId, { pin: newPin });
    if (!saved) return NF_(S_TNF_);
    return { ok: true, pinChanged: true, message: 'PIN을 바꿨습니다. 다음 로그인부터 새 PIN으로 들어오세요.' };
  });
}

/* 관리자가 강사별로 첫화면 노출을 켜고 끕니다. */
function adminSetFeatured_(p) {
  if (!ck_(p)) return NP_();
  var id = String(p.teacherId || '');
  if (!id) return NF_(S_TIR_);
  var on = tr_(p.on) || isOn_(p.on) || String(p.on) === 'true';
  var saved = upT_(id, { featuredOnHome: on ? 'TRUE' : 'FALSE', updatedAt: nw_() });
  if (!saved) return NF_(S_TNF_);
  var v = tv_(saved);
  v.featuredOnHome = on;
  return { ok: true, teacher: v };
}

function setAvailability_(p) {
  var t = tLogin_(p);
  if (!t) return lp_();
  if (!tr_(t.approved)) return NF_(S_NAP_);
  var patch = { updatedAt: nw_() };
  availPatch_(patch, p);
  if (p.availableDays) patch.availableDays = list_(p.availableDays).join(',');
  if (p.availableSlots) patch.availableSlots = list_(p.availableSlots).join(',');
  if (p.subjects) patch.subjects = list_(p.subjects).join(',');
  var saved = upT_(t.teacherId, patch) || t;
  return { ok: true, teacher: tv_(saved) };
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

/* 강사 개인 자료함(P0-4) — 파일은 드라이브 「샤온잉글리쉬 강사자료/{teacherId}」에 한 번만 올립니다. */
var TEACHER_FILES_FOLDER = '샤온잉글리쉬 강사자료';
var FILE_MAX_ = 2097152;
var FILE_EXT_ = /\.(pdf|jpe?g|png|webp|gif|docx?|pptx?|xlsx?|txt|hwpx?|mp3|m4a|wav)$/i;
var FILE_MIME_ = /^(application\/(pdf|msword|vnd\..*|x-hwp|x-hwpx|hwp\+zip)|image\/(jpe?g|png|webp|gif)|text\/plain|audio\/(mpeg|mp4|wav|x-wav|m4a|x-m4a))$/i;
var STD_OK_ = { matched: 1, confirmed: 1, active: 1, teacher_confirmed: 1, invoiced: 1, paid: 1 };
var BAD_TYPE_ = '허용되지 않는 형식입니다. PDF·이미지·문서(hwp·hwpx 포함)·음원만 올릴 수 있습니다.';
var BIG_FILE_ = '파일은 2MB 이하만 가능합니다. 큰 파일은 드라이브 링크로 올려 주세요.';
var FILE_AUTH_ = '강사 로그인 또는 관리자 확인이 필요합니다.';

function teacherFolder_(tid) {
  var it = DriveApp.getFoldersByName(TEACHER_FILES_FOLDER), root = it.hasNext() ? it.next() : DriveApp.createFolder(TEACHER_FILES_FOLDER), sub = root.getFoldersByName(tid);
  return sub.hasNext() ? sub.next() : root.createFolder(tid);
}
function fileMimeOk_(name, mime) {
  if (!FILE_EXT_.test(String(name || ''))) return '';
  var m = String(mime || '').split(';')[0].trim().toLowerCase();
  if (m && m !== 'application/octet-stream' && !FILE_MIME_.test(m)) return '';
  return m;
}
function fileAuth_(p) {
  if (p.login && p.pin) { var t = teacherAuth_(p); if (t) return { tid: t.teacherId, name: String(t.name || ''), t: t }; }
  if (ck_(p)) return { tid: 'admin', name: '관리자', admin: true };
  return null;
}
function studentList_(tid) {
  var map = {}, out = [];
  function add(c, n, b) {
    var k = phoneKey_(c); if (!k) return;
    var o = map[k];
    if (!o) { o = map[k] = { contact: dg_(c), name: String(n || ''), enrollmentId: String(b || '') }; out.push(o); }
    else { if (!o.name && n) o.name = n; if (!o.enrollmentId && b) o.enrollmentId = b; }
  }
  rd_(S_BK_).forEach(function (b) { if ((!tid || String(b.matchedTeacherId) === String(tid)) && STD_OK_[String(b.status)]) add(b.studentContact, b.studentName, b[S_BID_]); });
  rd_('Files').forEach(function (f) { if (!f.deletedAt && String(f.scope) !== 'teacher_library' && f.studentContact && (!tid || String(f.teacherId) === String(tid))) add(f.studentContact, '', ''); });
  rd_('FileLinks').forEach(function (l) { if (tr_(l.active) && (!tid || String(l.teacherId) === String(tid))) add(l.studentContact, '', l.bookingId); });
  return out;
}
function myStudentsOk_(a, cs) {
  if (a.admin) return true;
  var ok = {};
  studentList_(a.tid).forEach(function (s) { ok[phoneKey_(s.contact)] = 1; });
  for (var i = 0; i < cs.length; i++) if (!ok[phoneKey_(cs[i])]) return false;
  return true;
}
function legacyOwnerOk_(a, f) {
  if (!f) return false;
  if (a.admin) return true;
  if (f.teacherId) return String(f.teacherId) === a.tid;
  if (f.uploadedBy && String(f.uploadedBy).trim().toLowerCase() === String(a.name || '').trim().toLowerCase()) return true;
  var ok = false;
  rd_(S_BK_).forEach(function (b) { if (samePhone_(b.studentContact, f.studentContact) && STD_OK_[String(b.status)] && String(b.matchedTeacherId) === a.tid) ok = true; });
  return ok;
}
function ownsFile_(a, row) { return !!row && !row.deletedAt && (a.admin || String(row.teacherId || '') === a.tid || (!row.teacherId && legacyOwnerOk_(a, row))); }
function linkMaterial_(a, row, contacts, note, bid) {
  var links = rd_('FileLinks'), out = [], owner = String(a.admin ? (row.teacherId || 'admin') : a.tid);
  contacts.forEach(function (c) {
    c = dg_(c); if (!c) return;
    var hit = null;
    for (var i = 0; i < links.length; i++) if (String(links[i].fileId) === String(row.fileId) && samePhone_(links[i].studentContact, c)) { hit = links[i]; break; }
    if (hit) {
      if (!tr_(hit.active)) updateById_('FileLinks', 'linkId', hit.linkId, { active: 'TRUE', assignedAt: nw_(), assignedBy: a.name, note: note || hit.note || '' });
      out.push(hit.linkId);
    } else {
      var l = { linkId: 'L' + kstNow_(S_YY_) + rand_(4), fileId: row.fileId, teacherId: owner, studentContact: c, bookingId: String(bid || ''), assignedAt: nw_(), assignedBy: a.name, note: note || row.note || '', active: 'TRUE' };
      append_('FileLinks', l); links.push(l); out.push(l.linkId);
    }
  });
  return out;
}

function samePhone_(a, b) {
  var x = dg_(a), y = dg_(b);
  if (!x || !y) return false;
  if (x === y) return true;
  if (x.length >= 8 && y.length >= 8) return x.slice(-8) === y.slice(-8);
  return x.slice(-4) === y.slice(-4);
}

function fileRow_(r) {
  return {
    fileId: r.fileId || '', name: r.name || '', mime: r.mime || '', size: Number(r.size || 0),
    url: r.url || '', note: r.note || '', uploadedBy: r.uploadedBy || '', createdAt: r.createdAt || '',
    enrollmentId: r.enrollmentId || '', kind: r.kind || (r.bookId ? 'book' : (r.url ? 'link' : 'file')),
    bookId: r.bookId || '', emailSentAt: r.emailSentAt || '', emailTo: r.emailTo || '',
    teacherId: r.teacherId || '', scope: r.scope || '', linkId: r.linkId || ''
  };
}

/* 학생 화면 — 내 연락처에 연결된 자료 목록(FileLinks 연결 + 기존 직접 자료).
   강사·관리자 자격으로 부르면 그 강사 범위(관리자는 전체)의 자료를 내려줍니다. */
function studentFiles_(p) {
  var a = fileAuth_(p);
  if (a) {
    var tf = teacherFiles_(p);
    if (!tf.ok) return tf;
    var flat = p.studentContact ? [] : tf.library.slice();
    tf.students.forEach(function (s) {
      if (p.studentContact && !samePhone_(s.contact, p.studentContact)) return;
      s.links.forEach(function (l) { l.file.linkId = l.linkId; l.file.note = l.note || l.file.note; flat.push(l.file); });
      s.files.forEach(function (f) { flat.push(f); });
    });
    return { ok: true, files: flat };
  }
  var contact = dg_(p.studentContact);
  if (!contact) return NF_(S_SCR_);
  if (p.studentPin && dg_(p.studentPin) !== pinOf_(contact)) return NFM_('auth', 'PIN이 맞지 않습니다.');
  var out = [], seen = {};
  rd_('FileLinks').forEach(function (l) {
    if (!tr_(l.active) || !samePhone_(l.studentContact, contact)) return;
    var f = findRow_('Files', 'fileId', l.fileId);
    if (!f || f.deletedAt) return;
    var o = fileRow_(f); o.linkId = l.linkId; o.note = o.note || l.note; o.assignedAt = l.assignedAt;
    seen[f.fileId] = 1; out.push(o);
  });
  rd_('Files').forEach(function (r) {
    if (!r.deletedAt && String(r.scope) !== 'teacher_library' && samePhone_(r.studentContact, contact) && !seen[r.fileId]) out.push(fileRow_(r));
  });
  return { ok: true, files: out.sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); }) };
}

/* 강사·관리자 화면 — 파일·링크·교재 하나를 학생에게 올리기 (권한 검증 · 2MB · 화이트리스트) */
function uploadStudentFile_(p) {
  var a = fileAuth_(p);
  if (!a) return NFM_('auth', FILE_AUTH_);
  var contact = dg_(p.studentContact);
  if (!contact) return NF_(S_SCR_);
  if (!a.admin && !myStudentsOk_(a, [contact])) return NFM_('not_your_student', '담당 수강생에게만 올릴 수 있습니다.');
  var bookId = String(p.bookId || '').trim(), book = bookId ? bookById_(bookId) : null;
  if (bookId && !book) return NF_('unknown book: ' + bookId);
  var name = String(book ? book.title : (p.name || 'material')).slice(0, 120), note = String(p.note || '').slice(0, 200);
  var row = { fileId: 'F' + kstNow_(S_YY_) + rand_(4), studentContact: contact, enrollmentId: String(p.enrollmentId || ''), name: name, mime: book ? 'application/pdf' : '', size: 0, url: '', note: note, uploadedBy: String(p.uploadedBy || a.name || '').slice(0, 40), createdAt: nw_(), driveId: '', kind: book ? 'book' : 'file', bookId: book ? book.id : '', teacherId: a.tid, scope: 'student', deletedAt: '' };
  if (!book) {
    if (!p.dataUrl && p.url) {
      var linkUrl = String(p.url).trim();
      if (!/^https?:\/\//i.test(linkUrl) || linkUrl.length > 2000) return NFM_('bad_url', 'http:// 또는 https:// 주소만 넣을 수 있습니다.');
      row.url = linkUrl; row.kind = 'link';
    } else {
      var m = /^data:([^;]*);base64,([\s\S]*)$/.exec(String(p.dataUrl || ''));
      if (!m) return NF_('dataUrl required');
      var mime = fileMimeOk_(name, p.mime || m[1]);
      if (!mime) return NFM_('type_not_allowed', BAD_TYPE_);
      try {
        var bytes = Utilities.base64Decode(m[2]);
        if (bytes.length > FILE_MAX_) return NFM_('file_too_large', BIG_FILE_);
        var file = filesFolder_().createFile(Utilities.newBlob(bytes, mime, name));
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        row.mime = mime; row.size = bytes.length; row.url = 'https://drive.google.com/uc?export=download&id=' + file.getId(); row.driveId = file.getId(); row.kind = 'file';
      } catch (err) { return NF_(eMsg_(err)); }
    }
  }
  append_('Files', row);
  var res = { ok: true, file: fileRow_(row) };
  if (tr_(p.notify)) res.email = tr_(p.paid) ? sendMaterialMail_(p, row, book) : { sent: false, reason: 'not_paid' };
  return res;
}

/* 학습자료·교재 안내 메일 (화면 언어에 맞춰 국문 또는 영문) */
function sendMaterialMail_(p, row, book) {
  var to = String(p.studentEmail || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { sent: false, reason: S_NEM_ };
  var ko = String(p.lang || '') !== 'en';
  var student = String(p.studentName || '').slice(0, 40);
  var material = row.name;
  var what = book ? (ko ? '수업 교재' : 'Class textbook') : (ko ? '학습자료' : 'Learning material');
  var note = row.note ? ('<p'+S_F01_+'8px 0 0;'+S_F17_+';'+S_F08_+'4px">' + esc_(row.note) + '</p>') : '';
  /* 파닉스 교재 배정·자료 안내에는 종이책 구매 링크를 함께 보냅니다. */
  var wantCoupang = !!(p.includeCoupang || (book && book.series === 'phonics'));
  var subject = ko
    ? MAIL_TAG.lesson + ' ' + student + ' 님 ' + what + '가 도착했습니다 — ' + material
    : MAIL_TAG.lesson + ' ' + what + ' for ' + student + ' — ' + material;
  var body = S_P10_ + esc_(student) + (ko ? ' 님, 안녕하세요.' : ', hello.') + '</p>' +
    S_P10_ + (ko ? '샤온잉글리쉬에 ' + what + ' ' : 'Your ' + what.toLowerCase() + ' ') + '<b>' + esc_(material) + '</b>' +
    (ko ? '이(가) 올라왔습니다.' : ' is ready.') + '</p>' + note +
    S_P10_ + (ko ? '아래 버튼으로 <b>내 수업 → 학습자료</b>에서 펼쳐 보세요.' : 'Open <b>My Classroom → Materials</b> to read it.') + '</p>' +
    '<p'+S_F01_+'0;'+S_F02_+'2.5px">' + (ko ? '· 다운로드·인쇄는 막혀 있습니다(화면 열람만).' : '· Reading on screen only — download and print are off.') + ' · ' + BRAND.email + '</p>';
  if (wantCoupang && body.indexOf('coupang.com/vp/products/') < 0) body += coupangBlock_(ko);
  try {
    GmailApp.sendEmail(to, subject, subject + '\n' + SITE_URL, {
      htmlBody: mailShell_(subject, body, ko ? '학습자료 열기' : 'Open my materials'),
      name: BRAND.ko, replyTo: BRAND.email, bcc: BRAND.email
    });
    updateById_('Files', 'fileId', row.fileId, { emailSentAt: nw_(), emailTo: to });
    return { sent: true, to: to };
  } catch (err) {
    return { sent: false, reason: 'gmail', error: eMsg_(err) };
  }
}

/* 파닉스 교재 구매 안내 블록 — 본문에 이미 링크가 있으면 두 번 붙이지 않습니다. */
function coupangBlock_(ko) {
  if (!PHONICS_COUPANG.all) return '';
  var rows = [];
  if (PHONICS_COUPANG.all) rows.push([ko ? '와우파닉스 1~5권 (권 선택)' : S_F07_+'1–5 (choose a level)', PHONICS_COUPANG.all]);
  if (PHONICS_COUPANG.set) rows.push([ko ? '와우파닉스 1~4권 전권 세트' : S_F07_+'1–4 full set', PHONICS_COUPANG.set]);
  if (PHONICS_COUPANG.v5) rows.push([ko ? '와우파닉스 5권 속성 파닉스' : S_F07_+'5 · Speed Phonics', PHONICS_COUPANG.v5]);
  var lis = rows.map(function (r) {
    return '<li'+S_F01_+'5px 0"><a href="' + r[1] + S_STY_ + esc_(r[0]) + '</a>' +
      '<br /><span'+S_F11_+'7a859c;'+S_F08_+'2px">' + r[1] + '</span></li>';
  }).join('');
  return S_F14_+'margin:16px 0 0;'+S_F10_+'fff8e8'+S_F21_+'f0dfb6'+S_F03_+'4px 16px">' +
    S_F14_+S_F08_+'2px'+S_F05_+'800;color:#8a6410'+S_F20_+'6px">' + (ko ? '교재 구매 · 쿠팡' : 'BUY THE BOOKS · COUPANG') + '</div>' +
    '<ul style="' + S8_ + '">' + lis + '</ul>' +
    '<p'+S_F01_+'8px 0 0;'+S_F02_+'2px">' + (ko ? '쿠팡에서 ‘와우파닉스’로 검색하셔도 됩니다.' : 'You can also search “와우파닉스” in Coupang.') + '</p></div>';
}

/* 공통 메일 틀 — 네이비·골드
   href 를 주면 단추가 그 주소로 갑니다(새 강사 알림은 관리자 강사 리스트 직행 링크). */
function mailShell_(title, bodyHtml, btnText, href) {
  var link = String(href || SITE_URL);
  return S_F14_+'margin:0;padding:0;'+S_F10_+'eef2f9">' +
    S_F14_+'max-width:560px;margin:0 auto;padding:28px 18px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif">' +
    S_F14_+S_F10_+'0f2547;border-radius:16px 16px 0 0;padding:22px 24px;color:#fff">' +
    S_F14_+S_F08_+'2px;letter-spacing:.18em;color:#d9b566'+S_F05_+'700">SHAON ENGLISH</div>' +
    S_F14_+S_F08_+'9px'+S_F05_+'800;margin-top:6px">' + esc_(title) + S_DD_ +
    S_F14_+S_F10_+'fff;padding:24px;border-radius:0 0 16px 16px'+S_F18_+';'+S_F08_+'5px'+S_F09_+'7">' + bodyHtml +
    (btnText ? S_F14_+'margin:22px 0 4px"><a href="' + link + '" style="' + BTN_ + '">' + esc_(btnText) + ' →</a></div>' : '') +
    S_F14_+'margin-top:18px;padding-top:14px;border-top:1px solid #e6ebf3;'+S_F02_+'2px">' + BRAND.ko + ' · ' + BRAND.en + ' · ' + BRAND.email + '</div>' +
    '</div></div></div>';
}

function esc_(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* 자료 삭제 — 권한 확인(소유 강사·관리자) 후 soft delete(deletedAt) + 연결 해제 + 드라이브 정리. */
function deleteStudentFile_(p) {
  var a = fileAuth_(p);
  if (!a) return NFM_('auth', FILE_AUTH_);
  var id = String(p.fileId || ''), hit = id ? findRow_('Files', 'fileId', id) : null;
  if (!hit || hit.deletedAt) return NF_('not found');
  if (!ownsFile_(a, hit)) return NFM_('forbidden', '이 자료를 삭제할 권한이 없습니다.');
  updateById_('Files', 'fileId', id, { deletedAt: nw_() });
  rd_('FileLinks').forEach(function (l) { if (String(l.fileId) === id && tr_(l.active)) updateById_('FileLinks', 'linkId', l.linkId, { active: 'FALSE' }); });
  try {
    var did = String(hit.driveId || ''), mm = !did && /[?&]id=([^&]+)/.exec(String(hit.url || ''));
    if (mm) did = mm[1];
    if (did && !rd_('Files').some(function (r) { return String(r.fileId) !== id && !r.deletedAt && String(r.driveId) === did; })) DriveApp.getFileById(did).setTrashed(true);
  } catch (e1) {}
  return { ok: true };
}

/* 강사 자료함 + 담당 학생별 연결 목록 (teacherFiles) — 관리자는 전체 조회 */
function teacherFiles_(p) {
  var a = fileAuth_(p);
  if (!a) return NFM_('auth', FILE_AUTH_);
  var lib = rd_('Files').filter(function (r) { return !r.deletedAt && String(r.scope) === 'teacher_library' && (a.admin || String(r.teacherId) === a.tid); });
  var links = rd_('FileLinks').filter(function (l) { return tr_(l.active) && (a.admin || String(l.teacherId) === a.tid); });
  var libMap = {}, cnt = {};
  lib.forEach(function (r) { libMap[r.fileId] = r; });
  links.forEach(function (l) { cnt[l.fileId] = (cnt[l.fileId] || 0) + 1; });
  var library = lib.map(function (r) { var o = fileRow_(r); o.linkCount = cnt[r.fileId] || 0; return o; }).sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
  var legacyAll = rd_('Files').filter(function (r) { return !r.deletedAt && String(r.scope) !== 'teacher_library'; });
  var students = studentList_(a.admin ? '' : a.tid).map(function (s) {
    var sl = links.filter(function (l) { return samePhone_(l.studentContact, s.contact); }).map(function (l) {
      var f = libMap[l.fileId];
      if (!f) return null;
      var fo = fileRow_(f); fo.linkId = l.linkId; fo.note = l.note || fo.note; fo.assignedAt = l.assignedAt;
      return { linkId: l.linkId, fileId: l.fileId, note: l.note || '', assignedAt: l.assignedAt || '', assignedBy: l.assignedBy || '', file: fo };
    }).filter(Boolean);
    var legacy = legacyAll.filter(function (f) { return samePhone_(f.studentContact, s.contact) && (a.admin || legacyOwnerOk_(a, f)); }).map(fileRow_);
    return { contact: s.contact, name: s.name, enrollmentId: s.enrollmentId, links: sl, files: legacy };
  });
  return { ok: true, admin: !!a.admin, library: library, students: students };
}

/* 내 자료함에 파일·링크 한 번만 올리기 (강사 로그인 필수) — 같은 URL은 중복 저장하지 않음 */
function teacherUploadMaterial_(p) {
  var a = fileAuth_(p);
  if (!a) return NF_('teacher_login');
  var name = String(p.name || '').slice(0, 120), note = String(p.note || '').slice(0, 200), url = String(p.url || '').trim(), tid = a.admin ? 'admin' : a.tid;
  var cs = list_(p.studentContacts || p.studentContact);
  if (!myStudentsOk_(a, cs)) return NFM_('not_your_student', '담당 수강생에게만 배정할 수 있습니다.');
  var libs = rd_('Files').filter(function (r) { return !r.deletedAt && String(r.scope) === 'teacher_library' && String(r.teacherId) === tid; });
  var row = null, isNew = true;
  if (!p.dataUrl && url) {
    if (!/^https?:\/\//i.test(url) || url.length > 2000) return NFM_('bad_url', 'http:// 또는 https:// 주소만 넣을 수 있습니다.');
    for (var i = 0; i < libs.length; i++) if (String(libs[i].url) === url) { row = libs[i]; isNew = false; break; }
    if (isNew) row = { fileId: 'F' + kstNow_(S_YY_) + rand_(4), name: name || url.slice(0, 120), url: url, note: note, uploadedBy: a.name, createdAt: nw_(), kind: 'link', teacherId: tid, scope: 'teacher_library' };
  } else {
    var m = /^data:([^;]*);base64,([\s\S]*)$/.exec(String(p.dataUrl || ''));
    if (!m) return NF_('dataUrl required');
    if (!name) name = 'material';
    var mime = fileMimeOk_(name, p.mime || m[1]);
    if (!mime) return NFM_('type_not_allowed', BAD_TYPE_);
    var bytes;
    try { bytes = Utilities.base64Decode(m[2]); } catch (e0) { return NF_('file_decode'); }
    if (bytes.length > FILE_MAX_) return NFM_('file_too_large', BIG_FILE_);
    row = { fileId: 'F' + kstNow_(S_YY_) + rand_(4), name: name, mime: mime, size: bytes.length, note: note, uploadedBy: a.name, createdAt: nw_(), kind: 'file', teacherId: tid, scope: 'teacher_library' };
    try {
      var file = teacherFolder_(tid).createFile(Utilities.newBlob(bytes, mime, name));
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      row.driveId = file.getId(); row.url = 'https://drive.google.com/uc?export=download&id=' + row.driveId;
    } catch (e1) { return NF_(eMsg_(e1)); }
  }
  if (isNew) append_('Files', row);
  var res = { ok: true, file: fileRow_(row) };
  if (cs.length) res.linkIds = linkMaterial_(a, row, cs, note, p.bookingId);
  return res;
}

/* 자료 1개를 담당 학생 여러 명에게 연결(재업로드 없음) */
function teacherAssignMaterial_(p) {
  var a = fileAuth_(p);
  if (!a) return NF_('teacher_login');
  var fileId = String(p.fileId || ''), row = fileId ? findRow_('Files', 'fileId', fileId) : null;
  if (!row || row.deletedAt) return NF_('not_found');
  if (!a.admin && (String(row.scope) !== 'teacher_library' || String(row.teacherId) !== a.tid)) return NFM_('forbidden', '내 자료만 배정할 수 있습니다.');
  var cs = list_(p.studentContacts || p.studentContact);
  if (!cs.length) return NF_(S_SCR_);
  if (!myStudentsOk_(a, cs)) return NFM_('not_your_student', '담당 수강생에게만 배정할 수 있습니다.');
  return { ok: true, fileId: fileId, linkIds: linkMaterial_(a, row, cs, String(p.note || '').slice(0, 200), p.bookingId) };
}

/* 연결만 해제 — 자료함 항목·드라이브 파일은 그대로 둡니다. */
function teacherUnassignMaterial_(p) {
  var a = fileAuth_(p);
  if (!a) return NF_('teacher_login');
  var id = String(p.linkId || ''), hit = id ? findRow_('FileLinks', 'linkId', id) : null;
  if (!hit) return NF_('not_found');
  if (!a.admin && String(hit.teacherId) !== a.tid) return NFM_('forbidden', '내 연결만 해제할 수 있습니다.');
  updateById_('FileLinks', 'linkId', id, { active: 'FALSE' });
  return { ok: true, linkId: id };
}

/* 배정된 학생이 수업방에서 PDF 열기 — PIN 확인 후 드라이브 바이트를 내려줍니다. */
function studentMaterialPdf_(p) {
  var fileId = String(p.fileId || ''), row = fileId ? findRow_('Files', 'fileId', fileId) : null;
  if (!row || row.deletedAt) return NF_('not_found');
  var a = fileAuth_(p), ok = !!a && (a.admin || String(row.teacherId) === a.tid || String(row.scope) !== 'teacher_library'), who = a ? (a.admin ? 'admin' : 'teacher') : '';
  if (!ok) {
    var contact = dg_(p.studentContact), pin = dg_(p.studentPin || ''), name = String(p.studentName || '').replace(/\s/g, '');
    if (!contact || pin !== pinOf_(contact)) return NFM_('auth', 'PIN 확인에 실패했습니다.');
    var owns = rd_('FileLinks').some(function (l) { return String(l.fileId) === fileId && tr_(l.active) && samePhone_(l.studentContact, contact); }) || (String(row.scope) !== 'teacher_library' && samePhone_(row.studentContact, contact));
    var inBk = rd_(S_BK_).some(function (b) { return samePhone_(b.studentContact, contact) && String(b.studentPin) === pin && (!name || String(b.studentName).replace(/\s/g, '') === name); });
    if (!owns || !inBk) return NFM_('auth', '이 자료를 열 권한이 없습니다.');
    who = 'student';
  }
  if (!row.driveId) return NFM_('external', '링크로 열어야 하는 자료입니다.');
  try {
    var bytes = DriveApp.getFileById(row.driveId).getBlob().getBytes();
    return { ok: true, fileId: fileId, name: row.name, mime: row.mime || 'application/octet-stream', total: bytes.length, base64: Utilities.base64Encode(bytes), who: who };
  } catch (err) { return NF_(eMsg_(err)); }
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
  { id: 'tb-wp1', series: 'phonics', vol: 1, title: '와우파닉스 1권 · 알파벳 음가', titleEn: S_F07_+'1 · Alphabet sounds', fileName: '와우파닉스-1권.pdf', pages: 84 },
  { id: 'tb-wp2', series: 'phonics', vol: 2, title: '와우파닉스 2권 · 단모음', titleEn: S_F07_+'2 · Short vowels', fileName: '와우파닉스-2권.pdf', pages: 84 },
  { id: 'tb-wp3', series: 'phonics', vol: 3, title: '와우파닉스 3권 · 장모음', titleEn: S_F07_+'3 · Long vowels', fileName: '와우파닉스-3권.pdf', pages: 80 },
  { id: 'tb-wp4', series: 'phonics', vol: 4, title: '와우파닉스 4권 · 이중자음', titleEn: S_F07_+'4 · Consonant blends', fileName: '와우파닉스-4권.pdf', pages: 88 },
  { id: 'tb-wp5', series: 'phonics', vol: 5, title: '와우파닉스 5권 · 속성 파닉스', titleEn: S_F07_+'5 · Speed phonics', fileName: '와우파닉스-5권.pdf', pages: 108 },
  { id: 'tb-ah1', series: 'hangeul', vol: 1, title: '안녕, 한글! 초급 1', titleEn: S_F12_+' Beginner 1', fileName: '안녕한글-초급1.pdf', pages: 36 },
  { id: 'tb-ah2', series: 'hangeul', vol: 2, title: '안녕, 한글! 초급 2', titleEn: S_F12_+' Beginner 2', fileName: '안녕한글-초급2.pdf', pages: 40 },
  { id: 'tb-ah3', series: 'hangeul', vol: 3, title: '안녕, 한글! 중급 1', titleEn: S_F12_+' Intermediate 1', fileName: '안녕한글-중급1.pdf', pages: 24 },
  { id: 'tb-ah4', series: 'hangeul', vol: 4, title: '안녕, 한글! 중급 2', titleEn: S_F12_+' Intermediate 2', fileName: '안녕한글-중급2.pdf', pages: 24 },
  { id: 'tb-ah5', series: 'hangeul', vol: 5, title: '안녕, 한글! 고급 1', titleEn: S_F12_+' Advanced 1', fileName: '안녕한글-고급1.pdf', pages: 24 },
  { id: 'tb-ah6', series: 'hangeul', vol: 6, title: '안녕, 한글! 고급 2', titleEn: S_F12_+' Advanced 2', fileName: '안녕한글-고급2.pdf', pages: 28 }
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
  var t = tLogin_(p);
  if (!t) return null;
  if (!tr_(t.approved)) return null;
  return t;
}

function bookCatalog_(p) {
  var t = teacherAuth_(p);
  if (!t) {
    var raw = tLogin_(p);
    if (raw && !tr_(raw.approved)) {
      return NFM_('pending', '원장님 승인 후'+S_F04_);
    }
    return NF_(S_TLG_);
  }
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
  if (!book) return NF_('unknown book: ' + String(p.bookId || ''));

  var allowed = false, who = '';
  var t = teacherAuth_(p);
  if (t) { allowed = true; who = 'teacher'; }
  if (!allowed && p.studentName && p.studentPin) {
    var name = String(p.studentName).replace(/\s/g, '');
    var pin = dg_(p.studentPin);
    var contact = dg_(p.studentContact);
    var owns = rd_('Files').some(function (r) {
      return String(r.bookId || '') === book.id && samePhone_(r.studentContact, contact);
    });
    var inBookings = rd_(S_BK_).some(function (b) {
      return String(b.studentName).replace(/\s/g, '') === name && String(b.studentPin) === pin &&
        samePhone_(b.studentContact, contact);
    });
    if (owns && inBookings) { allowed = true; who = 'student'; }
  }
  if (!allowed) {
    var rawT = tLogin_(p);
    if (rawT && !tr_(rawT.approved)) {
      return NFM_('pending', '원장님 승인 후'+S_F04_);
    }
    return NFM_('auth', '교재 열람 권한이 없습니다. 강사 로그인 또는 배정된 수강생으로 다시 들어와 주세요.');
  }

  var file = bookFile_(book);
  if (!file) return NFM_('file_missing', '교재 파일이 아직 드라이브 폴더에 없습니다. (' + book.fileName + ')');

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
    return NF_(eMsg_(err));
  }
}

/* ------------------------------------------------------------------ */
/* 수업 리뷰 + 다음 수업 안내 자동 메일                               */
/* ------------------------------------------------------------------ */
function sendLessonReview_(p) {
  var t = teacherAuth_(p);
  /* 관리자 화면에서 피드백을 쓸 때는 관리자 비밀번호로 발송합니다. */
  if (!t && ck_(p)) {
    t = { teacherId: 'admin', name: String(p.teacherName || '원장님'), approved: 'TRUE' };
  }
  if (!t) return NF_(S_TLG_);
  var to = String(p.studentEmail || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return NF_(S_NEM_);
  var contact = dg_(p.studentContact);
  var student = String(p.studentName || '').slice(0, 40);
  if (contact) {
    var known = rd_(S_BK_).some(function (b) { return samePhone_(b.studentContact, contact); }) ||
      rd_('Files').some(function (r) { return samePhone_(r.studentContact, contact); });
    if (!known) return NFM_('unknown_student', '이 강사에게 배정된 수강생이 아닙니다.');
  }
  var ko = String(p.lang || '') !== 'en';
  var dateText = String(p.date || '');
  var stars = Math.max(0, Math.min(5, Number(p.stars || 0)));
  var exprs = Array.isArray(p.expressions) ? p.expressions.slice(0, 5) : [];
  var summary = String(p.summary || '').slice(0, 800);
  var next = String(p.next || '').slice(0, 400);
  var teacherName = String((t.name || p.teacherName || '')).slice(0, 40);

  var exprHtml = exprs.filter(function (x) { return x && x.en; }).map(function (x) {
    return '<li'+S_F01_+'4px 0"><b>' + esc_(x.en) + '</b>' + (x.ko ? ' — ' + esc_(x.ko) : '') + '</li>';
  }).join('');
  var starsText = stars ? ('★'.repeat(stars) + '☆'.repeat(5 - stars)) : '';
  var subject = ko
    ? MAIL_TAG.lesson + ' ' + student + ' 님 수업 리뷰 · 다음 수업 안내 (' + dateText + ')'
    : MAIL_TAG.lesson + ' Class review & next lesson for ' + student + ' (' + dateText + ')';

  var T2 = ko ? { a: '오늘 수업은 이랬어요', b: '오늘의 표현', c: '다음 수업 안내', d: '다음 시간에 봬요. 오늘도 수고하셨어요!', e: ' 수업 · 담당 ' }
    : { a: 'TODAY\u2019S CLASS', b: 'EXPRESSIONS', c: 'NEXT LESSON', d: 'See you in the next class — well done today!', e: ' class · ' };
  var html = '<p'+S_F01_+'0 0 4px;'+S_F02_+'2.5px">' + esc_(dateText) + T2.e + esc_(teacherName) + '</p>' +
    (starsText ? '<p'+S_F01_+'6px 0 14px;color:#d9a021;'+S_F08_+'7px;letter-spacing:2px">' + starsText + '</p>' : '') +
    S_DIV_ + FB2_ + '">'+S_F14_ + H2_ + '">' + T2.a + '</div>'+S_F14_+'color:#1c2740">' + esc_(summary).split('\n').join('<br />') + S_DD_ +
    (exprHtml ? S_F14_+'margin:0 0 14px">'+S_F14_ + H2_ + '">' + T2.b + '</div><ul style="' + S8_ + '">' + exprHtml + '</ul></div>' : '') +
    (next ? S_DIV_ + YB_ + '">'+S_F14_ + H2G_ + '">' + T2.c + '</div><div>' + esc_(next).split('\n').join('<br />') + S_DD_ : '') +
    '<p'+S_F01_+'14px 0 0;'+S_F17_+'">' + T2.d + '</p>';
  if (p.includeCoupang && html.indexOf('coupang.com/vp/products/') < 0) html += coupangBlock_(ko);
  try {
    GmailApp.sendEmail(to, subject, subject + '\n' + SITE_URL, {
      htmlBody: mailShell_(subject, html, ko ? '내 수업 보기' : 'Open my classroom'),
      name: BRAND.ko, replyTo: BRAND.email, bcc: BRAND.email
    });
    return { ok: true, sent: true, to: to };
  } catch (err) {
    return NFM_('gmail', eMsg_(err));
  }
}

/* ------------------------------------------------------------------ */
/* 주별 2줄 코멘트 — 관리자 ‘한 달 코멘트’ 로 모입니다               */
/* ------------------------------------------------------------------ */
function mondayOf_(iso) {
  var d = new Date(String(iso || nw_()).slice(0, 10) + 'T00:00:00+09:00');
  if (isNaN(d.getTime())) d = new Date();
  var wd = (d.getDay() + 6) % 7;   /* 월=0 */
  d.setDate(d.getDate() - wd);
  return Utilities.formatDate(d, S_ASIA_, 'yyyy-MM-dd');
}

function saveLessonComment_(p) {
  var t = teacherAuth_(p);
  if (!t && ck_(p)) t = { teacherId: 'admin', name: String(p.teacherName || '원장님'), approved: 'TRUE' };
  if (!t) return NF_(S_TLG_);
  var cut = function (v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n); };
  var l1 = cut(p.line1, 200), l2 = cut(p.line2, 200), sum = cut(p.summary, 600);
  if (!sum) sum = cut((l1 + ' ' + l2).replace(/^\s+|\s+$/g, ''), 600);   /* 예전 2줄 코멘트 호출도 받아 줍니다 */
  if (sum.length < COMMENT_MIN_) return NFM_('comment_required', 'Please submit the mandatory class comment before marking this class complete.');
  var st = cut(p.strength, 400), co = cut(p.correction, 400), hw = cut(p.homework, 400);
  var date = String(p.date || '').slice(0, 10) || kstNow_('yyyy-MM-dd');
  var tm = hhmm_(p.classTime || p.time || ''), bid = String(p.bookingId || '');
  syncCommentHead_();
  var patch = {
    teacherName: t.name, studentName: cut(p.studentName, 40), studentContact: dg_(p.studentContact),
    enrollmentId: String(p.enrollmentId || ''), bookingId: bid, date: date, week: mondayOf_(date),
    line1: l1 || cut(st || sum, 200), line2: l2 || cut(co || hw, 200),
    summary: sum, strength: st, correction: co, homework: hw, month: date.slice(0, 7),
    classTime: tm, minutes: Number(p.minutes) || 0
  };
  /* 같은 강사·같은 수업(bookingId)·같은 날짜·시간의 커멘트가 있으면 새 행 대신 고칩니다. */
  var prev = bid ? rd_(S_CMT_).filter(function (r) {
    return String(r.teacherId) === String(t.teacherId) && String(r.bookingId) === bid
      && String(r.date || '').slice(0, 10) === date && String(r.classTime || '') === tm;
  })[0] : null;
  if (prev) {
    updateById_(S_CMT_, 'commentId', prev.commentId, patch);
    return { ok: true, updated: true, comment: Object.assign({}, prev, patch) };
  }
  var row = Object.assign({ commentId: 'C' + kstNow_(S_YY_) + rand_(3), teacherId: t.teacherId, createdAt: nw_() }, patch);
  append_(S_CMT_, row);
  return { ok: true, comment: row };
}

/* Comments 탭 머리글에 새 칸(요약·잘한 점…)이 없으면 뒤에 붙입니다(기존 12칸은 그대로). */
function syncCommentHead_() {
  var sh = sheet_(S_CMT_), head = headerOf_(sh);
  var add = SHEETS.Comments.filter(function (h) { return head.indexOf(h) < 0; });
  if (add.length) sh.getRange(1, head.length + 1, 1, add.length).setValues([add]);
}

/* 강사 화면 — 최근 45일 안에 내가 쓴 수업 커멘트(오늘 수업 커멘트 미작성 확인용). */
function teacherComments_(teacherId) {
  var from = Utilities.formatDate(new Date(Date.now() - 45 * 864e5), S_ASIA_, 'yyyy-MM-dd');
  return rd_(S_CMT_).filter(function (r) { return String(r.teacherId) === String(teacherId) && String(r.date || '') >= from; });
}

function monthComments_(p) {
  if (!ck_(p)) return NP_();
  var month = String(p.month || kstNow_('yyyy-MM')).slice(0, 7);
  var rows = rd_(S_CMT_).filter(function (r) { return String(r.date).slice(0, 7) === month; });
  rows.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
  return { ok: true, month: month, comments: rows };
}

/* 월말 리뷰(관리자) — 학생 × 월(YYYY-MM)로 수업 커멘트를 날짜순 자동 집계합니다.
   student(이름 또는 bookingId)를 주면 그 학생만. 화면(app.js)이 이 결과로
   한글·영문 월말 리포트 문구(수업 횟수·주요 학습 내용·잘한 점·보완 포인트·다음 달 방향)를 만듭니다. */
function monthlyReview_(p) {
  if (!ck_(p)) return NP_();
  var month = String(p.month || kstNow_('yyyy-MM')).slice(0, 7), want = String(p.student || '').trim();
  var g = {}, keys = [];
  rd_(S_CMT_).forEach(function (r) {
    if (String(r.date || '').slice(0, 7) !== month) return;
    if (want && String(r.studentName) !== want && String(r.bookingId) !== want) return;
    /* 학생 단위로 묶기 — 예전 2줄 코멘트(bookingId 없음)도 이름+연락처로 같은 학생 묶입니다. */
    var k = phoneKey_(r.studentContact) ? String(r.studentName || '') + '|' + phoneKey_(r.studentContact) : String(r.bookingId || r.studentName || '');
    if (!g[k]) { g[k] = []; keys.push(k); }
    g[k].push(r);
  });
  var out = keys.map(function (k) {
    var rows = g[k].sort(function (a, b) { return (a.date + ' ' + (a.classTime || '')).localeCompare(b.date + ' ' + (b.classTime || '')); });
    var un = function (f) { var s = {}, o = []; rows.forEach(function (r) { var v = String(f(r) || '').trim(); if (v && !s[v]) { s[v] = 1; o.push(v); } }); return o; };
    return {
      key: k, name: String(rows[0].studentName || ''), teacher: un(function (r) { return r.teacherName; }).join(' / '),
      count: rows.length, dates: rows.map(function (r) { return String(r.date || ''); }),
      items: rows.map(function (r) { return { d: String(r.date || ''), t: String(r.classTime || ''), su: String(r.summary || r.line1 || ''), st: String(r.strength || ''), co: String(r.correction || r.line2 || ''), hw: String(r.homework || '') }; }),
      learned: un(function (r) { return r.summary || r.line1; }), strengths: un(function (r) { return r.strength; }),
      focus: un(function (r) { return r.correction || r.line2; }), next: un(function (r) { return r.homework; })
    };
  });
  out.sort(function (a, b) { return a.name.localeCompare(b.name); });
  return { ok: true, month: month, reviews: out };
}

var COMMENT_MIN_ = 15;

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
  /* 비밀값이 서버 속성에 들어 있는지만 알려 줍니다(값 자체는 내보내지 않음). */
  out.adminPin = adminPin_() ? 'set' : 'MISSING — 속성 ADMIN_PIN 을 넣어 주세요';
  out.inviteCode = inviteCode_() ? 'set' : 'MISSING — 속성 INVITE_CODE 를 넣어 주세요';
  out.version = VERSION;
  return out;
}

/* ------------------------------------------------------------------ */
/* 관리자                                                             */
/* ------------------------------------------------------------------ */
/* 관리자 비밀번호는 ScriptProperties 의 ADMIN_PIN 하나만 봅니다(코드에 기본값 없음). */
function adminPin_() {
  var v = '';
  try { v = PropertiesService.getScriptProperties().getProperty(PROP_ADMIN_PIN) || ''; } catch (err) { v = ''; }
  return String(v).trim();
}

function ck_(p) {
  var want = adminPin_();
  if (!want) return false;                    // 서버에 비밀번호가 없으면 아무도 관리자로 못 들어옵니다
  return String(p.adminPin || '').trim() === want;
}

/* 관리자 로그인 확인 — 시트·메일 권한 없이 속성만 읽어 바로 답합니다.
   사이트(app.js)는 관리자 로그인 때 이 action 으로 비밀번호가 맞는지 확인하고,
   맞으면 그 값을 이 탭 메모리에만 두었다가 관리자 요청에 함께 보냅니다. */
function adminCheck_(p) {
  if (!adminPin_()) return NFM_('admin_pin_unset', '서버 속성 ADMIN_PIN 이 설정되지 않았습니다.');
  if (!ck_(p)) return NP_();
  return { ok: true, version: VERSION };
}

/* 통합 관리판(미니앱) — 해당 행의 status 칸 1칸만 변경 (2026-12-29).
   · 관리자 PIN 확인(adminCheck_) 통과 필수.
   · sheet 는 Bookings·LevelTests 만, status 는 각 시트의 허용값만.
   · status 칸 하나만 setValue — PIN·studentPin·계좌 등 다른 칸·서식은 건드리지 않고,
     어떤 메일도 보내지 않습니다. */
function adminSetStatus_(p) {
  /* 미니앱은 pin 으로 보냅니다 — adminCheck_ 는 adminPin 칸을 봅니다. */
  var ac = adminCheck_({ adminPin: p.pin || p.adminPin });
  if (!ac.ok) return ac;
  var st = String(p.status || '');
  var sh = String(p.sheet || '');
  var id = String(p.id || '');
  var c = String({
    Bookings: 'bookingId waiting matched confirmed paid active paused done cancelled',
    LevelTests: 'testId waiting matched confirmed done merged auto_cleared removed cancelled'
  }[sh] || '').split(' ');
  if (c.length < 2) return NF_('sheet');
  if (!id) return NF_('id');
  if (c.indexOf(st) < 1) return NF_('status');
  return locked_(function () {
    var hit = findRow_(sh, c[0], id);
    if (!hit) return NF_('not found');
    var s = sheet_(sh);
    var col = headerOf_(s).indexOf('status') + 1;
    s.getRange(hit._row, col).setValue(st);
    return { ok: true, id: id, status: st, sheet: sh };
  });
}

/* 관리자 화면에서 학생 나이·학년 한 칸만 저장(2026-12-31) — LevelTests.learnerAge / Bookings.studentAge.
   관리자 PIN 확인 필수 · 그 칸 하나만 setValue · 메일 0건. */
function adminSetAge_(p) {
  if (!ck_(p)) return NP_();
  var sh = p.sheet || '', id = p.id || '', lt = sh === S_LT_;
  var col = lt ? 'learnerAge' : (sh === S_BK_ ? 'studentAge' : '');
  if (!col || !id) return NF_('b');
  var age = String(p.age || '').slice(0, 40);
  var hit = findRow_(sh, lt ? 'testId' : S_BID_, id);
  if (!hit) return NF_('not found');
  var s = sheet_(sh), c = headerOf_(s).indexOf(col) + 1;
  if (!c) return NF_('c');
  s.getRange(hit._row, c).setValue(age);
  return { ok: true };
}

/* 관리자 비밀번호 변경 — 지금 비밀번호(adminPin)를 확인한 뒤 ScriptProperties 의 ADMIN_PIN 을
   새 값(newPin)으로 바꿉니다. 숫자 4~12자리(앞뒤 공백 무시), 새 값은 응답에 돌려주지 않습니다.
   편집기 화면에 들어가지 못할 때 쓰는 경로입니다. */
function adminSetAdminPin_(p) {
  if (!adminPin_()) return NFM_('admin_pin_unset', '서버 속성 ADMIN_PIN 이 설정되지 않았습니다.');
  if (!ck_(p)) return NP_();
  var next = String(p.newPin == null ? '' : p.newPin).trim();
  if (!/^[0-9]{4,12}$/.test(next)) return NFM_('pin_format', '관리자 비밀번호는 숫자 4~12자리입니다.');
  if (next === adminPin_()) return NFM_('same_pin', '지금 비밀번호와 같습니다.');
  PropertiesService.getScriptProperties().setProperty(PROP_ADMIN_PIN, next);
  return { ok: true, length: next.length };
}

/* ------------------------------------------------------------------ */
/* 초대코드 — 지인 강사가 스스로 등록                                  */
/*   · 코드는 ScriptProperties 에 둡니다(INVITE_CODE). 없으면 기본값.  */
/*   · 코드를 공개하는 API 는 없습니다 — 검증은 서버 안에서만 합니다.  */
/* ------------------------------------------------------------------ */
function codeKey_(s) {
  return String(s == null ? '' : s).replace(/\s+/g, '').toUpperCase();
}

/* 초대코드는 ScriptProperties 의 INVITE_CODE 만 봅니다 — 코드에 기본값(대체값)을 두지 않습니다.
   값이 비어 있으면 초대 등록은 모두 거절됩니다(대표님이 관리자 화면에서 코드를 정한 뒤 열립니다). */
function inviteCode_() {
  var v = '';
  try { v = PropertiesService.getScriptProperties().getProperty(PROP_INVITE) || ''; } catch (err) { v = ''; }
  return codeKey_(v);
}

function adminSetInviteCode_(p) {
  if (!ck_(p)) return NP_();
  var code = codeKey_(p.code);
  if (code.length < 4 || code.length > 24) return NF_('code must be 4-24 letters/numbers');
  PropertiesService.getScriptProperties().setProperty(PROP_INVITE, code);
  return { ok: true, inviteCode: code };
}

/* 관리자만 읽을 수 있는 현재 초대코드 — 시트 권한이 없어도 ScriptProperties 만으로 답합니다. */
function adminGetInviteCode_(p) {
  if (!ck_(p)) return NP_();
  return { ok: true, inviteCode: inviteCode_() };
}

/* 초대코드가 맞으면 강사를 approved=FALSE(원장님 승인 대기)로 명부에 바로 올립니다.
   · 관리자 화면(🧑‍🏫 강사 등재·대기)에 즉시 나타나고, 대표님이 [승인]을 눌러야
     홈페이지 Best Teacher·레벨테스트/수강신청 시간표·수업용 교재가 열립니다.
   · 등록되는 순간 대표님(TEACHER_NOTIFY_TO)께 알림 메일을 보냅니다(실패해도 등록은 그대로). */
function inviteRegisterTeacher_(p) {
  if (codeKey_(p.code) !== inviteCode_()) return NFM_('invite_code', '초대코드가 맞지 않습니다.');
  return locked_(function () {
    var name = String(p.name || '').trim();
    var login = String(p.login || '').trim().toLowerCase();
    var pin = String(p.pin || '').trim();
    if (name.length < 1) return NF_(S_NR_);
    if (!/^[a-z0-9._-]{3,20}$/.test(login)) return NFM_('login_format', '강사 ID는 영문·숫자 3~20자입니다.');
    if (!/^[0-9]{4}$/.test(pin)) return NFM_('pin_format', 'PIN은 숫자 4자리입니다.');
    /* 이메일 필수(2026-12-24 대표님 지시) — 이메일 없이는 가입(초대 등록)할 수 없습니다. */
    var email = String(p.email || '').trim().slice(0, 120);
    if (!email) return NFM_(S_ER_, S_EM1_);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NFM_('email_format', S_EM2_);
    var rows = tRows_();
    var dup = rows.filter(function (t) { return String(t.login || '').toLowerCase() === login; });
    if (dup.length) return NFM_(S_LAU_, '이미 쓰고 있는 강사 ID입니다.');

    var cols = availCols_(p.availability);

    var teacherId = 'T' + kstNow_(S_YY_);
    var row = {
      teacherId: teacherId,
      name: name,
      /* 이메일 — 승인 안내·수업·리마인더 메일을 보낼 주소(가입 시 필수). */
      email: email,
      type: p.type || 'ph',
      subjects: list_(p.subjects).join(','),
      availableDays: cols.availableDays,
      availableSlots: cols.availableSlots,
      standby: isOn_(p.standby === undefined ? 'ON' : p.standby) ? 'ON' : 'OFF',
      pin: pin,
      approved: false,
      activeCount: 0,
      createdAt: nw_(),
      login: login,
      kakaoId: String(p.kakaoId || '').slice(0, 60),
      phone: String(p.phone || '').slice(0, 30),
      availabilityJson: cols.availabilityJson,
      place: p.place || '',
      note: '초대코드로 직접 등록 — 원장님 승인 대기',
      updatedAt: nw_(),
      photo: String(p.photo || '').slice(0, PHOTO_LIMIT),
      strengths: String(p.strengths || '').slice(0, 160),
      appeal: appealOf_(p.appeal),
      career: String(p.career || '').slice(0, 40),
      featuredOnHome: 'TRUE'
    };
    append_(S_TC_, row);
    var v = tv_(row);
    /* 대표님 알림 — 새 강사가 등록 대기로 들어왔다는 메일(레벨테스트 알림과 같은 방식). */
    var notified = teacherPendingMail_(row, av_(row));
    return {
      ok: true, pending: true, teacher: v, notify: notified,
      message: '초대코드 확인 — 강사 등록을 접수했습니다. 원장님 승인 후 홈페이지와 시간표에 노출됩니다.'
    };
  });
}

function adminState_(p) {
  if (!ck_(p)) return NP_();
  rf_();
  var teachers = tRows_().map(function (t) {
    var v = tv_(t);
    v.pin = String(t.pin);
    v.note = t.note || '';
    return v;
  });
  var bookings = rd_(S_BK_).map(function (b) {
    var o = publicBooking_(b);
    o.studentContact = b.studentContact;
    o.studentPin = b.studentPin;
    o.prefs = parsePrefs_(b.prefs);
    o.weekly = b.weekly; o.months = b.months; o.price = b.price;
    o.priceBase = b.priceBase || '';
    o.couponCode = b.couponCode || '';
    o.couponDiscount = Number(b.couponDiscount) || 0;
    o.ownCouponDiscount = Number(b.ownCouponDiscount) || 0;
    o.matchedAt = b.matchedAt || '';
    return o;
  }).sort(byNew_);
  var levelTests = rd_(S_LT_).map(function (l) {
    var o = publicTest_(l);
    o.contact = l.contact;
    o.email = l.email || '';
    o.reportSentAt = l.reportSentAt || '';
    o.reportTo = l.reportTo || '';
    o.requestedTeacherId = l.requestedTeacherId || '';
    o.requestedTeacherName = l.requestedTeacherName || '';
    return o;
  }).sort(byNew_);

  return {
    ok: true,
    teachers: teachers,
    /* 승인 대기(approved=false) 명부 — 관리자 화면과 외부 감시(check.sh)가 바로 쓰도록 따로 내려줍니다. */
    pendingTeachers: teachers.filter(function (t) { return !t.approved; }),
    bookings: bookings,
    levelTests: levelTests,
    inviteCode: inviteCode_(),
    stats: {
      teachers: teachers.length,
      approved: teachers.filter(function (t) { return t.approved; }).length,
      pending: teachers.filter(function (t) { return !t.approved; }).length,
      standby: teachers.filter(function (t) { return t.standby === 'ON' && t.approved; }).length,
      waiting: bookings.filter(function (b) { return b.status === 'waiting'; }).length,
      booked: bookings.filter(function (b) { return ACTIVE_STATUS[b.status]; }).length
    }
  };
}

function adminRegisterTeacher_(p) {
  if (!ck_(p)) return NP_();
  return locked_(function () {
    var name = String(p.name || '').trim();
    var login = String(p.login || '').trim().toLowerCase();
    var pin = String(p.pin || '').trim();
    if (name.length < 1) return NF_(S_NR_);
    if (!/^[a-z0-9._-]{3,20}$/.test(login)) return NF_('login must be 3-20 letters/numbers');
    if (!/^[0-9]{4}$/.test(pin)) return NF_('pin must be 4 digits');
    var rows = tRows_();
    var dup = rows.filter(function (t) { return String(t.login || '').toLowerCase() === login; });
    if (dup.length) return NF_(S_LAU_);

    var av = {};
    if (p.availability && typeof p.availability === 'object') {
      Object.keys(p.availability).forEach(function (wd) { av[String(wd)] = (p.availability[wd] || []).map(String).filter(Boolean); });
    } else {
      var slots = list_(p.availableSlots);
      list_(p.availableDays).forEach(function (d) { av[String(d)] = slots.slice(); });
    }
    var cols = availCols_(av);

    var teacherId = 'T' + kstNow_(S_YY_);
    var row = {
      teacherId: teacherId,
      name: name,
      email: p.email || '',
      type: p.type || 'ph',
      subjects: list_(p.subjects).join(','),
      availableDays: cols.availableDays,
      availableSlots: cols.availableSlots,
      /* 관리자가 직접 등재하는 강사는 승인 상태로 들어가므로 대기도 기본 ON 입니다. */
      standby: isOn_(p.standby === undefined ? 'ON' : p.standby) ? 'ON' : 'OFF',
      pin: pin,
      approved: true,
      activeCount: 0,
      createdAt: nw_(),
      login: login,
      kakaoId: String(p.kakaoId || '').slice(0, 60),
      availabilityJson: cols.availabilityJson,
      place: p.place || '',
      note: p.note || '',
      updatedAt: nw_(),
      phone: String(p.phone || '').slice(0, 30),
      photo: String(p.photo || '').slice(0, PHOTO_LIMIT),
      strengths: String(p.strengths || '').slice(0, 160),
      appeal: appealOf_(p.appeal),
      career: String(p.career || '').slice(0, 40),
      featuredOnHome: 'TRUE'
    };
    append_(S_TC_, row);
    var v = tv_(row);
    v.pin = pin;
    return { ok: true, teacher: v };
  });
}

function adminUpdateTeacher_(p) {
  if (!ck_(p)) return NP_();
  var id = String(p.teacherId || '');
  if (!id) return NF_(S_TIR_);
  var before = findTeacherById_(id);
  var patch = {};
  if (p.name !== undefined && String(p.name).trim()) patch.name = String(p.name).trim();
  if (p.email !== undefined) {
    var aem = String(p.email || '').trim().slice(0, 120);
    if (!aem) return NFM_(S_ER_, '이메일을 입력해 주세요.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(aem)) return NFM_('email_format', S_EM2_);
    patch.email = aem;
  }
  if (p.type) patch.type = String(p.type);
  if (p.subjects !== undefined) patch.subjects = list_(p.subjects).join(',');
  if (p.approved !== undefined) patch.approved = tr_(p.approved);
  if (p.standby !== undefined) patch.standby = isOn_(p.standby) ? 'ON' : 'OFF';
  /* 대표님 지시(2026-12-14): "당연히 ON으로 강사 등록 승인되면 자동으로 켜져야지!"
     → 승인(approved=true)되는 순간 대기(standby)도 함께 ON 으로 켭니다.
     승인만 하고 대기가 OFF 로 남아 신청서 ‘선생님 고르기’에서 빠지는 일을 막습니다.
     (대기 OFF 로 두려면 승인 후 관리자 화면의 ● 대기 ON/OFF 배지로 끄면 됩니다.) */
  if (patch.approved === true) patch.standby = 'ON';
  if (p.pin !== undefined) {
    if (!/^[0-9]{4}$/.test(String(p.pin))) return NF_('pin must be 4 digits');
    patch.pin = String(p.pin);
  }
  if (p.login !== undefined && String(p.login).trim()) {
    var login = String(p.login).trim().toLowerCase();
    var rows = tRows_();
    var dup = rows.filter(function (t) { return t.teacherId !== id && String(t.login || '').toLowerCase() === login; });
    if (dup.length) return NF_(S_LAU_);
    patch.login = login;
  }
  if (p.kakaoId !== undefined) patch.kakaoId = String(p.kakaoId);
  if (p.place !== undefined) patch.place = String(p.place);
  var pv = payoutPatch_(p);
  if (pv && pv.error) return NF_(pv.error);
  if (pv && pv.patch) Object.assign(patch, pv.patch);
  if (p.note !== undefined) patch.note = String(p.note);
  if (p.photo !== undefined) {
    var photo = String(p.photo || '').trim();
    if (photo.length > PHOTO_LIMIT) return NF_('photo too large');
    patch.photo = photo;
  }
  if (p.strengths !== undefined) patch.strengths = String(p.strengths || '').slice(0, 160);
  if (p.appeal !== undefined) patch.appeal = appealOf_(p.appeal);
  if (p.career !== undefined) patch.career = String(p.career || '').slice(0, 40);
  if (p.featuredOnHome !== undefined) patch.featuredOnHome = featuredFlag_({ featuredOnHome: p.featuredOnHome, approved: true }) ? 'TRUE' : 'FALSE';
  availPatch_(patch, p);
  var saved = upT_(id, patch);
  if (!saved) return NF_(S_TNF_);
  /* 승인 대기 → 승인으로 바뀌는 순간: 그 강사에게 교재·파닉스 수업가이드가 함께 열립니다
     (교재는 teacherAuth_ 가 approved 만 확인 — 승인 즉시 일괄 개방).
     대표님이 메일까지 보내길 고른 경우(notifyEmail)에만 승인 안내 메일을 보냅니다. */
  var wasApproved = !!(before && tr_(before.approved));
  var nowApproved = tr_(saved.approved);
  var mail = null;
  if (nowApproved && !wasApproved && p.notifyEmail) mail = teacherApprovalMail_(saved);
  return { ok: true, teacher: tv_(saved), approved: nowApproved, mail: mail };
}

/* 관리자가 매칭 강사를 직접 바꾸거나(teacherId), 배정을 비웁니다(teacherId 없음). */
function adminAssign_(p) {
  if (!ck_(p)) return NP_();
  return locked_(function () {
    var kind = String(p.kind || 'booking');
    var id = String(p.id || '');
    var sheetName = kind === S_LVT_ ? S_LT_ : S_BK_;
    var key = kind === S_LVT_ ? 'testId' : S_BID_;
    var target = findRow_(sheetName, key, id);
    if (!target) return NF_('not found');

    var teacherId = String(p.teacherId || '');
    var patch = {};
    if (!teacherId) {
      patch.matchedTeacherId = '';
      patch.matchedTeacherName = '';
      patch.status = 'waiting';
      if (kind !== S_LVT_) { patch.roomName = ''; patch.roomSecret = ''; }
    } else {
      var teacher = findRow_(S_TC_, S_TID_, teacherId);
      if (!teacher) return NF_(S_TNF_);
      patch.matchedTeacherId = teacher.teacherId;
      patch.matchedTeacherName = teacher.name;
      patch.status = 'confirmed';
      patch.matchedAt = nw_();
      if (kind !== S_LVT_) {
        patch.roomSecret = '';
        patch.roomName = teacherRoom_(teacher.teacherId);
      }
    }
    updateById_(sheetName, key, id, patch);
    rf_();
    /* 정규 수업을 (다시) 배정했으면 그 강사에게 첫 수업 축하·협약서 안내 메일 — 수업당 한 번만. */
    var saved = findRow_(sheetName, key, id);
    /* 레벨테스트를 강사에게 배정하면 곧 확정입니다 — 같은 학생의 다른 미확정 신청은 자동 정리(2026-12-25). */
    var cleared = (kind === S_LVT_ && teacherId && saved) ? clearDupLevelTests_(saved, id) : 0;
    if (cleared) rf_();
    /* 정규 수업을 (다시) 배정했으면 그 강사에게 첫 수업 축하·협약서 안내 메일 — 수업당 한 번만. */
    var teacherMail = null;
    if (kind !== S_LVT_ && teacherId && saved) {
      try { teacherMail = teacherClassNotify_(saved); } catch (err) { teacherMail = { sent: false, reason: 'error' }; }
    }
    return {
      ok: true,
      cleared: cleared,
      teacherMail: teacherMail,
      booking: kind === S_LVT_ ? null : (saved ? publicBooking_(saved) : null),
      levelTest: kind === S_LVT_ ? (saved ? publicTest_(saved) : null) : null
    };
  });
}

function adminDelete_(p) {
  if (!ck_(p)) return NP_();
  var kind = String(p.kind || 'booking');
  var id = String(p.id || '');
  var sheetName = kind === S_LVT_ ? S_LT_ : (kind === 'teacher' ? S_TC_ : (kind === 'inquiry' ? S_INQ_ : S_BK_));
  var key = kind === S_LVT_ ? 'testId' : (kind === 'teacher' ? S_TID_ : (kind === 'inquiry' ? S_IID_ : S_BID_));
  var removed = deleteById_(sheetName, key, id);
  rf_();
  return { ok: removed, removed: removed };
}

/* ------------------------------------------------------------------ */
/* 처음 한 번 실행해도 되는 초기 설정 (편집기에서 Run)                */
/* ------------------------------------------------------------------ */
function setup() {
  var ss = getDb_();
  var info = ss.getSheetByName('안내');
  if (!info) info = ss.insertSheet('안내');
  info.getRange(1, 1, 12, 2).setValues([
    ['샤온잉글리쉬 실시간 운영 DB', ''],
    ['만든 날', nw_()],
    [S_TC_, '강사 명부 — 승인(approved=TRUE)만 홈페이지에 노출'],
    [S_BK_, '수강 신청·매칭 (matched 자동 / confirmed 확정 / waiting 대기 / cancelled 취소)'],
    [S_LT_, S_F22_+'·매칭'],
    [S_INQ_, '1:1 문의 — status wait(답변 대기) / done(답변 완료), reply에 답변'],
    ['매칭 규칙', '승인 + 대기ON + 유형·분야 일치 + 희망 시간 중 가능 + 그 시간 미배정 → 배정 건수가 적은 강사'],
    ['비밀값', 'ADMIN_PIN·INVITE_CODE 는 코드·시트에 두지 않고 Apps Script > 프로젝트 설정 > 스크립트 속성에만 저장합니다.'],
    ['시간 기준', '모든 수업·대기 시간은 한국 시간(KST, UTC+9) 기준입니다.'],
    ['웹앱', '배포 > 웹앱 > 실행 계정: 나 / 액세스: 모든 사용자'],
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
