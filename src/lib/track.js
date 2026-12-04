import { SHEET_URL } from './firebase'

// Sends one activity event to the Google Sheet (Apps Script web app). Fire-and-forget.
// events: newuser | created | deleted | downloaded | shared
export function track(event, user, extra = {}) {
  if (!SHEET_URL || !user) return
  fetch(SHEET_URL, {
    method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({
      event, time: new Date().toISOString(), email: user.email, name: user.name,
      org: user.org === 'idcube' ? 'IDCUBE' : 'External / SI', salesEmail: user.salesEmail || '', ...extra,
    }),
  }).catch(() => {})
}
