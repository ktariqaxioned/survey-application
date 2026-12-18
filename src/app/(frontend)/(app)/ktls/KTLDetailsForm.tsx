'use client'

import Link from 'next/link'
import { useActionState, useMemo, useState } from 'react'
import type { Ktl, KtlMarket, KtlReferenceList } from '@/payload-types'
import { saveKTLDetails, type KTLFormState } from './actions'

const CLASSIFICATIONS = [
  ['lt', 'LT / LE · Local trainer'],
  ['lmt', 'LMT / LME · Local mentor trainer'],
  ['ascent', 'ASCENT · accelerated development (GAIN only)'],
  ['apex', 'APEX · Faculty leader'],
  ['edge', 'EDGE · Strategic advisory group'],
] as const

const DOMAINS = [
  ['gain', 'GAIN · aesthetic injectors'],
  ['skin', 'SKIN · dermatologists'],
] as const

export function KTLDetailsForm({
  ktl,
  markets,
  specialties,
  allowedMarketIDs,
  questionCount,
}: {
  ktl?: Ktl
  markets: KtlMarket[]
  specialties: KtlReferenceList[]
  allowedMarketIDs: number[] | true
  questionCount?: number
}) {
  const [state, action, pending] = useActionState(saveKTLDetails, {} as KTLFormState)
  const marketID = typeof ktl?.market === 'object' ? ktl.market.id : ktl?.market
  const specialtyID = typeof ktl?.specialty === 'object' ? ktl.specialty.id : ktl?.specialty
  const selectedDate = ktl?.dateOfProfiling
    ? new Date(ktl.dateOfProfiling).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10)
  const availableMarkets =
    allowedMarketIDs === true
      ? markets
      : markets.filter((market) => allowedMarketIDs.includes(market.id))
  const defaultSpecialty =
    specialtyID ??
    specialties.find((item) => item.label === 'Plastic Surgeon')?.id ??
    specialties[0]?.id ??
    ''
  const defaultMarket = marketID ?? availableMarkets[0]?.id ?? ''
  const [domain, setDomain] = useState(ktl?.domain ?? 'gain')
  const [tier, setTier] = useState(ktl?.tier ?? 'lt')
  const domainOptions = useMemo(() => {
    const options: [string, string][] = [...DOMAINS]
    if (ktl?.domain === 'both') options.push(['both', 'Both · GAIN and SKIN'])
    return options
  }, [ktl?.domain])
  const questionsCopy = questionCount
    ? `Every KTL is asked all ${questionCount} questions. Questions that don't count for their domain are marked and left out of the scores.`
    : "Every KTL is asked all profile questions. Questions that don't count for their domain are marked and left out of the scores."

  return (
    <form action={action} className="hub-add-form">
      <input type="hidden" name="id" value={ktl?.id ?? ''} />
      {!ktl && <input type="hidden" name="dateOfProfiling" value={selectedDate} />}
      {state.error && (
        <p role="alert" className="hub-add-alert">
          {state.error}
        </p>
      )}
      <div className="hub-add-grid">
        <label className="hub-add-field hub-add-name">
          <span>Name of KTL</span>
          <input
            name="name"
            required
            defaultValue={ktl?.name ?? ''}
            autoComplete="off"
            aria-invalid={Boolean(state.fieldErrors?.name)}
            aria-describedby={state.fieldErrors?.name ? 'ktl-name-error' : undefined}
          />
          {state.fieldErrors?.name && (
            <small id="ktl-name-error" role="alert">
              {state.fieldErrors.name}
            </small>
          )}
        </label>
        <label className="hub-add-field">
          <span>Specialty</span>
          <select
            name="specialty"
            required
            defaultValue={defaultSpecialty}
            aria-invalid={Boolean(state.fieldErrors?.specialty)}
          >
            {specialties.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          {state.fieldErrors?.specialty && <small role="alert">{state.fieldErrors.specialty}</small>}
        </label>
        <label className="hub-add-field">
          <span>Market</span>
          <select
            name="market"
            required
            defaultValue={defaultMarket}
            disabled={Boolean(ktl)}
            aria-invalid={Boolean(state.fieldErrors?.market)}
          >
            {availableMarkets.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          {ktl && (
            <>
              <input type="hidden" name="market" value={marketID} />
              <em>Market changes are managed by an administrator.</em>
            </>
          )}
          {state.fieldErrors?.market && <small role="alert">{state.fieldErrors.market}</small>}
        </label>
        <label className="hub-add-field">
          <span>Institution</span>
          <input
            name="institution"
            required
            defaultValue={ktl?.institution ?? ''}
            aria-invalid={Boolean(state.fieldErrors?.institution)}
          />
          {state.fieldErrors?.institution && (
            <small role="alert">{state.fieldErrors.institution}</small>
          )}
        </label>
        {ktl && (
          <label className="hub-add-field">
            <span>Date of profiling</span>
            <input
              type="date"
              name="dateOfProfiling"
              required
              defaultValue={selectedDate}
              aria-invalid={Boolean(state.fieldErrors?.dateOfProfiling)}
            />
            {state.fieldErrors?.dateOfProfiling && (
              <small role="alert">{state.fieldErrors.dateOfProfiling}</small>
            )}
          </label>
        )}
      </div>
      <fieldset className="hub-add-domain">
        <legend>Domain: where does the individual create greatest value?</legend>
        <div className="hub-add-domain-options">
          {domainOptions.map(([value, label]) => (
            <label key={value} className="hub-add-chip">
              <input
                type="radio"
                name="domain"
                value={value}
                checked={domain === value}
                onChange={() => {
                  setDomain(value as typeof domain)
                  if (value === 'skin' && tier === 'ascent') setTier('lt')
                }}
              />
              {label}
            </label>
          ))}
        </div>
        <p className="hub-add-hint">{questionsCopy}</p>
        {state.fieldErrors?.domain && <small role="alert">{state.fieldErrors.domain}</small>}
      </fieldset>
      <label className="hub-add-field hub-add-class">
        <span>KTL classification (current)</span>
        <select
          name="tier"
          required
          value={tier}
          onChange={(event) => setTier(event.target.value as typeof tier)}
          aria-invalid={Boolean(state.fieldErrors?.tier)}
        >
          {CLASSIFICATIONS.map(([value, label]) => (
            <option key={value} value={value} disabled={value === 'ascent' && domain === 'skin'}>
              {label}
            </option>
          ))}
        </select>
        <em>What role does the individual play in the ecosystem? ASCENT is for GAIN only.</em>
        {state.fieldErrors?.tier && <small role="alert">{state.fieldErrors.tier}</small>}
      </label>
      <div className="hub-add-actions">
        <Link className="hub-button hub-button-outline" href={ktl ? `/ktls/${ktl.id}` : '/ktls'}>
          Cancel
        </Link>
        <button className="hub-button" disabled={pending}>
          {pending ? 'Saving…' : ktl ? 'Save details' : 'Save and start profile'}
        </button>
      </div>
    </form>
  )
}
