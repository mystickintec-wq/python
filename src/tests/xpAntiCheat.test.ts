import { describe, expect, it } from 'vitest';
import {
  auditXpTransactions,
  isValidCanonicalXpSourceKey,
  resolveAuthoritativeMaxXp,
  signXpReceipt,
  verifyXpReceipt,
} from '../lib/serverGrader';

describe('XP Anti-Cheat: Canonical SourceKeys, Authoritative Caps & HMAC Receipts', () => {
  it('accepts all legitimate canonical XP source keys across all learning pathways', () => {
    const validKeys = [
      'day_1_lesson',
      'day_30_tier3',
      'day_15_quiz',
      'day_7_challenge',
      'ach_first_blood',
      'streak_bonus_7',
      'daily_sprint_2026-11-30',
      'weekly_consistency_2026-W48',
      'weekly_builder_2026-W48',
      'smart_exam_exam_l1_zero',
      'zero_ex_m1_intro',
      'zero_quiz_m1_intro',
      'bmap_ex_1',
      'bmap_quiz_1',
      'mastery_list_comprehensions',
      'practice_p1',
      'practice_quiz_speed1',
      'project_cli_tracker',
    ];
    for (const key of validKeys) {
      expect(isValidCanonicalXpSourceKey(key)).toBe(true);
    }
  });

  it('rejects fabricated, arbitrary, or out-of-range XP source keys', () => {
    const bogusKeys = [
      'free_xp_hack_1',
      'day_0_lesson',
      'day_31_lesson',
      'day_999_tier1',
      'ach_',
      'random_key_12345',
      'day_1_lesson_duplicate',
      '',
    ];
    for (const key of bogusKeys) {
      expect(isValidCanonicalXpSourceKey(key)).toBe(false);
    }
  });

  it('enforces authoritative server XP caps per activity type', () => {
    expect(resolveAuthoritativeMaxXp('day_1_lesson')).toBe(120);
    expect(resolveAuthoritativeMaxXp('day_1_tier1')).toBe(250);
    expect(resolveAuthoritativeMaxXp('day_1_tier3')).toBe(250);
    expect(resolveAuthoritativeMaxXp('day_1_quiz')).toBe(200);
    expect(resolveAuthoritativeMaxXp('smart_exam_exam_l6_prof')).toBe(400);
    expect(resolveAuthoritativeMaxXp('project_capstone_api')).toBe(400);
    expect(resolveAuthoritativeMaxXp('streak_bonus_7')).toBe(500);
    expect(resolveAuthoritativeMaxXp('daily_sprint_2026-11-30')).toBe(60);
    expect(resolveAuthoritativeMaxXp('invalid_key')).toBe(0);
  });

  it('signs and verifies XP receipts while rejecting amount inflation, UID swapping, and forged hashes', () => {
    const uid = 'student_uid_abc123';
    const sourceKey = 'day_5_tier2';
    const amount = 90;

    const hash = signXpReceipt({ uid, sourceKey, amount });
    expect(hash).toMatch(/^[a-f0-9]{32}$/);
    expect(verifyXpReceipt({ uid, sourceKey, amount, verificationHash: hash })).toBe(true);

    // Inflated XP amount must fail signature check
    expect(verifyXpReceipt({ uid, sourceKey, amount: 250, verificationHash: hash })).toBe(false);
    // Cross-student replay must fail signature check
    expect(
      verifyXpReceipt({ uid: 'other_student_uid', sourceKey, amount, verificationHash: hash })
    ).toBe(false);
    // Different sourceKey replay must fail signature check
    expect(
      verifyXpReceipt({ uid, sourceKey: 'day_6_tier2', amount, verificationHash: hash })
    ).toBe(false);
    // Forged hash must fail signature check
    expect(
      verifyXpReceipt({ uid, sourceKey, amount, verificationHash: '0'.repeat(32) })
    ).toBe(false);
  });

  it('audits an XP ledger batch and flags duplicates, cap violations, non-canonical keys, and forged receipts', () => {
    const uid = 'beta_student_01';
    const validHash = signXpReceipt({ uid, sourceKey: 'day_1_lesson', amount: 50 });

    const audit = auditXpTransactions([
      // Valid server-sealed transaction
      { id: `${uid}_day_1_lesson`, userId: uid, sourceKey: 'day_1_lesson', amount: 50, verificationHash: validHash },
      // Valid legacy pre-seal transaction (within cap, no hash -> unverifiedCount, not anomaly)
      { id: `${uid}_day_2_lesson`, userId: uid, sourceKey: 'day_2_lesson', amount: 50 },
      // Duplicate claim for day_1_lesson
      { id: `${uid}_day_1_lesson_dup`, userId: uid, sourceKey: 'day_1_lesson', amount: 50, verificationHash: validHash },
      // Over-cap XP inflation with forged hash
      { id: `${uid}_day_3_lesson`, userId: uid, sourceKey: 'day_3_lesson', amount: 500, verificationHash: 'f'.repeat(32) },
      // Non-canonical fabricated sourceKey
      { id: `${uid}_hack`, userId: uid, sourceKey: 'free_xp_999', amount: 100 },
    ]);

    expect(audit.auditedCount).toBe(5);
    expect(audit.verifiedCount).toBe(2);
    expect(audit.unverifiedCount).toBe(3);
    expect(audit.duplicateCount).toBe(1);
    expect(audit.anomalyCount).toBe(3);
    expect(audit.anomalies.map((a) => a.id)).toEqual([
      `${uid}_day_1_lesson_dup`,
      `${uid}_day_3_lesson`,
      `${uid}_hack`,
    ]);
    expect(audit.anomalies[0].issues).toContain('Duplicate sourceKey for user');
    expect(audit.anomalies[1].issues).toContain('Invalid HMAC receipt signature');
    expect(audit.anomalies[2].issues).toContain('Non-canonical sourceKey');
  });
});
