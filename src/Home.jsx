import { useState } from 'react'
import { asset, breedImage, Button, Icon, Modal, Move, translated } from './components'

const PAGE_SIZE = 12
const picks = [
  ['bengal', 'picksBengal'],
  ['ragdoll', 'picksRagdoll'],
  ['russian-blue', 'picksRussianBlue'],
]

export default function Home({ data, language, t, quizHref, quizLabel, heroLabel }) {
  const { breeds, questions, algorithm } = data
  const [query, setQuery] = useState('')
  const [rarity, setRarity] = useState('')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [selected, setSelected] = useState(null)

  const search = query.trim().toLocaleLowerCase(language)
  const filtered = breeds.filter(breed => {
    if (rarity && rarity !== breed.rarity) return false
    const fields = [breed.name, breed.nameEn, breed.personality, breed.personalityEn, ...(breed.tags || []), ...(breed.tagsEn || [])]
    return fields.some(field => field?.toLocaleLowerCase(language).includes(search))
  })
  const stats = [
    ['cat', breeds.length, t.statBreeds],
    ['list-check', questions.length, t.statQuestions],
    ['chart-simple', algorithm.dimensions.length, t.statTraits],
  ]

  return <main>
    <section className="hero wrap">
      <div className="hero-copy">
        <h1>{t.heroTitle}<br /><em>{t.heroAccent}</em></h1>
        <p>{t.heroText}</p>
        <div className="hero-actions">
          <Button href={quizHref}>{heroLabel}<Icon name="arrow-right" /></Button>
          <a className="text-link" href="#collection">{t.browse} <Icon name="arrow-down" /></a>
        </div>
      </div>
      <figure className="hero-art">
        <img src={asset('hero.webp')} width="1200" height="900" alt={t.heroAlt} fetchPriority="high" />
        <span className="sparkle sparkle-top" aria-hidden="true">✦</span>
        <span className="sparkle sparkle-bottom" aria-hidden="true">✧</span>
        <Move icon="paw" />
      </figure>
    </section>
    <section className="stats-strip">
      <dl className="wrap stats">
        {stats.map(([icon, count, label]) => <div key={icon}>
          <span className="stat-icon"><Icon name={icon} /></span><dt>{label}</dt><dd>{count}</dd>
        </div>)}
      </dl>
    </section>
    <section className="catalog wrap" id="collection">
      <div className="section-heading"><h2>{t.catalogTitle}</h2><p>{t.catalogText}</p></div>
      <div className="catalog-tools">
        <label className="search-field">
          <Icon name="magnifying-glass" />
          <input type="search" value={query} aria-label={t.search} placeholder={t.search}
            onChange={event => { setQuery(event.target.value); setLimit(PAGE_SIZE) }} />
        </label>
        <select value={rarity} aria-label={t.rarityLabel}
          onChange={event => { setRarity(event.target.value); setLimit(PAGE_SIZE) }}>
          <option value="">{t.all}</option>
          {Object.entries(t.rarities).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
        </select>
        <span className="catalog-count" role="status">{t.found.replace('{count}', filtered.length)}</span>
      </div>
      {filtered.length ? <div className="breed-grid">
        {filtered.slice(0, limit).map(breed => <BreedCard key={breed.id} breed={breed} t={t} language={language} onOpen={setSelected} />)}
      </div> : <p className="empty"><Icon name="paw" /> {t.empty}</p>}
      {filtered.length > limit && <div className="catalog-more"><Button variant="button-outline" onClick={() => setLimit(limit + PAGE_SIZE)}>
        {t.showMore} <Icon name="plus" />
      </Button></div>}
    </section>
    <section className="picks-section" id="picks">
      <div className="wrap">
        <div className="section-heading"><h2>{t.picksTitle}</h2><p>{t.picksText}</p></div>
        <div className="picks-grid">{picks.map(([id, title]) => {
          const breed = breeds.find(item => item.id === id)
          return breed && <BreedCard key={id} breed={breed} t={t} language={language} onOpen={setSelected} title={t[title]} />
        })}</div>
      </div>
    </section>
    <section className="about wrap" id="about">
      <div className="section-heading"><h2>{t.aboutTitle}</h2><p>{t.aboutIntro}</p></div>
      <div className="about-grid">
        {[['sliders', 'One'], ['bullseye', 'Two'], ['id-card', 'Three']].map(([icon, key]) => <article key={key}>
          <span className="stat-icon"><Icon name={icon} /></span>
          <h3>{t[`about${key}Title`]}</h3><p>{t[`about${key}`]}</p>
        </article>)}
      </div>
      <div className="closing"><Move icon="paw" /><h2>{t.closingTitle}</h2><Button href={quizHref}>{quizLabel}<Icon name="arrow-right" /></Button></div>
    </section>
    {selected && <BreedDetails breed={selected} t={t} language={language} onClose={() => setSelected(null)} />}
  </main>
}

function BreedCard({ breed, title, language, t, onOpen }) {
  return <button type="button" className="breed-card" onClick={() => onOpen(breed)}>
    <div className="breed-photo"><img src={breedImage(breed)} alt="" loading="lazy" decoding="async" /></div>
    <span className="breed-card-info">
      <span><strong>{title || translated(breed, 'name', language)}</strong>
        <small>{title ? translated(breed, 'name', language) : t.rarities[breed.rarity] || breed.rarity}</small>
      </span>
      <span className="card-arrow"><Icon name="arrow-up-right-from-square" /></span>
    </span>
  </button>
}

function BreedDetails({ breed, t, language, onClose }) {
  const name = translated(breed, 'name', language)
  const tags = translated(breed, 'tags', language) || []
  return <Modal title={name} onClose={onClose} className="breed-modal">
    <article className="breed-detail">
      <button type="button" className="icon-button close-button" aria-label={t.close} onClick={onClose}><Icon name="xmark" /></button>
      <img src={breedImage(breed)} alt={name} />
      <div className="breed-detail-copy">
        <h2>{name}</h2>
        <h3>{t.appearance}</h3><p>{translated(breed, 'description', language)}</p>
        <h3>{t.personality}</h3><p>{translated(breed, 'personality', language)}</p>
        <ul className="tags">{tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
      </div>
    </article>
  </Modal>
}
