import { useState } from 'react'

interface MascotProps {
  src: string
  kind: 'boy' | 'girl'
  /** الجملة الظاهرة فوق الشخصية. تتبدّل عند النجاح أو الخطأ */
  line: string
  /** جملة بديلة تظهر عند مرور المؤشر */
  hoverLine: string
  width: number
  height: number
}

// شخصية متحركة بعبارة ترحيبية فوقها. الحركات كلها CSS (login.css) وتحترم prefers-reduced-motion.
export function Mascot({ src, kind, line, hoverLine, width, height }: MascotProps) {
  const [hovered, setHovered] = useState(false)
  const text = hovered ? hoverLine : line

  return (
    <div
      className={`mascot mascot--${kind}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* key يعيد تشغيل حركة ظهور الفقاعة عند تغيّر النص */}
      <p className="mascot__bubble" key={text}>
        {text}
      </p>
      <img
        src={src}
        alt=""
        className="mascot__img"
        width={width}
        height={height}
        decoding="async"
        draggable={false}
      />
      <span className="mascot__ground" aria-hidden="true" />
    </div>
  )
}
