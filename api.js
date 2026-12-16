/* 자동 생성 — 원본 backend/api.src.js · python3 tools/build-api.py */
function(e){
var __postBody=null;
if(e&&e.postData&&e.postData.contents){
var __raw=String(e.postData.contents);
var __parsed={};
try{__parsed=JSON.parse(__raw)||{};}catch(err){__parsed={};}
__postBody=__parsed;
}
var DB_NAME='샤온잉글리쉬 실시간 운영 DB';
var PROP_SS_ID='SS_ID';
var PROP_ADMIN_PIN='ADMIN_PIN';     // 관리자 비밀번호를 담는 속성 이름
var PROP_INVITE='INVITE_CODE';       // 지인 강사가 스스로 등록할 때 쓰는 초대코드
var ROOM_PREFIX='shaon';
var VERSION='2026-12-17-live-25';
var RATE_TABLE_={ph:{30:8000,50:12000},kr:{30:13000,50:25000}};
var TERM_DISCOUNT_={1:0,3:0.05,6:0.1};
var MONTHLY_WEEKS_=4;
var COUPON_CODES_=['DAANGN1000','당근1000'];
var COUPON_AMOUNT_=1000;
function couponKey_(v){return String(v==null?'':v).replace(/\s+/g,'').toUpperCase();}
function couponOf_(v){var k=couponKey_(v);return COUPON_CODES_.indexOf(k)>=0?k:'';}
function priceOf_(weekly,months,minutes,teacherType){
var rate=((RATE_TABLE_[String(teacherType||'')]||{})[Number(minutes)])||0;
var w=Number(weekly)||0,m=Number(months)||0;
if(!rate||!w||!m)return 0;
return Math.round(rate*w*MONTHLY_WEEKS_*m*(1-(TERM_DISCOUNT_[m]||0))/100)*100;
}
var LEVELTEST_NOTIFY_TO='4tutors2@gmail.com';
var TEACHER_NOTIFY_TO='4tutors2@gmail.com';
var NOTIFY_CC='4tutors@kakao.com';
var MAIL_TAG={
reg:'[샤온 등록]',
lt:'[샤온 레벨테스트]',
pay:'[샤온 결제]',
lesson:'[샤온 수업]'
};
var SITE_URL='https://shaonenglish.github.io/shaon-english/';
var ADMIN_TEACHERS_URL=SITE_URL+'?modal=admin&tab=teachers';
var ADMIN_INQUIRIES_URL=SITE_URL+'?modal=admin&tab=inquiries';
var KAKAO_CHAT_URL='https://pf.kakao.com/_WTkxmX/chat';   // 카카오톡 1:1 채널(문의·일정 변경)
var BRAND={ko:'샤온잉글리쉬',en:'ShaOn English',email:'4tutors@kakao.com'};
var TH='text-align:left;padding:7px 10px 7px 0;color:#7a859c;font-weight:700;white-space:nowrap';
var PHONICS_COUPANG={
all:'https://www.coupang.com/vp/products/9873319361',
set:'https://www.coupang.com/vp/products/9872860543?itemId=29576636578&vendorItemId=96481072402',
v5:'https://www.coupang.com/vp/products/9872943231?itemId=29576934080&vendorItemId=96481361629'
};
var SHEETS={
Teachers:[
'teacherId','name','email','type','subjects','availableDays','availableSlots',
'standby','pin','approved','activeCount','createdAt',
'login','kakaoId','availabilityJson','place','note','updatedAt','phone',
'photo','strengths','featuredOnHome','appeal','career',
'payoutMethod','payoutAccount','payoutHolder',
'agreedAt','agreementVer'
],
Bookings:[
'bookingId','studentName','studentContact','studentPin','program','duration','days','time',
'teacherType','matchedTeacherId','matchedTeacherName','roomName','roomSecret','status','createdAt',
'subject','studentAge','prefs','weekly','months','price','matchedAt','note','updatedAt',
'priceBase','couponCode','couponDiscount','ownCouponDiscount',
'teacherMailAt'
],
LevelTests:[
'testId','name','contact','preferredTime','program','matchedTeacherId','matchedTeacherName',
'status','createdAt',
'studentPin','teacherType','prefs','matchedAt','note','updatedAt',
'requestedTeacherId','requestedTeacherName',
'email','reportJson','reportSentAt','reportTo',
'prefStart','prefDays','prefTime','confirmedDays','confirmedTime',
'confirmedRank','confirmedSlot'
],
Files:[
'fileId','studentContact','enrollmentId','name','mime','size','url','note','uploadedBy','createdAt','driveId',
'kind','bookId','emailSentAt','emailTo'
],
Comments:[
'commentId','teacherId','teacherName','studentName','studentContact','enrollmentId','bookingId',
'date','week','line1','line2','createdAt'
],
Inquiries:[
'inquiryId','kind','name','phone','email','title','body','pw','status',
'reply','replyAt','createdAt','teacherId','teacherName','updatedAt'
]
};
var ACTIVE_STATUS={matched:1,confirmed:1,active:1};
var DAY_LABEL={1:'월',2:'화',3:'수',4:'목',5:'금',6:'토',0:'일'};
function hasDay_(v){return v!==''&&v!==null&&v!==undefined&&!isNaN(Number(v));}
function dayLabel_(v){return hasDay_(v)?(DAY_LABEL[Number(v)]||''):'';}
function route_(action,p,callback){
var res;
try{
res=handle_(action,p||{});
}catch(err){
res={ok:false,error:String((err&&err.message)||err)};
}
res.action=action;
res.version=VERSION;
return out_(res,callback);
}
function out_(obj,callback){
var json=JSON.stringify(obj);
if(callback){
return ContentService.createTextOutput(callback+'('+json+')')
.setMimeType(ContentService.MimeType.JAVASCRIPT);
}
return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
var ROUTES_={
submitBooking:submitBooking_,
submitLevelTest:submitLevelTest_,
studentLookup:studentLookup_,
postTestLookup:postTestLookup_,
inviteRegisterTeacher:inviteRegisterTeacher_,
submitInquiry:submitInquiry_,
inquiryList:inquiryList_,
inquiryView:inquiryView_,
teacherAgree:teacherAgree_,
teacherLogin:teacherLogin_,
teacherStatus:teacherStatus_,
setStandby:setStandby_,
setAvailability:setAvailability_,
setTeacherProfile:setTeacherProfile_,
changeTeacherPin:changeTeacherPin_,
publicTeachers:publicTeachers_,
studentFiles:studentFiles_,
uploadStudentFile:uploadStudentFile_,
deleteStudentFile:deleteStudentFile_,
assignBook:uploadStudentFile_,
bookCatalog:bookCatalog_,
getBookPdf:getBookPdf_,
sendLessonReview:sendLessonReview_,
sendLevelTestReport:sendLevelTestReport_,
teacherConfirmTest:teacherConfirmTest_,
sendStudentWelcome:sendStudentWelcome_,
saveLessonComment:saveLessonComment_,
monthComments:monthComments_,
warmup:warmup_,
adminCheck:adminCheck_,
adminState:adminState_,
adminRegisterTeacher:adminRegisterTeacher_,
adminSetInviteCode:adminSetInviteCode_,
adminGetInviteCode:adminGetInviteCode_,
adminUpdateTeacher:adminUpdateTeacher_,
adminSendTeacherApprovalMail:adminSendTeacherApprovalMail_,
adminSetFeatured:adminSetFeatured_,
adminAssign:adminAssign_,
adminDelete:adminDelete_,
adminInquiries:adminInquiries_,
adminReply:adminReply_,
ping:function(p){return{ok:true,time:nowIso_(),db:getDb_().getId()};},
pool:function(p){return{ok:true,pool:pool_()};}
};
function handle_(action,p){
var f=ROUTES_[action];
return f?f(p||{}):{ok:false,error:'unknown action: '+action};
}
function getDb_(){
var props=PropertiesService.getScriptProperties();
var id=props.getProperty(PROP_SS_ID);
if(id){
try{
var ss=SpreadsheetApp.openById(id);
ensureTabs_(ss);
return ss;
}catch(err){}
}
var created=SpreadsheetApp.create(DB_NAME);
props.setProperty(PROP_SS_ID,created.getId());
ensureTabs_(created);
return created;
}
function ensureTabs_(ss){
Object.keys(SHEETS).forEach(function(name){
var sh=ss.getSheetByName(name);
if(!sh){
sh=ss.insertSheet(name);
sh.getRange(1,1,1,SHEETS[name].length).setValues([SHEETS[name]]);
sh.setFrozenRows(1);
return;
}
var last=sh.getLastColumn();
var head=last?sh.getRange(1,1,1,last).getValues()[0].map(String):[];
if(head.join('')===''){
sh.getRange(1,1,1,SHEETS[name].length).setValues([SHEETS[name]]);
sh.setFrozenRows(1);
return;
}
var missing=SHEETS[name].filter(function(h){return head.indexOf(h)<0;});
if(missing.length){
sh.getRange(1,head.length+1,1,missing.length).setValues([missing]);
}
});
var def=ss.getSheetByName('Sheet1');
if(def&&ss.getSheets().length>3){
try{ss.deleteSheet(def);}catch(err){}
}
}
function sheet_(name){
var ss=getDb_();
return ss.getSheetByName(name);
}
function headerOf_(sh){
var last=sh.getLastColumn();
if(!last)return[];
return sh.getRange(1,1,1,last).getValues()[0].map(String);
}
function textCell_(sh,name,rowIndex){
var col=headerOf_(sh).indexOf(name)+1;
if(!col)return;
try{
if(rowIndex&&rowIndex>1)sh.getRange(rowIndex,col).setNumberFormat('@');
else sh.getRange(2,col,Math.max(sh.getMaxRows()-1,1),1).setNumberFormat('@');
}catch(err){}
}
function readRows_(name){
var sh=sheet_(name);
var values=sh.getDataRange().getValues();
if(!values||values.length<2)return[];
var head=values[0].map(String);
var out=[];
for(var i=1;i<values.length;i++){
var r=values[i];
var joined=r.join('');
if(!String(joined).trim())continue;
var o={_row:i+1};
for(var c=0;c<head.length;c++)o[head[c]]=norm_(r[c]);
out.push(o);
}
return out;
}
function norm_(v){
if(v===null||v===undefined)return'';
if(v instanceof Date)return Utilities.formatDate(v,'Asia/Seoul',"yyyy-MM-dd'T'HH:mm:ss");
return v;
}
function append_(name,obj){
var sh=sheet_(name);
var head=headerOf_(sh);
var row=head.map(function(h){
var v=obj[h];
return(v===undefined||v===null)?'':v;
});
if(obj&&obj.pin!==undefined)textCell_(sh,'pin',sh.getLastRow()+1);
if(obj&&obj.payoutAccount!==undefined)textCell_(sh,'payoutAccount',sh.getLastRow()+1);
sh.appendRow(row);
return obj;
}
function updateById_(name,key,id,patch){
var sh=sheet_(name);
var head=headerOf_(sh);
var rows=readRows_(name);
var hit=null;
for(var i=0;i<rows.length;i++){if(String(rows[i][key])===String(id)){hit=rows[i];break;}}
if(!hit)return null;
var merged={};
head.forEach(function(h){merged[h]=hit[h];});
Object.keys(patch).forEach(function(k){if(head.indexOf(k)>=0)merged[k]=patch[k];});
merged.updatedAt=nowIso_();
if(patch&&patch.pin!==undefined)textCell_(sh,'pin',hit._row);
if(patch&&patch.payoutAccount!==undefined)textCell_(sh,'payoutAccount',hit._row);
sh.getRange(hit._row,1,1,head.length).setValues([head.map(function(h){return merged[h];})]);
return merged;
}
function locked_(fn){
var lock=LockService.getScriptLock();
lock.waitLock(30000);
try{return fn();}finally{try{lock.releaseLock();}catch(err){}}
}
function findRow_(name,key,id){
var hit=null;
readRows_(name).forEach(function(r){if(String(r[key])===String(id))hit=r;});
return hit;
}
function deleteById_(name,key,id){
var sh=sheet_(name);
var rows=readRows_(name);
for(var i=0;i<rows.length;i++){
if(String(rows[i][key])===String(id)){sh.deleteRow(rows[i]._row);return true;}
}
return false;
}
function nowIso_(){
return Utilities.formatDate(new Date(),'Asia/Seoul',"yyyy-MM-dd'T'HH:mm:ss");
}
function isTrue_(v){
var s=String(v).toLowerCase();
return v===true||s==='true'||s==='1'||s==='y'||s==='yes'||s==='on';
}
function isOn_(v){
var s=String(v).trim().toUpperCase();
return s==='ON'||s==='TRUE'||s==='Y'||s==='YES'||s==='1';
}
function list_(v){
if(!v)return[];
if(Object.prototype.toString.call(v)==='[object Array]')return v.map(String);
return String(v).split(',').map(function(s){return s.trim();}).filter(Boolean);
}
function toMin_(t){
var parts=String(t||'0:0').split(':');
return(Number(parts[0])||0)*60+(Number(parts[1])||0);
}
function pad2_(n){return(n<10?'0':'')+n;}
function hash_(str){
var h=2166136261;
var v=String(str);
for(var i=0;i<v.length;i++){h^=v.charCodeAt(i);h=Math.imul(h,16777619);}
return(h>>>0).toString(36);
}
function rand_(n){
var chars='abcdefghijkmnpqrstuvwxyz23456789';
var s='';
for(var i=0;i<n;i++)s+=chars.charAt(Math.floor(Math.random()*chars.length));
return s;
}
function digits_(v){return String(v||'').replace(/[^0-9]/g,'');}
function pinOf_(contact){
var d=digits_(contact);
return d.length>=4?d.slice(-4):d;
}
function seqId_(sheetName,key,prefix,idField){
var rows=readRows_(sheetName);
var n=rows.length+1;
var base=prefix+Utilities.formatDate(new Date(),'Asia/Seoul','yyMMdd')+'-';
var taken={};
rows.forEach(function(r){taken[String(r[idField])]=1;});
var id;
do{id=base+('00'+n).slice(-3);n++;}while(taken[id]);
return id;
}
function availabilityOf_(t){
var out={};
if(t.availabilityJson){
try{
var parsed=JSON.parse(String(t.availabilityJson));
if(parsed&&typeof parsed==='object'){
Object.keys(parsed).forEach(function(wd){
out[String(wd)]=(parsed[wd]||[]).map(String);
});
return out;
}
}catch(err){}
}
var days=list_(t.availableDays).map(Number).filter(function(n){return!isNaN(n);});
var slots=list_(t.availableSlots);
days.forEach(function(wd){out[String(wd)]=slots.slice();});
return out;
}
function availCols_(a){
var av={},slots={},days=[];
Object.keys(a||{}).forEach(function(wd){
var s=(a[wd]||[]).map(String).filter(Boolean);
if(s.length){av[String(wd)]=s;days.push(Number(wd));s.forEach(function(x){slots[x]=1;});}
});
return{
availabilityJson:JSON.stringify(av),
availableDays:days.sort(function(x,y){return x-y;}).join(','),
availableSlots:Object.keys(slots).sort(function(x,y){return toMin_(x)-toMin_(y);}).join(',')
};
}
function availAt_(t,weekday,time,minutes){
var av=availabilityOf_(t);
var slots=av[String(weekday)]||[];
var step=30;
var start=toMin_(time);
var end=start+Number(minutes||30);
for(var m=start;m<end;m+=step){
if(slots.indexOf(pad2_(Math.floor(m/60))+':'+pad2_(m%60))<0)return false;
}
return true;
}
function busyAt_(teacherId,weekday,time,minutes){
var rows=readRows_('Bookings');
var start=toMin_(time);
var end=start+Number(minutes||30);
for(var i=0;i<rows.length;i++){
var b=rows[i];
if(String(b.matchedTeacherId)!==String(teacherId))continue;
if(!ACTIVE_STATUS[String(b.status)])continue;
var days=list_(b.days).map(function(d){return String(d);});
if(days.indexOf(String(weekday))<0&&String(b.days).indexOf(DAY_LABEL[weekday])<0)continue;
var bStart=toMin_(b.time);
var bEnd=bStart+Number(b.duration||30);
if(start<bEnd&&bStart<end)return true;
}
return false;
}
function busyList_(teacherId){
var out=[];
readRows_('Bookings').forEach(function(b){
if(String(b.matchedTeacherId)!==String(teacherId))return;
if(!ACTIVE_STATUS[String(b.status)])return;
var mins=Number(b.duration||30);
list_(b.days).forEach(function(d){
var wd=hasDay_(d)?Number(d):'일월화수목금토'.indexOf(String(d).trim());
if(wd<0)return;
out.push({weekday:wd,time:String(b.time),minutes:mins});
});
});
return out;
}
var APPEAL_LIMIT=1200;
function appealOf_(v){return String(v==null?'':v).slice(0,APPEAL_LIMIT);}
var PAYOUT_METHODS=['GCash','Maya','BDO','BPI','Metrobank','UnionBank'];
function payoutMethodOf_(v){
var s=String(v==null?'':v).trim().toLowerCase(),m='';
for(var i=0;i<PAYOUT_METHODS.length;i++)if(PAYOUT_METHODS[i].toLowerCase()===s)m=PAYOUT_METHODS[i];
return m;
}
function isWallet_(m){return m==='GCash'||m==='Maya';}
function payoutOf_(t){
var m=payoutMethodOf_(t&&t.payoutMethod);
var a=String((t&&t.payoutAccount)||'').replace(/[^0-9]/g,'').slice(0,24);
if(isWallet_(m)&&a.length===10&&a.charAt(0)==='9')a='0'+a;
var h=String((t&&t.payoutHolder)||'').replace(/\s+/g,' ').trim().slice(0,80);
return{payoutMethod:m,payoutAccount:a,payoutHolder:h};
}
function payoutPatch_(p){
if(p.payoutMethod===undefined&&p.payoutAccount===undefined&&p.payoutHolder===undefined)return null;
var v=payoutOf_(p),m=v.payoutMethod,a=v.payoutAccount;
if(!m&&!a&&!v.payoutHolder)return{patch:v};
if(!m)return{error:'payout_method'};
if(isWallet_(m)){if(!/^09[0-9]{9}$/.test(a))return{error:'payout_account'};}
else if(a.length<6||a.length>20)return{error:'payout_account'};
if(!/[A-Za-z]/.test(v.payoutHolder))return{error:'payout_holder'};
return{patch:v};
}
function featuredFlag_(t){
var raw=t&&t.featuredOnHome;
var s=String(raw==null?'':raw).trim().toUpperCase();
if(s==='TRUE'||s==='ON'||s==='Y'||s==='YES'||s==='1')return true;
if(s==='FALSE'||s==='OFF'||s==='N'||s==='NO'||s==='0')return false;
return isTrue_(t&&t.approved);
}
function findTeacherById_(id){
var rows=readRows_('Teachers');
for(var i=0;i<rows.length;i++){
if(String(rows[i].teacherId)===String(id))return rows[i];
}
return null;
}
function activeCountOf_(teacherId){
var rows=readRows_('Bookings');
var n=0;
for(var i=0;i<rows.length;i++){
if(String(rows[i].matchedTeacherId)===String(teacherId)&&ACTIVE_STATUS[String(rows[i].status)])n++;
}
return n;
}
function refreshCounts_(){
var teachers=readRows_('Teachers');
var counts={};
var rows=readRows_('Bookings');
rows.forEach(function(b){
if(ACTIVE_STATUS[String(b.status)]){
var id=String(b.matchedTeacherId);
counts[id]=(counts[id]||0)+1;
}
});
var sh=sheet_('Teachers');
var head=headerOf_(sh);
var col=head.indexOf('activeCount')+1;
if(!col)return;
teachers.forEach(function(t){
var n=counts[String(t.teacherId)]||0;
if(String(t.activeCount)!==String(n))sh.getRange(t._row,col).setValue(n);
});
}
function candidates_(type,subject,subjects){
var wanted=list_(subjects).map(String).filter(function(s){return s&&s!=='etc';});
if(!wanted.length&&subject&&subject!=='etc')wanted=[String(subject)];
var rows=readRows_('Teachers');
return rows.filter(function(t){
if(!isTrue_(t.approved))return false;
if(!isOn_(t.standby))return false;
if(String(t.type)!==String(type))return false;
var subs=list_(t.subjects);
if(wanted.length&&subs.length&&!wanted.some(function(w){return subs.indexOf(w)>=0;}))return false;
return true;
});
}
function matchTeacher_(type,subject,prefs,minutes,subjects){
var cands=candidates_(type,subject,subjects);
if(!cands.length)return null;
for(var i=0;i<prefs.length;i++){
var p=prefs[i];
if(!p||!hasDay_(p.weekday)||!p.time)continue;
var wd=Number(p.weekday);
var time=String(p.time);
var free=cands.filter(function(t){
if(!availAt_(t,wd,time,minutes))return false;
if(busyAt_(t.teacherId,wd,time,minutes))return false;
return true;
});
if(!free.length)continue;
free.sort(function(a,b){
var ca=Number(a.activeCount)||0,cb=Number(b.activeCount)||0;
if(ca!==cb)return ca-cb;
var da=String(a.createdAt||''),db=String(b.createdAt||'');
if(da!==db)return da<db?-1:1;
return String(a.teacherId)<String(b.teacherId)?-1:1;
});
return{teacher:free[0],pref:{weekday:wd,time:time,rank:i+1}};
}
return null;
}
function roomNameFor_(bookingId,teacherId,secret){
var token=hash_(bookingId+'|'+(teacherId||'')+'|'+secret).slice(0,8);
var who=String(bookingId).replace(/[^a-zA-Z0-9]/g,'').slice(-6).toLowerCase()||'class';
return ROOM_PREFIX+'-'+who+'-'+token;
}
function pool_(){
var rows=readRows_('Teachers');
var out=[];
rows.forEach(function(t){
out.push({
teacherId:t.teacherId,
name:t.name,
type:t.type,
subjects:list_(t.subjects),
days:Object.keys(availabilityOf_(t)).map(Number),
slots:list_(t.availableSlots),
availability:availabilityOf_(t),
standby:isOn_(t.standby)?'ON':'OFF',
approved:isTrue_(t.approved)
});
});
return out;
}
function publicTeachers_(){
var rows=readRows_('Teachers');
var out=[];
rows.forEach(function(t){
if(!isTrue_(t.approved))return;
if(!featuredFlag_(t))return;
var av=availabilityOf_(t);
out.push({
teacherId:t.teacherId,
name:t.name,
type:t.type,
subjects:list_(t.subjects),
strengths:String(t.strengths||''),
appeal:String(t.appeal||''),
photo:String(t.photo||''),
place:String(t.place||''),
availability:av,
days:Object.keys(av).map(Number).sort(function(a,b){return a-b;}),
busy:busyList_(t.teacherId),
featuredOnHome:featuredFlag_(t),
activeCount:Number(t.activeCount)||0
});
});
out.sort(function(a,b){
var ca=Number(a.activeCount)||0,cb=Number(b.activeCount)||0;
if(ca!==cb)return ca-cb;
return String(a.teacherId)<String(b.teacherId)?-1:1;
});
return{ok:true,teachers:out};
}
function studentLookup_(p){
var name=String(p.name||'').replace(/\s/g,'');
var pin=digits_(p.pin);
if(!name||!pin)return NF_('name and pin required');
var bookings=readRows_('Bookings').filter(function(b){
return String(b.studentName).replace(/\s/g,'')===name&&String(b.studentPin)===pin;
}).map(publicBooking_);
var tests=readRows_('LevelTests').filter(function(l){
return String(l.name).replace(/\s/g,'')===name&&String(l.studentPin)===pin;
}).map(publicTest_);
return{ok:true,bookings:bookings,levelTests:tests};
}
function publicBooking_(b){
return{
bookingId:b.bookingId,
studentName:b.studentName,
program:b.program,
subject:b.subject||'',
duration:Number(b.duration)||30,
days:b.days,
time:b.time,
teacherType:b.teacherType,
matchedTeacherId:b.matchedTeacherId||'',
matchedTeacherName:b.matchedTeacherName||'',
roomName:b.roomName||'',
status:b.status,
createdAt:b.createdAt,
prefs:parsePrefs_(b.prefs),
price:b.price===''||b.price==null?'':Number(b.price),
priceBase:b.priceBase?Number(b.priceBase):'',
couponCode:b.couponCode||'',
couponDiscount:Number(b.couponDiscount)||0,
ownCouponDiscount:Number(b.ownCouponDiscount)||0,
note:b.note||''
};
}
function publicTest_(l){
return{
testId:l.testId,
name:l.name,
program:l.program,
preferredTime:l.preferredTime,
teacherType:l.teacherType||'',
matchedTeacherId:l.matchedTeacherId||'',
matchedTeacherName:l.matchedTeacherName||'',
status:l.status,
createdAt:l.createdAt,
prefs:parsePrefs_(l.prefs),
note:l.note||'',
prefStart:l.prefStart||'',
prefDays:list_(l.prefDays).map(Number),
prefTime:l.prefTime||'',
confirmedDays:list_(l.confirmedDays).map(Number),
confirmedTime:l.confirmedTime||'',
confirmedRank:Number(l.confirmedRank)||0,
confirmedSlot:String(l.confirmedSlot||'')
};
}
var PT_DAYS_=7;   // 결과지 수령 후 7일 이내 정상 수강신청
function ptMask_(s){
s=String(s||'').trim();
if(!s)return'';
return/[가-힣]/.test(s)?s.charAt(0)+s.slice(1).replace(/./g,'○'):s.slice(0,2)+'***';
}
function postTestLookup_(p){
var pin=digits_(p.pin).slice(-4);
if(pin.length!==4)return NF_('pin');
var c=CacheService.getScriptCache(),ck='ptq_'+pin,n=Number(c.get(ck)||0);
if(n>9)return NF_('too_many');
c.put(ck,String(n+1),600);
var nm=String(p.name||'').replace(/\s/g,'');
var rs=readRows_('LevelTests').filter(function(l){
return String(digits_(l.studentPin))===pin&&(!nm||String(l.name||'').replace(/\s/g,'')===nm);
});
if(!rs.length)return{ok:true,found:false};
if(!nm&&rs.some(function(x){return String(x.name)!==String(rs[0].name);}))return{ok:true,found:false,needName:true};
var l=rs[0];
rs.forEach(function(x){if(String(x.createdAt)>String(l.createdAt))l=x;});
var t=l.matchedTeacherId?findTeacherById_(l.matchedTeacherId):null;
var b=String(l.reportSentAt||l.createdAt||'').slice(0,10);
var due=b?new Date(Date.parse(b+'T00:00:00Z')+PT_DAYS_*864e5).toISOString().slice(0,10):'';
var ty=t?{id:String(t.teacherId),n:String(t.name||''),ty:String(t.type||''),av:availabilityOf_(t),bz:busyList_(t.teacherId),st:isOn_(t.standby)?1:0}:null;
var ctMat=/([0-2][0-9]):([0-5][0-9])/.exec(String(l.confirmedTime||''));
var cd=list_(l.confirmedDays).map(Number),ct=ctMat?ctMat[1]+':'+ctMat[2]:'',cs=String(l.prefStart||'').slice(0,10);
var ptMat=/([0-2][0-9]):([0-5][0-9])/.exec(String(l.prefTime||''));
var pd=list_(l.prefDays).map(Number).filter(function(n){return n>=0&&n<=6;});
var ptm=ptMat?ptMat[1]+':'+ptMat[2]:'';
var rp=parseReport_(l.reportJson),mi=Number(rp&&rp.minutes)===50?50:(rp&&rp.minutes?30:0);
return{
ok:true,found:true,n:ptMask_(l.name),pg:String(l.program||''),due:due,t:ty,
confirmedDays:cd,confirmedTime:ct,confirmedStartDate:cs,minutes:mi,
pfD:pd,pfT:ptm
};
}
function parsePrefs_(v){
if(!v)return[];
if(Object.prototype.toString.call(v)==='[object Array]')return v;
try{
var a=JSON.parse(String(v));
return Object.prototype.toString.call(a)==='[object Array]'?a:[];
}catch(err){return[];}
}
function submitBooking_(p){
return locked_(function(){
var name=String(p.studentName||'').trim();
var contact=String(p.studentContact||'').trim();
if(name.length<2)return NF_('studentName required');
if(digits_(contact).length<4)return NF_('studentContact required');
var prefs=parsePrefs_(p.prefs);
if(!prefs.length&&hasDay_(p.weekday)&&p.time)prefs=[{weekday:Number(p.weekday),time:String(p.time)}];
var minutes=Number(p.duration)||30;
var bookingId=seqId_('Bookings','bookingId','BK','bookingId');
var secret=rand_(6);
var p1=prefs[0]||{},wd0=Number(p1.weekday),tm0=String(p1.time||'');
var pt=p.preferredTeacherId?findTeacherById_(String(p.preferredTeacherId)):null;
var pref0=pt&&isTrue_(pt.approved)&&(!p.teacherType||String(pt.type)===String(p.teacherType))&&
hasDay_(wd0)&&tm0&&availAt_(pt,wd0,tm0,minutes)&&!busyAt_(pt.teacherId,wd0,tm0,minutes)
?{teacher:pt,pref:{weekday:wd0,time:tm0,rank:1}}:null;
var match=pref0||(p.preferredTeacherId?null:matchTeacher_(p.teacherType,p.program,prefs,minutes,p.subjects));
var teacher=match?match.teacher:null;
var pref=match?match.pref:(prefs[0]||{});
var basePrice=priceOf_(p.weekly,p.months,minutes,p.teacherType);
if(!basePrice)basePrice=Number(p.priceBase)>0?Number(p.priceBase):(Number(p.price)||0);
var couponCode=couponOf_(p.couponCode);
var codeDiscount=couponCode?Math.min(COUPON_AMOUNT_,basePrice):0;
var ownDiscount=Math.max(0,Number(p.ownCouponDiscount)||0);
if(ownDiscount>basePrice-codeDiscount)ownDiscount=Math.max(0,basePrice-codeDiscount);
var payPrice=Math.max(0,basePrice-codeDiscount-ownDiscount);
var row={
bookingId:bookingId,
studentName:name,
studentContact:contact,
studentPin:pinOf_(contact),
program:p.program||'',
subject:p.subject||'',
duration:minutes,
days:dayLabel_(pref.weekday),
time:pref.time||'',
teacherType:p.teacherType||'',
matchedTeacherId:teacher?teacher.teacherId:'',
matchedTeacherName:teacher?teacher.name:'',
roomName:teacher?roomNameFor_(bookingId,teacher.teacherId,secret):'',
roomSecret:teacher?secret:'',
status:teacher?'matched':'waiting',
createdAt:nowIso_(),
studentAge:p.studentAge||'',
prefs:JSON.stringify(prefs),
weekly:p.weekly||'',
months:p.months||'',
price:payPrice,
priceBase:basePrice,
couponCode:couponCode,
couponDiscount:codeDiscount,
ownCouponDiscount:ownDiscount,
matchedAt:teacher?nowIso_():'',
note:String(p.note||'').slice(0,500),
updatedAt:nowIso_()
};
append_('Bookings',row);
refreshCounts_();
var teacherMail=null;
if(teacher){
try{teacherMail=teacherClassNotify_(row);}catch(err){teacherMail={sent:false,reason:'error'};}
}
var saved=publicBooking_(row);
saved.prefRank=pref.rank||'';
saved.waiting=!teacher;
return{
ok:true,
booking:saved,
matched:!!teacher,
teacherMail:teacherMail,
message:teacher
?pref.rank+'순위('+DAY_LABEL[pref.weekday]+' '+pref.time+')로 '+teacher.name+' 강사님이 배정되었습니다.'
:'조건에 맞는 대기 강사가 없어 매칭 대기로 접수되었습니다. 원장님이 직접 배정합니다.'
};
});
}
var PROGRAM_NAMES_={
'conv':'일상회화','reading':'독해','grammar':'문법','phonics':'파닉스',
'ko-hangul':'한국어 · 한글 기초','ko-conv':'한국어 · 회화','ko-grammar':'한국어 · 문법·읽기','etc':'기타'
};
var TEACHER_TYPE_NAMES_={ph:'필리핀 현지 원어민',kr:'국내 거주 원어민'};
function emailOk_(v){
var s=String(v==null?'':v).trim();
return/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)?s:'';
}
function levelTestMail_(row,prefs,opt){
var o=opt||{};
var programName=String(o.programName||'')||(PROGRAM_NAMES_[String(row.program||'')]||String(row.program||''));
var isPhonics=String(row.program||'')==='phonics'||programName.indexOf('파닉스')>=0;
var teacherName=String(o.requestedName||row.requestedTeacherName||row.matchedTeacherName||'');
var when=(prefs||[]).map(function(p,i){
if(!p||!hasDay_(p.weekday)||!p.time)return'';
return(i+1)+'순위 '+dayLabel_(p.weekday)+' '+String(p.time);
}).filter(function(x){return!!x;}).join(' · ');
var email=String(o.email||row.email||'');
var typeName=TEACHER_TYPE_NAMES_[String(row.teacherType||'')]||String(row.teacherType||'');
var statusText=(String(row.status)==='matched')
?('자동 배정 — '+String(row.matchedTeacherName||''))
:'매칭 대기 (관리자 페이지에서 배정)';
var timeText=Utilities.formatDate(new Date(String(row.createdAt||nowIso_())),'Asia/Seoul','yyyy-MM-dd HH:mm');
var rows=[
['이름',String(row.name||'')],
['연락처',String(row.contact||'')],
['이메일',email||'(없음)'],
['희망 분야',programName],
['희망 강사',teacherName?(teacherName+(typeName?' ('+typeName+')':'')):'(자동 배정)'],
['희망 시간',when||'(미정)'],
['메모',String(row.note||'')||'(없음)'],
['접수 시각',timeText+' (KST)'],
['상태',statusText]
];
var subject=MAIL_TAG.lt+' 무료 레벨테스트 신청 — '+String(row.name||'')+' · '+programName;
var bodyHtml='<div style="'+MW_+'">'+
'<div style="'+S2_+'">학생</div>'+
'<div style="'+S5_+'">'+esc_(String(row.name||''))+'</div>'+
'<div style="'+S6_+'">'+esc_(String(row.contact||''))+(email||row.email?' · '+esc_(String(email||row.email)):'')+'</div>'+
'</div>'+
'<p style="margin:0 0 12px">샤온잉글리쉬에 <b>새 무료 레벨테스트 신청</b>이 들어왔습니다.</p>'+
tbRows_(rows)+
'<p style="'+S7_+'">관리자 페이지 → <b>🎓 레벨테스트</b>에서 확인하고 1·2·3순위 중 시간을 확정해 주세요.</p>';
if(isPhonics){
bodyHtml+='<p style="'+S7_+'">파닉스 단계는 『와우파닉스』 1~5권으로 수업합니다. 강사는 <b>강사 포털 → 📚 수업용 교재</b>에서 무료 열람하고, 학생에게는 아래 구매 링크를 보내 주세요.</p>'+coupangBlock_(true);
}
var mailOpts={
htmlBody:mailShell_(subject,bodyHtml,'관리자 페이지 열기'),
name:BRAND.ko,replyTo:BRAND.email,
cc:NOTIFY_CC
};
var text=subject+'\n\n'+plainOf_(bodyHtml);
return send1_(LEVELTEST_NOTIFY_TO,subject,text,mailOpts);
}
var PROGRAM_NAMES_EN_={
'conv':'Daily conversation','reading':'Reading','grammar':'Grammar','phonics':'Phonics',
'ko-hangul':'Korean – Hangul basics','ko-conv':'Korean – Conversation',
'ko-grammar':'Korean – Grammar & reading','etc':'Other'
};
function teacherLevelTestNotifyMail_(row,prefs,teacher){
try{
var to=emailOk_(teacher&&teacher.email);
if(!to)return{sent:false,reason:'no_email'};
var teacherName=String((teacher&&teacher.name)||'').trim();
var studentName=String(row.name||'').trim()||'A student';
var programName=PROGRAM_NAMES_EN_[String(row.program||'')]||String(row.program||'').trim()||'Not specified';
var slots=(prefs||[]).map(function(p){
if(!p||!hasDay_(p.weekday)||!p.time)return'';
return(DAY_LABEL_EN[Number(p.weekday)]||'')+' '+String(p.time)+' (KST)';
}).filter(function(x){return!!x;});
var note=String(row.note||'').trim().slice(0,500);
var subject='[ShaOn English] New Free Level Test Request — Please confirm within 6 hours';
var ask='Please log in to the Teacher Portal and confirm the time in [Standby & matches] within 6 hours.';
var portalUrl=SITE_URL+'#/teacher';
var rows=[['Student',studentName],['Subject',programName]];
if(slots.length){
slots.forEach(function(s,i){rows.push(['Preferred time '+(i+1),s]);});
}else{
rows.push(['Preferred time','To be arranged with the student']);
}
rows.push(['Note',note||'(none)']);
var bodyHtml='<p style="margin:0 0 10px">'+(teacherName?('Hello, <b>'+esc_(teacherName)+'</b>.'):'Hello.')+'</p>'+
'<p style="'+S3_+'">A student has booked a <b>free level test</b> with you.</p>'+
tbRows_(rows)+
'<div style="margin:16px 0 0;background:#fff8e8;border:1px solid #f0dfb6;border-radius:12px;padding:13px 15px;color:#8a6410;line-height:1.6">'+
esc_(ask)+'</div>';
var text=subject+'\n\n'+plainOf_(bodyHtml)+'\n\nTeacher Portal: '+portalUrl;
return sendNoticeMail_(to,subject,text,bodyHtml,'Open Teacher Portal','',portalUrl);
}catch(err){
return{sent:false,reason:'mail',error:String((err&&err.message)||err)};
}
}
function availSummary_(av){
var days=Object.keys(av||{}).map(Number).sort(function(a,b){return a-b;});
if(!days.length)return'(없음)';
return days.map(function(d){
var slots=(av[String(d)]||[]).slice().sort(function(a,b){return toMin_(a)-toMin_(b);});
if(!slots.length)return'';
var first=String(slots[0]);
var last=String(slots[slots.length-1]);
var endMin=toMin_(last)+30;
var end=(Math.floor(endMin/60)<10?'0':'')+Math.floor(endMin/60)+':'+
((endMin%60)<10?'0':'')+(endMin%60);
return dayLabel_(d)+' '+first+'~'+end;
}).filter(function(x){return!!x;}).join(' · ');
}
function subjectNames_(list){
return list_(list).map(function(id){
return PROGRAM_NAMES_[String(id)]||String(id);
}).join(' · ')||'(없음)';
}
function send1_(to,subject,text,opts,cc){
var o=opts||{};
if(cc)o.cc=cc;
try{
GmailApp.sendEmail(to,subject,text,o);
return{sent:true,to:to,cc:cc||o.cc||'',via:'GmailApp'};
}catch(err1){
var firstErr=String((err1&&err1.message)||err1);
try{
MailApp.sendEmail(to,subject,text,o);
return{sent:true,to:to,cc:cc||o.cc||'',via:'MailApp'};
}catch(err2){
return{sent:false,to:to,reason:'mail',error:String((err2&&err2.message)||err2),gmailError:firstErr};
}
}
}
var MW_='margin:0 0 14px;background:#f6f8fc;border-radius:12px;padding:12px 14px;line-height:1.7';
var TB_='<table style="width:100%;border-collapse:collapse;font-size:14px">';
var TC_='padding:7px 0;color:#1c2740;border-bottom:1px solid #eef2f8';
function tbRows_(rows){
return TB_+rows.map(function(r){
return'<tr><th style="'+TH+';vertical-align:top;border-bottom:1px solid #eef2f8">'+esc_(r[0])+
'</th><td style="'+TC_+'">'+esc_(r[1]).split('\n').join('<br />')+'</td></tr>';
}).join('')+'</table>';
}
var S1_='margin:16px 0 0;background:#f6f8fc;border-radius:12px;padding:14px 16px;color:#1c2740;line-height:1.75';
var S2_='font-size:11.5px;letter-spacing:.08em;color:#7a859c;font-weight:800;margin-bottom:2px';
var S3_='margin:0 0 14px;color:#41506b';
var S4_='margin:14px 0 0;color:#7a859c;font-size:12.5px';
var S5_='font-size:15px;font-weight:800;color:#0f2547';
var S6_='color:#41506b;font-size:13.5px';
var S7_='margin:16px 0 0;color:#41506b';
var S8_='margin:0;padding-left:18px';
function NF_(e){return{ok:false,error:e};}
function NFM_(e,m){var o=NF_(e);o.message=m;return o;}
function plainOf_(html){
return String(html).replace(/<br\s*\/?>/g,'\n').replace(/<\/th>/g,' ').replace(/<\/td>/g,'\n')
.replace(/<\/(p|div|tr|li|h[1-6])>/g,'\n')
.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"')
.replace(/\n{3,}/g,'\n\n').replace(/[ \t]+\n/g,'\n').trim();
}
var RB_='padding:7px 0;color:#1c2740;font-weight:800';
var RD_='padding:7px 0;color:#1c2740';
var BD_='border-bottom:1px solid #eef2f8';
var FB_='margin:16px 0 0;background:#f6f8fc;border-radius:12px;padding:14px 16px;color:#1c2740;line-height:1.8';
var N48_='margin:0;color:#8a6410;font-size:12.5px;background:#fff8ea;border:1px solid #f3e2bd;border-radius:10px;padding:9px 12px';
var SM_='margin:10px 0 0;color:#7a859c;font-size:11.5px;line-height:1.5';
var LK_='color:#1d4f91';
var H2_='font-size:12px;font-weight:800;color:#0f2547;letter-spacing:.08em;margin-bottom:6px';
var H2G_='font-size:12px;font-weight:800;color:#8a6410;letter-spacing:.08em;margin-bottom:4px';
var FB2_='background:#f6f8fc;border-radius:12px;padding:16px 18px;margin:0 0 14px';
var YB_='background:#fff8e8;border:1px solid #f0dfb6;border-radius:12px;padding:14px 16px;margin:0 0 6px';
function rw_(k,v,b){
return'<tr><th style="'+TH+';'+BD_+'">'+k+'</th><td style="'+(b?RB_:RD_)+'">'+v+'</td></tr>';
}
function sendNoticeMail_(to,subject,text,bodyHtml,btnText,cc,href){
return send1_(to,subject,text,{htmlBody:mailShell_(subject,bodyHtml,btnText,href),name:BRAND.ko,replyTo:BRAND.email},cc);
}
function teacherPendingMail_(row,av){
try{
var name=String(row.name||'');
var typeName=TEACHER_TYPE_NAMES_[String(row.type||'')]||String(row.type||'');
var when=availSummary_(av||{});
var subjects=subjectNames_(row.subjects);
var login=String(row.login||'');
var kakao=String(row.kakaoId||'');
var phone=String(row.phone||'');
var appeal=String(row.appeal||'').slice(0,1200);
var strengths=String(row.strengths||'');
var career=String(row.career||'');
var at=Utilities.formatDate(new Date(String(row.createdAt||nowIso_())),'Asia/Seoul','yyyy-MM-dd HH:mm');
var subject=MAIL_TAG.reg+' 새 강사 등록 대기 — '+name+' ('+String(row.teacherId||'')+')';
var rows=[
['이름',name],
['강사 ID',login],
['트랙',typeName],
['경력',career||'(없음)'],
['가능 요일·시간 (KST)',when],
['분야',subjects],
['강점',strengths||'(없음)'],
['자기소개',appeal||'(없음)'],
['카카오톡 / LINE',kakao||'(없음)'],
['연락처',phone||'(없음)'],
['등록 시각',at+' (KST)'],
['상태','승인 대기 (홈페이지·시간표에 아직 노출되지 않음)']
];
var bodyHtml='<p style="margin:0 0 12px">샤온잉글리쉬에 <b>새 강사가 등록 대기</b>로 들어왔습니다.</p>'+
tbRows_(rows)+
'<div style="margin:16px 0 0;background:#f6f8fc;border-radius:12px;padding:13px 15px;color:#41506b">'+
'<b style="color:#0f2547">아래 링크 = 이 강사의 카드가 있는 관리자 강사 리스트</b><br />'+
'<a href="'+ADMIN_TEACHERS_URL+'" style="color:#1d4f91;font-weight:700;word-break:break-all">'+ADMIN_TEACHERS_URL+'</a><br />'+
'<span style="font-size:12.5px">관리자 비밀번호를 넣으면 강사 리스트가 뜨고, 카드의 <b>[✅ 승인]</b>만 누르면 홈페이지·시간표·수업용 교재가 함께 열립니다.</span></div>';
var text=subject+'\n\n'+plainOf_(bodyHtml)+'\n\n'+ADMIN_TEACHERS_URL;
return sendNoticeMail_(TEACHER_NOTIFY_TO,subject,text,bodyHtml,'강사 리스트에서 바로 승인',NOTIFY_CC,ADMIN_TEACHERS_URL);
}catch(err){
return{sent:false,reason:'mail',error:String((err&&err.message)||err)};
}
}
function teacherApprovalMail_(row){
try{
var to=String((row&&row.email)||'').trim();
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to))return{sent:false,reason:'no_email'};
var name=String(row.name||'');
var login=String(row.login||'');
var subject=MAIL_TAG.reg+' 강사 등록이 승인되었습니다 — '+name;
var rows=[
['이름',name],
['강사 ID',login],
['수업용 교재','강사 포털 → 📚 수업용 교재 (와우파닉스 1~5권 열람)'],
['파닉스 수업가이드','강사 포털 → 📚 수업용 교재 → 📘 Phonics Teaching Guide'],
['로그인',SITE_URL+' → 강사 로그인 (강사 ID와 등록할 때 정한 PIN)']
];
var bodyHtml='<p style="margin:0 0 12px">안녕하세요, <b>'+esc_(name)+'</b> 선생님. 샤온잉글리쉬 강사 등록이 <b>승인</b>되었습니다.</p>'+
'<p style="'+S3_+'">이제 홈페이지 Best Teacher 카드와 시간표에 선생님의 가능 시간이 노출됩니다. <b>📚 수업용 교재</b>에서 와우파닉스 1~5권과 <b>📘 Phonics Teaching Guide</b>를 열람할 수 있습니다.</p>'+
tbRows_(rows)+
'<p style="margin:16px 0 0;color:#7a859c;font-size:13px">PIN은 메일로 보내지 않습니다. 등록할 때 정한 4자리를 그대로 쓰시고, 잊으셨다면 원장님께 알려 주세요.</p>';
var text=subject+'\n\n'+plainOf_(bodyHtml);
return sendNoticeMail_(to,subject,text,bodyHtml,'강사 포털 열기','');
}catch(err){
return{sent:false,reason:'mail',error:String((err&&err.message)||err)};
}
}
function adminSendTeacherApprovalMail_(p){
if(!checkAdmin_(p))return NF_('admin_pin');
var t=findTeacherById_(String(p.teacherId||''));
if(!t)return NF_('teacher not found');
if(!isTrue_(t.approved))return NFM_('not_approved','먼저 [승인]을 눌러 주세요.');
var mail=teacherApprovalMail_(t);
return{ok:!!mail.sent,mail:mail,teacher:teacherView_(t)};
}
var REPORT_COURSES_={
'phonics1':{ko:'와우파닉스 1권',en:'Wow! Phonics Book 1',phonics:1},
'phonics2':{ko:'와우파닉스 2권',en:'Wow! Phonics Book 2',phonics:2},
'phonics3':{ko:'와우파닉스 3권',en:'Wow! Phonics Book 3',phonics:3},
'phonics4':{ko:'와우파닉스 4권',en:'Wow! Phonics Book 4',phonics:4},
'phonics5':{ko:'와우파닉스 5권',en:'Wow! Phonics Book 5',phonics:5},
'conv-basic':{ko:'기초회화',en:'Basic conversation'},
'reading':{ko:'독해',en:'Reading'},
'grammar-reading':{ko:'문법·독해',en:'Grammar & reading'},
'freetalk':{ko:'프리토킹',en:'Free talking'},
'korean':{ko:'한국어',en:'Korean'}
};
var REPORT_LEVELS_={low:'초급',mid:'중급',high:'상급'};
var REPORT_AREAS_={pron:'발음',speak:'말하기',listen:'듣기',vocab:'어휘'};
var REPORT_48H_KO='※ 결과지 전송 후 7일 이내 미등록 시 재신청은 유료 테스트(5,000원)로 진행됩니다.';
var REPORT_48H_EN='※ If you do not enroll within 7 days after receiving your level test result, re-application requires a paid test (KRW 5,000).';
var BANK_INFO={bank:'신한은행',account:'110-516-687712',holder:'김은영',biz:'스토어1900'};
var PAY_NOTICE_KO='무료 레벨테스트 결과를 보내드립니다. 확인 후 7일 이내 아래 계좌로 수강료 납부 및 수강신청을 부탁드립니다. (7일 이후 재신청 시 유료 테스트 5,000원 부과)';
var PAY_NOTICE_EN='Here is your free level test result. Within 7 days, please pay the tuition to the account below and send your enrolment. (A re-application after 7 days carries a paid test fee of KRW 5,000.)';
function sendLevelTestReport_(p){
var t=teacherAuth_(p);
var asAdmin=checkAdmin_(p);
if(!t&&!asAdmin){
var raw=findTeacherByLogin_(p.login,p.pin);
if(raw&&!isTrue_(raw.approved))return NFM_('pending','원장님 승인 후 결과지를 작성할 수 있습니다.');
return NFM_('teacher_login','강사 로그인 후 결과지를 작성할 수 있습니다.');
}
var testId=String(p.testId||'');
if(!testId)return NF_('testId required');
var lt=findRow_('LevelTests','testId',testId);
if(!lt)return NFM_('not found','레벨테스트 신청을 찾지 못했습니다.');
if(!asAdmin&&String(lt.matchedTeacherId)!==String(t.teacherId)){
return NFM_('not_your_test','내게 배정된 레벨테스트가 아닙니다.');
}
var courseId=String(p.course||'');
var course=REPORT_COURSES_[courseId];
if(!course)return NFM_('course required','추천 과정을 골라 주세요.');
var minutes=Number(p.minutes)===50?50:30;
var cDays=list_(p.confirmedDays).map(Number).filter(function(n){return n>=0&&n<=6;});
var cTime=String(p.confirmedTime||'').trim().slice(0,5);
var cWhen=/^[0-2][0-9]:[0-5][0-9]$/.test(cTime)?(cDays.map(dayLabel_).join('·')+' '+cTime).replace(/^ /,'')+' (KST)':'';
var levelsIn=(p.levels&&typeof p.levels==='object')?p.levels:{};
var levels={};
Object.keys(REPORT_AREAS_).forEach(function(k){
var v=String(levelsIn[k]||'mid');
levels[k]=REPORT_LEVELS_[v]?v:'mid';
});
var comment=String(p.comment||'').trim().slice(0,300);
var studentName=String(lt.name||'');
var to=emailOk_(p.studentEmail)||emailOk_(lt.email);
if(!to){
return{
ok:false,error:'no_email',
message:'학생 이메일이 없습니다. 학생에게 받은 이메일을 적고 다시 보내 주세요.'
};
}
var teacherName=asAdmin?String(p.teacherName||lt.matchedTeacherName||'원장님'):String(t.name||'');
var subject=MAIL_TAG.lt+' '+studentName+' 님 레벨테스트 결과지 — '+course.ko+' / '+minutes+'분';
var levelRows=Object.keys(REPORT_AREAS_).map(function(k){
return REPORT_AREAS_[k]+' '+REPORT_LEVELS_[levels[k]];
}).join(' · ');
var bookLine;
var bookUrl=/^https?:\/\/[^\s<>"']+$/i.test(String(p.bookUrl||''))?String(p.bookUrl).slice(0,300):'';
var bookTitle=String(p.bookTitle||'').replace(/[<>]/g,'').slice(0,40);
if(course.phonics){
bookLine=(bookTitle||('와우파닉스 '+course.phonics+'권'))+
' (종이책 구매: '+(bookUrl||PHONICS_COUPANG.all)+') · 강사가 수업 화면으로 함께 펼칩니다.';
}else if(courseId==='korean'){
bookLine='『안녕, 한글!』 교재(수업 진도에 맞춰 안내) · 1:1 한국어 수업';
}else{
bookLine='샤온 추천 교재와 수업 자료를 첫 수업 전에 보내 드립니다.';
}
var applyUrl=SITE_URL+'#/apply';
var levelHtml=Object.keys(REPORT_AREAS_).map(function(k){
return rw_(REPORT_AREAS_[k],REPORT_LEVELS_[levels[k]],1);
}).join('');
var bookLink=bookUrl||PHONICS_COUPANG.all;
var bodyHtml='<div style="'+MW_+'">'+
'<div style="'+S2_+'">학생</div>'+
'<div style="'+S5_+'">'+esc_(studentName)+'</div>'+
'<div style="'+S6_+'">'+esc_(String(lt.contact||''))+' · '+esc_(to)+'</div></div>'+
'<p style="margin:0 0 12px"><b>'+esc_(studentName)+'</b> 님, 레벨테스트 결과지입니다.</p>'+
'<p style="margin:0 0 12px;color:#1c2740">'+esc_(PAY_NOTICE_KO)+'</p>'+
TB_+levelHtml+
rw_('추천 과정',esc_(course.ko),1)+
rw_('추천 교재',esc_(bookLine))+
(course.phonics&&bookLink?rw_('종이책 구매','<a href="'+esc_(bookLink)+'" style="'+LK_+';font-weight:800">'+esc_(bookLink)+'</a>'):'')+
rw_('추천 수업시간',minutes+'분',1)+
(cWhen?rw_('확정 수업 요일·시간',esc_(cWhen),1):'')+
rw_('담당 강사',esc_(teacherName))+'</table>'+
(comment?'<div style="'+FB_+'">“'+esc_(comment)+'”</div>':'')+
'<p style="margin:16px 0 6px;color:#41506b">아래 버튼으로 수강 신청을 바로 하실 수 있습니다. 담당 강사와 시간은 신청 후 확정해 드립니다.</p>'+
'<div style="'+FB_+'">'+
'<b>입금 계좌</b>　'+esc_(BANK_INFO.bank+' '+BANK_INFO.account)+
'<br /><span style="color:#5b6b86;font-size:13px">예금주 '+esc_(BANK_INFO.holder)+' · '+esc_(BANK_INFO.biz)+'</span>'+
'<br /><b>수강 신청</b>　<a href="'+applyUrl+'" style="'+LK_+'">'+applyUrl+'</a>'+
'<br /><b>카톡 채널</b>　<a href="'+KAKAO_CHAT_URL+'" style="'+LK_+'">'+KAKAO_CHAT_URL+'</a></div>'+
'<p style="'+SM_+'">'+PAY_NOTICE_EN+'</p>'+
'<p style="'+N48_+'">'+REPORT_48H_KO+'</p>'+
'<p style="margin:6px 0 0;color:#7a859c;font-size:11.5px;line-height:1.5">'+REPORT_48H_EN+'</p>';
var text=subject+'\n\n'+plainOf_(bodyHtml);
var mailOpts={
htmlBody:mailShell_(subject,bodyHtml,'수강 신청하기'),
name:BRAND.ko,replyTo:BRAND.email,
cc:TEACHER_NOTIFY_TO+','+NOTIFY_CC
};
var sent=send1_(to,subject,text,mailOpts);
if(!sent.sent)return NFM_('mail','메일을 보내지 못했습니다. '+String(sent.error||''));
var report={levels:levels,course:courseId,courseName:course.ko,minutes:minutes,comment:comment,teacherName:teacherName,confirmedDays:cDays,confirmedTime:cTime,confirmedWhen:cWhen,sentAt:nowIso_()};
var patch={reportJson:JSON.stringify(report),reportSentAt:nowIso_(),reportTo:to,updatedAt:nowIso_(),
confirmedDays:cDays.join(','),confirmedTime:cTime};
if(emailOk_(p.studentEmail))patch.email=emailOk_(p.studentEmail);
updateById_('LevelTests','testId',testId,patch);
return{
ok:true,sent:true,to:to,cc:mailOpts.cc,via:sent.via,report:report,
message:'결과지를 '+to+' 로 보냈습니다. 대표님께도 사본이 함께 갔습니다.'
};
}
function teacherConfirmTest_(p){
var t=teacherAuth_(p);
if(!t){
var raw=findTeacherByLogin_(p.login,p.pin);
if(raw&&!isTrue_(raw.approved))return NFM_('pending','원장님 승인 후 확정할 수 있습니다.');
return NF_('login_or_pin');
}
var testId=String(p.testId||'');
var lt=findRow_('LevelTests','testId',testId);
if(!lt)return NFM_('not found','레벨테스트 신청을 찾지 못했습니다.');
if(String(lt.matchedTeacherId)!==String(t.teacherId)){
return NFM_('not_your_test','내게 배정된 레벨테스트가 아닙니다.');
}
if(String(lt.status)==='confirmed'){
return{ok:true,already:true,levelTest:publicTest_(lt),mail:{sent:false,reason:'already'},message:'이미 확정된 레벨테스트입니다.'};
}
var patch={
status:'confirmed',
matchedAt:String(lt.matchedAt||'')||nowIso_(),
updatedAt:nowIso_()
};
var rank=Number(p.rank)||0;
var slot=String(p.slot||'').slice(0,40);
if(rank>=1&&rank<=3)patch.confirmedRank=rank;
if(slot)patch.confirmedSlot=slot;
var saved=updateById_('LevelTests','testId',testId,patch)||lt;
var mail=null;
var to=emailOk_(lt.email);
if(to)mail=levelTestConfirmMail_(saved,t,to);
return{ok:true,levelTest:publicTest_(saved),mail:mail,message:'레벨테스트 시간을 확정했습니다.'};
}
function levelTestConfirmMail_(lt,t,to){
try{
var name=String(lt.name||'');
var when=String(lt.confirmedSlot||lt.preferredTime||'');
var subject=MAIL_TAG.lt+' '+name+' 님 레벨테스트 시간이 확정되었습니다 — '+when+' (KST)';
var rows=[
['이름',name],
['일시',when+' (KST)'],
['담당 강사',String((t&&t.name)||lt.matchedTeacherName||'')],
['진행 시간','10~15분'],
['결과지','테스트 직후 담당 강사가 이메일로 보내 드립니다.'],
['안내','결과지 수령 후 7일 이내에 등록해 주세요. 이후 재신청은 유료 테스트(5,000원)입니다.']
];
var bodyHtml='<p style="margin:0 0 12px"><b>'+esc_(name)+'</b> 님, 레벨테스트 시간이 확정되었습니다.</p>'+
tbRows_(rows)+
'<p style="margin:14px 0 0;color:#8a6410;font-size:12.5px;background:#fff8ea;border:1px solid #f3e2bd;border-radius:10px;padding:9px 12px">'+REPORT_48H_KO+'</p>';
var text=subject+'\n\n'+plainOf_(bodyHtml)+'\n\n'+SITE_URL;
return sendNoticeMail_(to,subject,text,bodyHtml,'사이트 열기',TEACHER_NOTIFY_TO+','+NOTIFY_CC);
}catch(err){
return{sent:false,reason:'mail',error:String((err&&err.message)||err)};
}
}
function sendStudentWelcome_(p){
if(!checkAdmin_(p))return NF_('admin_pin');
var to=emailOk_(p.studentEmail);
if(!to)return NFM_('no_email','학생 이메일이 없어 안내 메일을 보내지 않았습니다. 수강생 정보에 이메일을 넣어 주세요.');
var name=String(p.studentName||'수강생').slice(0,40);
var teacher=String(p.teacherName||'').slice(0,40);
var first=String(p.firstClass||'').slice(0,80);
var subject=MAIL_TAG.lesson+' 샤온 멤버로서 꼭 지켜 주세요 — 첫 수업 시작 안내';
var rules=[
['① 수업 시작 5분 전 입장','수업 시작 5분 전에 사이트 내장 수업방에 미리 들어와 주세요. 지각하거나 당일에 참석하지 못하면 수업 1회가 차감됩니다.'],
['② 일정 변경은 24시간 전까지','일정을 바꾸려면 수업 24시간 전까지 카카오톡 채널로 알려 주세요. 당일 취소는 불가(환불 없음)합니다.'],
['③ 내장 수업방만 사용','수업은 샤온 사이트의 내장 수업방으로만 진행합니다. 외부 앱(개인 카톡·줌·구글미트 등)이나 강사 개인 연락처 교환·직거래는 금지입니다.'],
['④ 파닉스는 와우파닉스 종이책','파닉스 단계는 『와우파닉스』 1~5권으로 수업합니다. 종이책 준비를 권장하며, 수업 화면·자료를 무단으로 저장·공유할 수 없습니다.'],
['⑤ 레벨테스트 결과지 후 7일','무료 레벨테스트 결과지를 받은 뒤 7일 이내에 등록해 주세요. 이후 재테스트는 유료(5,000원)입니다.']
];
var bodyHtml='<p style="margin:0 0 12px"><b>'+esc_(name)+'</b> 님, 샤온잉글리쉬 수업이 시작되었습니다. 샤온 멤버로서 아래를 꼭 지켜 주세요.</p>'+
tb2_(rules)+
(teacher||first?'<p style="margin:14px 0 0;color:#1c2740">'+(teacher?'담당 강사 <b>'+esc_(teacher)+'</b>':'')+
(first?(teacher?' · ':'')+'첫 수업 <b>'+esc_(first)+'</b> (KST)':'')+'</p>':'')+
'<div style="margin:16px 0 0;background:#f6f8fc;border-radius:12px;padding:14px 16px;color:#41506b">'+
'<b style="color:#0f2547">수업방 입장</b><br />'+SITE_URL+' → <b>내 강의실</b> → 수업 시간에 ‘수업방 입장’을 누르면 사이트 안에서 바로 열립니다.<br />'+
'<b style="color:#0f2547">카카오톡 채널</b> <a href="'+KAKAO_CHAT_URL+'" style="color:#1d4f91">'+KAKAO_CHAT_URL+'</a></div>'+
'<p style="margin:12px 0 0;color:#8a6410;font-size:12.5px;background:#fff8ea;border:1px solid #f3e2bd;border-radius:10px;padding:9px 12px">'+REPORT_48H_KO+'</p>';
var text=subject+'\n\n'+plainOf_(bodyHtml);
var mail=sendNoticeMail_(to,subject,text,bodyHtml,'내 강의실 열기','');
return{ok:!!mail.sent,mail:mail};
}
function submitLevelTest_(p){
return locked_(function(){
var name=String(p.name||'').trim();
var contact=String(p.contact||'').trim();
if(name.length<2)return NF_('name required');
if(digits_(contact).length<4)return NF_('contact required');
var prefs=parsePrefs_(p.prefs);
var minutes=Number(p.duration)||30;
var testId=seqId_('LevelTests','testId','LT','testId');
var requested=null;
if(p.teacherId){
var rt=findTeacherById_(p.teacherId);
if(rt&&isTrue_(rt.approved))requested=rt;
}
var match=requested?{teacher:requested,pref:(prefs[0]||{})}:matchTeacher_(p.teacherType,p.program,prefs,minutes,p.subjects);
var teacher=match?match.teacher:null;
var pref=match?match.pref:(prefs[0]||{});
var row={
testId:testId,
name:name,
contact:contact,
preferredTime:dayLabel_(pref.weekday)?(dayLabel_(pref.weekday)+' '+pref.time):'',
program:p.program||'',
matchedTeacherId:teacher?teacher.teacherId:'',
matchedTeacherName:teacher?teacher.name:'',
status:teacher?'matched':'waiting',
createdAt:nowIso_(),
studentPin:pinOf_(contact),
teacherType:p.teacherType||'',
prefs:JSON.stringify(prefs),
matchedAt:teacher?nowIso_():'',
note:String(p.note||'').slice(0,500),
updatedAt:nowIso_(),
requestedTeacherId:requested?String(requested.teacherId):'',
requestedTeacherName:requested?String(requested.name||''):'',
email:emailOk_(p.email||p.studentEmail),
prefStart:String(p.prefStart||'').slice(0,10),
prefDays:list_(p.prefDays).join(','),
prefTime:String(p.prefTime||'').slice(0,5)
};
var dupKey=JSON.stringify(prefs);
var dup=null;
var nowAt=Date.parse(nowIso_().replace(' ','T'));
readRows_('LevelTests').forEach(function(l){
if(dup)return;
if(String(l.name)===name&&digits_(l.contact)===digits_(contact)&&String(l.prefs||'')===dupKey){
var at=Date.parse(String(l.createdAt||'').replace(' ','T'));
if(!isNaN(at)&&!isNaN(nowAt)&&Math.abs(nowAt-at)<12*3600*1000)dup=l;
}
});
if(dup){
var again=publicTest_(dup);
again.prefRank=pref.rank||'';
again.waiting=!dup.matchedTeacherId;
return{
ok:true,duplicate:true,levelTest:again,matched:!!dup.matchedTeacherId,
notify:{sent:false,reason:'duplicate'},
message:'이미 접수된 신청입니다. 담당 강사가 시간을 확정하면 안내드립니다.'
};
}
append_('LevelTests',row);
var notify;
try{
notify=levelTestMail_(row,prefs,{
programName:p.programName||'',
requestedName:requested?requested.name:String(p.requestedTeacherName||''),
email:String(p.email||p.studentEmail||''),
lang:String(p.lang||'')
});
}catch(err){
notify={sent:false,reason:'error',error:String((err&&err.message)||err)};
}
var notifyTeacher=null;
if(teacher){
try{
notifyTeacher=teacherLevelTestNotifyMail_(row,prefs,teacher);
}catch(err2){
notifyTeacher={sent:false,reason:'error',error:String((err2&&err2.message)||err2)};
}
}
refreshCounts_();
var saved=publicTest_(row);
saved.prefRank=pref.rank||'';
saved.waiting=!teacher;
return{
ok:true,
levelTest:saved,
matched:!!teacher,
notify:notify,
notifyTeacher:notifyTeacher,
message:teacher
?teacher.name+' 강사님이 배정되었습니다.'
:'조건에 맞는 대기 강사가 없어 매칭 대기로 접수되었습니다.'
};
});
}
var INQUIRY_NOTIFY_TO='4tutors2@gmail.com';
var INQUIRY_MAX=40;
function maskName_(v){var s=String(v==null?'':v).trim();return s?s.charAt(0)+'＊＊＊':'';}
function maskTitle_(v){var s=String(v==null?'':v).trim();return s.length>14?s.slice(0,14)+'…':s;}
function inquiryOut_(r,f){
return{
inquiryId:String(r.inquiryId||''),
kind:String(r.kind||'')==='teacher'?'teacher':'student',
title:f?String(r.title||''):maskTitle_(r.title),
name:f?String(r.name||''):maskName_(r.name),
contact:f?String(r.phone||''):'',
email:f?String(r.email||''):'',
body:f?String(r.body||''):'',
reply:f?String(r.reply||''):'',
status:String(r.status||'')==='done'?'done':'wait',
createdAt:String(r.createdAt||''),
repliedAt:String(r.replyAt||''),
teacherName:String(r.teacherName||'')
};
}
function findInquiry_(id){return findRow_('Inquiries','inquiryId',id);}
function inquiryPw_(pw,id){return hash_(String(pw||'').trim()+'|'+String(id));}
function submitInquiry_(p){
var kind=String(p.kind||'')==='teacher'?'teacher':'student';
return locked_(function(){
var title=String(p.title||'').trim().slice(0,80);
var body=String(p.body||'').trim().slice(0,2000);
if(title.length<2)return NF_('title');
if(body.length<5)return NF_('body');
var t=null,name='',phone='',email='',pw='',tid='';
if(kind==='teacher'){
t=findTeacherByLogin_(p.login,p.pin);
if(!t)return NF_('login_or_pin');
name=String(t.name||'').slice(0,40);
phone=String(t.phone||'').slice(0,40);
email=emailOk_(t.email);
tid=String(t.teacherId||'');
}else{
name=String(p.name||'').trim().slice(0,40);
phone=String(p.phone||'').trim().slice(0,40);
email=emailOk_(p.email);
pw=String(p.pw||'').trim();
if(!name)return NF_('name');
if(!/^[0-9]{4}$/.test(pw))return NF_('pw');
if(digits_(phone).length<4&&!email)return NF_('contact');
}
var dup=null,now=Date.now();
readRows_('Inquiries').forEach(function(r){
if(dup||String(r.kind||'student')!==kind||String(r.title)!==title||String(r.body)!==body)return;
if(digits_(r.phone)!==digits_(phone)&&String(r.email||'')!==String(email||''))return;
var at=Date.parse(String(r.createdAt||'').replace(' ','T'));
if(!isNaN(at)&&Math.abs(now+9*3600000-at)<600000)dup=r;
});
if(dup)return{ok:true,duplicate:true,inquiry:inquiryOut_(dup,true),mail:{sent:false,reason:'duplicate'}};
var id=seqId_('Inquiries','inquiryId','QN','inquiryId');
var row={
inquiryId:id,kind:kind,name:name,phone:phone,email:email,title:title,body:body,
pw:pw?inquiryPw_(pw,id):'',status:'wait',reply:'',replyAt:'',
createdAt:nowIso_(),teacherId:tid,teacherName:kind==='teacher'?name:'',updatedAt:nowIso_()
};
append_('Inquiries',row);
var mail=null;
try{mail=inquiryNotifyMail_(row);}catch(err){mail={sent:false,reason:'error'};}
return{ok:true,inquiry:inquiryOut_(row,true),mail:mail};
});
}
function inquiryList_(p){
var kind=String(p.kind||'')==='teacher'?'teacher':'student';
var rows=readRows_('Inquiries').filter(function(r){return String(r.kind||'student')===kind;});
if(kind==='teacher'){
var t=findTeacherByLogin_(p.login,p.pin);
if(!t)return NF_('login_or_pin');
rows=rows.filter(function(r){return String(r.teacherId)===String(t.teacherId);});
}
rows=rows.slice(-INQUIRY_MAX).reverse();
return{
ok:true,kind:kind,
inquiries:rows.map(function(r){return inquiryOut_(r,kind==='teacher');}),
waiting:rows.filter(function(r){return String(r.status)!=='done';}).length
};
}
function inquiryView_(p){
var row=findInquiry_(p.inquiryId);
if(!row)return NF_('not_found');
if(String(row.kind||'student')==='teacher'){
var t=findTeacherByLogin_(p.login,p.pin);
if(!t||String(row.teacherId)!==String(t.teacherId))return NF_('login_or_pin');
}else if(String(row.pw||'')!==inquiryPw_(p.pw,row.inquiryId)){
return NF_('pw');
}
return{ok:true,inquiry:inquiryOut_(row,true)};
}
function adminInquiries_(p){
if(!checkAdmin_(p))return NF_('admin_pin');
var all=readRows_('Inquiries').map(function(r){return inquiryOut_(r,true);});
all.sort(function(a,b){
if(a.status!==b.status)return a.status==='wait'?-1:1;
return String(b.createdAt).localeCompare(String(a.createdAt));
});
return{
ok:true,inquiries:all.slice(0,60),total:all.length,
waiting:all.filter(function(r){return r.status!=='done';}).length
};
}
function adminReply_(p){
if(!checkAdmin_(p))return NF_('admin_pin');
var id=String(p.inquiryId||'');
var reply=String(p.reply||'').trim().slice(0,2000);
if(!reply)return NF_('reply');
var row=findInquiry_(id);
if(!row)return NF_('not_found');
var saved=updateById_('Inquiries','inquiryId',id,{reply:reply,status:'done',replyAt:nowIso_(),updatedAt:nowIso_()})||row;
var mail=null;
if(emailOk_(saved.email)){
try{mail=inquiryReplyMail_(saved);}catch(err){mail={sent:false,reason:'error'};}
}
return{ok:true,inquiry:inquiryOut_(saved,true),mail:mail};
}
function inquiryNotifyMail_(row){
var isT=String(row.kind)==='teacher';
var subject='[샤온 문의] '+(isT?'강사':'학생·학부모')+' 1:1 문의 — '+String(row.name||'')+' · '+String(row.title||'');
var rows=[
['구분',isT?'강사 문의':'학생·학부모 문의'],
['이름',String(row.name||'')],
['연락처',String(row.phone||'')||'-'],
['이메일',String(row.email||'')||'-'],
['제목',String(row.title||'')],
['번호',String(row.inquiryId||'')+' · '+String(row.createdAt||'')+' (KST)']
];
var bodyHtml='<p style="margin:0 0 12px">샤온잉글리쉬에 <b>새 1:1 문의</b>가 들어왔습니다.</p>'+tbRows_(rows)+
'<div style="'+S1_+'">'+
String(row.body||'').split('\n').join('<br />')+'</div>'+
'<p style="'+S4_+'">글쓴이는 비밀번호(강사는 로그인)로 답변을 확인합니다.</p>';
var text=subject+'\n\n'+plainOf_(bodyHtml)+'\n\n'+ADMIN_INQUIRIES_URL;
return send1_(INQUIRY_NOTIFY_TO,subject,text,{
htmlBody:mailShell_(subject,bodyHtml,'관리자 화면에서 답변하기',ADMIN_INQUIRIES_URL),
name:BRAND.ko,replyTo:BRAND.email,cc:NOTIFY_CC
});
}
function inquiryReplyMail_(row){
var to=emailOk_(row.email);
if(!to)return{sent:false,reason:'no_email'};
var subject='[샤온 답변] '+String(row.title||'');
var bodyHtml='<p style="margin:0 0 12px"><b>'+esc_(String(row.name||''))+'</b> 님, 문의하신 내용에 답변이 등록되었습니다.</p>'+
tbRows_([['문의',String(row.title||'')],['내용',String(row.body||'').slice(0,600)]])+
'<div style="'+S1_+'">'+
esc_(String(row.reply||'')).split('\n').join('<br />')+'</div>'+
'<p style="'+S4_+'">사이트 문의 게시판에서도 비밀번호로 다시 보실 수 있습니다.</p>';
var text=subject+'\n\n'+plainOf_(bodyHtml)+'\n\n'+SITE_URL+'#/home';
return send1_(to,subject,text,{htmlBody:mailShell_(subject,bodyHtml,'사이트 열기',SITE_URL+'#/home'),name:BRAND.ko,replyTo:BRAND.email});
}
var AGREEMENT_VERSION='2026-12-17';
function teacherAgree_(p){
var t=findTeacherByLogin_(p.login,p.pin);
if(!t)return NF_('login_or_pin');
if(!(p.accept===true||String(p.accept)==='true'||String(p.accept)==='1'))return NF_('accept');
var saved=updateById_('Teachers','teacherId',t.teacherId,{agreedAt:nowIso_(),agreementVer:AGREEMENT_VERSION})||t;
return{ok:true,teacher:teacherView_(saved),agreementVer:AGREEMENT_VERSION};
}
function tb2_(rows){
return TB_+rows.map(function(r){
return'<tr><th style="text-align:left;padding:8px 10px 8px 0;color:#0f2547;font-weight:800;white-space:nowrap;vertical-align:top;border-bottom:1px solid #eef2f8">'+
esc_(r[0])+'</th><td style="padding:8px 0;color:#41506b;border-bottom:1px solid #eef2f8;line-height:1.65">'+esc_(r[1])+'</td></tr>';
}).join('')+'</table>';
}
var CLASS_RULES_EN_=[
['1. No-show / late penalty','Join 5 minutes before class. No unannounced lateness over 5 minutes and no no-shows. If it repeats you are removed from new assignments and that class is not paid.'],
['2. 2-week handover notice','Never stop a class you have started on your own. If you must leave, tell the director at least 2 weeks ahead and hand the class over.'],
['3. No direct contact / poaching','Do not collect a student’s personal contact, contact them privately or teach them outside ShaOn. If found, the contract ends at once and unpaid pay is held.'],
['4. Post-class report','Right after every class, record the attendance and leave your feedback for the student.'],
['5. Payday','Pay covers classes completed 1st–last day of the month and is sent on the 5th of the next month.'],
['6. Sign the agreement','Open Teacher Portal → 📝 Class agreement and tick “I agree” before your first class. Class cannot start before that.']
];
function teacherClassMail_(b,t){
try{
var to=emailOk_(t&&t.email);
if(!to)return{sent:false,reason:'no_email'};
var name=String(t.name||'');
var when=(String(b.days||'')+' '+String(b.time||'')).trim();
var subject='[샤온 수업] Congratulations on your first class — '+String(b.studentName||'')+(when?' ('+when+' KST)':'');
var rows=[
['Teacher',name],
['Student',String(b.studentName||'')],
['Class time (KST)',when||'To be confirmed'],
['Class length',String(b.duration||'')+' min']
];
var bodyHtml='<p style="margin:0 0 12px">Hello <b>'+esc_(name)+'</b>,</p>'+
'<p style="'+S3_+'">Congratulations — your <b>first regular class is booked</b>. Please read the rules and sign the class agreement before class.</p>'+
tbRows_(rows)+'<div style="margin:14px 0 0">'+tb2_(CLASS_RULES_EN_)+'</div>';
var text=subject+'\n\n'+plainOf_(bodyHtml)+'\n\nTeacher Portal: '+SITE_URL+'#/teacher';
return send1_(to,subject,text,{
htmlBody:mailShell_(subject,bodyHtml,'Open Class Agreement',SITE_URL+'#/teacher'),
name:BRAND.ko,replyTo:BRAND.email
});
}catch(err){
return{sent:false,reason:'mail',error:String((err&&err.message)||err)};
}
}
function teacherClassNotify_(b){
if(!b||!b.matchedTeacherId||String(b.teacherMailAt||''))return null;
var t=findTeacherById_(String(b.matchedTeacherId));
if(!t)return null;
var mail=teacherClassMail_(b,t);
if(mail&&mail.sent)updateById_('Bookings','bookingId',b.bookingId,{teacherMailAt:nowIso_()});
return mail;
}
function findTeacherByLogin_(login,pin){
var rows=readRows_('Teachers');
var id=String(login||'').trim().toLowerCase();
for(var i=0;i<rows.length;i++){
var t=rows[i];
if(String(t.login||'').trim().toLowerCase()===id&&String(t.pin)===String(pin||'').trim())return t;
}
return null;
}
function teacherView_(t){
var pv=payoutOf_(t);
return{
teacherId:t.teacherId,
name:t.name,
email:t.email||'',
type:t.type,
subjects:list_(t.subjects),
availableDays:list_(t.availableDays),
availableSlots:list_(t.availableSlots),
availability:availabilityOf_(t),
standby:isOn_(t.standby)?'ON':'OFF',
approved:isTrue_(t.approved),
activeCount:activeCountOf_(t.teacherId),
login:t.login||'',
kakaoId:t.kakaoId||'',
phone:t.phone||'',
photo:String(t.photo||''),
strengths:String(t.strengths||''),
appeal:String(t.appeal||''),
career:String(t.career||''),
featuredOnHome:featuredFlag_(t),
place:t.place||'',
createdAt:t.createdAt||'',
payoutMethod:pv.payoutMethod,
payoutAccount:pv.payoutAccount,
payoutHolder:pv.payoutHolder,
agreedAt:String(t.agreedAt||''),
agreementVer:String(t.agreementVer||'')
};
}
function teacherBookings_(teacherId){
return readRows_('Bookings').filter(function(b){
return String(b.matchedTeacherId)===String(teacherId)&&ACTIVE_STATUS[String(b.status)];
}).map(function(b){
var o=publicBooking_(b);
o.studentContact=b.studentContact;
o.prefs=parsePrefs_(b.prefs);
return o;
});
}
function teacherTests_(teacherId){
return readRows_('LevelTests').filter(function(l){
return String(l.matchedTeacherId)===String(teacherId)&&ACTIVE_STATUS[String(l.status)];
}).map(function(l){
var o=publicTest_(l);
o.hasEmail=!!emailOk_(l.email);
o.reportSentAt=String(l.reportSentAt||'');
o.reportTo=String(l.reportTo||'');
o.report=parseReport_(l.reportJson);
return o;
});
}
function parseReport_(v){
if(!v)return null;
try{
var o=JSON.parse(String(v));
return(o&&typeof o==='object')?o:null;
}catch(err){return null;}
}
function teacherLogin_(p){
var t=findTeacherByLogin_(p.login,p.pin);
if(!t)return NFM_('login_or_pin','강사 ID 또는 PIN이 맞지 않습니다.');
if(!isTrue_(t.approved)){
return{
ok:true,pending:true,
teacher:teacherView_(t),
bookings:[],
levelTests:[],
message:'원장님 승인 대기 중입니다. 승인되면 홈페이지·시간표에 노출되고 수업용 교재와 파닉스 수업가이드가 열립니다.'
};
}
return{
ok:true,
teacher:teacherView_(t),
bookings:teacherBookings_(t.teacherId),
levelTests:teacherTests_(t.teacherId)
};
}
function teacherStatus_(p){
var t=findTeacherByLogin_(p.login,p.pin);
if(!t)return NF_('login_or_pin');
if(!isTrue_(t.approved)){
return{ok:true,pending:true,teacher:teacherView_(t),bookings:[],levelTests:[]};
}
return{
ok:true,
teacher:teacherView_(t),
bookings:teacherBookings_(t.teacherId),
levelTests:teacherTests_(t.teacherId)
};
}
function setStandby_(p){
var t=findTeacherByLogin_(p.login,p.pin);
if(!t)return NF_('login_or_pin');
if(!isTrue_(t.approved))return NF_('not_approved');
var standby=isOn_(p.standby)?'ON':'OFF';
updateById_('Teachers','teacherId',t.teacherId,{standby:standby});
return{ok:true,standby:standby,teacher:teacherView_(updateById_('Teachers','teacherId',t.teacherId,{standby:standby})||t)};
}
var PHOTO_LIMIT=48000;
function setTeacherProfile_(p){
var t=findTeacherByLogin_(p.login,p.pin);
if(!t)return NF_('login_or_pin');
if(!isTrue_(t.approved))return NF_('not_approved');
var patch={updatedAt:nowIso_()};
if(p.photo!==undefined){
var photo=String(p.photo||'').trim();
if(photo.length>PHOTO_LIMIT)return NFM_('photo_too_large','사진이 너무 큽니다. 더 작은 사진으로 올려 주세요.');
patch.photo=photo;
}
if(p.strengths!==undefined)patch.strengths=String(p.strengths||'').slice(0,160);
if(p.appeal!==undefined)patch.appeal=appealOf_(p.appeal);
if(p.career!==undefined)patch.career=String(p.career||'').slice(0,40);
if(p.kakaoId!==undefined)patch.kakaoId=String(p.kakaoId||'').slice(0,60);
if(p.phone!==undefined)patch.phone=String(p.phone||'').slice(0,30);
if(p.place!==undefined)patch.place=String(p.place||'').slice(0,60);
var pv=payoutPatch_(p);
if(pv&&pv.error)return NF_(pv.error);
if(pv&&pv.patch)Object.assign(patch,pv.patch);
if(p.name!==undefined){
var newName=String(p.name===null?'':p.name).replace(/\s+/g,' ').trim();
if(!newName)return NFM_('name_empty','표시 이름을 입력해 주세요.');
if(newName.length>60)return NFM_('name_too_long','표시 이름은 60자까지 쓸 수 있습니다.');
patch.name=newName;
}
if(p.availability&&typeof p.availability==='object')Object.assign(patch,availCols_(p.availability));
var saved=updateById_('Teachers','teacherId',t.teacherId,patch)||t;
return{ok:true,teacher:teacherView_(saved)};
}
function changeTeacherPin_(p){
var t=findTeacherByLogin_(p.login,p.pin);
if(!t)return NFM_('login_or_pin','강사 ID 또는 현재 PIN이 맞지 않습니다.');
if(!isTrue_(t.approved))return NFM_('not_approved','아직 정식 등재가 완료되지 않은 강사입니다. 원장님께 등재를 요청해 주세요.');
var newPin=String(p.newPin===undefined||p.newPin===null?'':p.newPin).trim();
if(!/^[0-9]{4}$/.test(newPin))return NFM_('pin_format','새 PIN은 숫자 4자리입니다.');
if(newPin===String(t.pin===undefined||t.pin===null?'':t.pin).trim()){
return NFM_('pin_same','지금 쓰는 PIN과 다른 번호로 바꿔 주세요.');
}
return locked_(function(){
var saved=updateById_('Teachers','teacherId',t.teacherId,{pin:newPin});
if(!saved)return NF_('teacher not found');
return{ok:true,pinChanged:true,message:'PIN을 바꿨습니다. 다음 로그인부터 새 PIN으로 들어오세요.'};
});
}
function adminSetFeatured_(p){
if(!checkAdmin_(p))return NF_('admin_pin');
var id=String(p.teacherId||'');
if(!id)return NF_('teacherId required');
var on=isTrue_(p.on)||isOn_(p.on)||String(p.on)==='true';
var saved=updateById_('Teachers','teacherId',id,{featuredOnHome:on?'TRUE':'FALSE',updatedAt:nowIso_()});
if(!saved)return NF_('teacher not found');
var v=teacherView_(saved);
v.featuredOnHome=on;
return{ok:true,teacher:v};
}
function setAvailability_(p){
var t=findTeacherByLogin_(p.login,p.pin);
if(!t)return NF_('login_or_pin');
if(!isTrue_(t.approved))return NF_('not_approved');
var patch={updatedAt:nowIso_()};
if(p.availability&&typeof p.availability==='object')Object.assign(patch,availCols_(p.availability));
if(p.availableDays)patch.availableDays=list_(p.availableDays).join(',');
if(p.availableSlots)patch.availableSlots=list_(p.availableSlots).join(',');
if(p.subjects)patch.subjects=list_(p.subjects).join(',');
var saved=updateById_('Teachers','teacherId',t.teacherId,patch)||t;
return{ok:true,teacher:teacherView_(saved)};
}
var FILES_FOLDER='샤온잉글리쉬 학습자료';
function filesFolder_(){
var it=DriveApp.getFoldersByName(FILES_FOLDER);
if(it.hasNext())return it.next();
return DriveApp.createFolder(FILES_FOLDER);
}
function samePhone_(a,b){
var x=digits_(a),y=digits_(b);
if(!x||!y)return false;
if(x===y)return true;
if(x.length>=8&&y.length>=8)return x.slice(-8)===y.slice(-8);
return x.slice(-4)===y.slice(-4);
}
function fileRow_(r){
return{
fileId:r.fileId,name:r.name,mime:r.mime,size:Number(r.size||0),
url:r.url,note:r.note,uploadedBy:r.uploadedBy,createdAt:r.createdAt,
enrollmentId:r.enrollmentId,
kind:r.kind||(r.bookId?'book':(r.url?'link':'file')),
bookId:r.bookId||'',emailSentAt:r.emailSentAt||'',emailTo:r.emailTo||''
};
}
function studentFiles_(p){
var contact=digits_(p.studentContact);
if(!contact)return NF_('studentContact required');
var rows=readRows_('Files').filter(function(r){return samePhone_(r.studentContact,contact);});
rows.sort(function(a,b){return String(b.createdAt).localeCompare(String(a.createdAt));});
return{ok:true,files:rows.map(fileRow_)};
}
function uploadStudentFile_(p){
var contact=digits_(p.studentContact);
if(!contact)return NF_('studentContact required');
var bookId=String(p.bookId||'').trim();
var book=bookId?bookById_(bookId):null;
if(bookId&&!book)return NF_('unknown book: '+bookId);
var name=String(book?book.title:(p.name||'material')).slice(0,120);
var note=String(p.note||'').slice(0,200);
var who=String(p.uploadedBy||'').slice(0,40);
var fileId='F'+Utilities.formatDate(new Date(),'Asia/Seoul','yyMMddHHmmss')+rand_(4);
var row=null;
if(book){
row={
fileId:fileId,studentContact:contact,enrollmentId:String(p.enrollmentId||''),
name:name,mime:'application/pdf',size:0,url:'',note:note,uploadedBy:who,createdAt:nowIso_(),
kind:'book',bookId:book.id
};
}else if(!p.dataUrl&&p.url){
row={
fileId:fileId,studentContact:contact,enrollmentId:String(p.enrollmentId||''),
name:name,mime:'',size:0,url:String(p.url),note:note,uploadedBy:who,createdAt:nowIso_(),
kind:'link'
};
}else{
var dataUrl=String(p.dataUrl||'');
var m=/^data:([^;]*);base64,([\s\S]*)$/.exec(dataUrl);
if(!m)return NF_('dataUrl required');
try{
var bytes=Utilities.base64Decode(m[2]);
if(bytes.length>5*1024*1024)return NF_('file too large (max 5MB)');
var mime=String(p.mime||m[1]||'application/octet-stream');
var blob=Utilities.newBlob(bytes,mime,name);
var folder=filesFolder_();
var file=folder.createFile(blob);
file.setSharing(DriveApp.Access.ANYONE_WITH_LINK,DriveApp.Permission.VIEW);
row={
fileId:fileId,studentContact:contact,enrollmentId:String(p.enrollmentId||''),
name:name,mime:mime,size:bytes.length,
url:'https://drive.google.com/uc?export=download&id='+file.getId(),
note:note,uploadedBy:who,createdAt:nowIso_(),driveId:file.getId(),
kind:'file'
};
}catch(err){
return NF_(String((err&&err.message)||err));
}
}
append_('Files',row);
var res={ok:true,file:fileRow_(row)};
if(isTrue_(p.notify)){
if(!isTrue_(p.paid)){
res.email={sent:false,reason:'not_paid'};
}else{
res.email=sendMaterialMail_(p,row,book);
}
}
return res;
}
function sendMaterialMail_(p,row,book){
var to=String(p.studentEmail||'').trim();
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to))return{sent:false,reason:'no_email'};
var ko=String(p.lang||'')!=='en';
var student=String(p.studentName||'').slice(0,40);
var material=row.name;
var what=book?(ko?'수업 교재':'Class textbook'):(ko?'학습자료':'Learning material');
var note=row.note?('<p style="margin:8px 0 0;color:#41506b;font-size:14px">'+esc_(row.note)+'</p>'):'';
var wantCoupang=!!(p.includeCoupang||(book&&book.series==='phonics'));
var subject=ko
?MAIL_TAG.lesson+' '+student+' 님 '+what+'가 도착했습니다 — '+material
:MAIL_TAG.lesson+' '+what+' for '+student+' — '+material;
var body='<p style="margin:0 0 10px">'+esc_(student)+(ko?' 님, 안녕하세요.':', hello.')+'</p>'+
'<p style="margin:0 0 10px">'+(ko?'샤온잉글리쉬에 '+what+' ':'Your '+what.toLowerCase()+' ')+'<b>'+esc_(material)+'</b>'+
(ko?'이(가) 올라왔습니다.':' is ready.')+'</p>'+note+
'<p style="margin:0 0 10px">'+(ko?'아래 버튼으로 <b>내 수업 → 학습자료</b>에서 펼쳐 보세요.':'Open <b>My Classroom → Materials</b> to read it.')+'</p>'+
'<p style="margin:0;color:#7a859c;font-size:12.5px">'+(ko?'· 다운로드·인쇄는 막혀 있습니다(화면 열람만).':'· Reading on screen only — download and print are off.')+' · '+BRAND.email+'</p>';
if(wantCoupang&&body.indexOf('coupang.com/vp/products/')<0)body+=coupangBlock_(ko);
try{
GmailApp.sendEmail(to,subject,subject+'\n'+SITE_URL,{
htmlBody:mailShell_(subject,body,ko?'학습자료 열기':'Open my materials'),
name:BRAND.ko,replyTo:BRAND.email,bcc:BRAND.email
});
updateById_('Files','fileId',row.fileId,{emailSentAt:nowIso_(),emailTo:to});
return{sent:true,to:to};
}catch(err){
return{sent:false,reason:'gmail',error:String((err&&err.message)||err)};
}
}
function coupangBlock_(ko){
if(!PHONICS_COUPANG.all)return'';
var rows=[];
if(PHONICS_COUPANG.all)rows.push([ko?'와우파닉스 1~5권 (권 선택)':'Wow! Phonics 1–5 (choose a level)',PHONICS_COUPANG.all]);
if(PHONICS_COUPANG.set)rows.push([ko?'와우파닉스 1~4권 전권 세트':'Wow! Phonics 1–4 full set',PHONICS_COUPANG.set]);
if(PHONICS_COUPANG.v5)rows.push([ko?'와우파닉스 5권 속성 파닉스':'Wow! Phonics 5 · Speed Phonics',PHONICS_COUPANG.v5]);
var lis=rows.map(function(r){
return'<li style="margin:5px 0"><a href="'+r[1]+'" style="color:#1d4f91;font-weight:700">'+esc_(r[0])+'</a>'+
'<br /><span style="color:#7a859c;font-size:12px">'+r[1]+'</span></li>';
}).join('');
return'<div style="margin:16px 0 0;background:#fff8e8;border:1px solid #f0dfb6;border-radius:12px;padding:14px 16px">'+
'<div style="font-size:12px;font-weight:800;color:#8a6410;letter-spacing:.08em;margin-bottom:6px">'+(ko?'교재 구매 · 쿠팡':'BUY THE BOOKS · COUPANG')+'</div>'+
'<ul style="'+S8_+'">'+lis+'</ul>'+
'<p style="margin:8px 0 0;color:#7a859c;font-size:12px">'+(ko?'쿠팡에서 ‘와우파닉스’로 검색하셔도 됩니다.':'You can also search “와우파닉스” in Coupang.')+'</p></div>';
}
function mailShell_(title,bodyHtml,btnText,href){
var link=String(href||SITE_URL);
return'<div style="margin:0;padding:0;background:#eef2f9">'+
'<div style="max-width:560px;margin:0 auto;padding:28px 18px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif">'+
'<div style="background:#0f2547;border-radius:16px 16px 0 0;padding:22px 24px;color:#fff">'+
'<div style="font-size:12px;letter-spacing:.18em;color:#d9b566;font-weight:700">SHAON ENGLISH</div>'+
'<div style="font-size:19px;font-weight:800;margin-top:6px">'+esc_(title)+'</div></div>'+
'<div style="background:#fff;padding:24px;border-radius:0 0 16px 16px;color:#1c2740;font-size:15px;line-height:1.7">'+bodyHtml+
'<div style="margin:22px 0 4px"><a href="'+link+'" style="display:inline-block;background:#ff5a3c;color:#fff;text-decoration:none;font-weight:800;padding:12px 20px;border-radius:10px">'+esc_(btnText)+' →</a></div>'+
'<div style="margin-top:18px;padding-top:14px;border-top:1px solid #e6ebf3;color:#7a859c;font-size:12px">'+BRAND.ko+' · '+BRAND.en+' · '+BRAND.email+'</div>'+
'</div></div></div>';
}
function esc_(s){
return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function deleteStudentFile_(p){
var id=String(p.fileId||'');
if(!id)return NF_('fileId required');
var rows=readRows_('Files');
var hit=null;
for(var i=0;i<rows.length;i++){if(String(rows[i].fileId)===id){hit=rows[i];break;}}
if(!hit)return NF_('not found');
try{
if(hit.url){
var mm=/[?&]id=([^&]+)/.exec(String(hit.url));
if(mm){try{DriveApp.getFileById(mm[1]).setTrashed(true);}catch(e1){}}
}
}catch(e2){}
deleteById_('Files','fileId',id);
return{ok:true};
}
var BOOKS_FOLDER='샤온잉글리쉬 수업교재';
var BOOK_CHUNK=3600000;
var BOOK_CATALOG=[
{id:'tb-wp1',series:'phonics',vol:1,title:'와우파닉스 1권 · 알파벳 음가',titleEn:'Wow! Phonics 1 · Alphabet sounds',fileName:'와우파닉스-1권.pdf',pages:84},
{id:'tb-wp2',series:'phonics',vol:2,title:'와우파닉스 2권 · 단모음',titleEn:'Wow! Phonics 2 · Short vowels',fileName:'와우파닉스-2권.pdf',pages:84},
{id:'tb-wp3',series:'phonics',vol:3,title:'와우파닉스 3권 · 장모음',titleEn:'Wow! Phonics 3 · Long vowels',fileName:'와우파닉스-3권.pdf',pages:80},
{id:'tb-wp4',series:'phonics',vol:4,title:'와우파닉스 4권 · 이중자음',titleEn:'Wow! Phonics 4 · Consonant blends',fileName:'와우파닉스-4권.pdf',pages:88},
{id:'tb-wp5',series:'phonics',vol:5,title:'와우파닉스 5권 · 속성 파닉스',titleEn:'Wow! Phonics 5 · Speed phonics',fileName:'와우파닉스-5권.pdf',pages:108},
{id:'tb-ah1',series:'hangeul',vol:1,title:'안녕, 한글! 초급 1',titleEn:'Annyeong, Hangeul! Beginner 1',fileName:'안녕한글-초급1.pdf',pages:36},
{id:'tb-ah2',series:'hangeul',vol:2,title:'안녕, 한글! 초급 2',titleEn:'Annyeong, Hangeul! Beginner 2',fileName:'안녕한글-초급2.pdf',pages:40},
{id:'tb-ah3',series:'hangeul',vol:3,title:'안녕, 한글! 중급 1',titleEn:'Annyeong, Hangeul! Intermediate 1',fileName:'안녕한글-중급1.pdf',pages:24},
{id:'tb-ah4',series:'hangeul',vol:4,title:'안녕, 한글! 중급 2',titleEn:'Annyeong, Hangeul! Intermediate 2',fileName:'안녕한글-중급2.pdf',pages:24},
{id:'tb-ah5',series:'hangeul',vol:5,title:'안녕, 한글! 고급 1',titleEn:'Annyeong, Hangeul! Advanced 1',fileName:'안녕한글-고급1.pdf',pages:24},
{id:'tb-ah6',series:'hangeul',vol:6,title:'안녕, 한글! 고급 2',titleEn:'Annyeong, Hangeul! Advanced 2',fileName:'안녕한글-고급2.pdf',pages:28}
];
function bookById_(id){
var key=String(id||'');
for(var i=0;i<BOOK_CATALOG.length;i++){
if(BOOK_CATALOG[i].id===key)return BOOK_CATALOG[i];
}
return null;
}
function booksFolder_(){
var it=DriveApp.getFoldersByName(BOOKS_FOLDER);
if(it.hasNext())return it.next();
return DriveApp.createFolder(BOOKS_FOLDER);
}
function bookFile_(book){
if(!book)return null;
var it=booksFolder_().getFilesByName(book.fileName);
if(it.hasNext())return it.next();
return null;
}
function teacherAuth_(p){
var t=findTeacherByLogin_(p.login,p.pin);
if(!t)return null;
if(!isTrue_(t.approved))return null;
return t;
}
function bookCatalog_(p){
var t=teacherAuth_(p);
if(!t){
var raw=findTeacherByLogin_(p.login,p.pin);
if(raw&&!isTrue_(raw.approved)){
return NFM_('pending','원장님 승인 후 수업용 교재와 파닉스 수업가이드가 열립니다.');
}
return NF_('teacher_login');
}
var list=BOOK_CATALOG.map(function(b){
var f=null;
try{f=bookFile_(b);}catch(err){f=null;}
return{
id:b.id,series:b.series,vol:b.vol,title:b.title,titleEn:b.titleEn,
fileName:b.fileName,pages:b.pages,
ready:!!f,size:f?f.getSize():0
};
});
return{ok:true,books:list,folder:BOOKS_FOLDER,teacher:t.name};
}
function getBookPdf_(p){
var book=bookById_(p.bookId);
if(!book)return NF_('unknown book: '+String(p.bookId||''));
var allowed=false,who='';
var t=teacherAuth_(p);
if(t){allowed=true;who='teacher';}
if(!allowed&&p.studentName&&p.studentPin){
var name=String(p.studentName).replace(/\s/g,'');
var pin=digits_(p.studentPin);
var contact=digits_(p.studentContact);
var owns=readRows_('Files').some(function(r){
return String(r.bookId||'')===book.id&&samePhone_(r.studentContact,contact);
});
var inBookings=readRows_('Bookings').some(function(b){
return String(b.studentName).replace(/\s/g,'')===name&&String(b.studentPin)===pin&&
samePhone_(b.studentContact,contact);
});
if(owns&&inBookings){allowed=true;who='student';}
}
if(!allowed){
var rawT=findTeacherByLogin_(p.login,p.pin);
if(rawT&&!isTrue_(rawT.approved)){
return NFM_('pending','원장님 승인 후 수업용 교재와 파닉스 수업가이드가 열립니다.');
}
return NFM_('auth','교재 열람 권한이 없습니다. 강사 로그인 또는 배정된 수강생으로 다시 들어와 주세요.');
}
var file=bookFile_(book);
if(!file)return NFM_('file_missing','교재 파일이 아직 드라이브 폴더에 없습니다. ('+book.fileName+')');
var offset=Math.max(0,Math.floor(Number(p.offset||0)));
var len=Math.floor(Math.min(Number(p.len||BOOK_CHUNK),BOOK_CHUNK)/3)*3;
if(len<3)len=BOOK_CHUNK;
try{
var bytes=file.getBlob().getBytes();
var total=bytes.length;
var part=bytes.slice(offset,Math.min(total,offset+len));
return{
ok:true,bookId:book.id,name:file.getName(),mime:'application/pdf',
total:total,offset:offset,length:part.length,who:who,
base64:Utilities.base64Encode(part),done:(offset+part.length)>=total
};
}catch(err){
return NF_(String((err&&err.message)||err));
}
}
function sendLessonReview_(p){
var t=teacherAuth_(p);
if(!t&&checkAdmin_(p)){
t={teacherId:'admin',name:String(p.teacherName||'원장님'),approved:'TRUE'};
}
if(!t)return NF_('teacher_login');
var to=String(p.studentEmail||'').trim();
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to))return NF_('no_email');
var contact=digits_(p.studentContact);
var student=String(p.studentName||'').slice(0,40);
if(contact){
var known=readRows_('Bookings').some(function(b){return samePhone_(b.studentContact,contact);})||
readRows_('Files').some(function(r){return samePhone_(r.studentContact,contact);});
if(!known)return NFM_('unknown_student','이 강사에게 배정된 수강생이 아닙니다.');
}
var ko=String(p.lang||'')!=='en';
var dateText=String(p.date||'');
var stars=Math.max(0,Math.min(5,Number(p.stars||0)));
var exprs=Array.isArray(p.expressions)?p.expressions.slice(0,5):[];
var summary=String(p.summary||'').slice(0,800);
var next=String(p.next||'').slice(0,400);
var teacherName=String((t.name||p.teacherName||'')).slice(0,40);
var exprHtml=exprs.filter(function(x){return x&&x.en;}).map(function(x){
return'<li style="margin:4px 0"><b>'+esc_(x.en)+'</b>'+(x.ko?' — '+esc_(x.ko):'')+'</li>';
}).join('');
var starsText=stars?('★'.repeat(stars)+'☆'.repeat(5-stars)):'';
var subject=ko
?MAIL_TAG.lesson+' '+student+' 님 수업 리뷰 · 다음 수업 안내 ('+dateText+')'
:MAIL_TAG.lesson+' Class review & next lesson for '+student+' ('+dateText+')';
var T2=ko?{a:'오늘 수업은 이랬어요',b:'오늘의 표현',c:'다음 수업 안내',d:'다음 시간에 봬요. 오늘도 수고하셨어요!',e:' 수업 · 담당 '}
:{a:'TODAY\u2019S CLASS',b:'EXPRESSIONS',c:'NEXT LESSON',d:'See you in the next class — well done today!',e:' class · '};
var html='<p style="margin:0 0 4px;color:#7a859c;font-size:12.5px">'+esc_(dateText)+T2.e+esc_(teacherName)+'</p>'+
(starsText?'<p style="margin:6px 0 14px;color:#d9a021;font-size:17px;letter-spacing:2px">'+starsText+'</p>':'')+
'<div style="'+FB2_+'"><div style="'+H2_+'">'+T2.a+'</div><div style="color:#1c2740">'+esc_(summary).split('\n').join('<br />')+'</div></div>'+
(exprHtml?'<div style="margin:0 0 14px"><div style="'+H2_+'">'+T2.b+'</div><ul style="'+S8_+'">'+exprHtml+'</ul></div>':'')+
(next?'<div style="'+YB_+'"><div style="'+H2G_+'">'+T2.c+'</div><div>'+esc_(next).split('\n').join('<br />')+'</div></div>':'')+
'<p style="margin:14px 0 0;color:#41506b">'+T2.d+'</p>';
if(p.includeCoupang&&html.indexOf('coupang.com/vp/products/')<0)html+=coupangBlock_(ko);
try{
GmailApp.sendEmail(to,subject,subject+'\n'+SITE_URL,{
htmlBody:mailShell_(subject,html,ko?'내 수업 보기':'Open my classroom'),
name:BRAND.ko,replyTo:BRAND.email,bcc:BRAND.email
});
return{ok:true,sent:true,to:to};
}catch(err){
return NFM_('gmail',String((err&&err.message)||err));
}
}
function mondayOf_(iso){
var d=new Date(String(iso||nowIso_()).slice(0,10)+'T00:00:00+09:00');
if(isNaN(d.getTime()))d=new Date();
var wd=(d.getDay()+6)%7;
d.setDate(d.getDate()-wd);
return Utilities.formatDate(d,'Asia/Seoul','yyyy-MM-dd');
}
function saveLessonComment_(p){
var t=teacherAuth_(p);
if(!t&&checkAdmin_(p)){
t={teacherId:'admin',name:String(p.teacherName||'원장님'),approved:'TRUE'};
}
if(!t)return NF_('teacher_login');
var line1=String(p.line1||'').slice(0,200).trim();
var line2=String(p.line2||'').slice(0,200).trim();
if(!line1&&!line2)return NF_('empty');
var date=String(p.date||'').slice(0,10)||Utilities.formatDate(new Date(),'Asia/Seoul','yyyy-MM-dd');
var commentId='C'+Utilities.formatDate(new Date(),'Asia/Seoul','yyMMddHHmmss')+rand_(3);
var row={
commentId:commentId,teacherId:t.teacherId,teacherName:t.name,
studentName:String(p.studentName||'').slice(0,40),studentContact:digits_(p.studentContact),
enrollmentId:String(p.enrollmentId||''),bookingId:String(p.bookingId||''),
date:date,week:mondayOf_(date),line1:line1,line2:line2,createdAt:nowIso_()
};
append_('Comments',row);
return{ok:true,comment:row};
}
function monthComments_(p){
if(!checkAdmin_(p))return NF_('admin_pin');
var month=String(p.month||Utilities.formatDate(new Date(),'Asia/Seoul','yyyy-MM')).slice(0,7);
var rows=readRows_('Comments').filter(function(r){return String(r.date).slice(0,7)===month;});
rows.sort(function(a,b){return String(a.date).localeCompare(String(b.date));});
return{ok:true,month:month,comments:rows};
}
function warmup_(p){
var out={ok:true,version:VERSION};
try{out.db=getDb_().getId();}catch(e1){out.db='ERR '+String(e1);}
try{out.filesFolder=filesFolder_().getId();}catch(e2){out.filesFolder='ERR '+String(e2);}
try{
var f=booksFolder_();
out.booksFolder=f.getId();
out.books=BOOK_CATALOG.map(function(b){var x=bookFile_(b);return b.id+':'+(x?'ok':'missing');});
}catch(e3){out.booksFolder='ERR '+String(e3);}
try{out.gmail=GmailApp.getAliases().length>=0?'ok':'ok';}catch(e4){out.gmail='ERR '+String(e4);}
try{out.gmailSend=GmailApp.getAliases().length>=0?'ok':'ok';}catch(e5){out.gmailSend='ERR '+String(e5);}
try{out.mail='ok · 남은 발송 '+MailApp.getRemainingDailyQuota()+'통';}catch(e6){out.mail='ERR '+String(e6);}
out.notifyTo=LEVELTEST_NOTIFY_TO;
out.adminPin=adminPin_()?'set':'MISSING — 속성 ADMIN_PIN 을 넣어 주세요';
out.inviteCode=inviteCode_()?'set':'MISSING — 속성 INVITE_CODE 를 넣어 주세요';
out.version=VERSION;
return out;
}
function adminPin_(){
var v='';
try{v=PropertiesService.getScriptProperties().getProperty(PROP_ADMIN_PIN)||'';}catch(err){v='';}
return String(v).trim();
}
function checkAdmin_(p){
var want=adminPin_();
if(!want)return false;                    // 서버에 비밀번호가 없으면 아무도 관리자로 못 들어옵니다
return String(p.adminPin||'').trim()===want;
}
function adminCheck_(p){
if(!adminPin_())return NFM_('admin_pin_unset','서버 속성 ADMIN_PIN 이 설정되지 않았습니다.');
if(!checkAdmin_(p))return NF_('admin_pin');
return{ok:true,version:VERSION};
}
function codeKey_(s){
return String(s==null?'':s).replace(/\s+/g,'').toUpperCase();
}
function inviteCode_(){
var v='';
try{v=PropertiesService.getScriptProperties().getProperty(PROP_INVITE)||'';}catch(err){v='';}
return codeKey_(v);
}
function adminSetInviteCode_(p){
if(!checkAdmin_(p))return NF_('admin_pin');
var code=codeKey_(p.code);
if(code.length<4||code.length>24)return NF_('code must be 4-24 letters/numbers');
PropertiesService.getScriptProperties().setProperty(PROP_INVITE,code);
return{ok:true,inviteCode:code};
}
function adminGetInviteCode_(p){
if(!checkAdmin_(p))return NF_('admin_pin');
return{ok:true,inviteCode:inviteCode_()};
}
function inviteRegisterTeacher_(p){
if(codeKey_(p.code)!==inviteCode_())return NFM_('invite_code','초대코드가 맞지 않습니다.');
return locked_(function(){
var name=String(p.name||'').trim();
var login=String(p.login||'').trim().toLowerCase();
var pin=String(p.pin||'').trim();
if(name.length<1)return NF_('name required');
if(!/^[a-z0-9._-]{3,20}$/.test(login))return NFM_('login_format','강사 ID는 영문·숫자 3~20자입니다.');
if(!/^[0-9]{4}$/.test(pin))return NFM_('pin_format','PIN은 숫자 4자리입니다.');
var rows=readRows_('Teachers');
var dup=rows.filter(function(t){return String(t.login||'').toLowerCase()===login;});
if(dup.length)return NFM_('login already used','이미 쓰고 있는 강사 ID입니다.');
var cols=availCols_(p.availability);
var teacherId='T'+Utilities.formatDate(new Date(),'Asia/Seoul','yyMMddHHmmss');
var row={
teacherId:teacherId,
name:name,
email:String(p.email||'').trim().slice(0,120),
type:p.type||'ph',
subjects:list_(p.subjects).join(','),
availableDays:cols.availableDays,
availableSlots:cols.availableSlots,
standby:isOn_(p.standby===undefined?'ON':p.standby)?'ON':'OFF',
pin:pin,
approved:false,
activeCount:0,
createdAt:nowIso_(),
login:login,
kakaoId:String(p.kakaoId||'').slice(0,60),
phone:String(p.phone||'').slice(0,30),
availabilityJson:cols.availabilityJson,
place:p.place||'',
note:'초대코드로 직접 등록 — 원장님 승인 대기',
updatedAt:nowIso_(),
photo:String(p.photo||'').slice(0,PHOTO_LIMIT),
strengths:String(p.strengths||'').slice(0,160),
appeal:appealOf_(p.appeal),
career:String(p.career||'').slice(0,40),
featuredOnHome:'TRUE'
};
append_('Teachers',row);
var v=teacherView_(row);
var notified=teacherPendingMail_(row,availabilityOf_(row));
return{
ok:true,pending:true,teacher:v,notify:notified,
message:'초대코드 확인 — 강사 등록을 접수했습니다. 원장님 승인 후 홈페이지와 시간표에 노출됩니다.'
};
});
}
function adminState_(p){
if(!checkAdmin_(p))return NF_('admin_pin');
refreshCounts_();
var teachers=readRows_('Teachers').map(function(t){
var v=teacherView_(t);
v.pin=String(t.pin);
v.note=t.note||'';
return v;
});
var bookings=readRows_('Bookings').map(function(b){
var o=publicBooking_(b);
o.studentContact=b.studentContact;
o.studentPin=b.studentPin;
o.prefs=parsePrefs_(b.prefs);
o.weekly=b.weekly;o.months=b.months;o.price=b.price;
o.priceBase=b.priceBase||'';
o.couponCode=b.couponCode||'';
o.couponDiscount=Number(b.couponDiscount)||0;
o.ownCouponDiscount=Number(b.ownCouponDiscount)||0;
o.matchedAt=b.matchedAt||'';
return o;
}).sort(function(a,b){return String(b.createdAt)<String(a.createdAt)?-1:1;});
var levelTests=readRows_('LevelTests').map(function(l){
var o=publicTest_(l);
o.contact=l.contact;
o.email=l.email||'';
o.reportSentAt=l.reportSentAt||'';
o.reportTo=l.reportTo||'';
o.requestedTeacherId=l.requestedTeacherId||'';
o.requestedTeacherName=l.requestedTeacherName||'';
return o;
}).sort(function(a,b){return String(b.createdAt)<String(a.createdAt)?-1:1;});
return{
ok:true,
teachers:teachers,
pendingTeachers:teachers.filter(function(t){return!t.approved;}),
bookings:bookings,
levelTests:levelTests,
inviteCode:inviteCode_(),
stats:{
teachers:teachers.length,
approved:teachers.filter(function(t){return t.approved;}).length,
pending:teachers.filter(function(t){return!t.approved;}).length,
standby:teachers.filter(function(t){return t.standby==='ON'&&t.approved;}).length,
waiting:bookings.filter(function(b){return b.status==='waiting';}).length,
booked:bookings.filter(function(b){return ACTIVE_STATUS[b.status];}).length
}
};
}
function adminRegisterTeacher_(p){
if(!checkAdmin_(p))return NF_('admin_pin');
return locked_(function(){
var name=String(p.name||'').trim();
var login=String(p.login||'').trim().toLowerCase();
var pin=String(p.pin||'').trim();
if(name.length<1)return NF_('name required');
if(!/^[a-z0-9._-]{3,20}$/.test(login))return NF_('login must be 3-20 letters/numbers');
if(!/^[0-9]{4}$/.test(pin))return NF_('pin must be 4 digits');
var rows=readRows_('Teachers');
var dup=rows.filter(function(t){return String(t.login||'').toLowerCase()===login;});
if(dup.length)return NF_('login already used');
var av={};
if(p.availability&&typeof p.availability==='object'){
Object.keys(p.availability).forEach(function(wd){av[String(wd)]=(p.availability[wd]||[]).map(String).filter(Boolean);});
}else{
var slots=list_(p.availableSlots);
list_(p.availableDays).forEach(function(d){av[String(d)]=slots.slice();});
}
var cols=availCols_(av);
var teacherId='T'+Utilities.formatDate(new Date(),'Asia/Seoul','yyMMddHHmmss');
var row={
teacherId:teacherId,
name:name,
email:p.email||'',
type:p.type||'ph',
subjects:list_(p.subjects).join(','),
availableDays:cols.availableDays,
availableSlots:cols.availableSlots,
standby:isOn_(p.standby===undefined?'ON':p.standby)?'ON':'OFF',
pin:pin,
approved:true,
activeCount:0,
createdAt:nowIso_(),
login:login,
kakaoId:String(p.kakaoId||'').slice(0,60),
availabilityJson:cols.availabilityJson,
place:p.place||'',
note:p.note||'',
updatedAt:nowIso_(),
phone:String(p.phone||'').slice(0,30),
photo:String(p.photo||'').slice(0,PHOTO_LIMIT),
strengths:String(p.strengths||'').slice(0,160),
appeal:appealOf_(p.appeal),
career:String(p.career||'').slice(0,40),
featuredOnHome:'TRUE'
};
append_('Teachers',row);
var v=teacherView_(row);
v.pin=pin;
return{ok:true,teacher:v};
});
}
function adminUpdateTeacher_(p){
if(!checkAdmin_(p))return NF_('admin_pin');
var id=String(p.teacherId||'');
if(!id)return NF_('teacherId required');
var before=findTeacherById_(id);
var patch={};
if(p.name!==undefined&&String(p.name).trim())patch.name=String(p.name).trim();
if(p.email!==undefined)patch.email=String(p.email);
if(p.type)patch.type=String(p.type);
if(p.subjects!==undefined)patch.subjects=list_(p.subjects).join(',');
if(p.approved!==undefined)patch.approved=isTrue_(p.approved);
if(p.standby!==undefined)patch.standby=isOn_(p.standby)?'ON':'OFF';
if(patch.approved===true)patch.standby='ON';
if(p.pin!==undefined){
if(!/^[0-9]{4}$/.test(String(p.pin)))return NF_('pin must be 4 digits');
patch.pin=String(p.pin);
}
if(p.login!==undefined&&String(p.login).trim()){
var login=String(p.login).trim().toLowerCase();
var rows=readRows_('Teachers');
var dup=rows.filter(function(t){return t.teacherId!==id&&String(t.login||'').toLowerCase()===login;});
if(dup.length)return NF_('login already used');
patch.login=login;
}
if(p.kakaoId!==undefined)patch.kakaoId=String(p.kakaoId);
if(p.place!==undefined)patch.place=String(p.place);
var pv=payoutPatch_(p);
if(pv&&pv.error)return NF_(pv.error);
if(pv&&pv.patch)Object.assign(patch,pv.patch);
if(p.note!==undefined)patch.note=String(p.note);
if(p.photo!==undefined){
var photo=String(p.photo||'').trim();
if(photo.length>PHOTO_LIMIT)return NF_('photo too large');
patch.photo=photo;
}
if(p.strengths!==undefined)patch.strengths=String(p.strengths||'').slice(0,160);
if(p.appeal!==undefined)patch.appeal=appealOf_(p.appeal);
if(p.career!==undefined)patch.career=String(p.career||'').slice(0,40);
if(p.featuredOnHome!==undefined)patch.featuredOnHome=featuredFlag_({featuredOnHome:p.featuredOnHome,approved:true})?'TRUE':'FALSE';
if(p.availability&&typeof p.availability==='object')Object.assign(patch,availCols_(p.availability));
var saved=updateById_('Teachers','teacherId',id,patch);
if(!saved)return NF_('teacher not found');
var wasApproved=!!(before&&isTrue_(before.approved));
var nowApproved=isTrue_(saved.approved);
var mail=null;
if(nowApproved&&!wasApproved&&p.notifyEmail)mail=teacherApprovalMail_(saved);
return{ok:true,teacher:teacherView_(saved),approved:nowApproved,mail:mail};
}
function adminAssign_(p){
if(!checkAdmin_(p))return NF_('admin_pin');
return locked_(function(){
var kind=String(p.kind||'booking');
var id=String(p.id||'');
var sheetName=kind==='leveltest'?'LevelTests':'Bookings';
var key=kind==='leveltest'?'testId':'bookingId';
var target=findRow_(sheetName,key,id);
if(!target)return NF_('not found');
var teacherId=String(p.teacherId||'');
var patch={};
if(!teacherId){
patch.matchedTeacherId='';
patch.matchedTeacherName='';
patch.status='waiting';
if(kind!=='leveltest'){patch.roomName='';patch.roomSecret='';}
}else{
var teacher=findRow_('Teachers','teacherId',teacherId);
if(!teacher)return NF_('teacher not found');
patch.matchedTeacherId=teacher.teacherId;
patch.matchedTeacherName=teacher.name;
patch.status='confirmed';
patch.matchedAt=nowIso_();
if(kind!=='leveltest'){
var secret=rand_(6);
patch.roomSecret=secret;
patch.roomName=roomNameFor_(id,teacher.teacherId,secret);
}
}
updateById_(sheetName,key,id,patch);
refreshCounts_();
var saved=findRow_(sheetName,key,id);
var teacherMail=null;
if(kind!=='leveltest'&&teacherId&&saved){
try{teacherMail=teacherClassNotify_(saved);}catch(err){teacherMail={sent:false,reason:'error'};}
}
return{
ok:true,
teacherMail:teacherMail,
booking:kind==='leveltest'?null:(saved?publicBooking_(saved):null),
levelTest:kind==='leveltest'?(saved?publicTest_(saved):null):null
};
});
}
function adminDelete_(p){
if(!checkAdmin_(p))return NF_('admin_pin');
var kind=String(p.kind||'booking');
var id=String(p.id||'');
var sheetName=kind==='leveltest'?'LevelTests':(kind==='teacher'?'Teachers':(kind==='inquiry'?'Inquiries':'Bookings'));
var key=kind==='leveltest'?'testId':(kind==='teacher'?'teacherId':(kind==='inquiry'?'inquiryId':'bookingId'));
var removed=deleteById_(sheetName,key,id);
refreshCounts_();
return{ok:removed,removed:removed};
}
function setup(){
var ss=getDb_();
var info=ss.getSheetByName('안내');
if(!info)info=ss.insertSheet('안내');
info.getRange(1,1,12,2).setValues([
['샤온잉글리쉬 실시간 운영 DB',''],
['만든 날',nowIso_()],
['Teachers','강사 명부 — 승인(approved=TRUE)만 홈페이지에 노출'],
['Bookings','수강 신청·매칭 (matched 자동 / confirmed 확정 / waiting 대기 / cancelled 취소)'],
['LevelTests','무료 레벨테스트 신청·매칭'],
['Inquiries','1:1 문의 — status wait(답변 대기) / done(답변 완료), reply에 답변'],
['매칭 규칙','승인 + 대기ON + 유형·분야 일치 + 희망 시간 중 가능 + 그 시간 미배정 → 배정 건수가 적은 강사'],
['비밀값','ADMIN_PIN·INVITE_CODE 는 코드·시트에 두지 않고 Apps Script > 프로젝트 설정 > 스크립트 속성에만 저장합니다.'],
['시간 기준','모든 수업·대기 시간은 한국 시간(KST, UTC+9) 기준입니다.'],
['웹앱','배포 > 웹앱 > 실행 계정: 나 / 액세스: 모든 사용자'],
['버전',VERSION]
]);
return'ok: '+ss.getUrl();
}
var q=(e&&e.parameter)||{};
if(__postBody){
var act=__postBody.action||q.action||'ping';
return route_(act,__postBody.p||{},q.callback||'');
}
var payload={};
if(q.p){try{payload=JSON.parse(q.p)||{};}catch(err){payload={};}}
return route_(q.action||'ping',payload,q.callback||'');
}
