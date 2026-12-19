import {
  ChangeDetectionStrategy,
  Component,
  computed,
  createEnvironmentInjector,
  DestroyRef,
  EnvironmentInjector,
  inject,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { StarMenuItem } from '@star-ng/ui/menu';
import { StarSelectButton } from '@star-ng/ui/select-button';
import { StarSlider } from '@star-ng/ui/slider';
import { StarThemeService } from '@star-ng/ui/theme';
import {
  provideStarGlassRefraction,
  starCreateTheme,
  starThemeCss,
  StarThemeVariant,
} from '@star-ng/ui/theme-factory';
import { StarDock } from '@star-ng/ui/utility';
import { DOCS, DocsRow } from '../shared/docs';

/**
 * Floating layers drawn in place (no overlay), so the preview shows them over its fixed backdrop.
 * The classes are the ones the controls render; the glass rules of the theme style them.
 */
@Component({
  selector: 'docs-glass-layers',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'docs-glass-layers' },
  template: `
    <div class="star-popover docs-glass-layers__popover">
      <p class="docs-glass-layers__title">Invoice INV-2041</p>
      <p class="docs-glass-layers__muted">Due on 12 March. Sent to billing&#64;example.com.</p>
    </div>
    <div class="star-menu docs-glass-layers__menu">
      <span class="star-menu__item">Open order</span>
      <span class="star-menu__item">Duplicate</span>
      <span class="star-menu__item">Archive</span>
    </div>
    <div class="star-toast docs-glass-layers__toast">
      <div>
        <p class="star-toast__summary">Saved</p>
        <p class="star-toast__detail">Project Harbor was updated.</p>
      </div>
    </div>
  `,
})
export class DocsGlassLayers {}

const VARIANTS: readonly StarThemeVariant[] = ['clear', 'tinted', 'solid'];

const THEME_PRESETS = [
  {
    id: 'smoke-radium-green',
    label: 'Smoke · Radium Green',
    hue: 128,
    opacity: 55,
    blur: 20,
    tint: 30,
    radius: 125,
  },
  {
    id: 'pastel-rose',
    label: 'Pastel Rose',
    hue: 350,
    opacity: 60,
    blur: 18,
    tint: 35,
    radius: 125,
  },
  {
    id: 'pastel-peach',
    label: 'Pastel Peach',
    hue: 35,
    opacity: 60,
    blur: 18,
    tint: 35,
    radius: 125,
  },
  {
    id: 'pastel-butter',
    label: 'Pastel Butter',
    hue: 88,
    opacity: 60,
    blur: 18,
    tint: 35,
    radius: 125,
  },
  {
    id: 'pastel-mint',
    label: 'Pastel Mint',
    hue: 150,
    opacity: 60,
    blur: 18,
    tint: 35,
    radius: 125,
  },
  {
    id: 'pastel-seafoam',
    label: 'Pastel Seafoam',
    hue: 178,
    opacity: 60,
    blur: 18,
    tint: 35,
    radius: 125,
  },
  { id: 'pastel-sky', label: 'Pastel Sky', hue: 215, opacity: 60, blur: 18, tint: 35, radius: 125 },
  {
    id: 'pastel-periwinkle',
    label: 'Pastel Periwinkle',
    hue: 250,
    opacity: 60,
    blur: 18,
    tint: 35,
    radius: 125,
  },
  {
    id: 'pastel-lavender',
    label: 'Pastel Lavender',
    hue: 280,
    opacity: 60,
    blur: 18,
    tint: 35,
    radius: 125,
  },
  {
    id: 'pastel-lilac',
    label: 'Pastel Lilac',
    hue: 315,
    opacity: 60,
    blur: 18,
    tint: 35,
    radius: 125,
  },
] as const;

