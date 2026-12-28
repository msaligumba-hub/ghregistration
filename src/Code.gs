/**
 * Church 201 File System
 * Google Apps Script backend. Data lives in the Google Sheet this script is attached to.
 *
 * Sheets:   Members, Discipline, Users, ActivityLog, Settings
 * Drive:    "Church 201 Files" folder with Photos, PDFs and Backups
 *
 * Setup: open the Sheet > Church 201 menu > "1. Set up the system", then
 *        "2. Create or reset a login". Deploy as a web app (see SETUP guide).
 */

const SHEET = {
  members: 'Members',
  discipline: 'Discipline',
  users: 'Users',
  log: 'ActivityLog',
  settings: 'Settings'
};

const STATUSES = ['Pending review', 'Visitor', 'Regular Attendee', 'Member', 'Inactive', 'Transferred', 'Left the church', 'Deceased'];
const CASE_STATUSES = ['Open', 'Ongoing', 'Restored', 'Closed'];
const CASE_ACTIONS = ['Counseling', 'Admonition', 'Suspension from ministry', 'Suspension from membership', 'Removal from membership', 'Other'];
const DEFAULT_MINISTRIES = ['Worship & Music', 'Ushering & Hospitality', "Children's Ministry", 'Youth', 'Media & Tech', 'Prayer', 'Outreach & Missions', 'Teaching / Bible Study', 'Administration & Finance', 'Maintenance'];

const SECTIONS = [
  { id: 'personal', label: 'Personal information' },
  { id: 'ids', label: 'Identification' },
  { id: 'emergency', label: 'Emergency contact' },
  { id: 'family', label: 'Family' },
  { id: 'church', label: 'Church life' },
  { id: 'ministry', label: 'Ministry and service' },
  { id: 'office', label: 'Office use' }
];

// k = column key, l = label, s = section, t = input type,
// form = shown on the public membership form, req = required there
// Shared Drive folder "GH 201 Files": one folder per member
const MEMBER_FOLDERS_ID = '1fdM55IyHLiT1edMbNEVeaTV01QquUxs-';
const ID_TYPES = ['QC ID', 'Senior Citizen ID', "Barangay precinct (voter's certificate)", 'Philippine National ID', "Driver's License", 'Passport', 'UMID', 'SSS', 'PhilHealth', 'TIN', 'Other government ID'];
const MAX_IDS = 5;

const FIELDS = [
  { k: 'GovIDs', l: 'Government IDs (one per line: type, number)', s: 'ids', t: 'textarea', ids: ID_TYPES, max: MAX_IDS, form: true },
  { k: 'LastName', l: 'Last name', s: 'personal', t: 'text', form: true, req: true },
  { k: 'FirstName', l: 'First name', s: 'personal', t: 'text', form: true, req: true },
  { k: 'MiddleName', l: 'Middle name', s: 'personal', t: 'text', form: true },
  { k: 'Suffix', l: 'Suffix (Jr., III)', s: 'personal', t: 'text', form: true },
  { k: 'Nickname', l: 'Nickname', s: 'personal', t: 'text', form: true },
  { k: 'Birthdate', l: 'Birthdate', s: 'personal', t: 'date', form: true, req: true },
  { k: 'Gender', l: 'Gender', s: 'personal', t: 'select', opts: ['Male', 'Female'], form: true, req: true },
  { k: 'CivilStatus', l: 'Civil status', s: 'personal', t: 'select', opts: ['Single', 'Married', 'Widowed', 'Solo Parent'], form: true, req: true },
  { k: 'Address', l: 'Home address (house no., street, barangay)', s: 'personal', t: 'textarea', form: true, req: true },
  { k: 'City', l: 'City / municipality', s: 'personal', t: 'text', form: true, req: true },
  { k: 'Mobile', l: 'Mobile number', s: 'personal', t: 'tel', form: true, req: true },
  { k: 'Email', l: 'Email', s: 'personal', t: 'email', form: true, req: true },
  { k: 'Occupation', l: 'Occupation', s: 'personal', t: 'text', form: true },
  { k: 'Employer', l: 'Employer / school', s: 'personal', t: 'text', form: true },

  { k: 'EmergencyName', l: 'Contact person', s: 'emergency', t: 'text', form: true, req: true },
  { k: 'EmergencyRelation', l: 'Relationship', s: 'emergency', t: 'text', form: true, req: true },
  { k: 'EmergencyPhone', l: 'Contact number', s: 'emergency', t: 'tel', form: true, req: true },

  { k: 'SpouseName', l: 'Spouse name', s: 'family', t: 'text', form: true },
  { k: 'WeddingDate', l: 'Wedding date', s: 'family', t: 'date', form: true },
  { k: 'Children', l: 'Family members (one per line: name, relationship, birthday)', s: 'family', t: 'textarea', rows: ['Father', 'Mother', 'Brother', 'Sister', 'Son', 'Daughter'], form: true },

  { k: 'FirstAttended', l: 'First attended our church', s: 'church', t: 'date', form: true },
  { k: 'SalvationDate', l: 'Date received Christ (if known)', s: 'church', t: 'date', form: true },
  { k: 'Baptized', l: 'Water baptized?', s: 'church', t: 'select', opts: ['Yes', 'No'], form: true },
  { k: 'BaptismDate', l: 'Baptism date', s: 'church', t: 'date', form: true },
  { k: 'BaptismPlace', l: 'Baptism place / church', s: 'church', t: 'text', form: true },
  { k: 'BaptizedBy', l: 'Baptism officiated by', s: 'church', t: 'text', form: true },
  { k: 'PreviousChurch', l: 'Previous church (if transferring)', s: 'church', t: 'text', form: true },
  { k: 'SmallGroup', l: 'Generations (Check all that apply:)', s: 'church', t: 'multi', opts: ['DadBros', 'Momshies', 'ASG', 'FGEN', 'BGEN', 'DGEN'], form: true },
  { k: 'GroupLeader', l: 'Group leader', s: 'church', t: 'text', form: true },
  { k: 'MembershipDate', l: 'Membership date', s: 'church', t: 'date' },
  { k: 'MembershipClass', l: 'Membership class', s: 'church', t: 'select', opts: ['Completed', 'Not yet'] },
  { k: 'MembershipClassDate', l: 'Membership class date', s: 'church', t: 'date' },

  { k: 'Ministries', l: 'Ministries (serving or interested)', s: 'ministry', t: 'multi', form: true },
  { k: 'Skills', l: 'Skills and spiritual gifts', s: 'ministry', t: 'textarea', form: true },
  { k: 'Trainings', l: 'Trainings / seminars attended', s: 'ministry', t: 'textarea', form: true },

  { k: 'DateLeft', l: 'Date left the church', s: 'office', t: 'date' },
  { k: 'LeftReason', l: 'Reason for leaving', s: 'office', t: 'textarea' },
  { k: 'Notes', l: 'Office notes', s: 'office', t: 'textarea' }
];

const SYSTEM_COLS = ['MemberID', 'Status', 'Source', 'SubmittedAt', 'UpdatedAt', 'PhotoId', 'ConsentGiven', 'ConsentDate'];
const MEMBER_COLS = SYSTEM_COLS.concat(FIELDS.map(function (f) { return f.k; }));
const CASE_COLS = ['CaseID', 'MemberID', 'CaseDate', 'HandledBy', 'Concern', 'Action', 'ActionStart', 'ActionEnd', 'Status', 'RestorationDate', 'RestorationNotes', 'SignedOffBy', 'CreatedAt', 'CreatedBy', 'UpdatedAt'];
const USER_COLS = ['Username', 'Name', 'Role', 'Salt', 'Hash', 'Active', 'CreatedAt'];
const LOG_COLS = ['Timestamp', 'User', 'Action', 'MemberID', 'Details'];

const SESSION_HOURS = 6;

/* ------------------------------------------------------------------ */
/* Sheet menu and setup                                               */
/* ------------------------------------------------------------------ */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Church 201')
    .addItem('1. Set up the system', 'setupSystem')
    .addItem('2. Create or reset a login', 'createLoginFromMenu')
    .addItem('3. Turn on weekly automatic backup', 'installWeeklyBackup')
    .addItem('4. Turn on daily birthday & anniversary greetings', 'installDailyGreetings')
    .addItem('5. Turn on daily 201 PDF check', 'installDaily201Check')
    .addSeparator()
    .addItem('Back up now', 'backupFromMenu')
    .addItem('Show app links', 'showLinks')
    .addToUi();
}

