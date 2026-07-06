import { SavedState, PlayerCareer, Achievement, UnlockedItem, Tournament, GameSettings } from '../types';

const DB_NAME = 'ChampionshipCricketDB';
const STORE_NAME = 'save_state';
const DB_VERSION = 1;

// Base teams list
export const INTERNATIONAL_TEAMS = [
  { id: 'ind', name: 'India', shortName: 'IND', color: '#1B4F72', secondaryColor: '#F5B041', rating: 5, isNational: true },
  { id: 'aus', name: 'Australia', shortName: 'AUS', color: '#F1C40F', secondaryColor: '#196F3D', rating: 5, isNational: true },
  { id: 'eng', name: 'England', shortName: 'ENG', color: '#1A5276', secondaryColor: '#E74C3C', rating: 4.5, isNational: true },
  { id: 'pak', name: 'Pakistan', shortName: 'PAK', color: '#117A65', secondaryColor: '#F7F9F9', rating: 4.5, isNational: true },
  { id: 'sa', name: 'South Africa', shortName: 'RSA', color: '#1E8449', secondaryColor: '#F4D03F', rating: 4.5, isNational: true },
  { id: 'nz', name: 'New Zealand', shortName: 'NZL', color: '#17202A', secondaryColor: '#D5F5E3', rating: 4.5, isNational: true },
  { id: 'wi', name: 'West Indies', shortName: 'WIN', color: '#78281F', secondaryColor: '#F4D03F', rating: 4, isNational: true },
  { id: 'sl', name: 'Sri Lanka', shortName: 'SRI', color: '#1F618D', secondaryColor: '#F4D03F', rating: 4, isNational: true },
  { id: 'ban', name: 'Bangladesh', shortName: 'BAN', color: '#0E6251', secondaryColor: '#E74C3C', rating: 4, isNational: true },
  { id: 'afg', name: 'Afghanistan', shortName: 'AFG', color: '#2E4053', secondaryColor: '#C0392B', rating: 4, isNational: true },
  { id: 'ire', name: 'Ireland', shortName: 'IRE', color: '#27AE60', secondaryColor: '#D35400', rating: 3.5, isNational: true },
  { id: 'zim', name: 'Zimbabwe', shortName: 'ZIM', color: '#C0392B', secondaryColor: '#F1C40F', rating: 3.5, isNational: true },
  { id: 'ned', name: 'Netherlands', shortName: 'NED', color: '#D35400', secondaryColor: '#2E4053', rating: 3.5, isNational: true },
  { id: 'sco', name: 'Scotland', shortName: 'SCO', color: '#21618C', secondaryColor: '#F2F4F4', rating: 3, isNational: true },
  { id: 'usa', name: 'United States', shortName: 'USA', color: '#1B4F72', secondaryColor: '#A93226', rating: 3, isNational: true },
  { id: 'nep', name: 'Nepal', shortName: 'NEP', color: '#78281F', secondaryColor: '#1F618D', rating: 3, isNational: true },
  { id: 'uae', name: 'United Arab Emirates', shortName: 'UAE', color: '#145A32', secondaryColor: '#E74C3C', rating: 3, isNational: true },
  { id: 'nam', name: 'Namibia', shortName: 'NAM', color: '#1B4F72', secondaryColor: '#D35400', rating: 3, isNational: true },
  { id: 'oma', name: 'Oman', shortName: 'OMA', color: '#922B21', secondaryColor: '#2ECC71', rating: 2.5, isNational: true },
  { id: 'png', name: 'Papua New Guinea', shortName: 'PNG', color: '#17202A', secondaryColor: '#D35400', rating: 2.5, isNational: true },
  { id: 'can', name: 'Canada', shortName: 'CAN', color: '#A93226', secondaryColor: '#F2F4F4', rating: 2.5, isNational: true },
  { id: 'uga', name: 'Uganda', shortName: 'UGA', color: '#F1C40F', secondaryColor: '#117A65', rating: 2, isNational: true },
  { id: 'hk', name: 'Hong Kong', shortName: 'HKG', color: '#7B241C', secondaryColor: '#F4D03F', rating: 2.5, isNational: true },
  { id: 'ken', name: 'Kenya', shortName: 'KEN', color: '#1F618D', secondaryColor: '#27AE60', rating: 2.5, isNational: true },
  { id: 'ita', name: 'Italy', shortName: 'ITA', color: '#1B4F72', secondaryColor: '#F4F6F7', rating: 2, isNational: true },
  { id: 'jer', name: 'Jersey', shortName: 'JER', color: '#A93226', secondaryColor: '#2980B9', rating: 2, isNational: true },
  { id: 'spa', name: 'Spain', shortName: 'ESP', color: '#78281F', secondaryColor: '#F4D03F', rating: 2, isNational: true },
  { id: 'ger', name: 'Germany', shortName: 'GER', color: '#17202A', secondaryColor: '#D35400', rating: 2, isNational: true },
  { id: 'jap', name: 'Japan', shortName: 'JPN', color: '#F2F4F4', secondaryColor: '#922B21', rating: 2, isNational: true },
  { id: 'mas', name: 'Malaysia', shortName: 'MAS', color: '#114B7A', secondaryColor: '#F39C12', rating: 2, isNational: true }
];

