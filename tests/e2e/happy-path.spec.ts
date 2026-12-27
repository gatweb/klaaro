import { test, expect } from '@playwright/test';

test.describe('Klaaro E2E Happy Path', () => {
    test('should allow a user to navigate and see the landing page', async ({ page }) => {
        // Start from the index page (the baseURL is set in playwright.config.ts)
        await page.goto('/fr');

        // The landing page should contain "Klaaro"
        await expect(page).toHaveTitle(/Klaaro/);

        // Check for main CTA
        const startButton = page.getByRole('link', { name: 'Essayer la démo' });
        await expect(startButton).toBeVisible();
    });

    test('should show login page', async ({ page }) => {
        await page.goto('/fr/login');

        // Check for login title
        await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();

        // Check for form elements
        await expect(page.locator('input[name="email"]')).toBeVisible();
        await expect(page.locator('input[name="password"]')).toBeVisible();
    });

    test('should run the public demo without an account', async ({ page }) => {
        await page.goto('/fr/demo');
        await page.getByRole('button', { name: 'Facture avec une erreur' }).click();
        await page.getByRole('button', { name: 'Lire cette facture' }).click();

        // Le total imprimé est faux : pas de fichier tant que l'utilisateur n'a pas tranché
        await expect(page.getByText('Cette facture se contredit')).toBeVisible({ timeout: 60_000 });
        await expect(page.getByRole('button', { name: 'Télécharger le fichier UBL' })).toHaveCount(0);

        await page.getByRole('button', { name: 'Utiliser le total des lignes' }).click();
        const download = page.waitForEvent('download');
        await page.getByRole('button', { name: 'Télécharger le fichier UBL' }).click();
        expect((await download).suggestedFilename()).toBe('26-1093.xml');
    });
});
