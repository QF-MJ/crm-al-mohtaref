import { useTranslation } from 'react-i18next'
import type { LoginMascotStatus } from '../types'

interface PeekCharactersProps {
  status: LoginMascotStatus
}

/**
 * الشخصيتان تطلّان من خلف بطاقة الدخول: الفتاة من الحافة اليمنى والشاب من اليسرى.
 * مخفيتان افتراضياً خلف سطح البطاقة، وتنزلقان للخارج عند المرور أو التركيز داخل النموذج.
 * كل الحركة في login.css وتحترم prefers-reduced-motion.
 */
export function PeekCharacters({ status }: PeekCharactersProps) {
  const { t } = useTranslation('auth')

  const boyLine = status === 'success' ? t('mascotBoySuccess') : t('mascotBoyLine')
  const girlLine = status === 'error' ? t('mascotGirlError') : t('mascotGirlLine')

  return (
    <div className="login-peek" aria-hidden="true">
      {/* الفتاة: الحافة اليمنى */}
      <div className="peek peek--right">
        <p className="peek__bubble">{girlLine}</p>
        <div className="peek__figure">
          <img
            src="/login/character-right.png"
            alt=""
            width={789}
            height={1020}
            decoding="async"
            draggable={false}
            className="peek__img"
          />
        </div>
      </div>

      {/* الشاب: الحافة اليسرى */}
      <div className="peek peek--left">
        <p className="peek__bubble">{boyLine}</p>
        <div className="peek__figure">
          <img
            src="/login/character-left.png"
            alt=""
            width={366}
            height={477}
            decoding="async"
            draggable={false}
            className="peek__img"
          />
        </div>
      </div>
    </div>
  )
}
