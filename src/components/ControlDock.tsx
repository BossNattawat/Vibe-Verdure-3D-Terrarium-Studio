import { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  CloudFog,
  CloudRain,
  Compass,
  Download,
  Eye,
  EyeOff,
  Flower2,
  Gem,
  Leaf,
  Maximize2,
  Minimize2,
  Mountain,
  MousePointer2,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  RotateCw,
  Shuffle,
  Sparkles,
  Sprout,
  Sun,
  Trash2,
  Trees,
  Undo2,
  Wand2,
} from 'lucide-react';
import {
  describeTimeOfDay,
  formatHour,
  type AtmosphereState,
  type CameraPresetId,
  type InteractionTool,
  type PlinthFinish,
  type TerrariumItemData,
} from '../types/terrarium';

type DockTab = 'arrange' | 'atmosphere' | 'scene';

interface ControlDockProps {
  isDark: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  tool: InteractionTool;
  onToolChange: (tool: InteractionTool) => void;
  selectedItem: TerrariumItemData | null;
  onRotateSelected: (deltaRad: number) => void;
  onScaleSelected: (delta: number) => void;
  onCycleVariant: () => void;
  onDeleteSelected: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  atmosphere: AtmosphereState;
  onAtmosphereChange: (next: Partial<AtmosphereState>) => void;
  sunCyclePlaying: boolean;
  onToggleSunCycle: () => void;
  plinthFinish: PlinthFinish;
  onPlinthFinishChange: (finish: PlinthFinish) => void;
  domeVisible: boolean;
  onToggleDome: () => void;
  autoOrbit: boolean;
  onToggleAutoOrbit: () => void;
  onCameraPreset: (preset: CameraPresetId) => void;
  onSnapshot: () => void;
  onRandomize: () => void;
  onReset: () => void;
  onClear: () => void;
  itemCount: number;
}

const TIME_PRESETS = [
  { label: 'Sunrise', hour: 6.4 },
  { label: 'Morning', hour: 9.2 },
  { label: 'Noon', hour: 12.5 },
  { label: 'Golden', hour: 16.6 },
  { label: 'Sunset', hour: 18.2 },
  { label: 'Moonrise', hour: 19.6 },
  { label: 'Midnight', hour: 0.0 },
];

const PLINTH_OPTIONS: { id: PlinthFinish; label: string; swatch: string }[] = [
  { id: 'walnut', label: 'Walnut', swatch: '#4f3626' },
  { id: 'oak', label: 'Oak', swatch: '#c4ab82' },
  { id: 'slate', label: 'Slate', swatch: '#4f5654' },
];

