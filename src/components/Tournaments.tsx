import React, { useState } from 'react';
import { SavedState, Tournament, CricketTeam, TournamentFixture, TournamentTeamStats } from '../types';
import { INTERNATIONAL_TEAMS, FRANCHISE_TEAMS, generateTeamSquad } from '../lib/db';
import { sound } from '../lib/audio';
import { Trophy, Calendar, BarChart2, Star, Plus, Play, FastForward, Award, ArrowRight } from 'lucide-react';

interface TournamentsProps {
  state: SavedState;
  onUpdateState: (newState: SavedState) => void;
  onPlayTournamentMatch: (fixtureId: string, teamAId: string, teamBId: string) => void;
}

export const Tournaments: React.FC<TournamentsProps> = ({ state, onUpdateState, onPlayTournamentMatch }) => {
  const [activeTab, setActiveTab] = useState<'fixtures' | 'table' | 'rankings'>('fixtures');
  
  // Creation States
  const [newType, setNewType] = useState<Tournament['type']>('World Cup');
  const [customOvers, setCustomOvers] = useState<number>(5);
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [message, setMessage] = useState('');

  const active = state.activeTournament;

  // Available Teams based on selection format
  const availableTeams = newType === 'Franchise League' ? FRANCHISE_TEAMS : INTERNATIONAL_TEAMS;

  const handleToggleTeamSelection = (teamId: string) => {
    sound.playClick();
    if (selectedTeamIds.includes(teamId)) {
      setSelectedTeamIds(selectedTeamIds.filter(id => id !== teamId));
    } else {
      const limit = newType === 'World Cup' ? 8 : 6;
      if (selectedTeamIds.length >= limit) {
        alert(`You can select at most ${limit} teams for this tournament.`);
        return;
      }
      setSelectedTeamIds([...selectedTeamIds, teamId]);
    }
  };

  // Create & Generate round-robin fixtures procedurally
  const handleCreateTournament = () => {
    sound.playWhistle();
    const limit = newType === 'World Cup' ? 8 : 6;
    if (selectedTeamIds.length < limit) {
      setMessage(`Please select exactly ${limit} teams to generate fixtures.`);
      return;
    }

    setMessage('');

    // Round-robin schedule generator (Berger tables / Round robin)
    const fixtures: TournamentFixture[] = [];
    const teamIds = [...selectedTeamIds];
    const n = teamIds.length;
    let fixtureCounter = 1;

    for (let round = 0; round < n - 1; round++) {
      for (let i = 0; i < n / 2; i++) {
        const home = teamIds[i];
        const away = teamIds[n - 1 - i];
        fixtures.push({
          id: `fixture_${fixtureCounter++}`,
          teamAId: home,
          teamBId: away,
          overs: customOvers,
          played: false
        });
      }
      // Rotate teams (keep first team fixed)
      teamIds.splice(1, 0, teamIds.pop()!);
    }

    // Initialize points table
    const pointsTable: TournamentTeamStats[] = selectedTeamIds.map(teamId => ({
      teamId,
      played: 0,
      won: 0,
      lost: 0,
      points: 0,
      nrr: 0.0
    }));

    // Generate fictional tournament rankings leaders at initialization
    const playerRankings = {
      runs: selectedTeamIds.flatMap(teamId => {
        const team = availableTeams.find(t => t.id === teamId);
        return [
          { name: `${team?.shortName} Opener`, teamId, runs: 0 },
          { name: `${team?.shortName} Captain`, teamId, runs: 0 },
          { name: `${team?.shortName} Star`, teamId, runs: 0 }
        ];
      }),
      wickets: selectedTeamIds.flatMap(teamId => {
        const team = availableTeams.find(t => t.id === teamId);
        return [
          { name: `${team?.shortName} Spinner`, teamId, wickets: 0 },
          { name: `${team?.shortName} Pacer A`, teamId, wickets: 0 },
          { name: `${team?.shortName} Pacer B`, teamId, wickets: 0 }
        ];
      })
    };

    const newTournament: Tournament = {
      id: `tournament_${Date.now()}`,
      type: newType,
      teams: selectedTeamIds,
      fixtures,
      pointsTable,
      currentFixtureIndex: 0,
      playerRankings,
      isActive: true
    };

    onUpdateState({
      ...state,
      activeTournament: newTournament
    });
  };

  const handleSimulateFixture = (fixture: TournamentFixture) => {
    sound.playClick();
    const teamA = availableTeams.find(t => t.id === fixture.teamAId);
    const teamB = availableTeams.find(t => t.id === fixture.teamBId);
    if (!teamA || !teamB || !active) return;

    // Basic simulator using team ratings (strength differences determine chances)
    const overs = fixture.overs;
    const ratingDiff = (teamA.rating - teamB.rating) * 10; // e.g. -10 to +10

    const runRateA = 5.5 + (Math.random() * 4) + (ratingDiff * 0.1);
    const runRateB = 5.5 + (Math.random() * 4) - (ratingDiff * 0.1);

    const scoreA_Runs = Math.round(runRateA * overs);
    const scoreA_Wickets = Math.floor(Math.random() * 8);
    const scoreB_Runs = Math.round(runRateB * overs);
    const scoreB_Wickets = Math.floor(Math.random() * 8);

    const winnerId = scoreA_Runs > scoreB_Runs ? teamA.id : scoreA_Runs < scoreB_Runs ? teamB.id : (Math.random() > 0.5 ? teamA.id : teamB.id);

    const updatedFixtures = active.fixtures.map(f => {
      if (f.id === fixture.id) {
        return {
          ...f,
          played: true,
          winnerId,
          scoreA: { runs: scoreA_Runs, wickets: scoreA_Wickets, oversPlayed: `${overs}.0` },
          scoreB: { runs: scoreB_Runs, wickets: scoreB_Wickets, oversPlayed: `${overs}.0` }
        };
      }
      return f;
    });

    // Update Points Table
    const updatedPointsTable = active.pointsTable.map(stats => {
      if (stats.teamId === teamA.id) {
        const won = winnerId === teamA.id ? 1 : 0;
        const lost = winnerId !== teamA.id ? 1 : 0;
        const nrrDiff = (scoreA_Runs - scoreB_Runs) / (overs * 10);
        return {
          ...stats,
          played: stats.played + 1,
          won: stats.won + won,
          lost: stats.lost + lost,
          points: stats.points + (won * 2),
          nrr: parseFloat((stats.nrr + nrrDiff).toFixed(3))
        };
      }
      if (stats.teamId === teamB.id) {
        const won = winnerId === teamB.id ? 1 : 0;
        const lost = winnerId !== teamB.id ? 1 : 0;
        const nrrDiff = (scoreB_Runs - scoreA_Runs) / (overs * 10);
        return {
          ...stats,
          played: stats.played + 1,
          won: stats.won + won,
          lost: stats.lost + lost,
          points: stats.points + (won * 2),
          nrr: parseFloat((stats.nrr + nrrDiff).toFixed(3))
        };
      }
      return stats;
    });

    // Generate random mock upgrades to player rankings leaders on each simulation
    const updatedRankings = {
      runs: active.playerRankings.runs.map(r => {
        if (r.teamId === teamA.id) return { ...r, runs: r.runs + Math.round(15 + Math.random() * 35) };
        if (r.teamId === teamB.id) return { ...r, runs: r.runs + Math.round(15 + Math.random() * 35) };
        return r;
      }),
      wickets: active.playerRankings.wickets.map(w => {
        if (w.teamId === teamA.id) return { ...w, wickets: w.wickets + (Math.random() > 0.6 ? 1 : 0) };
        if (w.teamId === teamB.id) return { ...w, wickets: w.wickets + (Math.random() > 0.6 ? 1 : 0) };
        return w;
      })
    };

    onUpdateState({
      ...state,
      activeTournament: {
        ...active,
        fixtures: updatedFixtures,
        pointsTable: updatedPointsTable,
        playerRankings: updatedRankings
      }
    });
  };

  const handleSimulateAllRemaining = () => {
    if (!active) return;
    sound.playWhistle();
    // Simulate all unplayed fixtures
    active.fixtures.filter(f => !f.played).forEach(f => {
      handleSimulateFixture(f);
    });
  };

  const handleAbandonTournament = () => {
    sound.playClick();
    if (confirm("Are you sure you want to abandon your current tournament? Progress will be deleted.")) {
      onUpdateState({
        ...state,
        activeTournament: null
      });
    }
  };

  const getTeamDetails = (teamId: string) => {
    return availableTeams.find(t => t.id === teamId) || { name: 'Unknown Team', shortName: 'UNK', color: '#64748B' };
  };

  // Sort point tables: (1) Points desc, (2) NRR desc
  const sortedPointsTable = active?.pointsTable ? [...active.pointsTable].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    return b.nrr - a.nrr;
  }) : [];

  // Sort player lists
  const orangeCapLeaders = active?.playerRankings?.runs ? [...active.playerRankings.runs].sort((a, b) => b.runs - a.runs).slice(0, 5) : [];
  const purpleCapLeaders = active?.playerRankings?.wickets ? [...active.playerRankings.wickets].sort((a, b) => b.wickets - a.wickets).slice(0, 5) : [];

  return (
    <div className="w-full max-w-5xl mx-auto p-6 bg-slate-900/85 backdrop-blur-md rounded-2xl border border-slate-700 shadow-2xl text-white overflow-y-auto max-h-[85vh]">
      
      {!active ? (
        /* Tournament Creation Panel */
        <div>
          <div className="border-b border-slate-800 pb-4 mb-6">
            <h2 className="text-3xl font-extrabold text-amber-400 flex items-center gap-3">
              <Trophy className="w-8 h-8 text-amber-400" />
              CREATE TOURNAMENT CHAMPIONSHIP
            </h2>
            <p className="text-xs text-slate-400 font-mono">CHOOSE FORMAT, CHERRYPICK YOUR SQUADS, AND SIMULATE LEAGUES</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-400 mb-2">Championship Format</label>
                <div className="space-y-2">
                  {[
                    { id: 'World Cup', label: 'World Cup (8 National Teams)', desc: 'Full round-robin with international rosters' },
                    { id: 'Franchise League', label: 'Franchise League (6 Club Teams)', desc: 'Fast club-level domestic league' },
                    { id: 'Champions Trophy', label: 'Champions Trophy (8 National Teams)', desc: 'Elite bracket international clash' }
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => { sound.playClick(); setNewType(f.id as any); setSelectedTeamIds([]); }}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                        newType === f.id
                          ? 'bg-amber-500/10 border-amber-500 text-amber-300 shadow'
                          : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:bg-slate-800/80 hover:text-white'
                      }`}
                    >
                      <h4 className="font-bold text-sm">{f.label}</h4>
                      <p className="text-[11px] text-slate-500 mt-1">{f.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-400 mb-2">Overs Per Match</label>
                <div className="grid grid-cols-4 gap-2">
                  {[2, 5, 10, 20].map((o) => (
                    <button
                      key={o}
                      onClick={() => { sound.playClick(); setCustomOvers(o); }}
                      className={`py-2 rounded-lg font-bold font-mono text-sm border transition ${
                        customOvers === o
                          ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                          : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700 hover:text-white'
                      }`}
                    >
                      {o} Ov
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleCreateTournament}
                className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-extrabold tracking-wider rounded-xl transition shadow-lg shadow-amber-500/10 text-xs flex items-center justify-center gap-2 uppercase"
              >
                <Plus className="w-4 h-4 stroke-[3]" /> Launch Tournament Fixtures
              </button>

              {message && <p className="text-xs text-red-400 font-medium">{message}</p>}
            </div>

            {/* Selection list of squads (2 columns wide) */}
            <div className="md:col-span-2 bg-slate-950/40 border border-slate-800 p-5 rounded-xl flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest">
                    Select Teams ({selectedTeamIds.length} / {newType === 'World Cup' ? 8 : 6})
                  </h3>
                  <span className="text-[10px] font-mono text-slate-500">Pick top-rated squads</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-y-auto max-h-[35vh] pr-2 scrollbar-thin">
                  {availableTeams.map((team) => {
                    const selected = selectedTeamIds.includes(team.id);
                    return (
                      <button
                        key={team.id}
                        onClick={() => handleToggleTeamSelection(team.id)}
                        className={`p-3 rounded-lg border text-left transition-all ${
                          selected
                            ? 'bg-slate-800 border-amber-400 text-amber-300'
                            : 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-800/40 text-slate-400 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full inline-block"
                            style={{ backgroundColor: team.color }}
                          />
                          <span className="font-bold text-xs">{team.shortName}</span>
                        </div>
                        <h4 className="text-xs font-medium text-slate-300 mt-1.5 truncate">{team.name}</h4>
                        <div className="flex items-center gap-1 mt-1 text-[10px] text-amber-500">
                          <Star className="w-2.5 h-2.5 fill-amber-500" />
                          <span>{team.rating}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-800 text-xs text-slate-500 flex items-center justify-between">
                <span>Select appropriate squads to generate balanced standings.</span>
                <span className="font-mono text-amber-400 font-bold">{selectedTeamIds.length} selected</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Tournament Dashboard Mode (Active Game state) */
        <div>
          {/* Header row */}
          <div className="flex flex-col sm:flex-row items-center justify-between border-b border-slate-800 pb-4 mb-6 gap-4">
            <div className="flex items-center gap-3">
              <Trophy className="w-8 h-8 text-amber-400" />
              <div>
                <h2 className="text-2xl font-bold tracking-tight uppercase">
                  {active.type} Championship
                </h2>
                <p className="text-xs text-slate-400 font-mono">CURRENT DIVISION STATUS & PLAYOFFS</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleSimulateAllRemaining}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-slate-950 text-xs font-bold rounded-lg transition flex items-center gap-1.5 uppercase"
              >
                <FastForward className="w-3.5 h-3.5 fill-slate-950" /> Simulate Division
              </button>

              <button
                onClick={handleAbandonTournament}
                className="px-4 py-2 bg-slate-800 hover:bg-red-950 border border-slate-700 hover:border-red-800 text-slate-400 hover:text-red-200 text-xs font-bold rounded-lg transition uppercase"
              >
                Abandon
              </button>
            </div>
          </div>

          {/* Sub Navigation tabs */}
          <div className="flex gap-2 mb-6 border-b border-slate-800 pb-2">
            {[
              { id: 'fixtures', label: 'Match Schedule', icon: <Calendar className="w-4 h-4" /> },
              { id: 'table', label: 'NRR Points Table', icon: <BarChart2 className="w-4 h-4" /> },
              { id: 'rankings', label: 'Leaderboards (Caps)', icon: <Award className="w-4 h-4" /> }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => { sound.playClick(); setActiveTab(tab.id as any); }}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-medium text-sm transition ${
                  activeTab === tab.id
                    ? 'bg-amber-500 text-slate-950 font-bold shadow'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Contents */}
          {activeTab === 'fixtures' && (
            <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-2 scrollbar-thin">
              {active.fixtures.map((fixture) => {
                const teamA = getTeamDetails(fixture.teamAId);
                const teamB = getTeamDetails(fixture.teamBId);

                return (
                  <div
                    key={fixture.id}
                    className={`p-4 rounded-xl border flex flex-col md:flex-row items-center justify-between gap-4 transition ${
                      fixture.played
                        ? 'bg-slate-950/20 border-slate-800/80 opacity-70'
                        : 'bg-slate-800/40 border-slate-700/80'
                    }`}
                  >
                    <div className="flex items-center gap-6 flex-1 w-full md:w-auto justify-center md:justify-start">
                      {/* Team A */}
                      <div className="flex items-center gap-3 w-1/3 justify-end">
                        <span className="font-bold text-sm text-slate-200 truncate">{teamA.name}</span>
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: teamA.color }}
                        />
                      </div>

                      {/* VS Divider / Score display */}
                      <div className="flex flex-col items-center justify-center shrink-0">
                        {fixture.played ? (
                          <div className="text-center font-mono">
                            <span className="font-extrabold text-sm text-amber-300">
                              {fixture.scoreA?.runs}/{fixture.scoreA?.wickets}
                            </span>
                            <span className="text-[10px] text-slate-500 mx-2">vs</span>
                            <span className="font-extrabold text-sm text-amber-300">
                              {fixture.scoreB?.runs}/{fixture.scoreB?.wickets}
                            </span>
                            <div className="text-[9px] text-emerald-400 font-bold mt-1 uppercase tracking-wide">
                              {getTeamDetails(fixture.winnerId!).shortName} Won
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs font-mono bg-slate-900 border border-slate-800 px-3 py-1 rounded-full text-slate-500 font-bold uppercase">
                            VS
                          </span>
                        )}
                      </div>

                      {/* Team B */}
                      <div className="flex items-center gap-3 w-1/3 text-left">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: teamB.color }}
                        />
                        <span className="font-bold text-sm text-slate-200 truncate">{teamB.name}</span>
                      </div>
                    </div>

                    {/* Simulation / Play Buttons (right hand side) */}
                    {!fixture.played && (
                      <div className="flex gap-2 w-full md:w-auto shrink-0 justify-center">
                        <button
                          onClick={() => handleSimulateFixture(fixture)}
                          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-lg border border-slate-700 transition uppercase"
                        >
                          Simulate
                        </button>
                        <button
                          onClick={() => onPlayTournamentMatch(fixture.id, fixture.teamAId, fixture.teamBId)}
                          className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg transition flex items-center gap-1 uppercase"
                        >
                          <Play className="w-3 h-3 fill-slate-950" /> Play match
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'table' && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500 text-xs font-mono uppercase">
                    <th className="py-3 px-4">Rank</th>
                    <th className="py-3 px-4">Squad Name</th>
                    <th className="py-3 px-4 text-center">Played</th>
                    <th className="py-3 px-4 text-center">Won</th>
                    <th className="py-3 px-4 text-center">Lost</th>
                    <th className="py-3 px-4 text-center">Net RR</th>
                    <th className="py-3 px-4 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-sm">
                  {sortedPointsTable.map((stats, idx) => {
                    const team = getTeamDetails(stats.teamId);
                    return (
                      <tr key={stats.teamId} className="hover:bg-slate-850/20 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                              style={{ backgroundColor: team.color }}
                            />
                            <span className="font-bold text-slate-200">{team.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono">{stats.played}</td>
                        <td className="py-3.5 px-4 text-center font-mono text-emerald-400">{stats.won}</td>
                        <td className="py-3.5 px-4 text-center font-mono text-red-400">{stats.lost}</td>
                        <td className="py-3.5 px-4 text-center font-mono text-sky-400">
                          {stats.nrr > 0 ? `+${stats.nrr}` : stats.nrr}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-black text-amber-300">
                          {stats.points}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'rankings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Orange Cap (Batting Runs) */}
              <div className="bg-slate-950/45 p-5 rounded-xl border border-slate-800/80">
                <h3 className="text-base font-bold text-orange-400 flex items-center gap-2 mb-4 border-b border-slate-800 pb-2">
                  <Award className="w-5 h-5 text-orange-500 fill-orange-500/20 animate-pulse" />
                  ORANGE CAP (RUN LEADERS)
                </h3>
                <div className="space-y-3">
                  {orangeCapLeaders.map((player, idx) => {
                    const team = getTeamDetails(player.teamId);
                    return (
                      <div key={idx} className="flex justify-between items-center bg-slate-900/60 p-3 rounded-lg border border-slate-850">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs text-slate-500 font-bold">#{idx + 1}</span>
                          <div>
                            <span className="font-bold text-sm text-slate-200">{player.name}</span>
                            <span className="text-[10px] text-slate-500 uppercase font-mono block">
                              {team.shortName}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono text-base font-black text-orange-300">{player.runs} Runs</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Purple Cap (Wicket Leaders) */}
              <div className="bg-slate-950/45 p-5 rounded-xl border border-slate-800/80">
                <h3 className="text-base font-bold text-purple-400 flex items-center gap-2 mb-4 border-b border-slate-800 pb-2">
                  <Award className="w-5 h-5 text-purple-500 fill-purple-500/20 animate-pulse" />
                  PURPLE CAP (WICKET LEADERS)
                </h3>
                <div className="space-y-3">
                  {purpleCapLeaders.map((player, idx) => {
                    const team = getTeamDetails(player.teamId);
                    return (
                      <div key={idx} className="flex justify-between items-center bg-slate-900/60 p-3 rounded-lg border border-slate-850">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs text-slate-500 font-bold">#{idx + 1}</span>
                          <div>
                            <span className="font-bold text-sm text-slate-200">{player.name}</span>
                            <span className="text-[10px] text-slate-500 uppercase font-mono block">
                              {team.shortName}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono text-base font-black text-purple-300">{player.wickets} Wickets</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
