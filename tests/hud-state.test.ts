import { describe, expect, it } from 'vitest';
import {
  closeHudDrawer,
  exitHudZenMode,
  isEditableTarget,
  resolveEscapeAction,
  toggleHudTool,
  toggleHudZenMode,
  type HudState,
} from '../src/frontend/src/hooks/useHudState';
import {
  hasActiveNotamFilters,
  INITIAL_FILTER_STATE,
} from '../src/frontend/src/services/notam-filter';
import {
  getInitialHudTool,
  isMobileViewportWidth,
  MOBILE_BREAKPOINT_PX,
} from '../src/frontend/src/hooks/useIsMobile';

describe('HUD Command Rail, Drawer & Zen Mode state logic', () => {
  it('toggles an active tool off when clicked again and switches cleanly between tools', () => {
    const initial: HudState = { activeTool: 'notam', isZenMode: false };

    const collapsed = toggleHudTool(initial, 'notam');
    expect(collapsed).toEqual({ activeTool: null, isZenMode: false });

    const openedKml = toggleHudTool(collapsed, 'kml');
    expect(openedKml).toEqual({ activeTool: 'kml', isZenMode: false });

    const switchedFilters = toggleHudTool(openedKml, 'filters');
    expect(switchedFilters).toEqual({ activeTool: 'filters', isZenMode: false });
  });

  it('exits Zen Mode and opens the requested tool when toggling a tool from Zen Mode', () => {
    const zenState: HudState = { activeTool: 'notam', isZenMode: true };
    expect(toggleHudTool(zenState, 'kml')).toEqual({
      activeTool: 'kml',
      isZenMode: false,
    });
  });

  it('toggles Zen Mode on and off while preserving the previously active drawer', () => {
    const initial: HudState = { activeTool: 'kml', isZenMode: false };

    const enteredZen = toggleHudZenMode(initial);
    expect(enteredZen).toEqual({ activeTool: 'kml', isZenMode: true });

    const exitedZen = toggleHudZenMode(enteredZen);
    expect(exitedZen).toEqual({ activeTool: 'kml', isZenMode: false });
  });

  it('closes only the active drawer without entering Zen Mode', () => {
    const state: HudState = { activeTool: 'mark', isZenMode: false };
    expect(closeHudDrawer(state)).toEqual({ activeTool: null, isZenMode: false });
    expect(exitHudZenMode(state)).toBe(state);
  });

  it('resolves Escape priority: exit Zen Mode -> close drawer -> fallback', () => {
    expect(resolveEscapeAction({ activeTool: 'notam', isZenMode: true })).toBe('exit-zen');
    expect(resolveEscapeAction({ activeTool: 'notam', isZenMode: false })).toBe('close-drawer');
    expect(resolveEscapeAction({ activeTool: null, isZenMode: false })).toBe('fallback');
  });

  it('guards single-key shortcuts when focus is inside editable fields', () => {
    expect(isEditableTarget({ tagName: 'INPUT' })).toBe(true);
    expect(isEditableTarget({ tagName: 'textarea' })).toBe(true);
    expect(isEditableTarget({ tagName: 'SELECT' })).toBe(true);
    expect(isEditableTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true);
    expect(isEditableTarget({ tagName: 'BUTTON', isContentEditable: false })).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });

  it('detects active NOTAM filter state for Command Rail badge indicator', () => {
    expect(hasActiveNotamFilters(INITIAL_FILTER_STATE)).toBe(false);
    expect(hasActiveNotamFilters({ ...INITIAL_FILTER_STATE, datum: 'AGL' })).toBe(true);
    expect(hasActiveNotamFilters({ ...INITIAL_FILTER_STATE, min: '500' })).toBe(true);
    expect(hasActiveNotamFilters({ ...INITIAL_FILTER_STATE, dateStart: '260101' })).toBe(true);
  });

  it('switches to mobile layout below 768px and starts with collapsed bottom sheet on mobile', () => {
    expect(MOBILE_BREAKPOINT_PX).toBe(768);
    expect(isMobileViewportWidth(375)).toBe(true);
    expect(isMobileViewportWidth(767)).toBe(true);
    expect(isMobileViewportWidth(768)).toBe(false);
    expect(isMobileViewportWidth(1440)).toBe(false);

    expect(getInitialHudTool(390)).toBeNull();
    expect(getInitialHudTool(768)).toBe('notam');
  });
});
