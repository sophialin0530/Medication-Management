const { chromium } = require('playwright');
const path = require('path');
const { pathToFileURL } = require('url');

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  });
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(5000);
  const target = pathToFileURL(path.join(__dirname, '服药管理_小程序版_V2.html')).href;
  await page.goto(target);

  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.getByRole('button', { name: /药箱/ }).click();
  await page.getByRole('button', { name: /添加药品/ }).first().click();
  await page.getByText('手动添加', { exact: true }).click();
  await page.locator('#realName').fill('测试药品');
  await page.locator('#spec').fill('5mg');
  await page.locator('#form').fill('胶囊剂');
  await page.getByRole('button', { name: /自定义/ }).click();
  const preservedAfterCustomAlias = {
    realName: await page.locator('#realName').inputValue(),
    spec: await page.locator('#spec').inputValue(),
    form: await page.locator('#form').inputValue()
  };
  await page.locator('#alias').fill('测试别名');
  await page.getByRole('button', { name: '保存并继续' }).click();
  await page.locator('#unit').selectOption({ label: '粒' });
  await page.locator('#newTime').fill('17:00');
  await page.getByRole('button', { name: '添加时间' }).click();
  await page.locator('[data-act="toggle-stock"]').click();
  await page.locator('#stockQty').fill('5');
  await page.locator('#stockThreshold').fill('2');
  await page.getByRole('button', { name: '保存并开启提醒' }).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(__dirname, 'V2_medicine_card_preview.png'), fullPage: false });
  await page.getByRole('button', { name: /今日/ }).click();
  await page.screenshot({ path: path.join(__dirname, 'V2_timeline_preview.png'), fullPage: false });
  await page.getByRole('button', { name: /已服用/ }).click();
  await page.locator('#actualTime').fill('10:02');
  await page.getByRole('button', { name: '一般' }).click();
  await page.getByRole('button', { name: '完成' }).click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: /我的/ }).click();
  await page.getByText('亲友协同', { exact: true }).click();
  await page.getByRole('button', { name: '返回' }).click();
  await page.getByText('隐私与通知', { exact: true }).click();
  await page.getByRole('button', { name: '暗号' }).click();

  await page.screenshot({ path: path.join(__dirname, 'V2_privacy_preview.png'), fullPage: false });
  const result = {
    title: await page.title(),
    viewport: await page.viewportSize(),
    currentHeading: await page.locator('#title').textContent(),
    externalMode: await page.getByRole('button', { name: '暗号' }).getAttribute('class'),
    preservedAfterCustomAlias,
    stored: await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('medv3_user_web'));
      const m = s.meds[0];
      return {
        version: s.version,
        times: m.scheduleV3.times,
        stockQty: m.stockQty,
        unit: m.unit,
        actualTime: new Date(s.checkins[m.id][0].ts).toTimeString().slice(0, 5),
        feeling: s.checkins[m.id][0].feeling
      };
    }),
    pageErrors: errors
  };
  console.log(JSON.stringify(result, null, 2));
  await browser.close();
  if (errors.length) process.exitCode = 1;
})();
