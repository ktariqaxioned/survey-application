'use client'

import { useActionState, useState } from 'react'
import { importQuestions, type ImportState } from './actions'

const initialState: ImportState = {}

export function QuestionImport({ surveyID }: { surveyID: number }) {
  const [mode, setMode] = useState<'preview' | 'append' | 'replace'>('preview')
  const [state, action, pending] = useActionState(importQuestions, initialState)
  return (
    <section className="mt-10 rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="text-xl font-semibold">Import questions</h2>
      <p className="mt-2 text-sm text-slate-600">
        CSV or XLSX columns: prompt, type, required, options. Separate choice options with |.
      </p>
      <p className="mt-1 text-sm text-slate-500">Example: Favorite color, select, true, Red|Blue</p>
      <form action={action} className="mt-5 space-y-4">
        <input type="hidden" name="surveyID" value={surveyID} />
        <label className="block text-sm font-medium">
          Question file
          <input
            className="mt-2 block w-full text-sm"
            type="file"
            name="file"
            accept=".csv,.xlsx"
            required
          />
        </label>
        <label className="block text-sm font-medium">
          Import mode
          <select
            className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-2"
            name="mode"
            value={mode}
            onChange={(e) => setMode(e.target.value as typeof mode)}
          >
            <option value="preview">Preview only</option>
            <option value="append">Append</option>
            <option value="replace">Replace all questions</option>
          </select>
        </label>
        {state.errors?.length ? (
          <div role="alert" className="rounded-lg bg-red-50 p-4 text-red-900">
            <p className="font-semibold">Import issues</p>
            <ul className="mt-2 list-inside list-disc">
              {state.errors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {state.message && (
          <p role="status" className="rounded-lg bg-teal-50 p-4 text-teal-900">
            {state.message}
          </p>
        )}
        {state.rows?.length ? (
          <div className="max-h-64 overflow-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="p-2">Prompt</th>
                  <th className="p-2">Type</th>
                  <th className="p-2">Required</th>
                </tr>
              </thead>
              <tbody>
                {state.rows.map((row, index) => (
                  <tr key={index} className="border-t">
                    <td className="p-2">{row.prompt}</td>
                    <td className="p-2">{row.type}</td>
                    <td className="p-2">{row.required ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <button
          disabled={pending}
          className="rounded-lg bg-teal-800 px-4 py-2 font-medium text-white disabled:opacity-60"
        >
          {pending
            ? 'Processing…'
            : mode === 'preview'
              ? 'Preview import'
              : mode === 'append'
                ? 'Apply and append'
                : 'Apply and replace'}
        </button>
      </form>
    </section>
  )
}
