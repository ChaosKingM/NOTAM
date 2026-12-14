import { useCallback, useEffect, useState } from 'react';

export type HudToolId = 'notam' | 'kml' | 'filters' | 'mark';

export interface HudState {
  activeTool: HudToolId | null;
  isZenMode: boolean;
}

export type EscapeResolution = 'exit-zen' | 'close-drawer' | 'fallback';

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

interface EditableTargetLike {
  tagName?: string;
  isContentEditable?: boolean;
}

/**
 * Returns true when a keyboard event originates from an editable input so
 * single-letter shortcuts like `H` (Zen Mode) do not fire while typing.
 */
export function isEditableTarget(target: EventTarget | EditableTargetLike | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const candidate = target as EditableTargetLike;
  if (candidate.isContentEditable) return true;
  if (typeof candidate.tagName === 'string' && EDITABLE_TAGS.has(candidate.tagName.toUpperCase())) {
    return true;
  }
  return false;
}

export function toggleHudTool(state: HudState, tool: HudToolId): HudState {
  if (state.isZenMode) {
    return { activeTool: tool, isZenMode: false };
  }
  return {
    ...state,
    activeTool: state.activeTool === tool ? null : tool,
  };
}

export function closeHudDrawer(state: HudState): HudState {
  if (state.activeTool === null) return state;
  return { ...state, activeTool: null };
}

export function toggleHudZenMode(state: HudState): HudState {
  return { ...state, isZenMode: !state.isZenMode };
}

export function exitHudZenMode(state: HudState): HudState {
  if (!state.isZenMode) return state;
  return { ...state, isZenMode: false };
}

export function resolveEscapeAction(state: HudState): EscapeResolution {
  if (state.isZenMode) return 'exit-zen';
  if (state.activeTool !== null) return 'close-drawer';
  return 'fallback';
}

export interface UseHudStateOptions {
  initialTool?: HudToolId | null;
  onEscapeWhenDrawerClosed?: () => void;
}

export function useHudState(options: UseHudStateOptions = {}) {
  const { initialTool = 'notam', onEscapeWhenDrawerClosed } = options;

  const [hud, setHud] = useState<HudState>({
    activeTool: initialTool,
    isZenMode: false,
  });

  const toggleTool = useCallback((tool: HudToolId) => {
    setHud((prev) => toggleHudTool(prev, tool));
  }, []);

  const closeDrawer = useCallback(() => {
    setHud((prev) => closeHudDrawer(prev));
  }, []);

  const toggleZenMode = useCallback(() => {
    setHud((prev) => toggleHudZenMode(prev));
  }, []);

  const exitZenMode = useCallback(() => {
    setHud((prev) => exitHudZenMode(prev));
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        const action = resolveEscapeAction(hud);
        if (action === 'exit-zen') {
          setHud((prev) => exitHudZenMode(prev));
          return;
        }
        if (action === 'close-drawer') {
          setHud((prev) => closeHudDrawer(prev));
          return;
        }
        onEscapeWhenDrawerClosed?.();
        return;
      }

      if (
        (event.key === 'h' || event.key === 'H') &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        setHud((prev) => toggleHudZenMode(prev));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hud, onEscapeWhenDrawerClosed]);

  return {
    activeTool: hud.activeTool,
    isZenMode: hud.isZenMode,
    toggleTool,
    closeDrawer,
    toggleZenMode,
    exitZenMode,
  };
}
