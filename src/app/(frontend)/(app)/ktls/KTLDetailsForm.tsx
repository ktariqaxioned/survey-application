'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import type { Ktl, KtlMarket, KtlReferenceList } from '@/payload-types'
import { saveKTLDetails, type KTLFormState } from './actions'

export function KTLDetailsForm({
  ktl,
  markets,
  specialties,
  allowedMarketIDs,
}: {
  ktl?: Ktl
  markets: KtlMarket[]
  specialties: KtlReferenceList[]
  allowedMarketIDs: number[] | true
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
  return (
    <form action={action} className="ktl-form ktl-panel">
      <input type="hidden" name="id" value={ktl?.id ?? ''} />
      {state.error && (
        <p role="alert" className="ktl-alert ktl-alert-error">
          {state.error}
        </p>
      )}
      <div className="ktl-form-grid">
        <label className="ktl-field">
          <span>
            Full name <b>*</b>
          </span>
          <input
            name="name"
            required
            defaultValue={ktl?.name ?? ''}
            autoComplete="off"
            placeholder="e.g. Dr Alex Morgan"
          />
          {state.fieldErrors?.name && <small role="alert">{state.fieldErrors.name}</small>}
        </label>
        <label className="ktl-field">
          <span>
            Specialty <b>*</b>
          </span>
          <select name="specialty" required defaultValue={specialtyID ?? ''}>
            <option value="" disabled>
              Select specialty
            </option>
            {specialties.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          {state.fieldErrors?.specialty && (
            <small role="alert">{state.fieldErrors.specialty}</small>
          )}
        </label>
        <label className="ktl-field">
          <span>
            Market <b>*</b>
          </span>
          <select name="market" required defaultValue={marketID ?? ''} disabled={Boolean(ktl)}>
            <option value="" disabled>
              Select market
            </option>
            {availableMarkets.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          {ktl && (
            <>
              <input type="hidden" name="market" value={marketID} />
              <small>Market changes are managed by an administrator.</small>
            </>
          )}
          {state.fieldErrors?.market && <small role="alert">{state.fieldErrors.market}</small>}
        </label>
        <label className="ktl-field">
          <span>
            Institution <b>*</b>
          </span>
          <input
            name="institution"
            required
            defaultValue={ktl?.institution ?? ''}
            placeholder="Hospital, clinic or institution"
          />
          {state.fieldErrors?.institution && (
            <small role="alert">{state.fieldErrors.institution}</small>
          )}
        </label>
        <label className="ktl-field">
          <span>
            Domain <b>*</b>
          </span>
          <select name="domain" required defaultValue={ktl?.domain ?? ''}>
            <option value="" disabled>
              Select domain
            </option>
            <option value="gain">GAIN</option>
            <option value="skin">SKIN</option>
            <option value="both">Both</option>
          </select>
          {state.fieldErrors?.domain && <small role="alert">{state.fieldErrors.domain}</small>}
        </label>
        <label className="ktl-field">
          <span>
            Current tier <b>*</b>
          </span>
          <select name="tier" required defaultValue={ktl?.tier ?? ''}>
            <option value="" disabled>
              Select tier
            </option>
            {['lt', 'lmt', 'ascent', 'apex', 'edge'].map((tier) => (
              <option
                key={tier}
                value={tier}
                disabled={tier === 'ascent' && ktl?.domain === 'skin'}
              >
                {tier.toUpperCase()}
              </option>
            ))}
          </select>
          {state.fieldErrors?.tier && <small role="alert">{state.fieldErrors.tier}</small>}
        </label>
        <label className="ktl-field">
          <span>
            Date of profiling <b>*</b>
          </span>
          <input type="date" name="dateOfProfiling" required defaultValue={selectedDate} />
          {state.fieldErrors?.dateOfProfiling && (
            <small role="alert">{state.fieldErrors.dateOfProfiling}</small>
          )}
        </label>
      </div>
      <div className="ktl-form-actions">
        <Link className="ktl-button ktl-button-secondary" href={ktl ? `/ktls/${ktl.id}` : '/ktls'}>
          Cancel
        </Link>
        <button className="ktl-button ktl-button-primary" disabled={pending}>
          {pending ? 'Saving…' : ktl ? 'Save details' : 'Save and continue'}{' '}
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </form>
  )
}
