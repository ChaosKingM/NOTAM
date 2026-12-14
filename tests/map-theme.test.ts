import { describe, expect, it } from 'vitest';
import { DAY_MAP_THEME, getMapTheme, NIGHT_MAP_THEME } from '../src/frontend/src/map/map-theme';

describe('Map Day/Night Visual Themes', () => {
  it('selects reinforced high-contrast Day theme for OSM (basic) mode', () => {
    const theme = getMapTheme(false);
    expect(theme).toEqual(DAY_MAP_THEME);
    expect(theme.mode).toBe('day');
    expect(theme.styleName).toBe('basic');
    expect(theme.notamLineColor).toBe('#007ea3');
    expect(theme.selectedLineColor).toBe('#d96800');
    expect(theme.kmlPointStrokeColor).toBe('#0b0e14');
    expect(theme.notamLineWidth).toBeGreaterThan(NIGHT_MAP_THEME.notamLineWidth);
  });

  it('selects luminous Night theme for Satellite Hybrid mode', () => {
    const theme = getMapTheme(true);
    expect(theme).toEqual(NIGHT_MAP_THEME);
    expect(theme.mode).toBe('night');
    expect(theme.styleName).toBe('hybrid');
    expect(theme.notamLineColor).toBe('#00bef0');
    expect(theme.selectedLineColor).toBe('#ff9800');
    expect(theme.kmlPointStrokeColor).toBe('#ffffff');
    expect(theme.notamFillOpacity).toBeGreaterThan(DAY_MAP_THEME.notamFillOpacity);
  });
});
