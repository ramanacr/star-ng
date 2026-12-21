import { ChangeDetectionStrategy, Component } from '@angular/core';
import { StarButton } from '@star-ng/ui/button';
import { DOCS } from '../shared/docs';

@Component({
  selector: 'docs-getting-started-guide',
  imports: [DOCS, StarButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <docs-page
      heading="Getting started"
      lead="Install the package, include the styles and the icon font, then import a control."
    >
      <h2>Requirements</h2>
      <ul>
        <li>
          Angular 22 (<code>&#64;angular/core</code>, <code>common</code>, <code>forms</code>,
          <code>router</code>). See "Supported Angular versions" below.
        </li>
        <li>
          <code>&#64;angular/cdk</code> of the same major as
          <code>&#64;angular/core</code> (overlays, menus, focus management).
        </li>
        <li>
          <code>&#64;phosphor-icons/web</code> 2.1 or later, optional (the default icons that the
          controls draw; without it, load your own CSS for the <code>ph-*</code> classes).
        </li>
      </ul>

      <h2>1. Install</h2>
      <docs-code [code]="install" label="Install command" />

      <h2>2. Include the styles</h2>
      <p>
        The controls use global styles on the <code>--star-*</code> tokens. Add the compiled CSS and
        the two Phosphor icon weights that the controls use to the <code>styles</code> of your build
        target in <code>angular.json</code>:
      </p>
      <docs-code [code]="angularJson" label="angular.json styles" />
      <p>
        The global stylesheet <code>styles/star-ng.css</code> has every control and is about 460 kB
        raw (about 57 kB gzipped). That is more than the default budget of the initial bundle of a
        new Angular application (500 kB warning, 1 MB error), so <code>ng build</code> can warn or
        fail. Raise the <code>initial</code> budget in the production configuration of
        <code>angular.json</code>:
      </p>
      <docs-code [code]="budgets" label="angular.json budgets" />
      <p>
        If your application uses Sass, you can use the SCSS entry instead. You then compile the
        styles with your own build and can include only the tokens:
      </p>
      <docs-code [code]="scss" label="Sass entry" />

      <h2>3. Use a control</h2>
      <p>
        Every control group is an entry point of the package. Import from the entry point, not from
        the package root, to keep your bundle small.
      </p>
      <docs-code [code]="usage" label="Component code" />
      <docs-example heading="Result" source="getting-started/result">
        <star-button leadingIcon="ph-bold ph-plus">New order</star-button>
      </docs-example>

      <h2>Supported Angular versions</h2>
      <div class="docs-table-wrap">
        <table class="docs-table">
          <caption>
            Supported Angular versions
          </caption>
          <thead>
            <tr>
              <th scope="col">StarNG</th>
              <th scope="col">Angular</th>
              <th scope="col">Status</th>
              <th scope="col">Support for the Angular major ends</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1.x</td>
              <td>22</td>
              <td>Active</td>
              <td>With Angular's own long-term support for 22, about December 2027</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        StarNG supports an Angular major for as long as Angular supports it (about 18 months). A new
        Angular major is added in a StarNG minor release, usually within two weeks of its release,
        once the compatibility check passes; a major is dropped only in a StarNG major release,
        after Angular's long-term support for it has ended. The package is built with the lowest
        supported major and tested against every supported one, and the previous StarNG major gets
        critical and security fixes for six months. To update, update Angular first, then StarNG:
      </p>
      <docs-code [code]="update" label="Update commands" />

      <h2>Next steps</h2>
      <ul>
        <li><strong>Theming and tokens</strong>: set your own colors, radius and fonts.</li>
        <li><strong>Dark mode</strong>: the theme service and the first-paint script.</li>
        <li><strong>Forms</strong>: Signal Forms and Reactive Forms.</li>
        <li><strong>Internationalisation</strong>: translate the built-in control text.</li>
      </ul>
    </docs-page>
  `,
})
export class GettingStartedGuide {
  protected readonly install = `pnpm add @star-ng/ui @angular/cdk @phosphor-icons/web
# or
npm install @star-ng/ui @angular/cdk @phosphor-icons/web`;

  protected readonly update = `ng update @angular/core@23 @angular/cli@23 @angular/cdk@23
ng update @star-ng/ui`;

  protected readonly angularJson = `"styles": [
  "@phosphor-icons/web/bold/style.css",
  "@phosphor-icons/web/fill/style.css",
  "@star-ng/ui/styles/star-ng.css",
  "src/styles.scss"
]`;

  protected readonly budgets = `"budgets": [
  { "type": "initial", "maximumWarning": "2MB", "maximumError": "3MB" }
]`;

  protected readonly scss = `// src/styles.scss
@use '@star-ng/ui/styles/star-ng'; // tokens, base rules and every control

// Or only the tokens, for example in a micro frontend that gets the control styles from its host:
// @use '@star-ng/ui/styles/tokens';`;

  protected readonly usage = `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { StarButton } from '@star-ng/ui/button';

@Component({
  selector: 'app-orders',
  imports: [StarButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: \`<star-button leadingIcon="ph-bold ph-plus" (pressed)="create()">New order</star-button>\`,
})
export class Orders {
  create(): void {}
}`;
}
