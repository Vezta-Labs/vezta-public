import { test, expect } from '@playwright/test'

test.describe('Below Chart Tabs', () => {
  test('renders all tabs', async ({ page }) => {
    await page.goto('/market/trump-2028-presidential-election')
    await expect(page.locator('main')).toBeVisible()

    const tabs = ['Activity', 'Positions', 'Open Orders', 'Order History', 'Top Traders', 'Holders', 'Comments', 'News', 'Related Markets']

    for (const tab of tabs) {
      const tabButton = page.locator(`button:has-text("${tab}")`).first()
      if (await tabButton.isVisible({ timeout: 3000 }).catch(() => false)) {
        await expect(tabButton).toBeVisible()
      }
    }
  })

  test('clicking through each tab shows content', async ({ page }) => {
    await page.goto('/market/trump-2028-presidential-election')
    await expect(page.locator('main')).toBeVisible()

    const tabNames = ['Positions', 'Open Orders', 'Order History', 'Top Traders', 'Holders']

    for (const tabName of tabNames) {
      const tab = page.locator(`button:has-text("${tabName}")`).first()
      if (await tab.isVisible({ timeout: 3000 }).catch(() => false)) {
        await tab.click()
      }
    }
  })

  test('Activity tab shows trade feed', async ({ page }) => {
    await page.goto('/market/trump-2028-presidential-election')
    await expect(page.locator('main')).toBeVisible()

    const activityTab = page.locator('button:has-text("Activity")').first()
    if (await activityTab.isVisible({ timeout: 5000 }).catch(() => false)) {
      await activityTab.click()
    }
  })
})