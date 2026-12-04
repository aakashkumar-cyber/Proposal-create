/**
 * Logs every new user sign-in to a Google Sheet.
 * Setup: create a Google Sheet > Extensions > Apps Script > paste this file > Deploy > New deployment
 *        > type "Web app" > Execute as: Me > Who has access: Anyone > Deploy > copy the Web app URL
 *        into the VITE_SHEET_WEBHOOK secret / .env value.
 */
function doPost(e) {
  var sheet = SpreadsheetApp.openById('1tLj2b2qMeT9uJQnL4v-b8Mfhn8rnMFYwJt_webWmKhI').getSheets()[0];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['Time', 'Email', 'Name', 'User type', 'IDCUBE sales contact', 'Sign-in method']);
    sheet.setFrozenRows(1);
  }
  var d = JSON.parse(e.postData.contents);
  sheet.appendRow([d.time, d.email, d.name, d.org, d.salesEmail, d.provider]);
  return ContentService.createTextOutput('ok');
}