function setupSystem() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());

  ensureSheet_(ss, SHEET.members, MEMBER_COLS, true);
  ensureSheet_(ss, SHEET.discipline, CASE_COLS, true);
  ensureSheet_(ss, SHEET.users, USER_COLS, true);
  ensureSheet_(ss, SHEET.log, LOG_COLS, true);
  ensureSheet_(ss, SHEET.settings, ['Key', 'Value'], true);

  const root = folderFor_('RootFolderId', 'Church 201 Files', null);
  folderFor_('PhotoFolderId', 'Photos', root);
  folderFor_('PdfFolderId', '201 PDFs', root);
  folderFor_('BackupFolderId', 'Backups', root);

  if (!getSetting_('ChurchName')) setSetting_('ChurchName', 'Our Church');
  if (!getSetting_('MinistryList')) setSetting_('MinistryList', DEFAULT_MINISTRIES.join('; '));
  if (!getSetting_('NextSeq')) setSetting_('NextSeq', '1');
  if (!getSetting_('NotifyEmail')) setSetting_('NotifyEmail', Session.getEffectiveUser().getEmail() || '');

  const blank = ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);

  SpreadsheetApp.getUi().alert('Setup complete.\n\nNext: Church 201 menu > "2. Create or reset a login".\n\nKeep this Google Sheet private. Do not share it: it holds the disciplinary records.');
}

function ensureSheet_(ss, name, cols, textFormat) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  const lastCol = Math.max(sh.getLastColumn(), 1);
  const existing = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String).filter(String);
  const missing = cols.filter(function (c) { return existing.indexOf(c) < 0; });
  if (existing.length === 0) {
    sh.getRange(1, 1, 1, cols.length).setValues([cols]);
  } else if (missing.length) {
    sh.getRange(1, existing.length + 1, 1, missing.length).setValues([missing]);
  }
  const width = sh.getLastColumn();
  sh.getRange(1, 1, 1, width).setFontWeight('bold').setBackground('#efe7ea');
  sh.setFrozenRows(1);
  if (textFormat) sh.getRange(1, 1, sh.getMaxRows(), width).setNumberFormat('@');
  return sh;
}

function folderFor_(key, name, parent) {
  const id = getSetting_(key);
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (e) { /* recreate below */ }
  }
  const f = parent ? parent.createFolder(name) : DriveApp.createFolder(name);
  setSetting_(key, f.getId());
  return f;
}

function createLoginFromMenu() {
  const ui = SpreadsheetApp.getUi();
  const u = ui.prompt('Create or reset a login', 'Username (letters and numbers, e.g. pastorjun):', ui.ButtonSet.OK_CANCEL);
  if (u.getSelectedButton() !== ui.Button.OK) return;
  const username = cleanUsername_(u.getResponseText());
  if (!username) { ui.alert('Username must be 3 to 30 letters, numbers, dots or underscores.'); return; }

  const users = readTable_(SHEET.users);
  const existing = users.filter(function (x) { return x.Username === username; })[0];

  let name = existing ? existing.Name : '';
  if (!existing) {
    const n = ui.prompt('Full name', 'Full name of this person:', ui.ButtonSet.OK_CANCEL);
    if (n.getSelectedButton() !== ui.Button.OK) return;
    name = String(n.getResponseText()).trim() || username;
  }
  const p = ui.prompt('Password', 'Password (at least 8 characters). Clear this box after.', ui.ButtonSet.OK_CANCEL);
  if (p.getSelectedButton() !== ui.Button.OK) return;
  const pw = String(p.getResponseText());
  if (pw.length < 8) { ui.alert('Password must be at least 8 characters.'); return; }

  let role = existing ? existing.Role : '';
  if (!existing) {
    const hasAdmin = users.some(function (x) { return x.Role === 'Admin'; });
    if (!hasAdmin) {
      role = 'Admin';
    } else {
      const r = ui.alert('Role', 'Should ' + name + ' be an Admin?\n\nYES = Admin (sees everything, including disciplinary records)\nNO = Staff (manages member records, no disciplinary records)', ui.ButtonSet.YES_NO);
      role = r === ui.Button.YES ? 'Admin' : 'Staff';
    }
  }
  upsertUser_(username, name, role, pw, true);
  logAction_('(sheet owner)', existing ? 'Reset password' : 'Created login', '', username + ' (' + role + ')');
  ui.alert((existing ? 'Password reset' : 'Login created') + ' for "' + username + '" (' + role + ').');
}

function showLinks() {
  const site = siteUrl_();
  SpreadsheetApp.getUi().alert('201 app (staff login):\n' + site + '\n\nMembership form (share with members):\n' + site + '/registration');
}

/* ------------------------------------------------------------------ */
/* Web app entry                                                      */
/* ------------------------------------------------------------------ */

const DEFAULT_SITE_URL = 'https://ghregistration.marksph.art';

// The website people use. The pages live on GitHub Pages and talk to this script through doPost.
function siteUrl_() {
  let v = '';
  try { v = getSetting_('SiteUrl'); } catch (e) { /* not set up yet */ }
  return String(v || DEFAULT_SITE_URL).replace(/\/+$/, '');
}

function bootData_() {
  return {
    church: getSetting_('ChurchName') || 'Our Church',
    sections: SECTIONS,
    fields: FIELDS,
    ministries: ministryList_(),
    statuses: STATUSES,
    caseStatuses: CASE_STATUSES,
    caseActions: CASE_ACTIONS,
    appUrl: ScriptApp.getService().getUrl() || '',
    siteUrl: siteUrl_()
  };
}

function isSetUp_() {
  return !!PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'boot') {
    return json_(isSetUp_() ? bootData_() : { __error: 'This app is not set up yet.' });
  }
  // The pages are also still served here, so old links keep working.
  const page = p.page === 'form' ? 'Form' : 'App';
  if (!isSetUp_()) {
    return HtmlService.createHtmlOutput('<p style="font:16px sans-serif;padding:24px">This app is not set up yet. Open the Google Sheet and choose Church 201 &gt; Set up the system.</p>');
  }
  const t = HtmlService.createTemplateFromFile(page);
  t.boot = safeJson_(bootData_());
  const title = page === 'Form' ? 'Membership Form' : '201 Files';
  return t.evaluate()
    .setTitle(title + ' | ' + (getSetting_('ChurchName') || 'Church'))
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// JSON API for the website. Only these four functions can be called from outside;
// login and api() do their own password and session checks.
const PUBLIC_FUNCTIONS = { scanId: scanId, submitMembership: submitMembership, login: login, api: api };

