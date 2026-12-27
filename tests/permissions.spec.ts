import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { PermissionsPage } from '../pages/PermissionsPage';

/**
 * @site Navigation Context
 * -----------------------------------------------
 * Application: Multi-tenant SaaS (HumanEvolution demo target)
 * Entry:       /login
 * Happy path:  /login → /dashboard → /settings/permissions → (or) /map (geolocation feature)
 *
 * Key HTML elements & preferred selectors (prefer data-testid):
 *   - [data-testid="email-input"]              Login email field
 *   - [data-testid="password-input"]           Login password
 *   - [data-testid="submit-login"]             Login button
 *   - nav[aria-label="Main"]                   Main navigation
 *   - [data-testid="nav-settings"]             Settings link
 *   - [data-testid="nav-map"]                  Map / location feature link
 *   - [data-testid="permission-geolocation"]   Geolocation permission toggle
 *   - [data-testid="permission-notifications"] Notifications permission toggle
 *   - [data-testid="permission-clipboard"]     Clipboard permission toggle
 *   - [data-testid="permission-status"]        Status message after grant/deny
 *   - [data-testid="map-container"]            Map widget (requests geolocation)
 *
 * Known dynamic / flaky regions:
 *   - Toast notifications (role="status" or [data-testid="toast"])
 *   - Loading skeletons on dashboard widgets
 *   - Permission prompt banners that appear on first visit to map
 *   - Tenant switcher dropdown (may re-render)
 *
 * Agent / MCP notes:
 *   Prefer data-testid over CSS/XPath or text.
 *   After login, wait for main navigation marker.
 *   Permissions are granted via context.grantPermissions() before navigating to feature pages.
 *   For multi-tenant: storageState isolates per tenant; permission grants are per-context.
 * -----------------------------------------------
 */

test.describe('Browser Permissions & Context Isolation', () => {
  test.beforeEach(async ({ page }) => {
    // Documented entry point
    await page.goto('/login');
  });

  test('grant geolocation and verify status on settings page', async ({ page, context }) => {
    const loginPage = new LoginPage(page);
    const dashboard = new DashboardPage(page);
    const permissions = new PermissionsPage(page);

    // Login using preferred selectors
    await loginPage.login('demo@humanevolution.online', 'demo');
    await dashboard.waitForLoad();

    // Grant permission at context level (MCP / agent friendly)
    await context.grantPermissions(['geolocation']);

    await dashboard.goToSettings();
    // Assume /settings/permissions or similar
    await page.goto('/settings/permissions');

    await permissions.grantGeolocation();
    await expect(permissions.statusMessage).toContainText(/granted|allowed/i);
  });

  test('clipboard permission isolation across contexts', async ({ browser }) => {
    const context1 = await browser.newContext();
    const context2 = await browser.newContext();

    await context1.grantPermissions(['clipboard-read', 'clipboard-write']);
    // context2 has no clipboard permission

    const page1 = await context1.newPage();
    await page1.goto('/login');
    // ... login and exercise clipboard feature

    const page2 = await context2.newPage();
    await page2.goto('/login');

    // Demonstrate isolation: permission state is per-context
    const perm1 = await page1.evaluate(async () => {
      const result = await navigator.permissions.query({ name: 'clipboard-read' as PermissionName });
      return result.state;
    });
    const perm2 = await page2.evaluate(async () => {
      const result = await navigator.permissions.query({ name: 'clipboard-read' as PermissionName });
      return result.state;
    });

    expect(perm1).toBe('granted');
    expect(perm2).not.toBe('granted');

    await context1.close();
    await context2.close();
  });

  test('map feature requests geolocation (happy path)', async ({ page, context }) => {
    await context.grantPermissions(['geolocation'], { origin: page.url() });

    const loginPage = new LoginPage(page);
    const dashboard = new DashboardPage(page);

    await loginPage.login('demo@humanevolution.online', 'demo');
    await dashboard.waitForLoad();
    await dashboard.goToMap();

    await expect(page.getByTestId('map-container')).toBeVisible();
    // Assert no permission denied banner
    await expect(page.getByRole('alert')).not.toBeVisible();
  });
});
