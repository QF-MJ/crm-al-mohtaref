interface SpeechBubbleProps {
  text: string
}

export function SpeechBubble({ text }: SpeechBubbleProps) {
  return (
    <div className="speech-bubble">
      <p className="speech-bubble__text">{text}</p>
      <span className="speech-bubble__tail" aria-hidden="true" />
    </div>
  )
}
