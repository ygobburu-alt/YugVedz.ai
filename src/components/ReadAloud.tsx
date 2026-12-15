import { canSpeak, useSpeech } from '../lib/speech'

/** Text with a "Read aloud" button. The sentence being spoken is marked. */
export default function ReadAloud({ sentences, blocks = false }: { sentences: string[]; blocks?: boolean }) {
  const { speak, stop, current, speaking } = useSpeech()
  const parts = sentences.map((t, i) => <span key={i} className={i === current ? 'spoken' : undefined}>{t} </span>)
  return (
    <div className="readaloud">
      {blocks ? parts.map((p, i) => <p key={i}>{p}</p>) : <p>{parts}</p>}
      {canSpeak && (
        <button className="btn quiet small" onClick={() => (speaking ? stop() : speak(sentences))}>
          {speaking ? 'Stop reading' : 'Read aloud'}
        </button>
      )}
    </div>
  )
}
