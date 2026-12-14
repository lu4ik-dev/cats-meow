import { breedImage, Button, Icon, translated } from './components'

export default function Result({ result, breed, language, t, shared, copied, onCopy, onShare, onRestart }) {
  const name = translated(breed, 'name', language)
  const match = Number.isFinite(result.match) ? Math.min(100, Math.max(0, result.match)) : null
  const scores = Object.entries(t.dimensions)
    .filter(([key]) => Number.isFinite(result.scores?.[key]))
    .map(([key, label]) => ({ key, label, value: Math.min(100, Math.max(0, result.scores[key])) }))

  return <main className="result wrap">
    <div className="result-main">
      <img className="result-image" src={breedImage(breed)} alt={name} />
      <div className="result-copy">
        <p className="result-label"><Icon name="paw" /> {shared ? t.sharedMatch : t.yourMatch}</p>
        <p className="result-user">{result.username}</p>
        <h1>{name}</h1>
        <p><strong>{translated(breed, 'personality', language)}</strong></p>
        <p>{translated(breed, 'description', language)}</p>
        {match !== null && <div className="match">
          <div><span>{t.match}</span><strong>{match}%</strong></div>
          <meter min="0" max="100" value={match} aria-label={t.match} />
        </div>}
        <div className="result-actions">
          <Button onClick={onShare}><Icon name="share-nodes" /> {t.share}</Button>
          <Button variant="button-outline" onClick={onCopy}><Icon name={copied ? 'check' : 'link'} /> {copied ? t.copied : t.copy}</Button>
          <span className="sr-only" role="status">{copied && t.copied}</span>
        </div>
      </div>
    </div>
    {scores.length > 0 && <section className="profile">
      <h2>{scores.length === Object.keys(t.dimensions).length ? t.profile : t.legacyProfile}</h2>
      {scores.length < Object.keys(t.dimensions).length && <p className="profile-note">{t.legacyNote}</p>}
      <div className="profile-layout">
        {scores.length >= 3 && <Radar scores={scores} label={t.radar} />}
        <dl className="trait-list">{scores.map(({ key, label, value }) =>
          <div key={key}><dt>{label}</dt><dd><meter min="0" max="100" value={value} aria-label={label} /><strong>{value}</strong></dd></div>
        )}</dl>
      </div>
    </section>}
    <div className="result-bottom">
      <Button href="#collection" variant="button-outline">{t.browse}<Icon name="arrow-right" /></Button>
      {shared ? <Button href="#/quiz">{t.start}<Icon name="arrow-right" /></Button>
        : <Button onClick={onRestart}>{t.restart}<Icon name="rotate-right" /></Button>}
    </div>
  </main>
}

const center = 200
const radius = 120
const rings = [25, 50, 75, 100]

function Radar({ scores, label }) {
  const axes = scores.map((score, index) => {
    const angle = index * 2 * Math.PI / scores.length - Math.PI / 2
    const x = Math.cos(angle)
    const y = Math.sin(angle)
    return {
      ...score,
      x,
      point: length => [center + length * x, center + length * y],
    }
  })
  const polygon = getLength => axes.map(axis => axis.point(getLength(axis)).join(',')).join(' ')
  const shape = polygon(axis => radius * axis.value / 100)

  return <svg className="radar" viewBox="-20 40 440 320" role="img" aria-label={label}>
    <polygon className="radar-fill" points={shape} />
    {rings.map(value => <polygon key={value} className="radar-grid"
      points={polygon(() => radius * value / 100)} />)}
    {axes.map(axis => {
      const [x, y] = axis.point(radius)
      return <line key={axis.key} className="radar-grid" x1={center} y1={center} x2={x} y2={y} />
    })}
    <polygon className="radar-shape" points={shape} />
    {rings.map(value => <text className="radar-scale" key={value} x={center + 5} y={center - radius * value / 100 + 11}>{value}</text>)}
    {axes.map(axis => {
      const [x, y] = axis.point(radius * axis.value / 100)
      const [labelX, labelY] = axis.point(radius + 14)
      const anchor = Math.abs(axis.x) < 0.1 ? 'middle' : axis.x > 0 ? 'start' : 'end'
      return <g key={axis.key}>
        <circle className="radar-point" cx={x} cy={y} r="3.5" />
        <text className="radar-axis-label" x={labelX} y={labelY} textAnchor={anchor} dominantBaseline="central">{axis.label}</text>
      </g>
    })}
  </svg>
}
