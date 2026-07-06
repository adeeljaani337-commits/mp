import React from 'react';
import { HelpCircle, Key, ArrowRight, ShieldQuestion, Heart } from 'lucide-react';
import { sound } from '../lib/audio';

export const HelpCredits: React.FC = () => {
  const playClickSound = () => sound.playClick();

  return (
    <div className="w-full max-w-4xl mx-auto p-6 bg-slate-900/85 backdrop-blur-md rounded-2xl border border-slate-700 shadow-2xl text-white overflow-y-auto max-h-[85vh]">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
        <h2 className="text-3xl font-bold font-sans tracking-tight text-amber-400 flex items-center gap-3">
          <HelpCircle className="w-8 h-8 text-amber-400" />
          MATCH RULES & CREDITS
        </h2>
        <span className="text-xs font-mono text-slate-400">TUTORIAL CENTER</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Controls Layout */}
        <div className="space-y-6">
          <h3 className="text-lg font-semibold text-slate-300 border-b border-slate-800 pb-2 flex items-center gap-2">
            <Key className="w-5 h-5 text-sky-400" /> BATTING CONTROLS
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
              <span className="font-medium text-slate-300">Aim Shot Left</span>
              <kbd className="px-3 py-1 bg-slate-700 rounded text-xs font-mono border-b-2 border-slate-900 shadow">Left Arrow / A</kbd>
            </div>
            <div className="flex justify-between items-center bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
              <span className="font-medium text-slate-300">Aim Shot Right</span>
              <kbd className="px-3 py-1 bg-slate-700 rounded text-xs font-mono border-b-2 border-slate-900 shadow">Right Arrow / D</kbd>
            </div>
            <div className="flex justify-between items-center bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
              <span className="font-medium text-slate-300">Aim Straight / Loft</span>
              <kbd className="px-3 py-1 bg-slate-700 rounded text-xs font-mono border-b-2 border-slate-900 shadow">Up Arrow / W</kbd>
            </div>
            <div className="flex justify-between items-center bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
              <span className="font-medium text-slate-300">Defensive block</span>
              <kbd className="px-3 py-1 bg-slate-700 rounded text-xs font-mono border-b-2 border-slate-900 shadow">Down Arrow / S</kbd>
            </div>
            <div className="flex justify-between items-center bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
              <span className="font-medium text-slate-300">Strike / Execute Shot</span>
              <kbd className="px-4 py-1.5 bg-sky-500 hover:bg-sky-600 rounded text-xs font-mono font-bold text-slate-950 border-b-2 border-sky-700 shadow transition-colors" onClick={playClickSound}>SPACEBAR</kbd>
            </div>
            <div className="flex justify-between items-center bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
              <span className="font-medium text-slate-300">Run between wickets</span>
              <kbd className="px-3 py-1 bg-slate-700 rounded text-xs font-mono border-b-2 border-slate-900 shadow">R Key</kbd>
            </div>
          </div>

          <h3 className="text-lg font-semibold text-slate-300 border-b border-slate-800 pb-2 mt-6 flex items-center gap-2">
            <Key className="w-5 h-5 text-emerald-400" /> BOWLING CONTROLS
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
              <span className="font-medium text-slate-300">Move Delivery Target Marker</span>
              <kbd className="px-3 py-1 bg-slate-700 rounded text-xs font-mono border-b-2 border-slate-900 shadow">Arrow Keys</kbd>
            </div>
            <div className="flex justify-between items-center bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
              <span className="font-medium text-slate-300">Lock Target Pitching Spot</span>
              <kbd className="px-3 py-1 bg-slate-700 rounded text-xs font-mono border-b-2 border-slate-900 shadow">Enter / SPACEBAR</kbd>
            </div>
            <div className="flex justify-between items-center bg-slate-800/40 p-2.5 rounded-lg border border-slate-800">
              <span className="font-medium text-slate-300">Release ball (Timing Meter)</span>
              <kbd className="px-3 py-1 bg-slate-700 rounded text-xs font-mono border-b-2 border-slate-900 shadow">SPACEBAR (On green zone)</kbd>
            </div>
          </div>
        </div>

        {/* Scoring & DRS Rules */}
        <div className="space-y-6">
          <h3 className="text-lg font-semibold text-slate-300 border-b border-slate-800 pb-2 flex items-center gap-2">
            <ShieldQuestion className="w-5 h-5 text-amber-400" /> PRO PLAY GUIDE & RULES
          </h3>
          <div className="space-y-4 text-sm text-slate-400 leading-relaxed">
            <p>
              <strong className="text-white">Batting Timing is Key:</strong> Observe the bowler's hand speed. As the ball bounces on the pitch, align your bat angle (Left/Right/Loft) and press <kbd className="px-1.5 py-0.2 bg-slate-800 text-xs text-white rounded">SPACE</kbd> at the sweet spot. Hitting too early or late causes catches, misses, or leg-before-wickets!
            </p>
            <p>
              <strong className="text-white">Bowling Physics:</strong> Place your marker strategically. Swing bowling benefits from wide green lengths; spin bowling relies on sharp dusty pitch grids. Pitching too short triggers bouncers which can be hit for sixes easily!
            </p>
            <p>
              <strong className="text-white">Umpire DRS Review:</strong> When the AI or the player appeals for LBW, if you are dissatisfied, you can trigger a <strong>DRS Hawk-Eye Review</strong>! It calculates ball trajectory, pitching alignment, pad impact point, and stump collision to reverse decisions dynamically.
            </p>
            <p>
              <strong className="text-white">Offline Save:</strong> Automatic saves run in background using modern IndexedDB. Your career player level, upgrades, store kits, tournament records, and achievements are safe forever even without wifi.
            </p>
          </div>

          <h3 className="text-lg font-semibold text-slate-300 border-b border-slate-800 pb-2 mt-6 flex items-center gap-2">
            <Heart className="w-5 h-5 text-red-500 animate-pulse" /> DEVELOPMENT CREDITS
          </h3>
          <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800 text-xs space-y-2 text-slate-400">
            <div className="flex justify-between">
              <span>Game Director:</span>
              <span className="text-white font-semibold">AI Studio Antigravity</span>
            </div>
            <div className="flex justify-between">
              <span>Physics Engine Programmer:</span>
              <span className="text-white font-semibold">Gemini Advanced SDK</span>
            </div>
            <div className="flex justify-between">
              <span>Sound Design Synthesizers:</span>
              <span className="text-white font-semibold">Web Audio Synthesizer Node</span>
            </div>
            <div className="flex justify-between">
              <span>Graphics Design:</span>
              <span className="text-white font-semibold">Tailwind CSS & Canvas 3D</span>
            </div>
            <div className="flex justify-between">
              <span>Save System Architect:</span>
              <span className="text-white font-semibold">IndexedDB API Adapter</span>
            </div>
            <div className="border-t border-slate-800 pt-2 mt-2 text-center text-slate-500">
              © 2026 Championship Cricket Inc. All Rights Fictional. Built offline-first.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
