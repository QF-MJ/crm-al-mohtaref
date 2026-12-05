import { useRef, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { BrandArt } from './BrandArt'
import { Mascot } from './Mascot'

export type BrandPanelStatus = 'idle' | 'success' | 'error'

interface BrandPanelProps {
  status: BrandPanelStatus
}

// اللوحة الجانبية: مشهد ثلاثي الأبعاد خفيف بألوان الهوية + الشخصيتان بعبارات ترحيبية.
// الصبي يرحّب ويقفز عند النجاح، والفتاة تنبّه وتهتز عند الخطأ.
export function BrandPanel({ status }: BrandPanelProps) {
  const { t } = useTranslation('auth')
  const ref = useRef<HTMLElement>(null)
  const frame = useRef(0)

  // تأثير عمق خفيف: الشخصيات والخلفية تميل مع حركة المؤشر (CSS يتجاهله عند تقليل الحركة)
  const handleMove = (event: PointerEvent<HTMLElement>) => {
    const el = ref.current
    if (!el || event.pointerType === 'touch') return
    const { clientX, clientY } = event
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect()
      el.style.setProperty('--mx', String(((clientX - rect.left) / rect.width - 0.5) * 2))
      el.style.setProperty('--my', String(((clientY - rect.top) / rect.height - 0.5) * 2))
    })
  }

  const handleLeave = () => {
    cancelAnimationFrame(frame.current)
    ref.current?.style.setProperty('--mx', '0')
    ref.current?.style.setProperty('--my', '0')
  }

  return (
    <aside
      ref={ref}
      className="brand-panel"
      data-status={status}
      aria-label={t('heroAriaLabel')}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <div className="brand-art" aria-hidden="true">
        <BrandArt />
      </div>

      <div className="brand-panel__text">
        <h2 className="brand-panel__title">
          {t('heroTitleLine1')} <span className="brand-panel__accent">{t('heroTitleAccent')}</span>
        </h2>
        <p className="brand-panel__desc">{t('heroDescription')}</p>
      </div>

      <div className="brand-panel__stage" aria-hidden="true">
        <Mascot
          kind="boy"
          src="/login/character-left.png"
          width={366}
          height={477}
          line={status === 'success' ? t('mascotBoySuccess') : t('mascotBoyLine')}
          hoverLine={t('mascotBoyLineAlt')}
        />
        <Mascot
          kind="girl"
          src="/login/character-right.png"
          width={789}
          height={1020}
          line={status === 'error' ? t('mascotGirlError') : t('mascotGirlLine')}
          hoverLine={t('mascotGirlLineAlt')}
        />
      </div>
    </aside>
  )
}
