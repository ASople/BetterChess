import { describe, expect, it } from 'vitest';
import arenaHtml from '../arena.html?raw';
import {
  buildArrowGeometry,
  isKnightJump,
  toggleArrowMark,
  toggleSquareMark,
} from '../src/utils/boardMarkings';

describe('Board Markings & Docked Color Scheme', () => {
  it('toggles square highlights cleanly', () => {
    let list = toggleSquareMark([], 'e4');
    expect(list).toEqual(['e4']);
    list = toggleSquareMark(list, 'd5');
    expect(list).toEqual(['e4', 'd5']);
    list = toggleSquareMark(list, 'e4');
    expect(list).toEqual(['d5']);
  });

  it('toggles arrows cleanly and ignores zero-length arrows', () => {
    let arrows = toggleArrowMark([], 'e2', 'e4');
    expect(arrows).toEqual([{ from: 'e2', to: 'e4' }]);
    arrows = toggleArrowMark(arrows, 'e2', 'e2');
    expect(arrows).toEqual([{ from: 'e2', to: 'e4' }]);
    arrows = toggleArrowMark(arrows, 'e2', 'e4');
    expect(arrows).toEqual([]);
  });

  it('detects knight jumps accurately', () => {
    expect(isKnightJump('g1', 'f3')).toBe(true);
    expect(isKnightJump('b8', 'c6')).toBe(true);
    expect(isKnightJump('e2', 'e4')).toBe(false);
    expect(isKnightJump('a1', 'h8')).toBe(false);
  });

  it('builds valid SVG paths and 3-vertex arrowheads for straight, knight, and flipped arrows', () => {
    const straight = buildArrowGeometry('e2', 'e4', false);
    expect(straight.shaftPath).toMatch(/^M \d+\.\d+ \d+\.\d+ L \d+\.\d+ \d+\.\d+$/);
    expect(straight.headPoints.trim().split(/\s+/).length).toBe(3);

    const knight = buildArrowGeometry('g1', 'f3', false);
    expect(knight.shaftPath).toMatch(
      /^M \d+\.\d+ \d+\.\d+ L \d+\.\d+ \d+\.\d+ L \d+\.\d+ \d+\.\d+$/,
    );
    expect(knight.headPoints.trim().split(/\s+/).length).toBe(3);

    const flipped = buildArrowGeometry('e2', 'e4', true);
    expect(flipped.shaftPath).not.toBe(straight.shaftPath);
  });

  it('declares dark color-scheme meta in arena.html to prevent Chromium white iframe backdrop', () => {
    expect(arenaHtml).toContain('<meta name="color-scheme" content="dark"');
  });
});
