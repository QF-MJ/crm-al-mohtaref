import { useEffect, useRef, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { BrandArt } from './BrandArt'

// اللوحة الجانبية: عنوان المنصة + مشهد ثلاثي الأبعاد بسيط. الشخصيات انتقلت إلى بطاقة الدخول.
export function BrandPanel() {
  const { t } = useTranslation('auth')
  const panelRef = useRef<HTMLElement>(null)
  const artRef = useRef<HTMLDivElement>(null)
  const target = useRef({ x: 0, y: 0 })
  const current = useRef({ x: 0, y: 0 })
  const raf = useRef(0)

  // عمق خفيف مع حركة المؤشر: نقترب من الهدف تدريجياً (lerp) فتكون الحركة انسيابية بلا قفزات،
  // والتحريك عبر transform على طبقة GPU مستقلة. الحلقة تتوقف حين نصل للهدف.
  const tick = () => {
    const art = artRef.current
    if (!art) return
    const c = current.current
    const g = target.current
    c.x += (g.x - c.x) * 0.075
    c.y += (g.y - c.y) * 0.075
    art.style.transform = `translate3d(${(c.x * -14).toFixed(2)}px, ${(c.y * -9).toFixed(2)}px, 0)`
    if (Math.abs(g.x - c.x) > 0.002 || Math.abs(g.y - c.y) > 0.002) {
      raf.current = requestAnimationFrame(tick)
    } else {
      raf.current = 0
    }
  }

  const kick = () => {
    if (!raf.current) raf.current = requestAnimationFrame(tick)
  }

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const handleMove = (event: PointerEvent<HTMLElement>) => {
    const el = panelRef.current
    if (!el || event.pointerType === 'touch') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rect = el.getBoundingClientRect()
    target.current = {
      x: ((event.clientX - rect.left) / rect.width - 0.5) * 2,
      y: ((event.clientY - rect.top) / rect.height - 0.5) * 2,
    }
    kick()
  }

  const handleLeave = () => {
    target.current = { x: 0, y: 0 }
    kick()
  }

  return (
    <aside
      ref={panelRef}
      className="brand-panel"
      aria-label={t('heroAriaLabel')}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <div className="brand-panel__text">
        <span className="brand-panel__pill">{t('employeePortal')}</span>
        <h2 className="brand-panel__title">
          {t('heroTitleLine1')} <span className="brand-panel__accent">{t('heroTitleAccent')}</span>
        </h2>
        <p className="brand-panel__desc">{t('heroDescription')}</p>
      </div>

      <div ref={artRef} className="brand-art" aria-hidden="true">
        <BrandArt
          labels={{
            manager: t('orgManager'),
            sales: t('orgSales'),
            marketing: t('orgMarketing'),
            employee: t('orgEmployee'),
          }}
        />
      </div>
    </aside>
  )
}
