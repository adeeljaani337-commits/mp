import React, { useState, useEffect } from 'react';
import { SavedState, GameSettings } from '../types';
import { dbManager, getFreshState, INTERNATIONAL_TEAMS } from '../lib/db';
import { sound } from '../lib/audio';
import { StadiumBackground } from './StadiumBackground';
import { SettingsScreen } from './SettingsScreen';
import { HelpCredits } from './HelpCredits';
import { StoreScreen } from './StoreScreen';
import { StatsDashboard } from './StatsDashboard';
import { CareerMode } from './CareerMode';
import { Tournaments } from './Tournaments';
import { NetPractice } from './NetPractice';
import { MatchEngine } from './MatchEngine';
import {
  Trophy,
  User,
  ShoppingBag,
  BarChart2,
  Settings as SettingsIcon,
  HelpCircle,
  Play,
  Flame,
  Coins,
  ShieldAlert,
  LogOut,
  Calendar,
  Volume2
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const [gameState, setGameState] = useState<SavedState | null>(null);
  const [activeTab, setActiveTab] = useState<'splash' | 'lobby' | 'career' | 'tournaments' | 'practice' | 'store' | 'stats' | 'settings' | 'help' | 'match'>('splash');
  const [lobbyAmbienceStarted, setLobbyAmbienceStarted] = useState(false);

  // Match setup details
  const [selectedOpponentTeamId, setSelectedOpponentTeamId] = useState('aus');
  const [selectedOvers, setSelectedOvers] = useState<number>(5);
  const [selectedDifficulty, setSelectedDifficulty] = useState<GameSettings['difficulty']>('Medium');
  const [selectedPitch, setSelectedPitch] = useState<'Flat' | 'Dusty' | 'Green' | 'Wet'>('Flat');
  const [selectedWeather, setSelectedWeather] = useState<'Sunny' | 'Overcast' | 'Night-Floodlights'>('Night-Floodlights');

  // Load state from IndexedDB on component mount
  useEffect(() => {
    const initSave = async () => {
      const state = await dbManager.loadState();
      setGameState(state);
    };
    initSave();
  }, []);

  // Auto-save wrapper
  const handleUpdateState = async (newState: SavedState) => {
    setGameState(newState);
    await dbManager.saveState(newState);
  };

  const handleStartLobby = () => {
    if (gameState) {
      sound.init();
      sound.setVolumes(1.0, gameState.settings.sfxVolume, gameState.settings.musicVolume);
      sound.playWhistle();
      sound.startLobbyMusic();
      setLobbyAmbienceStarted(true);
      setActiveTab('lobby');
    }
  };

  const handleMuteToggle = () => {
    sound.playClick();
    if (gameState) {
      const nextMusic = gameState.settings.musicVolume > 0 ? 0 : 0.4;
      const nextSfx = gameState.settings.sfxVolume > 0 ? 0 : 0.6;
      
      const updatedSettings = {
        ...gameState.settings,
        musicVolume: nextMusic,
        sfxVolume: nextSfx
      };
      
      handleUpdateState({
        ...gameState,
        settings: updatedSettings
      });

      sound.setVolumes(1.0, nextSfx, nextMusic);
      sound.stopLobbyMusic();
      if (nextMusic > 0) {
        sound.startLobbyMusic();
      }
    }
  };

  // Launch tournament match in Match Engine
  const handleLaunchTournamentMatch = (fixtureId: string, teamAId: string, teamBId: string) => {
    sound.playWhistle();
    setSelectedOpponentTeamId(teamBId); // user is teamA
    setSelectedOvers(3); // fast tournament over
    setActiveTab('match');
  };

  // Launch Career match in Match Engine
  const handleLaunchCareerMatch = (oppTeamId: string) => {
    sound.playWhistle();
    setSelectedOpponentTeamId(oppTeamId);
    setSelectedOvers(2);
    setActiveTab('match');
  };

  if (!gameState) {
    return (
      <div className="fixed inset-0 bg-slate-950 flex flex-col items-center justify-center text-white">
        <Trophy className="w-12 h-12 text-amber-500 animate-spin" />
        <h2 className="text-sm font-mono text-slate-500 uppercase mt-4 tracking-widest">PROVISIONING DATABASE SAVES...</h2>
      </div>
    );
  }

  const isMuted = gameState.settings.musicVolume === 0;

  return (
    <div className="relative w-full min-h-screen bg-slate-950 flex flex-col justify-between overflow-hidden font-sans select-none">
      
      {/* Cinematic Sweeping lights & floaty ball Backdrop */}
      <StadiumBackground quality={gameState.settings.graphicsQuality} />

      {activeTab === 'splash' ? (
        /* Splash Intro screen */
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 bg-gradient-to-t from-slate-950 via-slate-950/80 to-slate-950/20 z-10 animate-fadeIn">
          <div className="space-y-2 mb-8">
            <span className="text-[10px] font-mono text-sky-400 bg-sky-500/10 px-3.5 py-1 rounded-full border border-sky-500/20 uppercase tracking-widest font-black animate-pulse">
              AAA Offline Edition
            </span>
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter text-white uppercase flex flex-col leading-none">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 font-black">
                Championship
              </span>
              <span className="text-white drop-shadow">Cricket World</span>
            </h1>
            <p className="text-xs text-slate-500 font-mono uppercase tracking-wide max-w-sm mx-auto">
              A high-end, responsive WebGL physics cricket campaign completely functional offline.
            </p>
          </div>

          <button
            onClick={handleStartLobby}
            className="group relative px-10 py-5 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 rounded-2xl text-slate-950 font-black text-xs tracking-widest uppercase shadow-2xl transition hover:scale-105 hover:shadow-amber-500/20 border-b-4 border-amber-700"
          >
            Click to Enter Championship Hub
          </button>

          <span className="text-[10px] font-mono text-slate-600 mt-12 uppercase">
            Built with HTML5 Canvas • IndexedDB Saves • Web Audio API
          </span>
        </div>
      ) : (
        /* Unified Hub Layout */
        <div className="relative z-10 w-full flex-1 flex flex-col justify-between min-h-screen">
          
          {/* Header Row */}
          <header className="w-full bg-slate-950/65 backdrop-blur-md border-b border-slate-900 p-4 flex flex-col sm:flex-row justify-between items-center gap-4">
            
            <div className="flex items-center gap-2">
              <Trophy className="w-6 h-6 text-amber-400" />
              <div>
                <h1 className="font-extrabold text-sm tracking-wide text-white uppercase">Championship Cricket</h1>
                <span className="text-[10px] font-mono text-sky-400 uppercase tracking-widest block">CLUBHOUSE RECEPTION</span>
              </div>
            </div>

            {/* Quick stats indicators */}
            <div className="flex items-center gap-6">
              {/* Rating */}
              <div className="text-center shrink-0">
                <span className="text-[10px] text-slate-500 font-mono block uppercase">Pro Rating</span>
                <span className="text-xs font-mono font-bold text-slate-300">{gameState.career.rating} OVR</span>
              </div>

              {/* Coins summary */}
              <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-lg shrink-0">
                <Coins className="w-4 h-4 text-amber-400 fill-amber-400/20" />
                <span className="text-xs font-mono font-bold text-amber-300">{gameState.career.coins}</span>
              </div>

              {/* Mute toggle button */}
              <button
                onClick={handleMuteToggle}
                className="p-2 bg-slate-900 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition"
              >
                <Volume2 className={`w-4 h-4 ${isMuted ? 'opacity-35 stroke-red-500' : ''}`} />
              </button>
            </div>
          </header>

          {/* Main content split */}
          <main className="w-full flex-1 max-w-7xl mx-auto px-4 py-6 flex flex-col lg:flex-row gap-6 items-start overflow-hidden">
            
            {/* Sidebar navigation drawer */}
            <nav className="w-full lg:w-64 bg-slate-950/70 backdrop-blur-md border border-slate-850 p-4 rounded-xl flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible shrink-0 scrollbar-none">
              {[
                { id: 'lobby', label: 'Play Match', icon: <Play className="w-4 h-4 fill-current" /> },
                { id: 'career', label: 'Career Suite', icon: <User className="w-4 h-4" /> },
                { id: 'tournaments', label: 'Tournaments', icon: <Calendar className="w-4 h-4" /> },
                { id: 'practice', label: 'Nets Practice', icon: <Flame className="w-4 h-4 fill-current" /> },
                { id: 'store', label: 'Accolades Shop', icon: <ShoppingBag className="w-4 h-4" /> },
                { id: 'stats', label: 'Locker Stats', icon: <BarChart2 className="w-4 h-4" /> },
                { id: 'settings', label: 'Settings', icon: <SettingsIcon className="w-4 h-4" /> },
                { id: 'help', label: 'Rules & Credits', icon: <HelpCircle className="w-4 h-4" /> }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => { sound.playClick(); setActiveTab(tab.id as any); }}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-xs font-extrabold tracking-wider transition uppercase shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-amber-500 text-slate-950 font-black shadow-lg shadow-amber-500/10'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}

              <button
                onClick={() => { sound.playClick(); setActiveTab('splash'); }}
                className="hidden lg:flex items-center gap-3 px-4 py-3 rounded-lg text-xs font-bold text-red-400 hover:bg-red-950/20 transition uppercase border-t border-slate-900 mt-4"
              >
                <LogOut className="w-4 h-4" />
                Exit Hub
              </button>
            </nav>

            {/* Target router window */}
            <div className="flex-1 w-full overflow-hidden">
              {activeTab === 'lobby' && (
                /* Play Now Setup Screen */
                <div className="w-full max-w-4xl mx-auto p-6 bg-slate-900/85 backdrop-blur-md rounded-2xl border border-slate-700 shadow-2xl text-white">
                  <div className="border-b border-slate-800 pb-4 mb-6">
                    <h2 className="text-3xl font-black text-amber-400">QUICK MATCH DECK</h2>
                    <p className="text-xs text-slate-400 font-mono">CHOOSE THE OPPONENT AND MATCH WEATHER CONFIGURATIONS</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    {/* Teams selectors */}
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Select Opponent Country</label>
                        <select
                          value={selectedOpponentTeamId}
                          onChange={(e) => setSelectedOpponentTeamId(e.target.value)}
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-sm text-slate-200 focus:outline-none"
                        >
                          {INTERNATIONAL_TEAMS.map((team) => (
                            <option key={team.id} value={team.id}>{team.name} ({team.shortName})</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Overs Duration</label>
                        <div className="grid grid-cols-3 gap-2">
                          {[2, 5, 10].map((o) => (
                            <button
                              key={o}
                              onClick={() => { sound.playClick(); setSelectedOvers(o); }}
                              className={`py-2 px-3 rounded-lg text-xs font-bold border transition ${
                                selectedOvers === o
                                  ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                                  : 'bg-slate-800 border-slate-750 text-slate-500 hover:text-white'
                              }`}
                            >
                              {o} Overs
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Campaign Difficulty</label>
                        <select
                          value={selectedDifficulty}
                          onChange={(e) => setSelectedDifficulty(e.target.value as any)}
                          className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-sm text-slate-200 focus:outline-none"
                        >
                          <option value="Easy">Easy (Beginner focus)</option>
                          <option value="Medium">Medium (Balanced campaign)</option>
                          <option value="Hard">Hard (Severe fielding tactics)</option>
                          <option value="Legendary">Legendary (Perfect timing required)</option>
                        </select>
                      </div>
                    </div>

                    {/* Pitch & Weather factors */}
                    <div className="space-y-4 bg-slate-950/40 border border-slate-800 p-4 rounded-xl flex flex-col justify-between">
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Stadium Pitch Surface</label>
                          <div className="grid grid-cols-2 gap-2">
                            {['Flat', 'Dusty', 'Green', 'Wet'].map((p) => (
                              <button
                                key={p}
                                onClick={() => { sound.playClick(); setSelectedPitch(p as any); }}
                                className={`py-2 rounded-lg text-[10px] font-bold border transition ${
                                  selectedPitch === p
                                    ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                                    : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-white'
                                }`}
                              >
                                {p} Wicket
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Weather Forecast</label>
                          <select
                            value={selectedWeather}
                            onChange={(e) => setSelectedWeather(e.target.value as any)}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-slate-400 focus:outline-none"
                          >
                            <option value="Sunny">Sunny Skies (Generous swing control)</option>
                            <option value="Overcast">Overcast (Pacer ball swing advantage)</option>
                            <option value="Night-Floodlights">Night Match under Floodlights (Stadium aura)</option>
                          </select>
                        </div>
                      </div>

                      <button
                        onClick={() => { sound.playWhistle(); setActiveTab('match'); }}
                        className="w-full py-3.5 bg-sky-600 hover:bg-sky-500 text-slate-950 font-black tracking-widest rounded-xl transition shadow-lg hover:shadow-sky-500/10 text-xs uppercase"
                      >
                        Launch Match Crease
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'career' && (
                <CareerMode
                  state={gameState}
                  onUpdateState={handleUpdateState}
                  onStartCareerMatch={handleLaunchCareerMatch}
                />
              )}

              {activeTab === 'tournaments' && (
                <Tournaments
                  state={gameState}
                  onUpdateState={handleUpdateState}
                  onPlayTournamentMatch={handleLaunchTournamentMatch}
                />
              )}

              {activeTab === 'practice' && (
                <NetPractice onBackToMenu={() => { sound.playClick(); setActiveTab('lobby'); }} />
              )}

              {activeTab === 'store' && (
                <StoreScreen state={gameState} onUpdateState={handleUpdateState} />
              )}

              {activeTab === 'stats' && <StatsDashboard state={gameState} />}

              {activeTab === 'settings' && (
                <SettingsScreen
                  settings={gameState.settings}
                  onSaveSettings={(newSet) => handleUpdateState({ ...gameState, settings: newSet })}
                  fullState={gameState}
                  onImportState={(newState) => handleUpdateState(newState)}
                />
              )}

              {activeTab === 'help' && <HelpCredits />}

              {activeTab === 'match' && (
                <MatchEngine
                  opponentTeamId={selectedOpponentTeamId}
                  settings={{
                    overs: selectedOvers,
                    difficulty: selectedDifficulty,
                    pitchCondition: selectedPitch,
                    weather: selectedWeather
                  }}
                  state={gameState}
                  onUpdateState={handleUpdateState}
                  onExitMatch={() => { sound.playClick(); setActiveTab('lobby'); }}
                />
              )}
            </div>
          </main>

          {/* Footer status line */}
          <footer className="w-full bg-slate-950/60 border-t border-slate-900 px-6 py-3 flex justify-between items-center text-[10px] text-slate-500 font-mono">
            <span>OFFLINE COPT SIMULATION ACTIVE</span>
            <span>SYSTEM SAVED • UTC TIME: 2026-07-06 00:45</span>
          </footer>
        </div>
      )}
    </div>
  );
};
