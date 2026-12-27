import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lightbulb, BookOpen, X, ChevronRight, RotateCcw, CheckCircle2, EyeOff } from 'lucide-react';
import { BEGINNER_TOPICS, BEGINNER_TOPIC_ORDER, CATEGORY_LABELS } from '../data/beginnerGuide.js';
import { triggerSound } from '../utils/battleUtils.js';

/**
 * BeginnerSenseiOverlay (Interactive Spotlight + Pointer Edition)
 * - Highlights the EXACT real UI button / stat / castle via `data-guide="..."` with a glowing animated ring.
 * - Anchors a tiny, punchy pointer bubble right next to the highlighted element (zero walls of text!).
 * - Click-through friendly: clicking the highlighted button itself automatically advances to the next step!
 * - Compact bottom-left pill opens a clean scannable field guide for the current screen.
 */
const BeginnerSenseiOverlay = ({
  beginnerMode,
  setBeginnerMode,
  activeTopicId,
  queueCount = 0,
  onDismissTopic,
  onOpenTopic,
  seenTopics = [],
  onResetSeen,
  phase,
  language = 'en'
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('here');
  const [stepIdx, setStepIdx] = useState(0);
  const [targetRect, setTargetRect] = useState(null);

  const isJa = language === 'ja';
  const activeTopic = activeTopicId ? BEGINNER_TOPICS[activeTopicId] : null;
  const steps = activeTopic?.steps || [];
  const currentStep = steps[stepIdx] || null;
  const stepCopy = currentStep ? (isJa ? currentStep.ja : currentStep.en) : null;
  const seenSet = new Set(seenTopics);

  // Reset step index whenever topic changes
  useEffect(() => {
    setStepIdx(0);
  }, [activeTopicId]);

  const advanceStep = useCallback(() => {
    if (stepIdx + 1 < steps.length) {
      setStepIdx(s => s + 1);
    } else {
      onDismissTopic();
    }
  }, [stepIdx, steps.length, onDismissTopic]);

  // Measure target DOM element & auto-advance if player clicks the highlighted element directly!
  useEffect(() => {
    if (!beginnerMode || !currentStep || drawerOpen) {
      setTargetRect(null);
      return;
    }

    const selector = currentStep.selector;
    if (!selector) {
      setTargetRect(null);
      return;
    }

    let rafId = null;
    let missingFrames = 0;

    const measure = () => {
      const el = document.querySelector(selector);
      if (el) {
        missingFrames = 0;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          setTargetRect(prev => {
            if (
              prev &&
              Math.abs(prev.left - r.left) < 1 &&
              Math.abs(prev.top - r.top) < 1 &&
              Math.abs(prev.width - r.width) < 1 &&
              Math.abs(prev.height - r.height) < 1
            ) {
              return prev;
            }
            return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
          });
        } else {
          setTargetRect(null);
        }
      } else {
        missingFrames += 1;
        setTargetRect(null);
        // If selector doesn't exist on screen after ~0.4s, gracefully advance if there are more steps
        if (missingFrames === 24 && stepIdx + 1 < steps.length) {
          setStepIdx(s => s + 1);
          return;
        }
      }
      rafId = requestAnimationFrame(measure);
    };

    rafId = requestAnimationFrame(measure);

    // Auto-advance when the user clicks the highlighted UI element itself!
    const onDocClick = (e) => {
      const el = document.querySelector(selector);
      if (el && (el === e.target || el.contains(e.target))) {
        setTimeout(() => {
          advanceStep();
        }, 120);
      }
    };
    document.addEventListener('click', onDocClick, true);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('click', onDocClick, true);
    };
  }, [beginnerMode, currentStep, drawerOpen, stepIdx, steps.length, advanceStep]);

  // Compute smart clamped tooltip position right next to the highlighted element
  const computeBubbleLayout = () => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
    const bubbleW = Math.min(264, vw - 24);
    const bubbleH = 116;

    if (!targetRect) {
      return {
        style: { right: 14, bottom: 14, width: bubbleW },
        arrowDir: null
      };
    }

    const cx = targetRect.left + targetRect.width / 2;
    const clampedLeft = Math.max(12, Math.min(vw - bubbleW - 12, cx - bubbleW / 2));
    const arrowLeft = Math.max(18, Math.min(bubbleW - 18, cx - clampedLeft));

    const spaceBelow = vh - targetRect.bottom;
    const spaceAbove = targetRect.top;

    if (spaceBelow >= bubbleH + 18 || spaceBelow >= spaceAbove) {
      return {
        style: {
          left: clampedLeft,
          top: Math.min(vh - bubbleH - 10, targetRect.bottom + 14),
          width: bubbleW
        },
        arrowDir: 'up',
        arrowLeft
      };
    }

    return {
      style: {
        left: clampedLeft,
        top: Math.max(10, targetRect.top - bubbleH - 14),
        width: bubbleW
      },
      arrowDir: 'down',
      arrowLeft
    };
  };

  const bubbleLayout = computeBubbleLayout();

  const contextTopics = BEGINNER_TOPIC_ORDER
    .map(id => BEGINNER_TOPICS[id])
    .filter(t => Array.isArray(t.phases) && t.phases.includes(phase));

  const drawerTopics = selectedCategory === 'here'
    ? (contextTopics.length > 0 ? contextTopics : BEGINNER_TOPIC_ORDER.slice(0, 6).map(id => BEGINNER_TOPICS[id]))
    : selectedCategory === 'all'
      ? BEGINNER_TOPIC_ORDER.map(id => BEGINNER_TOPICS[id])
      : BEGINNER_TOPIC_ORDER.map(id => BEGINNER_TOPICS[id]).filter(t => t.category === selectedCategory);

  const hideFloatingPill = phase === 'intro';

  return (
    <>
      {/* 1. LIVE SPOTLIGHT HIGHLIGHT RING ON THE EXACT TARGET BUTTON / STAT */}
      <AnimatePresence>
        {beginnerMode && activeTopic && currentStep && targetRect && !drawerOpen && (
          <motion.div
            key={`ring-${activeTopic.id}-${stepIdx}`}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            style={{
              left: Math.max(2, targetRect.left - 5),
              top: Math.max(2, targetRect.top - 5),
              width: targetRect.width + 10,
              height: targetRect.height + 10
            }}
            className="fixed z-[62] pointer-events-none rounded-2xl border-[3px] border-amber-300 shadow-[0_0_0_4px_rgba(251,191,36,0.28),0_0_26px_rgba(52,211,153,0.85)] animate-pulse"
          />
        )}
      </AnimatePresence>

      {/* 2. COMPACT DIRECTIONAL POINTER BUBBLE ANCHORED TO THE HIGHLIGHTED UI */}
      <AnimatePresence>
        {beginnerMode && activeTopic && stepCopy && !drawerOpen && (
          <motion.div
            key={`tip-${activeTopic.id}-${stepIdx}`}
            initial={{ opacity: 0, scale: 0.94, y: bubbleLayout.arrowDir === 'up' ? -6 : 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            style={bubbleLayout.style}
            className="fixed z-[65] pointer-events-auto"
          >
            <div className="relative bg-slate-950/96 border-2 border-emerald-400 rounded-2xl px-3 py-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.75)] backdrop-blur-md space-y-1.5">
              {/* Directional Pointer Arrow */}
              {bubbleLayout.arrowDir === 'up' && (
                <div
                  style={{ left: bubbleLayout.arrowLeft }}
                  className="absolute -top-2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 bg-slate-950 border-l-2 border-t-2 border-emerald-400"
                />
              )}
              {bubbleLayout.arrowDir === 'down' && (
                <div
                  style={{ left: bubbleLayout.arrowLeft }}
                  className="absolute -bottom-2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 bg-slate-950 border-r-2 border-b-2 border-emerald-400"
                />
              )}

              {/* Compact Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-xs font-black text-amber-300 truncate">{stepCopy.title}</span>
                  {steps.length > 1 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-[9px] font-mono font-black text-emerald-200 shrink-0">
                      {stepIdx + 1}/{steps.length}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => { triggerSound('click'); onDismissTopic(); }}
                  className="text-slate-400 hover:text-white p-0.5 rounded hover:bg-white/10 shrink-0"
                  title={isJa ? '閉じる' : 'Close'}
                >
                  <X size={13} />
                </button>
              </div>

              {/* Ultra-Short 1-Line Explanation */}
              <p className="text-[11px] sm:text-xs text-slate-100 leading-snug font-medium">
                {stepCopy.text}
              </p>

              {/* Minimal Action Footer */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  onClick={() => { triggerSound('click'); setBeginnerMode(false); }}
                  className="text-[10px] font-bold text-slate-400 hover:text-slate-200 flex items-center gap-1"
                >
                  <EyeOff size={10} /> {isJa ? 'ガイドOFF' : 'Off'}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => { triggerSound('click'); setSelectedCategory('here'); setDrawerOpen(true); }}
                    className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-300 border border-slate-700"
                  >
                    <BookOpen size={10} className="inline mr-0.5" />{isJa ? '一覧' : 'List'}
                  </button>
                  <button
                    onClick={() => { triggerSound('click'); advanceStep(); }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-black font-black text-[11px] flex items-center gap-0.5 shadow"
                  >
                    {stepIdx + 1 < steps.length
                      ? (isJa ? '次へ' : 'Next')
                      : queueCount > 0
                        ? (isJa ? '次へ' : 'Next')
                        : (isJa ? 'OK!' : 'Got it!')}
                    <ChevronRight size={12} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. MINIMAL FLOATING GUIDE PILL (Bottom-Left) */}
      {!hideFloatingPill && !drawerOpen && (
        <button
          onClick={() => {
            triggerSound('click');
            setSelectedCategory('here');
            setDrawerOpen(true);
          }}
          className={`fixed ${phase === 'conquest_map' ? 'bottom-14 lg:bottom-2.5' : 'bottom-2.5'} left-2.5 z-[55] px-2.5 py-1 rounded-full border text-[10px] font-black shadow-lg backdrop-blur-md flex items-center gap-1 transition-all hover:scale-105 ${
            beginnerMode
              ? 'bg-emerald-950/90 border-emerald-400/75 text-emerald-200 hover:bg-emerald-900'
              : 'bg-slate-900/80 border-slate-700 text-slate-400 hover:border-amber-400 hover:text-amber-200'
          }`}
          title={isJa ? '初心者ガイドを開く' : 'Open Beginner Guide'}
        >
          <Lightbulb size={12} className={beginnerMode ? 'text-amber-300' : 'text-slate-400'} />
          <span>{isJa ? (beginnerMode ? 'ガイド ON' : 'ガイド') : (beginnerMode ? 'Guide ON' : 'Guide')}</span>
        </button>
      )}

      {/* 4. CLEAN, SCANNABLE FIELD GUIDE MODAL (Short 1-liners + "Show Me" spotlight button!) */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3"
          >
            <motion.div
              initial={{ scale: 0.94, y: 14, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.94, y: 12, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-lg max-h-[82vh] flex flex-col bg-slate-950 border-2 border-emerald-400/70 rounded-2xl p-4 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10 shrink-0">
                <div className="font-black text-sm text-white flex items-center gap-1.5">
                  <Lightbulb size={15} className="text-amber-300" />
                  {isJa ? '初心者ガイド' : 'Beginner Guide'}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => { triggerSound('click'); setBeginnerMode(!beginnerMode); }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black border ${
                      beginnerMode ? 'bg-emerald-400 text-black border-white' : 'bg-slate-800 text-slate-300 border-slate-600'
                    }`}
                  >
                    {beginnerMode ? (isJa ? '自動: ON' : 'Auto: ON') : (isJa ? '自動: OFF' : 'Auto: OFF')}
                  </button>
                  <button
                    onClick={() => { triggerSound('click'); onResetSeen(); setDrawerOpen(false); }}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-bold text-amber-200 flex items-center gap-1"
                  >
                    <RotateCcw size={11} /> {isJa ? '最初から' : 'Replay'}
                  </button>
                  <button onClick={() => setDrawerOpen(false)} className="p-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white">
                    <X size={14} />
                  </button>
                </div>
              </div>

              {/* Compact Filter Pills */}
              <div className="flex flex-wrap gap-1 py-2 border-b border-white/10 shrink-0">
                <button
                  onClick={() => setSelectedCategory('here')}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                    selectedCategory === 'here' ? 'bg-emerald-400 text-black border-white' : 'bg-slate-900 text-emerald-200 border-emerald-500/40'
                  }`}
                >
                  📍 {isJa ? 'この画面' : 'Here'} ({contextTopics.length})
                </button>
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    selectedCategory === 'all' ? 'bg-amber-400 text-black border-white' : 'bg-slate-900 text-slate-300 border-slate-700'
                  }`}
                >
                  {isJa ? 'すべて' : 'All'} ({BEGINNER_TOPIC_ORDER.length})
                </button>
                {Object.entries(CATEGORY_LABELS).map(([catKey, meta]) => (
                  <button
                    key={catKey}
                    onClick={() => setSelectedCategory(catKey)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      selectedCategory === catKey ? 'bg-indigo-500 text-white border-indigo-200' : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    {meta.icon} {isJa ? meta.ja : meta.en}
                  </button>
                ))}
              </div>

              {/* Concise 1-line Topic Rows */}
              <div className="flex-1 overflow-y-auto py-2.5 space-y-1.5 pr-1">
                {drawerTopics.map(topic => {
                  const copy = isJa ? topic.ja : topic.en;
                  const isSeen = seenSet.has(topic.id);
                  return (
                    <div
                      key={topic.id}
                      className="rounded-xl px-3 py-2 bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white flex items-center gap-1.5">
                          <span>{topic.icon}</span>
                          <span className="truncate">{copy.title}</span>
                          {isSeen && <CheckCircle2 size={11} className="text-emerald-400 shrink-0" />}
                        </div>
                        <div className="text-[11px] text-slate-300 leading-snug mt-0.5">
                          {copy.what}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          triggerSound('click');
                          setBeginnerMode(true);
                          setDrawerOpen(false);
                          if (onOpenTopic) onOpenTopic(topic.id);
                        }}
                        className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-[10px] font-black text-white"
                      >
                        {isJa ? '表示' : 'Show'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default BeginnerSenseiOverlay;
