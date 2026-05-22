/**
 * World Cup Prediction Game — SCORING + LEADERBOARD engine (Google Apps Script)
 * ---------------------------------------------------------------------------
 * Paste into the Apps Script editor of the FORM RESPONSES spreadsheet
 * ("World Cup Prediction Game — Responses"):
 *   Extensions -> Apps Script -> paste -> Run setup() -> approve permissions.
 *
 * setup() creates:
 *   - "Results" tab  (you type actual match results here, with dropdowns)
 *   - "Leaderboard" tab (internal, full detail incl. tiebreak)
 *   - triggers so everything refreshes on each form submit and each Results edit
 *
 * Then run buildPublicLeaderboard() ONCE to spin up a SEPARATE, neutral navy + grey,
 * view-only "World Cup Leaderboard" file for colleagues. The engine pushes
 * standings into it automatically (names + points + champion pick only —
 * no emails, no raw picks). Share THAT file with the team.
 *
 * Scoring: group winner 3, runner-up 2. Champion pays in stages: semifinal +5,
 * final +5, title +5 (15 max). Ties: closest guess of total goals in the final.
 */

var CFG = {
  RESULTS: 'Results', LEADER: 'Leaderboard',
  W_FIRST: 3, W_SECOND: 2, W_SEMI: 5, W_FINAL: 5, W_TITLE: 5,
  PUB_KEY: 'PUBLIC_SS_ID',
  THEME_HEAD: '#1F3864', THEME_TOP3: '#FFF3CD', THEME_BG: '#F2F2F2', THEME_SUBHEAD: '#4A4A4A'
};

var GROUPS = {
  A: ['🇲🇽 Mexico','🇿🇦 South Africa','🇰🇷 South Korea','🇨🇿 Czechia'],
  B: ['🇨🇦 Canada','🇧🇦 Bosnia and Herzegovina','🇶🇦 Qatar','🇨🇭 Switzerland'],
  C: ['🇧🇷 Brazil','🇲🇦 Morocco','🇭🇹 Haiti','🏴󠁧󠁢󠁳󠁣󠁴󠁿 Scotland'],
  D: ['🇺🇸 United States','🇵🇾 Paraguay','🇦🇺 Australia','🇹🇷 Türkiye'],
  E: ['🇩🇪 Germany','🇨🇼 Curaçao','🇨🇮 Ivory Coast','🇪🇨 Ecuador'],
  F: ['🇳🇱 Netherlands','🇯🇵 Japan','🇸🇪 Sweden','🇹🇳 Tunisia'],
  G: ['🇧🇪 Belgium','🇪🇬 Egypt','🇮🇷 Iran','🇳🇿 New Zealand'],
  H: ['🇪🇸 Spain','🇨🇻 Cape Verde','🇸🇦 Saudi Arabia','🇺🇾 Uruguay'],
  I: ['🇫🇷 France','🇸🇳 Senegal','🇮🇶 Iraq','🇳🇴 Norway'],
  J: ['🇦🇷 Argentina','🇩🇿 Algeria','🇦🇹 Austria','🇯🇴 Jordan'],
  K: ['🇵🇹 Portugal','🇨🇩 DR Congo','🇺🇿 Uzbekistan','🇨🇴 Colombia'],
  L: ['🏴󠁧󠁢󠁥󠁮󠁧󠁿 England','🇭🇷 Croatia','🇬🇭 Ghana','🇵🇦 Panama']
};
var GROUP_LETTERS = Object.keys(GROUPS);
var ALL_TEAMS = GROUP_LETTERS.reduce(function(a,g){ return a.concat(GROUPS[g]); }, []);

/** Strip flag emojis so "🇧🇷 Brazil" == "Brazil". */
function normTeam(s){
  if (s==null) return '';
  return String(s)
    .replace(/[\u{1F1E6}-\u{1F1FF}]/gu,'')
    .replace(/\u{1F3F4}[\u{E0060}-\u{E007F}]*/gu,'')
    .replace(/[\u200D\uFE0F]/g,'')
    .trim().toLowerCase();
}