function doPost(e) {
  let req;
  try {
    req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ __error: 'Bad request.' });
  }
  const fn = PUBLIC_FUNCTIONS[req.fn];
  if (!fn) return json_({ __error: 'Unknown request.' });
  try {
    const args = Array.isArray(req.args) ? req.args.slice(0, 3) : [];
    return json_({ result: fn.apply(null, args) });
  } catch (err) {
    return json_({ __error: err.message || 'Server error.' });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function safeJson_(o) {
  return JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

/* ------------------------------------------------------------------ */
/* Public: membership form submission                                 */
/* ------------------------------------------------------------------ */

function submitMembership(data) {
  try {
    data = data || {};
    if (data._hp) return { ok: true, id: '' }; // spam trap: bots fill hidden fields
    if (data.consent !== true) throw new Error('Please tick the data privacy consent box.');

    const cache = CacheService.getScriptCache();
    const burst = Number(cache.get('form_burst') || 0);
    if (burst > 30) throw new Error('Many forms are being sent right now. Please try again in a few minutes.');
    cache.put('form_burst', String(burst + 1), 120);

    const rec = {};
    FIELDS.forEach(function (f) {
      if (!f.form) return;
      let v = clip_(data[f.k], f.t === 'textarea' || f.t === 'multi' ? 2000 : 200);
      if (f.t === 'select' && v && f.opts.indexOf(v) < 0) v = '';
      if (f.t === 'date' && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) v = '';
      if (f.req && !v) throw new Error('Please fill in: ' + f.l);
      rec[f.k] = v;
    });

    // check every picture before anything is saved
    if (data._photo) parseImage_(data._photo);
    const ids = (Array.isArray(data._ids) ? data._ids.slice(0, MAX_IDS) : []).map(function (x) {
      return { type: ID_TYPES.indexOf(x && x.type) >= 0 ? x.type : 'Other government ID', image: parseImage_(x && x.photo) };
    });

    withLock_(function () {
      addMissingColumns_(sheet_(SHEET.members), MEMBER_COLS);
      rec.MemberID = nextMemberId_();
    });
    rec.Status = 'Pending review';
    rec.Source = 'Online form';
    rec.SubmittedAt = now_();
    rec.UpdatedAt = rec.SubmittedAt;
    rec.ConsentGiven = 'Yes';
    rec.ConsentDate = rec.SubmittedAt;

    // Drive work stays outside the lock. A Drive problem must not lose the form.
    let folder = null, uploadError = '';
    try {
      folder = memberFolder_(rec);
      if (data._photo) rec.PhotoId = savePhoto_(rec, data._photo, '', folder);
      const seen = {};
      ids.forEach(function (x) {
        seen[x.type] = (seen[x.type] || 0) + 1;
        const n = seen[x.type] > 1 ? ' (' + seen[x.type] + ')' : '';
        folder.createFile(x.image.blob.setName(x.type + n + '.' + x.image.ext));
      });
    } catch (e) {
      uploadError = e.message;
    }

    withLock_(function () { appendObj_(SHEET.members, MEMBER_COLS, rec); });

    if (folder) {
      try {
        folder.createFile(memberPdf_(rec, [], false, data._photo || '', { u: 'membership form' }));
      } catch (e) {
        uploadError = uploadError || e.message;
      }
    }
    if (uploadError) logAction_('(membership form)', 'Upload to Drive failed', rec.MemberID, uploadError);
    logAction_('(membership form)', 'Form submitted', rec.MemberID, rec.FirstName + ' ' + rec.LastName);
    notifyNewSubmission_(rec, uploadError);
    return { ok: true, id: rec.MemberID, uploadFailed: !!uploadError };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

// A sheet set up before a field was added has no column for it, and the value would be dropped.
function addMissingColumns_(sh, wanted) {
  const have = headers_(sh);
  const missing = wanted.filter(function (c) { return have.indexOf(c) < 0; });
  if (!missing.length) return;
  if (sh.getMaxColumns() < have.length + missing.length) sh.insertColumnsAfter(sh.getMaxColumns(), have.length + missing.length - sh.getMaxColumns());
  sh.getRange(1, have.length + 1, sh.getMaxRows(), missing.length).setNumberFormat('@');
  sh.getRange(1, have.length + 1, 1, missing.length).setValues([missing]).setFontWeight('bold').setBackground('#efe7ea');
}

function memberFolder_(rec) {
  const root = DriveApp.getFolderById(getSetting_('MemberFoldersId') || MEMBER_FOLDERS_ID);
  const found = root.searchFolders('title contains "' + rec.MemberID + '" and trashed = false');
  return found.hasNext() ? found.next() : root.createFolder(rec.MemberID + ' - ' + rec.LastName + ', ' + rec.FirstName);
}

// Reads the ID number from a photo. Public, so it has its own limit.
function scanId(dataUrl, type) {
  try {
    const cache = CacheService.getScriptCache();
    const burst = Number(cache.get('scan_burst') || 0);
    if (burst > 40) throw new Error('busy');
    cache.put('scan_burst', String(burst + 1), 300);

    const doc = Drive.Files.create({ name: 'id-scan (temporary)', mimeType: 'application/vnd.google-apps.document' },
      parseImage_(dataUrl).blob, { ocrLanguage: 'en' });
    try {
      const resp = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + doc.id + '/export?mimeType=text/plain',
        { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
      return { ok: true, number: extractIdNumber_(resp.getContentText(), type) };
    } finally {
      Drive.Files.remove(doc.id);
    }
  } catch (err) {
    console.error('scanId: ' + err.message);
    return { ok: false };
  }
}

// Returns '' when unsure. The member checks the result either way.
function extractIdNumber_(text, type) {
  const t = String(text || '').toUpperCase();
  const known = {
    'Philippine National ID': /\b\d{4}-\d{4}-\d{4}-\d{4}\b/,
    "Driver's License": /\b[A-Z]\d{2}-\d{2}-\d{6}\b/,
    'Passport': /\b(?:[A-Z]\d{7}[A-Z]|[A-Z]{2}\d{7})\b/,
    'UMID': /\b\d{4}-\d{7}-\d\b/,
    'SSS': /\b\d{2}-\d{7}-\d\b/,
    'PhilHealth': /\b\d{2}-\d{9}-\d\b/,
    'TIN': /\b\d{3}-\d{3}-\d{3}(?:-\d{3,5})?\b/,
    "Barangay precinct (voter's certificate)": /\b\d{4}[A-Z]\b/
  };
  if (known[type]) return (t.match(known[type]) || [''])[0];
  const found = (t.match(/\b\d[\d-]{4,}\d\b/g) || []).filter(function (x) {
    return !/^(\d{4}-\d{2}-\d{2}|\d{2}-\d{2}-\d{4})$/.test(x);
  });
  return found.sort(function (a, b) { return b.length - a.length; })[0] || '';
}

function notifyNewSubmission_(rec, uploadError) {
  const to = getSetting_('NotifyEmail');
  if (!to) return;
  try {
    const url = siteUrl_();
    MailApp.sendEmail(to, 'New membership form: ' + rec.FirstName + ' ' + rec.LastName,
      'A new membership form was submitted.\n\nName: ' + rec.FirstName + ' ' + rec.LastName +
      '\nReference: ' + rec.MemberID + (uploadError ? '\n\nWARNING: photos or files did not upload to Drive: ' + uploadError : '') + '\n\nReview it in the 201 app: ' + url);
  } catch (e) { /* email is optional */ }
}

/* ------------------------------------------------------------------ */
/* Staff API (all calls go through api())                             */
/* ------------------------------------------------------------------ */

function login(username, password) {
  try {
    username = cleanUsername_(username);
    const cache = CacheService.getScriptCache();
    const failKey = 'fail_' + username;
    const fails = Number(cache.get(failKey) || 0);
    if (fails >= 5) throw new Error('Too many wrong tries. Wait 15 minutes, or ask the admin to reset your password.');

    const u = readTable_(SHEET.users).filter(function (x) { return x.Username === username; })[0];
    if (!u || u.Active !== 'Yes' || hashPw_(String(password || ''), u.Salt) !== u.Hash) {
      cache.put(failKey, String(fails + 1), 900);
      throw new Error('Wrong username or password.');
    }
    cache.remove(failKey);
    const token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
    const session = { u: u.Username, n: u.Name, r: u.Role };
    cache.put('s_' + token, JSON.stringify(session), SESSION_HOURS * 3600);
    logAction_(u.Username, 'Logged in', '', '');
    return { ok: true, token: token, me: session };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

const API = {
  bootstrap: { run: apiBootstrap_ },
  saveMember: { run: apiSaveMember_ },
  deleteMember: { run: apiDeleteMember_, admin: true },
  getPhoto: { run: apiGetPhoto_ },
  memberFolder: { run: apiMemberFolder_ },
  addId: { run: apiAddId_ },
  listCases: { run: apiListCases_, admin: true },
  saveCase: { run: apiSaveCase_, admin: true },
  deleteCase: { run: apiDeleteCase_, admin: true },
  exportPdf: { run: apiExportPdf_ },
  backupNow: { run: apiBackupNow_ },
  getLog: { run: apiGetLog_ },
  saveSettings: { run: apiSaveSettings_, admin: true },
  listUsers: { run: apiListUsers_, admin: true },
  saveUser: { run: apiSaveUser_, admin: true },
  changePassword: { run: apiChangePassword_ },
  logout: { run: apiLogout_ },
  greetings: { run: apiGreetings_ },
  saveGreetings: { run: apiSaveGreetings_, admin: true },
  sendGreetingsNow: { run: apiSendGreetingsNow_, admin: true },
  markGreetingsSent: { run: apiMarkGreetingsSent_ }
};

function api(token, action, payload) {
  try {
    const s = session_(token);
    const h = API[action];
    if (!h) throw new Error('Unknown action.');
    if (h.admin && s.r !== 'Admin') throw new Error('Only an Admin can do this.');
    return { ok: true, data: h.run(payload || {}, s, token) };
  } catch (err) {
    return { ok: false, error: err.message, auth: !!err.auth };
  }
}

function session_(token) {
  const raw = token ? CacheService.getScriptCache().get('s_' + token) : null;
  if (!raw) {
    const e = new Error('Your session has ended. Please log in again.');
    e.auth = true;
    throw e;
  }
  const s = JSON.parse(raw);
  // Re-check the user is still active (cheap: small sheet)
  const u = readTable_(SHEET.users).filter(function (x) { return x.Username === s.u; })[0];
  if (!u || u.Active !== 'Yes') {
    const e2 = new Error('This login has been turned off.');
    e2.auth = true;
    throw e2;
  }
  s.r = u.Role;
  return s;
}

function apiBootstrap_(p, s) {
  const members = readTable_(SHEET.members).map(stripRow_);
  let openCases = {};
  if (s.r === 'Admin') {
    readTable_(SHEET.discipline).forEach(function (c) {
      if (c.Status === 'Open' || c.Status === 'Ongoing') openCases[c.MemberID] = (openCases[c.MemberID] || 0) + 1;
    });
  }
  return {
    me: s,
    members: members,
    openCases: openCases,
    settings: {
      ChurchName: getSetting_('ChurchName'),
      MinistryList: ministryList_(),
      NotifyEmail: s.r === 'Admin' ? getSetting_('NotifyEmail') : '',
      lastBackup: getSetting_('LastBackup')
    },
    greetingsToday: (greetingsDigest_(1)[0] || { items: [] }).items,
    greetingsSent: greetingsSent_(),
    messengerLink: getSetting_('MessengerLink'),
    appUrl: ScriptApp.getService().getUrl() || '',
    siteUrl: siteUrl_()
  };
}

function apiSaveMember_(p, s) {
  const rec = saveMemberRecord_(p, s);
  refresh201_(rec, s);
  return rec;
}

// Keeps one up-to-date 201 PDF in the member's folder. Runs outside the lock, and never fails a save.
// Disciplinary records are never included: the folder is shared.
function refresh201_(rec, s) {
  try {
    writeMember201_(rec, memberPdf_(rec, [], false, rec.PhotoId ? apiGetPhoto_({ id: rec.PhotoId }) : '', s));
  } catch (e) {
    logAction_(s.u, '201 PDF not updated', rec.MemberID, e.message);
  }
}

// New copy first, then the old ones go: a failure leaves the previous PDF in place.
function writeMember201_(rec, pdf) {
  const folder = memberFolder_(rec);
  const file = folder.createFile(pdf);
  const files = folder.getFiles();
  while (files.hasNext()) {
    const f = files.next();
    const name = f.getName();
    if (f.getId() !== file.getId() && name.indexOf('201 - ') === 0 && name.indexOf('(' + rec.MemberID + ').pdf') > 0) f.setTrashed(true);
  }
  return file;
}

function installDaily201Check() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'daily201Job') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('daily201Job').timeBased().everyDays(1).atHour(3).create();
  SpreadsheetApp.getUi().alert('Daily check is on. Around 3 AM, any member with no 201 PDF in their folder gets a new one.');
}

// Recreates missing 201 PDFs. Stops before the 6 minute limit; the next run does the rest.
function daily201Job() {
  const start = Date.now();
  const members = readTable_(SHEET.members);
  for (let i = 0; i < members.length && Date.now() - start < 270000; i++) {
    const m = members[i];
    if (!m.MemberID) continue;
    try {
      if (!has201_(m)) refresh201_(m, { u: '(automatic)' });
    } catch (e) {
      logAction_('(automatic)', '201 PDF check failed', m.MemberID, e.message);
    }
  }
}

function has201_(rec) {
  const files = memberFolder_(rec).getFiles();
  while (files.hasNext()) {
    const f = files.next();
    const name = f.getName();
    if (!f.isTrashed() && name.indexOf('201 - ') === 0 && name.indexOf('(' + rec.MemberID + ').pdf') > 0) return true;
  }
  return false;
}

function saveMemberRecord_(p, s) {
  const m = p.member || {};
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_(SHEET.members);
    addMissingColumns_(sh, MEMBER_COLS);
    const cols = headers_(sh);
    let row = m.MemberID ? findRow_(sh, cols, 'MemberID', m.MemberID) : 0;
    const before = row ? rowObj_(sh, cols, row) : {};
    const rec = Object.assign({}, before);

    FIELDS.forEach(function (f) {
      if (m[f.k] === undefined) return;
      rec[f.k] = clip_(m[f.k], f.t === 'textarea' || f.t === 'multi' ? 4000 : 300);
    });
    if (m.Status && STATUSES.indexOf(m.Status) >= 0) rec.Status = m.Status;
    if (m.ConsentGiven === 'Yes' && before.ConsentGiven !== 'Yes') {
      rec.ConsentGiven = 'Yes';
      rec.ConsentDate = now_() + ' (paper form, recorded by ' + s.u + ')';
    }
    // membership date on becoming a Member; never for new records (old members being encoded), never overwritten
    if (row && rec.Status === 'Member' && before.Status !== 'Member' && !rec.MembershipDate) {
      rec.MembershipDate = now_().slice(0, 10);
    }
    // record when they left, unless staff typed a date
    if (rec.Status === 'Left the church' && before.Status !== rec.Status && (rec.DateLeft || '') === (before.DateLeft || '')) {
      rec.DateLeft = now_().slice(0, 10);
    }
    if (!rec.LastName || !rec.FirstName) throw new Error('First and last name are required.');

    rec.UpdatedAt = now_();
    if (!row) {
      rec.MemberID = nextMemberId_();
      rec.Source = 'Entered by staff';
      rec.SubmittedAt = rec.UpdatedAt;
      rec.Status = rec.Status || 'Member';
    }
    if (p.photo) {
      rec.PhotoId = savePhoto_(rec, p.photo, before.PhotoId);
    } else if (p.removePhoto && before.PhotoId) {
      trashFile_(before.PhotoId);
      rec.PhotoId = '';
    }

    if (row) {
      writeRow_(sh, cols, row, rec);
      const changed = FIELDS.concat([{ k: 'Status', l: 'Status' }]).filter(function (f) {
        return (before[f.k] || '') !== (rec[f.k] || '');
      }).map(function (f) { return f.l; });
      if (p.photo) changed.push('Photo');
      if (p.removePhoto) changed.push('Photo removed');
      logAction_(s.u, 'Updated member', rec.MemberID, changed.length ? 'Changed: ' + changed.join(', ') : 'No changes');
    } else {
      appendObj_(SHEET.members, MEMBER_COLS, rec);
      logAction_(s.u, 'Added member', rec.MemberID, rec.FirstName + ' ' + rec.LastName);
    }
    return stripRow_(rec);
  } finally {
    lock.releaseLock();
  }
}

function apiDeleteMember_(p, s) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_(SHEET.members);
    const cols = headers_(sh);
    const row = findRow_(sh, cols, 'MemberID', p.memberId);
    if (!row) throw new Error('Member not found.');
    const m = rowObj_(sh, cols, row);
    if (m.PhotoId) trashFile_(m.PhotoId);
    try {
      memberFolder_(m).setTrashed(true); // ID copies must not outlive the record
    } catch (e) {
      logAction_(s.u, 'Member folder not removed', p.memberId, e.message);
    }
    sh.deleteRow(row);

    const dsh = sheet_(SHEET.discipline);
    const dcols = headers_(dsh);
    const idx = dcols.indexOf('MemberID');
    const vals = dsh.getDataRange().getValues();
    for (let r = vals.length - 1; r >= 1; r--) {
      if (String(vals[r][idx]) === p.memberId) dsh.deleteRow(r + 1);
    }
    logAction_(s.u, 'Deleted member', p.memberId, m.FirstName + ' ' + m.LastName + ' (record and disciplinary entries removed)');
    return true;
  } finally {
    lock.releaseLock();
  }
}

function apiGetPhoto_(p) {
  if (!p.id) return '';
  try {
    const blob = DriveApp.getFileById(p.id).getBlob();
    return 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
  } catch (e) {
    return '';
  }
}

function apiListCases_(p) {
  return readTable_(SHEET.discipline)
    .filter(function (c) { return c.MemberID === p.memberId; })
    .map(stripRow_)
    .sort(function (a, b) { return a.CaseDate < b.CaseDate ? 1 : -1; });
}

function apiSaveCase_(p, s) {
  const c = p.case || {};
  if (!c.MemberID) throw new Error('Missing member.');
  if (!c.CaseDate || !c.Concern) throw new Error('Case date and the concern are required.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_(SHEET.discipline);
    const cols = headers_(sh);
    let row = c.CaseID ? findRow_(sh, cols, 'CaseID', c.CaseID) : 0;
    const before = row ? rowObj_(sh, cols, row) : {};
    const rec = Object.assign({}, before);
    ['CaseDate', 'HandledBy', 'Concern', 'Action', 'ActionStart', 'ActionEnd', 'Status', 'RestorationDate', 'RestorationNotes', 'SignedOffBy']
      .forEach(function (k) { if (c[k] !== undefined) rec[k] = clip_(c[k], 4000); });
    if (CASE_STATUSES.indexOf(rec.Status) < 0) rec.Status = 'Open';
    rec.MemberID = before.MemberID || c.MemberID;
    rec.UpdatedAt = now_();
    if (!row) {
      rec.CaseID = 'DC-' + Utilities.formatDate(new Date(), tz_(), 'yyyyMMdd-HHmmss');
      rec.CreatedAt = rec.UpdatedAt;
      rec.CreatedBy = s.u;
      appendObj_(SHEET.discipline, CASE_COLS, rec);
      logAction_(s.u, 'Added disciplinary case', rec.MemberID, rec.CaseID + ' (' + rec.Status + ')');
    } else {
      writeRow_(sh, cols, row, rec);
      logAction_(s.u, 'Updated disciplinary case', rec.MemberID, rec.CaseID + ' (' + rec.Status + ')');
    }
    return stripRow_(rec);
  } finally {
    lock.releaseLock();
  }
}

function apiDeleteCase_(p, s) {
  const sh = sheet_(SHEET.discipline);
  const cols = headers_(sh);
  const row = findRow_(sh, cols, 'CaseID', p.caseId);
  if (!row) throw new Error('Case not found.');
  const c = rowObj_(sh, cols, row);
  sh.deleteRow(row);
  logAction_(s.u, 'Deleted disciplinary case', c.MemberID, c.CaseID);
  return true;
}

// Looks only: opening a profile must not create folders.
function apiMemberFolder_(p) {
  if (!/^CM-\d{4}-\d{4,}$/.test(String(p.memberId))) return '';
  const found = DriveApp.getFolderById(getSetting_('MemberFoldersId') || MEMBER_FOLDERS_ID)
    .searchFolders('title contains "' + p.memberId + '" and trashed = false');
  return found.hasNext() ? found.next().getUrl() : '';
}

function apiAddId_(p, s) {
  const rec = addIdRecord_(p, s);
  refresh201_(rec, s);
  return rec;
}

function addIdRecord_(p, s) {
  const type = ID_TYPES.indexOf(p.type) >= 0 ? p.type : 'Other government ID';
  const image = parseImage_(p.photo);
  const number = clip_(p.number, 60).replace(/\n/g, ' ');
  return withLock_(function () {
    const sh = sheet_(SHEET.members);
    addMissingColumns_(sh, MEMBER_COLS);
    const cols = headers_(sh);
    const row = findRow_(sh, cols, 'MemberID', p.memberId);
    if (!row) throw new Error('Member not found.');
    const rec = rowObj_(sh, cols, row);
    // save the photo first: a number must not be listed for a photo that failed to upload
    memberFolder_(rec).createFile(image.blob.setName(type + '.' + image.ext));
    rec.GovIDs = (rec.GovIDs ? rec.GovIDs + '\n' : '') + type + ', ' + number;
    rec.UpdatedAt = now_();
    writeRow_(sh, cols, row, rec);
    logAction_(s.u, 'Added ID', rec.MemberID, type);
    return stripRow_(rec);
  });
}

function apiExportPdf_(p, s) {
  const m = readTable_(SHEET.members).filter(function (x) { return x.MemberID === p.memberId; })[0];
  if (!m) throw new Error('Member not found.');
  const includeCases = !!p.includeDiscipline && s.r === 'Admin';
  const cases = includeCases ? apiListCases_({ memberId: m.MemberID }) : [];
  const photo = m.PhotoId ? apiGetPhoto_({ id: m.PhotoId }) : '';
  const pdf = memberPdf_(m, cases, includeCases, photo, s);
  const name = pdf.getName();
  let url = '';
  try {
    // disciplinary records stay out of the shared member folders
    url = (includeCases ? DriveApp.getFolderById(getSetting_('PdfFolderId')).createFile(pdf) : writeMember201_(m, pdf)).getUrl();
  } catch (e) { /* still return the file */ }
  logAction_(s.u, 'Exported 201 PDF', m.MemberID, includeCases ? 'With disciplinary records' : 'Without disciplinary records');
  return { name: name, base64: Utilities.base64Encode(pdf.getBytes()), url: url };
}

function memberPdf_(m, cases, includeCases, photo, s) {
  return Utilities.newBlob(pdfHtml_(m, cases, includeCases, photo, s), 'text/html', 'file.html')
    .getAs('application/pdf').setName('201 - ' + m.LastName + ', ' + m.FirstName + ' (' + m.MemberID + ').pdf');
}

// Letterhead images live in Drive (a "Letterhead" folder in Church 201 Files or GH 201 Files)
// so the signature is never in the public repo.
function letterhead_() {
  const out = { header: '', footer: '', signature: '' };
  [function () { return getSetting_('RootFolderId'); }, function () { return MEMBER_FOLDERS_ID; }].forEach(function (id) {
    try {
      const found = DriveApp.getFolderById(id()).getFoldersByName('Letterhead');
      if (!found.hasNext()) return;
      const folder = found.next();
      Object.keys(out).forEach(function (k) {
        if (out[k]) return;
        const files = folder.getFilesByName('lh-' + k + '.png');
        if (files.hasNext()) out[k] = 'data:image/png;base64,' + Utilities.base64Encode(files.next().getBlob().getBytes());
      });
    } catch (e) {}
  });
  return out;
}

function pdfValue_(f, m) {
  let v = m[f.k] || '';
  if (f.k === 'SmallGroup') {
    const on = String(v).split(/[;,]/).map(function (x) { return x.trim(); });
    const all = f.opts.concat(on.filter(function (x) { return x && f.opts.indexOf(x) < 0; }));
    return all.map(function (o) { return (on.indexOf(o) >= 0 ? '&#9746; ' : '&#9744; ') + esc_(o); }).join(' &nbsp; ');
  }
  if (f.t === 'date' && v) v = niceDate_(v);
  if (f.k === 'Birthdate' && v) v += ' (age ' + ageOf_(m.Birthdate) + ')';
  if (f.k === 'Children' && v) v = String(v).split('\n').map(function (line) {
    return line.split(',').map(function (x) { return niceDate_(x.trim()); }).join(', ');
  }).join('\n');
  return v ? esc_(v).replace(/\n/g, '<br>') : '&mdash;';
}

// Short fields sit three to a row; long ones take a whole row.
function pdfSection_(sec, m) {
  const rows = [];
  let row = [];
  FIELDS.filter(function (f) { return f.s === sec.id; }).forEach(function (f) {
    const wide = f.t === 'textarea' || f.t === 'multi';
    if (row.length && (wide || row.length === 3)) { rows.push(row); row = []; }
    row.push(f);
    if (wide) { rows.push(row); row = []; }
  });
  if (row.length) rows.push(row);
  return '<h2>' + esc_(sec.label.replace(/:$/, '')) + '</h2>' + rows.map(function (r) {
    const wide = r[0].t === 'textarea' || r[0].t === 'multi';
    let cells = r.map(function (f) {
      const label = f.k === 'SmallGroup' ? 'Generations' : f.l.replace(/ \(one per line.*\)$/, '');
      return '<td width="' + (wide ? '100%' : '33%') + '"><div class="k">' + esc_(label) + '</div>' + pdfValue_(f, m) + '</td>';
    }).join('');
    if (!wide) for (let i = r.length; i < 3; i++) cells += '<td width="33%"></td>';
    return '<table class="f"><tr>' + cells + '</tr></table>';
  }).join('');
}

function pdfHtml_(m, cases, includeCases, photo, s) {
  const e = esc_;
  const church = getSetting_('ChurchName') || 'Church';
  const fullName = [m.FirstName, m.MiddleName, m.LastName, m.Suffix].filter(String).join(' ');
  const lh = letterhead_();
  const brown = '#6b4a12';
  const img = function (src, width) { return src ? '<img src="' + src + '" width="' + width + '">' : ''; };
  const head = (lh.header ? img(lh.header, '100%') : '<div class="church">' + e(church) + '</div>') +
    '<table class="title"><tr><td class="t">Member 201 file</td><td class="tab" width="180">Member ID<div class="id">' + e(m.MemberID) + '</div></td></tr></table>';
  const stat = function (label, value) { return '<td><div class="k">' + label + '</div>' + e(value || '') + '</td>'; };
  let h = '<html><head><style>' +
    'body{font-family:Arial,Helvetica,sans-serif;font-size:9.5pt;color:#1d1b1e;margin:0}' +
    '.church{font-family:Georgia,serif;font-size:15pt;color:' + brown + '}' +
    'table{width:100%;border-collapse:collapse}td{vertical-align:top;padding:0;text-align:left}' +
    '.title{margin:8px 0 0;border-bottom:2px solid ' + brown + '}' +
    '.t{font-family:Georgia,serif;font-size:16pt;color:' + brown + ';vertical-align:bottom;padding-bottom:4px}' +
    '.tab{border:2px solid ' + brown + ';color:' + brown + ';font-size:7.5pt;padding:3px 10px}.id{font-family:Georgia,serif;font-size:13pt}' +
    '.name{font-family:Georgia,serif;font-size:21pt}.meta{color:#6e6669}' +
    '.k{color:#6e6669;font-size:7.5pt}' +
    'h2{font-family:Georgia,serif;font-weight:normal;font-size:11pt;color:' + brown + ';border-bottom:1px solid ' + brown + ';margin:9px 0 0;padding-bottom:2px}' +
    '.f td{padding:3px 8px 3px 0;border-bottom:1px solid #e8e2d8}' +
    '.case{margin-top:8px}.case td{border:1px solid #e8e2d8;padding:4px 6px}td.l{width:34%;color:#6e6669}' +
    '.foot{margin-top:8px;font-size:7.5pt;color:#6e6669;border-top:1px solid #c9bfc3;padding-top:4px}' +
    '.conf{color:#9b1c1c;font-weight:bold}' +
    '</style></head><body>';
  const foot = '<div class="foot"><span class="conf">Confidential.</span> Protected under the Data Privacy Act of 2012 (RA 10173). ' +
    'For authorized church use only. Generated ' + e(now_()) + ' by ' + e(s.n || s.u) + '.</div>' + img(lh.footer, '100%');

  h += head + '<table style="margin-top:10px"><tr><td width="122">' +
    (photo ? '<img src="' + photo + '" width="108" height="128">' :
      '<div style="width:108px;height:128px;line-height:128px;background:#f1ecee;text-align:center;color:#8d8387">No photo</div>') +
    '</td><td><div class="name">' + e(fullName) + '</div>' +
    (m.Nickname ? '<div class="meta">Goes by "' + e(m.Nickname) + '"</div>' : '') +
    '<table class="f" style="margin-top:14px"><tr>' + stat('Status', m.Status) +
    stat('Membership date', niceDate_(m.MembershipDate)) +
    stat('Privacy consent', (m.ConsentGiven || 'Not recorded') + (m.ConsentDate ? ', ' + niceDate_(String(m.ConsentDate).slice(0, 10)) : '')) +
    '</tr></table><div class="k" style="margin-top:4px">Record source: ' + e(m.Source) + ', since ' + e(m.SubmittedAt) + '</div></td></tr></table>';

  const second = ['church', 'ministry', 'office'];
  SECTIONS.forEach(function (sec) { if (second.indexOf(sec.id) < 0) h += pdfSection_(sec, m); });
  h += foot + '<div style="page-break-before:always"></div>' + head;
  SECTIONS.forEach(function (sec) { if (second.indexOf(sec.id) >= 0) h += pdfSection_(sec, m); });

  if (includeCases) {
    h += '<h2>Disciplinary records</h2>';
    if (!cases.length) h += '<table><tr><td>No disciplinary records.</td></tr></table>';
    cases.forEach(function (c) {
      h += '<table class="case">' +
        row2_('Case', e(c.CaseID) + ' &middot; ' + e(c.Status), true) +
        row2_('Date', niceDate_(c.CaseDate)) +
        row2_('Handled by', c.HandledBy) +
        row2_('Concern', c.Concern) +
        row2_('Action taken', c.Action) +
        row2_('Action period', [niceDate_(c.ActionStart), niceDate_(c.ActionEnd)].filter(String).join(' to ')) +
        row2_('Restoration date', niceDate_(c.RestorationDate)) +
        row2_('Restoration notes', c.RestorationNotes) +
        row2_('Signed off by', c.SignedOffBy) +
        '</table>';
    });
  }
  if (lh.signature) h += '<div style="margin-top:28px">' + img(lh.signature, '270') + '</div>';
  return h + foot + '</body></html>';
}

function row2_(label, value, raw) {
  const v = value ? (raw ? value : esc_(value).replace(/\n/g, '<br>')) : '&mdash;';
  return '<tr><td class="l">' + esc_(label) + '</td><td>' + v + '</td></tr>';
}

function apiBackupNow_(p, s) {
  const res = makeBackup_();
  logAction_(s.u, 'Backup made', '', res.name);
  return res;
}

function makeBackup_() {
  const ss = SpreadsheetApp.openById(ssId_());
  const stamp = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HHmm');
  const name = 'Church 201 Backup ' + stamp;
  const folder = DriveApp.getFolderById(getSetting_('BackupFolderId'));
  const copy = DriveApp.getFileById(ss.getId()).makeCopy(name, folder);

  const xlsxUrl = 'https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export?format=xlsx';
  const resp = UrlFetchApp.fetch(xlsxUrl, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  let b64 = '';
  if (resp.getResponseCode() === 200) {
    const blob = resp.getBlob().setName(name + '.xlsx');
    folder.createFile(blob);
    b64 = Utilities.base64Encode(blob.getBytes());
  }
  setSetting_('LastBackup', now_());
  return { name: name + '.xlsx', base64: b64, copyUrl: copy.getUrl(), folderUrl: folder.getUrl() };
}

function backupFromMenu() {
  const r = makeBackup_();
  logAction_('(sheet owner)', 'Backup made', '', r.name);
  SpreadsheetApp.getUi().alert('Backup saved to Drive:\n' + r.folderUrl);
}

function installWeeklyBackup() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'weeklyBackupJob') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('weeklyBackupJob').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(2).create();
  SpreadsheetApp.getUi().alert('Weekly backup is on. Every Monday around 2 AM a copy is saved to Drive > Church 201 Files > Backups.');
}

function weeklyBackupJob() {
  const r = makeBackup_();
  logAction_('(automatic)', 'Weekly backup made', '', r.name);
}

function apiGetLog_(p, s) {
  let rows = readTable_(SHEET.log).map(stripRow_);
  if (p.memberId) rows = rows.filter(function (r) { return r.MemberID === p.memberId; });
  if (s.r !== 'Admin') rows = rows.filter(function (r) { return r.Action.indexOf('disciplinary') < 0; });
  return rows.reverse().slice(0, p.limit || 300);
}

function apiSaveSettings_(p, s) {
  if (p.ChurchName !== undefined) setSetting_('ChurchName', clip_(p.ChurchName, 120) || 'Our Church');
  if (p.MinistryList !== undefined) setSetting_('MinistryList', (p.MinistryList || []).map(function (x) { return clip_(x, 60); }).filter(String).join('; '));
  if (p.NotifyEmail !== undefined) setSetting_('NotifyEmail', clip_(p.NotifyEmail, 200));
  logAction_(s.u, 'Updated settings', '', '');
  return apiBootstrap_({}, s).settings;
}

function apiListUsers_() {
  return readTable_(SHEET.users).map(function (u) {
    return { Username: u.Username, Name: u.Name, Role: u.Role, Active: u.Active, CreatedAt: u.CreatedAt };
  });
}

function apiSaveUser_(p, s) {
  const username = cleanUsername_(p.Username);
  if (!username) throw new Error('Username must be 3 to 30 letters, numbers, dots or underscores.');
  const users = readTable_(SHEET.users);
  const existing = users.filter(function (x) { return x.Username === username; })[0];
  if (!existing && !p.Password) throw new Error('Set a password for the new login.');
  if (p.Password && String(p.Password).length < 8) throw new Error('Password must be at least 8 characters.');
  const role = p.Role === 'Admin' ? 'Admin' : 'Staff';
  const active = p.Active === false ? false : true;
  if (existing && username === s.u && (role !== 'Admin' || !active)) throw new Error('You cannot remove your own Admin access.');
  upsertUser_(username, clip_(p.Name, 100) || username, role, p.Password || null, active);
  logAction_(s.u, existing ? 'Updated login' : 'Created login', '', username + ' (' + role + (active ? '' : ', turned off') + ')');
  return apiListUsers_();
}

function apiChangePassword_(p, s) {
  const u = readTable_(SHEET.users).filter(function (x) { return x.Username === s.u; })[0];
  if (!u || hashPw_(String(p.current || ''), u.Salt) !== u.Hash) throw new Error('Current password is wrong.');
  if (!p.next || String(p.next).length < 8) throw new Error('New password must be at least 8 characters.');
  upsertUser_(u.Username, u.Name, u.Role, p.next, true);
  logAction_(s.u, 'Changed own password', '', '');
  return true;
}

function apiLogout_(p, s, token) {
  CacheService.getScriptCache().remove('s_' + token);
  return true;
}

/* ------------------------------------------------------------------ */
/* Birthday and wedding anniversary greetings                         */
/* ------------------------------------------------------------------ */

const DEFAULT_BDAY_TPL = '🎉 Happy birthday, {name}! 🎂\nMay the Lord bless you with joy, good health and strength in this new year of your life. We thank God for you! 🙏';
const DEFAULT_ANNIV_TPL = '💍 Happy {years} wedding anniversary, {couple}! 🎊\nMay God continue to bless your marriage with love, faithfulness and joy. ❤️';
const NO_GREET_STATUS = ['Pending review', 'Deceased', 'Transferred', 'Left the church'];

function greetSettings_() {
  return {
    GreetingsOn: getSetting_('GreetingsOn') === 'Yes',
    GreetingsEmail: getSetting_('GreetingsEmail'),
    GreetingsBcc: getSetting_('GreetingsBcc'),
    UseTitles: getSetting_('UseTitles') !== 'No',
    BirthdayTemplate: getSetting_('BirthdayTemplate') || DEFAULT_BDAY_TPL,
    AnniversaryTemplate: getSetting_('AnniversaryTemplate') || DEFAULT_ANNIV_TPL,
    MessengerLink: getSetting_('MessengerLink')
  };
}

function cleanMessengerLink_(v) {
  v = clip_(v, 300);
  if (!v) return '';
  if (!/^https:\/\/((www|web|m)\.)?(messenger\.com|facebook\.com|m\.me)\/\S+$/i.test(v)) {
    throw new Error('The group chat link should start with https://www.messenger.com/t/ (copy it from the address bar while the group chat is open).');
  }
  return v;
}

function greetingsSent_() {
  const v = getSetting_('GreetingsSent');
  if (!v) return null;
  const p = v.split('|');
  const today = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd');
  return p[0] === today ? { by: p[1], at: p[2] } : null;
}

function apiMarkGreetingsSent_(p, s) {
  const now = new Date();
  setSetting_('GreetingsSent', Utilities.formatDate(now, tz_(), 'yyyy-MM-dd') + '|' + (s.n || s.u) + '|' + Utilities.formatDate(now, tz_(), 'h:mm a'));
  logAction_(s.u, 'Opened greetings for Messenger group', '', clip_(p.what, 200));
  return greetingsSent_();
}

function ordinal_(n) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function personName_(m, useTitles) {
  const t = useTitles ? (m.Gender === 'Male' ? 'Bro. ' : m.Gender === 'Female' ? 'Sis. ' : '') : '';
  return t + [m.FirstName, m.LastName, m.Suffix].filter(String).join(' ');
}

// Returns the greetings due on the given date (a Date object, read in the script's time zone).
function greetingsFor_(date, members, gs) {
  const year = Number(Utilities.formatDate(date, tz_(), 'yyyy'));
  const md = Utilities.formatDate(date, tz_(), 'MM-dd');
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const dayOf = function (d) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return '';
    const x = d.slice(5);
    return x === '02-29' && !leap ? '02-28' : x; // Feb 29 people are greeted on Feb 28
  };
  const items = [];
  members.forEach(function (m) {
    if (NO_GREET_STATUS.indexOf(m.Status) >= 0) return;
    if (dayOf(m.Birthdate) === md) {
      const name = personName_(m, gs.UseTitles);
      items.push({
        type: 'Birthday', who: name, memberId: m.MemberID,
        detail: 'Turns ' + (year - Number(m.Birthdate.slice(0, 4))),
        text: gs.BirthdayTemplate.replace(/\{name\}/g, name).replace(/\{first\}/g, m.FirstName)
      });
    }
  });
  const seen = {};
  members.forEach(function (m) {
    if (NO_GREET_STATUS.indexOf(m.Status) >= 0 || m.CivilStatus !== 'Married') return;
    if (dayOf(m.WeddingDate) !== md) return;
    const years = year - Number(m.WeddingDate.slice(0, 4));
    if (years < 1) return;
    // If both spouses are in the system, greet the couple once.
    const key = m.WeddingDate + '|' + String(m.LastName).trim().toLowerCase();
    if (seen[key]) return;
    seen[key] = true;
    const me = personName_(m, gs.UseTitles);
    let couple = me;
    if (m.SpouseName) {
      const st = gs.UseTitles ? (m.Gender === 'Male' ? 'Sis. ' : m.Gender === 'Female' ? 'Bro. ' : '') : '';
      couple = m.Gender === 'Male' ? me + ' & ' + st + m.SpouseName : st + m.SpouseName + ' & ' + me;
    }
    items.push({
      type: 'Wedding anniversary', who: couple, memberId: m.MemberID,
      detail: ordinal_(years) + ' year',
      text: gs.AnniversaryTemplate.replace(/\{couple\}/g, couple).replace(/\{name\}/g, me).replace(/\{years\}/g, ordinal_(years))
    });
  });
  return items;
}

