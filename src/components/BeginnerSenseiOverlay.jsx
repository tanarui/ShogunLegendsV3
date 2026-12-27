import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lightbulb, BookOpen, X, ChevronRight, RotateCcw, Sparkles, CheckCircle2, EyeOff } from 'lucide-react';
import { BEGINNER_TOPICS, BEGINNER_TOPIC_ORDER, CATEGORY_LABELS } from '../data/beginnerGuide.js';
import { SamuraiSprite } from './SamuraiArt.jsx';
import { triggerSound } from '../utils/battleUtils.js';

/**
 * BeginnerSenseiOverlay
 * - Shows a sleek, non-blocking floating IntelliSense coach card whenever a new player
 *   encounters a new mechanic/screen for the first time in Beginner Mode.
 * - Provides a persistent compact "💡 Guide" pill to open the contextual IntelliSense Drawer
 *   ("What's on this screen?" + searchable/categorized encyclopedia of all game mechanics).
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
  const [selectedCategory, setSelectedCategory] = useState('here'); // 'here' | 'all' | category key

  const isJa = language === 'ja';
  const activeTopic = activeTopicId ? BEGINNER_TOPICS[activeTopicId] : null;
  const activeCopy = activeTopic ? (isJa ? activeTopic.ja : activeTopic.en) : null;
  const seenSet = new Set(seenTopics);

  // Topics most relevant to the player's current screen
  const contextTopics = BEGINNER_TOPIC_ORDER
    .map(id => BEGINNER_TOPICS[id])
    .filter(t => Array.isArray(t.phases) && t.phases.includes(phase));

  const drawerTopics = selectedCategory === 'here'
    ? (contextTopics.length > 0 ? contextTopics : BEGINNER_TOPIC_ORDER.slice(0, 6).map(id => BEGINNER_TOPICS[id]))
    : selectedCategory === 'all'
      ? BEGINNER_TOPIC_ORDER.map(id => BEGINNER_TOPICS[id])
      : BEGINNER_TOPIC_ORDER.map(id => BEGINNER_TOPICS[id]).filter(t => t.category === selectedCategory);

  // Don't clutter Title Screen with floating pill (Title Screen has its own crisp Beginner Mode toggle)
  const hideFloatingPill = phase === 'intro';

  return (
    <>
      {/* 1. AUTO-TRIGGERED FIRST-ENCOUNTER INTELLISENSE COACH CARD (Non-blocking!) */}
      <AnimatePresence>
        {beginnerMode && activeTopic && activeCopy && !drawerOpen && (
          <motion.div
            key={activeTopic.id}
            initial={{ y: 28, opacity: 0, scale: 0.94 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-[60] w-[calc(100vw-1.5rem)] max-w-sm pointer-events-auto"
          >
            <div className="bg-gradient-to-br from-slate-900/98 via-indigo-950/96 to-slate-950/98 border-2 border-emerald-400/85 rounded-2xl p-3.5 shadow-[0_12px_40px_rgba(16,185,129,0.32)] backdrop-blur-md space-y-2.5">
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-950/90 border border-emerald-400/70 flex items-center justify-center shrink-0 shadow-inner">
                    <SamuraiSprite role="Tactician" heroKey="INFP" isPlayer={true} size={34} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-black text-[9px] font-black uppercase tracking-wider flex items-center gap-0.5">
                        <Lightbulb size={10} /> {isJa ? 'はじめてのガイド' : 'NEW INTEL'}
                      </span>
                      {queueCount > 0 && (
                        <span className="text-[10px] font-mono text-emerald-300 font-bold">
                          +{queueCount}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-black text-white leading-tight mt-0.5 truncate">
                      {activeTopic.icon} {activeCopy.title}
                    </h4>
                  </div>
                </div>
                <button
                  onClick={() => { triggerSound('click'); onDismissTopic(); }}
                  className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 shrink-0"
                  title={isJa ? '閉じる' : 'Dismiss'}
                >
                  <X size={15} />
                </button>
              </div>

              {/* Plain-language explanation */}
              <p className="text-xs text-slate-100 leading-relaxed">
                {activeCopy.what}
              </p>

              {/* Actionable Pro Tip */}
              <div className="bg-emerald-950/70 border border-emerald-400/40 rounded-xl px-2.5 py-2 text-[11px] text-emerald-100 leading-snug flex items-start gap-1.5">
                <Sparkles size={13} className="text-amber-300 shrink-0 mt-0.5" />
                <span>
                  <b className="text-amber-300">{isJa ? 'コツ：' : 'Tip: '}</b>
                  {activeCopy.tip}
                </span>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => { triggerSound('click'); setSelectedCategory('here'); setDrawerOpen(true); }}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-bold text-slate-200 flex items-center gap-1"
                  >
                    <BookOpen size={11} /> {isJa ? '一覧' : 'All Tips'}
                  </button>
                  <button
                    onClick={() => { triggerSound('click'); setBeginnerMode(false); }}
                    className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-400 hover:text-slate-200 flex items-center gap-1"
                    title={isJa ? '初心者ガイドをOFFにする' : 'Turn off auto beginner tips'}
                  >
                    <EyeOff size={10} /> {isJa ? 'OFF' : 'Hide Guide'}
                  </button>
                </div>
                <button
                  onClick={() => { triggerSound('click'); onDismissTopic(); }}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-black font-black text-xs shadow flex items-center gap-1"
                >
                  {queueCount > 0 ? (isJa ? '次へ' : 'Next Tip') : (isJa ? 'わかった！' : 'Got it!')} <ChevronRight size={13} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. FLOATING COMPACT SENSEI INTELLISENSE PILL (Bottom-Left) */}
      {!hideFloatingPill && !drawerOpen && (
        <button
          onClick={() => {
            triggerSound('click');
            setSelectedCategory('here');
            setDrawerOpen(true);
          }}
          className={`fixed bottom-3 left-3 z-[55] px-2.5 py-1.5 rounded-full border text-[11px] font-black shadow-xl backdrop-blur-md flex items-center gap-1.5 transition-all hover:scale-105 ${
            beginnerMode
              ? 'bg-emerald-950/92 border-emerald-400/80 text-emerald-200 hover:bg-emerald-900'
              : 'bg-slate-900/85 border-slate-600 text-slate-300 hover:border-amber-400 hover:text-amber-200'
          }`}
          title={isJa ? '初心者ガイド（この画面の解説＆用語事典）を開く' : 'Open Beginner IntelliSense Guide (This Screen + Glossary)'}
        >
          <Lightbulb size={13} className={beginnerMode ? 'text-amber-300' : 'text-slate-400'} />
          <span>{isJa ? (beginnerMode ? '初心者ガイド ON' : 'ガイド') : (beginnerMode ? 'Sensei ON' : 'Guide')}</span>
          {beginnerMode && contextTopics.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-emerald-400/20 border border-emerald-400/50 text-[9px] text-emerald-200">
              {seenTopics.length}/{BEGINNER_TOPIC_ORDER.length}
            </span>
          )}
        </button>
      )}

      {/* 3. CONTEXTUAL INTELLISENSE DRAWER / MODAL */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          >
            <motion.div
              initial={{ scale: 0.94, y: 18, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.94, y: 14, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[86vh] flex flex-col bg-gradient-to-b from-slate-900 via-slate-950 to-indigo-950/95 border-2 border-emerald-400/75 rounded-3xl p-4 sm:p-5 shadow-2xl overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-950 border border-emerald-400/70 flex items-center justify-center">
                    <SamuraiSprite role="Tactician" heroKey="INFP" isPlayer={true} size={34} />
                  </div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
                      🎓 {isJa ? '初心者インテリセンスガイド' : 'BEGINNER INTELLISENSE GUIDE'}
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-white leading-tight">
                      {isJa ? '戦国指南書 — 初めての要素を自動で解説' : 'Samurai Field Guide — Smart Auto-Tips'}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => { triggerSound('click'); setBeginnerMode(!beginnerMode); }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black border transition-colors ${
                      beginnerMode
                        ? 'bg-emerald-500 text-black border-white'
                        : 'bg-slate-800 text-slate-300 border-slate-600 hover:border-emerald-400'
                    }`}
                  >
                    {beginnerMode
                      ? (isJa ? '💡 自動解説: ON' : '💡 Auto-Intel: ON')
                      : (isJa ? '自動解説: OFF' : 'Auto-Intel: OFF')}
                  </button>
                  <button
                    onClick={() => { triggerSound('click'); onResetSeen(); }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-amber-200 flex items-center gap-1"
                    title={isJa ? 'すべてのガイドを未読に戻してもう一度表示する' : 'Reset seen tips so they pop up again on encounter'}
                  >
                    <RotateCcw size={12} /> {isJa ? '再表示' : 'Reset Tips'}
                  </button>
                  <button
                    onClick={() => setDrawerOpen(false)}
                    className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Category Filter Strip */}
              <div className="flex flex-wrap gap-1.5 py-2.5 border-b border-white/10 shrink-0">
                <button
                  onClick={() => setSelectedCategory('here')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-black border transition-colors ${
                    selectedCategory === 'here'
                      ? 'bg-emerald-400 text-black border-white'
                      : 'bg-slate-900 text-emerald-200 border-emerald-500/40 hover:bg-slate-800'
                  }`}
                >
                  📍 {isJa ? 'この画面の解説' : 'This Screen'} ({contextTopics.length})
                </button>
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                    selectedCategory === 'all'
                      ? 'bg-amber-400 text-black border-white'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  📚 {isJa ? 'すべて' : 'All'} ({BEGINNER_TOPIC_ORDER.length})
                </button>
                {Object.entries(CATEGORY_LABELS).map(([catKey, meta]) => (
                  <button
                    key={catKey}
                    onClick={() => setSelectedCategory(catKey)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                      selectedCategory === catKey
                        ? 'bg-indigo-500 text-white border-indigo-200'
                        : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    {meta.icon} {isJa ? meta.ja : meta.en}
                  </button>
                ))}
              </div>

              {/* Topic Cards List */}
              <div className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1">
                {drawerTopics.map(topic => {
                  const copy = isJa ? topic.ja : topic.en;
                  const isSeen = seenSet.has(topic.id);
                  return (
                    <div
                      key={topic.id}
                      className={`rounded-2xl p-3 border transition-colors space-y-1.5 ${
                        isSeen
                          ? 'bg-slate-900/90 border-emerald-500/35'
                          : 'bg-slate-900/70 border-slate-700/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-black text-sm text-white flex items-center gap-1.5">
                          <span>{topic.icon}</span>
                          <span>{copy.title}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isSeen ? (
                            <span className="text-[10px] font-bold text-emerald-300 flex items-center gap-0.5">
                              <CheckCircle2 size={11} /> {isJa ? '確認済' : 'Seen'}
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-slate-400">
                              {isJa ? '未遭遇' : 'Upcoming'}
                            </span>
                          )}
                          <button
                            onClick={() => {
                              triggerSound('click');
                              setDrawerOpen(false);
                              if (onOpenTopic) onOpenTopic(topic.id);
                            }}
                            className="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-emerald-700 text-[10px] font-bold text-emerald-200 border border-emerald-500/40"
                          >
                            {isJa ? 'ピン留め' : 'Pin'}
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-200 leading-relaxed">{copy.what}</p>
                      <div className="text-[11px] text-amber-200/95 bg-black/35 rounded-xl px-2.5 py-1.5 border border-white/5">
                        <b className="text-amber-300">✨ {isJa ? 'コツ：' : 'Tip: '}</b>
                        {copy.tip}
                      </div>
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
