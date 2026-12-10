// @ts-check
// Menu "Tính Toán" xếp theo chuyên ngành; Lubricant Mycom đã chuyển sang MYCOMselect.
const path = require('path');
const { test, expect } = require('@playwright/test');

const APP_PATH = 'file://' + path.resolve(__dirname, '..', 'AppThermoEngine.html');

test.beforeEach(async ({ page }) => { await page.goto(APP_PATH); });

test('sidebar có đủ nhóm chuyên ngành, mỗi công cụ thuộc đúng một nhóm', async ({ page }) => {
  const nav = page.locator('#tabNavDesktop');
  for (const g of ['Lạnh công nghiệp', 'HVAC & Nước', 'Cách nhiệt & Kho lạnh', 'Điện', 'Kho vận', 'Tra cứu chung']) {
    await expect(nav).toContainText(g);
  }
  // Nhóm gấp mặc định (trừ nhóm đang mở công cụ): mở hết rồi mới đếm
  for (;;) {
    const closed = nav.locator('[data-navgroup][aria-expanded="false"]');
    if (await closed.count() === 0) break;
    await closed.first().click();
  }
  const r = await page.evaluate(() => {
    const ui = window.AppThermoEngine.ui;
    const groups = new Set(ui.CALC_GROUPS.map(g => g.id));
    return {
      allGrouped: ui.CALC_SUBS.every(s => groups.has(s.group)),
      buttons: document.querySelectorAll('#tabNavDesktop .nav-subbtn').length,
      subs: ui.CALC_SUBS.length,
    };
  });
  expect(r.allGrouped).toBe(true);
  expect(r.buttons).toBe(r.subs);
});

test('nhóm chuyên ngành gấp/mở được, nhóm đang dùng mở sẵn, nhớ trạng thái sau khi tải lại', async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem('tk-nav-groups'));
  await page.reload();
  const nav = page.locator('#tabNavDesktop');
  await expect(nav.locator('[data-navgroup="refrig"]')).toHaveAttribute('aria-expanded', 'true');
  await expect(nav.locator('[data-navgroup="elec"]')).toHaveAttribute('aria-expanded', 'false');
  await expect(nav.locator('[data-calcsub="voltagedrop"]')).toHaveCount(0);
  await nav.locator('[data-navgroup="elec"]').click();
  await expect(nav.locator('[data-calcsub="voltagedrop"]')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('#tabNavDesktop [data-navgroup="elec"]')).toHaveAttribute('aria-expanded', 'true');
});

test('Dự án đứng đầu thanh tab dưới và sidebar; nút cài đặt ứng dụng nằm trong menu ⋯', async ({ page }) => {
  const bar = await page.locator('#tabBarMobile [data-tab]').evaluateAll(els => els.map(e => e.dataset.tab));
  expect(bar).toEqual(['project', 'calc', 'report']);
  const first = await page.locator('#tabNavDesktop .nav-btn').first().getAttribute('data-tab');
  expect(first).toBe('project');
  await expect(page.locator('#uiMenu #btnInstallApp')).toHaveCount(1);
});

test('Lubricant đã gỡ; link sang MYCOMselect; phiên cũ đang mở lubricant về Tra cứu', async ({ page }) => {
  const link = page.locator('#tabNavDesktop a.nav-extlink');
  await expect(link).toHaveAttribute('href', '../MYCOMselect/#dau-nap');
  const ids = await page.evaluate(() => window.AppThermoEngine.ui.CALC_SUBS.map(s => s.id));
  expect(ids).not.toContain('lubricant');
  await page.evaluate(() => {
    const A = window.AppThermoEngine;
    A.state.activeCalcSub = 'lubricant';
    A.ui.showTab('calc');
  });
  await expect(page.locator('#mainRoot')).not.toContainText('Có lỗi khi hiển thị module này');
  expect(await page.evaluate(() => window.AppThermoEngine.state.activeCalcSub)).toBe('lookup');
});
