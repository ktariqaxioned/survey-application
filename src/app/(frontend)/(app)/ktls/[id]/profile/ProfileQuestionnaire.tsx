'use client'

import Link from 'next/link'
import { ChevronDown, Pencil } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { KtlProfileDraft, KtlQuestion, KtlReferenceList } from '@/payload-types'
import { saveProfileDraft, saveProfilingDate, submitKTLProfile } from '../../actions'
import { roleKeys, suggestedRoles, tierLabel, tierNames } from '@/lib/ktl/display'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { hubButton, hubChip, hubField, hubKicker, hubSelectTrigger } from '@/components/ktl/variants'

type Answer = { question: number | KtlQuestion; level: number }
type ProductSet = {
  competitorProducts?: (number | KtlReferenceList)[] | null
  axProducts?: (number | KtlReferenceList)[] | null
  cxProducts?: (number | KtlReferenceList)[] | null
  rxProducts?: (number | KtlReferenceList)[] | null
}
type ProfileQuestion = KtlQuestion & {
  scoreGroup: 'influence' | 'advocacy' | 'readiness'
  archetype: (typeof roleKeys)[number]
}
type Step = (typeof roleKeys)[number] | 'supp'

const idOf = (value: number | { id: number }) => (typeof value === 'number' ? value : value.id)
const steps: Step[] = [...roleKeys, 'supp']

function DomainChip({ domain, label }: { domain: string; label: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        hubChip(),
        "before:size-[9px] before:shrink-0 before:bg-[#1c2028] before:content-['']",
        domain === 'skin' && 'before:rounded-none before:bg-[#8067e7]',
        domain === 'gain' && 'before:rounded-full',
        domain === 'both' &&
          'before:rounded-full before:bg-[linear-gradient(90deg,#1c2028_50%,#8067e7_50%)]',
      )}
    >
      {label}
    </Badge>
  )
}

