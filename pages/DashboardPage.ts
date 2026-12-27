import { Page, Locator } from '@playwright/test';

export class DashboardPage {
  readonly page: Page;
  readonly mainNav: Locator;
  readonly settingsLink: Locator;
  readonly mapFeatureLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.mainNav = page.getByRole('navigation', { name: 'Main' });
    this.settingsLink = page.getByTestId('nav-settings');
    this.mapFeatureLink = page.getByTestId('nav-map');
  }

  async waitForLoad() {
    await this.mainNav.waitFor({ state: 'visible' });
  }

  async goToSettings() {
    await this.settingsLink.click();
  }

  async goToMap() {
    await this.mapFeatureLink.click();
  }
}
