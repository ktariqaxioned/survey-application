'use client'

import { useActionState } from 'react'
import { submitSurvey, type SubmissionState } from './actions'
import type { Survey } from '@/payload-types'

const initialState: SubmissionState = {}

export function SurveyForm({ survey }: { survey: Survey }) {
  const [state, action, pending] = useActionState(submitSurvey, initialState)
  if (state.success) {
    return (
      <div role="status" className="rounded-xl border border-teal-200 bg-teal-50 p-6 text-teal-950">
        <h2 className="text-xl font-semibold">Response submitted</h2>
        <p className="mt-2">Thank you for completing {survey.title}.</p>
      </div>
    )
  }

  return (
    <form action={action} className="mt-8 space-y-7">
      <input type="hidden" name="survey" value={survey.id} />
      {survey.questions?.map((question, index) => (
        <fieldset key={question.id} className="rounded-xl border border-slate-200 bg-white p-5">
          <legend className="font-semibold">
            {index + 1}. {question.prompt}
            {question.required && <span aria-label="required"> *</span>}
          </legend>
          <QuestionInput question={question} />
        </fieldset>
      ))}
      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800">
          {state.error}
        </p>
      )}
      <button
        disabled={pending}
        className="rounded-lg bg-teal-800 px-5 py-3 font-medium text-white hover:bg-teal-950 disabled:opacity-60"
      >
        {pending ? 'Submitting…' : 'Submit response'}
      </button>
    </form>
  )
}

function QuestionInput({ question }: { question: NonNullable<Survey['questions']>[number] }) {
  const base =
    'mt-4 block w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:outline-teal-700'
  const name = `question:${question.id}`
  if (question.type === 'text')
    return <input className={base} name={name} required={Boolean(question.required)} />
  if (question.type === 'textarea')
    return <textarea className={base} rows={4} name={name} required={Boolean(question.required)} />
  if (question.type === 'select')
    return (
      <select className={base} name={name} required={Boolean(question.required)} defaultValue="">
        <option value="" disabled>
          Select an option
        </option>
        {question.options?.map((option) => (
          <option key={option.id ?? option.label} value={option.label}>
            {option.label}
          </option>
        ))}
      </select>
    )
  return (
    <div className="mt-4 grid gap-3">
      {question.options?.map((option) => (
        <label key={option.id ?? option.label} className="flex items-center gap-3 font-normal">
          <input type="checkbox" name={name} value={option.label} />
          {option.label}
        </label>
      ))}
      {question.required && (
        <span className="text-sm text-slate-500">Choose at least one option.</span>
      )}
    </div>
  )
}
