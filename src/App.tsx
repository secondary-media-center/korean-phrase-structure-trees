import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Monitor,
  Palette,
  Moon,
  SlidersHorizontal,
  Sun,
  Smartphone,
  TextSearch,
  Tv,
} from 'lucide-react';
import { GrammarGuideView } from './components/GrammarGuideView';
import { NodeInspector } from './components/NodeInspector';
import { PracticeView } from './components/PracticeView';
import { SentenceParserBar } from './components/SentenceParserBar';
import { SentenceRibbon } from './components/SentenceRibbon';
import { TreeTransformBar } from './components/TreeTransformBar';
import type { ParsedSentenceResult } from './linguistics/parserValidator';
import {
  StructuresView,
  type SavedCustomTree,
} from './components/StructuresView';
import { TreeCanvas } from './components/TreeCanvas';
import { getLocalizedCategoryDisplay } from './linguistics/categories';
import {
  buildEnglishMirrorTree,
  linearizeEnglishMirror,
} from './linguistics/englishMirror';
import {
  getModernExamplesForPreset,
  type ModernExampleItem,
} from './linguistics/modernExamples';
import type { ParticleStackConfig } from './linguistics/particles';
import {
  SENTENCE_PRESETS,
  createBlankStarterTree,
} from './linguistics/presets';
import {
  addClauseNegationForNpi,
  applyExpansion,
  applyParticleStack,
  clearAllOffsets,
  cloneTree,
  computeTreeLayout,
  countNodes,
  deleteBranch,
  findNode,
  getAncestorIds,
  getDescendantIds,
  getTreeDepth,
  linearizeTree,
  reorderSiblings,
  swapTerminal,
  updateNodeOffset,
} from './linguistics/treeEngine';
import type {
  InteractionMode,
  LayoutMode,
  LexiconChoice,
  SentencePreset,
  SyntaxNode,
  ThemeMode,
  TreeLanguage,
} from './linguistics/types';

type AppView = 'studio' | 'structures' | 'practice' | 'guide';

const STORAGE_KEYS = {
  theme: 'sil-korean-theme',
  layout: 'sil-korean-layout',
  savedTrees: 'sil-korean-saved-trees',
};

function loadInitialTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.theme);
    if (val === 'light' || val === 'dark' || val === 'color') return val;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function loadSavedTrees(): SavedCustomTree[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.savedTrees);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function detectViewportLayout(width: number, height: number): 'desktop' | 'sero' | 'mobile' {
  if (width < 600) return 'mobile';
  // Tall portrait screen (Samsung Sero vertical 9:16 TV or portrait monitor)
  if (height > width * 1.15) return 'sero';
  if (width < 768) return 'mobile';
  return 'desktop';
}

