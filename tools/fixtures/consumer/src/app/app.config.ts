import { ApplicationConfig } from '@angular/core';
import { provideStarUiText } from '@star-ng/ui/core';
import { STAR_UI_TEXT_DE } from '@star-ng/ui/i18n/de';

export const appConfig: ApplicationConfig = {
  providers: [provideStarUiText(STAR_UI_TEXT_DE)],
};