function dayPlus_(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

function greetingsDigest_(days) {
  const members = readTable_(SHEET.members);
  const gs = greetSettings_();
  const out = [];
  for (let i = 0; i < days; i++) {
    const d = dayPlus_(i);
    const items = greetingsFor_(d, members, gs);
    if (items.length) out.push({ date: Utilities.formatDate(d, tz_(), 'yyyy-MM-dd'), items: items });
  }
  return out;
}

function sendGreetingsEmail_(force) {
  const gs = greetSettings_();
  const to = gs.GreetingsEmail || getSetting_('NotifyEmail');
  if (!to) return { sent: false, reason: 'No email address is set for greetings.' };
  const week = greetingsDigest_(7);
  const todayStr = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd');
  const today = week.length && week[0].date === todayStr ? week[0].items : [];
  const isMonday = Utilities.formatDate(new Date(), tz_(), 'u') === '1';
  if (!today.length && !isMonday && !force) return { sent: false, reason: 'No greetings today.' };

  const e = esc_;
  const box = 'background:#f7f2f4;border-left:4px solid #6b1f3a;padding:12px 14px;margin:10px 0;white-space:pre-wrap;font-size:15px';
  let html = '<div style="font-family:Arial,sans-serif;color:#1f1a1d;max-width:600px">';
  let subject;
  if (today.length) {
    const nb = today.filter(function (x) { return x.type === 'Birthday'; }).length;
    const na = today.length - nb;
    subject = 'Greetings for today: ' + [nb ? nb + ' birthday' + (nb > 1 ? 's' : '') : '', na ? na + ' anniversar' + (na > 1 ? 'ies' : 'y') : ''].filter(String).join(', ');
    html += '<h2 style="color:#6b1f3a">Today\'s greetings</h2><p>Copy and paste into the Messenger group:</p>';
    today.forEach(function (g) { html += '<div style="' + box + '">' + e(g.text) + '</div>'; });
  } else {
    subject = 'Birthdays and anniversaries this week';
    html += '<h2 style="color:#6b1f3a">No greetings today</h2>';
  }
  if (isMonday || force) {
    html += '<h3 style="color:#6b1f3a;margin-top:24px">Coming up in the next 7 days</h3>';
    html += week.length ? '<ul>' + week.map(function (d) {
      return '<li><b>' + e(niceDate_(d.date)) + ':</b> ' + d.items.map(function (g) { return e(g.who) + ' (' + e(g.type.toLowerCase()) + ', ' + e(g.detail) + ')'; }).join('; ') + '</li>';
    }).join('') + '</ul>' : '<p>None in the next 7 days.</p>';
  }
  const url = siteUrl_();
  if (url) html += '<p style="font-size:13px;color:#655b60">To post: open the 201 app and tap <b>Send to group chat</b> on the dashboard: ' + e(url) + '</p>';
  html += '</div>';
  const plain = today.map(function (g) { return g.text; }).join('\n\n') || 'No greetings today.';
  MailApp.sendEmail({ to: to, bcc: gs.GreetingsBcc || '', subject: subject, body: plain, htmlBody: html, name: (getSetting_('ChurchName') || 'Church') + ' 201' });
  return { sent: true, to: to, count: today.length };
}

function dailyGreetingsJob() {
  if (getSetting_('GreetingsOn') !== 'Yes') return;
  const r = sendGreetingsEmail_(false);
  if (r.sent) logAction_('(automatic)', 'Greetings email sent', '', r.count + ' greeting(s) to ' + r.to);
}

function setGreetingTrigger_(on) {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'dailyGreetingsJob') ScriptApp.deleteTrigger(t);
  });
  if (on) ScriptApp.newTrigger('dailyGreetingsJob').timeBased().everyDays(1).atHour(7).inTimezone(tz_()).create();
}

