import { useEffect, useState } from 'react'
import { loadAppData } from './lib/dataProvider'
import { calculateProfile, findBreed } from './lib/calculateBreed'
import { clearCurrentResult, readCurrentResult, saveCurrentResult } from './lib/resultStorage'
import { createResultId, makeShareUrl, readResultId } from './lib/resultEncoder'
import { Brand, Button, Icon, LanguageMenu, Move, readLocal, writeLocal } from './components'
import Home from './Home'
import Quiz from './Quiz'
import Result from './Result'
import localContent from './data/content.json'

const LANGUAGE_KEY = 'cattype:language'
const DRAFT_KEY = 'cattype:quiz-draft'
const emptyDraft = { answers: {}, nickname: '' }
const readRoute = () => window.location.hash.slice(1).replace(/^\//, '')
const getLanguage = () => readLocal(LANGUAGE_KEY) === 'ru' ? 'ru' : 'en'

export default function App() {
  const [data, setData] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [route, setRoute] = useState(readRoute)
  const [language, setLanguage] = useState(getLanguage)
  const [result, setResult] = useState(readCurrentResult)
  const [draft, setDraft] = useState(() => readLocal(DRAFT_KEY) || emptyDraft)
  const [quizIndex, setQuizIndex] = useState(null)
  const [copied, setCopied] = useState(false)
  const t = data?.content?.[language] || localContent[language]
  const [page, resultId] = route.split('/')
  const isQuiz = page === 'quiz'
  const isResult = page === 'result' || page === 'my-result'
  const shared = page === 'result'

  useEffect(() => {
    loadAppData().then(setData).catch(() => setLoadError(true))
    const updateRoute = () => setRoute(readRoute())
    window.addEventListener('hashchange', updateRoute)
    if (!readRoute() && readCurrentResult()) window.location.hash = '#/my-result'
    return () => window.removeEventListener('hashchange', updateRoute)
  }, [])

  useEffect(() => {
    document.documentElement.lang = language
    document.title = t.pageTitle
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.metaDescription)
    writeLocal(LANGUAGE_KEY, language)
  }, [language, t])

  useEffect(() => {
    if (!data) return
    const section = document.getElementById(route)
    if (section) section.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [route, data])

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2400)
    return () => clearTimeout(timer)
  }, [copied])

  const questions = data?.questions || []
  const answers = draft.answers || {}
  const firstUnanswered = questions.findIndex(question =>
    !question.answers.some(answer => answer.id === answers[question.id]),
  )
  const index = quizIndex ?? (firstUnanswered < 0 ? questions.length : firstUnanswered)
  const hasDraft = questions.some(question =>
    question.answers.some(answer => answer.id === answers[question.id]),
  )
  const saved = isResult ? (shared ? readResultId(resultId || '') : result) : null
  const matchingBreed = data?.breeds.find(breed => breed.id === saved?.breed?.id)
  const resultBreed = matchingBreed || (saved?.breed?.name ? saved.breed : null)

  function updateDraft(next) {
    setDraft(next)
    writeLocal(DRAFT_KEY, next)
  }

  function answer(answerId) {
    updateDraft({ ...draft, answers: { ...answers, [questions[index].id]: answerId } })
    setQuizIndex(index + 1)
  }

  function finish(event) {
    event.preventDefault()
    const username = String(draft.nickname || '').trim().slice(0, 32)
    if (!username) return
    if (firstUnanswered >= 0) {
      setQuizIndex(firstUnanswered)
      return
    }
    const orderedAnswers = questions.map(question => answers[question.id])
    const dimensions = data.algorithm.dimensions
    const scores = calculateProfile(questions, orderedAnswers, dimensions)
    const { breed, match } = findBreed(scores, data.breeds, dimensions)
    const payload = { username, breed, scores, match, answers: orderedAnswers, completedAt: new Date().toISOString() }
    const completed = { ...payload, resultId: createResultId(payload) }
    saveCurrentResult(completed)
    setResult(completed)
    updateDraft(emptyDraft)
    setQuizIndex(null)
    window.location.hash = '#/my-result'
  }

  function restart() {
    clearCurrentResult()
    setResult(null)
    setQuizIndex(null)
    updateDraft(emptyDraft)
    window.location.hash = '#/quiz'
  }

  async function share(useSystemShare) {
    const url = makeShareUrl(saved.resultId || createResultId(saved))
    if (useSystemShare && navigator.share) {
      try {
        await navigator.share({ title: t.pageTitle, text: t.shareText, url })
        return
      } catch (error) {
        if (error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      window.prompt(t.copyPrompt, url)
    }
  }

  const quizLabel = result ? t.myResult : hasDraft ? t.resume : t.start
  const quizHref = result ? '#/my-result' : '#/quiz'

  return <>
    <header className="topbar">
      <div className="topbar-inner">
        <Brand />
        <nav className="main-nav" aria-label="Cat's Meow">
          <a href="#about">{t.navAbout}</a>
          <a href="#collection">{t.navBreeds}</a>
          <a href="#picks">{t.navPicks}</a>
        </nav>
        <div className="topbar-actions">
          <LanguageMenu language={language} setLanguage={setLanguage} t={t} />
          <Button href={quizHref} variant="header-button">{quizLabel}</Button>
        </div>
      </div>
    </header>
    {!data ? <main className="message-page wrap">
      <Move icon="paw" />
      <p role={loadError ? 'alert' : 'status'}>{loadError ? t.loadError : t.loading}</p>
    </main> : isQuiz ? <Quiz
      t={t} language={language} questions={questions} index={index} answers={answers}
      nickname={draft.nickname || ''} onAnswer={answer}
      onBack={() => setQuizIndex(Math.max(0, index - 1))}
      onNickname={nickname => updateDraft({ ...draft, nickname })} onFinish={finish}
    /> : isResult ? saved && resultBreed ? <Result
      result={saved} breed={resultBreed} language={language} t={t} shared={shared}
      copied={copied} onCopy={() => share(false)} onShare={() => share(true)} onRestart={restart}
    /> : <main className="message-page wrap">
      <Move icon="paw" />
      <h1>{t.missingTitle}</h1>
      <p>{t.missingText}</p>
      <Button href="#/">{t.home}<Icon name="arrow-right" /></Button>
    </main> : <Home data={data} language={language} t={t} quizHref={quizHref} quizLabel={quizLabel}
      heroLabel={result || hasDraft ? quizLabel : t.heroCta} />}
    <footer className="footer">
      <div className="wrap footer-inner"><Brand /><p>{t.footer}</p><a href="#about">{t.navAbout} <Icon name="arrow-up-right-from-square" /></a></div>
    </footer>
  </>
}
