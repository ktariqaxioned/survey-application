'use client'

import Link from 'next/link'
import { useActionState, useMemo, useState } from 'react'
import type { Ktl, KtlMarket, KtlReferenceList } from '@/payload-types'
import { saveKTLDetails, type KTLFormState } from './actions'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { hubButton, hubField, hubSelectTrigger } from '@/components/ktl/variants'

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

const fieldWrap = 'flex w-full min-w-0 flex-col items-stretch gap-1.5 text-[13px] leading-normal font-bold text-[#101114]'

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
  const defaultSpecialty = String(
    specialtyID ??
      specialties.find((item) => item.label === 'Plastic Surgeon')?.id ??
      specialties[0]?.id ??
      '',
  )
  const defaultMarket = String(marketID ?? availableMarkets[0]?.id ?? '')
  const [domain, setDomain] = useState(ktl?.domain ?? 'gain')
  const [tier, setTier] = useState(ktl?.tier ?? 'lt')
  const domainOptions = useMemo(() => {
    const options: [string, string][] = DOMAINS.map(([value, label]) => [value, label])
    if (ktl?.domain === 'both') options.push(['both', 'Both · GAIN and SKIN'])
    return options
  }, [ktl?.domain])
  const questionsCopy = questionCount
    ? `Every KTL is asked all ${questionCount} questions. Questions that don't count for their domain are marked and left out of the scores.`
    : "Every KTL is asked all profile questions. Questions that don't count for their domain are marked and left out of the scores."
  const specialtyItems = specialties.map((item) => ({
    value: String(item.id),
    label: item.label,
  }))
  const marketItems = availableMarkets.map((item) => ({
    value: String(item.id),
    label: item.name,
  }))
  const classificationItems = CLASSIFICATIONS.map(([value, label]) => ({ value, label }))

  return (
    <form action={action} className="border border-[#d6d6d6] bg-white p-[30px]">
      <input type="hidden" name="id" value={ktl?.id ?? ''} />
      {!ktl && <input type="hidden" name="dateOfProfiling" value={selectedDate} />}
      {state.error && (
        <Alert
          variant="destructive"
          className="mb-[18px] rounded-none border-[#d7b0b0] bg-[#faf2f2] px-3.5 py-3 text-[#7a2424]"
        >
          <AlertDescription className="text-[#7a2424]">{state.error}</AlertDescription>
        </Alert>
      )}
      <div className="grid grid-cols-2 gap-5 max-[900px]:grid-cols-1">
        <div className={cn(fieldWrap, 'col-span-full')}>
          <Label htmlFor="ktl-name">Name of KTL</Label>
          <Input
            id="ktl-name"
            name="name"
            required
            defaultValue={ktl?.name ?? ''}
            autoComplete="off"
            className={cn(hubField, 'max-w-[calc(50%-10px)] max-[900px]:max-w-none')}
            aria-invalid={Boolean(state.fieldErrors?.name)}
            aria-describedby={state.fieldErrors?.name ? 'ktl-name-error' : undefined}
          />
          {state.fieldErrors?.name && (
            <small id="ktl-name-error" className="text-xs font-semibold text-[#7a2424]" role="alert">
              {state.fieldErrors.name}
            </small>
          )}
        </div>
        <div className={fieldWrap}>
          <Label htmlFor="ktl-specialty">Specialty</Label>
          <Select
            name="specialty"
            required
            defaultValue={defaultSpecialty}
            items={specialtyItems}
          >
            <SelectTrigger
              id="ktl-specialty"
              className={hubSelectTrigger}
              aria-invalid={Boolean(state.fieldErrors?.specialty)}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-none" alignItemWithTrigger={false}>
              {specialtyItems.map((item) => (
                <SelectItem key={item.value} value={item.value} className="rounded-none">
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {state.fieldErrors?.specialty && (
            <small className="text-xs font-semibold text-[#7a2424]" role="alert">
              {state.fieldErrors.specialty}
            </small>
          )}
        </div>
        <div className={fieldWrap}>
          <Label htmlFor="ktl-market">Market</Label>
          <Select
            name="market"
            required
            defaultValue={defaultMarket}
            items={marketItems}
            disabled={Boolean(ktl)}
          >
            <SelectTrigger
              id="ktl-market"
              className={hubSelectTrigger}
              aria-invalid={Boolean(state.fieldErrors?.market)}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-none" alignItemWithTrigger={false}>
              {marketItems.map((item) => (
                <SelectItem key={item.value} value={item.value} className="rounded-none">
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {ktl && (
            <>
              <input type="hidden" name="market" value={marketID} />
              <em className="text-xs leading-4 font-normal text-[#646464] not-italic">
                Market changes are managed by an administrator.
              </em>
            </>
          )}
          {state.fieldErrors?.market && (
            <small className="text-xs font-semibold text-[#7a2424]" role="alert">
              {state.fieldErrors.market}
            </small>
          )}
        </div>
        <div className={fieldWrap}>
          <Label htmlFor="ktl-institution">Institution</Label>
          <Input
            id="ktl-institution"
            name="institution"
            required
            defaultValue={ktl?.institution ?? ''}
            className={hubField}
            aria-invalid={Boolean(state.fieldErrors?.institution)}
          />
          {state.fieldErrors?.institution && (
            <small className="text-xs font-semibold text-[#7a2424]" role="alert">
              {state.fieldErrors.institution}
            </small>
          )}
        </div>
        {ktl && (
          <div className={fieldWrap}>
            <Label htmlFor="ktl-date">Date of profiling</Label>
            <Input
              id="ktl-date"
              type="date"
              name="dateOfProfiling"
              required
              defaultValue={selectedDate}
              className={hubField}
              aria-invalid={Boolean(state.fieldErrors?.dateOfProfiling)}
            />
            {state.fieldErrors?.dateOfProfiling && (
              <small className="text-xs font-semibold text-[#7a2424]" role="alert">
                {state.fieldErrors.dateOfProfiling}
              </small>
            )}
          </div>
        )}
      </div>
      <fieldset className="mt-5 min-w-0 border-0 p-0">
        <legend className="mb-2 p-0 text-[13px] font-bold text-[#101114]">
          Domain: where does the individual create greatest value?
        </legend>
        <div className="flex flex-wrap items-center gap-2.5">
          {domainOptions.map(([value, label]) => (
            <Label
              key={value}
              className={cn(
                'inline-flex min-h-10 cursor-pointer items-center gap-1.5 border border-[#737477] bg-white px-3 text-sm leading-normal font-normal text-[#181b21]',
                domain === value && 'border-[#181b21] bg-[#e0e8f8]',
              )}
            >
              <input
                type="radio"
                name="domain"
                value={value}
                className="m-0 size-4 accent-[#1a73e8]"
                checked={domain === value}
                onChange={() => {
                  setDomain(value as typeof domain)
                  if (value === 'skin' && tier === 'ascent') setTier('lt')
                }}
              />
              {label}
            </Label>
          ))}
        </div>
        <p className="mt-1.5 text-xs leading-4 font-normal text-[#646464]">{questionsCopy}</p>
        {state.fieldErrors?.domain && (
          <small className="text-xs font-semibold text-[#7a2424]" role="alert">
            {state.fieldErrors.domain}
          </small>
        )}
      </fieldset>
      <div className={cn(fieldWrap, 'mt-5')}>
        <Label htmlFor="ktl-tier">KTL classification (current)</Label>
        <Select
          name="tier"
          required
          value={tier}
          items={classificationItems}
          onValueChange={(value) => {
            if (value) setTier(value as typeof tier)
          }}
        >
          <SelectTrigger
            id="ktl-tier"
            className={hubSelectTrigger}
            aria-invalid={Boolean(state.fieldErrors?.tier)}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="rounded-none" alignItemWithTrigger={false}>
            {CLASSIFICATIONS.map(([value, label]) => (
              <SelectItem
                key={value}
                value={value}
                className="rounded-none"
                disabled={value === 'ascent' && domain === 'skin'}
              >
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <em className="text-xs leading-4 font-normal text-[#646464] not-italic">
          What role does the individual play in the ecosystem? ASCENT is for GAIN only.
        </em>
        {state.fieldErrors?.tier && (
          <small className="text-xs font-semibold text-[#7a2424]" role="alert">
            {state.fieldErrors.tier}
          </small>
        )}
      </div>
      <div className="mt-7 flex flex-wrap justify-end gap-2.5">
        <Link
          className={cn(
            'inline-flex items-center justify-center no-underline',
            hubButton({ tone: 'outline' }),
          )}
          href={ktl ? `/ktls/${ktl.id}` : '/ktls'}
        >
          Cancel
        </Link>
        <Button type="submit" className={hubButton()} disabled={pending}>
          {pending ? 'Saving…' : ktl ? 'Save details' : 'Save and start profile'}
        </Button>
      </div>
    </form>
  )
}