/* ============================ SETUP ============================ */
function setup(){
  ensureResultsSheet_();
  ensureLeaderboardSheet_();
  installTriggers_();
  updateLeaderboard();
  SpreadsheetApp.getActive().toast('Setup done. Now run buildPublicLeaderboard() for the team-facing board.');
}

function installTriggers_(){
  var ss = SpreadsheetApp.getActive();
  ScriptApp.getProjectTriggers().forEach(function(t){
    var fn=t.getHandlerFunction();
    if (fn==='onFormSubmit_'||fn==='onResultsEdit_') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('onFormSubmit_').forSpreadsheet(ss).onFormSubmit().create();
  ScriptApp.newTrigger('onResultsEdit_').forSpreadsheet(ss).onEdit().create();
}
function onFormSubmit_(){ updateLeaderboard(); }
function onResultsEdit_(e){
  if (e && e.range && e.range.getSheet().getName()===CFG.RESULTS) updateLeaderboard();
}

/* ============ PUBLIC, NEUTRAL LEADERBOARD FILE ============ */
function buildPublicLeaderboard(){
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(CFG.PUB_KEY);
  var pub;
  if (id){ try { pub = SpreadsheetApp.openById(id); } catch(e){ pub=null; } }
  if (!pub){
    pub = SpreadsheetApp.create('World Cup Leaderboard 🌍⚽');
    props.setProperty(CFG.PUB_KEY, pub.getId());
  }
  // make it view-only for anyone with the link (falls back to domain-only if org restricts)
  var file = DriveApp.getFileById(pub.getId());
  try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }
  catch(e){ try { file.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW); } catch(e2){} }

  updateLeaderboard(); // pushes data + styles
  Logger.log('PUBLIC leaderboard (share this with the team): ' + pub.getUrl());
  SpreadsheetApp.getActive().toast('Public leaderboard created. Check the log for the share link.');
}

/* ===================== RESPONSES READING ====================== */
function getResponsesSheet_(){
  var sheets = SpreadsheetApp.getActive().getSheets();
  for (var i=0;i<sheets.length;i++){
    if (String(sheets[i].getRange(1,1).getValue()).toLowerCase().indexOf('timestamp')===0) return sheets[i];
  }
  throw new Error('No form responses tab found (missing "Timestamp" header).');
}
function mapColumns_(headers){
  var map={ name:-1, champ:-1, tie:-1, groups:{} };
  headers.forEach(function(h,i){
    var t=String(h), lt=t.toLowerCase();
    if (map.name<0  && lt.indexOf('name')>=0) map.name=i;
    if (map.champ<0 && (lt.indexOf('trophy')>=0||lt.indexOf('champion')>=0)) map.champ=i;
    if (map.tie<0   && lt.indexOf('tiebreak')>=0) map.tie=i;
    var m=t.match(/Group\s+([A-L])\b[\s\S]*?(1st|2nd)/i);
    if (m){ var g=m[1].toUpperCase(), p=(m[2].toLowerCase()==='1st')?'first':'second';
            map.groups[g]=map.groups[g]||{}; map.groups[g][p]=i; }
  });
  return map;
}

/* ====================== RESULTS READING ======================= */
function readResults_(){
  var sh=SpreadsheetApp.getActive().getSheetByName(CFG.RESULTS);
  var res={ groups:{}, semis:[], finalists:[], champion:'', finalGoals:'' };
  var gv=sh.getRange(4,2,12,2).getValues();
  GROUP_LETTERS.forEach(function(g,i){ res.groups[g]={ first:gv[i][0]||'', second:gv[i][1]||'' }; });
  res.semis     = sh.getRange(18,2,1,4).getValues()[0].filter(String);
  res.finalists = sh.getRange(19,2,1,2).getValues()[0].filter(String);
  res.champion  = sh.getRange(20,2).getValue()||'';
  res.finalGoals= sh.getRange(21,2).getValue();
  return res;
}

