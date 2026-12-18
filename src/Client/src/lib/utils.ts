import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Up to two leading letters for avatar placeholders
export function initials(name?: string | null) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '؟'
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
}
