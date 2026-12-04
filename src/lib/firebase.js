import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const e = import.meta.env
const cfg = { apiKey: e.VITE_FB_API_KEY, authDomain: e.VITE_FB_AUTH_DOMAIN, projectId: e.VITE_FB_PROJECT_ID, appId: e.VITE_FB_APP_ID }
export const live = !!cfg.apiKey
const app = live ? initializeApp(cfg) : null
export const auth = live ? getAuth(app) : null
export const fs = live ? getFirestore(app) : null
export const google = live ? new GoogleAuthProvider() : null

const list = v => (v || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
export const masters = { idcube: list(e.VITE_MASTER_IDCUBE), si: list(e.VITE_MASTER_SI) }
export const IDCUBE_DOMAIN = (e.VITE_IDCUBE_DOMAIN || 'idcubesystems.com').toLowerCase()
export const isIdcubeEmail = s => (s || '').trim().toLowerCase().endsWith('@' + IDCUBE_DOMAIN)
// Google Apps Script web-app URL that appends a row to the login Google Sheet (see apps-script/Code.gs)
export const SHEET_URL = e.VITE_SHEET_WEBHOOK || ''
