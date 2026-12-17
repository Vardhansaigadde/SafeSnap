import { describe, expect, it } from 'vitest';
import {
  buildFamilyCardText,
  buildMockScamAnalysis,
  SCAM_PLAYBOOKS,
} from './mockScamData';

describe('buildMockScamAnalysis', () => {
  it('flags fake job scam with tactics and switches numbered actions when alreadyPaid changes', () => {
    const text =
      'Urgent hiring! Part-time job work from home, pay a refundable registration fee to confirm your slot.';

    const unpaid = buildMockScamAnalysis(text, { alreadyPaid: false });
    const paid = buildMockScamAnalysis(text, { alreadyPaid: true });

    expect(unpaid.is_mock).toBe(true);
    expect(unpaid.flagged).toBe(true);
    expect(unpaid.tactics.length).toBeGreaterThan(0);
    expect(unpaid.matched_playbooks[0].id).toBe('job');
    expect(unpaid.actions[0]).toMatch(/do not pay/i);

    expect(paid.already_paid).toBe(true);
    expect(paid.risk_level).toBe('critical');
    expect(paid.pressure_score).toBeGreaterThanOrEqual(88);
    expect(paid.actions[0]).toMatch(/call 1930 immediately/i);
    expect(paid.actions).not.toEqual(unpaid.actions);
  });

  it('keeps blackmail playbook strictly text-only with zero links to photo pages', () => {
    const blackmail = SCAM_PLAYBOOKS.find((p) => p.id === 'blackmail');
    const serialized = JSON.stringify(blackmail).toLowerCase();
    expect(serialized).not.toContain('/photo');
    expect(serialized).not.toContain('evidence pack');
    expect(serialized).not.toContain('source finder');
    expect(serialized).not.toContain('upload a photo');
  });

  it('returns unflagged no-red-flags result with safety disclaimer for benign messages', () => {
    const clean = buildMockScamAnalysis(
      'Meeting moved to 4 PM tomorrow in Room 204.'
    );
    expect(clean.flagged).toBe(false);
    expect(clean.risk_level).toBe('none');
    expect(clean.no_red_flags_note).toMatch(/does not prove the message is safe/i);
    expect(buildFamilyCardText()).toContain('1930');
  });
});