function installDailyGreetings() {
  setSetting_('GreetingsOn', 'Yes');
  if (!getSetting_('GreetingsEmail')) setSetting_('GreetingsEmail', getSetting_('NotifyEmail') || Session.getEffectiveUser().getEmail());
  setGreetingTrigger_(true);
  SpreadsheetApp.getUi().alert('Daily greetings are on. Every morning between 7 and 8 AM, birthday and wedding anniversary greetings are emailed to ' + getSetting_('GreetingsEmail') + '. Change the email or wording in the 201 app under Settings.');
}

function apiGreetings_() {
  return { today: (greetingsDigest_(1)[0] || { items: [] }).items, upcoming: greetingsDigest_(30), settings: greetSettings_() };
}

function apiSaveGreetings_(p, s) {
  if (p.GreetingsEmail !== undefined) setSetting_('GreetingsEmail', clip_(p.GreetingsEmail, 200));
  if (p.GreetingsBcc !== undefined) setSetting_('GreetingsBcc', clip_(p.GreetingsBcc, 200));
  if (p.BirthdayTemplate !== undefined) setSetting_('BirthdayTemplate', clip_(p.BirthdayTemplate, 1000) || DEFAULT_BDAY_TPL);
  if (p.AnniversaryTemplate !== undefined) setSetting_('AnniversaryTemplate', clip_(p.AnniversaryTemplate, 1000) || DEFAULT_ANNIV_TPL);
  if (p.UseTitles !== undefined) setSetting_('UseTitles', p.UseTitles ? 'Yes' : 'No');
  if (p.MessengerLink !== undefined) setSetting_('MessengerLink', cleanMessengerLink_(p.MessengerLink));
  if (p.GreetingsOn !== undefined) {
    if (p.GreetingsOn && !getSetting_('GreetingsEmail')) throw new Error('Enter an email address for the daily greetings first.');
    setGreetingTrigger_(!!p.GreetingsOn);
    setSetting_('GreetingsOn', p.GreetingsOn ? 'Yes' : 'No');
  }
  logAction_(s.u, 'Updated greeting settings', '', p.GreetingsOn === undefined ? '' : (p.GreetingsOn ? 'Daily email on' : 'Daily email off'));
  return apiGreetings_();
}

