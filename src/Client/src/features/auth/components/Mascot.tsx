interface MascotProps {
  kind: 'boy' | 'girl'
  src: string
  width: number
  height: number
  /** العبارة الترحيبية التي تظهر عند خروج الشخصية */
  line: string
}

// شخصية «تتلصّص» من خلف بطاقة الدخول. حالتها (مخفية/ظاهرة) يتحكم بها CSS من .login-stage.
// الصورة خلف البطاقة، والفقاعة فوقها، لذلك هما عنصران منفصلان (translate يصنع stacking context).
export function Mascot({ kind, src, width, height, line }: MascotProps) {
  return (
    <>
      <div className={`peek peek--${kind}`} aria-hidden="true">
        <img src={src} alt="" width={width} height={height} decoding="async" draggable={false} />
      </div>
      <p className={`peek-bubble peek-bubble--${kind}`} aria-hidden="true">
        {line}
      </p>
    </>
  )
}
