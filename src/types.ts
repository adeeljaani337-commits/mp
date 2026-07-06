export interface PlayerCareer {
  id: string;
  name: string;
  nationality: string;
  battingStyle: 'Right-hand' | 'Left-hand';
  bowlingStyle: 'Right-arm Fast' | 'Right-arm Spin' | 'Left-arm Fast' | 'Left-arm Spin';
  jerseyNumber: number;
  xp: number;
  coins: number;
  rating: number;
  skills: {
    battingPower: number;   // 1 to 100
    battingTiming: number;  // 1 to 100
    bowlingPace: number;    // 1 to 100
    bowlingSpin: number;    // 1 to 100
    fieldingSpeed: number;  // 1 to 100
  };
  equipment: {
    bat: string;            // ID of unlocked bat
    gloves: string;         // ID of unlocked gloves
    helmet: string;         // ID of unlocked helmet
    kit: string;            // ID of unlocked kit
    celebration: string;    // ID of celebration
  };
  stats: {
    matches: number;
    runs: number;
    wickets: number;
    highScore: number;
    bestBowlingRuns: number;
    bestBowlingWickets: number;
    centuries: number;
    fifties: number;
    strikeRate: number;
    economyRate: number;
  };
}

export interface CricketTeam {
  id: string;
  name: string;
  shortName: string;
  color: string;           // primary hex code
  secondaryColor: string;  // secondary hex code
  rating: number;          // 1 to 5 stars
  isNational: boolean;     // international vs domestic/franchise
  squad: {
    name: string;
    role: 'Batsman' | 'Bowler' | 'All-Rounder' | 'Wicketkeeper';
    rating: number;
    battingStyle: 'Right-hand' | 'Left-hand';
    bowlingStyle: string;
  }[];
}

export interface MatchSettings {
  overs: number;           // 2, 5, 10, 20, 50
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Pro' | 'Legendary';
  pitchCondition: 'Flat' | 'Dusty' | 'Green' | 'Wet';
  weather: 'Sunny' | 'Overcast' | 'Night-Floodlights';
}

export interface PlayerStats {
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  dismissal?: string;
}

export interface BowlingStats {
  name: string;
  overs: number;
  balls: number;
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
}

export interface Scorecard {
  battingTeamId: string;
  bowlingTeamId: string;
  runs: number;
  wickets: number;
  balls: number;
  maxBalls: number;
  batsmen: PlayerStats[];
  bowlers: BowlingStats[];
  oversHistory: {
    overNumber: number;
    balls: {
      runs: number;
      isWicket: boolean;
      isWide: boolean;
      isNoBall: boolean;
      dismissalType?: string;
      description: string;
    }[];
  }[];
  extras: {
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
  };
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  iconName: string;
  isUnlocked: boolean;
  unlockedAt?: string;
  rewardCoins: number;
}

export interface UnlockedItem {
  id: string;
  name: string;
  category: 'bat' | 'gloves' | 'helmet' | 'kit' | 'celebration' | 'stadium';
  cost: number;
  isUnlocked: boolean;
  color?: string;
  assetBonus?: string;
}

export interface TournamentFixture {
  id: string;
  teamAId: string;
  teamBId: string;
  overs: number;
  played: boolean;
  winnerId?: string;
  scoreA?: { runs: number; wickets: number; oversPlayed: string };
  scoreB?: { runs: number; wickets: number; oversPlayed: string };
}

export interface TournamentTeamStats {
  teamId: string;
  played: number;
  won: number;
  lost: number;
  points: number;
  nrr: number; // Net Run Rate
}

export interface Tournament {
  id: string;
  type: 'World Cup' | 'Franchise League' | 'Champions Trophy' | 'Custom';
  teams: string[]; // Team IDs
  fixtures: TournamentFixture[];
  pointsTable: TournamentTeamStats[];
  currentFixtureIndex: number;
  playerRankings: {
    runs: { name: string; teamId: string; runs: number }[];
    wickets: { name: string; teamId: string; wickets: number }[];
  };
  isActive: boolean;
}

export interface GameSettings {
  graphicsQuality: 'Low' | 'Medium' | 'High';
  fpsLimit: 30 | 60 | 120;
  musicVolume: number; // 0 to 1
  sfxVolume: number;   // 0 to 1
  commentaryVolume: number; // 0 to 1
  commentaryLanguage: 'English' | 'Hindi' | 'Spanish';
  vibration: boolean;
  colorBlindMode: 'None' | 'Protanopia' | 'Deuteranopia' | 'Tritanopia';
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Pro' | 'Legendary';
  stadiumCamera: 'Behind-Batsman' | 'Bowler-End' | 'Broadcast' | 'Dynamic';
}

export interface SavedState {
  career: PlayerCareer;
  achievements: Achievement[];
  unlockedStoreIds: string[];
  activeTournament: Tournament | null;
  settings: GameSettings;
  overallStats: {
    matchesPlayed: number;
    matchesWon: number;
    totalRuns: number;
    totalWickets: number;
    highestOversScore: number;
    hundreds: number;
    fifties: number;
  };
}