export const FRANCHISE_TEAMS = [
  { id: 'mum_w', name: 'Mumbai Wizards', shortName: 'MUM', color: '#2E86C1', secondaryColor: '#F39C12', rating: 5, isNational: false },
  { id: 'mel_s', name: 'Melbourne Stars', shortName: 'MEL', color: '#27AE60', secondaryColor: '#F1C40F', rating: 5, isNational: false },
  { id: 'lon_l', name: 'London Lions', shortName: 'LON', color: '#1B4F72', secondaryColor: '#E74C3C', rating: 4.5, isNational: false },
  { id: 'lah_r', name: 'Lahore Royals', shortName: 'LAH', color: '#117A65', secondaryColor: '#E67E22', rating: 4.5, isNational: false },
  { id: 'cap_c', name: 'Cape Town Crowns', shortName: 'CAP', color: '#884EA0', secondaryColor: '#F4D03F', rating: 4.5, isNational: false },
  { id: 'auc_a', name: 'Auckland Aces', shortName: 'AUC', color: '#2C3E50', secondaryColor: '#3498DB', rating: 4.5, isNational: false },
  { id: 'bri_b', name: 'Bridgetown Breeze', shortName: 'BRI', color: '#D35400', secondaryColor: '#F5B041', rating: 4, isNational: false },
  { id: 'col_k', name: 'Colombo Kings', shortName: 'COL', color: '#2980B9', secondaryColor: '#F1C40F', rating: 4, isNational: false },
  { id: 'dha_g', name: 'Dhaka Gladiators', shortName: 'DHA', color: '#1A5276', secondaryColor: '#2ECC71', rating: 4, isNational: false },
  { id: 'kab_k', name: 'Kabul Knights', shortName: 'KAB', color: '#1F2937', secondaryColor: '#EF4444', rating: 4, isNational: false },
  { id: 'dub_d', name: 'Dublin Dragons', shortName: 'DUB', color: '#047857', secondaryColor: '#F59E0B', rating: 3.5, isNational: false },
  { id: 'bel_b', name: 'Belfast Bolts', shortName: 'BEL', color: '#4F46E5', secondaryColor: '#F1F5F9', rating: 3.5, isNational: false }
];

export const SQUAD_ROLES = ['Batsman', 'Bowler', 'All-Rounder', 'Wicketkeeper'] as const;

