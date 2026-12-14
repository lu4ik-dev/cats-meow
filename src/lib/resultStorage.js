import config from '../data/app.config.json'
const STORAGE_KEY = config.storageKey || 'cattype:v1:current-result'

export function saveCurrentResult(result) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(result)); return true }
  catch (error) { console.warn('Не удалось сохранить результат локально', error); return false }
}
export function readCurrentResult() {
  try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) : null }
  catch { return null }
}
export function clearCurrentResult() {
  try { localStorage.removeItem(STORAGE_KEY) } catch { /* The current session can still be reset. */ }
}
