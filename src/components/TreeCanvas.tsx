import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  GitBranch,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  Move,
  Plus,
  Scan,
  Shuffle,
  Sparkles,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import {
  getCategoryInfo,
  getLocalizedCategoryDisplay,
} from '../linguistics/categories';
import { getEnglishTerminalInfo } from '../linguistics/englishMirror';
import {
  extractNominalShell,
  getActiveFocusScope,
} from '../linguistics/particles';
import {
  explainNodeInContext,
  findNode,
  findParent,
  getAvailableExpansions,
  getDescendantIds,
} from '../linguistics/treeEngine';
import type {
  InteractionMode,
  LayoutEdge,
  LayoutNode,
  SyntaxFamily,
  SyntaxNode,
  TreeLanguage,
  TreeLayout,
} from '../linguistics/types';
import { speakKorean } from '../utils/speech';

interface TreeCanvasProps {
  /** Underlying canonical Korean tree (used for role/scope metadata) */
  tree: SyntaxNode;
  /** Active display tree (Korean or English mirror) */
  displayTree: SyntaxNode;
  layout: TreeLayout;
  treeLanguage: TreeLanguage;
  selectedNodeId: string;
  hoveredNodeId: string | null;
  activePathIds: Set<string>;
  interactionMode: InteractionMode;
  moveSubtree: boolean;
  isSero: boolean;
  isMobile: boolean;
  isFullscreen: boolean;
  liveKoreanSentence?: string;
  onSelectNode: (id: string) => void;
  onHoverNode: (id: string | null) => void;
  onDragNode: (nodeId: string, dx: number, dy: number, moveSubtree: boolean) => void;
  onScrambleSiblings: (parentId: string, fromIndex: number, toIndex: number) => void;
  onSetInteractionMode: (mode: InteractionMode) => void;
  onToggleMoveSubtree: () => void;
  onAutoTidy: () => void;
  onToggleFullscreen: () => void;
  onToggleTreeLanguage: (lang: TreeLanguage) => void;
  onOpenInspectorTab?: (nodeId: string, tab: 'explain' | 'particles' | 'grow') => void;
}

