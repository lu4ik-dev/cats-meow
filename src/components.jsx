import { useEffect, useRef } from 'react'

export const asset = path => import.meta.env.BASE_URL + path.replace(/^\/+/, '')
export function breedImage(breed) {
  if (breed.image === '') return undefined
  const path = breed.image || `cats/${breed.id}.webp`
  return /^https?:\/\//i.test(path) ? path : asset(path)
}

export function translated(entry, key, language) {
  return (language === 'en' ? entry?.[`${key}En`] : entry?.[key]) || entry?.[key] || entry?.[`${key}En`]
}

export function readLocal(key) {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}

export function writeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* The current session still works. */ }
}

export function Icon({ name }) {
  return <i className={`fa-solid fa-${name}`} aria-hidden="true" />
}

export function Move({ icon }) {
  return <span className="motion-paw" aria-hidden="true"><Icon name={icon} /></span>
}

export function Button({ href, variant = 'button-primary', children, ...props }) {
  const className = `button ${variant}`
  if (href) return <a className={className} href={href} {...props}>{children}</a>
  return <button className={className} type="button" {...props}>{children}</button>
}

export function Brand() {
  return <a href="#/" className="brand">
    <img className="brand-mark" src={asset('logo192.png')} alt="" width="34" height="34" />
    <span>Cat's Meow</span>
  </a>
}

export function Modal({ title, children, onClose, className = '' }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])
  return <dialog ref={dialog} aria-label={title} className={`modal ${className}`}
    onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    {children}
  </dialog>
}

export function LanguageMenu({ language, setLanguage, t }) {
  const dialog = useRef(null)
  return <>
    <button className="button language-button" type="button" aria-haspopup="dialog"
      aria-label={`${t.language} · ${language.toUpperCase()}`} onClick={() => dialog.current.showModal()}>
      <Icon name="globe" /> {language.toUpperCase()} <Icon name="chevron-down" />
    </button>
    <dialog ref={dialog} className="modal language-modal" aria-labelledby="language-title"
      onClick={event => { if (event.target === event.currentTarget) dialog.current.close() }}>
      <div className="language-panel">
        <h2 id="language-title">{t.chooseLanguage}</h2>
        <button type="button" className="icon-button close-button" aria-label={t.close} onClick={() => dialog.current.close()}><Icon name="xmark" /></button>
        {[['ru', 'Русский'], ['en', 'English']].map(([code, label]) => <button key={code} type="button"
          className="language-option" aria-pressed={language === code} lang={code}
          onClick={() => { setLanguage(code); dialog.current.close() }}>
          <Icon name="flag" /> {label} {language === code && <Icon name="check" />}
        </button>)}
      </div>
    </dialog>
  </>
}
