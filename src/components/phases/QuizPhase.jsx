import React, { useState } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { getKidQuizQuestions, scoreKidQuiz } from '../../data/kidFriendly.js';
import { triggerSound } from '../../utils/battleUtils.js';

const QuizPhase = ({
  phase,
  language = 'en',
  setPhase,
  setUserMBTI,
  setFactorScores
}) => {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});

  if (phase !== 'quiz') return null;

  const isJa = language === 'ja';
  const questions = getKidQuizQuestions(language);
  const currentQ = questions[step] || questions[0];
  const total = questions.length;

  const handleChoose = (optIdx) => {
    triggerSound('click');
    const updated = { ...answers, [step]: optIdx };
    setAnswers(updated);

    if (step < total - 1) {
      setTimeout(() => setStep(step + 1), 160);
    } else {
      const result = scoreKidQuiz(updated);
      setFactorScores(result.factorScores);
      setUserMBTI(result.mbti);
      setStep(0);
      setAnswers({});
      triggerSound('cozy');
      setPhase('quiz_result');
    }
  };

  return (
    <div
      className="flex-1 overflow-y-auto p-3.5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col items-center w-full bg-cover bg-center relative"
      style={{ backgroundImage: `url('${import.meta.env.BASE_URL}castle_bg.png')` }}
    >
      <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm pointer-events-none" />

      <div className="relative z-10 bg-slate-900/95 border-2 border-amber-500/40 rounded-3xl shadow-2xl p-4 sm:p-8 w-full max-w-2xl space-y-4 sm:space-y-5 my-auto">
        {/* Top Row: Always-available Exit Button + Progress */}
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => {
              triggerSound('click');
              setStep(0);
              setAnswers({});
              setPhase('intro');
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft size={14} /> {isJa ? 'タイトルへ' : 'Exit to Title'}
          </button>
          <span className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Sparkles size={14} /> {isJa ? `第 ${step + 1} 問 / 全 ${total} 問` : `Question ${step + 1} of ${total}`}
          </span>
          <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-950 border border-indigo-500/40 text-indigo-200 font-bold">
            {currentQ.title}
          </span>
        </div>

        {/* Question Prompt */}
        <h3 className="text-xl sm:text-2xl font-black leading-snug text-white text-center py-2">
          {currentQ.prompt}
        </h3>

        {/* 4 Fun Adventure Answer Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {currentQ.options.map((opt, idx) => (
            <button
              key={idx}
              onClick={() => handleChoose(idx)}
              className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-3 hover:scale-[1.02] ${
                answers[step] === idx
                  ? 'bg-emerald-700/80 border-emerald-300 text-white'
                  : 'bg-slate-800/90 border-slate-700 hover:border-amber-400 text-white'
              }`}
            >
              <span className="text-3xl shrink-0">{opt.emoji}</span>
              <span className="text-sm font-bold leading-snug">{opt.label}</span>
            </button>
          ))}
        </div>

        {/* Bottom Controls + Progress Bar */}
        <div className="flex items-center justify-between pt-2">
          <button
            onClick={() => setStep(Math.max(0, step - 1))}
            disabled={step === 0}
            className={`px-4 py-2 rounded-xl border text-xs font-bold ${
              step === 0 ? 'opacity-40 cursor-not-allowed' : 'hover:border-slate-400'
            } bg-slate-800 border-slate-700 text-white`}
          >
            {isJa ? '← 前の質問' : '← Previous'}
          </button>
          <div className="flex-1 mx-4 h-2.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${((step + 1) / total) * 100}%` }}
            />
          </div>
          <span className="text-xs font-mono text-slate-400">{Math.round(((step + 1) / total) * 100)}%</span>
        </div>
      </div>
    </div>
  );
};

export default QuizPhase;
