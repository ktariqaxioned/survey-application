import { expect, test } from '@playwright/test'

test.describe('Frontend', () => {
  test('can go on homepage', async ({ page }) => {
    await page.goto('http://localhost:3000')

    await expect(page).toHaveTitle('Survey Application')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Survey Application')
    await expect(page.getByRole('link', { name: 'Open admin panel' })).toHaveAttribute(
      'href',
      '/admin',
    )
  })
})
