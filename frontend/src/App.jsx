import React, { useEffect, useState, useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType,
  Position,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Download,
  CheckCircle2,
  Lock,
  Sparkles,
  BookOpen,
  X,
  GitBranch,
  RotateCcw,
} from 'lucide-react';

const API_BASE = 'https://course-prerequisite-explorer.onrender.com/api';

export default function App() {
  const [courses, setCourses] = useState([]);
  const [rawEdges, setRawEdges] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [traceData, setTraceData] = useState(null);
  const [completed, setCompleted] = useState(['MA101', 'CS101']);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch(`${API_BASE}/graph`)
      .then((res) => res.json())
      .then((data) => {
        setCourses(data.courses || []);
        setRawEdges(data.edges || []);
      })
      .catch((err) => console.error('Backend connect aagala:', err));
  }, []);

  const handleNodeClick = (_, node) => {
    const course = courses.find((c) => c.id === node.id);
    setSelectedCourse(course);
    fetch(`${API_BASE}/course/${node.id}/trace`)
      .then((res) => res.json())
      .then((data) => setTraceData(data));
  };

  const toggleComplete = (id) => {
    setCompleted((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const { nodes, edges } = useMemo(() => {
    const semCount = {};
    const builtNodes = courses.map((c) => {
      semCount[c.sem] = (semCount[c.sem] || 0) + 1;
      const xPos = (c.sem - 1) * 340;
      const yPos = (semCount[c.sem] - 1) * 165;

      const isCompleted = completed.includes(c.id);
      const prereqs = rawEdges
        .filter((e) => e.target === c.id)
        .map((e) => e.source);
      const isReady =
        !isCompleted && prereqs.every((p) => completed.includes(p));

      const isSelected = selectedCourse?.id === c.id;
      const isPrereq = traceData?.all_prerequisites?.includes(c.id);
      const isUnlocked = traceData?.unlocked_courses?.includes(c.id);
      const isDimmed =
        selectedCourse && !isSelected && !isPrereq && !isUnlocked;

      const matchesSearch =
        search &&
        (c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.id.toLowerCase().includes(search.toLowerCase()));

      let borderColor = '#334155';
      let badgeBg = '#1e293b';
      let badgeText = '#cbd5e1';
      let glow = '0 8px 24px rgba(0, 0, 0, 0.45)';

      if (isSelected || matchesSearch) {
        borderColor = '#f59e0b';
        badgeBg = 'rgba(245, 158, 11, 0.2)';
        badgeText = '#fbbf24';
        glow = '0 0 28px rgba(245, 158, 11, 0.5)';
      } else if (isCompleted) {
        borderColor = '#10b981';
        badgeBg = 'rgba(16, 185, 129, 0.18)';
        badgeText = '#34d399';
        glow = '0 0 20px rgba(16, 185, 129, 0.25)';
      } else if (isReady) {
        borderColor = '#38bdf8';
        badgeBg = 'rgba(56, 189, 248, 0.18)';
        badgeText = '#7dd3fc';
        glow = '0 0 20px rgba(56, 189, 248, 0.25)';
      }

      return {
        id: c.id,
        position: { x: xPos, y: yPos },
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        data: {
          label: (
            <div className="text-left px-1.5 py-1">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  style={{ background: badgeBg, color: badgeText }}
                  className="text-xs font-extrabold tracking-wide uppercase px-2.5 py-1 rounded-md"
                >
                  {c.id} • SEM {c.sem}
                </span>
                {isCompleted ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                ) : isReady ? (
                  <Sparkles className="w-5 h-5 text-sky-400 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                )}
              </div>
              <div className="text-[15px] font-bold text-white leading-snug tracking-tight">
                {c.name}
              </div>
              <div className="text-xs font-semibold text-slate-400 mt-1.5">
                {c.credits} Credits • {c.category}
              </div>
            </div>
          ),
        },
        style: {
          background: '#111827',
          border: `2px solid ${borderColor}`,
          borderRadius: '16px',
          width: 265,
          padding: '10px',
          boxShadow: glow,
          opacity: isDimmed ? 0.2 : 1,
          transition: 'all 0.25s ease',
          cursor: 'pointer',
        },
      };
    });

    const builtEdges = rawEdges.map((e, idx) => {
      const isActivePath =
        selectedCourse &&
        ((traceData?.all_prerequisites?.includes(e.source) &&
          (traceData?.all_prerequisites?.includes(e.target) ||
            e.target === selectedCourse.id)) ||
          (e.source === selectedCourse.id &&
            traceData?.unlocked_courses?.includes(e.target)));

      return {
        id: `e-${idx}`,
        source: e.source,
        target: e.target,
        type: 'smoothstep',
        animated: isActivePath,
        style: {
          stroke: isActivePath ? '#f59e0b' : '#475569',
          strokeWidth: isActivePath ? 3.5 : 2,
          opacity: selectedCourse && !isActivePath ? 0.15 : 0.9,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 18,
          height: 18,
          color: isActivePath ? '#f59e0b' : '#64748b',
        },
      };
    });

    return { nodes: builtNodes, edges: builtEdges };
  }, [courses, rawEdges, completed, selectedCourse, traceData, search]);

  return (
    <div className="w-screen h-screen bg-[#060913] relative flex flex-col">
      {/* Top Header */}
      <header className="z-20 flex items-center justify-between px-6 py-4 bg-[#0b1120] border-b border-slate-800">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40">
            <GitBranch className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-white">
              Course Prerequisite Explorer
            </h1>
            <p className="text-xs font-medium text-slate-400">
              Interactive Knowledge Graph • Neo4j + NetworkX + Flask
            </p>
          </div>
        </div>

        {/* Search & Actions */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search course (e.g. AD501)..."
              className="pl-10 pr-4 py-2 text-sm font-semibold bg-[#060913] border border-slate-700 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-amber-400 w-72"
            />
          </div>

          {selectedCourse && (
            <button
              onClick={() => {
                setSelectedCourse(null);
                setTraceData(null);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Focus
            </button>
          )}

          <a
            href={`${API_BASE}/export-pyvis`}
            className="flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition shadow-lg shadow-amber-500/20"
          >
            <Download className="w-4 h-4" />
            Export Pyvis HTML
          </a>
        </div>
      </header>

      {/* Main Graph Canvas */}
      <div className="flex-1 relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodeClick={handleNodeClick}
          onPaneClick={() => {
            setSelectedCourse(null);
            setTraceData(null);
          }}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.4}
          maxZoom={1.5}
        >
          <Background color="#1e293b" gap={28} size={1.5} />
          <Controls />
          <MiniMap
            nodeColor={(n) => {
              if (completed.includes(n.id)) return '#10b981';
              return '#38bdf8';
            }}
            maskColor="rgba(6, 9, 19, 0.85)"
            style={{
              backgroundColor: '#0f172a',
              border: '1px solid #334155',
              borderRadius: '12px',
            }}
          />
        </ReactFlow>

        {/* Legend Pill */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex items-center gap-6 px-6 py-2.5 rounded-full bg-[#0f172a] border border-slate-700 text-sm font-bold text-slate-200 shadow-2xl">
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-emerald-400" /> Completed
          </span>
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-sky-400" /> Ready to Take
          </span>
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-slate-500" /> Locked
          </span>
          <span className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-amber-400" /> Active Path
          </span>
        </div>

        {/* Sliding Course Inspector Drawer */}
        <AnimatePresence>
          {selectedCourse && (
            <motion.aside
              initial={{ x: 400, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 400, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 26 }}
              className="absolute top-5 right-5 bottom-5 w-96 z-30 bg-[#0f172a] border-2 border-slate-700 rounded-2xl p-6 flex flex-col justify-between shadow-2xl"
            >
              <div className="overflow-y-auto space-y-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                      {selectedCourse.id} • Semester {selectedCourse.sem}
                    </span>
                    <h2 className="text-xl font-extrabold text-white mt-1 leading-tight">
                      {selectedCourse.name}
                    </h2>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedCourse(null);
                      setTraceData(null);
                    }}
                    className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <p className="text-sm font-medium text-slate-300 leading-relaxed">
                  {selectedCourse.desc}
                </p>

                <div className="flex gap-2.5 text-xs font-bold">
                  <span className="px-3 py-1.5 rounded-lg bg-slate-800 text-white flex items-center gap-1.5 border border-slate-700">
                    <BookOpen className="w-4 h-4 text-sky-400" />
                    {selectedCourse.credits} Credits
                  </span>
                  <span className="px-3 py-1.5 rounded-lg bg-slate-800 text-white border border-slate-700">
                    {selectedCourse.category}
                  </span>
                </div>

                {traceData && (
                  <>
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
                        Prerequisites Needed ({traceData.all_prerequisites.length})
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {traceData.all_prerequisites.length > 0 ? (
                          traceData.all_prerequisites.map((id) => (
                            <span
                              key={id}
                              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300"
                            >
                              {id}
                            </span>
                          ))
                        ) : (
                          <span className="text-sm font-medium text-slate-400">
                            None — Foundation Course
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
                        Unlocks Next ({traceData.unlocked_courses.length})
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {traceData.unlocked_courses.length > 0 ? (
                          traceData.unlocked_courses.map((id) => (
                            <span
                              key={id}
                              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-sky-500/20 border border-sky-500/40 text-sky-300"
                            >
                              {id}
                            </span>
                          ))
                        ) : (
                          <span className="text-sm font-medium text-slate-400">
                            Final / Advanced Course
                          </span>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <button
                onClick={() => toggleComplete(selectedCourse.id)}
                className={`w-full py-3 rounded-xl text-sm font-extrabold transition cursor-pointer ${
                  completed.includes(selectedCourse.id)
                    ? 'bg-emerald-500/20 text-emerald-300 border-2 border-emerald-500/50'
                    : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                }`}
              >
                {completed.includes(selectedCourse.id)
                  ? '✓ Marked as Completed'
                  : 'Mark as Completed'}
              </button>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
