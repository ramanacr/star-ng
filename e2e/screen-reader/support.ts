import { orcaKeyCodeCommands } from '@guidepup/guidepup';
import { screenReaderTest, type ScreenReaderPlaywright } from '@guidepup/playwright';
import { expect, type Locator, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { waitForSettledPage } from '../support';

/** The screen reader that Guidepup starts on this operating system. */
export const SCREEN_READER: 'nvda' | 'voiceover' | 'orca' =
  process.platform === 'win32' ? 'nvda' : process.platform === 'darwin' ? 'voiceover' : 'orca';

/**
 * Records every phrase that a command causes, not only the first one (the default, `'initial'`).
 * A control in a group is spoken in parts: NVDA says "Plan, grouping", then "Team, radio button,
 * checked, 2 of 3".
 */
const CAPTURE_ALL = { capture: true } as const;

/**
 * Drives the page through the screen reader and records what it speaks. Each step starts with an
 * empty phrase log, so an assertion sees only the speech of that step. The whole transcript is
 * attached to the test result (`spoken.txt`), so a failure shows what was said instead.
 */
export class Speech {
  private readonly transcript: string[] = [];
  private label = '';

  constructor(
    readonly page: Page,
    readonly screenReader: ScreenReaderPlaywright,
  ) {}

  /** Opens a docs page and moves the screen reader into its content. */
  async open(path: string): Promise<void> {
    await this.page.goto(path);
    await waitForSettledPage(this.page);
    if (SCREEN_READER === 'orca') await this.navigateOrcaToWebContent();
    else await this.navigateToWebContent();
    await this.begin(`open ${path}`);
  }

  /**
   * Moves focus to `target` with the Tab key of the screen reader: the element before it gets the
   * focus first (Shift+Tab from the target, sent to the browser, not through the screen reader),
   * then the screen reader presses Tab. This is how a user reaches the control, so the screen
   * reader announces it as it would for them.
   */
  async tabTo(target: Locator): Promise<void> {
    await target.scrollIntoViewIfNeeded();
    await target.focus();
    await this.page.keyboard.press('Shift+Tab');
    await this.begin(`Tab to ${target.toString()}`);
    await this.screenReader.press('Tab', CAPTURE_ALL);
    await expect(target).toBeFocused();
  }

  /** Presses a key through the screen reader (for example `Space`, `ArrowDown`, `Alt+ArrowDown`). */
  async press(key: string): Promise<void> {
    await this.begin(`press ${key}`);
    await this.screenReader.press(key, CAPTURE_ALL);
  }

  /** Waits until the speech of the current step matches every pattern. */
  async expectSpoken(...patterns: RegExp[]): Promise<void> {
    for (const pattern of patterns) {
      await expect
        .poll(() => this.current(), { message: `${this.label}: spoken text matches ${pattern}` })
        .toMatch(pattern);
    }
  }

  /** Checks that the speech of the current step, so far, matches none of the patterns. */
  async expectNotSpoken(...patterns: RegExp[]): Promise<void> {
    const text = await this.current();
    for (const pattern of patterns) {
      expect(text, `${this.label}: spoken text must not match ${pattern}`).not.toMatch(pattern);
    }
  }

  /** The text of the whole test, one step per block. */
  async text(): Promise<string> {
    await this.flush();
    return this.transcript.join('\n');
  }

  /**
   * VoiceOver reaches the page through its item chooser, which sometimes does not list
   * "web content" yet. A second try finds it.
   */
  private async navigateToWebContent(): Promise<void> {
    for (let attempt = 1; ; attempt++) {
      try {
        await this.screenReader.navigateToWebContent();
        return;
      } catch (error) {
        if (attempt === 3) throw error;
        await this.page.waitForTimeout(1_000);
      }
    }
  }

  /**
   * The `navigateToWebContent()` of @guidepup/playwright 0.21.0 does not work with Orca and
   * @guidepup/guidepup 0.40 or later: it uses the flat command names `PresentTitle` and
   * `StartOfFile`, which are now grouped by Orca module. This is the same steps with the current
   * names: bring the browser window to the front (Alt+Tab until Orca reads the page title), then
   * move Orca to the start of the page.
   */
  private async navigateOrcaToWebContent(): Promise<void> {
    const clean = (text: string): string => text.replace(/\s+/g, ' ').trim().toLowerCase();
    const title = clean(await this.page.title());
    let found = false;
    for (let attempt = 0; attempt <= 10 && !found; attempt++) {
      await this.screenReader.clearSpokenPhraseLog();
      await this.screenReader.perform(orcaKeyCodeCommands.WhereAmIPresenter.PresentTitle, {
        capture: 'initial',
      });
      found = clean(await this.screenReader.lastSpokenPhrase()).includes(title);
      if (!found) {
        execFileSync('xdotool', ['key', '--clearmodifiers', 'alt+Tab']);
        await this.page.waitForTimeout(100);
      }
    }
    if (!found) throw new Error(`Orca did not reach the browser window "${title}".`);
    await this.page.bringToFront();
    await this.page.locator('body').focus();
    await this.page.locator('body').click();
    await this.page.locator('body').blur();
    await this.screenReader.perform(orcaKeyCodeCommands.CaretNavigator.StartOfFile, {
      capture: 'initial',
    });
  }

  private async begin(label: string): Promise<void> {
    await this.flush();
    this.label = label;
    await this.screenReader.clearSpokenPhraseLog();
  }

  private async current(): Promise<string> {
    return (await this.screenReader.spokenPhraseLog()).join(' | ');
  }

  private async flush(): Promise<void> {
    if (!this.label) return;
    this.transcript.push(`> ${this.label}\n${await this.current()}\n`);
    this.label = '';
  }
}

export const test = screenReaderTest.extend<{ speech: Speech }>({
  speech: async ({ page, screenReader }, use, testInfo) => {
    const speech = new Speech(page, screenReader);
    try {
      await use(speech);
    } finally {
      await testInfo.attach('spoken.txt', {
        body: `${SCREEN_READER}\n\n${await speech.text().catch(() => '')}`,
        contentType: 'text/plain',
      });
    }
  },
});

export { expect };