export function ControlDock({
  isDark,
  collapsed,
  onToggleCollapse,
  tool,
  onToolChange,
  selectedItem,
  onRotateSelected,
  onScaleSelected,
  onCycleVariant,
  onDeleteSelected,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  atmosphere,
  onAtmosphereChange,
  sunCyclePlaying,
  onToggleSunCycle,
  plinthFinish,
  onPlinthFinishChange,
  domeVisible,
  onToggleDome,
  autoOrbit,
  onToggleAutoOrbit,
  onCameraPreset,
  onSnapshot,
  onRandomize,
  onReset,
  onClear,
  itemCount,
}: ControlDockProps) {
  const [tab, setTab] = useState<DockTab>('arrange');

  // Solid translucent rgba surface — NO backdrop-filter over WebGL
  const surfaceStyle = isDark
    ? {
        backgroundColor: 'rgba(20, 27, 25, 0.92)',
        borderColor: 'rgba(220, 232, 224, 0.14)',
        color: '#eef2ee',
        ['--track-bg' as string]: 'rgba(224, 236, 228, 0.22)',
        ['--thumb-bg' as string]: '#8fc092',
        ['--thumb-border' as string]: '#18211e',
        ['--accent-color' as string]: '#8fc092',
      }
    : {
        backgroundColor: 'rgba(247, 245, 239, 0.94)',
        borderColor: 'rgba(28, 36, 30, 0.12)',
        color: '#1e2620',
        ['--track-bg' as string]: 'rgba(28, 36, 30, 0.16)',
        ['--thumb-bg' as string]: '#2e5138',
        ['--thumb-border' as string]: '#f7f5ef',
        ['--accent-color' as string]: '#2e5138',
      };

  const mutedText = isDark ? 'text-[#a6b5ab]' : 'text-[#5b665e]';
  const divider = isDark ? 'border-white/10' : 'border-black/10';
  const segBg = isDark ? 'bg-white/[0.06]' : 'bg-black/[0.05]';
  const btnIdle = isDark
    ? 'text-[#ced8d1] hover:bg-white/10 hover:text-white'
    : 'text-[#313d34] hover:bg-black/[0.07] hover:text-[#161e18]';
  const btnActive = isDark
    ? 'bg-[#8fc092] text-[#111915] font-medium'
    : 'bg-[#2b4c35] text-[#f8f7f2] font-medium';
  const btnSubtle = isDark
    ? 'bg-white/[0.07] text-[#dce4de] hover:bg-white/[0.14]'
    : 'bg-black/[0.055] text-[#28332b] hover:bg-black/[0.11]';
  const btnDisabled = 'opacity-35 pointer-events-none';

  const tools: { id: InteractionTool; label: string; icon: typeof Sprout }[] = [
    { id: 'select', label: 'Move', icon: MousePointer2 },
    { id: 'fern', label: 'Fern', icon: Sprout },
    { id: 'moss', label: 'Moss', icon: Leaf },
    { id: 'stone', label: 'Stone', icon: Mountain },
    { id: 'driftwood', label: 'Wood', icon: Trees },
    { id: 'mushroom', label: 'Fungi', icon: Sparkles },
    { id: 'succulent', label: 'Succulent', icon: Wand2 },
    { id: 'flower', label: 'Flower', icon: Flower2 },
    { id: 'crystal', label: 'Crystal', icon: Gem },
  ];

  const isSelected = Boolean(selectedItem);

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-3 pb-3 sm:px-4 sm:pb-4 pointer-events-none">
      {/* Always-visible, viewport-safe Collapse / Expand Toggle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Show studio controls' : 'Hide studio controls'}
        className={`pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border rounded-t-lg shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
          collapsed ? 'rounded-b-lg' : 'border-b-0 -mb-px z-10'
        } ${isDark ? 'hover:bg-[#1e2a26]' : 'hover:bg-[#fdfcf8]'}`}
        style={surfaceStyle}
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? 'Show Controls' : 'Hide Controls'}</span>
      </button>

      {/* Responsive Animated Drawer using grid-template-rows (never overflows screen) */}
      <div
        className="w-full max-w-[920px] min-w-0 grid dock-transition"
        style={{
          gridTemplateRows: collapsed ? '0fr' : '1fr',
          opacity: collapsed ? 0 : 1,
          transition: 'grid-template-rows 240ms cubic-bezier(0.16, 1, 0.3, 1), opacity 180ms ease',
        }}
      >
        <div className="overflow-hidden min-h-0 min-w-0">
          <div
            className="pointer-events-auto w-full rounded-xl border shadow-[0_12px_36px_rgba(0,0,0,0.16)] overflow-hidden"
            style={surfaceStyle}
          >
            {/* Header Row: Segmented Tabs + Undo/Redo + Unboxed Metadata */}
            <div className={`flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 border-b ${divider}`}>
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`inline-flex items-center gap-0.5 p-0.5 rounded-lg ${segBg}`}
                  role="tablist"
                  aria-label="Studio controls"
                >
                  {([
                    ['arrange', 'Arrange'],
                    ['atmosphere', 'Atmosphere'],
                    ['scene', 'Scene'],
                  ] as [DockTab, string][]).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={tab === id}
                      onClick={() => setTab(id)}
                      className={`px-2.5 sm:px-3 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 ${
                        tab === id ? btnActive : btnIdle
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Compact Undo / Redo */}
                <div className="inline-flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={onUndo}
                    disabled={!canUndo}
                    title="Undo (Ctrl+Z)"
                    aria-label="Undo last change"
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${btnSubtle} ${
                      !canUndo ? btnDisabled : ''
                    }`}
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onRedo}
                    disabled={!canRedo}
                    title="Redo (Ctrl+Shift+Z)"
                    aria-label="Redo last change"
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${btnSubtle} ${
                      !canRedo ? btnDisabled : ''
                    }`}
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className={`hidden sm:flex items-center gap-2 text-xs ${mutedText} whitespace-nowrap shrink-0`}>
                <span className="font-mono-num">{itemCount} items</span>
                <span aria-hidden="true">·</span>
                <span>{describeTimeOfDay(atmosphere.timeOfDay)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{formatHour(atmosphere.timeOfDay)}</span>
              </div>
            </div>

            {/* Panel Body (bounded height so short windows stay usable) */}
            <div className="px-3 sm:px-4 py-2.5 max-h-[38vh] overflow-y-auto overflow-x-hidden">
              {tab === 'arrange' && (
                <div className="flex flex-col gap-2">
                  {/* Responsive Tool Palette */}
                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
                    {tools.map(({ id, label, icon: Icon }) => {
                      const active = tool === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onToolChange(id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 ${
                            active ? btnActive : btnIdle
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Item Micro-Controls or Subtle Hint */}
                  {isSelected && selectedItem ? (
                    <div className={`flex flex-wrap items-center justify-between gap-2 pt-2 border-t ${divider}`}>
                      <span className={`text-xs capitalize ${mutedText}`}>
                        Selected: <strong className={isDark ? 'text-white font-medium' : 'text-[#1c261f] font-medium'}>{selectedItem.kind}</strong>
                        <span className="hidden sm:inline"> · Drag along the soil to reposition</span>
                      </span>
                      <div className="flex items-center gap-1 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onRotateSelected(-Math.PI / 6)}
                          title="Rotate left"
                          aria-label="Rotate selected item left"
                          className={`p-1.5 rounded-md transition-colors cursor-pointer ${btnSubtle}`}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRotateSelected(Math.PI / 6)}
                          title="Rotate right (R)"
                          aria-label="Rotate selected item right"
                          className={`p-1.5 rounded-md transition-colors cursor-pointer ${btnSubtle}`}
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onScaleSelected(-0.12)}
                          title="Make smaller"
                          aria-label="Decrease scale"
                          className={`p-1.5 rounded-md transition-colors cursor-pointer ${btnSubtle}`}
                        >
                          <Minimize2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onScaleSelected(0.12)}
                          title="Make larger"
                          aria-label="Increase scale"
                          className={`p-1.5 rounded-md transition-colors cursor-pointer ${btnSubtle}`}
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={onCycleVariant}
                          title="Change shape or color variety"
                          className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${btnSubtle}`}
                        >
                          Variant {selectedItem.variant + 1}
                        </button>
                        <button
                          type="button"
                          onClick={onDeleteSelected}
                          title="Remove item (Delete)"
                          aria-label="Remove selected item"
                          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                            isDark
                              ? 'bg-red-900/40 text-red-200 hover:bg-red-800/60'
                              : 'bg-red-100 text-red-800 hover:bg-red-200'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className={`text-xs ${mutedText}`}>
                      {tool === 'select'
                        ? 'Click any item inside the glass to select, restyle, or drag it along the soil.'
                        : `Click anywhere inside the glass to place a new ${tool}.`}
                    </p>
                  )}
                </div>
              )}

              {tab === 'atmosphere' && (
                <div className="flex flex-col gap-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
                    {/* Time of Day Sunlight */}
                    <div className="flex flex-col gap-0.5 sm:col-span-2 lg:col-span-1">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
                          <Sun className="w-3.5 h-3.5" />
                          Sunlight
                        </span>
                        <button
                          type="button"
                          onClick={onToggleSunCycle}
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] rounded transition-colors cursor-pointer whitespace-nowrap ${
                            sunCyclePlaying ? btnActive : btnSubtle
                          }`}
                        >
                          {sunCyclePlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                          <span>{sunCyclePlaying ? 'Pause' : 'Cycle'}</span>
                        </button>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={24}
                        step={0.1}
                        value={atmosphere.timeOfDay}
                        onChange={(e) => onAtmosphereChange({ timeOfDay: parseFloat(e.target.value) })}
                        aria-label="Time of day sunlight"
                        className="studio-slider"
                      />
                    </div>

                    {/* Mist */}
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
                          <CloudFog className="w-3.5 h-3.5" />
                          Mist
                        </span>
                        <span className={`font-mono-num ${mutedText}`}>{Math.round(atmosphere.mist * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={atmosphere.mist}
                        onChange={(e) => onAtmosphereChange({ mist: parseFloat(e.target.value) })}
                        aria-label="Mist intensity"
                        className="studio-slider"
                      />
                    </div>

                    {/* Gentle Rain */}
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
                          <CloudRain className="w-3.5 h-3.5" />
                          Rain
                        </span>
                        <span className={`font-mono-num ${mutedText}`}>{Math.round(atmosphere.rain * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={atmosphere.rain}
                        onChange={(e) => onAtmosphereChange({ rain: parseFloat(e.target.value) })}
                        aria-label="Gentle rain intensity"
                        className="studio-slider"
                      />
                    </div>

                    {/* Fireflies / Sunlit Motes */}
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap">
                          <Sparkles className="w-3.5 h-3.5" />
                          Fireflies
                        </span>
                        <span className={`font-mono-num ${mutedText}`}>{Math.round(atmosphere.fireflies * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={atmosphere.fireflies}
                        onChange={(e) => onAtmosphereChange({ fireflies: parseFloat(e.target.value) })}
                        aria-label="Fireflies and dust motes intensity"
                        className="studio-slider"
                      />
                    </div>
                  </div>

                  {/* Quick Time-of-Day Presets */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-1.5 border-t" style={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)' }}>
                    <span className={`text-[11px] mr-1 ${mutedText}`}>Quick time</span>
                    {TIME_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => onAtmosphereChange({ timeOfDay: p.hour })}
                        className={`text-xs px-2 py-0.5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          Math.abs(atmosphere.timeOfDay - p.hour) < 0.8 ? btnActive : btnSubtle
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'scene' && (
                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {/* Camera Views */}
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className={`inline-flex items-center gap-1 text-xs mr-1 ${mutedText}`}>
                        <Camera className="w-3.5 h-3.5" />
                        <span>View</span>
                      </span>
                      {([
                        ['hero', 'Hero'],
                        ['closeup', 'Close'],
                        ['top', 'Top'],
                        ['side', 'Side'],
                      ] as [CameraPresetId, string][]).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onCameraPreset(id)}
                          className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${btnSubtle}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {/* Plinth Finish Selector */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-xs mr-0.5 ${mutedText}`}>Base</span>
                      {PLINTH_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onPlinthFinishChange(opt.id)}
                          className={`inline-flex items-center gap-1.5 px-2 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            plinthFinish === opt.id ? btnActive : btnSubtle
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                            style={{ backgroundColor: opt.swatch }}
                            aria-hidden="true"
                          />
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Vessel & Layout Actions */}
                  <div className={`flex flex-wrap items-center gap-1.5 pt-2 border-t ${divider}`}>
                    <button
                      type="button"
                      onClick={onToggleDome}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        domeVisible ? btnSubtle : btnActive
                      }`}
                    >
                      {domeVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{domeVisible ? 'Glass On' : 'Glass Open'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onToggleAutoOrbit}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        autoOrbit ? btnActive : btnSubtle
                      }`}
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>Orbit</span>
                    </button>
                    <button
                      type="button"
                      onClick={onSnapshot}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${btnSubtle}`}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Snapshot</span>
                    </button>
                    <button
                      type="button"
                      onClick={onRandomize}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${btnSubtle}`}
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      <span>Shuffle</span>
                    </button>
                    <button
                      type="button"
                      onClick={onReset}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${btnSubtle}`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                    <button
                      type="button"
                      onClick={onClear}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${btnSubtle}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
