import { describe, expect, it } from 'vitest';
import { languageFromFilename, slugify } from './index';

describe('slugify', () => {
  it('normalizes names', () => {
    expect(slugify('My Cool Project!')).toBe('my-cool-project');
  });
});

describe('languageFromFilename', () => {
  it('maps common extensions', () => {
    expect(languageFromFilename('app.tsx')).toBe('typescript');
    expect(languageFromFilename('main.py')).toBe('python');
    expect(languageFromFilename('index.html')).toBe('html');
  });
});
