import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StarBanner, StarBannerRole, StarBannerSeverity } from '@star-ng/ui/banner';
import { StarMessage, StarMessageRole, StarMessageSeverity } from './message';

@Component({
  imports: [StarMessage, StarBanner],
  template: `
    <star-message class="bound" [severity]="severity()" [role]="role()">Bound</star-message>
    <star-message class="note" role="note">A static note</star-message>
    <star-message class="none" role="none" severity="error">No role</star-message>
    <star-banner class="banner" [severity]="bannerSeverity()" [role]="bannerRole()"
      >Notice</star-banner
    >
    <star-banner class="banner-none" role="none">Static notice</star-banner>
  `,
})
class Host {
  readonly severity = signal<StarMessageSeverity>('info');
  readonly role = signal<StarMessageRole | null>(null);
  readonly bannerSeverity = signal<StarBannerSeverity>('info');
  readonly bannerRole = signal<StarBannerRole | null>(null);
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return {
    host: fixture.componentInstance,
    stable: () => fixture.whenStable(),
    role: (selector: string) => el.querySelector(selector)!.getAttribute('role'),
    hasRole: (selector: string) => el.querySelector(selector)!.hasAttribute('role'),
  };
}

describe('StarMessage and StarBanner role', () => {
  it('message: status by default, alert for error, as before', async () => {
    const t = await setup();
    expect(t.role('.bound')).toBe('status');
    t.host.severity.set('error');
    await t.stable();
    expect(t.role('.bound')).toBe('alert');
  });

  it('message: the role input wins over the severity', async () => {
    const t = await setup();
    t.host.severity.set('error');
    t.host.role.set('status');
    await t.stable();
    expect(t.role('.bound')).toBe('status');
    t.host.role.set('note');
    await t.stable();
    expect(t.role('.bound')).toBe('note');
    t.host.role.set('alert');
    t.host.severity.set('info');
    await t.stable();
    expect(t.role('.bound')).toBe('alert');
    t.host.role.set('none');
    await t.stable();
    expect(t.hasRole('.bound')).toBe(false);
    t.host.role.set(null);
    await t.stable();
    expect(t.role('.bound')).toBe('status');
  });

  it('message: a static role attribute works, and none renders no role at all', async () => {
    const t = await setup();
    expect(t.role('.note')).toBe('note');
    // Not role="none" (presentational): no role attribute, and no live region.
    expect(t.hasRole('.none')).toBe(false);
  });

  it('banner: status, alert for danger, and the role input', async () => {
    const t = await setup();
    expect(t.role('.banner')).toBe('status');
    t.host.bannerSeverity.set('danger');
    await t.stable();
    expect(t.role('.banner')).toBe('alert');
    t.host.bannerRole.set('note');
    await t.stable();
    expect(t.role('.banner')).toBe('note');
    t.host.bannerRole.set('none');
    await t.stable();
    expect(t.hasRole('.banner')).toBe(false);
    expect(t.hasRole('.banner-none')).toBe(false);
  });
});
