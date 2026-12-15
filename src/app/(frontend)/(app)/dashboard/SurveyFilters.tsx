'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import type { Survey } from '@/payload-types'

type SurveyFiltersProps = {
  surveys: Survey[]
  completedSurveyIDs: number[]
}

const PAGE_SIZE = 10

export function SurveyFilters({ surveys, completedSurveyIDs }: SurveyFiltersProps) {
  const [search, setSearch] = useState('')
  const [responseFilter, setResponseFilter] = useState<'all' | 'not-started' | 'completed'>('all')
  const [sort, setSort] = useState<'closing' | 'title'>('closing')
  const [page, setPage] = useState(1)
  const completed = useMemo(() => new Set(completedSurveyIDs), [completedSurveyIDs])
  const filteredSurveys = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    return surveys
      .filter((survey) => {
        const matchesSearch =
          !query ||
          survey.title.toLocaleLowerCase().includes(query) ||
          survey.description?.toLocaleLowerCase().includes(query)
        const hasCompleted = completed.has(survey.id)
        return (
          matchesSearch &&
          (responseFilter === 'all' ||
            (responseFilter === 'completed' && hasCompleted) ||
            (responseFilter === 'not-started' && !hasCompleted))
        )
      })
      .sort((a, b) =>
        sort === 'title'
          ? a.title.localeCompare(b.title)
          : new Date(a.endsAt).getTime() - new Date(b.endsAt).getTime(),
      )
  }, [completed, responseFilter, search, sort, surveys])
  const pageCount = Math.ceil(filteredSurveys.length / PAGE_SIZE)
  const currentPage = Math.min(page, Math.max(pageCount, 1))
  const pageSurveys = filteredSurveys.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  return (
    <section aria-labelledby="available-surveys-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="available-surveys-heading" className="text-2xl font-semibold">
            Available surveys
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {filteredSurveys.length} of {surveys.length} surveys
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-[minmax(14rem,1fr)_12rem_12rem]">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Search surveys</span>
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            placeholder="Search by title or description"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Response</span>
          <select
            value={responseFilter}
            onChange={(event) => {
              setResponseFilter(event.target.value as typeof responseFilter)
              setPage(1)
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
          >
            <option value="all">All surveys</option>
            <option value="not-started">Not completed</option>
            <option value="completed">Completed</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Sort by</span>
          <select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as typeof sort)
              setPage(1)
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
          >
            <option value="closing">Closing soon</option>
            <option value="title">Title A–Z</option>
          </select>
        </label>
      </div>

      {filteredSurveys.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
          {surveys.length === 0
            ? 'There are no open surveys right now.'
            : 'No surveys match these filters. Try another search or response status.'}
        </p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {pageSurveys.map((survey) => {
            const hasCompleted = completed.has(survey.id)
            return (
              <li key={survey.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">{survey.title}</h3>
                    {survey.description && (
                      <p className="mt-1.5 text-slate-600">{survey.description}</p>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      hasCompleted ? 'bg-emerald-50 text-emerald-800' : 'bg-teal-50 text-teal-800'
                    }`}
                  >
                    {hasCompleted ? 'Completed' : 'Not completed'}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-500">
                  {survey.questions?.length ?? 0} questions · closes{' '}
                  {new Date(survey.endsAt).toLocaleDateString()}
                </p>
                <Link
                  href={`/surveys/${survey.id}`}
                  className="mt-3 inline-flex rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white hover:bg-teal-950"
                >
                  {hasCompleted ? 'Submit another response' : 'Take survey'}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      {pageCount > 1 && (
        <nav
          aria-label="Survey pages"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4"
        >
          <p className="text-sm text-slate-600">
            Showing {(currentPage - 1) * PAGE_SIZE + 1}–
            {Math.min(currentPage * PAGE_SIZE, filteredSurveys.length)} of {filteredSurveys.length}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={currentPage === 1}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <span aria-current="page" className="px-2 text-sm font-medium text-slate-700">
              Page {currentPage} of {pageCount}
            </span>
            <button
              type="button"
              onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
              disabled={currentPage === pageCount}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </nav>
      )}
    </section>
  )
}
