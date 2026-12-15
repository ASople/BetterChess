import { describe, expect, it } from 'vitest';
import { sanitizeSvgContent, validateMediaFile } from '../src/utils/fileValidation';

describe('File validation & SVG XSS sanitization', () => {
  it('strips script tags, event handlers, and javascript URLs from uploaded SVGs', () => {
    const dirtySvg = `<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>evil()</script><a href="javascript:alert(2)"><circle cx="24" cy="24" r="10" onclick="hack()"/></a></svg>`;
    const clean = sanitizeSvgContent(dirtySvg);
    expect(clean.toLowerCase()).not.toContain('<script');
    expect(clean.toLowerCase()).not.toContain('onload=');
    expect(clean.toLowerCase()).not.toContain('onclick=');
    expect(clean.toLowerCase()).not.toContain('javascript:');
    expect(clean).toContain('<circle');
  });

  it('rejects unsupported video MIME types', async () => {
    const badFile = new File(['dummy'], 'clip.exe', { type: 'application/x-msdownload' });
    const res = await validateMediaFile(badFile, 'background-video');
    expect(res.valid).toBe(false);
  });

  it('accepts valid MP4 video under limit', async () => {
    const okFile = new File([new Uint8Array([0, 1, 2])], 'loop.mp4', { type: 'video/mp4' });
    const res = await validateMediaFile(okFile, 'background-video');
    expect(res.valid).toBe(true);
  });
});
