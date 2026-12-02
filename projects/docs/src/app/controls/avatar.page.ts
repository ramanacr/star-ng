import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { StarAvatar } from '@star-ng/ui/avatar';
import { DOCS, DocsRow } from '../shared/docs';

@Component({
  encapsulation: ViewEncapsulation.None,
  styleUrl: './avatar.page.scss',
  selector: 'docs-avatar-page',
  imports: [DOCS, StarAvatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <docs-page
      heading="Avatar"
      lead="A small round or square image of a person or an account. It shows the initials of a name when there is no image, and an icon when there is no name. The PrimeNG equivalent is p-avatar."
      importFrom="import { StarAvatar } from '@star-ng/ui/avatar';"
    >
      <docs-example heading="Initials and icon" source="avatar/basic">
        <star-avatar name="Jane Doe" />
        <star-avatar name="Sam Lee" shape="square" />
        <star-avatar />
        <star-avatar name="Ava Stone" icon="ph-bold ph-buildings" />
      </docs-example>

      <docs-example
        heading="Sizes"
        source="avatar/sizes"
        note="The sizes are sm, md (default), lg and xl."
      >
        <star-avatar name="Jane Doe" size="sm" />
        <star-avatar name="Jane Doe" size="md" />
        <star-avatar name="Jane Doe" size="lg" />
        <star-avatar name="Jane Doe" size="xl" />
      </docs-example>

      <docs-example
        heading="Image with a fallback"
        source="avatar/image"
        note="When the image fails to load, the avatar shows the initials."
      >
        <star-avatar name="Broken Image" image="data:," size="lg" />
      </docs-example>

      <docs-api [of]="['StarAvatar']" [cssVars]="cssVars" />
    </docs-page>
  `,
})
export class AvatarPage {
  protected readonly cssVars: readonly DocsRow[] = [
    {
      name: '--star-avatar-size-sm',
      description: 'Width and height of a sm avatar. Default 2rem.',
    },
    {
      name: '--star-avatar-size-md',
      description: 'Width and height of a md avatar. Default 2.5rem.',
    },
    {
      name: '--star-avatar-size-lg',
      description: 'Width and height of a lg avatar. Default 3rem.',
    },
    {
      name: '--star-avatar-size-xl',
      description: 'Width and height of a xl avatar. Default 4rem.',
    },
    {
      name: '--star-avatar-font-size-sm',
      description: 'Font size of the initials of a sm avatar. Default 0.75rem.',
    },
    {
      name: '--star-avatar-font-size-md',
      description: 'Font size of the initials of a md avatar. Default 0.875rem.',
    },
    {
      name: '--star-avatar-font-size-lg',
      description: 'Font size of the initials of a lg avatar. Default 1rem.',
    },
    {
      name: '--star-avatar-font-size-xl',
      description: 'Font size of the initials of a xl avatar. Default 1.25rem.',
    },
    { name: '--star-text-strong', description: 'Background of the avatar.' },
    { name: '--star-on-tone', description: 'Color of the initials and the icon.' },
    { name: '--star-radius-md', description: 'Corner radius of a square avatar.' },
  ];
}