// Helper to generate generic custom squads for each team
export function generateTeamSquad(teamName: string) {
  const firstNames = ['Virat', 'Steve', 'Jos', 'Babar', 'Kane', 'Ben', 'Jasprit', 'Mitchell', 'Rashid', 'Quinton', 'David', 'Rohit', 'KL', 'Hardik', 'Ravindra', 'Shaheen', 'Naseem', 'Haris', 'Shadab', 'Trent', 'Tim', 'Devon', 'Glenn', 'Pat', 'Travis', 'Marnus', 'Cameron', 'Harry', 'Mark', 'Adil', 'Chris', 'Nicholas', 'Andre', 'Shai', 'Wanindu', 'Kusal', 'Matheesha', 'Shakib', 'Litton', 'Taskin', 'Shoriful', 'Sandeep', 'Kushal', 'Rohit', 'Paul', 'Mark', 'George', 'Curtis'];
  const lastNames = ['Kohli', 'Smith', 'Buttler', 'Azam', 'Williamson', 'Stokes', 'Bumrah', 'Starc', 'Khan', 'de Kock', 'Warner', 'Sharma', 'Rahul', 'Pandya', 'Jadeja', 'Afridi', 'Shah', 'Rauf', 'Khan', 'Boult', 'Southee', 'Conway', 'Maxwell', 'Cummins', 'Head', 'Labuschagne', 'Green', 'Brook', 'Wood', 'Rashid', 'Woakes', 'Pooran', 'Russell', 'Hope', 'Hasaranga', 'Mendis', 'Pathirana', 'Al Hasan', 'Das', 'Ahmed', 'Islam', 'Lamichhane', 'Bhurtel', 'Paudel', 'Stirling', 'Adair', 'Dockrell', 'Campher'];

  const squad = [];
  const pickedNames = new Set<string>();

  // Ensure 1 Wicketkeeper, 5 Batsmen, 2 All-Rounders, 4 Bowlers
  const roles: ('Batsman' | 'Bowler' | 'All-Rounder' | 'Wicketkeeper')[] = [
    'Wicketkeeper',
    'Batsman', 'Batsman', 'Batsman', 'Batsman', 'Batsman',
    'All-Rounder', 'All-Rounder',
    'Bowler', 'Bowler', 'Bowler', 'Bowler'
  ];

  for (let i = 0; i < roles.length; i++) {
    let fullName = '';
    do {
      const fn = firstNames[Math.floor(Math.random() * firstNames.length)];
      const ln = lastNames[Math.floor(Math.random() * lastNames.length)];
      fullName = `${fn} ${ln}`;
    } while (pickedNames.has(fullName));

    pickedNames.add(fullName);

    const baseRating = 60 + Math.floor(Math.random() * 30);
    squad.push({
      name: fullName,
      role: roles[i],
      rating: baseRating,
      battingStyle: (Math.random() > 0.8 ? 'Left-hand' : 'Right-hand') as 'Right-hand' | 'Left-hand',
      bowlingStyle: roles[i] === 'Bowler' || roles[i] === 'All-Rounder'
        ? (Math.random() > 0.4 ? 'Right-arm Fast' : 'Right-arm Spin')
        : 'None'
    });
  }

  return squad;
}

export const INITIAL_ACHIEVEMENTS: Achievement[] = [
  { id: 'first_match', title: 'First Class Debut', description: 'Complete your first ever Quick Match or Net Practice session.', iconName: 'Award', isUnlocked: false, rewardCoins: 100 },
  { id: 'first_win', title: 'Winner Chicken', description: 'Win any offline match against the AI.', iconName: 'Trophy', isUnlocked: false, rewardCoins: 150 },
  { id: 'sixer', title: 'Stadium Clearer', description: 'Hit a massive six of 100+ meters.', iconName: 'Zap', isUnlocked: false, rewardCoins: 200 },
  { id: 'century', title: 'Centurion Legend', description: 'Score a century (100 runs) with any single player in a match.', iconName: 'ShieldAlert', isUnlocked: false, rewardCoins: 500 },
  { id: 'half_century', title: 'Fifty Club', description: 'Score a quick fifty (50 runs) in a match.', iconName: 'Flame', isUnlocked: false, rewardCoins: 250 },
  { id: 'five_wickets', title: 'Five-Star Fifer', description: 'Take 5 wickets in an innings with a single bowler.', iconName: 'Target', isUnlocked: false, rewardCoins: 400 },
  { id: 'hattrick', title: 'Hattrick Hero', description: 'Take 3 wickets in 3 consecutive deliveries.', iconName: 'Crown', isUnlocked: false, rewardCoins: 600 },
  { id: 'pro_victory', title: 'Legend Conqueror', description: 'Defeat the AI on Pro, Legendary, or Pro+ difficulty.', iconName: 'Sword', isUnlocked: false, rewardCoins: 350 },
  { id: 'dr_success', title: 'DRS Review Champion', description: 'Overturn an umpire decision using DRS System.', iconName: 'ShieldCheck', isUnlocked: false, rewardCoins: 200 },
  { id: 'store_unlocked', title: 'Bling King', description: 'Unlock your first professional bat or kit in the Store.', iconName: 'ShoppingBag', isUnlocked: false, rewardCoins: 150 }
];

