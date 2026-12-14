import { useEffect, useRef } from 'react'
import { Button, Icon, translated } from './components'

export default function Quiz({ t, language, questions, index, answers, nickname, onAnswer, onBack, onNickname, onFinish }) {
  const question = questions[index]
  const heading = useRef(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [question?.id])

  return <main className="quiz wrap">
    <div className="quiz-heading">
      <p><Icon name="paw" /> {t.quizTitle}</p>
      <span>{Math.min(index + 1, questions.length)} / {questions.length}</span>
    </div>
    <progress max={questions.length} value={index} aria-label={t.progress} />
    {question ? <section className="question-card" key={question.id}>
      <p className="question-category">{translated(question, 'category', language)}</p>
      <h1 ref={heading} tabIndex={-1}>{translated(question, 'text', language)}</h1>
      <div className="answer-list">
        {question.answers.map(answer => {
          const chosen = answers[question.id] === answer.id
          return <button type="button" className={chosen ? 'answer chosen' : 'answer'} key={answer.id}
            onClick={() => onAnswer(answer.id)}>
            {chosen && <span className="sr-only">{t.selectedAnswer}: </span>}
            <span>{translated(answer, 'text', language)}</span><Icon name={chosen ? 'check' : 'arrow-right'} />
          </button>
        })}
      </div>
      <Button variant="button-back" disabled={!index} onClick={onBack}><Icon name="arrow-left" /> {t.back}</Button>
    </section> : <section className="question-card name-card">
      <h1 ref={heading} tabIndex={-1}>{t.nameTitle}</h1>
      <form onSubmit={onFinish}>
        <label htmlFor="nickname">{t.nameLabel}</label>
        <input id="nickname" autoComplete="nickname" maxLength={32} value={nickname}
          onChange={event => onNickname(event.target.value)} placeholder={t.namePlaceholder} required />
        <Button type="submit" disabled={!nickname.trim()}>{t.reveal}<Icon name="arrow-right" /></Button>
      </form>
      <Button variant="button-back" onClick={onBack}><Icon name="arrow-left" /> {t.back}</Button>
    </section>}
  </main>
}
