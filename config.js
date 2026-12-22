/* =========================================================================
   샤온잉글리쉬 (ShaOn English) — 사이트 설정 파일
   -------------------------------------------------------------------------
   가격·시간·계좌·연락처 등 운영 정보는 이 파일에서만 고치면 됩니다.
   (index.html / app.js 는 건드리지 않아도 됩니다.)

   영어(EN) 화면에 쓰이는 문구는 같은 항목의 ...En 값입니다.
   예) brand.ko + brand.en / subjects[].name + subjects[].nameEn
   ========================================================================= */
/* 대표강사(한국어) 클라라의 가능 시간 — 한국 시간(KST) 기준입니다.
   대표님 지시(2026-12-23): 월·화·수 07:00~09:00 · 토 09:00~10:00, 21:00~23:00.
   (2026-12-12 지시: 월 10:00~10:50 · 토 18:00~20:00 · 일 18:00~21:00 → 이 일정으로 교체)
   · 여기 적은 시간이 영어 화면 한국어 수업 신청서에 그대로 나옵니다(다른 요일·시간은 나오지 않음).
   · 하루에 창이 둘 이상이면 배열로 적습니다 — 토요일은 오전 09:00~10:00, 밤 21:00~23:00 두 창.
   · 30분 수업은 창(window) 안에서 끝나는 시작 시간만: 07:00~08:30(09:00 종료) · 09:00~09:30(10:00 종료) · 21:00~22:30(23:00 종료).
     50분 수업은 30분 칸 두 개가 창 안에 들어야 합니다.
   · clara 강사의 availabilityTemplate 과 koreanTutor.windows 가 같은 값을 씁니다. */
var CLARA_WINDOWS = {
  1: { from: '07:00', to: '09:00' },   // 월요일 — 07:00, 07:30, 08:00, 08:30
  2: { from: '07:00', to: '09:00' },   // 화요일
  3: { from: '07:00', to: '09:00' },   // 수요일
  6: [                                  // 토요일 — 오전 09:00~10:00 · 밤 21:00~23:00
    { from: '09:00', to: '10:00' },
    { from: '21:00', to: '23:00' }
  ]
};

