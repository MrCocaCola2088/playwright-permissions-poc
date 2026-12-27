import { Page, Locator } from '@playwright/test';

export class PermissionsPage {
  readonly page: Page;
  readonly geolocationToggle: Locator;
  readonly notificationsToggle: Locator;
  readonly clipboardToggle: Locator;
  readonly statusMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.geolocationToggle = page.getByTestId('permission-geolocation');
    this.notificationsToggle = page.getByTestId('permission-notifications');
    this.clipboardToggle = page.getByTestId('permission-clipboard');
    this.statusMessage = page.getByTestId('permission-status');
  }

  async grantGeolocation() {
    await this.geolocationToggle.click();
  }

  async getStatus() {
    return this.statusMessage.textContent();
  }
}
