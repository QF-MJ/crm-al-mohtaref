import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, Lock, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

// عناصر من التصميم (Figma: 07 — خدمة العملاء) لا يدعمها الباك بعد:
// جهة التواصل، الطالب، النوع، الأولوية، رقم القضية، تاريخ التسجيل، سجل الإجراءات، التصعيد.
// تظهر مقفلة وواضحة أنها غير متاحة، ولا ترسل أي طلب ولا تعرض بيانات وهمية.

/** شارة صغيرة "غير متاح بعد" مع قفل */
export function LockedBadge({ className }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground',
        className,
      )}
    >
      <Lock aria-hidden="true" className="size-3" />
      {t('issues.locked.badge')}
    </span>
  )
}

/** بطاقة كاملة مقفلة: العنوان والوصف ظاهران، والمحتوى (إن وُجد) معطّل وباهت */
export function LockedSection({
  icon: Icon,
  title,
  description,
  children,
  className,
}: {
  icon: LucideIcon
  title: string
  description: string
  children?: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-dashed border-border bg-card/60 p-5 sm:p-6',
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold text-muted-foreground">
          <Icon aria-hidden="true" className="size-4" />
          {title}
        </h2>
        <LockedBadge />
      </div>
      <p className="mt-2 text-xs leading-6 text-muted-foreground">{description}</p>
      {children && (
        <div aria-hidden="true" inert className="mt-4 select-none opacity-50">
          {children}
        </div>
      )}
    </section>
  )
}

/** حقل فورم مقفل بشكل قائمة منسدلة معطّلة (النوع، الأولوية...) */
export function LockedField({ label, placeholder }: { label: string; placeholder: string }) {
  return (
    <div className="space-y-1.5">
      <span className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        {label}
        <LockedBadge />
      </span>
      <div
        aria-disabled="true"
        className="flex h-9 items-center justify-between rounded-lg border border-dashed border-border bg-muted/40 px-3 text-sm text-muted-foreground"
      >
        <span>{placeholder}</span>
        <ChevronDown aria-hidden="true" className="size-4" />
      </div>
    </div>
  )
}

/** فلتر مقفل بشكل FilterPill معطّل */
export function LockedFilterPill({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      disabled
      title={t('issues.locked.filterHint')}
      className="inline-flex h-9 cursor-not-allowed items-center gap-1.5 rounded-full border border-dashed border-border px-3 text-sm text-muted-foreground"
    >
      <Icon aria-hidden="true" className="size-4" />
      {label}
      <Lock aria-hidden="true" className="size-3" />
    </button>
  )
}

/** عنصر معلومات مقفل داخل قائمة تفاصيل (dl) */
export function LockedDetail({ label }: { label: string }) {
  const { t } = useTranslation()
  return (
    <div className="min-w-0 space-y-1">
      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {label}
        <Lock aria-hidden="true" className="size-3" />
      </dt>
      <dd className="text-sm text-muted-foreground">{t('issues.locked.value')}</dd>
    </div>
  )
}
