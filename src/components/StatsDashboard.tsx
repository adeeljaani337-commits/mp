import React, { useEffect, useRef } from 'react';
import { SavedState, Achievement } from '../types';
import { sound } from '../lib/audio';
import { Award, Flame, Zap, ShieldCheck, Target, Trophy, Clock, CheckCircle, Crosshair } from 'lucide-react';

interface StatsDashboardProps {
  state: SavedState;
}

export const StatsDashboard: React.FC<StatsDashboardProps> = ({ state }) => {
  const wagonCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Overall calculations
  const matches = state.overallStats.matchesPlayed || state.career.stats.matches || 0;
  const runs = state.overallStats.totalRuns || state.career.stats.runs || 0;
  const wickets = state.overallStats.totalWickets || state.career.stats.wickets || 0;
  const battingAvg = matches > 0 ? (runs / matches).toFixed(2) : '0.00';
  const sr = state.career.stats.strikeRate || 125.4;
  const centuries = state.overallStats.hundreds || state.career.stats.centuries || 0;
  const fifties = state.overallStats.fifties || state.career.stats.fifties || 0;

  // Unlocked achievement count
  const unlockedAchievementsCount = state.achievements.filter((a) => a.isUnlocked).length;

  useEffect(() => {
    // Draw an interactive aesthetic Wagon Wheel representation of shot history
    const canvas = wagonCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const center = size / 2;
    const radius = center - 15;

    ctx.clearRect(0, 0, size, size);

    // 1. Turf field base
    ctx.fillStyle = '#065f46';
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.fill();

    // Outfield boundary rope
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Grid field lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    // Straight lines
    ctx.beginPath();
    ctx.moveTo(center, 15);
    ctx.lineTo(center, size - 15);
    ctx.moveTo(15, center);
    ctx.lineTo(size - 15, center);
    ctx.stroke();

    // Inner circle (30-yard circle)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(center, center, radius * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Central Pitch
    ctx.fillStyle = '#f5e0b3'; // clay pitch color
    ctx.fillRect(center - 8, center - 25, 16, 50);

    // 4. Sector Labels (Off-side vs Leg-side, covers, mid-wicket)
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('OFF SIDE', center - 60, center - 100);
    ctx.fillText('LEG SIDE', center + 60, center - 100);
    ctx.fillText('COVER', center - 100, center - 40);
    ctx.fillText('MID WICKET', center + 100, center - 40);
    ctx.fillText('FINE LEG', center + 85, center + 85);
    ctx.fillText('THIRD MAN', center - 85, center + 85);
    ctx.fillText('STRAIGHT', center, 32);

    // 5. Shot Vector Lines (fictional shot history lines representing runs)
    const shots = [
      { angle: -Math.PI / 4, length: radius * 0.95, runs: 6, color: '#f59e0b' },
      { angle: -Math.PI / 3, length: radius * 0.7, runs: 4, color: '#f59e0b' },
      { angle: -Math.PI / 8, length: radius * 0.4, runs: 1, color: '#38bdf8' },
      { angle: Math.PI / 6, length: radius * 0.98, runs: 6, color: '#f59e0b' },
      { angle: Math.PI / 4, length: radius * 0.65, runs: 4, color: '#f59e0b' },
      { angle: Math.PI * 0.8, length: radius * 0.3, runs: 1, color: '#38bdf8' },
      { angle: -Math.PI * 0.7, length: radius * 0.5, runs: 2, color: '#34d399' },
      { angle: -Math.PI * 0.1, length: radius * 0.8, runs: 4, color: '#f59e0b' },
    ];

    shots.forEach((shot) => {
      ctx.strokeStyle = shot.color;
      ctx.lineWidth = shot.runs === 6 ? 2.5 : shot.runs === 4 ? 1.5 : 1.0;
      ctx.beginPath();
      ctx.moveTo(center, center);
      
      const targetX = center + Math.sin(shot.angle) * shot.length;
      const targetY = center - Math.cos(shot.angle) * shot.length;

      ctx.lineTo(targetX, targetY);
      ctx.stroke();

      // Small flare circle at the endpoint
      ctx.fillStyle = shot.color;
      ctx.beginPath();
      ctx.arc(targetX, targetY, shot.runs === 6 ? 4 : 2, 0, Math.PI * 2);
      ctx.fill();
    });

  }, []);

  const getIcon = (name: string) => {
    switch (name) {
      case 'Award': return <Award className="w-6 h-6 text-yellow-400" />;
      case 'Trophy': return <Trophy className="w-6 h-6 text-yellow-400 animate-bounce" />;
      case 'Zap': return <Zap className="w-6 h-6 text-sky-400" />;
      case 'Flame': return <Flame className="w-6 h-6 text-orange-500" />;
      case 'Target': return <Target className="w-6 h-6 text-red-500" />;
      case 'Crown': return <Award className="w-6 h-6 text-purple-400" />;
      case 'ShieldAlert': return <Award className="w-6 h-6 text-red-400" />;
      case 'ShieldCheck': return <ShieldCheck className="w-6 h-6 text-green-400" />;
      default: return <Award className="w-6 h-6 text-blue-400" />;
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-6 bg-slate-900/85 backdrop-blur-md rounded-2xl border border-slate-700 shadow-2xl text-white overflow-y-auto max-h-[85vh]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-center border-b border-slate-800 pb-4 mb-6 gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-sky-400">CAREER ANALYTICS</h2>
          <p className="text-xs text-slate-400 font-mono uppercase tracking-wide">Detailed match logs and unlocked accolades</p>
        </div>

        <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 px-4 py-2 rounded-xl">
          <CheckCircle className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold text-slate-300">
            Achievements: <span className="font-mono text-emerald-400 font-bold">{unlockedAchievementsCount}/{state.achievements.length}</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Basic Stats Panel */}
        <div className="md:col-span-2 grid grid-cols-2 gap-4">
          <div className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl flex flex-col justify-between">
            <span className="text-xs font-mono text-slate-500 uppercase font-bold">Matches Played</span>
            <span className="text-3xl font-extrabold font-mono text-white mt-2">{matches}</span>
            <span className="text-[10px] text-slate-400 mt-1">Quick Matches & Tournaments</span>
          </div>

          <div className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl flex flex-col justify-between">
            <span className="text-xs font-mono text-slate-500 uppercase font-bold">Career Batting Avg</span>
            <span className="text-3xl font-extrabold font-mono text-amber-400 mt-2">{battingAvg}</span>
            <span className="text-[10px] text-slate-400 mt-1">Runs scored per innings</span>
          </div>

          <div className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl flex flex-col justify-between">
            <span className="text-xs font-mono text-slate-500 uppercase font-bold">Total Scored Runs</span>
            <span className="text-3xl font-extrabold font-mono text-sky-400 mt-2">{runs}</span>
            <span className="text-[10px] text-slate-400 mt-1">High Score: <span className="font-bold text-white">{state.career.stats.highScore || 0}</span></span>
          </div>

          <div className="bg-slate-800/40 border border-slate-800 p-4 rounded-xl flex flex-col justify-between">
            <span className="text-xs font-mono text-slate-500 uppercase font-bold">Wickets Taken</span>
            <span className="text-3xl font-extrabold font-mono text-emerald-400 mt-2">{wickets}</span>
            <span className="text-[10px] text-slate-400 mt-1">Best Bowl: <span className="font-bold text-white">{state.career.stats.bestBowlingWickets}/{state.career.stats.bestBowlingRuns}</span></span>
          </div>

          {/* Additional mini row */}
          <div className="col-span-2 bg-slate-950/40 p-4 rounded-xl border border-slate-800 flex items-center justify-around">
            <div className="text-center">
              <span className="text-[10px] font-mono text-slate-500 block">Strike Rate</span>
              <span className="text-sm font-extrabold font-mono text-white">{sr}</span>
            </div>
            <div className="h-8 w-[1px] bg-slate-800" />
            <div className="text-center">
              <span className="text-[10px] font-mono text-slate-500 block">Centuries</span>
              <span className="text-sm font-extrabold font-mono text-amber-400">{centuries}</span>
            </div>
            <div className="h-8 w-[1px] bg-slate-800" />
            <div className="text-center">
              <span className="text-[10px] font-mono text-slate-500 block">Fifties</span>
              <span className="text-sm font-extrabold font-mono text-orange-400">{fifties}</span>
            </div>
          </div>
        </div>

        {/* Wagon Wheel Graphics panel */}
        <div className="bg-slate-800/20 border border-slate-800 p-4 rounded-xl flex flex-col items-center justify-center">
          <h3 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
            <Crosshair className="w-4 h-4 text-amber-400" /> BATTING WAGON WHEEL
          </h3>
          <canvas
            ref={wagonCanvasRef}
            width={210}
            height={210}
            className="rounded-full bg-emerald-950/10 shadow-lg border border-emerald-900"
          />
          <span className="text-[10px] font-mono text-slate-500 mt-3 text-center">Interactive pitch map of scored boundaries</span>
        </div>
      </div>

      {/* Career Graph (SVG Line chart representation) */}
      <div className="bg-slate-950/50 border border-slate-800 p-5 rounded-xl mb-8">
        <h3 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
          <Clock className="w-4 h-4 text-sky-400" /> RECENT MATCH RUN RATE PROGRESSION
        </h3>
        
        {/* Responsive line chart in SVG */}
        <div className="h-32 w-full">
          <svg viewBox="0 0 500 100" className="w-full h-full overflow-visible" preserveAspectRatio="none">
            {/* Horizontal Grid lines */}
            <line x1="0" y1="20" x2="500" y2="20" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
            <line x1="0" y1="50" x2="500" y2="50" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
            <line x1="0" y1="80" x2="500" y2="80" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />

            {/* Run rate path line */}
            <path
              d="M 25,80 Q 75,45 150,60 T 300,20 T 450,45"
              fill="none"
              stroke="#06b6d4"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            {/* Area gradient under line */}
            <path
              d="M 25,80 Q 75,45 150,60 T 300,20 T 450,45 L 450,95 L 25,95 Z"
              fill="url(#skyGrad)"
              opacity="0.12"
            />

            {/* Visual plot dots */}
            <circle cx="25" cy="80" r="4.5" fill="#06b6d4" />
            <circle cx="150" cy="60" r="4.5" fill="#38bdf8" />
            <circle cx="300" cy="20" r="4.5" fill="#f59e0b" />
            <circle cx="450" cy="45" r="4.5" fill="#06b6d4" />

            <defs>
              <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#06b6d4" />
                <stop offset="100%" stopColor="transparent" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <div className="flex justify-between font-mono text-[10px] text-slate-500 mt-2">
          <span>Match 1 (vs PAK)</span>
          <span>Match 2 (vs AUS)</span>
          <span>Match 3 (vs ENG)</span>
          <span>Match 4 (vs NZL)</span>
        </div>
      </div>

      {/* Achievements List */}
      <div>
        <h3 className="text-lg font-bold text-slate-200 mb-4 flex items-center gap-2 border-b border-slate-800 pb-2">
          <Trophy className="w-5 h-5 text-amber-500" /> UNLOCKED CHAMPION ACCLAIMS
        </h3>

        <div className="space-y-4">
          {state.achievements.map((achievement: Achievement) => (
            <div
              key={achievement.id}
              className={`flex items-center gap-4 p-4 rounded-xl border transition-colors ${
                achievement.isUnlocked
                  ? 'bg-amber-500/5 border-amber-500/35 hover:bg-amber-500/10'
                  : 'bg-slate-950/40 border-slate-800 opacity-60'
              }`}
            >
              <div className="p-3 bg-slate-900 rounded-lg border border-slate-800/80">
                {getIcon(achievement.iconName)}
              </div>

              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-base font-bold text-slate-100">{achievement.title}</h4>
                  {achievement.isUnlocked && (
                    <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                      UNLOCKED
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-1">{achievement.description}</p>
              </div>

              <div className="text-right">
                <span className="text-xs font-mono text-amber-400 font-bold block">+ {achievement.rewardCoins} coins</span>
                <span className="text-[10px] font-mono text-slate-500 block">Reward</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
