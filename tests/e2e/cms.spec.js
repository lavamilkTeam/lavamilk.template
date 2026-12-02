import { expect, test } from '@playwright/test';

test('a selected field updates the real preview, then reaches an independent visitor only after publishing', async ({ page, browser }) => {
  const visitor = await browser.newContext({ locale: 'en-US' });
  const site = await visitor.newPage();
  try {
    await site.goto('http://127.0.0.1:4173/about');
    const title = site.getByRole('heading', { level: 1 });
    const original = await title.innerText();
    await page.goto('/cms/');
    await page.getByLabel('编辑语言').selectOption('en');
    await page.getByLabel('预览页面').selectOption('/about');
    const preview = page.frameLocator('iframe[title="官网实时预览"]');
    const previewTitle = preview.getByRole('heading', { level: 1 });
    await expect(previewTitle).toHaveText(original);
    await previewTitle.click();
    await expect(page.getByLabel('文案', { exact: true })).toHaveValue(original);
    const replacement = 'New about page @ Lavamilk | ' + Date.now();
    await page.getByLabel('文案', { exact: true }).fill(replacement);
    await expect(previewTitle).toHaveText(replacement);
    await expect(title).toHaveText(original);
    await page.getByRole('button', { name: '保存草稿' }).click();
    await expect(title).toHaveText(original);
    await page.getByRole('button', { name: '发布到官网' }).click();
    await page.getByLabel('管理员发布密钥').fill('browser-fixture-only-publish-key');
    await page.getByRole('button', { name: '确认发布' }).click();
    await expect(page.getByRole('status')).toHaveText('已发布到官网。');
    await expect(title).toHaveText(replacement);
    await site.reload();
    await expect(title).toHaveText(replacement);
    await site.locator('header select').selectOption('zh-CN');
    await expect(title).not.toHaveText(replacement);
  } finally { await visitor.close(); }
});
