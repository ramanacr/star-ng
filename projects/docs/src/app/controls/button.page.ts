import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { StarButton } from '@star-ng/ui/button';
import { DOCS, DocsRow } from '../shared/docs';

interface ThemingToken {
  readonly name: string;
  readonly default: string;
  readonly description: string;
}

@Component({
  selector: 'docs-button-page',
  imports: [DOCS, StarButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <docs-page
      heading="Button"
      lead="The call to action. One component for every variant, size and state."
      importFrom="import { StarButton } from '@star-ng/ui/button';"
    >
      <docs-example heading="Variants" source="button/variants">
        <star-button variant="primary">Save</star-button>
        <star-button variant="secondary">Cancel</star-button>
        <star-button variant="ghost">Skip</star-button>
        <star-button variant="success">Approve</star-button>
        <star-button variant="warning">Hold</star-button>
        <star-button variant="danger">Delete</star-button>
        <star-button variant="ghost-danger">Remove</star-button>
        <star-button variant="info">Details</star-button>
        <star-button variant="help">Help</star-button>
        <star-button variant="contrast">Publish</star-button>
      </docs-example>

      <docs-example heading="Sizes" source="button/sizes">
        <star-button size="sm">Small</star-button>
        <star-button size="md">Medium</star-button>
        <star-button size="lg">Large</star-button>
      </docs-example>

      <docs-example
        heading="Icons"
        source="button/icons"
        note="Icons are Phosphor icon classes. An icon-only button needs an ariaLabel."
      >
        <star-button leadingIcon="ph-bold ph-plus">New order</star-button>
        <star-button variant="secondary" trailingIcon="ph-bold ph-arrow-right star-icon-mirror"
          >Next</star-button
        >
        <star-button variant="ghost" iconOnly leadingIcon="ph-bold ph-gear" ariaLabel="Settings" />
      </docs-example>

      <docs-example
        heading="Loading and disabled"
        source="button/states"
        [script]="statesScript"
        note="A loading button is disabled, shows a spinner and sets aria-busy."
      >
        <star-button [loading]="saving()" (pressed)="save()">Save changes</star-button>
        <star-button variant="secondary" disabled>Disabled</star-button>
        <p class="docs-output" role="status">Saved {{ saves() }} times</p>
      </docs-example>

      <docs-example
        heading="As a link"
        source="button/link"
        note="With href the button renders a link (an a element with href) that looks like a button: the same variants, sizes, icons, badge and focus ring. Use it when the action goes to another page, for example a sign-in panel that links to the help pages. target sets the browsing context; with target _blank and no rel, rel is noopener noreferrer. A disabled or loading link has no href, so it does not navigate and leaves the tab order as a disabled button does; it keeps role link with aria-disabled true. Enter follows the link; Space does not, as on any link. For a route of the Angular router, put routerLink on an a element with the classes star-btn, star-btn--primary and star-btn--md."
      >
        <div class="docs-row">
          <star-button
            href="guides/getting-started"
            trailingIcon="ph-bold ph-arrow-right star-icon-mirror"
            >Get started</star-button
          >
          <star-button
            href="https://github.com/ramanacr/star-ng/blob/main/CHANGELOG.md"
            target="_blank"
            variant="secondary"
            leadingIcon="ph-bold ph-book-open"
            >Release notes</star-button
          >
          <star-button href="guides/getting-started" appearance="outlined" disabled
            >Archived</star-button
          >
        </div>
      </docs-example>

      <docs-example heading="Full width" source="button/full">
        <div class="docs-stack">
          <star-button fullWidth>Continue</star-button>
        </div>
      </docs-example>

      <docs-example
        heading="Appearance, badge and label"
        source="button/appearance"
        note="appearance draws the variant without its fill: outlined (border and text in the variant color), text (no border) or link (underlined). raised adds a shadow and rounded makes fully round ends. badge shows a small count after the text, in the badgeSeverity color; the count is part of the accessible name (here Inbox 4), so keep the visible text in any ariaLabel you set. label sets the text without content; with iconOnly it is the accessible name. loadingIcon changes the icon of the loading state, and starIcon with icon or loading replaces those icons with a template."
      >
        <div class="docs-row">
          <star-button appearance="outlined">Outlined</star-button>
          <star-button appearance="text" variant="secondary">Text</star-button>
          <star-button appearance="link">Link</star-button>
          <star-button variant="danger" appearance="outlined">Delete</star-button>
          <star-button raised>Raised</star-button>
          <star-button rounded variant="secondary">Rounded</star-button>
          <star-button variant="secondary" label="Inbox" [badge]="4" badgeSeverity="info" />
          <star-button iconOnly leadingIcon="ph-bold ph-gear" label="Settings" variant="ghost" />
        </div>
      </docs-example>

      <h2>Theming tokens</h2>
      <p>
        Each size (sm, md, lg) has its own set of tokens. None is declared by the library: every
        rule carries the value in the table as the fallback, so a page that sets nothing looks as
        before. Set them on <code>:root</code>, on a wrapper or on one button. An icon-only button
        is always a square: its width and height are one value, the icon box, which follows the
        height of the size unless you set it. A rule of two classes
        (<code>.star-btn.star-btn--icon</code>) sets its padding to 0, so it also wins over the
        padding of a size class in a theme that loads later; to change it, write a rule with two
        classes after the library.
      </p>
      <docs-example
        heading="Icon button box and glyph"
        source="button/icon-tokens"
        note="An icon button of 38px with a 20px icon (md) and of 34px with an 18px icon (sm). The tokens are set on the wrapper."
      >
        <div
          class="docs-row"
          style="
            --star-button-icon-box-md: 38px;
            --star-button-icon-glyph-md: 20px;
            --star-button-icon-box-sm: 34px;
            --star-button-icon-glyph-sm: 18px;
          "
        >
          <star-button
            variant="ghost"
            iconOnly
            leadingIcon="ph-bold ph-clock-counter-clockwise"
            ariaLabel="History"
          />
          <star-button
            variant="ghost"
            size="sm"
            iconOnly
            leadingIcon="ph-bold ph-clock-counter-clockwise"
            ariaLabel="History, small"
          />
        </div>
      </docs-example>
      <div class="docs-table-wrap">
        <table class="docs-table">
          <caption>
            Button theming tokens
          </caption>
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col">Default</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            @for (row of themingTokens; track row.name) {
              <tr>
                <th scope="row">
                  <code>{{ row.name }}</code>
                </th>
                <td>{{ row.default }}</td>
                <td>{{ row.description }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <h2>Names in PrimeNG</h2>
      <p>
        The PrimeNG p-button names that StarNG gives in another way: severity is variant (plain is
        secondary or ghost); outlined, text and link are appearance; icon and iconPos are
        leadingIcon and trailingIcon; fluid is fullWidth; onClick is pressed; onFocus and onBlur are
        the native focusin and focusout events of the host; style, styleClass and buttonProps are
        the pass-through pt (part nativeButton); the content template is the projected content.
      </p>

      <docs-api [of]="['StarButton']" [slots]="slots" [cssVars]="cssVars" [keyboard]="keyboard" />
    </docs-page>
  `,
})
export class ButtonPage {
  protected readonly saving = signal(false);
  protected readonly saves = signal(0);

  protected readonly statesScript = `readonly saving = signal(false);
readonly saves = signal(0);

save(): void {
  this.saving.set(true);
  setTimeout(() => {
    this.saving.set(false);
    this.saves.update((count) => count + 1);
  }, 800);
}`;

  protected readonly slots: readonly DocsRow[] = [
    { name: '(default)', description: 'The button text. Not rendered when iconOnly is set.' },
    {
      name: 'ng-template[starIcon]',
      description:
        'Content child. "icon" replaces the leading icon, "loading" the loading icon. PrimeNG icon and loadingicon templates.',
    },
  ];
  protected readonly themingTokens: readonly ThemingToken[] = [
    {
      name: '--star-button-height-sm',
      default: 'auto (from the text)',
      description:
        'Height of a sm button with text. With icon-only it is also the box, unless --star-button-icon-box-sm is set.',
    },
    {
      name: '--star-button-padding-block-sm',
      default: '0.4rem',
      description: 'Block padding of a sm button.',
    },
    {
      name: '--star-button-padding-inline-sm',
      default: '0.875rem',
      description: 'Inline padding of a sm button.',
    },
    {
      name: '--star-button-gap-sm',
      default: '0.4rem',
      description: 'Space between icon and text of a sm button.',
    },
    {
      name: '--star-button-font-size-sm',
      default: '0.75rem',
      description: 'Font size of a sm button.',
    },
    {
      name: '--star-button-icon-box-sm',
      default: '--star-button-height-sm, else 2rem',
      description: 'Width and height of an icon-only sm button. One value keeps it square.',
    },
    {
      name: '--star-button-icon-glyph-sm',
      default: 'as before: 1.25em for a Phosphor icon, else the size of the icon',
      description: 'Font size of the icon in an icon-only sm button.',
    },
    {
      name: '--star-button-height-md',
      default: 'auto (from the text)',
      description:
        'Height of a md button with text. With icon-only it is also the box, unless --star-button-icon-box-md is set.',
    },
    {
      name: '--star-button-padding-block-md',
      default: '0.55rem',
      description: 'Block padding of a md button.',
    },
    {
      name: '--star-button-padding-inline-md',
      default: '1.15rem',
      description: 'Inline padding of a md button.',
    },
    {
      name: '--star-button-gap-md',
      default: '0.4rem',
      description: 'Space between icon and text of a md button.',
    },
    {
      name: '--star-button-font-size-md',
      default: '0.8125rem',
      description: 'Font size of a md button.',
    },
    {
      name: '--star-button-icon-box-md',
      default: '--star-button-height-md, else 2.25rem',
      description: 'Width and height of an icon-only md button. One value keeps it square.',
    },
    {
      name: '--star-button-icon-glyph-md',
      default: 'as before: 1.25em for a Phosphor icon, else the size of the icon',
      description: 'Font size of the icon in an icon-only md button.',
    },
    {
      name: '--star-button-height-lg',
      default: 'auto (from the text)',
      description:
        'Height of a lg button with text. With icon-only it is also the box, unless --star-button-icon-box-lg is set.',
    },
    {
      name: '--star-button-padding-block-lg',
      default: '0.7rem',
      description: 'Block padding of a lg button.',
    },
    {
      name: '--star-button-padding-inline-lg',
      default: '1.5rem',
      description: 'Inline padding of a lg button.',
    },
    {
      name: '--star-button-gap-lg',
      default: '0.4rem',
      description: 'Space between icon and text of a lg button.',
    },
    {
      name: '--star-button-font-size-lg',
      default: '0.9375rem',
      description: 'Font size of a lg button.',
    },
    {
      name: '--star-button-icon-box-lg',
      default: '--star-button-height-lg, else 2.5rem',
      description: 'Width and height of an icon-only lg button. One value keeps it square.',
    },
    {
      name: '--star-button-icon-glyph-lg',
      default: 'as before: 1.25em for a Phosphor icon, else the size of the icon',
      description: 'Font size of the icon in an icon-only lg button.',
    },
  ];
  protected readonly cssVars: readonly DocsRow[] = [
    { name: '--star-primary-fill', description: 'Fill of the primary variant.' },
    { name: '--star-primary-hover', description: 'Fill of the primary variant on hover.' },
    { name: '--star-button-radius', description: 'Corner radius.' },
    { name: '--star-button-font-weight', description: 'Font weight of the text.' },
    { name: '--star-button-text-transform', description: 'For example uppercase.' },
    { name: '--star-button-letter-spacing', description: 'Letter spacing of the text.' },
    { name: '--star-shadow-glow-primary', description: 'Shadow under the primary variant.' },
    { name: '--star-focus-ring', description: 'Focus ring (box-shadow).' },
    {
      name: '--star-button-disabled-opacity',
      description: 'Opacity of a disabled button. Default --star-state-disabled-opacity, else 0.5.',
    },
    {
      name: '--star-button-active-scale',
      description:
        'Scale of a pressed button (while the pointer or the key is down; none with reduced motion). Default --star-state-active-scale, else 0.97.',
    },
  ];
  protected readonly keyboard: readonly DocsRow[] = [
    { name: 'Enter / Space', description: 'Activates the button (native button behavior).' },
    {
      name: 'Enter (with href)',
      description: 'Follows the link (native link behavior). Space does not, as on any link.',
    },
  ];

  protected save(): void {
    this.saving.set(true);
    setTimeout(() => {
      this.saving.set(false);
      this.saves.update((count) => count + 1);
    }, 800);
  }
}
