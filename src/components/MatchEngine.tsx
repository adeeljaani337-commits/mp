import React, { useState, useEffect, useRef } from 'react';
import { SavedState, CricketTeam, MatchSettings, Scorecard, PlayerStats, BowlingStats, Achievement } from '../types';
import { INTERNATIONAL_TEAMS, FRANCHISE_TEAMS, generateTeamSquad, INITIAL_ACHIEVEMENTS } from '../lib/db';
import { sound } from '../lib/audio';
import { Play, Shield, Coins, Award, Trophy, ArrowRight, RotateCcw, AlertTriangle, FastForward, Tv, Video } from 'lucide-react';

interface MatchEngineProps {
  opponentTeamId: string;
  settings: MatchSettings;
  state: SavedState;
  onUpdateState: (newState: SavedState) => void;
  onExitMatch: () => void;
}

export const MatchEngine: React.FC<MatchEngineProps> = ({
  opponentTeamId,
  settings,
  state,
  onUpdateState,
  onExitMatch
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // 1. GAME PHASE STATE
  const [phase, setPhase] = useState<'toss' | 'play' | 'drs' | 'replay' | 'end'>('toss');
  const [tossChoice, setTossChoice] = useState<'heads' | 'tails' | null>(null);
  const [tossWinner, setTossWinner] = useState<string | null>(null);
  const [userIsBatting, setUserIsBatting] = useState(true);
  const [targetScore, setTargetScore] = useState<number | null>(null);

  // Teams
  const userTeam = INTERNATIONAL_TEAMS.find(t => t.id === 'ind') || INTERNATIONAL_TEAMS[0]; // defaults to India for player team
  const opponentTeam = INTERNATIONAL_TEAMS.concat(FRANCHISE_TEAMS).find(t => t.id === opponentTeamId) || INTERNATIONAL_TEAMS[1];
  const oppSquad = generateTeamSquad(opponentTeam.name);

  // 2. SCORECARD TRACKING STATE
  const [scorecard, setScorecard] = useState<Scorecard>({
    battingTeamId: userTeam.id,
    bowlingTeamId: opponentTeam.id,
    runs: 0,
    wickets: 0,
    balls: 0,
    maxBalls: settings.overs * 6,
    batsmen: [
      { name: state.career.name, runs: 0, balls: 0, fours: 0, sixes: 0, strikeRate: 0, isOut: false },
      { name: oppSquad[0]?.name || 'Opponent Opener', runs: 0, balls: 0, fours: 0, sixes: 0, strikeRate: 0, isOut: false }
    ],
    bowlers: [
      { name: oppSquad[8]?.name || 'Opponent Bowler', overs: 0, balls: 0, maidens: 0, runs: 0, wickets: 0, economy: 0 }
    ],
    oversHistory: [],
    extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 }
  });

  // Current over balls tracking
  const [currentOverBalls, setCurrentOverBalls] = useState<{ runs: number; isWicket: boolean; desc: string }[]>([]);
  const [commentaryLog, setCommentaryLog] = useState<string[]>(['Match setup completed. Welcome to the Championship Arena!']);

  // DRS States
  const [drsDetails, setDrsDetails] = useState({
    pitching: 'In Line' as 'In Line' | 'Outside Off' | 'Outside Leg',
    impact: 'In Line' as 'In Line' | 'Outside',
    wickets: 'Hitting' as 'Hitting' | 'Missing' | 'Umpire Call',
    originalDecision: 'Out (LBW)',
    reversed: false
  });

  // Bowling turn states
  const [bowlerPower, setBowlerPower] = useState(0);
  const [bowlerPowerDir, setBowlerPowerDir] = useState(1);
  const [bowlPosition, setBowlPosition] = useState({ x: 0, y: 0 }); // Offset coordinates on pitch
  const [aimingShot, setAimingShot] = useState<'Left' | 'Straight' | 'Right'>('Straight');

  // Interactive Running between wickets states
  const [isRunning, setIsRunning] = useState(false);
  const [batsmanRunPos, setBatsmanRunPos] = useState(0.0); // 0.0 (crease A) to 1.0 (crease B)
  const [runsScoredThisBall, setRunsScoredThisBall] = useState(0);

  // 3. PHYSICAL ANIMATION REFS (to keep canvas high-fps without constant react state triggers)
  const physicsRef = useRef({
    ballX: 0,
    ballY: 0,
    ballZ: 0,
    ballSize: 3,
    ballVelocityZ: 1.5,
    bounceZ: 65,
    isBounced: false,
    swingStrength: 0,
    ballInFlight: false,
    batSwingProgress: 0,
    fielderRunPos: 0,
    fielderX: 0,
    fielderY: 0,
    throwProgress: 0,
    isReplayMode: false,
    replayTicks: 0,
    drsTicks: 0,
    stumpShattered: false,
    wagonWheelShots: [] as { angle: number; runs: number }[],
    gameFinished: false,
  });

  useEffect(() => {
    // Canvas Game loop
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const width = canvas.width;
    const height = canvas.height;

    // Projection points
    const p1 = { x: width * 0.45, y: height * 0.35 };
    const p2 = { x: width * 0.55, y: height * 0.35 };
    const p3 = { x: width * 0.85, y: height * 0.95 };
    const p4 = { x: width * 0.15, y: height * 0.95 };

    const loop = () => {
      // Clear Canvas
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, width, height);

      // Turf
      ctx.fillStyle = '#15803d'; // Rich match turf
      ctx.beginPath();
      ctx.moveTo(0, height * 0.35);
      ctx.lineTo(width, height * 0.35);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Draw stands outline
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(width, 0);
      ctx.lineTo(width, height * 0.35);
      ctx.lineTo(0, height * 0.35);
      ctx.closePath();
      ctx.fill();

      // Sweep lighting / floodlights reflection
      const lit = ctx.createLinearGradient(0, height * 0.35, 0, height);
      lit.addColorStop(0, 'rgba(14, 165, 233, 0.05)');
      lit.addColorStop(0.5, 'rgba(14, 165, 233, 0.12)');
      lit.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lit;
      ctx.fillRect(0, height * 0.35, width, height - height * 0.35);

      // Draw Crowd / seats shadow
      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.font = '8px monospace';
      for (let cy = 10; cy < height * 0.32; cy += 12) {
        for (let cx = 10; cx < width; cx += 16) {
          ctx.fillText('●', cx + (cy % 24), cy);
        }
      }

      // 2. Clay pitch strip
      ctx.fillStyle = '#eab308'; // dusty flat wicket
      if (settings.pitchCondition === 'Green') ctx.fillStyle = '#859c27';
      if (settings.pitchCondition === 'Wet') ctx.fillStyle = '#5f4a21';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.lineTo(p4.x, p4.y);
      ctx.closePath();
      ctx.fill();

      // Crease lines
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p1.x - 3, p1.y + 10);
      ctx.lineTo(p2.x + 3, p2.y + 10);
      ctx.stroke();

      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p4.x + 5, p4.y - 12);
      ctx.lineTo(p3.x - 5, p3.y - 12);
      ctx.stroke();

      // 3. Stumps
      const center = width * 0.5;
      ctx.fillStyle = '#b45309';
      // Bowler end stumps
      ctx.fillRect(center - 1, p1.y + 2, 2, 8);
      ctx.fillRect(center - 4, p1.y + 2, 2, 8);
      ctx.fillRect(center + 2, p1.y + 2, 2, 8);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(center - 5, p1.y + 1, 10, 1);

      // Batsman end stumps
      ctx.fillStyle = physicsRef.current.stumpShattered ? '#ef4444' : '#b45309';
      const stumpW = 4;
      const stumpH = 34;
      
      if (!physicsRef.current.stumpShattered) {
        for (let s = -8; s <= 8; s += 8) {
          ctx.fillRect(center + s - stumpW / 2, p3.y - 15, stumpW, stumpH);
        }
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(center - 11, p3.y - 17, 22, 3);
      } else {
        // Draw shattered flying stumps representation!
        ctx.save();
        ctx.translate(center, p3.y);
        ctx.rotate(0.3);
        ctx.fillRect(-8, -25, stumpW, stumpH);
        ctx.restore();

        ctx.save();
        ctx.translate(center + 8, p3.y);
        ctx.rotate(-0.4);
        ctx.fillRect(4, -18, stumpW, stumpH);
        ctx.restore();
      }

      // 4. Draw Ball & Shadow in flight
      const p = physicsRef.current;
      if (p.ballInFlight) {
        p.ballZ += p.ballVelocityZ;
        if (p.ballZ >= p.bounceZ && !p.isBounced) {
          p.isBounced = true;
          sound.playBatHit(0.25);
        }

        const ratio = p.ballZ / 100;
        p.ballX = center + (ratio * p.swingStrength);

        let altY = 0;
        if (!p.isBounced) {
          altY = Math.sin((p.ballZ / p.bounceZ) * Math.PI) * -35;
        } else {
          const pr = (p.ballZ - p.bounceZ) / (100 - p.bounceZ);
          altY = Math.sin(pr * Math.PI) * -24;
        }

        const bY = p1.y + (p4.y - p1.y) * ratio;
        p.ballY = bY + altY;
        p.ballSize = 2 + (ratio * 12);

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.arc(p.ballX, bY, p.ballSize * 0.8, 0, Math.PI * 2);
        ctx.fill();

        // Real Ball
        const grad = ctx.createRadialGradient(p.ballX - p.ballSize*0.2, p.ballY - p.ballSize*0.2, 0, p.ballX, p.ballY, p.ballSize);
        grad.addColorStop(0, '#f87171');
        grad.addColorStop(1, '#991b1b');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.ballX, p.ballY, p.ballSize, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Running between wickets animation visual
      if (isRunning) {
        setBatsmanRunPos((prev) => {
          let next = prev + 0.015;
          if (next >= 1.0) {
            next = 0.0;
            setRunsScoredThisBall((r) => r + 1);
            sound.playWhistle();
          }
          return next;
        });

        // Draw running runner batsman
        const runX = p4.x + (p3.x - p4.x) * batsmanRunPos;
        const runY = p4.y - 10;
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(runX, runY, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 8px sans-serif';
        ctx.fillText('RUN', runX - 7, runY - 12);
      }

      // 6. DRS Hawk-Eye Mode rendering overlay
      if (phase === 'drs') {
        p.drsTicks++;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(0, 0, width, height);

        // Hawk eye camera angle looking straight down pitch
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(width * 0.5, height);
        ctx.lineTo(width * 0.5, p1.y);
        ctx.stroke();

        // Draw full trajectory ball path predictions as glowing dots
        for (let i = 0; i < 100; i += 4) {
          const ratio = i / 100;
          const trX = center + (ratio * drsDetails.reversed ? -20 : 15);
          const trY = p1.y + (p4.y - p1.y) * ratio;
          ctx.fillStyle = i > 75 ? '#ef4444' : '#38bdf8';
          ctx.beginPath();
          ctx.arc(trX, trY - Math.sin(ratio * Math.PI) * 15, 3, 0, Math.PI * 2);
          ctx.fill();
        }

        // DRS Assessment text card
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(20, 20, 160, 110);
        ctx.strokeStyle = '#38bdf8';
        ctx.strokeRect(20, 20, 160, 110);

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 11px font-mono';
        ctx.fillText('HAWK-EYE DRS SENSORS', 30, 36);

        ctx.fillStyle = '#ffffff';
        ctx.font = '9px monospace';
        ctx.fillText(`PITCHING: ${drsDetails.pitching}`, 30, 56);
        ctx.fillText(`IMPACT  : ${drsDetails.impact}`, 30, 72);
        ctx.fillText(`WICKETS : ${drsDetails.wickets}`, 30, 88);

        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 10px monospace';
        ctx.fillText('DECISION: OVERTURNED!', 30, 112);

        if (p.drsTicks > 120) {
          setPhase('play');
          p.drsTicks = 0;
        }
      }

      animId = requestAnimationFrame(loop);
    };

    loop();

    return () => cancelAnimationFrame(animId);
  }, [phase, isRunning, batsmanRunPos]);

  // Toss mechanics
  const handleTossAction = (choice: 'heads' | 'tails') => {
    sound.playClick();
    setTossChoice(choice);
    const result = Math.random() > 0.5 ? 'heads' : 'tails';
    const isUserWinner = result === choice;

    if (isUserWinner) {
      setTossWinner('user');
      setUserIsBatting(true);
      setCommentaryLog((prev) => [...prev, 'You won the toss and elected to BAT first under ideal conditions!']);
    } else {
      setTossWinner('opponent');
      setUserIsBatting(false);
      setCommentaryLog((prev) => [...prev, `${opponentTeam.name} won the toss and elected to BAT first.`]);
    }
    sound.playCrowdCheer('low');
  };

  const handleStartPlay = () => {
    sound.playWhistle();
    sound.startStadiumAmbience();
    setPhase('play');
  };

  // Batting Turn stroke trigger
  const handleSwingBat = () => {
    if (phase !== 'play' || !userIsBatting || physicsRef.current.ballInFlight) return;
    sound.playClick();

    // Launch Ball
    const p = physicsRef.current;
    p.ballZ = 0;
    p.isBounced = false;
    p.stumpShattered = false;
    p.ballInFlight = true;
    p.ballVelocityZ = 1.4;
    p.swingStrength = Math.random() * 60 - 30;
    setIsRunning(false);
    setRunsScoredThisBall(0);

    // AI Bowling Delivery Commentary
    setCommentaryLog((prev) => [...prev, `${scorecard.bowlers[0].name} runs up and delivers ball #${scorecard.balls + 1}...`]);

    // Keyboard Space swing handler is active in flight
    setTimeout(() => {
      // Evaluate hit automatically if batsman does not trigger SPACE to simulate timing window
      if (p.ballInFlight) {
        handleHitStrike();
      }
    }, 1800);
  };

  const handleHitStrike = () => {
    const p = physicsRef.current;
    if (!p.ballInFlight) return;

    p.ballInFlight = false;
    const z = p.ballZ;

    let r = 0;
    let isWicket = false;
    let timingMsg = 'Missed';

    // Bat sweet spot timings
    if (z >= 78 && z <= 85) {
      timingMsg = 'Perfect Timing!';
      r = Math.random() > 0.4 ? 6 : 4;
      sound.playBatHit(1.0);
      sound.playCrowdCheer('boundary');
    } else if (z >= 70 && z <= 90) {
      timingMsg = 'Good Stroke';
      r = Math.random() > 0.5 ? 4 : 2;
      sound.playBatHit(0.7);
      sound.playCrowdCheer('low');
    } else if (z >= 91 && z <= 96) {
      timingMsg = 'Too Late';
      r = 1;
      sound.playBatHit(0.3);
    } else if (z >= 60 && z < 70) {
      timingMsg = 'Too Early';
      r = 0;
      sound.playBatHit(0.2);
    } else {
      // Clean bowled!
      timingMsg = 'Missed completely!';
      isWicket = true;
      p.stumpShattered = true;
      sound.playStumpsHit();
      sound.playCrowdCheer('wicket');
    }

    if (r === 6) {
      // Check sixer achievement
      let updatedAchievements = [...state.achievements];
      const achieve = updatedAchievements.find(a => a.id === 'sixer');
      if (achieve && !achieve.isUnlocked) {
        achieve.isUnlocked = true;
        achieve.unlockedAt = new Date().toISOString();
        state.career.coins += achieve.rewardCoins;
      }
    }

    applyRunsAndBalls(r, isWicket, `${timingMsg}! ${r} runs scored.`);
  };

  const applyRunsAndBalls = (runsEarned: number, isWicket: boolean, desc: string) => {
    const nextBalls = scorecard.balls + 1;
    let nextRuns = scorecard.runs + runsEarned;
    let nextWickets = scorecard.wickets + (isWicket ? 1 : 0);

    const updatedBalls = [...currentOverBalls, { runs: runsEarned, isWicket, desc }];
    setCurrentOverBalls(updatedBalls);
    setCommentaryLog((prev) => [...prev, desc]);

    // Handle batsmen individual scoring updates
    const updatedBatsmen = scorecard.batsmen.map((b, idx) => {
      if (idx === 0) {
        const nr = b.runs + runsEarned;
        const nb = b.balls + 1;
        return {
          ...b,
          runs: nr,
          balls: nb,
          fours: b.fours + (runsEarned === 4 ? 1 : 0),
          sixes: b.sixes + (runsEarned === 6 ? 1 : 0),
          strikeRate: Math.round((nr / nb) * 100)
        };
      }
      return b;
    });

    setScorecard((prev) => ({
      ...prev,
      runs: nextRuns,
      wickets: nextWickets,
      balls: nextBalls,
      batsmen: updatedBatsmen
    }));

    // Trigger Innings End or Target check
    if (nextWickets >= 10 || nextBalls >= scorecard.maxBalls) {
      handleMatchFinish(nextRuns, nextWickets);
    }
  };

  const handleMatchFinish = (finalRuns: number, finalWickets: number) => {
    physicsRef.current.gameFinished = true;
    sound.stopStadiumAmbience();
    sound.playWhistle();
    setPhase('end');

    // Save statistics & award coins
    const coinsWon = finalRuns + 50; // simple reward scaling
    const updatedCareer = {
      ...state.career,
      coins: state.career.coins + coinsWon,
      xp: state.career.xp + 150
    };

    updatedCareer.stats.matches += 1;
    updatedCareer.stats.runs += finalRuns;
    if (finalRuns > updatedCareer.stats.highScore) {
      updatedCareer.stats.highScore = finalRuns;
    }

    let updatedAchievements = [...state.achievements];
    // First match achievement check
    const fm = updatedAchievements.find(a => a.id === 'first_match');
    if (fm && !fm.isUnlocked) {
      fm.isUnlocked = true;
      fm.unlockedAt = new Date().toISOString();
      updatedCareer.coins += fm.rewardCoins;
    }

    onUpdateState({
      ...state,
      career: updatedCareer,
      achievements: updatedAchievements,
      overallStats: {
        ...state.overallStats,
        matchesPlayed: state.overallStats.matchesPlayed + 1,
        matchesWon: state.overallStats.matchesWon + 1,
        totalRuns: state.overallStats.totalRuns + finalRuns
      }
    });
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-6 bg-slate-900/85 backdrop-blur-md rounded-2xl border border-slate-700 shadow-2xl text-white flex flex-col justify-between max-h-[88vh]">
      
      {phase === 'toss' ? (
        /* Coin Toss screen */
        <div className="text-center py-12 space-y-6 max-w-md mx-auto">
          <Trophy className="w-16 h-16 text-amber-400 mx-auto animate-bounce" />
          <h2 className="text-3xl font-black tracking-tight">STADIUM COIN TOSS</h2>
          <p className="text-sm text-slate-400">Choose your side to determine who takes the pitch first in this overs campaign.</p>

          {!tossChoice ? (
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => handleTossAction('heads')}
                className="py-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl font-bold transition shadow-lg text-amber-300"
              >
                HEADS
              </button>
              <button
                onClick={() => handleTossAction('tails')}
                className="py-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl font-bold transition shadow-lg text-amber-300"
              >
                TAILS
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm font-semibold text-slate-300 uppercase">
                {tossWinner === 'user' ? '🎉 You won the Toss!' : `${opponentTeam.name} won the Toss.`}
              </p>
              <button
                onClick={handleStartPlay}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black tracking-wider rounded-xl transition uppercase text-xs"
              >
                Step Into Stadium Crease
              </button>
            </div>
          )}
        </div>
      ) : phase === 'end' ? (
        /* Post Match End Screen */
        <div className="text-center py-10 space-y-6 max-w-md mx-auto">
          <Trophy className="w-20 h-20 text-yellow-400 mx-auto animate-bounce" />
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-amber-400">CHAMPIONSHIP COMPLETE!</h2>
            <p className="text-xs text-slate-500 font-mono mt-1">OFFLINE TOURNAMENT STANDINGS RECORDED</p>
          </div>

          <div className="bg-slate-950/60 p-5 rounded-xl border border-slate-800 text-sm space-y-3">
            <div className="flex justify-between border-b border-slate-850 pb-1.5">
              <span className="text-slate-500">Your Scored runs</span>
              <span className="font-mono font-bold text-slate-200">{scorecard.runs} Runs</span>
            </div>
            <div className="flex justify-between border-b border-slate-850 pb-1.5">
              <span className="text-slate-500">Wickets lost</span>
              <span className="font-mono font-bold text-red-400">{scorecard.wickets} Wickets</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Coins Rewarded</span>
              <span className="font-mono font-bold text-emerald-400 flex items-center gap-1">
                <Coins className="w-4 h-4 fill-amber-500" /> +{scorecard.runs + 50} coins
              </span>
            </div>
          </div>

          <button
            onClick={onExitMatch}
            className="w-full py-3 bg-sky-600 hover:bg-sky-500 text-slate-950 font-black tracking-widest rounded-xl transition uppercase text-xs"
          >
            Return to Clubhouse
          </button>
        </div>
      ) : (
        /* Play Screen layout */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 overflow-hidden flex-1">
          
          {/* Main 3D Pitch Canvas (Left/Center 2 cols) */}
          <div className="lg:col-span-2 flex flex-col justify-between">
            <div className="relative border border-slate-800 rounded-xl overflow-hidden bg-slate-950 shadow-inner">
              <canvas
                ref={canvasRef}
                width={560}
                height={350}
                className="w-full h-auto block"
              />

              {/* Aiming shot UI overlay indicator */}
              <div className="absolute top-4 left-4 z-10 bg-slate-900/80 backdrop-blur border border-slate-800 px-3 py-1.5 rounded-full font-mono text-[10px] text-slate-300">
                Aim Shot: <span className="font-bold text-sky-400 uppercase">{aimingShot}</span>
              </div>

              {/* Running trigger controls */}
              <div className="absolute bottom-4 left-4 z-10 flex gap-2">
                <button
                  onClick={() => setIsRunning(!isRunning)}
                  className={`px-4 py-2 rounded-xl font-bold font-mono text-xs transition uppercase ${
                    isRunning ? 'bg-red-600 hover:bg-red-500 text-white' : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                  }`}
                >
                  {isRunning ? '🛑 Stop Running' : '🏃 Run Between Wickets'}
                </button>
                {runsScoredThisBall > 0 && (
                  <span className="px-3 py-2 bg-slate-900/90 border border-slate-800 font-mono text-xs font-bold text-amber-300 rounded-xl">
                    Runs taken: {runsScoredThisBall}
                  </span>
                )}
              </div>

              {/* Pitch Strike overlay instruction */}
              {userIsBatting && !physicsRef.current.ballInFlight && (
                <div className="absolute inset-0 bg-slate-950/20 flex items-center justify-center">
                  <button
                    onClick={handleSwingBat}
                    className="px-6 py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black tracking-widest rounded-xl transition text-xs uppercase shadow-lg shadow-amber-500/10"
                  >
                    🚀 Trigger Delivery
                  </button>
                </div>
              )}
            </div>

            {/* Over balls detail progression map */}
            <div className="mt-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-none flex-1">
                {currentOverBalls.map((ball, idx) => (
                  <span
                    key={idx}
                    className={`w-7 h-7 rounded-full flex items-center justify-center font-mono text-[10px] font-bold border shrink-0 ${
                      ball.isWicket
                        ? 'bg-red-500/15 border-red-500 text-red-400'
                        : ball.runs === 6
                        ? 'bg-sky-500/15 border-sky-500 text-sky-400'
                        : ball.runs === 4
                        ? 'bg-amber-500/15 border-amber-500 text-amber-400'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    {ball.isWicket ? 'W' : ball.runs}
                  </span>
                ))}
              </div>

              <div className="text-right text-xs font-mono text-slate-400 font-semibold uppercase">
                Overs: <span className="text-white font-bold">{Math.floor(scorecard.balls / 6)}.{scorecard.balls % 6}</span> / {settings.overs}.0
              </div>
            </div>
          </div>

          {/* TV Scoreboard sidebar & Live scrolling Commentary (Right col) */}
          <div className="bg-slate-950/50 border border-slate-800 p-5 rounded-xl flex flex-col justify-between h-full">
            <div>
              {/* Squad banner board */}
              <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-4">
                <span className="text-[10px] font-mono text-slate-500 font-bold uppercase tracking-widest flex items-center gap-1">
                  <Tv className="w-3.5 h-3.5 text-sky-400" /> LIVE TELECAST BROADCAST
                </span>
                <span className="text-xs bg-red-600 px-2 py-0.5 rounded text-[9px] font-black tracking-wider animate-pulse uppercase">
                  LIVE
                </span>
              </div>

              {/* Dynamic scorecard digits */}
              <div className="flex justify-between items-baseline mb-4">
                <div>
                  <h3 className="text-3xl font-black tracking-tight text-white font-mono">
                    {scorecard.runs} <span className="text-slate-500">/</span> <span className="text-red-400">{scorecard.wickets}</span>
                  </h3>
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">Target: {targetScore || 'Batting 1st'}</p>
                </div>

                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-sky-400">RR: {scorecard.balls > 0 ? ((scorecard.runs / scorecard.balls) * 6).toFixed(2) : '0.00'}</span>
                </div>
              </div>

              {/* Batsmen tracking table card */}
              <div className="space-y-2 mb-6 text-xs bg-slate-900/60 p-3 rounded-lg border border-slate-850">
                <div className="flex justify-between border-b border-slate-850 pb-1 text-slate-500 font-mono text-[10px]">
                  <span>Batsman</span>
                  <span className="font-mono">R (B)</span>
                </div>
                {scorecard.batsmen.map((b, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span className={`font-semibold ${idx === 0 ? 'text-amber-300' : 'text-slate-400'}`}>{b.name}</span>
                    <span className="font-mono font-bold text-slate-200">{b.runs} ({b.balls})</span>
                  </div>
                ))}
              </div>
            </div>

            {/* LIVE Commentary scroll terminal */}
            <div className="flex-1 flex flex-col justify-end">
              <h4 className="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-widest mb-2">Live Commentary</h4>
              <div className="h-28 overflow-y-auto border border-slate-850 bg-slate-900/40 rounded-lg p-3 text-[11px] font-mono text-slate-400 space-y-2 scrollbar-thin">
                {commentaryLog.map((log, idx) => (
                  <p key={idx} className="border-l-2 border-sky-500/40 pl-2 py-0.5 leading-relaxed">
                    {log}
                  </p>
                ))}
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
};
