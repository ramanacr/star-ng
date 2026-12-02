import { Location } from '@angular/common';
import { inject } from '@angular/core';

/** The path of a URL without query and fragment, `/` for the home page. */
export function pathOf(url: string): string {
  return url.split(/[?#]/)[0] || '/';
}

/**
 * The path of the page that the browser shows, for the first value of a field. `Router.url` is
 * `/` until the first navigation ends, but the prerendered page is already the page of the
 * address: a field seeded from `Router.url` changes twice while the application starts (for the
 * navigation, a group of the page closes and opens again). Call it in an injection context, and
 * follow `NavigationEnd` for the later pages.
 */
export function currentPath(): string {
  return pathOf(inject(Location).path());
}
