import React, { useState } from 'react';
import { SavedState, PlayerCareer, CricketTeam } from '../types';
import { INTERNATIONAL_TEAMS, FRANCHISE_TEAMS } from '../lib/db';
import { sound } from '../lib/audio';
import { ShieldAlert, Award, Star, Settings, Shield, Zap, TrendingUp, Sparkles, UserCheck } from 'lucide-react';

interface CareerModeProps {
  state: SavedState;
  onUpdateState: (newState: SavedState) => void;
  onStartCareerMatch: (opponentTeamId: string) => void;
}

export const CareerMode: React.FC<CareerModeProps> = ({ state, onUpdateState, onStartCareerMatch }) => {
  const [isEditing, setIsEditing] = useState(state.career.name === 'Young Prodigy');
  const [editName, setEditName] = useState(state.career.name);
  const [editNationality, setEditNationality] = useState(state.career.nationality);
  const [editBatting, setEditBatting] = useState(state.career.battingStyle);
  const [editBowling, setEditBowling] = useState(state.career.bowlingStyle);
  const [editJersey, setEditJersey] = useState(state.career.jerseyNumber);
  const [errorMessage, setErrorMessage] = useState('');

  const career = state.career;

  const handleSaveProfile = () => {
    sound.playClick();
    if (!editName.trim()) {
      setErrorMessage("Player name cannot be empty!");
      return;
    }
    setErrorMessage('');
    
    const updatedCareer: PlayerCareer = {
      ...career,
      name: editName,
      nationality: editNationality,
      battingStyle: editBatting,
      bowlingStyle: editBowling,
      jerseyNumber: editJersey,
    };

    onUpdateState({
      ...state,
      career: updatedCareer
    });
    setIsEditing(false);
  };

  // Skill Upgrades
  const upgradeCost = (currentVal: number) => {
    return Math.floor(50 + (currentVal - 40) * 12);
  };

  const handleUpgradeSkill = (skillKey: keyof PlayerCareer['skills']) => {
    sound.playClick();
    const currentVal = career.skills[skillKey];
    if (currentVal >= 99) {
      alert("This attribute is already at its peak level!");
      return;
    }

    const cost = upgradeCost(currentVal);
    if (career.coins < cost) {
      alert("Not enough coins! Win more tournaments and matches to earn rewards.");
      return;
    }

    const updatedCoins = career.coins - cost;
    const updatedSkills = { ...career.skills, [skillKey]: currentVal + 4 };
    
    // Recalculate average rating
    const avgRating = Math.round(
      (updatedSkills.battingPower +
        updatedSkills.battingTiming +
        updatedSkills.bowlingPace +
        updatedSkills.bowlingSpin +
        updatedSkills.fieldingSpeed) / 5
    );

    const updatedCareer: PlayerCareer = {
      ...career,
      coins: updatedCoins,
      skills: updatedSkills,
      rating: avgRating
    };

    onUpdateState({
      ...state,
      career: updatedCareer
    });
  };

  // Determine special abilities unlock status
  const specialAbilities = [
    { id: 'loft', name: 'Power Loft Shot', desc: 'Allows massive lofts off slow-paced spinners.', req: 'Bat Power >= 75', active: career.skills.battingPower >= 75 },
    { id: 'doosra', name: 'Mystic Doosra', desc: 'Unlocks a special turning delivery for Spin bowler types.', req: 'Bowling Spin >= 70', active: career.skills.bowlingSpin >= 70 },
    { id: 'swing', name: 'Reverse Swing', desc: 'Allows massive late seam movement on fast bouncers.', req: 'Bowling Pace >= 75', active: career.skills.bowlingPace >= 75 },
    { id: 'anchor', name: 'Anchor Strike', desc: 'Vastly increases bat timing zone when chasing high targets.', req: 'Bat Timing >= 75', active: career.skills.battingTiming >= 75 }
  ];

  // Pick a random opponent team for the Career Match
  const handleLaunchCareerMatch = () => {
    sound.playWhistle();
    // Select random franchise team as opponent
    const opponents = FRANCHISE_TEAMS;
    const randomOpp = opponents[Math.floor(Math.random() * opponents.length)];
    onStartCareerMatch(randomOpp.id);
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-6 bg-slate-900/85 backdrop-blur-md rounded-2xl border border-slate-700 shadow-2xl text-white overflow-y-auto max-h-[85vh]">
      
      {/* Header */}
      <div className="flex justify-between items-center border-b border-slate-800 pb-4 mb-6">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-amber-400">PRO CAREER CENTER</h2>
          <p className="text-xs text-slate-400 font-mono">DEVELOP YOUR CHAMPION PROFILE AND DOMINATE THE WORLD</p>
        </div>
        <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-lg text-amber-300 font-mono text-sm font-bold">
          <Star className="w-4 h-4 fill-amber-300" />
          RATING: {career.rating}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Profile Details & Editor (Left-side col) */}
        <div className="bg-slate-850/50 p-5 rounded-xl border border-slate-800 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold font-mono text-slate-400 uppercase tracking-wider border-b border-slate-800 pb-2 mb-4 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-sky-400" /> CHARACTER BIO
            </h3>

            {isEditing ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Player Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    maxLength={18}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-sm text-slate-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Nationality</label>
                  <select
                    value={editNationality}
                    onChange={(e) => setEditNationality(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-sm text-slate-200 focus:outline-none"
                  >
                    {INTERNATIONAL_TEAMS.map((team) => (
                      <option key={team.id} value={team.name}>{team.name}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Batting Hand</label>
                    <select
                      value={editBatting}
                      onChange={(e) => setEditBatting(e.target.value as any)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-sm text-slate-200 focus:outline-none"
                    >
                      <option value="Right-hand">Right-Hand</option>
                      <option value="Left-hand">Left-Hand</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Bowling Action</label>
                    <select
                      value={editBowling}
                      onChange={(e) => setEditBowling(e.target.value as any)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-sm text-slate-200 focus:outline-none"
                    >
                      <option value="Right-arm Fast">Right Fast</option>
                      <option value="Right-arm Spin">Right Spin</option>
                      <option value="Left-arm Fast">Left Fast</option>
                      <option value="Left-arm Spin">Left Spin</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Jersey Number</label>
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={editJersey}
                    onChange={(e) => setEditJersey(parseInt(e.target.value) || 1)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-sm text-slate-200 focus:outline-none"
                  />
                </div>

                {errorMessage && <p className="text-xs text-red-400">{errorMessage}</p>}

                <button
                  onClick={handleSaveProfile}
                  className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-sm transition"
                >
                  Confirm Registration
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Character visual display */}
                <div className="h-40 bg-slate-950/60 rounded-xl flex items-center justify-center border border-slate-800 relative overflow-hidden">
                  <div className="absolute top-2 right-2 flex items-center gap-1 text-[10px] bg-sky-500/10 border border-sky-500/20 px-2 py-0.5 rounded text-sky-400 font-mono font-bold">
                    XP: {career.xp}
                  </div>
                  <div className="text-center">
                    <span className="text-slate-600 text-xs font-mono block">JERSEY</span>
                    <span className="text-5xl font-black text-amber-400 font-mono">#{career.jerseyNumber}</span>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between border-b border-slate-800/60 py-1">
                    <span className="text-slate-500">Name</span>
                    <span className="font-semibold text-slate-200">{career.name}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800/60 py-1">
                    <span className="text-slate-500">Country</span>
                    <span className="font-semibold text-slate-200">{career.nationality}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800/60 py-1">
                    <span className="text-slate-500">Batting</span>
                    <span className="font-semibold text-slate-200">{career.battingStyle}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800/60 py-1">
                    <span className="text-slate-500">Bowling</span>
                    <span className="font-semibold text-slate-200">{career.bowlingStyle}</span>
                  </div>
                </div>

                <button
                  onClick={() => { sound.playClick(); setIsEditing(true); }}
                  className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg border border-slate-700 text-xs font-semibold transition"
                >
                  Edit Profile Biography
                </button>
              </div>
            )}
          </div>

          <div className="mt-6 border-t border-slate-800 pt-4">
            <h4 className="text-xs font-bold font-mono text-slate-500 uppercase tracking-widest mb-3">SCHEDULED TOUR MATCH</h4>
            <button
              onClick={handleLaunchCareerMatch}
              className="w-full py-3 bg-sky-600 hover:bg-sky-500 text-slate-950 font-black tracking-widest rounded-lg transition shadow-lg hover:shadow-sky-500/10 uppercase text-xs"
            >
              Play Career Over
            </button>
          </div>
        </div>

        {/* Skill Board Upgrader (Center col) */}
        <div className="bg-slate-850/50 p-5 rounded-xl border border-slate-800 md:col-span-2">
          <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-4">
            <h3 className="text-sm font-bold font-mono text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" /> CHARACTER STATS & UPGRADES
            </h3>
            <div className="text-xs font-mono text-amber-300 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded">
              COINS: <span className="font-bold">{career.coins}</span>
            </div>
          </div>

          {/* Upgrade List */}
          <div className="space-y-4">
            {(Object.keys(career.skills) as Array<keyof PlayerCareer['skills']>).map((key) => {
              const rating = career.skills[key];
              const cost = upgradeCost(rating);
              const label = key.replace(/([A-Z])/g, ' $1'); // convert camelCase to Spaced Words

              return (
                <div key={key} className="bg-slate-900/60 p-4 rounded-xl border border-slate-800/80 flex items-center justify-between">
                  <div className="flex-1 pr-6">
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-semibold text-slate-200 capitalize">{label}</span>
                      <span className="font-mono font-bold text-amber-400">{rating} / 99</span>
                    </div>
                    {/* Progress slider bar */}
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-500 to-amber-500 rounded-full transition-all duration-300"
                        style={{ width: `${rating}%` }}
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => handleUpgradeSkill(key)}
                    disabled={rating >= 99 || career.coins < cost}
                    className={`px-4 py-2 rounded-lg font-bold text-xs flex flex-col items-center transition ${
                      rating >= 99
                        ? 'bg-slate-800 text-slate-600 border border-slate-800 cursor-not-allowed'
                        : career.coins < cost
                        ? 'bg-slate-800/40 text-slate-500 border border-slate-800 cursor-not-allowed'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow shadow-amber-500/10'
                    }`}
                  >
                    <span>UPGRADE (+4)</span>
                    <span className="font-mono text-[9px] mt-0.5">{rating >= 99 ? 'MAXED' : `${cost} coins`}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Special Perks / Abilities Locker */}
          <div className="mt-6 pt-4 border-t border-slate-800">
            <h4 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-purple-400 animate-pulse" /> UNLOCKED HERO ABILITIES
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {specialAbilities.map((ability) => (
                <div
                  key={ability.id}
                  className={`p-3 rounded-lg border transition-colors ${
                    ability.active
                      ? 'bg-purple-500/5 border-purple-500/30'
                      : 'bg-slate-950/40 border-slate-800 opacity-60'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className={`text-xs font-bold ${ability.active ? 'text-purple-300' : 'text-slate-400'}`}>
                      {ability.name}
                    </span>
                    <span className="text-[9px] font-mono font-bold text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded">
                      {ability.req}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">{ability.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
