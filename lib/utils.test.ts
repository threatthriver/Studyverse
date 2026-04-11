import { describe, it, expect } from 'vitest';
import { cn } from './utils';

describe('cn utility', () => {
  it('should merge basic strings', () => {
    expect(cn('class1', 'class2')).toBe('class1 class2');
  });

  it('should handle falsy values', () => {
    expect(cn('class1', undefined, null, false, 'class2', '')).toBe('class1 class2');
  });

  it('should handle conditional classes using objects', () => {
    expect(cn({
      'class1': true,
      'class2': false,
      'class3': true
    })).toBe('class1 class3');
  });

  it('should handle arrays', () => {
    expect(cn(['class1', 'class2'], ['class3'])).toBe('class1 class2 class3');
  });

  it('should correctly merge and override Tailwind classes', () => {
    // Tailwind classes should be merged correctly (twMerge behavior)
    expect(cn('p-4', 'p-8')).toBe('p-8');
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500');
    expect(cn('bg-red-500 hover:bg-red-600', 'hover:bg-blue-600')).toBe('bg-red-500 hover:bg-blue-600');
  });

  it('should combine all behaviors: arrays, falsy values, objects, and tailwind merging', () => {
    expect(cn(
      'p-4',
      ['text-red-500', undefined],
      { 'p-8': true, 'bg-blue-500': false },
      'text-blue-500'
    )).toBe('p-8 text-blue-500');
  });
});