function getFamilyStyleVars(family: SyntaxFamily) {
  return {
    bg: `var(--role-${family}-bg)`,
    border: `var(--role-${family}-border)`,
    fg: `var(--role-${family}-fg)`,
    thread: `var(--role-${family}-thread)`,
  };
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

const MIN_ZOOM = 0.32;
const MAX_ZOOM = 2.2;

export function TreeCanvas({
  tree,
  displayTree,
  layout,
  treeLanguage,
  selectedNodeId,
  hoveredNodeId,
  activePathIds,
  interactionMode,
  moveSubtree,
  isSero,
  isMobile,
  isFullscreen,
  liveKoreanSentence,
  onSelectNode,
  onHoverNode,
  onDragNode,
  onScrambleSiblings,
  onSetInteractionMode,
  onToggleMoveSubtree,
  onAutoTidy,
  onToggleFullscreen,
  onToggleTreeLanguage,
  onOpenInspectorTab,
}: TreeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [tidyFitCounter, setTidyFitCounter] = useState(0);
  const [popoverNodeId, setPopoverNodeId] = useState<string | null>(null);
  const [containerSize, setContainerSize] = useState({ w: 960, h: 640 });

  // Live refs so wheel/pinch listeners always read fresh pan/zoom without re-binding
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(pan);
  panRef.current = pan;

  // Multi-touch pinch & empty-space double-tap state
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastEmptyTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const pinchRef = useRef<{
    startDist: number;
    startZoom: number;
    worldMidX: number;
    worldMidY: number;
  } | null>(null);

  // Synchronized 60fps coordinate tween so nodes + SVG Bezier threads glide together on Korean <-> English flip
  const [tweenCoords, setTweenCoords] = useState<Map<string, { x: number; y: number }> | null>(null);
  const prevRootIdRef = useRef<string>(tree.id);
  const prevRenderedCoordsRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const draggingRef = useRef<boolean>(false);
  draggingRef.current = draggingNodeId !== null;

  // Dismiss popover when switching to a brand-new sentence
  useEffect(() => {
    setPopoverNodeId(null);
  }, [tree.id]);

  // Dismiss popover if its node was deleted from the tree
  useEffect(() => {
    if (popoverNodeId && !findNode(tree, popoverNodeId)) {
      setPopoverNodeId(null);
    }
  }, [tree, popoverNodeId]);

  // Dismiss popover on Escape (when not fullscreen, or close popover first)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && popoverNodeId) {
        setPopoverNodeId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [popoverNodeId]);

  useEffect(() => {
    const targetMap = new Map<string, { x: number; y: number }>();
    for (const n of layout.nodes) {
      targetMap.set(n.id, { x: n.x, y: n.y });
    }

    const sameSentence = prevRootIdRef.current === tree.id;
    prevRootIdRef.current = tree.id;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // Snap immediately when loading a different sentence, while dragging, or if reduced motion is preferred
    if (
      !sameSentence ||
      draggingRef.current ||
      prefersReducedMotion ||
      prevRenderedCoordsRef.current.size === 0
    ) {
      prevRenderedCoordsRef.current = targetMap;
      setTweenCoords(null);
      return;
    }

    // Check if any shared node actually moved by more than 1.5px
    const startMap = new Map(prevRenderedCoordsRef.current);
    let maxDelta = 0;
    for (const n of layout.nodes) {
      const prev = startMap.get(n.id);
      if (prev) {
        maxDelta = Math.max(maxDelta, Math.hypot(n.x - prev.x, n.y - prev.y));
      }
    }

    if (maxDelta < 1.5) {
      prevRenderedCoordsRef.current = targetMap;
      setTweenCoords(null);
      return;
    }

    const durationMs = 520;
    let rafId = 0;
    let startTime = 0;

    const tick = (now: number) => {
      if (!startTime) startTime = now;
      const rawT = Math.min(1, (now - startTime) / durationMs);
      const t = easeInOutCubic(rawT);

      const frameMap = new Map<string, { x: number; y: number }>();
      for (const n of layout.nodes) {
        const prev = startMap.get(n.id);
        if (prev) {
          frameMap.set(n.id, {
            x: prev.x + (n.x - prev.x) * t,
            y: prev.y + (n.y - prev.y) * t,
          });
        } else {
          frameMap.set(n.id, { x: n.x, y: n.y });
        }
      }

      prevRenderedCoordsRef.current = frameMap;
      if (rawT < 1) {
        setTweenCoords(frameMap);
        rafId = window.requestAnimationFrame(tick);
      } else {
        setTweenCoords(null);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [layout, tree.id]);

  // Build effective animated nodes & edges (threads stay 100% locked onto moving nodes!)
  const renderedLayout = useMemo(() => {
    if (!tweenCoords) return layout;
    const nodes: LayoutNode[] = layout.nodes.map((ln) => {
      const c = tweenCoords.get(ln.id);
      return c ? { ...ln, x: c.x, y: c.y } : ln;
    });
    const byId = new Map<string, LayoutNode>();
    for (const n of nodes) byId.set(n.id, n);

    const edges: LayoutEdge[] = layout.edges.map((e) => {
      const from = byId.get(e.fromId);
      const to = byId.get(e.toId);
      if (!from || !to) return e;
      return {
        ...e,
        fromX: from.x,
        fromY: from.y + from.height / 2,
        toX: to.x,
        toY: to.y - to.height / 2,
      };
    });
    return { ...layout, nodes, edges };
  }, [layout, tweenCoords]);

  const dragRef = useRef<{
    type: 'node' | 'pan';
    nodeId?: string;
    startClientX: number;
    startClientY: number;
    lastClientX: number;
    lastClientY: number;
    moved: boolean;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  const fitToView = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    setContainerSize({ w: rect.width, h: rect.height });

    const padX = isMobile ? 14 : 26;
    const topSafe = isMobile ? 48 : 54;
    const bottomSafe = isMobile ? 58 : 42;
    const availW = Math.max(180, rect.width - padX * 2);
    const availH = Math.max(160, rect.height - topSafe - bottomSafe);

    const scaleX = availW / Math.max(1, layout.bounds.width);
    const scaleY = availH / Math.max(1, layout.bounds.height);
    const maxScale = isFullscreen ? 1.48 : isSero ? 1.28 : 1.22;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(maxScale, scaleX, scaleY));

    const centerTreeX = layout.bounds.minX + layout.bounds.width / 2;
    const centerTreeY = layout.bounds.minY + layout.bounds.height / 2;
    const usableCenterY = topSafe + availH / 2;

    setZoom(nextZoom);
    setPan({
      x: rect.width / 2 - centerTreeX * nextZoom,
      y: usableCenterY - centerTreeY * nextZoom,
    });
  }, [isFullscreen, isMobile, isSero, layout.bounds]);

  const fitToViewRef = useRef(fitToView);
  fitToViewRef.current = fitToView;

  // Auto-fit on sentence load, language mirror switch, layout change, fullscreen toggle, or Tidy Tree
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      fitToViewRef.current();
    });
    return () => window.cancelAnimationFrame(id);
  }, [tree.id, treeLanguage, isSero, isMobile, isFullscreen, tidyFitCounter]);

  // Refit cleanly ONLY when the canvas container itself changes dimensions
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let lastW = Math.round(el.getBoundingClientRect().width);
    let lastH = Math.round(el.getBoundingClientRect().height);
    setContainerSize({ w: lastW || 960, h: lastH || 640 });

    const obs = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.round(entry.contentRect.width);
      const h = Math.round(entry.contentRect.height);
      if (w !== lastW || h !== lastH) {
        lastW = w;
        lastH = h;
        setContainerSize({ w, h });
        fitToViewRef.current();
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const isFullscreenRef = useRef(isFullscreen);
  isFullscreenRef.current = isFullscreen;

  // Native non-passive wheel listener: zoom on pinch (ctrlKey/metaKey) or in Full Screen,
  // while letting regular mouse-wheel / trackpad scroll move the page naturally!
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-node-popover="true"]')) {
        return; // Let popover scroll internally if needed
      }

      const shouldZoom = e.ctrlKey || e.metaKey || isFullscreenRef.current;
      if (!shouldZoom) {
        return; // Allow normal page scrolling without locking the screen
      }

      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;

      const curZoom = zoomRef.current;
      const curPan = panRef.current;
      const sensitivity = e.ctrlKey || e.metaKey ? 0.009 : 0.0022;
      const factor = Math.exp(-e.deltaY * sensitivity);
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, curZoom * factor));

      const worldX = (cursorX - curPan.x) / curZoom;
      const worldY = (cursorY - curPan.y) / curZoom;

      setZoom(nextZoom);
      setPan({
        x: cursorX - worldX * nextZoom,
        y: cursorY - worldY * nextZoom,
      });
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const nodeMap = useMemo(() => {
    const map = new Map<string, LayoutNode>();
    renderedLayout.nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [renderedLayout.nodes]);

  const focusScopeBox = useMemo(() => {
    const scope = getActiveFocusScope(tree, selectedNodeId);
    if (!scope) return null;
    const targetNode = findNode(tree, scope.scopeTargetId);
    if (!targetNode) return null;
    const ids = getDescendantIds(targetNode);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const id of ids) {
      const ln = nodeMap.get(id);
      if (!ln) continue;
      minX = Math.min(minX, ln.x - ln.width / 2);
      maxX = Math.max(maxX, ln.x + ln.width / 2);
      minY = Math.min(minY, ln.y - ln.height / 2);
      maxY = Math.max(maxY, ln.y + ln.height / 2);
    }
    if (!isFinite(minX)) return null;
    const padX = 14;
    const padY = 12;
    return {
      x: minX - padX,
      y: minY - padY,
      width: maxX - minX + padX * 2,
      height: maxY - minY + padY * 2,
      label: scope.label,
      isNpi: scope.isNpi,
    };
  }, [tree, selectedNodeId, nodeMap]);

  const startTwoFingerPinchIfReady = () => {
    const el = containerRef.current;
    if (!el || activePointersRef.current.size < 2) return false;
    const pts = Array.from(activePointersRef.current.values());
    const p1 = pts[0];
    const p2 = pts[1];
    const dist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
    const rect = el.getBoundingClientRect();
    const midX = (p1.x + p2.x) / 2 - rect.left;
    const midY = (p1.y + p2.y) / 2 - rect.top;

    dragRef.current = null;
    setDraggingNodeId(null);
    setIsPanning(false);

    pinchRef.current = {
      startDist: dist,
      startZoom: zoomRef.current,
      worldMidX: (midX - panRef.current.x) / zoomRef.current,
      worldMidY: (midY - panRef.current.y) / zoomRef.current,
    };
    return true;
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (
      target.closest(
        '[data-tree-node="true"], [data-canvas-ui="true"], [data-node-popover="true"], button, input, select, a'
      )
    ) {
      return;
    }

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size >= 2) {
      startTwoFingerPinchIfReady();
      return;
    }

    setIsPanning(true);
    dragRef.current = {
      type: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      moved: false,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  };

  const handleNodePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    nodeId: string
  ) => {
    e.stopPropagation();
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size >= 2) {
      startTwoFingerPinchIfReady();
      return;
    }

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setDraggingNodeId(nodeId);
    dragRef.current = {
      type: 'node',
      nodeId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      moved: false,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Active 2-finger touch pinch-to-zoom around midpoint
    if (pinchRef.current && activePointersRef.current.size >= 2) {
      const el = containerRef.current;
      if (!el) return;
      const pts = Array.from(activePointersRef.current.values());
      const p1 = pts[0];
      const p2 = pts[1];
      const curDist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
      const rect = el.getBoundingClientRect();
      const midX = (p1.x + p2.x) / 2 - rect.left;
      const midY = (p1.y + p2.y) / 2 - rect.top;

      const { startDist, startZoom, worldMidX, worldMidY } = pinchRef.current;
      const nextZoom = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, startZoom * (curDist / startDist))
      );
      setZoom(nextZoom);
      setPan({
        x: midX - worldMidX * nextZoom,
        y: midY - worldMidY * nextZoom,
      });
      return;
    }

    const d = dragRef.current;
    if (!d) return;

    const totalDist = Math.hypot(
      e.clientX - d.startClientX,
      e.clientY - d.startClientY
    );
    if (totalDist > 4) {
      d.moved = true;
      if (d.type === 'node' && popoverNodeId) {
        setPopoverNodeId(null);
      }
    }

    if (d.type === 'pan') {
      const dx = e.clientX - d.startClientX;
      const dy = e.clientY - d.startClientY;
      setPan({ x: d.origPanX + dx, y: d.origPanY + dy });
      return;
    }

    if (d.type === 'node' && d.nodeId && d.moved) {
      const dx = (e.clientX - d.lastClientX) / zoom;
      const dy = (e.clientY - d.lastClientY) / zoom;
      d.lastClientX = e.clientX;
      d.lastClientY = e.clientY;
      onDragNode(d.nodeId, dx, dy, interactionMode === 'scramble' ? true : moveSubtree);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    activePointersRef.current.delete(e.pointerId);
    if (pinchRef.current) {
      if (activePointersRef.current.size < 2) {
        pinchRef.current = null;
      }
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      return;
    }

    const d = dragRef.current;
    if (!d) return;

    if (d.type === 'pan' && !d.moved) {
      // Clicking empty canvas space cleanly dismisses the quick info popover;
      // double-clicking / double-tapping empty space fits the tree cleanly to the viewport
      setPopoverNodeId(null);
      const now = Date.now();
      const prev = lastEmptyTapRef.current;
      if (
        prev &&
        now - prev.time < 340 &&
        Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 18
      ) {
        lastEmptyTapRef.current = null;
        fitToView();
      } else {
        lastEmptyTapRef.current = { time: now, x: e.clientX, y: e.clientY };
      }
    }

    if (d.type === 'node' && d.nodeId) {
      if (!d.moved) {
        onSelectNode(d.nodeId);
        setPopoverNodeId(d.nodeId);
      } else if (interactionMode === 'scramble' && treeLanguage === 'ko') {
        // Check if the dragged node crossed over a sibling under the same parent
        const parentInfo = findParent(tree, d.nodeId);
        const draggedLayout = nodeMap.get(d.nodeId);
        if (
          parentInfo &&
          draggedLayout &&
          parentInfo.parent.children &&
          parentInfo.parent.children.length > 1
        ) {
          const siblings = parentInfo.parent.children
            .map((child, idx) => ({
              idx,
              id: child.id,
              x: nodeMap.get(child.id)?.x ?? 0,
            }))
            .sort((a, b) => a.x - b.x);
          const newIndex = siblings.findIndex((s) => s.id === d.nodeId);
          if (newIndex !== -1 && newIndex !== parentInfo.index) {
            onScrambleSiblings(parentInfo.parent.id, parentInfo.index, newIndex);
          } else {
            onAutoTidy();
          }
        }
      }
    }

    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture was already released
    }
    dragRef.current = null;
    setDraggingNodeId(null);
    setIsPanning(false);
  };

  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (
      target.closest(
        '[data-tree-node="true"], [data-canvas-ui="true"], [data-node-popover="true"], button, input, select, a'
      )
    ) {
      return;
    }
    setPopoverNodeId(null);
    fitToView();
  };

  // Compute contextual Quick-Info Popover data & smart viewport coordinates
  const popoverData = useMemo(() => {
    if (!popoverNodeId) return null;
    const ln = nodeMap.get(popoverNodeId);
    const canonicalNode = findNode(tree, popoverNodeId);
    if (!ln || !canonicalNode) return null;

    const explanation = explainNodeInContext(tree, popoverNodeId, treeLanguage);
    if (!explanation) return null;

    const isTerminal = !ln.node.children || ln.node.children.length === 0;
    const parentInfo = ln.parentId ? findNode(displayTree, ln.parentId) : null;
    const enInfo = isTerminal
      ? getEnglishTerminalInfo(ln.node, parentInfo?.role ?? ln.node.role)
      : null;
    const isCovertCase = Boolean(treeLanguage === 'en' && enInfo?.isCovertCase);

    const localized = getLocalizedCategoryDisplay(canonicalNode.category, treeLanguage, {
      isCovertCase,
      particleKey: canonicalNode.particleKey,
    });
    const nominalShell = extractNominalShell(tree, popoverNodeId);
    const expansions = getAvailableExpansions(canonicalNode);

    const popW = 324;
    const maxPopH = Math.min(316, Math.max(200, containerSize.h - 116));
    const nodeScreenX = ln.x * zoom + pan.x;
    const nodeScreenY = ln.y * zoom + pan.y;
    const halfW = (ln.width * zoom) / 2;
    const halfH = (ln.height * zoom) / 2;

    const minTop = 58;
    const maxTop = Math.max(minTop, containerSize.h - maxPopH - 52);
    const rightCandidate = nodeScreenX + halfW + 14;
    const leftCandidate = nodeScreenX - halfW - popW - 14;

    let left: number;
    let top: number;

    if (rightCandidate + popW <= containerSize.w - 14) {
      // Place cleanly to the right of the node so its children remain visible
      left = rightCandidate;
      top = Math.max(minTop, Math.min(maxTop, nodeScreenY - maxPopH * 0.35));
    } else if (leftCandidate >= 14) {
      // Place cleanly to the left of the node
      left = leftCandidate;
      top = Math.max(minTop, Math.min(maxTop, nodeScreenY - maxPopH * 0.35));
    } else {
      // Narrow canvas fallback: place below or above the node, clamped inside safe viewport
      left = Math.max(14, Math.min(containerSize.w - popW - 14, nodeScreenX - popW / 2));
      const belowTop = nodeScreenY + halfH + 12;
      const aboveTop = nodeScreenY - halfH - maxPopH - 12;
      top =
        belowTop <= maxTop
          ? Math.max(minTop, belowTop)
          : Math.max(minTop, Math.min(maxTop, aboveTop));
    }

    return {
      ln,
      canonicalNode,
      explanation,
      localized,
      nominalShell,
      expansions,
      enInfo,
      isCovertCase,
      left,
      top,
      popW,
      maxPopH,
    };
  }, [
    popoverNodeId,
    nodeMap,
    tree,
    displayTree,
    treeLanguage,
    zoom,
    pan.x,
    pan.y,
    containerSize.w,
    containerSize.h,
  ]);

  const zoomAroundCenter = (delta: number) => {
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom + delta));
    const cx = containerSize.w / 2;
    const cy = containerSize.h / 2;
    const worldX = (cx - pan.x) / zoom;
    const worldY = (cy - pan.y) / zoom;
    setZoom(nextZoom);
    setPan({
      x: cx - worldX * nextZoom,
      y: cy - worldY * nextZoom,
    });
  };

  return (
    <div
      ref={containerRef}
      data-testid="tree-canvas"
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={handleCanvasDoubleClick}
      className={`canvas-grid-bg relative h-full w-full overflow-hidden select-none touch-none ${
        isPanning ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Floating Canvas Toolbar (top-left inside stage, full-width coordinated row on mobile) */}
      <div
        data-canvas-ui="true"
        onPointerDown={(e) => e.stopPropagation()}
        className={`absolute z-20 flex items-center gap-1.5 sm:gap-2 ${
          isMobile
            ? 'top-2.5 left-2.5 right-2.5 justify-between'
            : 'top-4 left-4 flex-wrap'
        }`}
      >
        {/* Drag Mode Segmented Control: Arrange vs Scramble */}
        <div
          className="flex items-center rounded-lg border p-0.5 shadow-sm"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <button
            type="button"
            onClick={() => onSetInteractionMode('arrange')}
            aria-pressed={interactionMode === 'arrange'}
            className="flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
            style={{
              backgroundColor:
                interactionMode === 'arrange' ? 'var(--accent-primary)' : 'transparent',
              color:
                interactionMode === 'arrange'
                  ? 'var(--accent-primary-fg)'
                  : 'var(--text-secondary)',
            }}
          >
            <Move className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Move</span>
          </button>
          <button
            type="button"
            onClick={() => onSetInteractionMode('scramble')}
            aria-pressed={interactionMode === 'scramble'}
            className="flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
            style={{
              backgroundColor:
                interactionMode === 'scramble' ? 'var(--accent-primary)' : 'transparent',
              color:
                interactionMode === 'scramble'
                  ? 'var(--accent-primary-fg)'
                  : 'var(--text-secondary)',
            }}
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scramble</span>
          </button>
        </div>

        {/* Subtree Drag Toggle (only shown in Move mode on non-tiny screens) */}
        {interactionMode === 'arrange' && !isMobile && (
          <button
            type="button"
            onClick={onToggleMoveSubtree}
            aria-pressed={moveSubtree}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium shadow-sm whitespace-nowrap shrink-0 transition-colors"
            style={{
              backgroundColor: moveSubtree ? 'var(--bg-subtle)' : 'var(--bg-surface)',
              borderColor: moveSubtree ? 'var(--border-strong)' : 'var(--border-hairline)',
              color: moveSubtree ? 'var(--text-primary)' : 'var(--text-secondary)',
            }}
          >
            <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{moveSubtree ? 'Branch Drag: On' : 'Single Node Drag'}</span>
          </button>
        )}

        {/* Right group on mobile (한⇄EN + Tidy + Full Screen), or inline Tidy Tree on desktop/Sero */}
        <div className="flex items-center gap-1.5">
          {isMobile && (
            <button
              type="button"
              onClick={() => onToggleTreeLanguage(treeLanguage === 'ko' ? 'en' : 'ko')}
              aria-pressed={treeLanguage === 'en'}
              aria-label={
                treeLanguage === 'ko'
                  ? 'Switch tree to English SVO word order'
                  : 'Switch tree to Korean SOV word order'
              }
              className="flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium shadow-sm whitespace-nowrap shrink-0 transition-colors"
              style={{
                backgroundColor:
                  treeLanguage === 'en' ? 'var(--accent-primary)' : 'var(--bg-surface)',
                borderColor:
                  treeLanguage === 'en' ? 'var(--accent-primary)' : 'var(--border-hairline)',
                color:
                  treeLanguage === 'en' ? 'var(--accent-primary-fg)' : 'var(--text-primary)',
              }}
            >
              <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
              <span>{treeLanguage === 'ko' ? 'EN' : '한'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setPopoverNodeId(null);
              onAutoTidy();
              setTidyFitCounter((c) => c + 1);
            }}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-sm whitespace-nowrap shrink-0 transition-colors sm:px-3"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isMobile ? 'Tidy' : 'Tidy Tree'}</span>
          </button>

          {isMobile && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-pressed={isFullscreen}
              aria-label={isFullscreen ? 'Exit full screen' : 'Full screen tree'}
              title={isFullscreen ? 'Exit full screen' : 'Full screen tree'}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border shadow-sm shrink-0 transition-colors"
              style={{
                backgroundColor: isFullscreen
                  ? 'var(--accent-primary)'
                  : 'var(--bg-surface)',
                borderColor: isFullscreen
                  ? 'var(--accent-primary)'
                  : 'var(--border-hairline)',
                color: isFullscreen
                  ? 'var(--accent-primary-fg)'
                  : 'var(--text-primary)',
              }}
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Top-right Controls (Desktop & Sero): Korean SOV ⇄ English SVO Mirror Switcher + Full Screen */}
      {!isMobile && (
        <div
          data-canvas-ui="true"
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-4 right-4 z-20 flex items-center gap-2"
        >
          {/* Korean SOV <-> English SVO Phrase Structure Mirror Toggle */}
          <div
            role="group"
            aria-label="Tree phrase structure language"
            className="flex items-center rounded-lg border p-0.5 shadow-sm"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <button
              type="button"
              onClick={() => onToggleTreeLanguage('ko')}
              aria-pressed={treeLanguage === 'ko'}
              className="flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              style={{
                backgroundColor:
                  treeLanguage === 'ko' ? 'var(--accent-primary)' : 'transparent',
                color:
                  treeLanguage === 'ko'
                    ? 'var(--accent-primary-fg)'
                    : 'var(--text-secondary)',
              }}
            >
              <span className="font-korean">한국어</span>
              <span className="font-mono-code text-[10px] opacity-80">SOV</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleTreeLanguage('en')}
              aria-pressed={treeLanguage === 'en'}
              className="flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              style={{
                backgroundColor:
                  treeLanguage === 'en' ? 'var(--accent-primary)' : 'transparent',
                color:
                  treeLanguage === 'en'
                    ? 'var(--accent-primary-fg)'
                    : 'var(--text-secondary)',
              }}
            >
              <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
              <span>English</span>
              <span className="font-mono-code text-[10px] opacity-80">SVO</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-pressed={isFullscreen}
            aria-label={isFullscreen ? 'Exit full screen' : 'Full screen tree'}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium shadow-sm whitespace-nowrap shrink-0 transition-colors hover:opacity-95"
            style={{
              backgroundColor: isFullscreen
                ? 'var(--accent-primary)'
                : 'var(--bg-surface)',
              borderColor: isFullscreen
                ? 'var(--accent-primary)'
                : 'var(--border-hairline)',
              color: isFullscreen
                ? 'var(--accent-primary-fg)'
                : 'var(--text-primary)',
            }}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isFullscreen ? 'Exit Full Screen' : 'Full Screen'}</span>
          </button>
        </div>
      )}

      {/* Bottom-left Zoom & Fit Controls */}
      <div
        data-canvas-ui="true"
        onPointerDown={(e) => e.stopPropagation()}
        className={`absolute z-20 flex items-center gap-1 rounded-lg border p-1 shadow-sm ${
          isMobile ? 'bottom-3 left-2.5' : 'bottom-4 left-4'
        }`}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <button
          type="button"
          onClick={() => zoomAroundCenter(-0.14)}
          aria-label="Zoom out"
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded transition-colors hover:opacity-80"
          style={{ color: 'var(--text-primary)' }}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span
          data-testid="zoom-readout"
          className="font-mono-code w-11 text-center text-xs"
          style={{ color: 'var(--text-secondary)' }}
        >
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => zoomAroundCenter(0.14)}
          aria-label="Zoom in"
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded transition-colors hover:opacity-80"
          style={{ color: 'var(--text-primary)' }}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={fitToView}
          aria-label="Fit tree to viewport"
          title="Fit tree (or double-click empty space)"
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded border-l pl-1 transition-colors hover:opacity-80"
          style={{
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        >
          <Scan className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Bottom-right live sentence readout (in Full Screen) OR quiet contextual hint */}
      {isFullscreen && liveKoreanSentence ? (
        <div
          data-canvas-ui="true"
          onPointerDown={(e) => e.stopPropagation()}
          className={`absolute z-20 flex items-center gap-3 rounded-lg border px-3 py-1.5 shadow-sm ${
            isMobile
              ? 'right-2.5 bottom-3 max-w-[54vw]'
              : 'right-4 bottom-4 max-w-[60vw]'
          }`}
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <span
            className={`${treeLanguage === 'ko' ? 'font-korean' : ''} truncate text-sm font-semibold`}
            style={{ color: 'var(--text-primary)' }}
          >
            {liveKoreanSentence}
          </span>
          {!isMobile && (
            <span
              className="font-mono-code shrink-0 text-[11px]"
              style={{ color: 'var(--text-muted)' }}
            >
              Double-click empty space to fit · Esc to exit
            </span>
          )}
        </div>
      ) : (
        !isMobile && !popoverData && (
          <div
            className="pointer-events-none absolute right-4 bottom-4 z-10 text-xs"
            style={{ color: 'var(--text-muted)' }}
          >
            {treeLanguage === 'en'
              ? 'English Head-Initial (SVO) · Click any node · Pinch or Ctrl+scroll to zoom · Double-click space to fit'
              : interactionMode === 'scramble'
                ? 'Drag a phrase horizontally across a sibling · Double-click empty space to fit'
                : 'Click any node for details · Pinch or Ctrl+scroll to zoom · Double-click empty space to fit'}
          </div>
        )
      )}

      {/* Contextual Floating Node Quick-Info Popover Card (works on Regular, Sero, Phone & Full Screen!) */}
      {popoverData && (
        <div
          role="dialog"
          aria-label={`${popoverData.localized.labelWithShort} details`}
          data-node-popover="true"
          data-testid="node-popover"
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          className={`absolute z-30 flex flex-col rounded-xl border shadow-xl ${
            isMobile ? 'right-2.5 bottom-16 left-2.5 max-h-[48%] overflow-y-auto' : ''
          }`}
          style={{
            ...(isMobile
              ? {}
              : {
                  left: popoverData.left,
                  top: popoverData.top,
                  width: popoverData.popW,
                  maxHeight: popoverData.maxPopH,
                  overflowY: 'auto',
                }),
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
          }}
        >
          {/* Popover Header */}
          <div
            className="flex items-start justify-between gap-2 border-b px-3.5 py-2.5"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="text-sm font-semibold leading-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {popoverData.localized.labelWithShort}
                </span>
              </div>
              <div
                className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]"
                style={{ color: 'var(--text-muted)' }}
              >
                <span className="font-korean">{popoverData.localized.koreanTerm}</span>
                {popoverData.canonicalNode.role &&
                  popoverData.canonicalNode.role.toLowerCase() !==
                    popoverData.localized.fullName.toLowerCase() && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{popoverData.canonicalNode.role}</span>
                    </>
                  )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPopoverNodeId(null)}
              aria-label="Close node quick info"
              className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors hover:opacity-80"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Yield + Rule Formula + Audio */}
          <div className="space-y-2.5 px-3.5 py-2.5 text-xs">
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-2.5 py-1.5"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <div className="flex min-w-0 items-center gap-1.5">
                {treeLanguage === 'en' && popoverData.enInfo ? (
                  <span
                    className="truncate font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {popoverData.enInfo.surface}
                    {popoverData.explanation.yieldKorean && (
                      <span
                        className="font-korean ml-1.5 font-normal"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        ({popoverData.explanation.yieldKorean})
                      </span>
                    )}
                  </span>
                ) : (
                  <span
                    className="font-korean truncate text-sm font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {popoverData.explanation.yieldKorean}
                  </span>
                )}
                {popoverData.explanation.yieldKorean && (
                  <button
                    type="button"
                    onClick={() => speakKorean(popoverData.explanation.yieldKorean)}
                    aria-label={`Listen to ${popoverData.explanation.yieldKorean}`}
                    title="Hear Korean pronunciation"
                    className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded hover:opacity-80"
                    style={{ color: 'var(--accent-highlight)' }}
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
              <span
                className="font-mono-code text-[11px]"
                style={{ color: 'var(--text-muted)' }}
              >
                {popoverData.localized.psr}
              </span>
            </div>

            {/* Why it works here */}
            <p className="leading-relaxed" style={{ color: 'var(--text-primary)' }}>
              {popoverData.explanation.whyHere}
            </p>

            {/* Korean <-> English typological contrast */}
            <p
              className="border-t pt-2 text-[11px] leading-relaxed"
              style={{
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                KO ⇄ EN:{' '}
              </span>
              {popoverData.explanation.englishContrast}
            </p>

            {/* Quick Action Buttons */}
            {onOpenInspectorTab && (
              <div
                className="flex flex-wrap items-center gap-1.5 border-t pt-2"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                {popoverData.nominalShell && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenInspectorTab(popoverData.ln.id, 'particles');
                      setPopoverNodeId(null);
                    }}
                    className="flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Layers className="h-3 w-3" aria-hidden="true" />
                    <span>Particle Lab</span>
                  </button>
                )}
                {popoverData.expansions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenInspectorTab(popoverData.ln.id, 'grow');
                      setPopoverNodeId(null);
                    }}
                    className="flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Wand2 className="h-3 w-3" aria-hidden="true" />
                    <span>Grow (+{popoverData.expansions.length})</span>
                  </button>
                )}
                {(isMobile || isFullscreen) && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenInspectorTab(popoverData.ln.id, 'explain');
                      setPopoverNodeId(null);
                    }}
                    className="flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-fg)',
                    }}
                  >
                    <BookOpen className="h-3 w-3" aria-hidden="true" />
                    <span>Full Inspector</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Transformed Tree World (SVG Threads + Interactive Accessible Nodes) */}
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          width: Math.max(1200, layout.bounds.maxX + 400),
          height: Math.max(900, layout.bounds.maxY + 400),
        }}
      >
        {/* Woven Silk Bezier Thread Layer */}
        <svg
          className="pointer-events-none absolute top-0 left-0 overflow-visible"
          width="100%"
          height="100%"
          aria-hidden="true"
        >
          {/* Active Focus / Topic / NPI Scope Domain Overlay */}
          {focusScopeBox && (
            <g>
              <rect
                x={focusScopeBox.x}
                y={focusScopeBox.y}
                width={focusScopeBox.width}
                height={focusScopeBox.height}
                rx={14}
                fill={focusScopeBox.isNpi ? 'rgba(184, 74, 57, 0.05)' : 'var(--bg-subtle)'}
                fillOpacity={focusScopeBox.isNpi ? 1 : 0.45}
                stroke={focusScopeBox.isNpi ? '#b84a39' : 'var(--accent-highlight)'}
                strokeWidth={1.6}
                strokeDasharray="6 4"
              />
              <text
                x={focusScopeBox.x + 8}
                y={focusScopeBox.y - 6}
                fontSize={11}
                fontWeight={600}
                fill={focusScopeBox.isNpi ? '#b84a39' : 'var(--accent-highlight)'}
                className="font-mono-code"
              >
                {focusScopeBox.label}
              </text>
            </g>
          )}

          {renderedLayout.edges.map((edge) => {
            const isActiveEdge =
              activePathIds.has(edge.fromId) && activePathIds.has(edge.toId);
            const isHoveredEdge =
              hoveredNodeId === edge.toId || hoveredNodeId === edge.fromId;

            const dy = Math.max(24, (edge.toY - edge.fromY) * 0.54);
            const pathD = `M ${edge.fromX} ${edge.fromY} C ${edge.fromX} ${
              edge.fromY + dy
            }, ${edge.toX} ${edge.toY - dy}, ${edge.toX} ${edge.toY}`;

            const familyVars = getFamilyStyleVars(edge.family);

            return (
              <g key={edge.id}>
                {/* Subtle shadow weave underneath active threads */}
                {isActiveEdge && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke="var(--thread-shadow)"
                    strokeWidth={6}
                    strokeLinecap="round"
                  />
                )}
                {/* Primary silk thread */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={
                    isActiveEdge || isHoveredEdge
                      ? familyVars.thread
                      : 'var(--thread-base)'
                  }
                  strokeWidth={isActiveEdge ? 2.6 : isHoveredEdge ? 2.2 : 1.65}
                  strokeLinecap="round"
                  opacity={isActiveEdge || isHoveredEdge ? 1 : 0.85}
                />
                {/* Delicate anchor knot at parent exit & child entry */}
                <circle
                  cx={edge.fromX}
                  cy={edge.fromY}
                  r={isActiveEdge ? 3.2 : 2.2}
                  fill={isActiveEdge ? familyVars.thread : 'var(--thread-base)'}
                />
                <circle
                  cx={edge.toX}
                  cy={edge.toY}
                  r={isActiveEdge ? 3.2 : 2.2}
                  fill={isActiveEdge ? familyVars.thread : 'var(--thread-base)'}
                />
              </g>
            );
          })}
        </svg>

        {/* Interactive Node Cards */}
        {renderedLayout.nodes.map((ln) => {
          const info = getCategoryInfo(ln.node.category);
          const familyVars = getFamilyStyleVars(info.family);
          const isTerminal = !ln.node.children || ln.node.children.length === 0;
          const isSelected = ln.id === selectedNodeId;
          const isHovered = ln.id === hoveredNodeId;
          const isInActivePath = activePathIds.has(ln.id);
          const isDragging = draggingNodeId === ln.id;

          const displayKorean = ln.resolvedKorean ?? ln.node.korean ?? '';
          const displayGloss = ln.resolvedGloss ?? ln.node.gloss ?? ln.node.english ?? '';
          const parentInfo = ln.parentId ? findNode(displayTree, ln.parentId) : null;
          const enInfo = isTerminal
            ? getEnglishTerminalInfo(ln.node, parentInfo?.role ?? ln.node.role)
            : null;
          const isEnglishMode = treeLanguage === 'en';
          const isCovertEnglishCase = Boolean(isEnglishMode && enInfo?.isCovertCase);

          const localized = getLocalizedCategoryDisplay(ln.node.category, treeLanguage, {
            isCovertCase: isCovertEnglishCase,
            particleKey: ln.node.particleKey,
          });

          const showDistinctRole =
            Boolean(ln.node.role) &&
            ln.node.role!.trim().toLowerCase() !== localized.fullName.trim().toLowerCase();

          const phraseSubtitle = isEnglishMode
            ? showDistinctRole
              ? ln.node.role!
              : localized.koreanTerm
            : showDistinctRole
              ? `${localized.koreanTerm} · ${ln.node.role}`
              : localized.koreanTerm;

          const accessibleLabel = isTerminal
            ? isEnglishMode && enInfo
              ? `Select ${localized.labelWithShort}: ${enInfo.surface} (${displayKorean})`
              : `Select ${localized.labelWithShort}: ${displayKorean} (${displayGloss})`
            : `Select ${localized.labelWithShort}${showDistinctRole ? ` — ${ln.node.role}` : ''}: ${ln.yieldKorean}`;

          return (
            <button
              key={ln.id}
              type="button"
              data-tree-node="true"
              data-node-id={ln.id}
              aria-label={accessibleLabel}
              aria-pressed={isSelected}
              onPointerDown={(e) => handleNodePointerDown(e, ln.id)}
              onMouseEnter={() => onHoverNode(ln.id)}
              onMouseLeave={() => onHoverNode(null)}
              className={`absolute flex flex-col items-center justify-center rounded-xl border px-2 text-center transition-shadow duration-150 ${
                isDragging ? 'z-30 cursor-grabbing shadow-lg' : 'z-10 cursor-grab'
              }`}
              style={{
                left: ln.x - ln.width / 2,
                top: ln.y - ln.height / 2,
                width: ln.width,
                height: ln.height,
                backgroundColor: familyVars.bg,
                borderColor: isSelected
                  ? 'var(--accent-highlight)'
                  : isHovered || isInActivePath
                    ? familyVars.thread
                    : familyVars.border,
                borderWidth: isSelected ? '2px' : '1px',
                borderStyle: isCovertEnglishCase ? 'dashed' : 'solid',
                opacity: isCovertEnglishCase && !isSelected ? 0.74 : 1,
                boxShadow: isSelected
                  ? '0 8px 22px -6px var(--thread-shadow)'
                  : '0 2px 6px -2px var(--thread-shadow)',
              }}
            >
              {/* Top Localized Full Phrase/Category Name with Short Form in Parentheses */}
              <span
                className="max-w-full truncate text-[11px] font-semibold tracking-tight leading-tight"
                style={{ color: familyVars.fg }}
              >
                {localized.labelWithShort}
              </span>

              {/* Phrase Role/Korean Term OR Terminal Word (Korean SOV vs English SVO) */}
              {isTerminal ? (
                isEnglishMode && enInfo ? (
                  <>
                    <span
                      className={`mt-1 max-w-full truncate leading-tight font-semibold ${
                        isCovertEnglishCase ? 'font-mono-code text-sm' : 'text-[13px]'
                      }`}
                      style={{
                        color: isCovertEnglishCase
                          ? 'var(--text-muted)'
                          : 'var(--text-primary)',
                      }}
                    >
                      {enInfo.surface}
                    </span>
                    <span
                      className="font-korean mt-0.5 max-w-full truncate text-[10px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {isCovertEnglishCase
                        ? `${displayKorean || enInfo.glossLabel} · word order`
                        : displayKorean || enInfo.glossLabel}
                    </span>
                  </>
                ) : (
                  <>
                    <span
                      className="font-korean mt-1 max-w-full truncate text-base font-semibold leading-tight"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {displayKorean}
                    </span>
                    <span
                      className="font-mono-code mt-0.5 max-w-full truncate text-[10px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {displayGloss}
                    </span>
                  </>
                )
              ) : (
                <span
                  className="font-korean mt-1 max-w-full truncate text-[11px] font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {phraseSubtitle}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