window.TALKTALK = {
  /* 한국어 대표강사 — 영어(외국 학습자) 화면에서 한국어 수업을 신청하면 이 선생님 한 분만 보입니다. */
  koreanTutor: {
    teacherId: 't_clara',
    login: 'clara',
    name: { ko: '클라라', en: 'Clara' },
    /* 수강생에게 보이는 배지 — ‘국내 거주 원어민’ 대신 이 문구를 씁니다.
       badge: 카드·명부 등 짧은 자리 · badgeDetail: 상세 소개창 */
    badge: { ko: '🇰🇷 한국어 전담 · 대표강사', en: '🇰🇷 Lead Korean Instructor' },
    badgeDetail: { ko: '🇰🇷 한국어 1:1 · 저자 직강', en: '🇰🇷 1:1 Korean · taught by the author' },
    windows: CLARA_WINDOWS
  },

  brand: {
    ko: '샤온잉글리쉬',
    en: 'ShaOn English',
    sub: 'Shalom & On',
    teacher: '원어민 선생님',
    teacherEn: 'Native teacher',
    tagline: '마음이 평안해야 영어가 켜집니다',
    taglineEn: 'A calm mind opens the door to language',
    slogan: '영어울렁증? 샤온에서 해결하세요',
    sloganEn: 'English or Korean, 1:1 — 30 or 50 minutes online',
    channel: '화상영어 전문채널 샤.온.잉글리쉬',
    channelEn: 'ShaOn English · 1:1 online classes',
    logo: 'assets/logo-shaon-mark.png',        // 헤더·푸터 심볼
    logoLockup: 'assets/logo-shaon-lockup.jpg', // 이름까지 들어간 로고 (소개·인쇄용)
    phone: '',                        // 표시하지 않습니다 (문의는 이메일)
    email: '4tutors@kakao.com',
    /* 카카오톡 채널 — 2026-12-12 개설(대표님). 홈페이지 ‘카카오톡 채널 문의’ 버튼이 이 주소로 갑니다.
       채널 홈: https://pf.kakao.com/_WTkxmX · 1:1 채팅: https://pf.kakao.com/_WTkxmX/chat */
    kakao: 'https://pf.kakao.com/_WTkxmX',
    kakaoChat: 'https://pf.kakao.com/_WTkxmX/chat'
  },

  /* ------------------------------------------------------------------
     기본 샘플(데모) 데이터
     · 라이브 사이트는 false — 처음 열었을 때 수강생·예약·레벨테스트가 비어 있고
       실제 신청이 들어오면 그때부터 쌓입니다(강사가 가상학생을 실제 학생으로
       오해하거나 잘못 수락하지 않도록).
     · 자동 테스트만 켜서 씀 — 주소에 ?demo=1 을 붙이거나, 브라우저 저장소
       localStorage['shaon.demoSeed'] = '1' 로 켰을 때만 샘플이 들어갑니다.
     ------------------------------------------------------------------ */
  demoSeed: false,

  /* 온라인서점 — 도서출판 마음토닥 서점 연결 */
  bookstore: {
    nameKo: '도서출판 마음토닥',
    nameEn: 'Maeumtodak Press',
    url: 'https://shaonenglish.github.io/maeumtodak/',
    gumroadUrl: 'https://koreanwithclara.gumroad.com',
    /* 와우파닉스 종이책 — 쿠팡 판매 링크
       (2026-12-13 16:20 쿠팡 윙 > 가격관리 > 아이템위너 상품의 '노출상품 ID' 링크로 확인한 구매자용 주소)
       · phonics   : 1~5권 옵션 상품(레벨 1~4 16,000원 · 5권 속성 18,000원) — 학생에게 보내는 기본 링크
       · phonicsSet: 1~4권 전권 세트 62,000원
       · phonics5  : 5권 속성 파닉스 단독 18,000원
       · 예전 등록상품ID(1650…)는 구매자 화면에서 열리지 않아 노출상품ID(987…) 주소로 바꿨습니다.
       값이 비면 화면·메일에서 구매 안내가 빠집니다. */
    coupang: {
      phonics: 'https://www.coupang.com/vp/products/9873319361',
      phonicsSet: 'https://www.coupang.com/vp/products/9872860543?itemId=29576636578&vendorItemId=96481072402',
      phonics5: 'https://www.coupang.com/vp/products/9872943231?itemId=29576934080&vendorItemId=96481361629'
    },
    /* 권별 종이책 링크 (2026-12-13 추가 · 같은 날 16:20 실제 노출상품ID로 채움)
       · 레벨테스트 결과지와 학생 ‘내 교재’에 ‘그 권’ 구매 링크로 들어갑니다.
       · 1~4권은 1~5권 옵션 상품 안의 레벨별 옵션 주소(itemId)로 바로 들어갑니다.
       · 5권은 상품명이 분명한 5권 단독 상품(9872943231)으로 보냅니다.
       · 교보문고 종이책 링크가 생기면 kyobo 칸에 넣으세요 — 있으면 두 곳을 함께 보여 줍니다.
       값이 비면 위 coupang.phonics(옵션 상품)로 대신 보냅니다. */
    volumes: {
      'tb-wp1': { coupang: 'https://www.coupang.com/vp/products/9873319361?itemId=29578371647&vendorItemId=96480968047', kyobo: '' },
      'tb-wp2': { coupang: 'https://www.coupang.com/vp/products/9873319361?itemId=29578371646&vendorItemId=96480968045', kyobo: '' },
      'tb-wp3': { coupang: 'https://www.coupang.com/vp/products/9873319361?itemId=29578371645&vendorItemId=96480968048', kyobo: '' },
      'tb-wp4': { coupang: 'https://www.coupang.com/vp/products/9873319361?itemId=29578371648&vendorItemId=96480968046', kyobo: '' },
      'tb-wp5': { coupang: 'https://www.coupang.com/vp/products/9872943231?itemId=29576934080&vendorItemId=96481361629', kyobo: '' }
    }
  },

  /* 사업자 정보 (푸터·신청서에 그대로 표시됩니다) */
  business: {
    company: '스토어1900',
    owner: '김은영',
    bizNo: '188-35-00812',
    mailOrderNo: '2020-서울중랑-0752',
    address: '서울특별시 중랑구',
    addressEn: 'Jungnang-gu, Seoul, Korea',
    email: '4tutors@kakao.com',
    phone: ''                         // 표시하지 않습니다 (문의는 이메일)
  },

  /* 당분간 계좌이체로만 접수합니다. */
  bank: {
    bank: '신한은행',
    bankEn: 'Shinhan Bank',
    account: '110-516-687712',
    holder: '김은영',
    holderEn: 'Eunyeong Kim',
    biz: '스토어1900',
    bizEn: 'Store1900'
  },

  /* 수업 규칙 — 숫자만 바꾸면 화면 안내와 계산이 함께 바뀝니다. */
  rules: {
    /* 수업 시간은 30분·50분 두 종류만 운영합니다. */
    lessonMinutes: 30,            // 기본으로 보여 줄 수업 시간
    lessonLengths: [
      { minutes: 30, label: '30분', labelEn: '30 min', note: '짧고 자주, 부담 없이', noteEn: 'Short and often — easy to keep up' },
      { minutes: 50, label: '50분', labelEn: '50 min', note: '충분히 말하고 쓰기', noteEn: 'Enough time to speak and write' }
    ],
    slotStepMinutes: 30,          // 예약 시간표는 30분 간격으로 만듭니다
    changeDeadlineHours: 24,      // 수업 하루 전(24시간 전)까지 변경·연기·취소 가능 (당일은 불가·환불 불가)
    deferralLimitPerMonth: 2,     // 한 달에 연기 가능한 횟수
    openHour: 10,                 // 예약 가능한 첫 시간
    closeHour: 21,                // 예약 가능한 마지막 시작 시간
    bookingWindowDays: 14,        // 며칠 앞까지 예약할 수 있는지
    monthlyWeeks: 4               // 1개월 수업권 = 주 n회 × 4주
  },

  /* 화상 수업 연결 — 수업은 담당 강사의 카카오톡 페이스톡(화상통화)으로 진행합니다.
     강사별 카카오톡 ID는 아래 teachers[].kakaoId 에 적어 두면 수업 입장 안내 창에 함께 표시됩니다.
     (외부 회의 링크를 쓰게 되면 method 를 'link' 로 바꾸고 linkUrl 을 넣으면 됩니다.) */
  media: {
    method: 'builtin',          // 'builtin' (사이트 내장 화상 수업방) | 'kakaotalk' | 'link'
    provider: 'jitsi',
    domain: 'jitsi.riot.im',    // Jitsi 서버. meet.jit.si·meet.ffmuc.net 은 방을 처음 여는 사람의 로그인/모더레이터가 필요합니다.
    roomPrefix: 'shaon',
    roomSecret: 'shaon-room-1900', // 방 이름에 섞이는 값 — 예측하기 어렵게 합니다. 바꾸면 새 방이 됩니다.
    roomUrlTemplate: '',        // 'link' 방식: 'https://whereby.com/shaon-{room}' 처럼 {room} 사용
    label: '사이트 내장 화상 수업방',
    labelEn: 'Built-in video classroom',
    guide: '수업은 이 사이트에 내장된 화상 수업방에서 바로 진행됩니다. 별도 앱 설치나 로그인이 필요 없고, 카메라·마이크·화면 공유·채팅을 그대로 쓸 수 있습니다.',
    guideEn: 'Classes run right here in the video classroom built into this site — no app to install and no login. Camera, microphone, screen sharing and chat all work as usual.',
    joinNote: '수업 시작 5분 전에 ‘수업방 입장’을 누르면 선생님과 같은 방으로 들어갑니다.',
    joinNoteEn: 'Press “Join classroom” five minutes before class to enter the same room as your teacher.',
    backupNote: '수업방이 열리지 않으면 ‘새 창에서 열기’를 눌러 주세요. 그래도 안 되면 담당 강사가 카카오톡 페이스톡으로 연결합니다.',
    backupNoteEn: 'If the room does not open, press “Open in a new window”. If that also fails, your teacher will call you on KakaoTalk FaceTalk.',
    noIdNote: '카카오톡 ID는 수업 확정 후 담당 강사가 안내합니다.',
    noIdNoteEn: 'Your teacher will share their KakaoTalk ID once the class is confirmed.',
    linkUrl: ''   // 외부 회의 링크를 쓰는 경우에만 입력
  },

  /* 관리자(원장님) 화면 비밀번호는 이 파일에 두지 않습니다.
     · 실제 비밀번호는 Apps Script 속성 ADMIN_PIN 에만 있습니다(공개 저장소·시트에 적지 않음).
     · 관리자 로그인 화면에서 입력한 비밀번호를 서버가 확인하고, 맞으면 그 탭에서만 기억해 관리자 요청에 함께 보냅니다. */

  /* 초대코드 — 지인 강사가 사이트에서 스스로 등록할 때 쓰는 코드입니다.
     · 실제 코드는 서버(Apps Script 속성 INVITE_CODE)에만 있습니다. 여기에는 적지 않습니다.
     · 관리자 화면(🧑‍🏫 강사 등재·대기)에서 확인·변경할 수 있습니다.
     · 서버가 연결되지 않으면 초대 등록도 되지 않습니다(대체 코드 없음). */
  inviteCode: '',

  /* ======================================================================
     실시간 운영 백엔드 — Google 스프레드시트 + Apps Script 웹앱
     ----------------------------------------------------------------------
     정식 강사 등재 → 강사 대기(ON/OFF) → 학생 신청 자동 매칭을 서버에서 처리합니다.
     · 데이터: 구글 시트 「샤온잉글리쉬 실시간 운영 DB」
         Teachers / Bookings / LevelTests / 안내
     · apiUrl: Apps Script 웹앱 배포 주소 (/exec 로 끝나는 주소)
         배포 방법 — backend/Code.gs 참고 (배포 > 새 배포 > 웹앱 · 실행: 나 · 액세스: 모든 사용자)
     · 비워 두면 사이트는 예전처럼 브라우저 저장(localStorage)만으로 동작합니다.
     ====================================================================== */
  live: {
    /* 2026-12-12 v2 배포(대표님 확인) — DB · 교재 11권 · Gmail 알림 모두 ok.
       (이전 /exec 주소는 권한 승인 전 배포로 남아 있어 이 주소를 씁니다.) */
    apiUrl: 'https://script.google.com/macros/s/AKfycbzp7wUxNPj27TvBhx0zoZMU0oBNlZNTixdjDEVQ5E30X3nBYekOuneuFR7BMZ83PaSn/exec',
    pollMs: 8000,                    // 강사·관리자 화면 자동 새로고침 간격(ms)
    studentPollMs: 15000,            // 학생 내 강의실 자동 확인 간격(ms)
    /* 강사 유형별 1회 페이 — 시트에서 등재한 강사에게 자동 적용됩니다. */
    payByType: {
      ph: { 30: 4000, 50: 6000 },
      kr: { 30: 9000, 50: 20000 }
    },
    /* 시트에서 처음 등재할 때 기본으로 켜 둘 가능 시간 (10:00~21:00, 30분 간격) */
    defaultFrom: '10:00',
    defaultTo: '21:00'
  },

  /* ------------------------------------------------------------------
     📘 파닉스 수업가이드 (Phonics Teaching Guide)
     · 강사 포털 → 📚 수업용 교재 맨 위 카드입니다.
     · 대표님이 주시는 영문 수업가이드 파일(PDF)이나 링크를 url 에 넣으면
       승인된 강사에게 바로 열립니다. 비워 두면 ‘준비 중’으로 나옵니다.
     · 승인 전(approved=false) 강사에게는 교재와 함께 잠겨 있습니다.
     ------------------------------------------------------------------ */
  teachingGuide: {
    title: 'Phonics Teaching Guide 1–5',
    titleEn: 'Phonics Teaching Guide 1–5',
    subtitle: '와우파닉스 1~5권 화상수업 가이드 — 수업 흐름·발음 포인트·차시별 진도표',
    subtitleEn: 'Wow! Phonics Books 1–5 — lesson flow, sound points and class-by-class pacing',
    note: '권별 가이드 5종(한글·영문)은 📁 수업 자료 탭에 모두 있습니다. 이 버튼은 화면 언어에 맞는 Book 1 가이드를 엽니다.',
    noteEn: 'All five book guides (English and Korean) are in the Teaching materials tab; this button opens Book 1 in your screen language.',
    kind: 'pdf',        // 'pdf' | 'link' — 표시 배지에만 쓰입니다
    url: 'assets/guides/wow-phonics-1-teacher-guide.pdf',   // 강사 포털 📁 수업 자료 탭에 5권 전체 등록됨 (영문)
    urlKo: 'assets/guides/wow-phonics-1-teacher-guide-ko.pdf'   // 한국어 화면용 (한글판)
  },

  /* 기간 할인 (months 개월 / discount 비율) */
  termOptions: [
    { months: 1, label: '1개월', labelEn: '1 month', discount: 0 },
    { months: 3, label: '3개월', labelEn: '3 months', discount: 0.05 },
    { months: 6, label: '6개월', labelEn: '6 months', discount: 0.10 }
  ],

  /* 주당 수업 횟수 */
  weeklyOptions: [1, 2, 3, 4, 5, 6, 7],

  /* 강사 유형 — 메인 요금표·수강 신청·레벨테스트·관리자 화면에서 같은 목록을 씁니다.
     rate 는 1회(1수업)당 단가입니다. 1개월 금액 = rate × 주 횟수 × 4주 (rules.monthlyWeeks).
     예) 필리핀 현지 원어민 30분 = 8,000원 → 주 1회 1개월 32,000원 / 주 4회 128,000원 / 주 7회 224,000원
     listRate 는 할인 전 정가입니다(표시용). 계산은 언제나 rate(할인가)로 합니다. */
  teacherTypes: [
    {
      id: 'ph',
      name: '필리핀 현지 원어민',
      nameEn: 'Filipino native teacher',
      short: '필리핀 현지',
      shortEn: 'Filipino teacher',
      emoji: '🌏',
      summary: '필리핀 현지에 거주하는 원어민 강사',
      summaryEn: 'Native English teacher living in the Philippines',
      detail: '현지 원어민 강사가 1:1로 수업합니다. 회당 단가가 가장 낮아 자주 말하기 연습에 좋습니다.',
      detailEn: 'A native English teacher in Cebu. The lowest rate per class, best for frequent speaking practice.',
      rate: { 30: 8000, 50: 12000 },
      /* 정가(할인 전) — rate 보다 큰 값만 취소선으로 표시하고 ‘할인중’ 배지를 붙입니다.
         2026-12-13 대표님 지시: 필리핀 50분 정가 15,000원 → 12,000원 할인중. 30분은 할인 없음. */
      listRate: { 50: 15000 },
      korean: false
    },
    {
      id: 'kr',
      name: '국내 거주 원어민',
      nameEn: 'Teacher based in Korea',
      short: '국내 거주',
      shortEn: 'Teacher in Korea',
      emoji: '🏠',
      summary: '국내에 거주하는 원어민 강사',
      summaryEn: 'Native-level teacher living in Korea',
      detail: '국내에 거주하는 원어민 강사와 시차 없이 수업합니다. 발음·표현 교정을 촘촘히 받고 싶을 때 좋습니다.',
      detailEn: 'No time difference. Teachers based in Korea, including Korean-language classes. Good for close correction of pronunciation and grammar.',
      rate: { 30: 13000, 50: 25000 },
      korean: true      // 한국어 수업을 맡을 수 있는 유형
    }
  ],
  defaultTeacherType: 'ph',   // 처음 화면에 보여 줄 강사 유형 id

  /* 학생에게 닫아 둔 강사 유형 — 대표님 지시(2026-12-14) ‘화상 국내선생님 막아둬 우선 필리핀만 열자’.
     여기 적은 유형은 학생이 보는 영어 수업 화면(첫화면 요금표 #teacher-switch · 수강 신청 #/apply ·
     레벨테스트 신청 #lt)에서 보이지 않고, 신청도 ‘강사 준비 중’으로 막힙니다.
     · 위 teacherTypes 목록 자체에서는 지우지 않습니다 — 관리자 화면(강사 등록·목록·정산·샘플),
       강사 포털, 그리고 한국어 수업(클라라 · korean: true 분야)은 그대로 국내 거주 유형을 씁니다.
     · 다시 열 때는 이 배열을 비우면 됩니다([]). 잠시 닫아 두는 스위치입니다. */
  studentClosedTypes: ['kr'],

  /* 강사 계정 — 강사 포털 로그인·가능 시간·정산서에 쓰입니다.
     login + pin 으로 들어가며, type 은 위 teacherTypes 의 id 입니다.
     · PIN 은 이 파일에 적지 않습니다. 실제 강사 계정·PIN 은 구글 시트 Teachers 탭에만 있고,
       로그인은 서버(Apps Script)가 대조합니다. (아래 pin 은 예전 브라우저 저장 방식용 빈 값)
     pay 는 1회 수업당 강사 기준 페이(정산 기준)입니다. 회차 수강료와는 별개입니다.
     availabilityTemplate 은 처음 상태의 가능 시간(요일 value 0=일, 1=월 … 6=토, 30분 간격).

     강사 1회 페이 (2026-12-02 확정 · 수업 완료 기준)
     ┌───────────────┬──────┬──────────┬──────────┬──────────┬────────┐
     │ 구분          │ 시간 │ 수강료   │ 강사 페이│ 차익     │ 강사비 │
     ├───────────────┼──────┼──────────┼──────────┼──────────┼────────┤
     │ 필리핀 현지   │ 30분 │  8,000원 │  4,000원 │ +4,000원 │ 50.0%  │
     │ 필리핀 현지   │ 50분 │ 12,000원 │  6,000원 │ +6,000원 │ 50.0%  │  ← 정가 15,000원 할인중
     │ 국내 거주     │ 30분 │ 13,000원 │  9,000원 │ +4,000원 │ 69.2%  │
     │ 국내 거주     │ 50분 │ 25,000원 │ 20,000원 │ +5,000원 │ 80.0%  │
     └───────────────┴──────┴──────────┴──────────┴──────────┴────────┘
     3·6개월 할인을 받은 수강생도 강사 페이는 위 기본 1회 페이 그대로 지급합니다.
     이 표를 고치면 저장된 브라우저 데이터의 강사 페이와 ‘정상 수업’ 정산 금액도 함께 다시 계산됩니다(app.js syncPayTable). */
  teachers: [
    {
      id: 't_maria',
      login: 'maria',
      pin: '',
      name: { ko: '마리아', en: 'Maria' },
      type: 'ph',
      place: { ko: '필리핀 세부', en: 'Cebu, Philippines' },
      since: '2024-03',
      pay: { 30: 4000, 50: 6000 },
      kakaoId: '',            // 카카오톡 ID (수업은 카카오톡 페이스톡으로 연결 · 비워 두면 ‘강사가 안내’로 표시)
      bio: {
        ko: '필리핀 현지에서 8년째 어린이·성인 회화를 가르치고 있습니다. 천천히, 끝까지 말할 수 있게 기다려 주는 수업을 합니다.',
        en: 'Teaching kids and adults in Cebu for 8 years. I wait until you finish your sentence — slowly and kindly.'
      },
      strengths: '',
      featuredOnHome: false,   // 시험용 계정 — 첫화면 Best Teacher 에는 나오지 않습니다.
      availabilityTemplate: { weekdays: [0, 1, 2, 3, 4, 5, 6], from: '10:00', to: '21:00' }
    },
    {
      id: 't_david',
      login: 'david',
      pin: '',
      name: { ko: '데이비드', en: 'David' },
      type: 'kr',
      place: { ko: '서울', en: 'Seoul' },
      since: '2023-09',
      pay: { 30: 9000, 50: 20000 },
      kakaoId: '',            // 카카오톡 ID (수업은 카카오톡 페이스톡으로 연결 · 비워 두면 ‘강사가 안내’로 표시)
      bio: {
        ko: '서울에 거주하며 국내 학습자에게 회화·발음 교정을 가르칩니다. 시차 없이 저녁 시간에 수업합니다.',
        en: 'Based in Seoul, teaching conversation and pronunciation. Evening classes, no time difference.'
      },
      strengths: '',
      featuredOnHome: false,   // 시험용 계정 — 첫화면 Best Teacher 에는 나오지 않습니다.
      availabilityTemplate: { weekdays: [0, 1, 2, 3, 4, 5, 6], from: '10:00', to: '21:00' }
    },
    /* 대표님(클라라) 계정 — 사이트에서 강사 화면을 확인하는 용도입니다.
       PIN 은 코드에 적지 않습니다 — 구글 시트 Teachers 탭(clara 행)에만 있습니다.
       강사 로그인은 서버(Apps Script)가 시트의 PIN 과 대조하므로, PIN 을 바꾸려면 시트와
       강사 포털 ‘PIN 바꾸기’를 씁니다. 아래 pin 은 예전 브라우저 저장 방식용 빈 값입니다. */
    {
      id: 't_clara',
      login: 'clara',
      pin: '',
      name: { ko: '클라라', en: 'Clara' },
      type: 'kr',
      place: { ko: '서울', en: 'Seoul' },
      since: '2026-12',
      pay: { 30: 9000, 50: 20000 },
      kakaoId: '',
      /* 대표님 실제 프로필 사진 (2026-12-12) — 512×512 정사각으로 잘라 assets/teachers/clara.jpg 에 올렸습니다.
         같은 주소를 구글 시트 Teachers 탭 t_clara 행 photo 열에도 넣어 두었습니다(라이브는 시트 값을 씁니다). */
      photo: 'assets/teachers/clara.jpg',
      bio: {
        ko: '『안녕, 한글!』 교재로 외국인 학습자와 1:1 한국어 수업을 합니다. 한글 자모의 모양과 소리부터 첫 문장, 한국어 회화까지 차례로 나아갑니다.',
        en: 'One-to-one Korean lessons for international learners with “Annyeong, Hangeul!” — from the shapes and sounds of Hangul to a first sentence and everyday conversation.'
      },
      strengths: '한국어 1:1 · 한글 입문부터 회화까지 · 『안녕, 한글!』 교재',
      strengthsEn: '1:1 Korean · Hangul basics to conversation · “Annyeong, Hangeul!” textbook',
      /* 자기어필 — 홈페이지 첫화면 Best Teacher 상세창에 그대로 나옵니다(국문·영문). */
      appeal: {
        ko: '『안녕, 한글!』 전 6권을 쓴 사람입니다. 20년 넘게 영어학원 부원장으로 일하며 초급부터 고급까지 가르쳐 왔고, 지금은 그 경험을 살려 외국인 학습자에게 한국어를 1:1로 가르칩니다.\n\n한글을 처음 보는 분은 자모의 모양과 소리부터, 말은 되는데 문장이 안 되는 분은 어순과 쓰기부터 시작합니다. 수업은 늘 배우는 분이 실제로 하고 싶은 말을 기준으로 짭니다. 틀려도 문장을 끝까지 말할 수 있게 기다리고, 고칠 곳은 한 번에 하나씩만 짚어 드립니다.\n\n30분은 매일 조금씩, 50분은 한 가지 주제를 끝까지 — 둘 다 좋습니다.',
        en: 'I am the author of the six-book Korean series “Annyeong, Hangeul!”. I spent more than twenty years as a vice-principal of an English academy, teaching from beginner to advanced, and I now teach Korean one-to-one using what I learned there.\n\nIf you have never seen Hangul, we start with the shapes and sounds of the letters. If you can speak but your sentences fall apart, we start with word order and writing. Every lesson is built around what you actually want to say. I let you finish your sentence even when it is wrong, and I point out one thing to fix at a time.\n\nThirty minutes for a little every day, fifty minutes to finish one topic properly — both work.'
      },
      subjects: ['ko-hangul', 'ko-conv', 'ko-grammar'],
      featuredOnHome: true,   // 대표님 지시(2026-12-12) — 첫화면 Best Teacher 에 함께 노출
      /* 대표님 지시(2026-12-23) — 월·화·수 07:00~09:00 · 토 09:00~10:00, 21:00~23:00 만 가능(다른 요일·시간 없음) */
      availabilityTemplate: { days: CLARA_WINDOWS }
    }
  ],

  /* 강사 정산 규칙 — 강사 포털 정산서와 관리자 정산 집계에 함께 쓰입니다.
     · 정상 수업       : 강사 기준 페이의 100% 지급 (teachers 의 pay 배열 금액)
     · 학생 당일취소   : 회차 수강료(기간 할인 전 기본 1회 수강료)의 50%를 강사에게 지급,
                         나머지 50%는 회사 수익 — 강사 페이의 50%가 아닙니다.
     · 강사 당일취소   : 해당 회차 페이 미지급 + 1,000원 공제, 학생에게 1,000원 할인 쿠폰 발행 */
  payroll: {
    normalPayRate: 1.0,
    studentLateCancelPayRate: 0.5,
    teacherLateCancelDeduction: 1000,
    lateCancelCoupon: 1000,
    /* 대표님 확정(2026-12-12) — 매월 1일~말일 완료 수업을 마감해 다음 달 5일에 일괄 정산·송금. */
    payoutDay: 5,
    /* 해외송금수수료 절감(2026-12-20 대표님 지시) — 월 정산 강사료가 이 금액(KRW) 이하이면
       다음 달 수업료와 합산해 그 다음 달 5일에 함께 지급합니다. */
    carryThreshold: 30000,
    contact: '정산 문의 4tutors@kakao.com'
  },

  /* 수업 분야 — 신청서·레벨테스트·메인 커리큘럼에서 같은 목록을 씁니다.
     custom: true 인 분야를 고르면 신청자가 분야를 직접 적습니다.
     korean: true 는 한국어 수업(외국 학생용)이며, 국내 거주 유형(korean: true 인 강사 유형)으로만 신청됩니다.
     hidden: true 인 분야는 신청서·커리큘럼·강사 등록/프로필 선택지·필터에서 빠집니다.
     (예전에 저장된 신청·시트 데이터의 분야 이름 표시는 이 목록에 남아 있어 그대로 보입니다.)
     target(부제)은 기능·수준 안내(예: ‘직접 작성’, ‘한국어 첫걸음’)에만 씁니다.
     대표님 지시(2026-12-20) — "대상은빼 성인이할수도있으니": 회화·독해·문법·파닉스의 학년·연령 문구는 뺐습니다. */
  subjects: [
    {
      id: 'conv',
      name: '일상회화',
      nameEn: 'Daily conversation',
      emoji: '💬',
      summary: '하고 싶은 말을 끝까지 말하는 연습. 인사·취미·여행·일상 대화를 다룹니다.',
      summaryEn: 'Practise finishing the sentence you wanted to say — greetings, hobbies, travel, everyday talk.',
      points: ['매 수업 주제 토킹', '여행·일상 상황 표현', '말하기 자신감 만들기'],
      pointsEn: ['A topic to talk about every class', 'Situational expressions for travel and daily life', 'Building confidence in speaking']
    },
    {
      id: 'reading',
      name: '독해',
      nameEn: 'Reading',
      emoji: '📖',
      summary: '짧은 글을 소리 내어 읽고, 무슨 뜻인지 자기 말로 정리합니다.',
      summaryEn: 'Read a short passage aloud, then summarise its meaning in your own words.',
      points: ['문장 단위 끊어 읽기', '모르는 단어 뜻 짐작하기', '읽은 내용 요약해 말하기'],
      pointsEn: ['Reading sentence by sentence', 'Guessing the meaning of new words', 'Summarising what you read out loud']
    },
    {
      /* 대표님 지시(2026-12-14) — ‘문법’ 과목은 일단 목록에서 뺍니다.
         hidden: true 만 지우면 다시 선택지에 나타납니다(과목 내용·순서는 그대로). */
      hidden: true,
      id: 'grammar',
      name: '문법',
      nameEn: 'Grammar',
      emoji: '📐',
      summary: '교과서 문법을 표로 정리하고, 배운 문법으로 직접 문장을 씁니다.',
      summaryEn: 'Grammar laid out in tables, then used at once in sentences you write yourself.',
      points: ['시제·조동사·관계대명사 정리', '서술형·영작 첨삭', '시험 대비 어휘 정리'],
      pointsEn: ['Tenses, modals and relative pronouns', 'Correction of written answers', 'Vocabulary for exams']
    },
    {
      id: 'phonics',
      name: '파닉스',
      nameEn: 'Phonics',
      emoji: '🔤',
      summary: '알파벳 소리부터 사이트워드, 첫 문장 읽기까지 차근차근 시작합니다.',
      summaryEn: 'From letter sounds and sight words to reading a first sentence, one step at a time.',
      points: ['단모음·장모음·이중모음 소리 훈련', '사이트워드와 리딩 첫걸음', '배운 단어로 짧은 문장 읽기'],
      pointsEn: ['Short, long and double vowel sounds', 'Sight words and first reading', 'Short sentences with words you know']
    },
    {
      id: 'ko-hangul',
      name: '한국어 · 한글 기초',
      nameEn: 'Korean – Hangul basics',
      emoji: '🇰🇷',
      target: '한국어 첫걸음',
      targetEn: 'Complete beginners',
      summary: '한글 자모의 소리와 모양부터. 읽고 쓰고 첫 문장을 말하는 데까지 함께 갑니다.',
      summaryEn: 'Start from the letters themselves — read, write, and say your first Korean sentence.',
      points: ['자음·모음 소리와 모양', '받침 읽고 쓰기', '자기소개 첫 문장 말하기'],
      pointsEn: ['Consonants, vowels and their shapes', 'Reading and writing final consonants', 'Your first self-introduction'],
      korean: true
    },
    {
      id: 'ko-conv',
      name: '한국어 · 회화',
      nameEn: 'Korean – Conversation',
      emoji: '🗣️',
      target: '한글을 읽을 수 있는 분',
      targetEn: 'Can read Hangul',
      summary: '카페 주문, 길 묻기, 병원·관공서처럼 실제로 쓰는 상황을 중심으로 말하기를 늘립니다.',
      summaryEn: 'Ordering, directions, clinics and offices — the situations you actually meet, practised out loud.',
      points: ['상황별 필수 표현', '존댓말과 반말 구분', '듣고 대답하기 연습'],
      pointsEn: ['Key expressions for real situations', 'Polite and casual speech', 'Listening and replying'],
      korean: true
    },
    {
      id: 'ko-grammar',
      name: '한국어 · 문법·읽기',
      nameEn: 'Korean – Grammar & reading',
      emoji: '📗',
      target: '중급으로 가는 단계',
      targetEn: 'Moving up to intermediate',
      summary: '문장 구조와 연결어미를 정리하고, 짧은 글을 읽으며 뜻을 확인합니다.',
      summaryEn: 'Sentence patterns and connecting endings, checked against short reading passages.',
      points: ['문장 구조와 조사', '연결어미로 문장 잇기', '짧은 글 읽고 요약하기'],
      pointsEn: ['Sentence structure and particles', 'Joining sentences with endings', 'Reading short texts and summarising'],
      korean: true
    },
    {
      id: 'etc',
      name: '기타',
      nameEn: 'Other',
      emoji: '✏️',
      target: '직접 작성',
      targetEn: 'Tell us what you need',
      summary: '위 분야에 없으면 원하는 수업을 직접 적어 주세요. 상담 후 커리큘럼을 맞춥니다.',
      summaryEn: 'If your goal is not listed, describe it. We build the curriculum after a short consultation.',
      points: ['원하는 분야 직접 작성', '레벨테스트에서 목표 확인', '교재·자료 맞춤 준비'],
      pointsEn: ['Describe your own goal', 'Goals checked in the free level test', 'Materials prepared for you'],
      custom: true,
      customLabel: '수업 분야 (직접 작성)',
      customLabelEn: 'Subject (write your own)'
    }
  ],

  /* 요일 (0=일 … 6=토) — 일요일부터 토요일까지 모두 선택할 수 있습니다 */
  weekdays: [
    { value: 0, label: '일', labelEn: 'Sun', fullEn: 'Sunday' },
    { value: 1, label: '월', labelEn: 'Mon', fullEn: 'Monday' },
    { value: 2, label: '화', labelEn: 'Tue', fullEn: 'Tuesday' },
    { value: 3, label: '수', labelEn: 'Wed', fullEn: 'Wednesday' },
    { value: 4, label: '목', labelEn: 'Thu', fullEn: 'Thursday' },
    { value: 5, label: '금', labelEn: 'Fri', fullEn: 'Friday' },
    { value: 6, label: '토', labelEn: 'Sat', fullEn: 'Saturday' }
  ],

  /* 안내 문구 */
  notes: {
    changePolicy: '당일 취소는 불가(환불 불가)하오니, 반드시 수업 하루 전까지 ‘내 강의실’에서 강사 가능 시간을 확인한 뒤 다른 요일·시간을 클릭하여 변경해 주세요.',
    changePolicyEn: 'Same-day cancellation is not possible and is not refunded. Please change your class at least one day before, in My Classroom: check the teacher’s available times and click another day and time.',
    lateCancelStudent: '당일 취소는 수업 진행으로 간주되며 환불되지 않습니다. 수업 1회가 차감되고, 강사 수업료 50%는 강사에게, 나머지 50%는 회사 수익으로 정산됩니다.',
    lateCancelStudentEn: 'A same-day cancellation counts as a class delivered and is not refunded. One class is deducted; 50% of the lesson fee goes to the teacher and 50% is kept by the school.',
    lateCancelTeacher: '강사 사정으로 당일 수업이 취소되면 수강생에게 1,000원 할인 쿠폰이 발행되고, 강사 페이에서는 해당 회차 수업료 미지급과 1,000원 공제가 함께 적용됩니다.',
    lateCancelTeacherEn: 'If a class is cancelled by the teacher on the day, the student receives a ₩1,000 discount coupon and ₩1,000 is deducted from the teacher’s pay for that class.',
    price: '표시 금액은 실제 수강료입니다. 1개월은 주 4주(주 1회 4회 ~ 주 7회 28회) 기준이며, 3·6개월은 기간 할인이 적용됩니다. 매월 1일 결제·갱신하고, 첫 달은 첫 수업 시작일부터 그 달 말일까지 남은 실제 수업 횟수만큼 일할 계산합니다.',
    priceEn: 'Prices shown are the actual tuition. One month counts four weeks (1×–7×/week = 4 to 28 classes); 3- and 6-month plans include a term discount. Tuition is billed and renewed on the 1st of each month; the first month is prorated by the remaining classes from your start date to the end of that month.',
    payment: '계좌이체 후 관리자가 입금을 확인하면 수업권이 활성화됩니다. (보통 24시간 이내)',
    paymentEn: 'After your bank transfer is confirmed, your class credits are activated — usually within 24 hours.',
    refund: '수강 시작 전에는 결제일로부터 7일 이내 전액 환불됩니다. 수강 시작 후에는 진행한 수업과 할인 반영분을 공제한 잔여 금액을 환불합니다. 당일 취소·불참(노쇼) 수업은 환불되지 않습니다.',
    refundEn: 'Before classes begin, a full refund is available within 7 days of payment. After they begin, the remaining amount is refunded minus classes already taken and the term discount. Same-day cancellations and no-shows are not refunded.',
    koreanClass: '한국어 수업은 국내에 거주하는 선생님이 맡으며, 수강료는 ‘국내 거주’ 유형과 같습니다.',
    koreanClassEn: 'Korean classes are taught by a teacher based in Korea; the tuition follows the “Teacher based in Korea” rate.'
  }
};
