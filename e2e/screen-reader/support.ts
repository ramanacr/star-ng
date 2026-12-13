import {
  NVDAKeyCodeCommands,
  orcaKeyCodeCommands,
  voiceOverKeyCodeCommands,
} from '@guidepup/guidepup';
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
/** How many times one step may ask the screen reader to report the focus again. */
const MAX_REPORTS = 3;

/**
 * Drives the page through the screen reader and records what it speaks. Each step starts with an
 * empty phrase log, so an assertion sees only the speech of that step. The whole transcript is
 * attached to the test result (`spoken.txt`), so a failure shows what was said instead.
 */
export class Speech {
  private readonly transcript: string[] = [];
  private label = '';
  /** Whether the current step already asked the screen reader to report the focus again. */
  private reports = 0;

  constructor(
    readonly page: Page,
    readonly screenReader: ScreenReaderPlaywright,
  ) {}

  /** Opens a docs page and moves the screen reader into its content. */
  async open(path: string): Promise<void> {
    await this.page.goto(path);
    await waitForSettledPage(this.page);
    if (SCREEN_READER === 'orca') await this.navigateOrcaToWebContent();
    else if (SCREEN_READER === 'voiceover') await this.navigateVoiceOverToWebContent(path);
    else await this.screenReader.navigateToWebContent();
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

  /**
   * Waits until the speech of the current step matches every pattern. Guidepup stops recording a
   * command after a second of silence, and Orca says the key name ("tab") first, so the
   * announcement of the new focus can come after the recording ended. When a pattern is not met
   * after a few seconds, the screen reader is asked to report the focus again, as a user does
   * (NVDA+Tab, VoiceOver "describe the item with keyboard focus", Orca "Where am I"); its answer
   * joins the speech of the step. VoiceOver can answer with the control that had the focus before
   * (it said "menu has keyboard focus" and then described the menu button), so it is asked up to
   * three times per step, a few seconds apart.
   */
  async expectSpoken(...patterns: RegExp[]): Promise<void> {
    for (const pattern of patterns) {
      const message = `${this.label}: spoken text matches ${pattern}`;
      while (this.reports < MAX_REPORTS && !pattern.test(await this.current())) {
        const matched = await expect
          .poll(() => this.current(), { message, timeout: 4_000 })
          .toMatch(pattern)
          .then(
            () => true,
            () => false,
          );
        if (matched) break;
        await this.reportFocus();
      }
      await expect.poll(() => this.current(), { message }).toMatch(pattern);
    }
  }

  /**
   * Moves the VoiceOver, NVDA or Orca reading cursor back, item by item, until it speaks
   * `pattern`: how a user reads the text before the focused control, such as the question of an
   * alert dialog when the focus is on its button.
   */
  async readBackUntil(pattern: RegExp): Promise<void> {
    await this.begin(`read back until ${pattern}`);
    await this.screenReader.navigatePreviousUntil(pattern, {
      ...CAPTURE_ALL,
      maxNavigationAttempts: 6,
    });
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
   * Moves VoiceOver into the page with the `navigateToWebContent()` of @guidepup/playwright, which
   * selects "web content" in the VoiceOver item chooser and interacts with it. If the chooser lists
   * no items, the search gives up by itself after about a minute (it is not cut short here,
   * because it would go on typing in the background); the chooser is closed, the page is loaded
   * again and the chooser is tried once more. Entering on the docs home page and then opening the
   * test page in the same window is the last resort.
   *
   * The empty chooser was seen on the menu page, before the inline menus there got their
   * `role="menu"` after the page is shown: WebKit reports any shown `role="menu"` element as an
   * opened menu, and VoiceOver moved into it and lost track of the keyboard focus.
   */
  private async navigateVoiceOverToWebContent(path: string): Promise<void> {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await this.screenReader.navigateToWebContent();
        return;
      } catch {
        await this.screenReader.press('Escape').catch(() => undefined);
        this.transcript.push(`(VoiceOver item chooser: no "web content", attempt ${attempt})\n`);
        await this.page.reload();
        await waitForSettledPage(this.page);
      }
    }
    this.transcript.push('(entering the web content from the home page)\n');
    await this.page.goto('/');
    await waitForSettledPage(this.page);
    await this.screenReader.navigateToWebContent();
    await this.page.goto(path);
    await waitForSettledPage(this.page);
  }

  /** Asks the screen reader to say the focused control again (once per step). */
  private async reportFocus(): Promise<void> {
    this.reports++;
    if (SCREEN_READER === 'nvda') {
      await this.screenReader.perform(NVDAKeyCodeCommands.reportCurrentFocus, CAPTURE_ALL);
    } else if (SCREEN_READER === 'voiceover') {
      await this.screenReader.perform(
        voiceOverKeyCodeCommands.describeItemWithKeyboardFocus,
        CAPTURE_ALL,
      );
    } else if (SCREEN_READER === 'orca') {
      await this.screenReader.perform(
        orcaKeyCodeCommands.WhereAmIPresenter.WhereAmIBasic,
        CAPTURE_ALL,
      );
    }
  }

  /**
   * The `navigateToWebContent()` of @guidepup/playwright 0.21.0 does not work with Orca and
   * @guidepup/guidepup 0.40 or later: it uses the flat command names `PresentTitle` and
   * `StartOfFile`, which are now grouped by Orca module. This is the same steps with the current
   * names: bring the browser window to the front (Alt+Tab until Orca reads the page title), then
   * move Orca to the start of the page.
   *
   * Orca ignores a focus change in a web page while its last input was a caret navigation command
   * ("Last command was caret nav"), and the `StartOfFile` sent over Orca's remote controller counts
   * as one until Orca hears a key. Orca hears the Tab of the first step on the keyboard device, and
   * the focus event from the browser travels on the accessibility bus, so the focus event can come
   * first: Orca then drops it, only says "tab", and stays on the skip link for the rest of the test.
   * A Shift key press after `StartOfFile` (a modifier: no effect in the page, no Orca command) ends
   * the caret navigation for Orca, so the focus changes of the test are presented again.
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
    execFileSync('xdotool', ['key', '--clearmodifiers', 'shift']);
    await this.page.waitForTimeout(100);
  }

  private async begin(label: string): Promise<void> {
    await this.flush();
    this.label = label;
    this.reports = 0;
    await this.screenReader.clearSpokenPhraseLog();
    await this.screenReader.clearItemTextLog();
  }

  /**
   * The speech of the step. VoiceOver also keeps the text of the item under its cursor, which it
   * may not speak when it reads a hint first, so that text counts too.
   */
  private async current(): Promise<string> {
    const spoken = (await this.screenReader.spokenPhraseLog()).join(' | ');
    if (SCREEN_READER !== 'voiceover') return spoken;
    const items = (await this.screenReader.itemTextLog()).join(' | ');
    return items ? `${spoken} || ${items}` : spoken;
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
