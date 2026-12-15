'use client'

import { Banner, Button } from '@payloadcms/ui'
import { useActionState, useRef, useState, startTransition } from 'react'
import { bulkImportSurveys, type BulkImportState } from './actions'

const initialState: BulkImportState = {}

export function BulkSurveyImport() {
  const [state, action, pending] = useActionState(bulkImportSurveys, initialState)
  const selectedFile = useRef<File | null>(null)
  const [fileName, setFileName] = useState('')

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
    if (submitter?.name) data.set(submitter.name, submitter.value)
    const formFile = data.get('file')
    if (!(formFile instanceof File) || !formFile.size) {
      if (selectedFile.current) data.set('file', selectedFile.current)
    } else {
      selectedFile.current = formFile
      setFileName(formFile.name)
    }
    startTransition(() => action(data))
  }

  return (
    <div className="survey-bulk-import">
      <form onSubmit={submit}>
        <div className="survey-bulk-import__guidance">
          <p>One survey per worksheet. Up to 50 surveys, 500 questions per survey, and 5 MB.</p>
          <a href="/manage/surveys/import/template">Download XLSX template</a>
          <p>
            Use the template for the required fields and question format. Separate choice options
            with |.
          </p>
        </div>

        <label className="survey-bulk-import__file-label">
          <span>XLSX workbook</span>
          <input
            type="file"
            name="file"
            accept=".xlsx"
            onChange={(event) => {
              selectedFile.current = event.currentTarget.files?.[0] ?? null
              setFileName(selectedFile.current?.name ?? '')
            }}
            required={!selectedFile.current}
          />
          {fileName ? (
            <span className="survey-bulk-import__filename">Selected: {fileName}</span>
          ) : null}
        </label>

        <div className="survey-bulk-import__actions">
          <Button
            disabled={pending}
            extraButtonProps={{ name: 'mode', value: 'preview' }}
            type="submit"
          >
            {pending ? 'Checking…' : 'Preview and validate'}
          </Button>
          {state.surveys?.length ? (
            <Button
              buttonStyle="primary"
              disabled={pending || Boolean(state.errors?.length)}
              extraButtonProps={{ name: 'mode', value: 'apply' }}
              type="submit"
            >
              Import {state.surveys.length} surveys
            </Button>
          ) : null}
        </div>

        {state.message ? (
          <Banner type={state.errors?.length ? 'error' : 'success'}>{state.message}</Banner>
        ) : null}
        {state.errors?.length ? (
          <Banner type="error">
            <strong>Fix these workbook issues</strong>
            <ul>
              {state.errors.map((error, index) => (
                <li key={`${index}-${error}`}>{error}</li>
              ))}
            </ul>
          </Banner>
        ) : null}
        {state.surveys?.length ? (
          <section aria-label="Survey preview" className="survey-bulk-import__preview">
            <h3>Preview · {state.surveys.length} surveys</h3>
            <div className="survey-bulk-import__survey-list">
              {state.surveys.map((survey, index) => (
                <details key={`${survey.title}-${index}`} className="survey-bulk-import__survey">
                  <summary>
                    <strong>{survey.title}</strong>
                    <span>
                      {survey.status} · {survey.questions.length} questions
                    </span>
                  </summary>
                  <p>{survey.description}</p>
                  <ol>
                    {survey.questions.map((question, questionIndex) => (
                      <li key={`${questionIndex}-${question.prompt}`}>
                        {question.prompt}{' '}
                        <span>
                          ({question.type}
                          {question.required ? ', required' : ''})
                        </span>
                      </li>
                    ))}
                  </ol>
                </details>
              ))}
            </div>
          </section>
        ) : null}
      </form>
    </div>
  )
}
