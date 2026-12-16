'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState, useActionState } from 'react'
import type { KtlMarket, KtlProfileDraft, KtlQuestion, KtlReferenceList } from '@/payload-types'
import { saveProfileDraft, submitKTLProfile, type KTLFormState } from '../../actions'

type Answer = { question: number | KtlQuestion; level: number }
type ProductSet = {
  competitorProducts?: (number | KtlReferenceList)[] | null
  axProducts?: (number | KtlReferenceList)[] | null
  cxProducts?: (number | KtlReferenceList)[] | null
  rxProducts?: (number | KtlReferenceList)[] | null
}
const idOf = (value: number | { id: number }) => (typeof value === 'number' ? value : value.id)

export function ProfileQuestionnaire({
  ktlID,
  name,
  domain,
  market,
  questions,
  draft,
  priorAnswers,
  products,
  previousProducts,
  draftOwner,
  readOnly,
}: {
  ktlID: number
  name: string
  domain: string
  market: KtlMarket
  questions: KtlQuestion[]
  draft?: KtlProfileDraft
  priorAnswers: Answer[]
  products: KtlReferenceList[]
  previousProducts?: ProductSet
  draftOwner?: string
  readOnly: boolean
}) {
  const ownerID =
    draft?.editor && typeof draft.editor === 'object' ? draft.editor.id : draft?.editor
  const initial = draft?.answers?.length ? draft.answers : priorAnswers
  const initialValues = Object.fromEntries(
    initial.map((answer) => [idOf(answer.question), answer.level]),
  ) as Record<number, number>
  const [answers, setAnswers] = useState<Record<number, number>>(initialValues)
  const [dirty, setDirty] = useState(false)
  const [notice, setNotice] = useState('')
  const [missingQuestions, setMissingQuestions] = useState<number[]>([])
  const [saveState, saveAction, saving] = useActionState(saveProfileDraft, {} as KTLFormState)
  const [submitState, submitAction, submitting] = useActionState(
    submitKTLProfile,
    {} as KTLFormState,
  )
  const grouped = useMemo(
    () =>
      questions.reduce<Record<string, KtlQuestion[]>>((groups, question) => {
        ;(groups[question.section] ??= []).push(question)
        return groups
      }, {}),
    [questions],
  )
  const answered = questions.filter((question) => answers[question.id] !== undefined).length
  useEffect(() => {
    if (saveState.message) {
      setDirty(false)
      setNotice(saveState.message)
    }
  }, [saveState.message])
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])
  const productKinds = [
    ['competitorProducts', 'Competitor products', 'competitor'],
    ['axProducts', 'Galderma Ax', 'ax'],
    ['cxProducts', 'Galderma Cx', 'cx'],
    ['rxProducts', 'Galderma Rx', 'rx'],
  ] as const
  const productIDs = (field: keyof ProductSet) => {
    const saved = draft?.[field] ?? previousProducts?.[field] ?? []
    return Array.isArray(saved)
      ? saved.map((entry) => (typeof entry === 'number' ? entry : entry.id))
      : []
  }
  return (
    <form
      className="ktl-questionnaire"
      onChange={() => {
        setDirty(true)
        setNotice('')
      }}
      onSubmit={(event) => {
        const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLElement | null
        if (submitter?.dataset.submitProfile !== 'true') return
        const missing = questions.filter((question) => question.required && answers[question.id] === undefined)
        if (missing.length) {
          event.preventDefault()
          setMissingQuestions(missing.map((question) => question.id))
          setTimeout(() => {
            const first = document.querySelector<HTMLInputElement>(`#question-${missing[0].id} input[type="radio"]`)
            first?.focus()
            document.getElementById(`question-${missing[0].id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
          }, 0)
        } else {
          setMissingQuestions([])
        }
      }}
    >
      <input type="hidden" name="ktl" value={ktlID} />
      {draftOwner && (
        <div className="ktl-alert ktl-alert-warning">
          <strong>Profile update in progress</strong>
          <span>
            {draftOwner} is editing this profile. You can review their draft, but only they or an
            administrator can save it.
          </span>
        </div>
      )}
      {!draft && priorAnswers.length > 0 && (
        <div className="ktl-alert ktl-alert-info">
          <strong>Updating a submitted profile</strong>
          <span>
            Your changes remain a draft. The current submitted results stay in use until this
            profile is submitted.
          </span>
        </div>
      )}
      {missingQuestions.length > 0 && <section className="ktl-alert ktl-alert-error ktl-validation-summary" role="alert" aria-labelledby="ktl-validation-title">
        <strong id="ktl-validation-title">Complete the required questions before submitting</strong>
        <span>{missingQuestions.length} required {missingQuestions.length === 1 ? 'answer is' : 'answers are'} missing.</span>
        <ul>{questions.filter((question) => missingQuestions.includes(question.id)).map((question) => <li key={question.id}><a href={`#question-${question.id}`} onClick={(event) => { event.preventDefault(); document.querySelector<HTMLInputElement>(`#question-${question.id} input[type="radio"]`)?.focus(); document.getElementById(`question-${question.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }}>{question.code} · {question.title}</a></li>)}</ul>
      </section>}
      <section className="ktl-progress-card" aria-live="polite">
        <div>
          <strong>Assessment progress</strong>
          <span>
            {answered} of {questions.length} answered
          </span>
        </div>
        <div
          className="ktl-progress-track"
          role="progressbar"
          aria-label="Assessment progress"
          aria-valuemin={0}
          aria-valuemax={questions.length}
          aria-valuenow={answered}
        >
          <span
            style={{ width: `${questions.length ? (answered / questions.length) * 100 : 0}%` }}
          />
        </div>
        <div className="ktl-progress-meta">
          <span>
            {domain.toUpperCase()} · {market.name}
          </span>
          <span>{questions.length - answered} remaining</span>
        </div>
      </section>
      {Object.entries(grouped).map(([section, sectionQuestions], sectionIndex) => (
        <section className="ktl-question-section" key={section}>
          <header>
            <span className="ktl-section-number">{String(sectionIndex + 1).padStart(2, '0')}</span>
            <div>
              <h2>{section}</h2>
              <p>{sectionQuestions.length} questions</p>
            </div>
          </header>
          {sectionQuestions.map((question, index) => {
            const levels = question.answerLevels
            const descriptions = [
              levels.level0,
              levels.level1,
              levels.level2,
              levels.level3,
              levels.level4,
            ]
            return (
              <fieldset
                className="ktl-question"
                key={question.id}
                id={`question-${question.id}`}
                disabled={readOnly}
              >
                <legend>
                  <span className="ktl-question-code">{question.code}</span>
                  <span className="ktl-question-title">
                    {question.title}
                    {question.required && <b aria-label="required">*</b>}
                  </span>
                </legend>
                {question.description && (
                  <p className="ktl-question-description">{question.description}</p>
                )}
                {question.helpText && <p className="ktl-help-text">{question.helpText}</p>}
                <div className="ktl-answer-options">
                  {descriptions.map((description, level) => (
                    <label
                      key={level}
                      className={`ktl-answer-option ${answers[question.id] === level ? 'is-selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name={`question-${question.id}`}
                        value={`${question.id}:${level}`}
                        checked={answers[question.id] === level}
                        aria-required={Boolean(question.required)}
                        aria-describedby={question.required && answers[question.id] === undefined ? `required-${question.id}` : undefined}
                        onChange={() =>
                          { setAnswers((previous) => ({ ...previous, [question.id]: level })); setMissingQuestions((previous) => previous.filter((id) => id !== question.id)) }
                        }
                      />
                      <span className="ktl-answer-level">{level}</span>
                      <span className="ktl-answer-copy">{description}</span>
                    </label>
                  ))}
                </div>
                {answers[question.id] !== undefined && <input type="hidden" name="answer" value={`${question.id}:${answers[question.id]}`} />}
                {question.required && answers[question.id] === undefined && (
                  <span id={`required-${question.id}`} className="ktl-required-note">Required</span>
                )}
              </fieldset>
            )
          })}
        </section>
      ))}
      <section className="ktl-question-section ktl-products-section">
        <header>
          <span className="ktl-section-number">+</span>
          <div>
            <h2>Products in use</h2>
            <p>Optional · not scored</p>
          </div>
        </header>
        <div className="ktl-product-grid">
          {productKinds.map(([field, title, kind]) => {
            const selected = new Set(productIDs(field))
            return (
              <fieldset key={field} disabled={readOnly}>
                <legend>{title}</legend>
                <div className="ktl-product-options">
                  {products
                    .filter((product) => product.kind === kind)
                    .map((product) => (
                      <label key={product.id}>
                        <input
                          type="checkbox"
                          name={field}
                          value={product.id}
                          defaultChecked={selected.has(product.id)}
                        />
                        {product.label}
                      </label>
                    ))}
                  {!products.some((product) => product.kind === kind) && (
                    <span className="ktl-subline">No options configured yet.</span>
                  )}
                </div>
              </fieldset>
            )
          })}
        </div>
      </section>
      {saveState.error && (
        <p role="alert" className="ktl-alert ktl-alert-error">
          {saveState.error}
        </p>
      )}
      {submitState.error && (
        <p role="alert" className="ktl-alert ktl-alert-error">
          {submitState.error}
        </p>
      )}
      {notice && (
        <p role="status" className="ktl-alert ktl-alert-success">
          {notice}
        </p>
      )}
      {!readOnly && (
        <div className="ktl-questionnaire-footer">
          <p>Only the submitted profile is scored and shown in results.</p>
          <div>
            <Link
              className="ktl-button ktl-button-secondary"
              href={`/ktls/${ktlID}`}
              onClick={(event) => {
                if (dirty && !window.confirm('You have unsaved changes. Leave this profile?'))
                  event.preventDefault()
              }}
            >
              Back to profile
            </Link>
            <button
              className="ktl-button ktl-button-secondary"
              formAction={saveAction}
              disabled={saving || submitting}
            >
              {saving ? 'Saving…' : 'Save draft'}
            </button>
            <button
              className="ktl-button ktl-button-primary"
              formAction={submitAction}
              data-submit-profile="true"
              disabled={saving || submitting}
            >
              {submitting ? 'Submitting…' : 'Submit profile'} <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      )}
    </form>
  )
}
