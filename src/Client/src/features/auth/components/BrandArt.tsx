import logo from '@/assets/brand/logo.png'

// مشهد ثلاثي الأبعاد بسيط بأسلوب Fluent: بطاقة زجاجية، كرة لامعة، حلقة، وبطاقات أدوار صغيرة.
// كله SVG. الألوان من متغيرات CSS (--art-*) فيتبدّل مع الوضع الليلي، والنصوص من i18n عبر labels.
export interface BrandArtLabels {
  manager: string
  sales: string
  marketing: string
  employee: string
}

interface ChipProps {
  x: number
  y: number
  text: string
  color: string
}

// بطاقة دور صغيرة: نقطة ملوّنة + نص. العرض تقديري حسب طول النص (آمن للعربي واللاتيني).
function Chip({ x, y, text, color }: ChipProps) {
  const size = 12.5
  const w = text.length * size * 0.62 + 40
  const h = 26
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y={-h / 2 + 3} width={w} height={h} rx={h / 2} fill="#0b3f45" opacity={0.12} />
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={h / 2}
        className="art3d__chip"
      />
      <circle cx={w / 2 - 14} cy={0} r={4} fill={color} />
      <text
        className="art3d__label"
        x={-4}
        y={0.5}
        fontSize={size}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {text}
      </text>
    </g>
  )
}

export function BrandArt({ labels }: { labels: BrandArtLabels }) {
  return (
    <svg
      className="art3d"
      viewBox="0 0 640 520"
      preserveAspectRatio="xMidYMid meet"
      focusable="false"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="art-card" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--art-card-1)' }} />
          <stop offset="1" style={{ stopColor: 'var(--art-card-2)' }} />
        </linearGradient>
        <linearGradient id="art-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="art-sphere" cx="0.32" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#b8f6ee" />
          <stop offset="0.45" stopColor="#35b0a3" />
          <stop offset="1" stopColor="#14625f" />
        </radialGradient>
        <radialGradient id="art-orb" cx="0.32" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#ffe9cf" />
          <stop offset="0.5" stopColor="#f4a259" />
          <stop offset="1" stopColor="#c9762b" />
        </radialGradient>
        <linearGradient id="art-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe0b8" />
          <stop offset="0.5" stopColor="#f4a259" />
          <stop offset="1" stopColor="#c9762b" />
        </linearGradient>
        <linearGradient id="art-bar-accent" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4bc6b9" />
          <stop offset="1" stopColor="#1f8b80" />
        </linearGradient>
        {/* بدون فلاتر blur: الظلال والتوهّج تدرّجات شعاعية، فيبقى التحريك سلساً */}
        <radialGradient id="art-glow-grad" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" style={{ stopColor: 'var(--art-glow-c)', stopOpacity: 'var(--art-glow-o)' }} />
          <stop offset="1" style={{ stopColor: 'var(--art-glow-c)', stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id="art-shadow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#0b3f45" stopOpacity="0.3" />
          <stop offset="1" stopColor="#0b3f45" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="art-spec" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* توهّج خلفي ناعم */}
      <circle cx="320" cy="270" r="250" fill="url(#art-glow-grad)" />

      {/* خطوط ربط رفيعة من البطاقة إلى الأدوار */}
      <g className="art3d__links" fill="none" strokeWidth="1.6" strokeDasharray="2 7" strokeLinecap="round">
        <path d="M320 112 V168" />
        <path d="M455 340 Q500 360 505 392" />
        <path d="M186 262 Q150 262 128 262" />
        <path d="M320 378 V434" />
      </g>

      {/* البطاقة الزجاجية */}
      <g className="art3d__obj art3d__obj--1">
        <ellipse cx="324" cy="404" rx="190" ry="26" fill="url(#art-shadow)" />
        <g transform="rotate(-3 320 270)">
          <g className="art3d__tilt">
          <rect
            x="150"
            y="165"
            width="340"
            height="214"
            rx="28"
            fill="url(#art-card)"
            className="art3d__card"
          />
          <rect x="150" y="165" width="340" height="104" rx="28" fill="url(#art-sheen)" className="art3d__sheen" />
          {/* شريط علوي: نقاط + شعار المنصة */}
          <image href={logo} x="178" y="182" width="96" height="24.6" />
          {/* أسطر هيكلية */}
          <rect x="178" y="232" width="130" height="10" rx="5" className="art3d__skel" />
          <rect x="178" y="252" width="88" height="10" rx="5" className="art3d__skel" opacity="0.6" />
          {/* أعمدة */}
          <rect x="332" y="300" width="22" height="50" rx="8" className="art3d__bar" />
          <rect x="364" y="280" width="22" height="70" rx="8" className="art3d__bar" />
          <rect x="396" y="258" width="22" height="92" rx="8" fill="url(#art-bar-accent)" />
          <rect x="428" y="290" width="22" height="60" rx="8" className="art3d__bar" />
          <rect x="176" y="300" width="110" height="50" rx="14" className="art3d__skel" opacity="0.55" />
          </g>
        </g>
      </g>

      {/* كرة لامعة */}
      <g className="art3d__obj art3d__obj--2">
        <ellipse cx="490" cy="262" rx="70" ry="16" fill="url(#art-shadow)" />
        <circle cx="478" cy="178" r="56" fill="url(#art-sphere)" />
        <ellipse cx="456" cy="152" rx="26" ry="16" fill="url(#art-spec)" transform="rotate(-35 456 152)" />
      </g>

      {/* كرة برتقالية صغيرة */}
      <g className="art3d__obj art3d__obj--3">
        <circle cx="172" cy="138" r="22" fill="url(#art-orb)" />
        <ellipse cx="165" cy="130" rx="7" ry="4" fill="#fff" opacity="0.6" transform="rotate(-35 165 130)" />
      </g>

      {/* حلقة */}
      <g className="art3d__obj art3d__obj--4">
        <ellipse cx="206" cy="402" rx="58" ry="23" fill="none" stroke="url(#art-ring)" strokeWidth="15" />
        <ellipse
          cx="206"
          cy="397"
          rx="50"
          ry="18"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.45"
          strokeWidth="2.5"
          strokeDasharray="60 200"
        />
      </g>

      {/* الأدوار */}
      <g className="art3d__obj art3d__obj--5">
        <Chip x={320} y={92} text={labels.manager} color="#315e68" />
      </g>
      <g className="art3d__obj art3d__obj--6">
        <Chip x={512} y={408} text={labels.sales} color="#35b0a3" />
      </g>
      <g className="art3d__obj art3d__obj--7">
        <Chip x={92} y={262} text={labels.marketing} color="#f4a259" />
      </g>
      <g className="art3d__obj art3d__obj--8">
        <Chip x={320} y={452} text={labels.employee} color="#7cc6e8" />
      </g>
    </svg>
  )
}