@Component({
  selector: 'docs-theme-factory-guide-content',
  imports: [DOCS, StarDock, StarSelectButton, StarSlider, DocsGlassLayers],
  encapsulation: ViewEncapsulation.None,
  styleUrl: './theme-factory.guide-content.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <docs-page
      heading="Theme factory and glass theme"
      lead="The theme factory makes a complete theme from a few inputs: color roles, radius scale and translucent floating layers, light and dark, in three variants. It checks the text contrast against the worst backdrop. The glass theme is the first theme it makes."
      importFrom="import { starCreateTheme, starThemeCss } from '@star-ng/ui/theme-factory';"
    >
      <h2>Use the glass theme</h2>
      <p>
        Load the theme after the StarNG styles, then set <code>data-star-theme="glass"</code> on
        <code>&lt;html&gt;</code>. The theme follows the light and dark theme
        (<code>data-theme</code>). The compiled file is
        <code>&#64;star-ng/ui/styles/themes/glass.css</code>.
      </p>
      <docs-code [code]="useScss" label="Load the glass theme" />
      <docs-code [code]="useHtml" label="Turn it on" />
      <p>
        <code>data-star-theme-variant</code> picks how much of the backdrop shows through:
        <code>clear</code>, <code>tinted</code> (the default) or <code>solid</code>. Offer the solid
        variant as a user setting: some people find translucent surfaces hard to read.
      </p>

      <docs-example
        heading="Glass layers"
        source="theme-factory/glass"
        [script]="glassScript"
        note="The preview has a fixed backdrop. Switch the light and dark theme and the direction in the header to see both schemes and the mirrored highlight."
      >
        <star-select-button
          [options]="variants"
          [(value)]="variant"
          [allowEmpty]="false"
          ariaLabel="Variant"
        />
        <div
          class="docs-glass-stage"
          data-star-theme="glass"
          [attr.data-star-theme-variant]="variant()"
        >
          <docs-glass-layers />
        </div>
      </docs-example>

      <h2>What turns into glass</h2>
      <p>
        Only the floating layers: overlay panels (select, autocomplete, date picker), popovers,
        menus, dialogs, drawers, bottom sheets, toasts, sticky and fixed app bars and the dock.
        Inputs, tables and cards stay opaque. Each glass layer costs GPU time, so few layers are on
        the screen at once.
      </p>
      <p>
        The rules have the weight of one class. A class of your own on a layer (pass-through
        <code>pt</code>) wins, and a part in unstyled mode keeps no glass.
      </p>

      <h2>Edge refraction</h2>
      <p>
        The dock and the toasts can bend the backdrop along their edges, like the rim of a lens.
        This needs an SVG filter in <code>backdrop-filter</code>, which only Chromium renders
        (Chrome, Edge, Opera). Firefox and Safari keep the plain glass: blur, contrast, saturation
        and brightness, as above.
      </p>
      <p>
        The glass theme has the rules (a theme of your own gets them with
        <code>refraction: true</code>). Add <code>provideStarGlassRefraction()</code> to turn them
        on. In the browser it puts one hidden SVG with the filters at the end of
        <code>&lt;body&gt;</code> and sets <code>data-star-refraction</code> on
        <code>&lt;html&gt;</code>, only in a browser that renders the filter. On the server it does
        nothing. It adds no inline script and no <code>style</code> attribute, so it works under a
        strict Content Security Policy. The filters use no image (no <code>data:</code> URL).
      </p>
      <docs-code [code]="refractionCode" label="Turn on refraction" />

      <docs-example
        heading="Edge refraction"
        source="theme-factory/refraction"
        note="This page turns refraction on. The preview lowers the blur (--star-glass-blur: 4px) so the bend shows. In Chromium the edges of the dock and the toast bend the stripes of the backdrop; in Firefox and Safari they show the plain glass. Reduced motion and the other preferences below turn it off."
      >
        <div class="docs-glass-stage docs-glass-stage--refraction" data-star-theme="glass">
          <div class="docs-glass-layers">
            <div class="star-toast docs-glass-layers__toast">
              <div>
                <p class="star-toast__summary">Order shipped</p>
                <p class="star-toast__detail">Order 1042 left the warehouse in Lyon.</p>
              </div>
            </div>
            <star-dock [items]="apps" ariaLabel="Apps" />
          </div>
        </div>
      </docs-example>

      <ul>
        <li>
          The displacement map is made of SVG filter primitives in units of the layer box
          (<code>primitiveUnits="objectBoundingBox"</code>), so it scales with the box. It moves the
          backdrop only in bands along the edges; the middle, where the text is, stays as it is.
        </li>
        <li>
          The text contrast does not change: the map only moves backdrop pixels, so every color
          under the surface is still a backdrop color, and the contrast check covers every backdrop
          color.
        </li>
        <li>
          The bands are wider on the start side and on the top, where the edge highlight is. Right
          to left mirrors them (<code>#star-glass-refraction-rtl</code>).
        </li>
        <li>
          Off with <code>prefers-reduced-motion</code> (and
          <code>data-star-motion="reduced"</code>), <code>prefers-reduced-transparency</code>, a
          contrast preference (<code>prefers-contrast: more</code>), <code>forced-colors</code> and
          in the solid variant.
        </li>
        <li>
          Each filter costs GPU time, so only the dock and the toasts refract: few layers, of a
          steady size. Keep few of them on the screen at once.
        </li>
      </ul>

      <h2>Make your own theme</h2>
      <p>
        <code>starCreateTheme</code> takes a name and the inputs below; every input except the name
        has a default. <code>starThemeCss</code> turns the result into CSS. Run it in a build script
        and save the CSS, or run it in the browser.
      </p>
      <docs-code [code]="createCode" label="Create a theme" />

      <docs-example
        heading="Color presets"
        source="theme-factory/playground"
        [script]="playgroundScript"
        note="Choose Smoke + Radium Green or a pastel preset as a starting point. A preset sets all five controls, and every control stays editable; the preset is no longer marked once a control moves away from it. The factory keeps the accent dark enough for 4.5:1 text, so a pastel preset softens the glass tint, not the accent. The table lists the surface opacity in use and the lowest text contrast of each variant, in both schemes."
      >
        <div class="docs-theme-presets">
          <span id="tf-preset-label">Theme preset</span>
          <star-select-button
            look="pills"
            [options]="themePresets"
            optionLabel="label"
            optionValue="id"
            [value]="selectedPreset()"
            (valueChange)="applyPreset($event)"
            [allowEmpty]="false"
            ariaLabelledBy="tf-preset-label"
          />
        </div>
        <div class="docs-glass-controls">
          <div class="docs-glass-controls__row">
            <span id="tf-hue">Hue: {{ hue() }}</span>
            <star-slider [(value)]="hue" [min]="0" [max]="359" ariaLabelledBy="tf-hue" />
          </div>
          <div class="docs-glass-controls__row">
            <span id="tf-opacity">Opacity: {{ opacity() }}%</span>
            <star-slider [(value)]="opacity" [min]="20" [max]="100" ariaLabelledBy="tf-opacity" />
          </div>
          <div class="docs-glass-controls__row">
            <span id="tf-blur">Blur: {{ blur() }}px</span>
            <star-slider [(value)]="blur" [min]="0" [max]="40" ariaLabelledBy="tf-blur" />
          </div>
          <div class="docs-glass-controls__row">
            <span id="tf-tint">Tint: {{ tint() }}%</span>
            <star-slider [(value)]="tint" [min]="0" [max]="100" ariaLabelledBy="tf-tint" />
          </div>
          <div class="docs-glass-controls__row">
            <span id="tf-radius">Radius: {{ radius() }}%</span>
            <star-slider [(value)]="radius" [min]="0" [max]="200" ariaLabelledBy="tf-radius" />
          </div>
        </div>
        <star-select-button
          [options]="variants"
          [(value)]="playVariant"
          [allowEmpty]="false"
          ariaLabel="Playground variant"
        />
        <div
          class="docs-glass-stage"
          data-star-theme="glass"
          [attr.data-star-theme-variant]="playVariant()"
          [style]="previewStyle()"
        >
          <docs-glass-layers />
        </div>
        <div class="docs-table-wrap">
          <table class="docs-table">
            <caption>
              Contrast check
            </caption>
            <thead>
              <tr>
                <th scope="col">Variant</th>
                <th scope="col">Scheme</th>
                <th scope="col">Opacity</th>
                <th scope="col">Lowest ratio</th>
              </tr>
            </thead>
            <tbody>
              @for (row of report(); track row.variant + row.scheme) {
                <tr>
                  <th scope="row">{{ row.variant }}</th>
                  <td>{{ row.scheme }}</td>
                  <td>{{ row.alpha }}</td>
                  <td>{{ row.ratio }}:1</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </docs-example>
      <p>The CSS of the playground theme:</p>
      <docs-code [code]="css()" label="Generated CSS" />

      <h2>How the contrast check works</h2>
      <ul>
        <li>
          The backdrop behind a glass layer can be anything, so the factory checks a grid of
          backdrop colors from black to white, saturated colors included.
        </li>
        <li>
          Each grid color goes through the backdrop filter of the variant. The
          <code>contrast()</code>, <code>saturate()</code> and <code>brightness()</code> functions
          narrow the range of the backdrop: a more uniform surface, not a stronger blur.
        </li>
        <li>
          The surface goes over each filtered color, with and without the edge highlight. The text
          colors of the layer (<code>--star-glass-text</code>, <code>-strong</code>,
          <code>-muted</code>) move away from the surface until they reach
          <code>minContrast</code> (4.5:1 at least) over the whole range and over the solid
          fallback.
        </li>
        <li>
          Only when no text color can pass does the factory raise the surface opacity. At a low
          opacity the muted text gets close to the body text: the contrast comes first.
        </li>
        <li>
          <code>--star-primary-text</code> is the primary color for text on the soft fill and the
          surfaces (selected items, pressed buttons). It meets <code>minContrast</code> on
          <code>--star-primary-soft</code>, <code>--star-surface</code> and
          <code>--star-surface-muted</code>. It equals <code>--star-primary</code> where that
          passes, and is the same hue, darker (light) or lighter (dark), where it does not.
        </li>
      </ul>

      <h2>Accessibility and fallbacks</h2>
      <ul>
        <li>
          <code>prefers-contrast: more</code> and <code>prefers-reduced-transparency: reduce</code>:
          the layers use the solid surface and no blur.
        </li>
        <li><code>forced-colors: active</code>: system colors, no blur.</li>
        <li>
          A browser without <code>backdrop-filter</code>: the solid surface
          (<code>--star-glass-bg-solid</code>).
        </li>
        <li>
          <code>prefers-reduced-motion</code> and
          <code>provideStarNg(&#123; reducedMotion: 'always' &#125;)</code>:
          <code>--star-glass-duration</code> is <code>0s</code>.
        </li>
        <li>Right to left: the angle of the edge highlight is mirrored.</li>
        <li>
          Edge refraction: Chromium only; off with reduced motion, reduced transparency, a contrast
          preference, forced colors and in the solid variant.
        </li>
      </ul>

      <h2>Factory inputs</h2>
      <div class="docs-table-wrap">
        <table class="docs-table">
          <caption>
            starCreateTheme options
          </caption>
          <thead>
            <tr>
              <th scope="col">Option</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            @for (row of inputs; track row.name) {
              <tr>
                <th scope="row">
                  <code>{{ row.name }}</code>
                </th>
                <td>{{ row.description }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <h2>Glass tokens</h2>
      <div class="docs-table-wrap">
        <table class="docs-table">
          <caption>
            Glass tokens
          </caption>
          <thead>
            <tr>
              <th scope="col">Tokens</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            @for (row of tokens; track row.name) {
              <tr>
                <th scope="row">
                  <code>{{ row.name }}</code>
                </th>
                <td>{{ row.description }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </docs-page>
  `,
})
export class ThemeFactoryGuideContent {
  private readonly scheme = inject(StarThemeService).theme;

  constructor() {
    // The docs turn refraction on for this page only; an application adds the provider at
    // bootstrap.
    const injector = createEnvironmentInjector(
      [provideStarGlassRefraction()],
      inject(EnvironmentInjector),
    );
    inject(DestroyRef).onDestroy(() => injector.destroy());
  }

  protected readonly apps: readonly StarMenuItem[] = [
    { label: 'Inbox', icon: 'ph-bold ph-tray' },
    { label: 'Calendar', icon: 'ph-bold ph-calendar-blank' },
    { label: 'Reports', icon: 'ph-bold ph-chart-line' },
    { label: 'Settings', icon: 'ph-bold ph-gear' },
  ];

  protected readonly variants = VARIANTS;
  protected readonly variant = signal<StarThemeVariant>('tinted');
  protected readonly playVariant = signal<StarThemeVariant>('tinted');

  protected readonly themePresets = THEME_PRESETS;

  // The playground starts on the first preset; every control stays editable.
  protected readonly hue = signal<number>(THEME_PRESETS[0].hue);
  protected readonly opacity = signal<number>(THEME_PRESETS[0].opacity);
  protected readonly blur = signal<number>(THEME_PRESETS[0].blur);
  protected readonly tint = signal<number>(THEME_PRESETS[0].tint);
  protected readonly radius = signal<number>(THEME_PRESETS[0].radius);

  /** The preset that matches all five controls, or null once a control moves away from it. */
  protected readonly selectedPreset = computed(
    () =>
      THEME_PRESETS.find(
        (preset) =>
          preset.hue === this.hue() &&
          preset.opacity === this.opacity() &&
          preset.blur === this.blur() &&
          preset.tint === this.tint() &&
          preset.radius === this.radius(),
      )?.id ?? null,
  );

  protected applyPreset(id: string | readonly string[] | null): void {
    if (typeof id !== 'string') return;
    const preset = THEME_PRESETS.find((item) => item.id === id);
    if (!preset) return;
    this.hue.set(preset.hue);
    this.opacity.set(preset.opacity);
    this.blur.set(preset.blur);
    this.tint.set(preset.tint);
    this.radius.set(preset.radius);
  }

  protected readonly theme = computed(() =>
    starCreateTheme({
      name: 'glass',
      hue: this.hue(),
      opacity: this.opacity() / 100,
      blur: this.blur(),
      tint: this.tint() / 100,
      radius: this.radius() / 100,
    }),
  );

  protected readonly css = computed(() => starThemeCss(this.theme()));

  /** The tokens of the current scheme and variant, as custom properties on the preview. */
  protected readonly previewStyle = computed(() => {
    const theme = this.theme();
    // The angle and the refraction filter stay with the theme CSS, which switches them (right
    // to left, refraction on or off).
    const shared = Object.fromEntries(
      Object.entries(theme.shared).filter(
        ([name]) => name !== '--star-glass-angle' && name !== '--star-glass-refraction-filter',
      ),
    );
    return { ...shared, ...theme.tokens[this.playVariant()][this.scheme()] };
  });

  protected readonly report = computed(() => {
    const theme = this.theme();
    return VARIANTS.flatMap((variant) =>
      (['light', 'dark'] as const).map((scheme) => ({
        variant,
        scheme,
        alpha: theme.alpha[variant][scheme],
        ratio: Math.min(
          ...theme.contrast
            .filter((check) => check.variant === variant && check.scheme === scheme)
            .map((check) => check.ratio),
        ),
      })),
    );
  });

  protected readonly useScss = `// src/styles.scss
@use '@star-ng/ui/styles/star-ng';
@use '@star-ng/ui/styles/themes/glass';`;

  protected readonly useHtml = `<html data-star-theme="glass" data-star-theme-variant="tinted">`;

  protected readonly glassScript = `variants = ['clear', 'tinted', 'solid'];
variant = signal<StarThemeVariant>('tinted');`;

  protected readonly playgroundScript = `presets = [
  { id: 'smoke-radium-green', label: 'Smoke · Radium Green', hue: 128, opacity: 55, blur: 20, tint: 30, radius: 125 },
  { id: 'pastel-rose', label: 'Pastel Rose', hue: 350, opacity: 60, blur: 18, tint: 35, radius: 125 },
  // … the other pastel presets: the same values with another hue.
];
theme = computed(() =>
  starCreateTheme({
    name: 'glass',
    hue: this.hue(),
    opacity: this.opacity() / 100,
    blur: this.blur(),
    tint: this.tint() / 100,
    radius: this.radius() / 100,
  }),
);
css = computed(() => starThemeCss(this.theme()));`;

  protected readonly refractionCode = `import { provideStarGlassRefraction } from '@star-ng/ui/theme-factory';

bootstrapApplication(App, { providers: [provideStarGlassRefraction()] });

// A theme of your own: the refraction rules come with refraction: true.
const theme = starCreateTheme({ name: 'ocean', hue: 220, refraction: true });`;

  protected readonly createCode = `import { starCreateTheme, starThemeCss } from '@star-ng/ui/theme-factory';

const theme = starCreateTheme({
  name: 'ocean', // [data-star-theme='ocean']
  hue: 220,
  opacity: 0.6,
  blur: 16,
  tint: 0.4,
  radius: 1.25,
});

theme.contrast.every((check) => check.pass); // true
writeFileSync('src/ocean-theme.css', starThemeCss(theme));`;

  protected readonly inputs: readonly DocsRow[] = [
    { name: 'name', description: 'Lowercase letters, digits and hyphens. Required.' },
    { name: 'hue', description: 'Base hue, OKLCH degrees 0 to 360. Default 265.' },
    {
      name: 'opacity',
      description:
        'Surface opacity of the clear variant, 0.2 to 1; tinted adds a third of the rest. Raised only when no text color passes. Default 0.6.',
    },
    { name: 'blur', description: 'Backdrop blur of the clear variant in px, 0 to 64. Default 16.' },
    { name: 'tint', description: 'How strongly the hue tints the surfaces, 0 to 1. Default 0.3.' },
    { name: 'radius', description: 'Factor of the radius scale, 0 to 3. Default 1.' },
    { name: 'angle', description: 'Angle of the edge highlight in degrees. Default 135.' },
    { name: 'minContrast', description: 'Least text contrast, 4.5 to 21. Default 4.5.' },
    {
      name: 'refraction',
      description:
        'Edge refraction rules for the dock and the toasts (Chromium only); provideStarGlassRefraction() turns them on. Default false; the glass theme has them.',
    },
  ];

  protected readonly tokens: readonly DocsRow[] = [
    {
      name: '--star-glass-bg, --star-glass-bg-solid',
      description: 'Translucent surface of a layer, and the opaque surface of the fallbacks.',
    },
    { name: '--star-glass-tint', description: 'The hue the surfaces are tinted with.' },
    {
      name: '--star-glass-blur, -contrast, -saturate, -brightness',
      description: 'The backdrop filter of the layers.',
    },
    {
      name: '--star-glass-border-color, -rim-highlight, -specular, -shadow',
      description: 'Border, the inner top edge, the corner highlight and the shadow.',
    },
    {
      name: '--star-glass-text, -text-strong, -text-muted',
      description: 'Text colors inside a layer; they meet the contrast minimum over any backdrop.',
    },
    {
      name: '--star-glass-radius, --star-glass-angle',
      description: 'Layer radius and the highlight angle (mirrored in right to left).',
    },
    {
      name: '--star-glass-duration, --star-glass-easing',
      description: 'Motion for your own glass transitions; 0s with reduced motion.',
    },
    {
      name: '--star-glass-refraction-filter',
      description:
        'url(#star-glass-refraction) (-rtl in right to left) while refraction is on, none otherwise. The refracted layers put it first in their backdrop filter only when it is not none.',
    },
  ];
}

@Component({
  selector: 'docs-theme-factory-guide',
  imports: [ThemeFactoryGuideContent],
  encapsulation: ViewEncapsulation.None,
  styleUrl: './theme-factory.guide.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<docs-theme-factory-guide-content />`,
})
export class ThemeFactoryGuide {}