function apiSendGreetingsNow_(p, s) {
  const r = sendGreetingsEmail_(true);
  if (!r.sent) throw new Error(r.reason);
  logAction_(s.u, 'Greetings email sent (test)', '', r.count + ' greeting(s) to ' + r.to);
  return r;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function ssId_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Not set up. Open the Sheet and run Church 201 > Set up the system.');
  return id;
}

function sheet_(name) {
  const sh = SpreadsheetApp.openById(ssId_()).getSheetByName(name);
  if (!sh) throw new Error('Sheet "' + name + '" is missing. Run Church 201 > Set up the system.');
  return sh;
}

function headers_(sh) {
  return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
}

function readTable_(name) {
  let sh;
  try { sh = sheet_(name); } catch (e) { if (name === SHEET.users) return []; throw e; }
  const vals = sh.getDataRange().getValues();
  if (vals.length < 2) return [];
  const h = vals[0].map(String);
  const out = [];
  for (let r = 1; r < vals.length; r++) {
    const row = vals[r];
    if (!row.some(function (c) { return c !== '' && c !== null; })) continue;
    const o = { _row: r + 1 };
    h.forEach(function (k, j) { if (k) o[k] = cellStr_(row[j]); });
    out.push(o);
  }
  return out;
}

function stripRow_(o) {
  const c = Object.assign({}, o);
  delete c._row;
  return c;
}