/* ====================== MAIN CALCULATION ====================== */
function updateLeaderboard(){
  var resp=getResponsesSheet_();
  var data=resp.getDataRange().getValues();
  if (data.length<2){ writeLeaderboard_([]); writePublicLeaderboard_([]); return; }
  var col=mapColumns_(data[0]);
  var results=readResults_();

  var rows=[];
  for (var r=1;r<data.length;r++){
    var row=data[r]; if(!row.join('')) continue;
    var name=col.name>=0?row[col.name]:('Player '+r); if(!String(name).trim()) continue;
    var champ=col.champ>=0?row[col.champ]:'';
    var tie=col.tie>=0?row[col.tie]:'';
    var pts=0;
    GROUP_LETTERS.forEach(function(g){
      var gc=col.groups[g]; if(!gc) return;
      var rf=results.groups[g].first, rs=results.groups[g].second;
      if (rf && normTeam(row[gc.first]) ===normTeam(rf)) pts+=CFG.W_FIRST;
      if (rs && normTeam(row[gc.second])===normTeam(rs)) pts+=CFG.W_SECOND;
    });
    var c=normTeam(champ);
    if (results.semis.some(function(t){return normTeam(t)===c;}))     pts+=CFG.W_SEMI;
    if (results.finalists.some(function(t){return normTeam(t)===c;})) pts+=CFG.W_FINAL;
    if (results.champion && c===normTeam(results.champion))           pts+=CFG.W_TITLE;
    var diff='';
    if (tie!=='' && results.finalGoals!=='' && results.finalGoals!=null)
      diff=Math.abs(Number(tie)-Number(results.finalGoals));
    rows.push({ name:String(name).trim(), champ:String(champ), pts:pts, tie:tie, diff:diff, ts:row[0] });
  }
  rows.sort(function(a,b){
    if (b.pts!==a.pts) return b.pts-a.pts;
    var ad=(a.diff===''?Infinity:a.diff), bd=(b.diff===''?Infinity:b.diff);
    if (ad!==bd) return ad-bd;
    return new Date(a.ts)-new Date(b.ts);
  });
  writeLeaderboard_(rows);
  writePublicLeaderboard_(rows);
}

/* ---- internal leaderboard (organizer view, full detail) ---- */
function writeLeaderboard_(rows){
  var sh=SpreadsheetApp.getActive().getSheetByName(CFG.LEADER);
  sh.getRange(5,1,Math.max(sh.getMaxRows()-4,1),6).clearContent().setBackground(null);
  sh.getRange(2,1).setValue('Last updated: '+new Date().toLocaleString()+
    '   |   winner 3 · runner-up 2 · champion 5/5/5 · ties: closest goals in final');
  if(!rows.length) return;
  var out=rows.map(function(r,i){ return [i+1,r.name,r.pts,r.champ,(r.tie===''?'':r.tie),(r.diff===''?'':r.diff)]; });
  sh.getRange(5,1,out.length,6).setValues(out);
  sh.getRange(5,1,Math.min(3,out.length),6).setBackground('#FFF7E0');
}

/* ---- public neutral navy + grey leaderboard (team view) ---- */
function writePublicLeaderboard_(rows){
  var id=PropertiesService.getScriptProperties().getProperty(CFG.PUB_KEY);
  if(!id) return;                          // public board not built yet — skip
  var pub; try { pub=SpreadsheetApp.openById(id); } catch(e){ return; }
  var sh=pub.getSheetByName('Leaderboard')||pub.getSheets()[0];
  sh.setName('Leaderboard');
  sh.clear();
  sh.setHiddenGridlines(true);
  sh.setColumnWidth(1,70); sh.setColumnWidth(2,240); sh.setColumnWidth(3,90); sh.setColumnWidth(4,200);
  sh.getRange('A1:D1').merge().setValue('🏆  WORLD CUP LEADERBOARD  🌍⚽')
    .setFontSize(16).setFontWeight('bold').setFontColor('#FFFFFF')
    .setBackground(CFG.THEME_HEAD).setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.setRowHeight(1,40);
  sh.getRange('A2:D2').merge()
    .setValue('Updated '+new Date().toLocaleString()+'  ·  winner 3 · runner-up 2 · champion 5/5/5 (semi/final/title)')
    .setFontStyle('italic').setFontColor(CFG.THEME_SUBHEAD).setBackground(CFG.THEME_BG);
  sh.getRange('A4:D4').setValues([['Rank','Name','Points','Champion pick']])
    .setFontWeight('bold').setFontColor('#FFFFFF').setBackground(CFG.THEME_SUBHEAD)
    .setHorizontalAlignment('center');
  sh.setFrozenRows(4);
  if(!rows.length) return;
  var out=rows.map(function(r,i){ return [i+1, r.name, r.pts, r.champ]; });
  sh.getRange(5,1,out.length,4).setValues(out);
  sh.getRange(5,1,out.length,1).setHorizontalAlignment('center');
  sh.getRange(5,3,out.length,1).setHorizontalAlignment('center').setFontWeight('bold');
  sh.getRange(5,1,Math.min(3,out.length),4).setBackground(CFG.THEME_TOP3); // top 3
}

