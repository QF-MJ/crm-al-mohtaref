import type { ImportResult } from '../types'

// Keeps the last import result for this tab so returning from a student profile restores it.
const STORAGE_KEY = 'crm.import.lastResult'

export const RESULTS_VIEW_PARAM = 'view'
export const RESULTS_VIEW_VALUE = 'results'

export interface StoredImportResult {
  result: ImportResult
  campaignId: string
  campaignName: string
}

export function saveImportResult(value: StoredImportResult) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch {
    // Storage can be full or blocked; the result still shows for this visit.
  }
}

export function loadImportResult(): StoredImportResult | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredImportResult
    return parsed?.result && Array.isArray(parsed.result.sheets) ? parsed : null
  } catch {
    return null
  }
}

export function clearImportResult() {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage errors.
  }
}
