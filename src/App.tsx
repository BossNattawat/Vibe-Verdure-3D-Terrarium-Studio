import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, Eye, EyeOff, RotateCcw, Download } from 'lucide-react';
import { TerrariumEngine } from './scene/TerrariumEngine';
import { RainAudioEngine } from './audio/rainAudio';
import { ControlDock } from './components/ControlDock';
import {
  DEFAULT_ATMOSPHERE,
  createDefaultItems,
  createRandomItems,
  type AtmosphereState,
  type CameraPresetId,
  type InteractionTool,
  type PlinthFinish,
  type TerrariumItemData,
} from './types/terrarium';

const STORAGE_KEY = 'verdure-terrarium-state-v2';

interface SavedState {
  items: TerrariumItemData[];
  atmosphere: AtmosphereState;
  domeVisible: boolean;
  plinthFinish: PlinthFinish;
}

function loadSavedState(): SavedState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedState>;
    if (!Array.isArray(parsed.items)) return null;
    const plinth: PlinthFinish =
      parsed.plinthFinish === 'oak' || parsed.plinthFinish === 'slate' ? parsed.plinthFinish : 'walnut';
    return {
      items: parsed.items,
      atmosphere: {
        timeOfDay:
          typeof parsed.atmosphere?.timeOfDay === 'number'
            ? parsed.atmosphere.timeOfDay
            : DEFAULT_ATMOSPHERE.timeOfDay,
        mist:
          typeof parsed.atmosphere?.mist === 'number' ? parsed.atmosphere.mist : DEFAULT_ATMOSPHERE.mist,
        rain:
          typeof parsed.atmosphere?.rain === 'number' ? parsed.atmosphere.rain : DEFAULT_ATMOSPHERE.rain,
        fireflies:
          typeof parsed.atmosphere?.fireflies === 'number'
            ? parsed.atmosphere.fireflies
            : DEFAULT_ATMOSPHERE.fireflies,
      },
      domeVisible: typeof parsed.domeVisible === 'boolean' ? parsed.domeVisible : true,
      plinthFinish: plinth,
    };
  } catch {
    return null;
  }
}

