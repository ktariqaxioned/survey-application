import { createElement } from 'react'
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import {
  OverviewList,
  OverviewListItem,
  OverviewMetricCard,
  OverviewPanel,
  StrategyCard,
} from '@/components/ktl/OverviewCards'

afterEach(cleanup)

describe('Overview UI components', () => {
  it('keeps metric labels, counts, and drill-down destinations accessible', () => {
    render(
      createElement(OverviewMetricCard, {
        label: 'Reviews due',
        count: 3,
        description: 'Profiled more than 12 months ago',
        href: '/ktls?status=review-due',
      }),
    )
    const link = screen.getByRole('link', { name: /Reviews due 3/ })
    expect(link.getAttribute('href')).toBe('/ktls?status=review-due')
  })

  it('keeps strategic action destinations and headings accessible', () => {
    render(
      createElement(StrategyCard, {
        action: 'activate',
        label: 'Activate',
        count: 2,
        description: 'High influence and advocacy',
        href: '/map?action=activate',
      }),
    )
    expect(screen.getByRole('link', { name: /Activate 2/ }).getAttribute('href')).toBe(
      '/map?action=activate',
    )
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('Activate')
  })

  it('retains named sections and list semantics', () => {
    render(
      createElement(OverviewPanel, {
        id: 'roles-heading',
        title: 'Roles KTLs may suit',
        children: createElement(OverviewList, {
          children: createElement(OverviewListItem, { children: 'Trainer' }),
        }),
      }),
    )
    const section = screen.getByRole('region', { name: 'Roles KTLs may suit' })
    expect(within(section).getByRole('listitem').textContent).toBe('Trainer')
  })
})
