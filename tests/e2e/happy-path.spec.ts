import { test, expect } from '@playwright/test';

test.describe('Klaaro E2E Happy Path', () => {
    test('should allow a user to navigate and see the landing page', async ({ page }) => {
        // Start from the index page (the baseURL is set in playwright.config.ts)
        await page.goto('/fr');

        // The landing page should contain "Klaaro"
        await expect(page).toHaveTitle(/Klaaro/);

        // Check for main CTA
        const startButton = page.getByRole('link', { name: /Commencer/i }).first();
        await expect(startButton).toBeVisible();
    });

    test('should show login page', async ({ page }) => {
        await page.goto('/fr/login');

        // Check for login title
        await expect(page.getByText(/Connectez-vous/i)).toBeVisible();

        // Check for form elements
        await expect(page.locator('input[name="email"]')).toBeVisible();
        await expect(page.locator('input[name="password"]')).toBeVisible();
    });
});
