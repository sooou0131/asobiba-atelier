import { describe, expect, it } from 'vitest';
import { classifyViewportRegime } from '../hooks/useViewportRegime';
import { SEED_POSTS } from '../data/seedData';

describe('Aspect-ratio regime classifier', () => {
  it('classifies ultrawide, desktop, square, and portrait viewports accurately', () => {
    expect(classifyViewportRegime(1680, 900)).toBe('ultrawide');
    expect(classifyViewportRegime(1280, 860)).toBe('desktop');
    expect(classifyViewportRegime(900, 900)).toBe('square');
    expect(classifyViewportRegime(390, 844)).toBe('portrait');
  });
});

describe('Multi-image media aggregation', () => {
  it('aggregates multiple images across all seed posts cleanly', () => {
    const allImages = SEED_POSTS.filter((p) => !p.deletedAt).flatMap((p) => p.images);
    expect(allImages.length).toBeGreaterThanOrEqual(8);
  });
});