export const STORE_ITEMS: UnlockedItem[] = [
  // Bats
  { id: 'bat_standard', name: 'Standard Willow', category: 'bat', cost: 0, isUnlocked: true, color: '#D4AC0D', assetBonus: '+0% Power' },
  { id: 'bat_english', name: 'English Willow G1', category: 'bat', cost: 500, isUnlocked: false, color: '#F5CBA7', assetBonus: '+5% Bat Power' },
  { id: 'bat_carbon', name: 'Carbon Fiber Exo', category: 'bat', cost: 1200, isUnlocked: false, color: '#5D6D7E', assetBonus: '+12% Bat Power' },
  { id: 'bat_platinum', name: 'Platinum Elite Edition', category: 'bat', cost: 3000, isUnlocked: false, color: '#D5D8DC', assetBonus: '+20% Power & Sweep' },

  // Gloves
  { id: 'gloves_base', name: 'Amateur Pads', category: 'gloves', cost: 0, isUnlocked: true, color: '#FFFFFF', assetBonus: '+0% Grip' },
  { id: 'gloves_pro', name: 'Pro-Grip Aero', category: 'gloves', cost: 400, isUnlocked: false, color: '#2ECC71', assetBonus: '+8% Accuracy' },
  { id: 'gloves_gold', name: 'Gold-Trimmed Aura', category: 'gloves', cost: 1500, isUnlocked: false, color: '#F1C40F', assetBonus: '+15% Swing Control' },

  // Helmets
  { id: 'helmet_standard', name: 'County Protector', category: 'helmet', cost: 0, isUnlocked: true, color: '#2C3E50', assetBonus: '+0% Safety' },
  { id: 'helmet_carbon', name: 'Titanium Cage', category: 'helmet', cost: 800, isUnlocked: false, color: '#34495E', assetBonus: '+10% Defensive Safety' },
  { id: 'helmet_royal', name: 'Imperial Crown Guard', category: 'helmet', cost: 2000, isUnlocked: false, color: '#7D3C98', assetBonus: '+20% Short Ball Focus' },

  // Kits
  { id: 'kit_standard', name: 'Club Whites', category: 'kit', cost: 0, isUnlocked: true, color: '#EAEDED', assetBonus: 'Classic Test Vibe' },
  { id: 'kit_neon', name: 'Neon Blitz Cyber', category: 'kit', cost: 1000, isUnlocked: false, color: '#39FF14', assetBonus: '+5% Running speed' },
  { id: 'kit_gold', name: 'Majestic Gilded Jersey', category: 'kit', cost: 2500, isUnlocked: false, color: '#FFD700', assetBonus: '+10% Fielding Acceleration' },

  // Stadiums
  { id: 'stadium_oval', name: 'The Oval Arena', category: 'stadium', cost: 0, isUnlocked: true, assetBonus: 'Fictional English Stadium' },
  { id: 'stadium_eden', name: 'Eden Palace Stadium', category: 'stadium', cost: 1500, isUnlocked: false, assetBonus: 'Fictional Indian High-Capacity Stadium' },
  { id: 'stadium_mcg', name: 'Melbourne Colosseum', category: 'stadium', cost: 2500, isUnlocked: false, assetBonus: 'Large Australian Ground' }
];

export const DEFAULT_SETTINGS: GameSettings = {
  graphicsQuality: 'High',
  fpsLimit: 60,
  musicVolume: 0.4,
  sfxVolume: 0.6,
  commentaryVolume: 0.7,
  commentaryLanguage: 'English',
  vibration: true,
  colorBlindMode: 'None',
  difficulty: 'Medium',
  stadiumCamera: 'Broadcast'
};

export function getFreshState(): SavedState {
  const freshCareer: PlayerCareer = {
    id: 'career_player',
    name: 'Young Prodigy',
    nationality: 'India',
    battingStyle: 'Right-hand',
    bowlingStyle: 'Right-arm Fast',
    jerseyNumber: 18,
    xp: 0,
    coins: 200, // starting pocket money
    rating: 65,
    skills: {
      battingPower: 55,
      battingTiming: 50,
      bowlingPace: 45,
      bowlingSpin: 40,
      fieldingSpeed: 60
    },
    equipment: {
      bat: 'bat_standard',
      gloves: 'gloves_base',
      helmet: 'helmet_standard',
      kit: 'kit_standard',
      celebration: 'fist_pump'
    },
    stats: {
      matches: 0,
      runs: 0,
      wickets: 0,
      highScore: 0,
      bestBowlingRuns: 0,
      bestBowlingWickets: 0,
      centuries: 0,
      fifties: 0,
      strikeRate: 0,
      economyRate: 0
    }
  };

  return {
    career: freshCareer,
    achievements: INITIAL_ACHIEVEMENTS,
    unlockedStoreIds: ['bat_standard', 'gloves_base', 'helmet_standard', 'kit_standard', 'stadium_oval'],
    activeTournament: null,
    settings: DEFAULT_SETTINGS,
    overallStats: {
      matchesPlayed: 0,
      matchesWon: 0,
      totalRuns: 0,
      totalWickets: 0,
      highestOversScore: 0,
      hundreds: 0,
      fifties: 0
    }
  };
}

