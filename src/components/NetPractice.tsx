import React, { useState, useEffect, useRef } from 'react';
import { sound } from '../lib/audio';
import { Play, RotateCcw, Target, Shield, HelpCircle, ArrowLeft } from 'lucide-react';

interface NetPracticeProps {
  onBackToMenu: () => void;
}

export const NetPractice: React.FC<NetPracticeProps> = ({ onBackToMenu }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [bowlerType, setBowlerType] = useState<'Fast' | 'Spin'>('Fast');
  const [pitchSpot, setPitchSpot] = useState<'Short' | 'Good Length' | 'Full Toss'>('Good Length');
  const [aimDirection, setAimDirection] = useState<'Left' | 'Straight' | 'Right'>('Straight');

  const [practiceStats, setPracticeStats] = useState({
    ballsFaced: 0,
    hits: 0,
    misses: 0,
    sixes: 0,
    fours: 0,
    maxDistance: 0,
    lastTiming: 'Ready' as 'Ready' | 'Perfect!' | 'Good' | 'Early' | 'Late' | 'Missed' | 'Bowled!'
  });

  const [isBallInFlight, setIsBallInFlight] = useState(false);

  // Core physics loop refs to maintain canvas states without re-rendering
  const stateRef = useRef({
    ballX: 0,
    ballY: 0,
    ballSize: 3,
    ballZ: 0, // Depth axis (0 at bowler, 100 at batsman)
    ballVelocityZ: 1.5,
    bounceZ: 60, // Depth spot where ball bounces on turf
    isBounced: false,
    timingRingScale: 1.0,
    swingStrength: 0,
    shotExecuted: false,
    commentary: 'Select delivery type and press BOWL!',
    batsmanSwingProgress: 0, // visual swing animation
    scoredDistance: 0,
  });

  useEffect(() => {
    // Canvas animation loop
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frameId: number;
    const width = canvas.width;
    const height = canvas.height;

    // Pitch vertices (Perspective drawing layout)
    const p1 = { x: width * 0.45, y: height * 0.3 };  // Top Bowler crease
    const p2 = { x: width * 0.55, y: height * 0.3 };
    const p3 = { x: width * 0.85, y: height * 0.95 }; // Bottom Batsman crease
    const p4 = { x: width * 0.15, y: height * 0.95 };

    const render = () => {
      // 1. Draw practice nets background
      ctx.fillStyle = '#0f172a'; // Deep charcoal slate space
      ctx.fillRect(0, 0, width, height);

      // Turf
      ctx.fillStyle = '#065f46'; // dark green cage grass
      ctx.beginPath();
      ctx.moveTo(p4.x - 30, height);
      ctx.lineTo(p1.x - 10, p1.y);
      ctx.lineTo(p2.x + 10, p2.y);
      ctx.lineTo(p3.x + 30, height);
      ctx.closePath();
      ctx.fill();

      // Cage vertical support netting lines
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        const offset = i * 25;
        ctx.beginPath();
        ctx.moveTo(p1.x - 10 - offset, p1.y);
        ctx.lineTo(p4.x - 30 - offset * 2.5, height);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(p2.x + 10 + offset, p2.y);
        ctx.lineTo(p3.x + 30 + offset * 2.5, height);
        ctx.stroke();
      }

      // 2. Draw clay pitch strip
      ctx.fillStyle = '#e2c290';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.lineTo(p4.x, p4.y);
      ctx.closePath();
      ctx.fill();

      // Crease lines (Bowler crease)
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p1.x - 5, p1.y + 15);
      ctx.lineTo(p2.x + 5, p2.y + 15);
      ctx.stroke();

      // Batsman crease (popping crease)
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p4.x + 10, p4.y - 15);
      ctx.lineTo(p3.x - 10, p3.y - 15);
      ctx.stroke();

      // Draw Stumps
      // Bowler end stumps
      ctx.fillStyle = '#b45309';
      for (let s = -2; s <= 2; s += 2) {
        ctx.fillRect(width * 0.5 + s - 1, p1.y + 5, 2, 10);
      }
      ctx.fillStyle = '#ef4444'; // Bails
      ctx.fillRect(width * 0.5 - 3, p1.y + 4, 6, 1.5);

      // Batsman end stumps (behind crease)
      ctx.fillStyle = '#b45309';
      const bStumpCenter = width * 0.5;
      const stumpW = 4;
      const stumpH = 35;
      for (let s = -8; s <= 8; s += 8) {
        ctx.fillRect(bStumpCenter + s - stumpW / 2, p3.y - 10, stumpW, stumpH);
      }
      // Glowing Bails
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(bStumpCenter - 11, p3.y - 12, 22, 3);

      // 3. Draw Pitch Target Marker (where the ball will land)
      if (isBallInFlight && !stateRef.current.isBounced) {
        const bouncePercent = stateRef.current.bounceZ / 100;
        // Project onto 3D turf coordinates
        const targetX = width * 0.5 + stateRef.current.swingStrength;
        const targetY = p1.y + (p4.y - p1.y) * bouncePercent;

        ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(targetX, targetY, 12, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(239, 68, 68, 0.15)';
        ctx.beginPath();
        ctx.arc(targetX, targetY, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Update & Draw Cricket Ball
      if (isBallInFlight) {
        const s = stateRef.current;
        s.ballZ += s.ballVelocityZ;

        // Ball bounces on pitch
        if (s.ballZ >= s.bounceZ && !s.isBounced) {
          s.isBounced = true;
          // Apply bounce deceleration / spin change
          sound.playBatHit(0.25); // low volume bounce bounce thud
        }

        // Project ball coordinates from Z depth (0 to 100)
        const zRatio = s.ballZ / 100;
        s.ballX = width * 0.5 + (zRatio * s.swingStrength);
        
        // Parabolic physics altitude curve
        let altY = 0;
        if (!s.isBounced) {
          // Arc up before bouncing
          const bounceRatio = s.ballZ / s.bounceZ;
          altY = Math.sin(bounceRatio * Math.PI) * -35;
        } else {
          // Bounce arc after turf impact
          const postRatio = (s.ballZ - s.bounceZ) / (100 - s.bounceZ);
          altY = Math.sin(postRatio * Math.PI) * -22;
        }

        const baselineY = p1.y + (p4.y - p1.y) * zRatio;
        s.ballY = baselineY + altY;
        s.ballSize = 3 + (zRatio * 10);

        // Draw shadow of the ball
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.arc(s.ballX, baselineY, s.ballSize * 0.8, 0, Math.PI * 2);
        ctx.fill();

        // Draw real leather ball
        const grad = ctx.createRadialGradient(s.ballX - s.ballSize*0.2, s.ballY - s.ballSize*0.2, 0, s.ballX, s.ballY, s.ballSize);
        grad.addColorStop(0, '#ff6b6b');
        grad.addColorStop(1, '#9e1a1a');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(s.ballX, s.ballY, s.ballSize, 0, Math.PI * 2);
        ctx.fill();

        // Check clean bowled failure condition (ball flies past batsman unchecked)
        if (s.ballZ >= 98 && !s.shotExecuted) {
          setIsBallInFlight(false);
          sound.playStumpsHit();
          setPracticeStats((prev) => ({
            ...prev,
            ballsFaced: prev.ballsFaced + 1,
            misses: prev.misses + 1,
            lastTiming: 'Bowled!'
          }));
          s.commentary = 'Clean Bowled! The batsman completely missed the line.';
        }
      }

      // 5. Draw Timing Sweet-Spot Ring over the batting crease when ball is close
      if (isBallInFlight && stateRef.current.ballZ >= 70 && stateRef.current.ballZ <= 95 && !stateRef.current.shotExecuted) {
        const progress = (stateRef.current.ballZ - 70) / 25; // 0 to 1
        // Sweet spot sits around 82-87% Z-depth
        const sizeMultiplier = Math.max(0.1, 1.8 - (progress * 1.5));
        
        ctx.strokeStyle = progress >= 0.5 && progress <= 0.75 ? '#34d399' : '#fb7185';
        ctx.lineWidth = progress >= 0.5 && progress <= 0.75 ? 3.5 : 1.5;
        ctx.beginPath();
        ctx.arc(width * 0.5, p3.y - 25, 25 * sizeMultiplier, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 6. Draw Batsman Silhouette Stance & Bat
      ctx.save();
      const batX = width * 0.5 - 20;
      const batY = p3.y - 20;
      
      // Swing animation
      const s = stateRef.current;
      if (s.batsmanSwingProgress > 0) {
        s.batsmanSwingProgress -= 0.1;
        ctx.translate(width * 0.5, p3.y);
        ctx.rotate(-Math.PI / 4 + (s.batsmanSwingProgress * Math.PI / 2));
        ctx.translate(-width * 0.5, -p3.y);
      }

      // Draw physical bat stick representation
      ctx.strokeStyle = '#ca8a04'; // wooden bat
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(batX, batY);
      ctx.lineTo(batX + 5, batY - 22);
      ctx.stroke();

      // Grip
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(batX + 5, batY - 22);
      ctx.lineTo(batX + 7, batY - 30);
      ctx.stroke();
      ctx.restore();

      // Draw aim guidance line
      if (!isBallInFlight) {
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(width * 0.5, p3.y);
        const aimOffset = aimDirection === 'Left' ? -100 : aimDirection === 'Right' ? 100 : 0;
        ctx.lineTo(width * 0.5 + aimOffset, p1.y + 40);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      frameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [isBallInFlight, aimDirection]);

  // Listener for Bat strike keybind
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleBatSwing();
      } else if (e.key === 'ArrowLeft' || e.key === 'a') {
        setAimDirection('Left');
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        setAimDirection('Right');
      } else if (e.key === 'ArrowUp' || e.key === 'w') {
        setAimDirection('Straight');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isBallInFlight, aimDirection]);

  const startDelivery = () => {
    sound.playClick();
    if (isBallInFlight) return;

    // Set parameters
    const s = stateRef.current;
    s.ballZ = 0;
    s.isBounced = false;
    s.shotExecuted = false;
    s.scoredDistance = 0;

    // Pitch depth setting
    if (pitchSpot === 'Short') {
      s.bounceZ = 45;
      s.ballVelocityZ = bowlerType === 'Fast' ? 2.0 : 1.4;
    } else if (pitchSpot === 'Full Toss') {
      s.bounceZ = 95; // very late bounce
      s.ballVelocityZ = bowlerType === 'Fast' ? 1.8 : 1.2;
    } else {
      s.bounceZ = 68; // Good length
      s.ballVelocityZ = bowlerType === 'Fast' ? 1.6 : 1.1;
    }

    // Left/Right seam movement
    s.swingStrength = bowlerType === 'Fast'
      ? (Math.random() * 50 - 25) // fast swings slightly
      : (Math.random() * 90 - 45); // spin turns heavily

    s.commentary = `Bowler runs up... Releases a sharp ${bowlerType} delivery!`;
    setIsBallInFlight(true);
  };

  const handleBatSwing = () => {
    if (!isBallInFlight) return;
    const s = stateRef.current;
    if (s.shotExecuted) return;

    s.shotExecuted = true;
    s.batsmanSwingProgress = 1.0; // Trigger bat swing visual rotation

    const z = s.ballZ;

    // Check hit quality based on precise ball depth alignment
    let timingRating: typeof practiceStats['lastTiming'] = 'Missed';
    let addedRuns = 0;
    let hitDistance = 0;

    if (z >= 81 && z <= 86) {
      timingRating = 'Perfect!';
      sound.playBatHit(1.0);
      sound.playCrowdCheer('boundary');
      hitDistance = Math.round(90 + Math.random() * 40);
      addedRuns = hitDistance >= 105 ? 6 : 4;
    } else if (z >= 76 && z <= 90) {
      timingRating = 'Good';
      sound.playBatHit(0.7);
      sound.playCrowdCheer('low');
      hitDistance = Math.round(50 + Math.random() * 40);
      addedRuns = hitDistance >= 85 ? 4 : 1;
    } else if (z >= 65 && z < 76) {
      timingRating = 'Early';
      sound.playBatHit(0.3); // edge tick
      hitDistance = Math.round(15 + Math.random() * 25);
      addedRuns = 1;
    } else if (z > 90 && z < 98) {
      timingRating = 'Late';
      sound.playBatHit(0.35);
      hitDistance = Math.round(10 + Math.random() * 20);
      addedRuns = 0; // dot ball
    }

    setIsBallInFlight(false); // Terminate ball flight

    // Compile scoreboard updates
    setPracticeStats((prev) => {
      const hitsInc = timingRating !== 'Missed' ? 1 : 0;
      const missInc = timingRating === 'Missed' ? 1 : 0;
      const six = addedRuns === 6 ? 1 : 0;
      const four = addedRuns === 4 ? 1 : 0;

      return {
        ...prev,
        ballsFaced: prev.ballsFaced + 1,
        hits: prev.hits + hitsInc,
        misses: prev.misses + missInc,
        sixes: prev.sixes + six,
        fours: prev.fours + four,
        maxDistance: Math.max(prev.maxDistance, hitDistance),
        lastTiming: timingRating
      };
    });

    if (timingRating === 'Missed') {
      sound.playStumpsHit();
      s.commentary = 'Missed! The ball crashed into the pads. Heavy appeal for LBW!';
    } else {
      s.scoredDistance = hitDistance;
      s.commentary = `Shot! ${timingRating} connection sends the ball into the deep ${aimDirection} sector. Calculated distance: ${hitDistance} meters! (${addedRuns} Runs scored)`;
    }
  };

  const handleResetNets = () => {
    sound.playClick();
    setPracticeStats({
      ballsFaced: 0,
      hits: 0,
      misses: 0,
      sixes: 0,
      fours: 0,
      maxDistance: 0,
      lastTiming: 'Ready'
    });
    stateRef.current.commentary = 'Select delivery type and press BOWL!';
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-6 bg-slate-900/85 backdrop-blur-md rounded-2xl border border-slate-700 shadow-2xl text-white overflow-y-auto max-h-[85vh]">
      
      {/* Header */}
      <div className="flex justify-between items-center border-b border-slate-800 pb-4 mb-6">
        <div className="flex items-center gap-3">
          <Shield className="w-8 h-8 text-sky-400" />
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight">STADIUM NET PRACTICE</h2>
            <p className="text-xs text-slate-400 font-mono">BAT CONFLICT RADAR - THE PERFECT WAY TO MASTER TIMING</p>
          </div>
        </div>

        <button
          onClick={onBackToMenu}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-semibold border border-slate-700 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Lobby
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Play control settings (Left-side col) */}
        <div className="space-y-6">
          <div className="bg-slate-950/40 p-5 rounded-xl border border-slate-800/80">
            <h3 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-2 mb-4">
              Bowler Configuration
            </h3>

            {/* Bowler type */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Delivery Speed Style</label>
              <div className="grid grid-cols-2 gap-2">
                {['Fast', 'Spin'].map((t) => (
                  <button
                    key={t}
                    onClick={() => { sound.playClick(); setBowlerType(t as any); }}
                    className={`py-2 px-3 rounded-lg text-xs font-bold border transition ${
                      bowlerType === t
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                        : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-white'
                    }`}
                  >
                    {t === 'Fast' ? 'Fast Seam' : 'Off-Spin'}
                  </button>
                ))}
              </div>
            </div>

            {/* Pitching Length */}
            <div className="mb-5">
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Turf Pitching Length</label>
              <div className="grid grid-cols-3 gap-1.5">
                {['Short', 'Good Length', 'Full Toss'].map((spot) => (
                  <button
                    key={spot}
                    onClick={() => { sound.playClick(); setPitchSpot(spot as any); }}
                    className={`py-2 rounded-lg text-[10px] font-bold border transition ${
                      pitchSpot === spot
                        ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                        : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-white'
                    }`}
                  >
                    {spot}
                  </button>
                ))}
              </div>
            </div>

            {/* Release trigger button */}
            <button
              onClick={startDelivery}
              disabled={isBallInFlight}
              className={`w-full py-3.5 bg-sky-600 hover:bg-sky-500 text-slate-950 font-black tracking-widest rounded-xl transition shadow-lg ${
                isBallInFlight ? 'cursor-not-allowed opacity-40' : 'hover:shadow-sky-500/10'
              } text-xs flex items-center justify-center gap-2 uppercase`}
            >
              <Play className="w-4 h-4 fill-slate-950" /> Start Bowler Run-up
            </button>
          </div>

          {/* Quick instructions block */}
          <div className="p-4 bg-slate-800/20 border border-slate-800 rounded-xl text-xs space-y-2 text-slate-400">
            <h4 className="font-bold text-slate-300 flex items-center gap-1.5 uppercase">
              <HelpCircle className="w-4 h-4" /> Practice instructions
            </h4>
            <p>1. Align your shot direction using the <kbd className="px-1 py-0.5 bg-slate-900 rounded border">Left</kbd> and <kbd className="px-1 py-0.5 bg-slate-900 rounded border">Right</kbd> arrow keys.</p>
            <p>2. Watch the sweet spot indicator. Tap <kbd className="px-1.5 py-0.5 bg-sky-500 text-slate-950 rounded font-bold">SPACEBAR</kbd> to execute your swing precisely when the ball overlaps the green ring.</p>
          </div>
        </div>

        {/* 3D Net Pitch Canvas Arena (Center Column - 2 wide) */}
        <div className="lg:col-span-2 flex flex-col justify-between">
          <div className="relative border border-slate-800 rounded-xl overflow-hidden bg-slate-950 shadow-inner group">
            {/* Overlay indicators */}
            <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
              <span className="text-[10px] bg-slate-900/80 backdrop-blur border border-slate-800 px-3 py-1 rounded-full font-mono text-slate-300">
                Aiming: <span className="font-bold text-sky-400 uppercase">{aimDirection}</span>
              </span>
            </div>

            <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
              <span className={`text-xs font-mono font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
                practiceStats.lastTiming === 'Perfect!'
                  ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 animate-bounce'
                  : practiceStats.lastTiming === 'Good'
                  ? 'bg-teal-500/10 border border-teal-500/30 text-teal-400'
                  : practiceStats.lastTiming === 'Ready'
                  ? 'bg-slate-900 border border-slate-800 text-slate-500'
                  : 'bg-red-500/10 border border-red-500/30 text-red-400'
              }`}>
                {practiceStats.lastTiming}
              </span>
            </div>

            <canvas
              ref={canvasRef}
              width={540}
              height={380}
              className="w-full h-auto block"
            />

            {/* Commentary Banner overlay inside canvas */}
            <div className="absolute bottom-0 inset-x-0 p-3 bg-slate-950/90 backdrop-blur border-t border-slate-800 text-xs text-center font-mono text-sky-300">
              {stateRef.current.commentary}
            </div>
          </div>

          {/* Practice stats overview */}
          <div className="grid grid-cols-5 gap-3 mt-4 text-center">
            <div className="bg-slate-850/40 border border-slate-800 p-2 rounded-lg">
              <span className="text-[10px] font-mono text-slate-500 block">Balls Faced</span>
              <span className="text-lg font-bold font-mono text-slate-200">{practiceStats.ballsFaced}</span>
            </div>
            <div className="bg-slate-850/40 border border-slate-800 p-2 rounded-lg">
              <span className="text-[10px] font-mono text-slate-500 block">Hit Rate</span>
              <span className="text-lg font-bold font-mono text-emerald-400">
                {practiceStats.ballsFaced > 0 ? `${Math.round((practiceStats.hits / practiceStats.ballsFaced) * 100)}%` : '0%'}
              </span>
            </div>
            <div className="bg-slate-850/40 border border-slate-800 p-2 rounded-lg">
              <span className="text-[10px] font-mono text-slate-500 block">Fours Hit</span>
              <span className="text-lg font-bold font-mono text-amber-400">{practiceStats.fours}</span>
            </div>
            <div className="bg-slate-850/40 border border-slate-800 p-2 rounded-lg">
              <span className="text-[10px] font-mono text-slate-500 block">Sixes Hit</span>
              <span className="text-lg font-bold font-mono text-sky-400">{practiceStats.sixes}</span>
            </div>
            <div className="bg-slate-850/40 border border-slate-800 p-2 rounded-lg flex flex-col justify-between items-center relative group">
              <span className="text-[10px] font-mono text-slate-500 block">Max Dist</span>
              <span className="text-sm font-black font-mono text-amber-500">{practiceStats.maxDistance}m</span>
              <button
                onClick={handleResetNets}
                className="absolute inset-0 bg-slate-900 border border-slate-700 text-slate-400 hover:text-white rounded-lg text-[10px] font-bold opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Clear
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
