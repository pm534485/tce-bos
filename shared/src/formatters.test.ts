import { describe, it, expect } from 'vitest';
import { formatNptelResource, formatWebLinkResource } from './formatters.js';

describe('Learning resource formatters', () => {
  it('formats NPTEL courses with optional fields and URL', () => {
    expect(
      formatNptelResource({
        title: 'Digital Signal Processing',
        authors: 'Prof. S. C. Dutta Roy',
        publisher: 'IIT Delhi',
        url: 'https://nptel.ac.in/courses/117102060',
      })
    ).toBe('Digital Signal Processing; Prof. S. C. Dutta Roy; IIT Delhi; https://nptel.ac.in/courses/117102060');

    expect(formatNptelResource({ title: '', authors: '', publisher: '', url: '' })).toBe('');
    expect(formatNptelResource(null)).toBe('');
  });

  it('formats Web Resources with URL only, title + URL, or empty when blank', () => {
    expect(formatWebLinkResource({ url: 'https://ocw.mit.edu/courses/electrical-engineering/' })).toBe(
      'https://ocw.mit.edu/courses/electrical-engineering/'
    );

    expect(
      formatWebLinkResource({
        title: 'MIT OpenCourseWare:',
        url: 'https://ocw.mit.edu/courses/electrical-engineering/',
      })
    ).toBe('MIT OpenCourseWare: https://ocw.mit.edu/courses/electrical-engineering/');

    expect(formatWebLinkResource({ title: '   ', url: '   ' })).toBe('');
    expect(formatWebLinkResource({ title: '', url: '' })).toBe('');
    expect(formatWebLinkResource(undefined)).toBe('');
  });
});