class DBManager {
  private cache: SavedState | null = null;

  async loadState(): Promise<SavedState> {
    if (this.cache) return this.cache;

    // Check IndexedDB
    try {
      const state = await this.getIndexedDBState();
      if (state) {
        this.cache = state;
        return state;
      }
    } catch (e) {
      console.warn("IndexedDB load failed, falling back to localStorage", e);
    }

    // Try LocalStorage
    try {
      const lsStr = localStorage.getItem('championship_cricket_save');
      if (lsStr) {
        const parsed = JSON.parse(lsStr);
        // Basic schema check
        if (parsed && parsed.career && parsed.settings) {
          this.cache = parsed;
          return parsed;
        }
      }
    } catch (e) {
      console.warn("LocalStorage load failed", e);
    }

    // Default state if nothing found
    const defaultState = getFreshState();
    this.cache = defaultState;
    await this.saveState(defaultState);
    return defaultState;
  }

  async saveState(state: SavedState): Promise<boolean> {
    this.cache = state;

    // Save LocalStorage (Sync Fallback)
    try {
      localStorage.setItem('championship_cricket_save', JSON.stringify(state));
    } catch (e) {
      console.warn("LocalStorage save failed", e);
    }

    // Save IndexedDB (Async primary)
    try {
      return await this.saveIndexedDBState(state);
    } catch (e) {
      console.warn("IndexedDB save failed", e);
      return false;
    }
  }

  exportState(state: SavedState): string {
    try {
      // Simple custom encryption wrapper to prevent raw editing (anti-cheat logic)
      const plainText = JSON.stringify(state);
      const encoded = btoa(encodeURIComponent(plainText));
      return `CHAMP_CRICKET_BACKUP_${encoded}`;
    } catch (e) {
      console.error("Export encryption failed", e);
      return '';
    }
  }

  importState(encryptedStr: string): SavedState | null {
    try {
      if (!encryptedStr.startsWith('CHAMP_CRICKET_BACKUP_')) return null;
      const encoded = encryptedStr.replace('CHAMP_CRICKET_BACKUP_', '');
      const plainText = decodeURIComponent(atob(encoded));
      const parsed = JSON.parse(plainText) as SavedState;
      if (parsed && parsed.career && parsed.settings) {
        this.saveState(parsed);
        return parsed;
      }
      return null;
    } catch (e) {
      console.error("Import decryption failed", e);
      return null;
    }
  }

  // --- Core IndexedDB Low-Level Implementation ---
  private getIndexedDBState(): Promise<SavedState | null> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        reject(request.error);
      };

      request.onsuccess = () => {
        const db = request.result;
        try {
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            resolve(null);
            return;
          }
          const transaction = db.transaction(STORE_NAME, 'readonly');
          const store = transaction.objectStore(STORE_NAME);
          const getReq = store.get('saved_data');

          getReq.onsuccess = () => {
            resolve(getReq.result || null);
          };

          getReq.onerror = () => {
            reject(getReq.error);
          };
        } catch (err) {
          reject(err);
        }
      };

      request.onupgradeneeded = (e) => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
    });
  }

  private saveIndexedDBState(state: SavedState): Promise<boolean> {
    return new Promise((resolve) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        resolve(false);
      };

      request.onsuccess = () => {
        const db = request.result;
        try {
          const transaction = db.transaction(STORE_NAME, 'readwrite');
          const store = transaction.objectStore(STORE_NAME);
          const putReq = store.put(state, 'saved_data');

          putReq.onsuccess = () => {
            resolve(true);
          };

          putReq.onerror = () => {
            resolve(false);
          };
        } catch (err) {
          resolve(false);
        }
      };

      request.onupgradeneeded = (e) => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
    });
  }
}

export const dbManager = new DBManager();
