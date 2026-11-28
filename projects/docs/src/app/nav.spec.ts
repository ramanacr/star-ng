import { DOCS_GROUP_ICONS, DOCS_NAV } from './nav';

describe('docs navigation data', () => {
  it('has a Phosphor icon for every group, and no icon for a group that does not exist', () => {
    const labels = DOCS_NAV.map((group) => group.label);
    expect(Object.keys(DOCS_GROUP_ICONS).sort()).toEqual([...labels].sort());
    for (const icon of Object.values(DOCS_GROUP_ICONS)) {
      expect(icon).toMatch(/^ph-bold ph-[a-z-]+$/);
    }
  });

  it('gives every page a unique path', () => {
    const paths = DOCS_NAV.flatMap((group) => group.items.map((item) => item.path));
    expect(new Set(paths).size).toBe(paths.length);
  });
});
