// A reader's input as real events, shared by the stage tests and the fuzzer.
import type { Page } from "@playwright/test";

/** Waits one frame, so the page has handled an event it was just sent. */
export const frame = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(r)));

// Playwright's wheel is in device pixels, and a phone's page sees it divided
// by the pixel ratio (100 became 38 on a Pixel 7), so it is scaled up to send
// the CSS pixels asked for.
export const wheel = async (page: Page, dy: number) => {
  const dpr = await page.evaluate(() => devicePixelRatio);
  await page.mouse.move(100, 100);
  await page.mouse.wheel(0, dy * dpr);
  await frame(page);
};

export const press = async (page: Page, key: string) => {
  await page.keyboard.press(key);
  await frame(page);
};

/** A vertical swipe by synthetic touch events, from y0 to y1 in four moves. */
export const swipe = (page: Page, y0: number, y1: number) =>
  page.evaluate(
    ({ y0, y1 }) => {
      const fire = (type: string, y: number) => {
        const touch = new Touch({ identifier: 1, target: document.body, clientX: 100, clientY: y });
        const list = type === "touchend" ? [] : [touch];
        document.body.dispatchEvent(
          new TouchEvent(type, { touches: list, targetTouches: list, changedTouches: [touch], bubbles: true, cancelable: true }),
        );
      };
      fire("touchstart", y0);
      for (let i = 1; i <= 4; i++) fire("touchmove", y0 + ((y1 - y0) * i) / 4);
      fire("touchend", y1);
    },
    { y0, y1 },
  );
