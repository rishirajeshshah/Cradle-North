/**
 * Cradle North sign-up list: receives the form in assets/gate.js and adds a row to a Google Sheet.
 * Setup (about 5 minutes, use a Google account just for Cradle North if you can):
 * 1. Create a Google Sheet named "Cradle North sign-ups".
 * 2. Extensions > Apps Script. Replace the code with this file. Save.
 * 3. Deploy > New deployment > type "Web app". Execute as: Me. Who has access: Anyone.
 * 4. Copy the web app URL (ends in /exec) into ENDPOINT at the top of assets/gate.js.
 * The sheet stays private: "Anyone" only lets the form add rows, not read them.
 */
const SHEET_NAME = 'Sign-ups';
const NOTIFY_EMAIL = ''; // optional: an address to get a note for each new sign-up

// Opening the /exec URL in a browser runs this, so you can check the deployment works.
function doGet() {
  return ContentService.createTextOutput('Cradle North sign-up form is connected. You can close this tab.');
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.website) return json_({ ok: true }); // spam honeypot
    const email = String(d.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json_({ ok: false });
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) throw new Error('Open this script from the sheet: Extensions > Apps Script.');
    const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) {
      sh.appendRow(['Timestamp', 'Email', 'First name', 'Baby month', 'City', 'Email consent', 'Consent wording',
                    'Tool', 'Page', 'Referrer', 'UTM source', 'UTM medium', 'UTM campaign']);
      sh.setFrozenRows(1);
    }
    // Trim and neutralise spreadsheet formulas in user input.
    const c = v => String(v || '').slice(0, 300).replace(/^[=+\-@]/, "'$&");
    sh.appendRow([new Date(), c(email), c(d.name), c(d.baby_month), c(d.city), d.consent ? 'Yes' : 'No', c(d.consent_text),
                  c(d.tool), c(d.page), c(d.referrer), c(d.utm_source), c(d.utm_medium), c(d.utm_campaign)]);
    if (NOTIFY_EMAIL) MailApp.sendEmail(NOTIFY_EMAIL, 'New Cradle North sign-up', c(email) + ' · ' + c(d.city) + ' · ' + c(d.tool));
    return json_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
