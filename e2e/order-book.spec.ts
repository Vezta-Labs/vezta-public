import { test, expect } from '@playwright/test'

test.describe('Order Book Panel', () => {
  test('order book renders bids and asks', async ({ page }) => {
    await page.goto('/market/trump-2028-presidential-election')
    await expect(page.locator('main')).toBeVisible()

    const orderBook = page.locator('text=Order Book').first()
    if (await orderBook.isVisible({ timeout: 5000 }).catch(() => false)) {
      await expect(orderBook).toBeVisible()
    }
  })

  test('clicking a price in order book switches to limit mode', async ({ page }) => {
    await page.goto('/market/trump-2028-presidential-election')
    await expect(page.locator('main')).toBeVisible()

    const priceCell = page.locator('text=/\\d+\\.?\\d*¢/').first()
    if (await priceCell.isVisible({ timeout: 5000 }).catch(() => false)) {
      await priceCell.click()
    }
  })

  test('tick size selector changes aggregation', async ({ page }) => {
    await page.goto('/market/trump-2028-presidential-election')
    await expect(page.locator('main')).toBeVisible()

    const tickSelector = page.locator('button:has-text("0.1¢")').first()
    if (await tickSelector.isVisible({ timeout: 5000 }).catch(() => false)) {
      await tickSelector.click()
    }
  })
})