function rowObj_(sh, cols, row) {
  const v = sh.getRange(row, 1, 1, cols.length).getValues()[0];
  const o = {};
  cols.forEach(function (k, j) { o[k] = cellStr_(v[j]); });
  return o;
}

function findRow_(sh, cols, key, value) {
  if (!value) return 0;
  const idx = cols.indexOf(key);
  if (idx < 0 || sh.getLastRow() < 2) return 0;
  const vals = sh.getRange(2, idx + 1, sh.getLastRow() - 1, 1).getValues();
  for (let i = 0; i < vals.length; i++) if (String(vals[i][0]) === String(value)) return i + 2;
  return 0;
}

function writeRow_(sh, cols, row, obj) {
  sh.getRange(row, 1, 1, cols.length).setValues([cols.map(function (k) { return safeCell_(obj[k]); })]);
}

function appendObj_(name, defaultCols, obj) {
  const sh = sheet_(name);
  const cols = headers_(sh);
  const row = sh.getLastRow() + 1;
  sh.getRange(row, 1, 1, cols.length).setNumberFormat('@');
  writeRow_(sh, cols, row, obj);
}

// Stops text like "=IMPORTXML(...)" being run as a formula. Sheets hides the leading apostrophe.
function safeCell_(v) {
  v = v == null ? '' : String(v);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function cellStr_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, tz_(), 'yyyy-MM-dd');
  return v == null ? '' : String(v);
}