export default function App() {
  const initial = useMemo(() => loadSavedState(), []);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TerrariumEngine | null>(null);
  const audioRef = useRef<RainAudioEngine | null>(null);

  const [items, setItems] = useState<TerrariumItemData[]>(() => initial?.items ?? createDefaultItems());
  const [past, setPast] = useState<TerrariumItemData[][]>([]);
  const [future, setFuture] = useState<TerrariumItemData[][]>([]);
  const [atmosphere, setAtmosphere] = useState<AtmosphereState>(
    () => initial?.atmosphere ?? DEFAULT_ATMOSPHERE,
  );
  const [domeVisible, setDomeVisible] = useState<boolean>(() => initial?.domeVisible ?? true);
  const [plinthFinish, setPlinthFinish] = useState<PlinthFinish>(() => initial?.plinthFinish ?? 'walnut');
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [sunCyclePlaying, setSunCyclePlaying] = useState(false);
  const [tool, setTool] = useState<InteractionTool>('select');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [audioOn, setAudioOn] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [snapshotNotice, setSnapshotNotice] = useState(false);

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const atmosphereRef = useRef(atmosphere);
  atmosphereRef.current = atmosphere;
  const domeRef = useRef(domeVisible);
  domeRef.current = domeVisible;
  const plinthRef = useRef(plinthFinish);
  plinthRef.current = plinthFinish;

  const commitItems = useCallback((updater: (prev: TerrariumItemData[]) => TerrariumItemData[]) => {
    setItems((prev) => {
      const next = updater(prev);
      if (next === prev) return prev;
      setPast((h) => [...h.slice(-24), prev]);
      setFuture([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setFuture((f) => [itemsRef.current, ...f.slice(0, 24)]);
      setItems(previous);
      setSelectedId(null);
      return prevPast.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setPast((p) => [...p.slice(-24), itemsRef.current]);
      setItems(next);
      setSelectedId(null);
      return prevFuture.slice(1);
    });
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const audio = new RainAudioEngine();
    audioRef.current = audio;

    const engine = new TerrariumEngine(container, {
      onSelect: (id) => setSelectedId(id),
      onItemMoved: (id, x, z) => {
        commitItems((prev) => prev.map((it) => (it.id === id ? { ...it, x, z } : it)));
      },
      onItemPlaced: (newItem) => {
        commitItems((prev) => [...prev, newItem]);
      },
      onThemeChange: (dark) => setIsDark(dark),
      onContextLost: (lost) => setContextLost(lost),
    });

    engineRef.current = engine;
    engine.syncItems(itemsRef.current, false);
    engine.setAtmosphere(atmosphereRef.current);
    engine.setDomeVisible(domeRef.current);
    engine.setPlinthFinish(plinthRef.current);

    return () => {
      engine.dispose();
      engineRef.current = null;
      audio.dispose();
      audioRef.current = null;
    };
  }, [commitItems]);

  useEffect(() => {
    engineRef.current?.syncItems(items, true);
  }, [items]);

  useEffect(() => {
    engineRef.current?.setAtmosphere(atmosphere);
    audioRef.current?.update(atmosphere.rain, atmosphere.mist);
  }, [atmosphere]);

  useEffect(() => {
    engineRef.current?.setDomeVisible(domeVisible);
  }, [domeVisible]);

  useEffect(() => {
    engineRef.current?.setPlinthFinish(plinthFinish);
  }, [plinthFinish]);

  useEffect(() => {
    engineRef.current?.setAutoOrbit(autoOrbit);
  }, [autoOrbit]);

  useEffect(() => {
    engineRef.current?.setTool(tool);
  }, [tool]);

  useEffect(() => {
    engineRef.current?.setSelectedId(selectedId);
  }, [selectedId]);

  // Smooth optional sun time-of-day cycle
  useEffect(() => {
    if (!sunCyclePlaying) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setAtmosphere((prev) => ({
        ...prev,
        timeOfDay: (prev.timeOfDay + dt * 0.55) % 24,
      }));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [sunCyclePlaying]);

  useEffect(() => {
    try {
      const payload: SavedState = { items, atmosphere, domeVisible, plinthFinish };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota or storage restriction errors
    }
  }, [items, atmosphere, domeVisible, plinthFinish]);

  const handleAtmosphereChange = useCallback((partial: Partial<AtmosphereState>) => {
    if (partial.timeOfDay !== undefined) setSunCyclePlaying(false);
    setAtmosphere((prev) => ({ ...prev, ...partial }));
  }, []);

  const handleRotateSelected = useCallback(
    (deltaRad: number) => {
      if (!selectedId) return;
      commitItems((prev) =>
        prev.map((it) => (it.id === selectedId ? { ...it, rotation: it.rotation + deltaRad } : it)),
      );
    },
    [selectedId, commitItems],
  );

  const handleScaleSelected = useCallback(
    (delta: number) => {
      if (!selectedId) return;
      commitItems((prev) =>
        prev.map((it) =>
          it.id === selectedId
            ? { ...it, scale: Math.min(1.55, Math.max(0.48, it.scale + delta)) }
            : it,
        ),
      );
    },
    [selectedId, commitItems],
  );

  const handleCycleVariant = useCallback(() => {
    if (!selectedId) return;
    commitItems((prev) =>
      prev.map((it) =>
        it.id === selectedId
          ? {
              ...it,
              variant: (it.variant + 1) % 3,
              seed: Math.floor(Math.random() * 99999),
            }
          : it,
      ),
    );
  }, [selectedId, commitItems]);

  const handleDeleteSelected = useCallback(() => {
    if (!selectedId) return;
    commitItems((prev) => prev.filter((it) => it.id !== selectedId));
    setSelectedId(null);
  }, [selectedId, commitItems]);

  const handleRandomize = useCallback(() => {
    setSelectedId(null);
    commitItems(() => createRandomItems());
  }, [commitItems]);

  const handleReset = useCallback(() => {
    setSelectedId(null);
    setTool('select');
    commitItems(() => createDefaultItems());
    setAtmosphere(DEFAULT_ATMOSPHERE);
    setDomeVisible(true);
    setPlinthFinish('walnut');
    setSunCyclePlaying(false);
    engineRef.current?.setCameraPreset('hero');
  }, [commitItems]);

  const handleClear = useCallback(() => {
    setSelectedId(null);
    commitItems(() => []);
  }, [commitItems]);

  const handleToggleAudio = useCallback(() => {
    setAudioOn((prev) => {
      const next = !prev;
      audioRef.current?.setEnabled(next);
      if (next) audioRef.current?.update(atmosphereRef.current.rain, atmosphereRef.current.mist);
      return next;
    });
  }, []);

  const handleCameraPreset = useCallback((preset: CameraPresetId) => {
    engineRef.current?.setCameraPreset(preset);
  }, []);

  const handleSnapshot = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    try {
      const url = engine.captureSnapshot();
      const link = document.createElement('a');
      link.download = `verdure-terrarium-${Date.now()}.png`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setSnapshotNotice(true);
      window.setTimeout(() => setSnapshotNotice(false), 1800);
    } catch {
      // Ignore capture failure in restricted environments
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (key === 'h') {
        setDockCollapsed((prev) => !prev);
      } else if (key === 'escape') {
        setTool('select');
        setSelectedId(null);
      } else if (key === 'r' && selectedId) {
        handleRotateSelected(Math.PI / 6);
      } else if ((key === 'delete' || key === 'backspace') && selectedId) {
        handleDeleteSelected();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, handleRotateSelected, handleDeleteSelected, handleUndo, handleRedo]);

  const selectedItem = useMemo(
    () => (selectedId ? items.find((it) => it.id === selectedId) ?? null : null),
    [items, selectedId],
  );

  const cornerBtnClass = isDark
    ? 'bg-[#141b19]/88 border-white/15 text-[#e6ece8] hover:bg-[#1f2a27]'
    : 'bg-[#f7f5ef]/90 border-black/10 text-[#1e2620] hover:bg-white';

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-[#dbd6cc]">
      {/* Isolated Full-Bleed WebGL Canvas Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Minimal Top-Left Brand Wordmark */}
      <header className="fixed top-4 left-4 sm:top-5 sm:left-6 z-10 pointer-events-none select-none">
        <h1
          className={`font-display text-xl sm:text-2xl leading-none tracking-tight font-medium transition-colors duration-300 ${
            isDark ? 'text-[#f1f4f0]' : 'text-[#1c261f]'
          }`}
        >
          Verdure
        </h1>
        <p
          className={`mt-1 text-[11px] sm:text-xs tracking-wide transition-colors duration-300 ${
            isDark ? 'text-[#b5c2ba]' : 'text-[#556158]'
          }`}
        >
          3D Terrarium Studio
        </p>
      </header>

      {/* Minimal Top-Right Quick Icon Controls */}
      <div className="fixed top-4 right-4 sm:top-5 sm:right-6 z-10 flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => setDomeVisible((v) => !v)}
          aria-label={domeVisible ? 'Hide glass dome' : 'Show glass dome'}
          title={domeVisible ? 'Open glass dome' : 'Close glass dome'}
          className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors cursor-pointer focus-visible:outline-2 ${cornerBtnClass}`}
        >
          {domeVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={handleToggleAudio}
          aria-label={audioOn ? 'Mute ambient rain' : 'Unmute ambient rain'}
          title={audioOn ? 'Mute ambient rain' : 'Play ambient rain'}
          className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors cursor-pointer focus-visible:outline-2 ${cornerBtnClass}`}
        >
          {audioOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={handleSnapshot}
          aria-label="Save snapshot image"
          title="Save snapshot PNG"
          className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors cursor-pointer focus-visible:outline-2 ${cornerBtnClass}`}
        >
          <Download className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => handleCameraPreset('hero')}
          aria-label="Reset camera view"
          title="Reset camera view"
          className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors cursor-pointer focus-visible:outline-2 ${cornerBtnClass}`}
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Brief Snapshot Confirmation */}
      {snapshotNotice && (
        <div
          className={`fixed top-16 right-4 sm:right-6 z-30 px-3 py-1.5 text-xs rounded-lg border shadow-sm pointer-events-none ${cornerBtnClass}`}
        >
          Snapshot saved
        </div>
      )}

      {/* Viewport-Safe Collapsible Bottom Control Dock */}
      <ControlDock
        isDark={isDark}
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        tool={tool}
        onToolChange={setTool}
        selectedItem={selectedItem}
        onRotateSelected={handleRotateSelected}
        onScaleSelected={handleScaleSelected}
        onCycleVariant={handleCycleVariant}
        onDeleteSelected={handleDeleteSelected}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        atmosphere={atmosphere}
        onAtmosphereChange={handleAtmosphereChange}
        sunCyclePlaying={sunCyclePlaying}
        onToggleSunCycle={() => setSunCyclePlaying((p) => !p)}
        plinthFinish={plinthFinish}
        onPlinthFinishChange={setPlinthFinish}
        domeVisible={domeVisible}
        onToggleDome={() => setDomeVisible((v) => !v)}
        autoOrbit={autoOrbit}
        onToggleAutoOrbit={() => setAutoOrbit((o) => !o)}
        onCameraPreset={handleCameraPreset}
        onSnapshot={handleSnapshot}
        onRandomize={handleRandomize}
        onReset={handleReset}
        onClear={handleClear}
        itemCount={items.length}
      />

      {/* Graceful WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#18201c]/90 text-[#f1f4f0] p-6">
          <div className="max-w-sm text-center">
            <h2 className="font-display text-xl font-medium">3D view paused</h2>
            <p className="mt-2 text-sm text-[#b9c6be]">
              Graphics context was interrupted. Waiting for it to restore automatically.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
