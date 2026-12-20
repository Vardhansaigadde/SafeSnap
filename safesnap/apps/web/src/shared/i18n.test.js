import { describe, expect, it } from 'vitest';
import { getMessages, SUPPORTED_LANGUAGES, TRANSLATIONS } from './i18n';

describe('i18n EN / TE / HI dictionary', () => {
  it('supports EN, TE, and HI with required Task 1 sections', () => {
    expect(SUPPORTED_LANGUAGES.map((l) => l.code)).toEqual(['en', 'te', 'hi']);

    for (const code of ['en', 'te', 'hi']) {
      const msg = getMessages(code);
      expect(msg.tabs.photo).toBeTruthy();
      expect(msg.tabs.scam).toBeTruthy();
      expect(msg.home.photoCard.title).toBeTruthy();
      expect(msg.home.scamCard.title).toBeTruthy();
      expect(msg.privacySheet.points.length).toBeGreaterThan(0);
      expect(msg.footer.limits.length).toBeGreaterThan(0);
      expect(msg.footer.helplineNumber).toBe('1930');
      expect(msg.photoNav.result).toBeUndefined();
      expect(msg.photoNav.report).toBeUndefined();
      expect(msg.photoNav.finder).toBeUndefined();
    }
  });

  it('never contains prohibited claims across any language', () => {
    const serialized = JSON.stringify(TRANSLATIONS).toLowerCase();
    expect(serialized).not.toContain('prevents deepfakes');
    expect(serialized).not.toContain('100% safe');
    expect(serialized).not.toContain('unbreakable');
  });
});
