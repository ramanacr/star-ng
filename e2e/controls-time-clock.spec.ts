import { expect, Page, test } from '@playwright/test';
import { collectErrors, example, openPage } from './support';

// The clock face of the time picker (`timePanel="clock"`), on the docs example "Clock face".

async function openClock(page: Page, name: string) {
  await openPage(page, '/controls/time-picker', 'Time picker');
  const live = example(page, 'Clock face');
  await live
    .getByRole('button', { name: 'Choose time' })
    .nth(name === 'Shift' ? 1 : 0)
    .click();
  const dial = page.getByRole('slider');
  await expect(dial).toBeFocused();
  return { live, dial };
}

/** A pointer at an angle (degrees from 12 o'clock) and a distance (fraction of the radius). */
async function pointAt(
  page: Page,
  dial: ReturnType<Page['getByRole']>,
  angle: number,
  distance: number,
) {
  const box = (await dial.boundingBox())!;
  const rad = (angle * Math.PI) / 180;
  const r = (box.width / 2) * distance;
  return {
    x: box.x + box.width / 2 + r * Math.sin(rad),
    y: box.y + box.height / 2 - r * Math.cos(rad),
  };
}

test.describe('time picker clock face', () => {
  test('a pick sets the hour and moves on to the minutes; a drag sets the minutes', async ({
    page,
  }) => {
    const errors = collectErrors(page);
    const { live, dial } = await openClock(page, 'Shift');
    await expect(dial).toHaveAttribute('aria-label', 'Hour');
    // 4 o'clock on the inner ring: 16.
    const hour = await pointAt(page, dial, 120, 0.5);
    await page.mouse.click(hour.x, hour.y);
    await expect(live.getByRole('status')).toContainText('Shift: 16:05');
    await expect(dial).toHaveAttribute('aria-label', 'Minute');
    // Drag from 15 to 45 minutes, round the dial.
    const from = await pointAt(page, dial, 90, 0.8);
    const to = await pointAt(page, dial, 270, 0.8);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move((from.x + to.x) / 2, from.y + 60, { steps: 5 });
    await page.mouse.move(to.x, to.y, { steps: 5 });
    await page.mouse.up();
    await expect(live.getByRole('status')).toContainText('Shift: 16:45');
    await page.keyboard.press('ArrowUp');
    await expect(live.getByRole('status')).toContainText('Shift: 16:50');
    await page.keyboard.press('Escape');
    await expect(dial).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('12-hour clock: the period buttons switch between morning and afternoon', async ({
    page,
  }) => {
    const { live } = await openClock(page, 'Alarm');
    await page.getByRole('button', { name: 'PM', exact: true }).click();
    await expect(live.getByRole('status')).toContainText('Alarm: 20:30');
    await expect(page.getByRole('button', { name: 'PM', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
