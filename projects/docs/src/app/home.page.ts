import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { DOCS_NAV } from './nav';
import { DocsCode } from './shared/docs';

/** Number of pages in the navigation groups that match `test`. */
const pageCount = (test: (label: string) => boolean): number =>
  DOCS_NAV.filter((group) => test(group.label)).reduce((sum, group) => sum + group.items.length, 0);

@Component({
  selector: 'docs-home-page',
  imports: [DocsCode, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="docs-page docs-home">
      <section
        class="docs-hero"
        [class.docs-hero--paused]="paused()"
        aria-labelledby="docs-hero-title"
      >
        <!-- Soft lights that drift behind the star of the mark. CSS only (styles.scss); it
             stands still with reduced motion and pauses while the tab is hidden. -->
        <div class="docs-hero__glow" aria-hidden="true"></div>
        <svg class="docs-hero__mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
          <g class="docs-hero__mark-brackets">
            <path d="M14 20L4 32L14 44" />
            <path d="M43 46L49 18" />
            <path d="M53 20L61 32L53 44" />
          </g>
          <path
            class="docs-hero__mark-star"
            d="M28 19C28.9 28 31 30.1 40 31C31 31.9 28.9 34 28 43C27.1 34 25 31.9 16 31C25 30.1 27.1 28 28 19Z"
          />
        </svg>
        <h1 id="docs-hero-title">StarNG</h1>
        <p class="docs-hero__lead">
          Accessible Angular controls built on signals, Signal Forms and the Angular CDK. No Angular
          Material, no other UI kit.
        </p>
        <div class="docs-hero__actions">
          <a class="docs-cta docs-cta--primary" routerLink="/guides/getting-started">
            Get started
            <i class="ph-bold ph-arrow-right star-icon-mirror" aria-hidden="true"></i>
          </a>
          <a class="docs-cta" [routerLink]="'/' + firstControl">Browse the controls</a>
          <a
            class="docs-cta"
            href="https://github.com/sponsors/ramanacr"
            target="_blank"
            rel="noopener"
          >
            <i class="ph-bold ph-heart" aria-hidden="true"></i>
            Sponsor
          </a>
        </div>
        <docs-code [code]="install" label="Install command" />
        <ul class="docs-hero__facts">
          <li>
            <strong>{{ controlCount }}</strong> control pages
          </li>
          <li>
            <strong>{{ guideCount }}</strong> guides
          </li>
          <li><strong>Light and dark</strong> themes</li>
          <li><strong>Right-to-left</strong> layout</li>
        </ul>
        <p class="docs-hero__support">
          StarNG is free and MIT licensed. If it helps your team, consider sponsoring its
          development.
        </p>
      </section>

      <ul class="docs-features">
        <li>
          <i class="ph-bold ph-lightning" aria-hidden="true"></i>
          Standalone components with signal inputs, models and outputs. OnPush everywhere.
        </li>
        <li>
          <i class="ph-bold ph-textbox" aria-hidden="true"></i>
          Form controls implement the Signal Forms control interfaces.
        </li>
        <li>
          <i class="ph-bold ph-palette" aria-hidden="true"></i>
          <!-- One flex item: without the span, the text and the code would be separate items. -->
          <span>One set of CSS tokens (<code>--star-*</code>) with light and dark themes.</span>
        </li>
        <li>
          <i class="ph-bold ph-package" aria-hidden="true"></i>
          One entry point per control group, so an application bundles only what it uses.
        </li>
        <li>
          <i class="ph-bold ph-translate" aria-hidden="true"></i>
          Control text in one place, ready for translation.
        </li>
      </ul>

      @for (group of nav; track group.label) {
        <h2>{{ group.label }}</h2>
        <ul class="docs-cards">
          @for (item of group.items; track item.path) {
            <li>
              <a class="docs-card" [routerLink]="'/' + item.path">
                <strong>{{ item.label }}</strong>
                <i class="ph-bold ph-arrow-right star-icon-mirror" aria-hidden="true"></i>
              </a>
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class HomePage {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  /** True while the browser tab is hidden: the hero lights stop drifting. */
  protected readonly paused = signal(false);

  constructor() {
    // Browser only: the prerender step never runs this, so the server HTML has no paused class.
    afterNextRender(() => {
      const document = this.document;
      const update = () => this.paused.set(document.hidden);
      update();
      document.addEventListener('visibilitychange', update);
      this.destroyRef.onDestroy(() => document.removeEventListener('visibilitychange', update));
    });
  }
  protected readonly nav = DOCS_NAV;
  protected readonly install = `pnpm add @star-ng/ui @angular/cdk @phosphor-icons/web`;
  /** The first control page: the first page after the guides. */
  protected readonly firstControl =
    DOCS_NAV.find((group) => group.label !== 'Guides')?.items[0]?.path ?? '';
  protected readonly guideCount = pageCount((label) => label === 'Guides');
  protected readonly controlCount = pageCount((label) => label !== 'Guides');
}
