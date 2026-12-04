/**
 * IDCUBE Proposal Builder - activity log for Google Sheets.
 *
 * Creates two tabs automatically:
 *   "Users"    one row per user with running totals
 *              (proposals created / deleted / downloaded / shared)
 *   "Activity" one row per event (time, user, event, proposal ref, customer/SI, detail)
 *
 * Setup / update:  Apps Script > paste this file > Deploy > Manage deployments > (pencil) Edit
 *                  > Version: New version > Deploy.   The Web app URL stays the same.
 */
var SHEET_ID = '1tLj2b2qMeT9uJQnL4v-b8Mfhn8rnMFYwJt_webWmKhI';

var USER_HEAD = ['Email', 'Name', 'User type', 'IDCUBE sales contact', 'First login', 'Last activity',
                 'Proposals created', 'Proposals deleted', 'Proposals downloaded', 'Proposals shared'];
var ACTIVITY_HEAD = ['Time', 'Email', 'Name', 'User type', 'Event', 'Proposal ref', 'Customer / SI', 'Detail'];
// event -> column number (1-based) in the Users tab
var COUNTER_COL = { created: 7, deleted: 8, downloaded: 9, shared: 10 };
var EVENT_LABEL = { newuser: 'New user', created: 'Proposal created', deleted: 'Proposal deleted',
                    downloaded: 'Proposal downloaded', shared: 'Proposal shared' };

function tab_(ss, name, head) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(head);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, head.length).setFontWeight('bold').setBackground('#0b1b3a').setFontColor('#ffffff');
  }
  return sh;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var d = JSON.parse(e.postData.contents);
    var ev = d.event || 'newuser'; // older app versions sent only the login row
    var email = String(d.email || '').toLowerCase();
    var ss = SpreadsheetApp.openById(SHEET_ID);
    var users = tab_(ss, 'Users', USER_HEAD);
    var act = tab_(ss, 'Activity', ACTIVITY_HEAD);

    // find or create the user's row
    var rows = users.getLastRow() > 1 ? users.getRange(2, 1, users.getLastRow() - 1, 1).getValues() : [];
    var r = -1;
    for (var i = 0; i < rows.length; i++) { if (String(rows[i][0]).toLowerCase() === email) { r = i + 2; break; } }
    if (r < 0) {
      users.appendRow([email, d.name, d.org, d.salesEmail, d.time, d.time, 0, 0, 0, 0]);
      r = users.getLastRow();
    } else {
      users.getRange(r, 6).setValue(d.time); // last activity
      if (d.salesEmail) users.getRange(r, 4).setValue(d.salesEmail);
    }
    if (COUNTER_COL[ev]) {
      var c = users.getRange(r, COUNTER_COL[ev]);
      c.setValue((Number(c.getValue()) || 0) + 1);
    }
    act.appendRow([d.time, email, d.name, d.org, EVENT_LABEL[ev] || ev, d.ref || '', d.party || '', d.detail || '']);
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}
