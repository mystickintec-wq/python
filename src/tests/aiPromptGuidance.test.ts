import { describe, expect, it } from 'vitest';
import {
  CODE_REVIEW_QUALITY_GUIDANCE,
  LEARNING_PLAN_QUALITY_GUIDANCE,
  TUTOR_QUALITY_GUIDANCE,
} from '../lib/aiPromptGuidance';
import { buildFrontendTutorInstruction } from '../lib/aiService';

describe('CODE QUEST AI teaching guidance', () => {
  it('teaches progressively and treats learner-provided content as untrusted data', () => {
    const instruction = buildFrontendTutorInstruction('absolute_beginner', {
      activeView: 'lesson',
      currentDayNumber: 4,
      currentDayTitle: 'Variables',
    });

    expect(instruction).toContain('Day 4');
    expect(instruction).toContain('Teach one main idea at a time');
    expect(instruction).toContain('progressive hints first');
    expect(instruction).toContain('untrusted content');
    expect(instruction).toContain('Never claim that code was executed or tested');
  });

  it('requires evidence-based, actionable code reviews', () => {
    expect(CODE_REVIEW_QUALITY_GUIDANCE).toContain(
      'Report only issues supported by the supplied code or error output'
    );
    expect(CODE_REVIEW_QUALITY_GUIDANCE).toContain(
      'Separate correctness problems from readability suggestions'
    );
    expect(CODE_REVIEW_QUALITY_GUIDANCE).toContain(
      'smallest useful correction'
    );
  });

  it('requires learning recommendations to be grounded in supplied progress', () => {
    expect(LEARNING_PLAN_QUALITY_GUIDANCE).toContain(
      'Base every recommendation only on the supplied learning metrics and topic signals'
    );
    expect(LEARNING_PLAN_QUALITY_GUIDANCE).toContain(
      'a learning streak as a consistency signal, not proof of mastery'
    );
    expect(LEARNING_PLAN_QUALITY_GUIDANCE).toContain(
      'Do not claim a lesson title is an exact catalogue title unless it is supplied'
    );
  });

  it('keeps the three AI experiences with independent guidance', () => {
    expect(TUTOR_QUALITY_GUIDANCE).toContain('EXERCISE SUPPORT');
    expect(CODE_REVIEW_QUALITY_GUIDANCE).toContain('REVIEW STANDARD');
    expect(LEARNING_PLAN_QUALITY_GUIDANCE).toContain('PERSONALIZATION STANDARD');
  });
});
