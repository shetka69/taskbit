import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('добавление, отметка, снятие отметки, удаление и отмена', async ({ page }) => {
  const title = 'Проверить сборку'
  const field = page.getByRole('textbox')
  const task = page.getByRole('checkbox', { name: title })
  const remove = page.getByRole('button', { name: 'Удалить «' + title + '»' })
  await field.fill('  ' + title + '  ')
  await field.press('Enter')
  await expect(field).toHaveValue('')
  await page.reload()
  await task.check()
  await page.reload()
  await expect(task).toBeChecked()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50')
  await task.uncheck()
  await remove.click()
  await expect(task).toHaveCount(0)
  await page.getByRole('button', { name: 'Отменить' }).click()
  await expect(task).not.toBeChecked()
  await remove.click()
  await page.reload()
  await expect(task).toHaveCount(0)
})

test('фильтры и добавление с кнопки', async ({ page }) => {
  await page.evaluate(() => document.fonts.ready)
  const filter = page.getByRole('button', { name: /Активные/ })
  const y = (await filter.boundingBox())!.y
  await filter.click()
  await expect(page.getByRole('checkbox')).toHaveCount(3)
  expect((await filter.boundingBox())!.y).toBe(y)
  // The checked row immediately leaves the active filter.
  await page.getByRole('checkbox').first().click()
  await expect(page.getByRole('checkbox')).toHaveCount(2)
  await page.getByRole('button', { name: /Выполненные/ }).click()
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(3)
  await page.getByRole('textbox').fill('Новая')
  await page.getByRole('button', { name: 'Добавить' }).click()
  await expect(page.getByRole('checkbox', { name: 'Новая' })).toBeVisible()
})

test('пустой список, пробелы и длинный текст', async ({ page }) => {
  const remove = page.getByRole('button', { name: /^Удалить/ })
  for (let i = 0; i < 5; i++) await remove.first().click()
  await page.reload()
  const field = page.getByRole('textbox')
  await field.fill('   ')
  await field.press('Enter')
  await expect(page.getByText('Добавьте первую задачу')).toBeVisible()
  await field.fill('Я'.repeat(300))
  await field.press('Enter')
  await expect(page.getByRole('checkbox')).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('настройки сохраняются', async ({ page }) => {
  await page.getByRole('button', { name: 'Светлая тема' }).click()
  await page.getByRole('button', { name: 'Включить звук' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Выключить звук' }).click()
  await page.getByRole('button', { name: 'Тёмная тема' }).click()
  await expect(page.getByRole('button', { name: 'Светлая тема' })).toBeVisible()
})

test('работает без доступа к хранилищу', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw Error('blocked') } })
  })
  await page.reload()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.getByRole('textbox').fill('Заметка')
  await page.getByRole('textbox').press('Enter')
  await expect(page.getByRole('checkbox', { name: 'Заметка' })).toBeVisible()
})