/* ===================== SHEET SCAFFOLDING ====================== */
function ensureResultsSheet_(){
  var ss=SpreadsheetApp.getActive();
  var sh=ss.getSheetByName(CFG.RESULTS)||ss.insertSheet(CFG.RESULTS);
  sh.clear();
  sh.setColumnWidth(1,170); for(var c=2;c<=5;c++) sh.setColumnWidth(c,150);
  sh.getRange('A1').setValue('⚽ ENTER ACTUAL RESULTS HERE').setFontSize(14).setFontWeight('bold');
  sh.getRange('A2').setValue('Pick from the dropdowns as matches finish. Both leaderboards update automatically.')
    .setFontStyle('italic').setFontColor('#555555');
  sh.getRange('A3:C3').setValues([['Group','1st place','2nd place']])
    .setFontWeight('bold').setBackground(CFG.THEME_HEAD).setFontColor('#FFFFFF');
  for(var i=0;i<GROUP_LETTERS.length;i++){
    var g=GROUP_LETTERS[i], row=4+i;
    sh.getRange(row,1).setValue('Group '+g).setFontWeight('bold');
    var rule=SpreadsheetApp.newDataValidation().requireValueInList(GROUPS[g],true).build();
    sh.getRange(row,2).setDataValidation(rule); sh.getRange(row,3).setDataValidation(rule);
  }
  sh.getRange('A17').setValue('KNOCKOUT PROGRESS  (drives the staged champion points)')
    .setFontWeight('bold').setBackground('#2E7D32').setFontColor('#FFFFFF');
  sh.getRange('A18').setValue('Semifinalists (4 teams — include the 2 finalists too):');
  sh.getRange('A19').setValue('Finalists (2 teams):');
  sh.getRange('A20').setValue('Champion (winner):');
  sh.getRange('A21').setValue('Total goals in the FINAL (tiebreaker):');
  var allRule=SpreadsheetApp.newDataValidation().requireValueInList(ALL_TEAMS,true).build();
  sh.getRange('B18:E18').setDataValidation(allRule);
  sh.getRange('B19:C19').setDataValidation(allRule);
  sh.getRange('B20').setDataValidation(allRule);
  sh.getRange('B18:E20').setBackground('#FFF2CC'); sh.getRange('B21').setBackground('#FFF2CC');
  sh.getRange('A23').setValue('Staged champion: in semifinal +5 · in final +5 more · wins +5 more = 15 max')
    .setFontWeight('bold');
}
function ensureLeaderboardSheet_(){
  var ss=SpreadsheetApp.getActive();
  var sh=ss.getSheetByName(CFG.LEADER)||ss.insertSheet(CFG.LEADER);
  sh.clear();
  sh.setColumnWidth(1,55); sh.setColumnWidth(2,200); sh.setColumnWidth(3,80);
  sh.setColumnWidth(4,170); sh.setColumnWidth(5,120); sh.setColumnWidth(6,90);
  sh.getRange('A1').setValue('🏆 LEADERBOARD (internal — organizer view)').setFontSize(15).setFontWeight('bold');
  sh.getRange('A2:F2').merge().setFontStyle('italic').setFontColor('#555555');
  sh.getRange('A4:F4').setValues([['Rank','Name','Points','Champion pick','Tiebreak guess','Diff']])
    .setFontWeight('bold').setBackground(CFG.THEME_SUBHEAD).setFontColor('#FFFFFF');
  sh.setFrozenRows(4);
}
