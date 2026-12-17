import { test, expect } from './fixture.js';

test('a full manual manoeuvre awards a car, which can be driven immediately and restored', async ({
  page,
}, info) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 960, height: 640 });
  // Control elapsed browser time, not car state, scoring or storage.
  await page.addInitScript(() => {
    const schedule = requestAnimationFrame.bind(window);
    let now, frame;
    window.requestAnimationFrame = (cb) => {
      if (cb.name !== 'frame') return schedule(cb);
      if (frame) {
        frame = cb;
        return 0;
      }
      return schedule((t) => {
        now = t;
        if (window.holdDriveClock) frame = cb;
        cb(t);
      });
    };
    window.driveTicks = (ticks) => {
      while (ticks > 0) {
        const n = Math.min(119, ticks);
        now += (n * 1000) / 120;
        frame(now);
        ticks -= n;
      }
    };
  });
  await page.goto('/');
  await page.locator('#setup[open]').waitFor();
  await page.locator('[data-vehicle=coupe]').click();
  await expect(page.locator('#start')).toBeDisabled();
  await page.locator('#return-car').click();
  await page.locator('#start').click();
  await page.evaluate(() => {
    window.holdDriveClock = true;
  });
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  await page.evaluate(() => {
    const click = (id) => document.getElementById(id).click();
    const brake = (on) =>
      window.dispatchEvent(
        new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 's' }),
      );
    const reverse = (ticks, steer) => {
      if (steer) click(steer);
      brake(true);
      window.driveTicks(72);
      brake(false);
      window.driveTicks(ticks);
      brake(true);
      window.driveTicks(24);
    };
    click('gear-reverse');
    reverse(217);
    reverse(877, 'full-right');
    reverse(686, 'center');
    reverse(881, 'full-left');
    click('gear-park');
    brake(false);
    window.driveTicks(24);
    click('finish');
  });
  await expect(page.locator('#reward')).toContainText('雙門跑車');
  await page.screenshot({ path: info.outputPath('reward.png') });
  await page.locator('#reward').click();
  await page.evaluate(() => window.driveTicks(12));
  expect(await page.evaluate(() => window.parkingDiagnostics)).toMatchObject({
    course: 'garage',
    vehicle: 'coupe',
  });
  await page.reload();
  await expect(page.locator('#garage-progress')).toContainText('3 / 7');
  await expect(page.locator('#vehicle-name')).toHaveText('雙門跑車');
});

test('all venues and stations switch in place without loading assets or losing a parked position', async ({
  page,
}, info) => {
  test.setTimeout(120000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.goto('/');
  await page.locator('#setup[open]').waitFor();
  await page.locator('[data-vehicle=hatch]').click();
  await page.locator('#camera-choice').selectOption('chase');
  await page.locator('#start').click();
  await page.waitForFunction(
    () => window.parkingDiagnostics.vehicle === 'hatch',
  );
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.keyboard.press('f');
  await page.waitForFunction(() => window.parkingDiagnostics.z > 6.1);
  await page.keyboard.down('s');
  await expect(page.locator('#speed')).toHaveText('0.0');
  await page.keyboard.press('p');
  await page.keyboard.up('s');
  const z = await page.evaluate(() => window.parkingDiagnostics.z);
  for (const venue of ['city', 'country', 'exam']) {
    await page.locator('#travel').click();
    await page.locator('#map-venues [data-venue=' + venue + ']').click();
    await page.waitForFunction(
      (id) => window.parkingDiagnostics.venue === id,
      venue,
    );
    expect(await page.evaluate(() => window.parkingDiagnostics.z)).toBeCloseTo(
      z,
      5,
    );
    await page.screenshot({ path: info.outputPath(venue + '.png') });
  }
  for (const id of [
    'garage',
    's-curve',
    'uturn-two',
    'uturn-four',
    'parallel',
  ]) {
    await page.locator('#travel').click();
    await page.locator('[data-station=' + id + ']').click();
    await page.waitForFunction(
      (kind) => window.parkingDiagnostics.course === kind,
      id,
    );
    await expect(page.locator('#gear-label')).toHaveText('P 停車');
    expect(await page.evaluate(() => window.parkingDiagnostics)).toMatchObject({
      stations: 5,
      vehicle: 'hatch',
    });
  }
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
});
