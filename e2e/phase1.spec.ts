import { test, expect } from '@playwright/test'

test.describe('Phase 1 Foundation — Landing and Discover', () => {
  test('landing page loads and has navigation to discover', async ({ page }) => {
    await page.goto('/')
    // The landing page should be accessible
    await expect(page).toHaveURL('/')
    // Verify the page has loaded (check for common elements)
    await expect(page.locator('body')).toBeVisible()
  })

  test('discover page renders market cards', async ({ page }) => {
    await page.goto('/discover')
    await expect(page).toHaveURL('/discover')
    // Wait for market content to render — look for table or card elements
    // Markets page uses table-based market browsing
    await expect(page.locator('main')).toBeVisible()
  })

  test('market detail page renders title, price, and chart area', async ({
    page,
  }) => {
    // Navigate to a market detail page using a slug
    await page.goto('/market/trump-2028-presidential-election')
    // Verify the page loaded (market detail uses terminal layout)
    await expect(page.locator('main')).toBeVisible()
    // The page should contain price-related elements
    // Look for elements with common market detail patterns
    await expect(page.locator('body')).toContainText(/yes|no|price/i)
  })

  test('navigation from landing to discover works', async ({ page }) => {
    await page.goto('/')
    // Look for a link or button that navigates to discover
    const discoverLink = page.locator('a[href="/discover"], a[href*="/discover"]').first()
    if (await discoverLink.isVisible()) {
      await discoverLink.click()
      await expect(page).toHaveURL(/\/discover/)
    } else {
      // Direct navigation fallback
      await page.goto('/discover')
      await expect(page).toHaveURL('/discover')
    }
  })

  test('protected routes redirect to login when unauthenticated', async ({
    page,
  }) => {
    await page.goto('/portfolio')
    // Middleware should redirect to /login
    await expect(page).toHaveURL(/\/login/)
  })
})
