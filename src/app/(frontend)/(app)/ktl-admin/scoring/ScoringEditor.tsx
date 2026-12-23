'use client'

import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { restoreScoringAction, saveScoringAction } from './actions'

type Question = {
  questionID: number
  code: string
  title: string
  active: boolean
  required: boolean
  domain: 'gain' | 'skin' | 'both'
  scoreGroup: 'influence' | 'advocacy' | 'readiness'
  archetype: 'trainer' | 'research' | 'digital' | 'strategy' | 'marketing' | 'business'
  reverseScored: boolean
  minimums: Record<string, number | null>
}
type Rule = {
  influenceThreshold: number
  advocacyThreshold: number
  readinessNextStage: { lt: number; lmt: number; apex: number }
  provisional: boolean
  notes: string
}
type History = {
  id: number
  version: number
  label: string
  influenceThreshold: number
  advocacyThreshold: number
  provisional: boolean
  restoredFrom?: number | null
  createdAt: string
  notes?: string | null
  hasSnapshot: boolean
}

const groups = ['influence', 'advocacy', 'readiness']
const archetypes = ['trainer', 'research', 'digital', 'strategy', 'marketing', 'business']
const tiers = ['lt', 'lmt', 'apex', 'edge']

export function ScoringEditor({
  initial,
  questions: initialQuestions,
  history,
  impactCount,
}: {
  initial: Rule
  questions: Question[]
  history: History[]
  impactCount: number
}) {
  const [rule, setRule] = useState(initial)
  const [questions, setQuestions] = useState(initialQuestions)
  const [message, setMessage] = useState('')
  const [busy, startTransition] = useTransition()
  const router = useRouter()
  const patchRule = <K extends keyof Rule>(key: K, value: Rule[K]) =>
    setRule((old) => ({ ...old, [key]: value }))
  const updateQuestion = (id: number, field: string, value: unknown) =>
    setQuestions((old) =>
      old.map((question) =>
        question.questionID === id ? { ...question, [field]: value } : question,
      ),
    )
  const updateMinimum = (id: number, tier: string, raw: string) =>
    setQuestions((old) =>
      old.map((question) =>
        question.questionID === id
          ? {
              ...question,
              minimums: { ...question.minimums, [tier]: raw === '' ? null : Number(raw) },
            }
          : question,
      ),
    )
  const save = () =>
    startTransition(async () => {
      setMessage('')
      if (
        !Number.isInteger(rule.influenceThreshold) ||
        rule.influenceThreshold < 0 ||
        rule.influenceThreshold > 24
      ) {
        setMessage('Influence threshold must be a whole number from 0 to 24.')
        return
      }
      if (
        !Number.isInteger(rule.advocacyThreshold) ||
        rule.advocacyThreshold < 0 ||
        rule.advocacyThreshold > 20
      ) {
        setMessage('Advocacy threshold must be a whole number from 0 to 20.')
        return
      }
      const badMinimum = questions.some((question) =>
        tiers.some((tier) => {
          const value = question.minimums[tier]
          return (
            value !== null &&
            value !== undefined &&
            (!Number.isInteger(value) || value < 0 || value > 4)
          )
        }),
      )
      if (badMinimum) {
        setMessage('Question minimums must be whole numbers from 0 to 4, or blank for N/A.')
        return
      }
      if (
        [
          rule.readinessNextStage.lt,
          rule.readinessNextStage.lmt,
          rule.readinessNextStage.apex,
        ].some((value) => !Number.isInteger(value) || value < 0 || value > 76)
      ) {
        setMessage('Readiness next-stage values must be whole numbers from 0 to 76.')
        return
      }
      const result = await saveScoringAction({
        ...rule,
        questionScoring: questions.map(({ code, title, ...scoring }) => scoring),
        expectedCount: impactCount,
      })
      setMessage(result.message)
      if (result.ok) router.refresh()
    })
  const restore = (version: History) => {
    if (
      !window.confirm(
        `Restore version ${version.version} as a new scoring version? This will recalculate ${impactCount} current submitted profiles.`,
      )
    )
      return
    startTransition(async () => {
      setMessage('')
      const result = await restoreScoringAction(version.id, impactCount)
      setMessage(result.message)
      if (result.ok) router.refresh()
    })
  }
  return (
    <div className="grid gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4 [&_h1]:my-1 [&_h1]:font-serif [&_h1]:text-4xl [&_p:last-child]:text-sm [&_p:last-child]:text-muted-foreground">
        <div>
          <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
            ADMIN · KTL GOVERNANCE
          </p>
          <h1>Scoring setup</h1>
          <p>
            Manage action thresholds, tier minimums, and question scoring in one versioned change.
          </p>
        </div>
        <Badge variant="outline" className="rounded-none">
          {rule.provisional ? 'Provisional rules' : 'Confirmed rules'}
        </Badge>
      </header>
      <nav
        className="flex flex-wrap gap-2 [&>a]:rounded-md [&>a]:border [&>a]:bg-card [&>a]:px-3 [&>a]:py-2 [&>a]:text-xs [&>a]:font-medium [&>a]:hover:bg-accent"
        aria-label="Scoring workspace sections"
      >
        <a href="#rule-thresholds">Thresholds</a>
        <a href="#question-scoring">Question scoring</a>
        <a href="#rule-history">Version history</a>
        <a href="#save-controls">Review and save ↓</a>
      </nav>
      <Card className="grid gap-2 rounded-none border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900 ring-0 [&>span]:text-xs">
        <strong>Save impact</strong>
        <p>
          This change will recalculate <b>{impactCount}</b> current, non-archived submitted KTL
          profiles. Past submissions and their saved results remain unchanged.
        </p>
        <span>Each save creates a new rule version.</span>
      </Card>
      <Card
        id="rule-thresholds"
        className="scroll-mt-28 gap-4 rounded-none border p-5 ring-0 [&_h2]:font-serif [&_h2]:text-xl [&_header_p:last-child]:text-sm [&_header_p:last-child]:text-muted-foreground [&_label]:grid [&_label]:gap-1.5 [&_label]:text-xs [&_label]:font-semibold [&_small]:text-xs [&_small]:font-normal [&_small]:text-muted-foreground [&_input[type=checkbox]]:accent-primary"
      >
        <header>
          <div>
            <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
              ACTION QUADRANTS
            </p>
            <h2>Influence and Advocacy thresholds</h2>
          </div>
        </header>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <label>
            Influence threshold{' '}
            <Input
              type="number"
              min="0"
              max="24"
              step="1"
              value={rule.influenceThreshold}
              onChange={(event) => patchRule('influenceThreshold', Number(event.target.value))}
            />
            <small>Whole number, maximum 24 points.</small>
          </label>
          <label>
            Advocacy threshold{' '}
            <Input
              type="number"
              min="0"
              max="20"
              step="1"
              value={rule.advocacyThreshold}
              onChange={(event) => patchRule('advocacyThreshold', Number(event.target.value))}
            />
            <small>Whole number, maximum 20 points.</small>
          </label>
          {tiers.slice(0, 3).map((tier) => (
            <label key={tier}>
              {tier.toUpperCase()} next-stage Readiness{' '}
              <Input
                type="number"
                min="0"
                max="76"
                step="1"
                value={rule.readinessNextStage[tier as keyof Rule['readinessNextStage']]}
                onChange={(event) =>
                  setRule((old) => ({
                    ...old,
                    readinessNextStage: {
                      ...old.readinessNextStage,
                      [tier]: Number(event.target.value),
                    },
                  }))
                }
              />
              <small>Whole number; cannot exceed the configured Readiness maximum.</small>
            </label>
          ))}
        </div>
        <label className="flex! items-center gap-2">
          <input
            type="checkbox"
            checked={rule.provisional}
            onChange={(event) => patchRule('provisional', event.target.checked)}
          />{' '}
          Keep this version visibly marked provisional
        </label>
        <label className="grid gap-2">
          Change note{' '}
          <Textarea
            className="min-h-20 resize-y"
            value={rule.notes}
            onChange={(event) => patchRule('notes', event.target.value)}
            placeholder="Why are these settings changing?"
          />
        </label>
      </Card>
      <Card
        id="question-scoring"
        className="scroll-mt-28 gap-4 rounded-none border p-5 ring-0 [&_h2]:font-serif [&_h2]:text-xl [&_header_p:last-child]:text-sm [&_header_p:last-child]:text-muted-foreground [&_label]:grid [&_label]:gap-1.5 [&_label]:text-xs [&_label]:font-semibold [&_small]:text-xs [&_small]:font-normal [&_small]:text-muted-foreground [&_input[type=checkbox]]:accent-primary"
      >
        <header>
          <div>
            <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
              QUESTION SCORING
            </p>
            <h2>Mapping and tier minimums</h2>
            <p>Blank minimum means N/A. Changes below are stored with this rule version.</p>
          </div>
        </header>
        <div className="grid gap-3">
          {questions.map((question) => (
            <Card key={question.questionID} className="min-w-0 gap-3 rounded-md border p-3 ring-0">
              <div className="flex flex-wrap items-center gap-2 [&>span]:text-xs [&>span]:font-bold [&>strong]:min-w-0 [&>strong]:flex-1 [&>strong]:text-sm [&>label]:flex! [&>label]:items-center [&>label]:gap-1.5">
                <span>{question.code}</span>
                <strong>{question.title}</strong>
                <label>
                  <input
                    type="checkbox"
                    checked={question.active}
                    onChange={(event) =>
                      updateQuestion(question.questionID, 'active', event.target.checked)
                    }
                  />{' '}
                  Active
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={question.required}
                    onChange={(event) =>
                      updateQuestion(question.questionID, 'required', event.target.checked)
                    }
                  />{' '}
                  Required
                </label>
              </div>
              <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-4 2xl:grid-cols-[1.1fr_1.2fr_1.3fr_auto_repeat(4,minmax(60px,0.5fr))] [&_label:has(input[type=checkbox])]:flex! [&_label:has(input[type=checkbox])]:items-center [&_label:has(input[type=checkbox])]:gap-1.5 [&_input:not([type=checkbox])]:h-9 [&_select]:h-9">
                <label>
                  Domain
                  <NativeSelect
                    value={question.domain}
                    onChange={(event) =>
                      updateQuestion(
                        question.questionID,
                        'domain',
                        event.target.value as Question['domain'],
                      )
                    }
                  >
                    {['gain', 'skin', 'both'].map((value) => (
                      <option key={value} value={value}>
                        {value.toUpperCase()}
                      </option>
                    ))}
                  </NativeSelect>
                </label>
                <label>
                  Score group
                  <NativeSelect
                    value={question.scoreGroup}
                    onChange={(event) =>
                      updateQuestion(
                        question.questionID,
                        'scoreGroup',
                        event.target.value as Question['scoreGroup'],
                      )
                    }
                  >
                    {groups.map((value) => (
                      <option key={value} value={value}>
                        {value[0].toUpperCase() + value.slice(1)}
                      </option>
                    ))}
                  </NativeSelect>
                </label>
                <label>
                  Archetype
                  <NativeSelect
                    value={question.archetype}
                    onChange={(event) =>
                      updateQuestion(
                        question.questionID,
                        'archetype',
                        event.target.value as Question['archetype'],
                      )
                    }
                  >
                    {archetypes.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </NativeSelect>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={question.reverseScored}
                    onChange={(event) =>
                      updateQuestion(question.questionID, 'reverseScored', event.target.checked)
                    }
                  />{' '}
                  Reverse score
                </label>
                {tiers.map((tier) => (
                  <label key={tier}>
                    {tier.toUpperCase()} min
                    <Input
                      type="number"
                      min="0"
                      max="4"
                      step="1"
                      placeholder="N/A"
                      value={question.minimums[tier] ?? ''}
                      onChange={(event) =>
                        updateMinimum(question.questionID, tier, event.target.value)
                      }
                    />
                  </label>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </Card>
      <div
        id="save-controls"
        className="flex scroll-mt-28 flex-wrap items-center justify-end gap-3 border bg-card p-4 [&>p]:text-sm [&>p]:text-muted-foreground [&>p:empty]:hidden"
      >
        <p role="status" aria-live="polite">
          {message}
        </p>
        <Button size="lg" type="button" disabled={busy} onClick={save}>
          {busy ? 'Saving and recalculating…' : 'Save new rule version'}
        </Button>
      </div>
      <Card
        id="rule-history"
        className="scroll-mt-28 gap-4 rounded-none border p-5 ring-0 [&_h2]:font-serif [&_h2]:text-xl"
      >
        <header>
          <div>
            <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
              IMMUTABLE HISTORY
            </p>
            <h2>Rule versions</h2>
          </div>
        </header>
        <div className="divide-y [&>article]:flex [&>article]:flex-wrap [&>article]:items-center [&>article]:justify-between [&>article]:gap-3 [&>article]:py-3 [&>article>div]:grid [&>article>div]:gap-1 [&_span]:text-xs [&_span]:text-muted-foreground">
          {history.map((version) => (
            <article key={version.id}>
              <div>
                <strong>
                  v{version.version} · {version.label}
                </strong>
                <span>
                  {version.provisional ? 'Provisional' : 'Confirmed'} · Influence ≥{' '}
                  {version.influenceThreshold} · Advocacy ≥ {version.advocacyThreshold} ·{' '}
                  {version.createdAt ? new Date(version.createdAt).toLocaleString() : ''}
                </span>
                {version.restoredFrom && <span>Restored from v{version.restoredFrom}</span>}
              </div>
              <Button
                variant="outline"
                size="lg"
                type="button"
                disabled={busy || version.version === history[0]?.version}
                onClick={() => restore(version)}
              >
                {version.hasSnapshot
                  ? 'Restore as new version'
                  : 'Restore thresholds as new version'}
              </Button>
            </article>
          ))}
        </div>
      </Card>
    </div>
  )
}
