import type { CampaignStatus } from '../types'

// نفس قواعد UpdateSpreadsheetCommandValidator في الباك:
// رابط https على docs.google.com، ومساره /spreadsheets/(u/رقم/)?d/<معرّف 20 حرفاً أو أكثر>
const SPREADSHEET_PATH = /^\/spreadsheets\/(u\/\d+\/)?d\/[a-zA-Z0-9_-]{20,}(\/|$)/
const SPREADSHEET_ID = /^[a-zA-Z0-9_-]{20,}$/

export const SPREADSHEET_URL_MAX = 2048

export type SpreadsheetUrlError = 'required' | 'tooLong' | 'notGoogle' | 'noId'

export function validateSpreadsheetUrl(value: string): SpreadsheetUrlError | null {
  const url = value.trim()
  if (!url) return 'required'
  if (url.length > SPREADSHEET_URL_MAX) return 'tooLong'
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return 'notGoogle'
  }
  if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== 'docs.google.com') {
    return 'notGoogle'
  }
  return SPREADSHEET_PATH.test(parsed.pathname) ? null : 'noId'
}

/** الباك يرجع المعرّف فقط (CampaignDto.spreadsheetId)، والواجهة تبني الرابط الكامل */
export function spreadsheetUrl(spreadsheetId: string) {
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}`
}

/** معرّف بشكل معرّفات غوغل؛ غيره (مثل بيانات التجربة) لا نبني منه رابطاً */
export function isValidSpreadsheetId(spreadsheetId: string) {
  return SPREADSHEET_ID.test(spreadsheetId)
}

/**
 * UpdateSpreadsheetCommandHandler: الربط فقط إذا كانت الحملة "معتمدة" ولا شيتات مرتبطة بها.
 * بعد الحفظ تصبح "قيد التنفيذ"، فلا يمكن تغيير الرابط إلا إذا أعادها مدير الإدارة إلى "معتمدة".
 */
export function canLinkSpreadsheet(status: CampaignStatus | null, sheetsCount: number) {
  return status === 'Approved' && sheetsCount === 0
}