export default function App() {
  const [view, setView] = useState<AppView>('studio');
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [layoutPref, setLayoutPref] = useState<LayoutMode>('auto');
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const defaultPreset = SENTENCE_PRESETS[0];
  const [activePresetId, setActivePresetId] = useState<string | null>(defaultPreset.id);
  const [activeExampleId, setActiveExampleId] = useState<string | null>(null);
  const [activeTitle, setActiveTitle] = useState<string>(defaultPreset.title);
  const [activeEnglish, setActiveEnglish] = useState<string | undefined>(
    defaultPreset.englishTranslation
  );

  // Tree + Undo/Redo history
  const [tree, setTree] = useState<SyntaxNode>(() => cloneTree(defaultPreset.tree));
  const [undoStack, setUndoStack] = useState<SyntaxNode[]>([]);
  const [redoStack, setRedoStack] = useState<SyntaxNode[]>([]);

  // Selection & Canvas states
  const [selectedNodeId, setSelectedNodeId] = useState<string>('sov-vp');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('arrange');
  const [treeLanguage, setTreeLanguage] = useState<TreeLanguage>('ko');
  const [moveSubtree, setMoveSubtree] = useState<boolean>(true);
  const [showRomanization, setShowRomanization] = useState<boolean>(true);
  const [showGloss, setShowGloss] = useState<boolean>(false);

  // Custom sentence parser bar, live tree transformer, fullscreen & inspector ref
  const [parserOpen, setParserOpen] = useState<boolean>(false);
  const [transformOpen, setTransformOpen] = useState<boolean>(false);
  const [isTreeFullscreen, setIsTreeFullscreen] = useState<boolean>(false);
  const [inspectorTabRequest, setInspectorTabRequest] = useState<{
    tab: 'explain' | 'particles' | 'grow';
    nonce: number;
  } | null>(null);
  const enteredNativeFsRef = useRef<boolean>(false);
  const inspectorContainerRef = useRef<HTMLDivElement | null>(null);

  const scrollToInspector = () => {
    window.requestAnimationFrame(() => {
      inspectorContainerRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

  // Saved custom trees
  const [savedTrees, setSavedTrees] = useState<SavedCustomTree[]>(loadSavedTrees);
  const [justSaved, setJustSaved] = useState<boolean>(false);

  // Sync viewport resize
  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Handle Escape key & browser native fullscreen exit for tree fullscreen mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isTreeFullscreen) {
        setIsTreeFullscreen(false);
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        }
        enteredNativeFsRef.current = false;
      }
    };
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && enteredNativeFsRef.current) {
        enteredNativeFsRef.current = false;
        setIsTreeFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [isTreeFullscreen]);

  // Scroll smoothly to top when switching top-level views
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view]);

  const handleToggleTreeFullscreen = () => {
    if (!isTreeFullscreen) {
      setIsTreeFullscreen(true);
      try {
        const req = document.documentElement.requestFullscreen?.();
        if (req && typeof req.then === 'function') {
          req
            .then(() => {
              enteredNativeFsRef.current = true;
            })
            .catch(() => {
              // Embedded preview iframes may block native fullscreen; viewport fullscreen still works cleanly
              enteredNativeFsRef.current = false;
            });
        }
      } catch {
        enteredNativeFsRef.current = false;
      }
    } else {
      setIsTreeFullscreen(false);
      enteredNativeFsRef.current = false;
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    }
  };

  // Sync theme attribute and Tailwind .dark class on <html>
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-theme', theme);
    if (theme === 'dark' || theme === 'color') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Persist saved trees
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.savedTrees, JSON.stringify(savedTrees));
    } catch {
      // ignore
    }
  }, [savedTrees]);

  const effectiveLayout = useMemo<'desktop' | 'sero' | 'mobile'>(() => {
    if (viewport.w < 600) return 'mobile';
    if (layoutPref !== 'auto') return layoutPref;
    return detectViewportLayout(viewport.w, viewport.h);
  }, [layoutPref, viewport.w, viewport.h]);

  const isSero = effectiveLayout === 'sero';
  const isMobile = effectiveLayout === 'mobile';

  // Ensure selectedNodeId always exists in current tree
  const safeSelectedId = useMemo(() => {
    return findNode(tree, selectedNodeId) ? selectedNodeId : tree.id;
  }, [tree, selectedNodeId]);

  // Linearized Korean sentence, English Head-Initial SVO mirror, & layout calculation
  const linearized = useMemo(() => linearizeTree(tree), [tree]);
  const englishMirror = useMemo(() => buildEnglishMirrorTree(tree), [tree]);
  const englishLinearized = useMemo(
    () =>
      linearizeEnglishMirror(
        englishMirror.tree,
        tree,
        englishMirror.flippedCount,
        [...englishMirror.flippedCategories]
      ),
    [englishMirror, tree]
  );
  const displayTree = treeLanguage === 'en' ? englishMirror.tree : tree;
  const treeLayout = useMemo(
    () =>
      computeTreeLayout(displayTree, {
        horizontalGap: isSero ? 34 : 26,
        verticalGap: isSero ? 120 : 106,
        canonicalKoreanRoot: tree,
        englishMode: treeLanguage === 'en',
      }),
    [displayTree, tree, treeLanguage, isSero]
  );

  // Active thread path: root S -> selected node -> all its descendants (so the full syntactic spine illuminates!)
  const activePathIds = useMemo(() => {
    const focusId = hoveredNodeId ?? safeSelectedId;
    const ancestors = getAncestorIds(tree, focusId);
    const focusNode = findNode(tree, focusId);
    const descendants = focusNode ? getDescendantIds(focusNode) : [];
    return new Set<string>([...ancestors, ...descendants]);
  }, [tree, safeSelectedId, hoveredNodeId]);

  const commitTreeMutation = (nextTree: SyntaxNode, clearEnglish = true) => {
    setUndoStack((prev) => [...prev.slice(-24), cloneTree(tree)]);
    setRedoStack([]);
    setTree(nextTree);
    if (clearEnglish) {
      setActiveEnglish(undefined);
    }
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, cloneTree(tree)]);
    setUndoStack((u) => u.slice(0, -1));
    setTree(previous);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, cloneTree(tree)]);
    setRedoStack((r) => r.slice(0, -1));
    setTree(next);
  };

  const handleLoadPreset = (preset: SentencePreset) => {
    const cloned = cloneTree(preset.tree);
    setUndoStack([]);
    setRedoStack([]);
    setTree(cloned);
    setActivePresetId(preset.id);
    setActiveExampleId(null);
    setActiveTitle(preset.title);
    setActiveEnglish(preset.englishTranslation);
    // Select the most pedagogically rich node (DelimP, VP, AdjP, SubP, TopP, or root)
    const preferred =
      cloned.children?.find((c) =>
        ['DelimP', 'VP', 'AdjP', 'SubP', 'TopP'].includes(c.category)
      ) ?? cloned;
    setSelectedNodeId(preferred.id);
    setView('studio');
  };

  const handleLoadModernExample = (preset: SentencePreset, item: ModernExampleItem) => {
    const cloned = cloneTree(item.tree);
    setUndoStack([]);
    setRedoStack([]);
    setTree(cloned);
    setActivePresetId(preset.id);
    setActiveExampleId(item.id);
    setActiveTitle(`${preset.title} · ${item.contextTag}`);
    setActiveEnglish(item.englishTranslation);
    const preferred =
      cloned.children?.find((c) =>
        ['DelimP', 'VP', 'AdjP', 'SubP', 'TopP'].includes(c.category)
      ) ?? cloned;
    setSelectedNodeId(preferred.id);
    setView('studio');
  };

  const handleStartBlank = () => {
    const blank = createBlankStarterTree();
    setUndoStack([]);
    setRedoStack([]);
    setTree(blank);
    setActivePresetId(null);
    setActiveExampleId(null);
    setActiveTitle('Custom Korean Tree');
    setActiveEnglish('Minsu smiles.');
    setSelectedNodeId('blank-vp');
    setView('studio');
  };

  const handleParsedSentence = (result: ParsedSentenceResult) => {
    const cloned = cloneTree(result.tree);
    setUndoStack((prev) => [...prev.slice(-24), cloneTree(tree)]);
    setRedoStack([]);
    setTree(cloned);
    setActivePresetId(null);
    setActiveExampleId(null);
    setActiveTitle(result.title);
    setActiveEnglish(result.englishTranslation || undefined);
    // Preserve exact English SVO order when English input was parsed; start in Korean SOV for Korean input
    setTreeLanguage(result.inputLanguage);
    const preferred =
      cloned.children?.find((c) =>
        ['DelimP', 'VP', 'AdjP', 'SubP', 'TopP', 'RelP'].includes(c.category)
      ) ?? cloned;
    setSelectedNodeId(preferred.id);
    setView('studio');
    setParserOpen(false);
  };

  const handleTransformedTree = (result: ParsedSentenceResult) => {
    const cloned = cloneTree(result.tree);
    setUndoStack((prev) => [...prev.slice(-24), cloneTree(tree)]);
    setRedoStack([]);
    setTree(cloned);
    setActivePresetId(null);
    setActiveExampleId(null);
    setActiveTitle(result.title);
    setActiveEnglish(result.englishTranslation || undefined);
    setTreeLanguage('ko');
    const preferred =
      cloned.children?.find((c) => ['VP', 'AdjP', 'NegP', 'AuxP'].includes(c.category)) ??
      cloned;
    setSelectedNodeId(preferred.id);
  };

  const handleOpenTreeFromPractice = (payload: {
    tree: SyntaxNode;
    title: string;
    englishTranslation?: string;
  }) => {
    const cloned = cloneTree(payload.tree);
    setUndoStack((prev) => [...prev.slice(-24), cloneTree(tree)]);
    setRedoStack([]);
    setTree(cloned);
    setActivePresetId(null);
    setActiveExampleId(null);
    setActiveTitle(payload.title);
    setActiveEnglish(payload.englishTranslation);
    setTreeLanguage('ko');
    const preferred =
      cloned.children?.find((c) =>
        ['DelimP', 'VP', 'AdjP', 'SubP', 'TopP', 'RelP'].includes(c.category)
      ) ?? cloned;
    setSelectedNodeId(preferred.id);
    setView('studio');
  };

  const handleExpandNode = (nodeId: string, expansionId: string) => {
    const { tree: nextTree, newNodeId } = applyExpansion(tree, nodeId, expansionId);
    commitTreeMutation(nextTree, true);
    setSelectedNodeId(newNodeId);
  };

  const handleSwapTerminal = (nodeId: string, choice: LexiconChoice) => {
    const nextTree = swapTerminal(tree, nodeId, choice);
    commitTreeMutation(nextTree, true);
  };

  const handleApplyParticleStack = (
    outerNodeId: string,
    config: ParticleStackConfig
  ) => {
    const { tree: nextTree, selectedNodeId: nextSel } = applyParticleStack(
      tree,
      outerNodeId,
      config
    );
    commitTreeMutation(nextTree, true);
    setSelectedNodeId(nextSel);
  };

  const handleAddNegationForNpi = (nodeId: string) => {
    const { tree: nextTree } = addClauseNegationForNpi(tree, nodeId);
    commitTreeMutation(nextTree, true);
  };

  const handleDragNode = (
    nodeId: string,
    dx: number,
    dy: number,
    subtreeMode: boolean
  ) => {
    setTree((prev) => updateNodeOffset(prev, nodeId, dx, dy, subtreeMode));
  };

  const handleScrambleSiblings = (
    parentId: string,
    fromIndex: number,
    toIndex: number
  ) => {
    const nextTree = reorderSiblings(tree, parentId, fromIndex, toIndex);
    commitTreeMutation(nextTree, false);
  };

  const handleDeleteNode = (nodeId: string) => {
    const { tree: nextTree, fallbackSelectionId } = deleteBranch(tree, nodeId);
    commitTreeMutation(nextTree, true);
    setSelectedNodeId(fallbackSelectionId);
  };

  const handleAutoTidy = () => {
    setTree((prev) => clearAllOffsets(prev));
  };

  const handleSaveCurrentTree = () => {
    const entry: SavedCustomTree = {
      id: `saved-${Date.now().toString(36)}`,
      title: activeTitle,
      korean: linearized.korean,
      savedAt: new Date().toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      }),
      tree: cloneTree(tree),
    };
    setSavedTrees((prev) => [entry, ...prev].slice(0, 20));
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1800);
  };

  const handleLoadSavedTree = (saved: SavedCustomTree) => {
    setUndoStack([]);
    setRedoStack([]);
    setTree(cloneTree(saved.tree));
    setActivePresetId(null);
    setActiveTitle(saved.title);
    setActiveEnglish(undefined);
    setSelectedNodeId(saved.tree.id);
    setView('studio');
  };

  const handleDeleteSavedTree = (id: string) => {
    setSavedTrees((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSelectNode = (nodeId: string) => {
    setSelectedNodeId(nodeId);
  };

  const handleOpenInspectorTab = (
    nodeId: string,
    tab: 'explain' | 'particles' | 'grow'
  ) => {
    setSelectedNodeId(nodeId);
    setInspectorTabRequest({ tab, nonce: Date.now() });
    if (isTreeFullscreen) {
      setIsTreeFullscreen(false);
      enteredNativeFsRef.current = false;
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    }
    if (isMobile || isSero) {
      scrollToInspector();
    }
  };

  const selectedNodeObj = findNode(tree, safeSelectedId) ?? tree;
  const selectedLocalizedShort = getLocalizedCategoryDisplay(
    selectedNodeObj.category,
    treeLanguage,
    {
      isCovertCase:
        treeLanguage === 'en' &&
        selectedNodeObj.category === 'K' &&
        (selectedNodeObj.particleKey === 'NOM' ||
          selectedNodeObj.particleKey === 'ACC' ||
          selectedNodeObj.particleKey === 'NOM_HON'),
      particleKey: selectedNodeObj.particleKey,
    }
  ).shortCode;
  const totalNodes = countNodes(tree);
  const depthCount = getTreeDepth(tree);
  const activePresetObj = useMemo(
    () => SENTENCE_PRESETS.find((p) => p.id === activePresetId) ?? null,
    [activePresetId]
  );
  const activeModernExamples = useMemo(
    () => getModernExamplesForPreset(activePresetId),
    [activePresetId]
  );

  return (
    <div
      data-theme={theme}
      data-layout={effectiveLayout}
      className="flex min-h-dvh w-full flex-col transition-colors duration-200"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Top Bar Contract: Exactly 3 zones (Brand Wordmark — concise nav links — 1 primary action) */}
      <header
        className="sticky top-0 z-30 flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2.5 sm:gap-8 sm:px-6 sm:py-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => setView('studio')}
          className="font-display cursor-pointer text-lg font-semibold tracking-tight whitespace-nowrap shrink-0 sm:text-xl"
          style={{ color: 'var(--text-primary)' }}
        >
          Sil
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-3 text-xs font-medium sm:gap-7 sm:text-sm"
        >
          {(
            [
              { id: 'studio', label: 'Studio' },
              { id: 'structures', label: 'Structures' },
              { id: 'practice', label: 'Practice' },
              { id: 'guide', label: 'Guide' },
            ] as const
          ).map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                aria-current={active ? 'page' : undefined}
                className="cursor-pointer py-1 whitespace-nowrap shrink-0 transition-colors"
                style={{
                  color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                  borderBottom: active
                    ? '2px solid var(--accent-highlight)'
                    : '2px solid transparent',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          {view === 'studio' ? (
            <button
              type="button"
              onClick={handleSaveCurrentTree}
              className="flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-xs"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-fg)',
              }}
            >
              {justSaved && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{justSaved ? 'Saved' : 'Save Thread'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setView('studio')}
              className="cursor-pointer rounded-lg px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 sm:px-3.5 sm:py-2 sm:text-xs"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-fg)',
              }}
            >
              Open Studio
            </button>
          )}
        </div>
      </header>

      {/* Workspace Control Strip: Structure selector + Theme (Light/Dark/Color) + Screen Mode (Regular/Sero/Phone) */}
      <div
        className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-3 py-2 sm:px-6"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        {/* Left: Quick Structure Picker & clean unboxed tree metrics (Studio view only) */}
        {view === 'studio' ? (
          <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
            <label htmlFor="quick-structure-select" className="sr-only">
              Choose Korean sentence structure
            </label>
            <select
              id="quick-structure-select"
              value={activePresetId ?? '__custom__'}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '__blank__') {
                  handleStartBlank();
                  return;
                }
                const found = SENTENCE_PRESETS.find((p) => p.id === val);
                if (found) handleLoadPreset(found);
              }}
              className="max-w-[175px] cursor-pointer truncate rounded-md border px-2 py-1.5 text-xs font-medium sm:max-w-[290px] sm:px-2.5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              {activePresetId === null && (
                <option value="__custom__">{activeTitle}</option>
              )}
              {SENTENCE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {String(p.number).padStart(2, '0')}. {p.title}
                </option>
              ))}
              <option value="__blank__">+ Start Blank Minimal S</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setView('studio');
                setTransformOpen(false);
                setParserOpen((open) => !open);
              }}
              aria-expanded={parserOpen}
              className="flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              style={{
                backgroundColor: parserOpen
                  ? 'var(--accent-primary)'
                  : 'var(--bg-surface)',
                borderColor: parserOpen
                  ? 'var(--accent-primary)'
                  : 'var(--border-strong)',
                color: parserOpen
                  ? 'var(--accent-primary-fg)'
                  : 'var(--text-primary)',
              }}
            >
              <TextSearch className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Parse Sentence</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setView('studio');
                setParserOpen(false);
                setTransformOpen((open) => !open);
              }}
              aria-expanded={transformOpen}
              className="flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              style={{
                backgroundColor: transformOpen
                  ? 'var(--accent-primary)'
                  : 'var(--bg-surface)',
                borderColor: transformOpen
                  ? 'var(--accent-primary)'
                  : 'var(--border-hairline)',
              color: transformOpen
                ? 'var(--accent-primary-fg)'
                : 'var(--text-primary)',
            }}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Transform</span>
          </button>

          <div
            className="hidden items-center gap-2 text-xs xl:flex"
            style={{ color: 'var(--text-muted)' }}
          >
            <span className="font-mono-code whitespace-nowrap">{totalNodes} nodes</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-code whitespace-nowrap">{depthCount} levels</span>
            {theme === 'color' && (
              <span className="hidden items-center gap-2 2xl:flex">
                <span aria-hidden="true">·</span>
                <span className="font-mono-code" style={{ color: 'var(--role-clause-fg)' }}>
                  S
                </span>
                <span className="font-mono-code" style={{ color: 'var(--role-nominal-fg)' }}>
                  NP
                </span>
                <span className="font-mono-code" style={{ color: 'var(--role-predicate-fg)' }}>
                  VP
                </span>
                <span className="font-mono-code" style={{ color: 'var(--role-particle-fg)' }}>
                  KP
                </span>
                <span className="font-mono-code" style={{ color: 'var(--role-modifier-fg)' }}>
                  RelP
                </span>
              </span>
            )}
          </div>
        </div>
        ) : (
          <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            {view === 'practice'
              ? 'Interactive Korean Syntax Drills'
              : view === 'structures'
                ? 'Korean Sentence Structure Library'
                : 'Korean Phrase Structure Guide'}
          </div>
        )}

        {/* Right: Theme Switcher (Light | Dark | Color) + Display Layout Switcher (Auto | Sero) */}
        <div className="flex items-center gap-2 shrink-0">
          {/* 3-Mode Theme Switcher */}
          <div
            className="flex items-center rounded-md border p-0.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
            role="group"
            aria-label="Color theme mode"
          >
            {(
              [
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'color', label: 'Color', icon: Palette },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTheme(id)}
                  aria-pressed={active}
                  aria-label={`${label} mode`}
                  className="flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
                    color: active ? 'var(--accent-primary-fg)' : 'var(--text-muted)',
                  }}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Display Form Factor Switcher (Regular | Sero | Phone) */}
          <div
            className="hidden items-center rounded-md border p-0.5 md:flex"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
            role="group"
            aria-label="Display layout mode"
          >
            {(
              [
                { id: 'desktop', label: 'Regular', icon: Monitor },
                { id: 'sero', label: 'Sero', icon: Tv },
                { id: 'mobile', label: 'Phone', icon: Smartphone },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = effectiveLayout === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLayoutPref(id)}
                  aria-pressed={active}
                  aria-label={`${label} screen layout`}
                  className="flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--bg-subtle)' : 'transparent',
                    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {view === 'structures' && (
        <StructuresView
          activePresetId={activePresetId}
          savedTrees={savedTrees}
          isSero={isSero}
          onSelectPreset={handleLoadPreset}
          onSelectModernExample={handleLoadModernExample}
          onStartBlank={handleStartBlank}
          onLoadSavedTree={handleLoadSavedTree}
          onDeleteSavedTree={handleDeleteSavedTree}
        />
      )}

      {view === 'practice' && (
        <PracticeView
          isSero={isSero}
          onOpenTreeInStudio={handleOpenTreeFromPractice}
        />
      )}

      {view === 'guide' && <GrammarGuideView />}

      {view === 'studio' && (
        <div
          className={`flex flex-1 flex-col ${
            layoutPref === 'mobile' && viewport.w >= 768
              ? 'mx-auto my-3 w-[410px] rounded-2xl border shadow-sm'
              : layoutPref === 'sero' && viewport.w >= 1100
                ? 'mx-auto my-2 w-full max-w-[780px] rounded-2xl border shadow-sm'
                : 'w-full'
          }`}
          style={{
            borderColor:
              layoutPref === 'mobile' || layoutPref === 'sero'
                ? 'var(--border-strong)'
                : 'transparent',
          }}
        >
          {/* Optional Custom English/Korean Sentence Parser Bar */}
          {parserOpen && (
            <SentenceParserBar
              isSero={isSero}
              isMobile={isMobile}
              onParsed={handleParsedSentence}
              onClose={() => setParserOpen(false)}
            />
          )}

          {/* Optional Live Speech-Level, Tense & Polarity Tree Transformer */}
          {transformOpen && (
            <TreeTransformBar
              koreanSentence={linearized.korean}
              englishTranslation={activeEnglish}
              isSero={isSero}
              isMobile={isMobile}
              onTransformed={handleTransformedTree}
              onClose={() => setTransformOpen(false)}
            />
          )}

          {/* Live Interactive Korean / English Mirror Sentence Ribbon */}
          <SentenceRibbon
            linearized={linearized}
            englishLinearized={englishLinearized}
            treeLanguage={treeLanguage}
            englishTranslation={activeEnglish}
            selectedNodeId={safeSelectedId}
            activePathIds={activePathIds}
            showRomanization={showRomanization}
            showGloss={showGloss}
            onToggleRomanization={() => setShowRomanization((v) => !v)}
            onToggleGloss={() => setShowGloss((v) => !v)}
            onSelectSegment={(nodeId) => {
              setSelectedNodeId(nodeId);
              if (isMobile) scrollToInspector();
            }}
            onHoverSegment={setHoveredNodeId}
            canUndo={undoStack.length > 0}
            canRedo={redoStack.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            modernExamples={activeModernExamples}
            activeExampleId={activeExampleId}
            onSelectPresetDefault={
              activePresetObj ? () => handleLoadPreset(activePresetObj) : undefined
            }
            onSelectModernExample={
              activePresetObj
                ? (item) => handleLoadModernExample(activePresetObj, item)
                : undefined
            }
            isSero={isSero}
            isMobile={isMobile}
          />

          {/* Stage + Inspector Workspace Split (natural page scroll, sticky desktop canvas) */}
          <div
            className={`relative flex flex-1 ${
              isSero || isMobile ? 'flex-col' : 'flex-row items-start'
            }`}
          >
            {/* Interactive Threaded Tree Stage */}
            <main
              data-tree-fullscreen={isTreeFullscreen ? 'true' : 'false'}
              className={
                isTreeFullscreen
                  ? 'fixed inset-0 z-50 h-dvh w-screen'
                  : isSero
                    ? 'relative h-[56dvh] min-h-[420px] w-full shrink-0'
                    : isMobile
                      ? 'relative h-[54dvh] min-h-[380px] w-full shrink-0'
                      : 'sticky top-[57px] h-[clamp(480px,calc(100dvh-235px),760px)] min-w-0 flex-1'
              }
              style={
                isTreeFullscreen
                  ? { backgroundColor: 'var(--bg-canvas)' }
                  : undefined
              }
            >
              <TreeCanvas
                tree={tree}
                displayTree={displayTree}
                layout={treeLayout}
                treeLanguage={treeLanguage}
                selectedNodeId={safeSelectedId}
                hoveredNodeId={hoveredNodeId}
                activePathIds={activePathIds}
                interactionMode={interactionMode}
                moveSubtree={moveSubtree}
                isSero={isSero}
                isMobile={isMobile}
                isFullscreen={isTreeFullscreen}
                liveKoreanSentence={
                  treeLanguage === 'en' ? englishLinearized.sentence : linearized.korean
                }
                onSelectNode={handleSelectNode}
                onHoverNode={setHoveredNodeId}
                onDragNode={handleDragNode}
                onScrambleSiblings={handleScrambleSiblings}
                onSetInteractionMode={setInteractionMode}
                onToggleMoveSubtree={() => setMoveSubtree((v) => !v)}
                onAutoTidy={handleAutoTidy}
                onToggleFullscreen={handleToggleTreeFullscreen}
                onToggleTreeLanguage={setTreeLanguage}
                onOpenInspectorTab={handleOpenInspectorTab}
              />

              {/* Phone Screen Quick-Jump Trigger to Inspector Below */}
              {isMobile && !isTreeFullscreen && (
                <button
                  type="button"
                  onClick={scrollToInspector}
                  className="absolute right-3 bottom-3 z-20 flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-md"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-fg)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Explain {selectedLocalizedShort} · Grow ↓
                  </span>
                </button>
              )}
            </main>

            {/* Naturally Flowing Linguistic Inspector (Desktop side column, Sero/Phone stacked below tree) */}
            <div
              ref={inspectorContainerRef}
              className={
                isSero || isMobile
                  ? 'w-full shrink-0 border-t scroll-mt-14'
                  : 'min-h-[clamp(480px,calc(100dvh-235px),760px)] w-[380px] shrink-0 border-l xl:w-[420px]'
              }
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <NodeInspector
                tree={tree}
                selectedNodeId={safeSelectedId}
                treeLanguage={treeLanguage}
                requestedTab={inspectorTabRequest}
                isSero={isSero}
                onExpandNode={handleExpandNode}
                onSwapTerminal={handleSwapTerminal}
                onReorderSibling={handleScrambleSiblings}
                onDeleteNode={handleDeleteNode}
                onSelectNode={setSelectedNodeId}
                onApplyParticleStack={handleApplyParticleStack}
                onAddNegationForNpi={handleAddNegationForNpi}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