export function ProfileQuestionnaire({
  ktl,
  questions,
  draft,
  priorAnswers,
  products,
  previousProducts,
  draftOwner,
  readOnly,
  hasHistory,
  roles,
  actionLabels,
  thresholds,
}: {
  ktl: {
    id: number
    name: string
    specialty: string
    institution: string
    market: string
    domain: string
    tier: string
    dateOfProfiling: string
  }
  questions: ProfileQuestion[]
  draft?: KtlProfileDraft
  priorAnswers: Answer[]
  products: KtlReferenceList[]
  previousProducts?: ProductSet
  draftOwner?: string
  readOnly: boolean
  hasHistory: boolean
  roles: typeof suggestedRoles
  actionLabels: Record<'activate' | 'engage' | 'develop' | 'monitor', string>
  thresholds: { influence: number; advocacy: number }
}) {
  const initial = draft?.answers?.length ? draft.answers : priorAnswers
  const initialValues = Object.fromEntries(
    initial.map((answer) => [idOf(answer.question), answer.level]),
  ) as Record<number, number>
  const [answers, setAnswers] = useState<Record<number, number>>(initialValues)
  const [notAssessed, setNotAssessed] = useState<Record<number, boolean>>({})
  const [evidence, setEvidence] = useState<Record<number, string>>({})
  const [openEvidence, setOpenEvidence] = useState<Record<number, boolean>>({})
  const [step, setStep] = useState<Step>('trainer')
  const [liveOpen, setLiveOpen] = useState(false)
  const [date, setDate] = useState(ktl.dateOfProfiling.slice(0, 10))
  const [dirty, setDirty] = useState(false)
  const [status, setStatus] = useState(draft ? 'Draft saved' : 'Saved automatically')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [missingQuestions, setMissingQuestions] = useState<number[]>([])
  const formRef = useRef<HTMLFormElement>(null)
  const saveTimer = useRef<number>(0)
  const skipStepScroll = useRef(true)

  const grouped = useMemo(() => {
    const groups = Object.fromEntries(roleKeys.map((key) => [key, [] as ProfileQuestion[]])) as Record<
      (typeof roleKeys)[number],
      ProfileQuestion[]
    >
    for (const question of questions) {
      groups[question.archetype]?.push(question)
    }
    return groups
  }, [questions])

  const answered = questions.filter((question) => answers[question.id] !== undefined).length
  const percent = questions.length ? Math.round((answered / questions.length) * 100) : 0
  const domainLabel = ktl.domain === 'both' ? 'GAIN and SKIN' : ktl.domain.toUpperCase()
  const live = useMemo(() => {
    let influence = 0
    let advocacy = 0
    let influenceMax = 0
    const fitting = roleKeys.filter((key) => {
      const group = grouped[key]
      const scored = group.filter((question) => answers[question.id] !== undefined)
      if (!scored.length) return false
      const average =
        scored.reduce((sum, question) => sum + (answers[question.id] ?? 0), 0) / scored.length
      return average >= 2
    }).length
    for (const question of questions) {
      if (question.scoreGroup === 'influence') {
        influenceMax += 4
        influence += answers[question.id] ?? 0
      }
      if (question.scoreGroup === 'advocacy') advocacy += answers[question.id] ?? 0
    }
    const highInfluence = influence >= thresholds.influence
    const highAdvocacy = advocacy >= thresholds.advocacy
    const actionKey: 'activate' | 'engage' | 'develop' | 'monitor' = highInfluence
      ? highAdvocacy
        ? 'activate'
        : 'engage'
      : highAdvocacy
        ? 'develop'
        : 'monitor'
    return {
      influence,
      advocacy,
      influenceMax,
      action: actionLabels[actionKey],
      actionKey,
      fitting,
    }
  }, [actionLabels, answers, grouped, questions, thresholds.advocacy, thresholds.influence])

  const stepIndex = steps.indexOf(step)
  const currentQuestions = step === 'supp' ? [] : grouped[step]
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
  const quadTone = live.actionKey

  const persistDraft = async (form = formRef.current) => {
    if (!form || readOnly) return
    setSaving(true)
    setError('')
    const result = await saveProfileDraft({}, new FormData(form))
    setSaving(false)
    if (result.error) {
      setError(result.error)
      return
    }
    setDirty(false)
    setStatus('Draft saved')
  }

  useEffect(() => {
    if (!dirty || readOnly) return
    window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => {
      void persistDraft()
    }, 800)
    return () => window.clearTimeout(saveTimer.current)
  }, [answers, dirty, readOnly])

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  useEffect(() => {
    if (skipStepScroll.current) {
      skipStepScroll.current = false
      return
    }
    document.getElementById('profile-step')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }, [step])

  const goToQuestion = (question: ProfileQuestion) => {
    setStep(question.archetype)
    window.setTimeout(() => {
      document.getElementById(`question-${question.id}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    }, 0)
  }

  const nextUnanswered = () => {
    const next = questions.find((question) => answers[question.id] === undefined)
    if (next) goToQuestion(next)
  }

  const submitProfile = async () => {
    const missing = questions.filter(
      (question) => question.required && answers[question.id] === undefined,
    )
    if (missing.length) {
      setMissingQuestions(missing.map((question) => question.id))
      goToQuestion(missing[0])
      return
    }
    if (!formRef.current) return
    setSubmitting(true)
    setError('')
    const result = await submitKTLProfile({}, new FormData(formRef.current))
    setSubmitting(false)
    if (result?.error) setError(result.error)
  }

  return (
    <form
      ref={formRef}
      className="pb-24 max-[720px]:pb-44"
      onChange={() => {
        setDirty(true)
        setStatus('Unsaved changes')
      }}
    >
      <input type="hidden" name="ktl" value={ktl.id} />
      {questions.map((question) =>
        answers[question.id] !== undefined ? (
          <input
            key={question.id}
            type="hidden"
            name="answer"
            value={`${question.id}:${answers[question.id]}`}
          />
        ) : null,
      )}

      <header>
        <h1 className="mb-2 font-serif text-[clamp(34px,3.1vw,51px)] leading-[1.08] font-normal tracking-[-0.025em] text-[#101114]">
          {hasHistory ? 'Update profile' : 'Profile'}: {ktl.name}
        </h1>
        <p className="mb-[18px] flex flex-wrap items-center gap-2 text-[#646464]">
          <DomainChip domain={ktl.domain} label={domainLabel} />
          <Badge
            variant="outline"
            className={hubChip({ tone: 'solid' })}
            title={tierNames[ktl.tier as keyof typeof tierNames]}
          >
            {tierLabel(ktl.tier, ktl.domain)}
          </Badge>
          {ktl.tier === 'ascent' && (
            <Badge variant="outline" className={hubChip()}>
              ASCENT
            </Badge>
          )}
          <span>{ktl.market}</span>
        </p>
      </header>

      {draftOwner && (
        <Alert className="mb-4 rounded-none border-[#d6d6d6] bg-[#eef1f7] px-3.5 py-3">
          <AlertDescription className="text-[#181b21]">
            {draftOwner} is editing this profile. You can review their draft, but only they or an
            administrator can save it.
          </AlertDescription>
        </Alert>
      )}
      {!draft && priorAnswers.length > 0 && (
        <Alert className="mb-4 rounded-none border-[#d6d6d6] bg-[#eef1f7] px-3.5 py-3">
          <AlertDescription className="text-[#181b21]">
            Pre-filled from the last submission. The previous result stays in use until you submit.
          </AlertDescription>
        </Alert>
      )}
      {missingQuestions.length > 0 && (
        <Alert
          variant="destructive"
          className="mb-4 rounded-none border-[#d7b0b0] bg-[#faf2f2] px-3.5 py-3 text-[#7a2424]"
        >
          <AlertTitle>Complete the required questions before submitting</AlertTitle>
          <AlertDescription className="text-[#7a2424]">
            {missingQuestions.length} required {missingQuestions.length === 1 ? 'answer is' : 'answers are'}{' '}
            missing.
          </AlertDescription>
        </Alert>
      )}
      {error && (
        <Alert
          variant="destructive"
          className="mb-4 rounded-none border-[#d7b0b0] bg-[#faf2f2] px-3.5 py-3 text-[#7a2424]"
        >
          <AlertDescription className="text-[#7a2424]">{error}</AlertDescription>
        </Alert>
      )}

      <section
        className="mb-5 border border-[#d6d6d6] bg-white px-5 py-4"
        aria-labelledby="ktl-details-heading"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="ktl-details-heading" className={hubKicker}>
            KTL details{' '}
            <span className="font-normal tracking-normal text-[#646464] normal-case">
              · from {hasHistory ? 'the last submission' : 'Add KTL'}, not scored
            </span>
          </h2>
          {!readOnly && (
            <Link
              className="inline-flex items-center gap-1.5 text-[13px] text-[#181b21] underline underline-offset-[3px]"
              href={`/ktls/${ktl.id}/edit`}
            >
              <Pencil size={14} strokeWidth={1.6} aria-hidden="true" />
              Edit details
            </Link>
          )}
        </div>
        <dl className="mt-2.5 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-x-5 gap-y-3">
          <div>
            <dt className="mb-0.5 text-xs font-bold text-[#101114]">Name</dt>
            <dd className="text-sm text-[#333]">{ktl.name}</dd>
          </div>
          <div>
            <dt className="mb-0.5 text-xs font-bold text-[#101114]">Specialty</dt>
            <dd className="text-sm text-[#333]">{ktl.specialty}</dd>
          </div>
          <div>
            <dt className="mb-0.5 text-xs font-bold text-[#101114]">Institution</dt>
            <dd className="text-sm text-[#333]">{ktl.institution || 'Not entered'}</dd>
          </div>
          <div>
            <dt className="mb-0.5 text-xs font-bold text-[#101114]">Market</dt>
            <dd className="text-sm text-[#333]">{ktl.market}</dd>
          </div>
          <div>
            <dt className="mb-0.5 text-xs font-bold text-[#101114]">Domain</dt>
            <dd className="text-sm text-[#333]">{domainLabel}</dd>
          </div>
          <div>
            <dt className="mb-0.5 text-xs font-bold text-[#101114]">Classification</dt>
            <dd className="text-sm text-[#333]">
              {tierLabel(ktl.tier, ktl.domain)} · {tierNames[ktl.tier as keyof typeof tierNames]}
            </dd>
          </div>
          <div>
            <dt className="mb-0.5 text-xs font-bold text-[#101114]">
              <Label htmlFor="pdate" className="text-xs font-bold text-[#101114]">
                Date of profiling
              </Label>
            </dt>
            <dd>
              <Input
                id="pdate"
                type="date"
                value={date}
                disabled={readOnly}
                className={cn(hubField, 'h-9')}
                onChange={(event) => setDate(event.target.value)}
                onBlur={() => {
                  if (!readOnly && date && date !== ktl.dateOfProfiling.slice(0, 10))
                    void saveProfilingDate(ktl.id, date)
                }}
              />
            </dd>
          </div>
        </dl>
      </section>

      <div className="sticky top-[84px] z-30 mb-6 border border-[#d6d6d6] bg-white max-[720px]:top-[70px]">
        <div className="flex items-center gap-6 border-b border-[#d6d6d6] px-4 py-3 max-[1359px]:flex-wrap max-[1359px]:border-b-0 max-[720px]:gap-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-4 max-[1359px]:flex-none">
            <b className="whitespace-nowrap text-sm">
              {answered} of {questions.length} answered
            </b>
            <progress
              className="h-1.5 w-full max-w-[360px] appearance-none bg-[#d6d6d6] max-[1359px]:max-w-[180px] max-[1000px]:hidden [&::-moz-progress-bar]:bg-black [&::-webkit-progress-bar]:bg-[#d6d6d6] [&::-webkit-progress-value]:bg-black"
              value={answered}
              max={questions.length}
              aria-hidden="true"
            />
            <span className="text-xs whitespace-nowrap text-[#646464] max-[1359px]:hidden">
              {percent}% · {questions.length} count for {domainLabel}
            </span>
          </div>
          <div className="hidden items-center gap-2 text-[13px] font-bold max-[1359px]:flex max-[1359px]:min-w-0 max-[1359px]:flex-1 max-[720px]:order-3 max-[720px]:w-full max-[720px]:basis-full">
            <Label htmlFor="profile-section" className="text-[13px] font-bold">
              Section
            </Label>
            <Select
              value={step}
              items={steps.map((key, index) => {
                if (key === 'supp') return { value: key, label: `${index + 1}. Supplementary` }
                const group = grouped[key]
                const done = group.filter((question) => answers[question.id] !== undefined).length
                return {
                  value: key,
                  label: `${index + 1}. ${roles[key].label} (${done}/${group.length})`,
                }
              })}
              onValueChange={(value) => {
                if (value) setStep(value as Step)
              }}
            >
              <SelectTrigger
                id="profile-section"
                aria-label="Profile sections"
                className={cn(hubSelectTrigger, 'min-w-0 flex-1 bg-white')}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-none" alignItemWithTrigger={false}>
                {steps.map((key, index) => {
                  const label =
                    key === 'supp'
                      ? `${index + 1}. Supplementary`
                      : `${index + 1}. ${roles[key].label} (${grouped[key].filter((question) => answers[question.id] !== undefined).length}/${grouped[key].length})`
                  return (
                    <SelectItem key={key} value={key} className="rounded-none">
                      {label}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="relative">
            <Button
              type="button"
              variant="outline"
              className={cn(
                'h-10 rounded-none border-[#737477] bg-white px-3 text-[13px] font-normal text-[#181b21] shadow-none hover:bg-[#e0e8f8]',
                liveOpen && 'border-[#181b21] bg-[#e0e8f8]',
              )}
              aria-expanded={liveOpen}
              aria-controls="livepop"
              onClick={() => setLiveOpen((open) => !open)}
            >
              <span className="font-bold">Live result</span>
              <Badge variant="outline" className={hubChip({ tone: quadTone })}>
                {live.action}
              </Badge>
              <ChevronDown className={cn('size-3', liveOpen && 'rotate-180')} aria-hidden="true" />
            </Button>
            {liveOpen && (
              <div
                className="absolute top-[calc(100%+8px)] right-0 z-40 w-[min(340px,80vw)] border border-[#737477] bg-white p-4 shadow-[0_8px_24px_rgb(0_0_0_/_12%)]"
                id="livepop"
                role="region"
                aria-label="Live result"
              >
                <div className="mb-2 flex items-center justify-between gap-3">
                  <p className={hubKicker}>Live result</p>
                  <Button
                    type="button"
                    variant="link"
                    className="h-auto px-0 text-[13px] text-[#181b21] underline underline-offset-[3px]"
                    onClick={() => setLiveOpen(false)}
                  >
                    Close
                  </Button>
                </div>
                <div className="flex justify-between gap-2.5 py-1 text-[13px]">
                  <span>Influence</span>
                  <b>
                    {live.influence} of {live.influenceMax}
                  </b>
                </div>
                <div className="flex justify-between gap-2.5 py-1 text-[13px]">
                  <span>Advocacy</span>
                  <b>{live.advocacy} of 20</b>
                </div>
                <div className="flex justify-between gap-2.5 py-1 text-[13px]">
                  <span>Strategic importance</span>
                  <Badge variant="outline" className={hubChip({ tone: quadTone })}>
                    {live.action}
                  </Badge>
                </div>
                <div className="flex justify-between gap-2.5 py-1 text-[13px]">
                  <span>Roles it may suit</span>
                  <b>{live.fitting} of 6</b>
                </div>
                <p className="mt-2 text-xs text-[#646464]">
                  Updates as you answer. Saved only when you submit.
                </p>
              </div>
            )}
          </div>
        </div>
        <nav className="max-[1359px]:hidden" aria-label="Profile sections">
          <ol className="flex list-none overflow-x-auto p-0">
            {steps.map((key, index) => {
              const group = key === 'supp' ? [] : grouped[key]
              const done = group.filter((question) => answers[question.id] !== undefined).length
              return (
                <li key={key} className="min-w-32 flex-[1_0_128px] last:[&>button]:border-r-0">
                  <button
                    type="button"
                    className={cn(
                      'flex h-full w-full flex-col items-start gap-1 border-r border-[#d6d6d6] px-3.5 py-2.5 text-left',
                      step === key && 'bg-[#e0e8f8] shadow-[inset_0_-3px_0_#181b21]',
                    )}
                    aria-current={step === key ? 'step' : undefined}
                    onClick={() => setStep(key)}
                  >
                    <span className="flex gap-1.5 text-[13px] font-bold text-[#101114]">
                      <em className="font-normal text-[#646464] not-italic">{index + 1}</em>
                      {key === 'supp' ? 'Supplementary' : roles[key].label}
                    </span>
                    <small className="text-xs text-[#646464]">
                      {key === 'supp' ? 'Not scored' : `${done}/${group.length}`}
                    </small>
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>
      </div>

      <div hidden={step === 'supp'}>
        <div
          className="mb-4 scroll-mt-[232px] max-[720px]:scroll-mt-[218px]"
          id={step !== 'supp' ? 'profile-step' : undefined}
        >
          <p className={hubKicker}>Role group {Math.min(stepIndex + 1, 6)} of 6</p>
          <h2 className="font-serif text-2xl leading-[30px] font-normal text-black">
            {step === 'supp' ? roles.trainer.label : roles[step].label}
          </h2>
          <p className="mt-1.5 text-[#646464]">
            {(step === 'supp' ? roles.trainer.description : roles[step].description).replace(
              /\.$/,
              '',
            )}
            . Pick the level that best matches the evidence you have. Not sure? Mark it “Not
            assessed” rather than guessing low.
          </p>
        </div>
        <div className="border border-[#d6d6d6] bg-white px-8 py-2 max-[720px]:px-4">
          {currentQuestions.map((question) => {
            const prompt = question.helpText || question.description || question.title
            const levels = [
              [question.answerLevels.level0],
              [question.answerLevels.level1],
              [question.answerLevels.level2],
              [question.answerLevels.level3],
              [question.answerLevels.level4],
            ] as [string, string?][]
            const number = questions.findIndex((item) => item.id === question.id) + 1
            return (
              <article
                className="relative border-b border-[#d6d6d6] py-7 last:border-b-0"
                id={`question-${question.id}`}
                key={question.id}
              >
                <fieldset disabled={readOnly}>
                  <legend className="mb-4 block w-full pr-[300px] max-[1100px]:pr-0">
                    <span className="mb-2 flex flex-wrap items-center gap-2.5 text-xs font-bold tracking-[2px] text-[#646464] uppercase">
                      <span className="text-[#101114]">Question {number}</span>
                      <span className="before:mr-2.5 before:text-[#646464] before:content-['·']">
                        {question.title}
                      </span>
                    </span>
                    <span className="block max-w-[60ch] font-serif text-[22px] leading-[30px] font-normal text-[#101114]">
                      {prompt}
                    </span>
                  </legend>
                  <div className="absolute top-7 right-0 flex max-w-[300px] flex-wrap justify-end gap-1.5 max-[1100px]:static max-[1100px]:mb-3 max-[1100px]:max-w-none max-[1100px]:justify-start">
                    {question.scoreGroup === 'influence' && (
                      <Badge variant="outline" className={hubChip()}>
                        Counts to Influence
                      </Badge>
                    )}
                    {question.scoreGroup === 'advocacy' && (
                      <Badge variant="outline" className={hubChip()}>
                        Counts to Advocacy
                      </Badge>
                    )}
                    {question.domain !== 'both' && (
                      <Badge variant="outline" className={hubChip()}>
                        {question.domain.toUpperCase()} only
                      </Badge>
                    )}
                  </div>
                  <div className="grid gap-2">
                    {levels.map(([label, detail], level) => {
                      const selected = answers[question.id] === level
                      return (
                        <label
                          key={level}
                          className={cn(
                            'relative grid min-h-[52px] cursor-pointer grid-cols-[48px_40px_minmax(0,1fr)] items-center border border-[#737477] bg-white hover:border-black hover:bg-[#e0e8f8] max-[720px]:grid-cols-[40px_28px_minmax(0,1fr)]',
                            selected &&
                              'border-[#181b21] bg-[#e0e8f8] shadow-[inset_4px_0_0_#181b21]',
                          )}
                        >
                          <input
                            type="radio"
                            className="absolute inset-0 m-0 size-full cursor-pointer opacity-0"
                            name={`question-${question.id}`}
                            checked={selected}
                            onChange={() => {
                              setAnswers((previous) => ({ ...previous, [question.id]: level }))
                              setNotAssessed((previous) => ({ ...previous, [question.id]: false }))
                              setMissingQuestions((previous) =>
                                previous.filter((id) => id !== question.id),
                              )
                            }}
                          />
                          <span
                            className={cn(
                              'mx-auto flex size-5 items-center justify-center rounded-full border-[1.5px] border-[#737477] bg-white',
                              selected &&
                                'border-2 border-[#181b21] after:size-2.5 after:rounded-full after:bg-[#181b21] after:content-[""]',
                            )}
                            aria-hidden="true"
                          />
                          <span
                            className={cn(
                              'font-serif text-[22px] leading-none text-[#101114]',
                              selected && 'font-bold text-[#181b21]',
                            )}
                          >
                            {level}
                          </span>
                          <span className="flex flex-col gap-0.5 py-3 pr-4 pl-1 text-[15px] leading-[22px] text-[#101114]">
                            {detail ? (
                              <>
                                <b className="text-[15px]">{label}</b>
                                <span className="text-sm text-[#333]">{detail}</span>
                              </>
                            ) : (
                              <span>{label}</span>
                            )}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <Button
                      type="button"
                      variant="outline"
                      className={cn(
                        'h-auto rounded-none border-dashed border-[#737477] bg-transparent px-2.5 py-1.5 text-[13px] font-normal text-[#333] shadow-none hover:bg-[#f8f8f8]',
                        notAssessed[question.id] &&
                          'border-solid border-black bg-[#f8f8f8] font-bold',
                      )}
                      aria-pressed={Boolean(notAssessed[question.id])}
                      onClick={() => {
                        setAnswers((previous) => {
                          const next = { ...previous }
                          delete next[question.id]
                          return next
                        })
                        setNotAssessed((previous) => ({
                          ...previous,
                          [question.id]: !previous[question.id],
                        }))
                        setDirty(true)
                      }}
                    >
                      {notAssessed[question.id] ? 'Not assessed · no evidence yet' : 'Not assessed'}
                    </Button>
                    <details
                      open={Boolean(openEvidence[question.id])}
                      onToggle={(event) => {
                        const open = event.currentTarget.open
                        setOpenEvidence((previous) => ({
                          ...previous,
                          [question.id]: open,
                        }))
                      }}
                    >
                      <summary className="cursor-pointer text-[13px] underline">
                        Evidence note (optional)
                      </summary>
                      <Label className="mt-2 grid gap-2 font-normal">
                        What is this answer based on?
                        <Textarea
                          className="min-h-[70px] rounded-none border-[#737477] bg-[#f8f8f8] px-2.5 py-2 shadow-none"
                          value={evidence[question.id] ?? ''}
                          placeholder="For example: speaker feedback, Congress 2026"
                          onChange={(event) =>
                            setEvidence((previous) => ({
                              ...previous,
                              [question.id]: event.target.value,
                            }))
                          }
                        />
                      </Label>
                      <p className="mt-2 text-xs text-[#646464]">Internal only. Never in the PDF.</p>
                    </details>
                  </div>
                </fieldset>
              </article>
            )
          })}
        </div>
      </div>
      <div hidden={step !== 'supp'}>
        <div
          className="mb-4 scroll-mt-[232px] max-[720px]:scroll-mt-[218px]"
          id={step === 'supp' ? 'profile-step' : undefined}
        >
          <p className={hubKicker}>Supplementary information</p>
          <h2 className="font-serif text-2xl leading-[30px] font-normal text-black">
            Usage and partnerships
          </h2>
          <p className="mt-1.5 text-[#646464]">
            Not part of Influence, Advocacy or roles. Visible to the {ktl.market} team and admins
            only, and never in the PDF.
          </p>
        </div>
        <div className="border border-[#d6d6d6] bg-white px-8 py-2 max-[720px]:px-4">
          {productKinds.map(([field, title, kind]) => {
            const selected = new Set(productIDs(field))
            return (
              <fieldset key={field} className="my-4" disabled={readOnly}>
                <legend className="mb-2 font-bold">{title}</legend>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 max-[720px]:grid-cols-1">
                  {products
                    .filter((product) => product.kind === kind)
                    .map((product) => (
                      <Label key={product.id} className="font-normal">
                        <input
                          type="checkbox"
                          name={field}
                          value={product.id}
                          defaultChecked={selected.has(product.id)}
                        />
                        {product.label}
                      </Label>
                    ))}
                  {!products.some((product) => product.kind === kind) && (
                    <span className="text-xs text-[#646464]">No options configured yet.</span>
                  )}
                </div>
              </fieldset>
            )
          })}
        </div>
      </div>

      {!readOnly && (
        <div className="sticky bottom-0 z-20 mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#737477] bg-white px-5 py-3">
          <div className="flex flex-wrap items-center gap-2.5 max-[720px]:w-full">
            <Button
              type="button"
              variant="outline"
              className={hubButton({ tone: 'outline' })}
              disabled={saving || submitting}
              onClick={() => void persistDraft()}
            >
              {saving ? 'Saving…' : 'Save draft'}
            </Button>
            {answered < questions.length && (
              <Button
                type="button"
                variant="link"
                className="h-auto px-2.5 text-[13px] text-[#181b21] underline underline-offset-[3px]"
                onClick={nextUnanswered}
              >
                Go to next unanswered
              </Button>
            )}
            <span className="text-xs text-[#646464] max-[1359px]:hidden">
              {saving ? 'Saving…' : status}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 max-[720px]:w-full">
            {stepIndex > 0 && (
              <Button
                type="button"
                variant="outline"
                className={cn(hubButton({ tone: 'outline' }), 'max-[720px]:min-w-0 max-[720px]:flex-1')}
                onClick={() => setStep(steps[stepIndex - 1])}
              >
                Previous
              </Button>
            )}
            {stepIndex < steps.length - 1 ? (
              <Button
                type="button"
                className={cn(
                  hubButton(),
                  'max-[720px]:h-auto max-[720px]:min-w-0 max-[720px]:flex-1 max-[720px]:px-3 max-[720px]:whitespace-normal',
                )}
                onClick={() => setStep(steps[stepIndex + 1])}
              >
                Next:{' '}
                {steps[stepIndex + 1] === 'supp'
                  ? 'Supplementary'
                  : roles[steps[stepIndex + 1] as (typeof roleKeys)[number]].label}
              </Button>
            ) : (
              <Button
                type="button"
                className={cn(hubButton(), 'max-[720px]:min-w-0 max-[720px]:flex-1')}
                disabled={saving || submitting}
                onClick={() => void submitProfile()}
              >
                {submitting ? 'Submitting…' : 'Review and submit'}
              </Button>
            )}
          </div>
        </div>
      )}
    </form>
  )
}
