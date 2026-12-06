import type { ImportErrorRow, ImportFieldKey, ImportMapping } from './types'

export interface SystemField {
  key: ImportFieldKey
  required: boolean
}

// ترتيب الحقول كما في تصميم الشاشة
export const IMPORT_FIELDS: SystemField[] = [
  { key: 'fullName', required: false },
  { key: 'phone', required: true },
  { key: 'interest', required: true },
  { key: 'students', required: false },
  { key: 'notes', required: false },
]

export const EMPTY_MAPPING: ImportMapping = {
  fullName: '',
  phone: '',
  interest: '',
  students: '',
  notes: '',
}

export const MAX_FILE_SIZE = 10 * 1024 * 1024
export const ACCEPTED_FILE_EXTENSIONS = ['.csv', '.xlsx', '.xls']

export function fileExtension(name: string): string {
  const index = name.lastIndexOf('.')
  return index >= 0 ? name.slice(index).toLocaleLowerCase() : ''
}

export function isAcceptedFile(file: File): boolean {
  return ACCEPTED_FILE_EXTENSIONS.includes(fileExtension(file.name))
}

export function isGoogleSheetUrl(value: string): boolean {
  try {
    const url = new URL(value.trim())
    const isGoogleHost =
      url.hostname === 'docs.google.com' || url.hostname === 'spreadsheets.google.com'
    return url.protocol === 'https:' && isGoogleHost && url.pathname.includes('/spreadsheets/')
  } catch {
    return false
  }
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB'
  const units = ['B', 'KB', 'MB', 'GB']
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / 1024 ** exponent
  const formatted = exponent === 0 ? String(bytes) : value.toFixed(value >= 10 ? 0 : 1)
  return `${formatted} ${units[exponent]}`
}

// ملف CSV بترميز UTF-8 مع BOM حتى تظهر العربية بشكل صحيح في Excel
export function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const escape = (value: string | number) => {
    const text = String(value ?? '')
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  const content = rows.map((row) => row.map(escape).join(',')).join('\r\n')
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8;' })
  const href = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = href
  link.download = filename
  link.click()
  URL.revokeObjectURL(href)
}

// قالب الملف المطلوب: نفس أعمدة النظام بالترتيب الصحيح
export function downloadImportTemplate() {
  downloadCsv('نموذج-استيراد-العملاء.csv', [
    ['الاسم الكامل', 'رقم الهاتف', 'المادة المهتم بها', 'أسماء الأطفال', 'ملاحظات'],
    ['رنا الحمصي', '0912345678', 'برمجة', 'سلمى', 'يفضّل مساءً'],
  ])
}

// عند وجود صفوف مرفوضة يتيح النظام تنزيلها لتصحيحها وإعادة رفعها
export function downloadErrorRows(errors: ImportErrorRow[]) {
  downloadCsv('الصفوف-الخاطئة.csv', [
    ['الصف', 'المشكلة'],
    ...errors.map((error) => [error.row, error.issue]),
  ])
}