function clip_(v, max) {
  return v == null ? '' : String(v).replace(/\r\n/g, '\n').trim().slice(0, max);
}

function esc_(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function tz_() { return Session.getScriptTimeZone() || 'Asia/Manila'; }
function now_() { return Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm'); }

function niceDate_(v) {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return v || '';
  const p = v.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months[p[1] - 1] + ' ' + p[2] + ', ' + p[0];
}

function ageOf_(v) {
  const p = String(v).split('-').map(Number);
  const t = new Date();
  let a = t.getFullYear() - p[0];
  if (t.getMonth() + 1 < p[1] || (t.getMonth() + 1 === p[1] && t.getDate() < p[2])) a--;
  return a;
}

function getSetting_(key) {
  const sh = SpreadsheetApp.openById(ssIdOrActive_()).getSheetByName(SHEET.settings);
  if (!sh || sh.getLastRow() < 2) return '';
  const vals = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  for (let i = 0; i < vals.length; i++) if (vals[i][0] === key) return String(vals[i][1]);
  return '';
}

function setSetting_(key, value) {
  const sh = SpreadsheetApp.openById(ssIdOrActive_()).getSheetByName(SHEET.settings);
  const last = sh.getLastRow();
  if (last >= 2) {
    const keys = sh.getRange(2, 1, last - 1, 1).getValues();
    for (let i = 0; i < keys.length; i++) {
      if (keys[i][0] === key) { sh.getRange(i + 2, 2).setValue(safeCell_(value)); return; }
    }
  }
  sh.appendRow([key, safeCell_(value)]);
}

function ssIdOrActive_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (id) return id;
  return SpreadsheetApp.getActiveSpreadsheet().getId();
}

function ministryList_() {
  const v = getSetting_('MinistryList');
  return v ? v.split(';').map(function (x) { return x.trim(); }).filter(String) : DEFAULT_MINISTRIES;
}

function nextMemberId_() {
  // Call inside a script lock.
  const n = Number(getSetting_('NextSeq') || 1);
  setSetting_('NextSeq', String(n + 1));
  return 'CM-' + new Date().getFullYear() + '-' + ('0000' + n).slice(-4);
}

function parseImage_(dataUrl) {
  const m = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl));
  if (!m) throw new Error('The photo could not be read. Please try a different picture.');
  if (m[3].length > 2800000) throw new Error('The photo is too large.');
  const ext = m[2] === 'jpeg' ? 'jpg' : m[2];
  return { ext: ext, blob: Utilities.newBlob(Utilities.base64Decode(m[3]), m[1], 'image.' + ext) };
}

function savePhoto_(rec, dataUrl, oldId, folder) {
  const image = parseImage_(dataUrl);
  const file = (folder || memberFolder_(rec)).createFile(image.blob.setName('Profile photo.' + image.ext));
  if (oldId) trashFile_(oldId);
  return file.getId();
}

function trashFile_(id) {
  try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { /* already gone */ }
}

function cleanUsername_(u) {
  u = String(u || '').trim().toLowerCase();
  return /^[a-z0-9._]{3,30}$/.test(u) ? u : '';
}

function hashPw_(pw, salt) {
  let h = salt + '|' + pw;
  for (let i = 0; i < 500; i++) {
    h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt, Utilities.Charset.UTF_8));
  }
  return h;
}

function upsertUser_(username, name, role, password, active) {
  const sh = sheet_(SHEET.users);
  const cols = headers_(sh);
  const row = findRow_(sh, cols, 'Username', username);
  const rec = row ? rowObj_(sh, cols, row) : { Username: username, CreatedAt: now_() };
  rec.Name = name;
  rec.Role = role;
  rec.Active = active ? 'Yes' : 'No';
  if (password) {
    rec.Salt = Utilities.getUuid();
    rec.Hash = hashPw_(String(password), rec.Salt);
  }
  if (row) writeRow_(sh, cols, row, rec);
  else appendObj_(SHEET.users, USER_COLS, rec);
}

function logAction_(user, action, memberId, details) {
  try {
    const sh = sheet_(SHEET.log);
    sh.appendRow([now_(), safeCell_(user), safeCell_(action), safeCell_(memberId), safeCell_(details)]);
  } catch (e) { /* logging must never break the app */ }
}

// Lets the HTML files include each other if needed later.
function include(name) {
  return HtmlService.createHtmlOutputFromFile(name).getContent();
}
