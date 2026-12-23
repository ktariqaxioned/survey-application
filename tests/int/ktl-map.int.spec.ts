import { createElement } from 'react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { MapExplorer } from '@/app/(frontend)/(app)/map/MapExplorer'
import {
  cutoffPosition,
  groupMapScores,
  mapBounds,
  mapScore,
  quadrantPosition,
  scorePosition,
} from '@/app/(frontend)/(app)/map/map-data'

afterEach(cleanup)

const props = {
  entries: [
    {
      id: 1,
      name: 'Dr Ada',
      domain: 'gain' as const,
      tier: 'lt' as const,
      institution: 'Clinic A',
      specialty: 1,
      marketLabel: 'France',
      result: {
        totals: { influence: 12, advocacy: 10 },
        maxima: { influence: 24, advocacy: 20 },
        action: 'activate',
        archetypes: { trainer: { qualifies: true, score: 6 } },
      },
    },
    {
      id: 2,
      name: 'Dr Ben',
      domain: 'skin' as const,
      tier: 'apex' as const,
      institution: 'Clinic B',
      specialty: 1,
      marketLabel: 'Germany',
      result: {
        totals: { influence: 12, advocacy: 10 },
        action: 'activate',
        archetypes: { trainer: { qualifies: false, score: 2 } },
      },
    },
    {
      id: 3,
      name: 'Dr Chen',
      domain: 'both' as const,
      tier: 'lt' as const,
      institution: 'Clinic C',
      specialty: 1,
      marketLabel: 'France',
      result: {
        totals: { influence: 0, advocacy: 0 },
        action: 'monitor',
        archetypes: { trainer: { qualifies: true, score: 4 } },
      },
    },
  ],
  markets: ['France', 'Germany'],
  archetypes: [{ key: 'trainer', label: 'Trainer', description: 'Provides training' }],
  actions: [
    { key: 'activate', label: 'Activate', description: 'Activate profile' },
    { key: 'monitor', label: 'Monitor', description: 'Monitor profile' },
  ],
  thresholds: { influence: 12, advocacy: 10 },
  initialAction: '',
  initialArchetype: '',
}

describe('KTL map', () => {
  it('groups identical score pairs and ignores missing or invalid scores', () => {
    const groups = groupMapScores([
      ...props.entries,
      { ...props.entries[0], id: 4, result: { totals: { influence: NaN, advocacy: 2 } } },
    ])
    expect(groups.map((group) => group.entries.map((entry) => entry.id))).toEqual([[1, 2], [3]])
    expect(mapScore({})).toBeNull()
    expect(mapScore({ totals: { influence: 0, advocacy: 0 } })).toEqual({
      influence: 0,
      advocacy: 0,
    })
  })

  it('uses stable raw score bounds and places the threshold score on the high side', () => {
    expect(mapBounds(props.entries, props.thresholds)).toEqual({ influence: 24, advocacy: 20 })
    expect(scorePosition(12, 24)).toBeGreaterThan(cutoffPosition(12, 24))
    expect(scorePosition(11, 24)).toBeLessThan(cutoffPosition(12, 24))
  })

  it('centres the cutoffs while preserving ordering on each side', () => {
    expect(quadrantPosition(6, 7, 24)).toBeLessThan(50)
    expect(quadrantPosition(7, 7, 24)).toBeGreaterThan(50)
    expect(quadrantPosition(18, 7, 24)).toBeGreaterThan(quadrantPosition(7, 7, 24))
    expect(quadrantPosition(0, 0, 24)).toBeGreaterThan(50)
    expect(quadrantPosition(24, 24, 24)).toBeGreaterThan(50)
  })

  it('shows roles in the prototype order regardless of database order', () => {
    render(
      createElement(MapExplorer, {
        ...props,
        initialArchetype: 'trainer',
        archetypes: [
          { key: 'business', label: 'Business Adviser', description: 'Business' },
          { key: 'research', label: 'Research Partner', description: 'Research' },
          ...props.archetypes,
        ],
      }),
    )
    const headings = within(screen.getByRole('region', { name: 'List by role' })).getAllByRole(
      'heading',
      { level: 2 },
    )
    expect(headings.map((h) => h.textContent)).toEqual([
      'Trainer',
      'Research Partner',
      'Business Adviser',
    ])
  })

  it('opens overlapping profiles, filters the map and carries filters into both lists', () => {
    render(createElement(MapExplorer, props))
    fireEvent.click(screen.getByRole('button', { name: /2 KTLs: Dr Ada, Dr Ben/ }))
    expect(screen.getByRole('link', { name: 'Dr Ada' }).getAttribute('href')).toBe('/ktls/1')
    expect(screen.getByRole('link', { name: 'Dr Ben' }).getAttribute('href')).toBe('/ktls/2')
    fireEvent.change(screen.getByLabelText('Market'), { target: { value: 'France' } })
    expect(screen.queryByRole('button', { name: /Dr Ben/ })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Dr Ada' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'List by strategic importance' }))
    expect(screen.getByRole('link', { name: 'Dr Ada' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Dr Ben' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'List by role' }))
    expect(screen.getByRole('link', { name: 'Dr Chen' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(
      within(screen.getByRole('region', { name: 'List by role' })).queryByRole('link', {
        name: 'Dr Ben',
      }),
    ).toBeNull()
  })

  it('opens the relevant list when linked from a role or action', () => {
    render(createElement(MapExplorer, { ...props, initialArchetype: 'trainer' }))
    expect(screen.getByRole('button', { name: 'List by role' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    expect(screen.queryByRole('link', { name: 'Dr Ben' })).toBeNull()
  })
})
