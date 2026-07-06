import React, { useState } from 'react';
import { SavedState, UnlockedItem } from '../types';
import { STORE_ITEMS } from '../lib/db';
import { sound } from '../lib/audio';
import { ShoppingBag, Coins, Check, Lock, Award } from 'lucide-react';

interface StoreScreenProps {
  state: SavedState;
  onUpdateState: (newState: SavedState) => void;
}

export const StoreScreen: React.FC<StoreScreenProps> = ({ state, onUpdateState }) => {
  const [activeTab, setActiveTab] = useState<'all' | 'bat' | 'gloves' | 'helmet' | 'kit' | 'stadium'>('all');
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const coins = state.career.coins;

  // Compile list of store items with real unlocked states from saved ID records
  const items: UnlockedItem[] = STORE_ITEMS.map((item) => ({
    ...item,
    isUnlocked: state.unlockedStoreIds.includes(item.id)
  }));

  const filteredItems = activeTab === 'all' ? items : items.filter((item) => item.category === activeTab);

  const handlePurchase = (item: UnlockedItem) => {
    sound.playClick();
    if (item.isUnlocked) {
      // Equip item
      const updatedCareer = { ...state.career };
      if (item.category === 'bat') updatedCareer.equipment.bat = item.id;
      if (item.category === 'gloves') updatedCareer.equipment.gloves = item.id;
      if (item.category === 'helmet') updatedCareer.equipment.helmet = item.id;
      if (item.category === 'kit') updatedCareer.equipment.kit = item.id;

      // Check if unlocking first_item achievement
      let updatedAchievements = [...state.achievements];
      const achieve = updatedAchievements.find(a => a.id === 'store_unlocked');
      if (achieve && !achieve.isUnlocked) {
        achieve.isUnlocked = true;
        achieve.unlockedAt = new Date().toISOString();
        updatedCareer.coins += achieve.rewardCoins;
        updatedCareer.xp += 100;
        setMessage({ text: `Equipped! Achievement Unlocked: ${achieve.title}! +${achieve.rewardCoins} coins!`, isError: false });
        sound.playCrowdCheer('medium');
      } else {
        setMessage({ text: `Successfully equipped ${item.name}!`, isError: false });
      }

      onUpdateState({
        ...state,
        career: updatedCareer,
        achievements: updatedAchievements
      });
      return;
    }

    if (coins < item.cost) {
      setMessage({ text: `Insufficient coins! Keep playing tournaments to earn more.`, isError: true });
      return;
    }

    // Purchase item
    const newCoins = coins - item.cost;
    const newUnlockedList = [...state.unlockedStoreIds, item.id];
    
    // Auto equip upon purchase
    const updatedCareer = { ...state.career, coins: newCoins };
    if (item.category === 'bat') updatedCareer.equipment.bat = item.id;
    if (item.category === 'gloves') updatedCareer.equipment.gloves = item.id;
    if (item.category === 'helmet') updatedCareer.equipment.helmet = item.id;
    if (item.category === 'kit') updatedCareer.equipment.kit = item.id;

    // Check achievement
    let updatedAchievements = [...state.achievements];
    const achieve = updatedAchievements.find(a => a.id === 'store_unlocked');
    if (achieve && !achieve.isUnlocked) {
      achieve.isUnlocked = true;
      achieve.unlockedAt = new Date().toISOString();
      updatedCareer.coins += achieve.rewardCoins;
      updatedCareer.xp += 100;
      sound.playCrowdCheer('medium');
    }

    setMessage({ text: `Congratulations! Unlocked and equipped ${item.name}!`, isError: false });
    sound.playWhistle();

    onUpdateState({
      ...state,
      career: updatedCareer,
      unlockedStoreIds: newUnlockedList,
      achievements: updatedAchievements
    });
  };

  const getEquippedStatus = (item: UnlockedItem) => {
    const eq = state.career.equipment;
    if (item.category === 'bat' && eq.bat === item.id) return true;
    if (item.category === 'gloves' && eq.gloves === item.id) return true;
    if (item.category === 'helmet' && eq.helmet === item.id) return true;
    if (item.category === 'kit' && eq.kit === item.id) return true;
    return false;
  };

  const tabs: { id: typeof activeTab; label: string }[] = [
    { id: 'all', label: 'All Items' },
    { id: 'bat', label: 'Bats' },
    { id: 'gloves', label: 'Gloves' },
    { id: 'helmet', label: 'Helmets' },
    { id: 'kit', label: 'Kits' },
    { id: 'stadium', label: 'Stadiums' }
  ];

  return (
    <div className="w-full max-w-5xl mx-auto p-6 bg-slate-900/85 backdrop-blur-md rounded-2xl border border-slate-700 shadow-2xl text-white overflow-y-auto max-h-[85vh]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between border-b border-slate-800 pb-4 mb-6 gap-4">
        <div className="flex items-center gap-3">
          <ShoppingBag className="w-8 h-8 text-amber-400" />
          <div>
            <h2 className="text-3xl font-bold tracking-tight">CLUB LOCKER STORE</h2>
            <p className="text-xs text-slate-400 font-mono">UNLOCK EXCLUSIVE HIGH-QUALITY GEAR</p>
          </div>
        </div>

        <div className="flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl shadow-inner">
          <Coins className="w-5 h-5 text-amber-400 fill-amber-400/20" />
          <span className="font-mono text-xl font-bold text-amber-300">{coins}</span>
          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold ml-1">Coins</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => { sound.playClick(); setActiveTab(tab.id); }}
            className={`px-4 py-2 rounded-lg font-medium transition text-sm ${
              activeTab === tab.id
                ? 'bg-amber-500 text-slate-950 font-bold shadow-lg shadow-amber-500/20'
                : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Purchase feedback banner */}
      {message && (
        <div
          className={`p-4 mb-6 rounded-xl border text-sm font-medium flex items-center justify-between animate-fadeIn ${
            message.isError
              ? 'bg-red-500/15 border-red-500/30 text-red-300'
              : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            <span>{message.text}</span>
          </div>
          <button
            onClick={() => setMessage(null)}
            className="text-xs underline hover:no-underline text-slate-400 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredItems.map((item) => {
          const isEquipped = getEquippedStatus(item);
          
          return (
            <div
              key={item.id}
              className={`group relative flex flex-col justify-between bg-slate-800/40 border p-5 rounded-xl transition-all hover:-translate-y-1 hover:shadow-xl ${
                isEquipped
                  ? 'border-amber-500 bg-amber-500/[0.02]'
                  : item.isUnlocked
                  ? 'border-slate-700 hover:border-slate-500'
                  : 'border-slate-800/80 bg-slate-950/20 opacity-85 hover:opacity-100'
              }`}
            >
              {/* Category indicator & Unlocked Badge */}
              <div className="flex justify-between items-center mb-4">
                <span className="text-[10px] uppercase font-mono tracking-widest text-slate-500 bg-slate-900/60 px-2 py-0.5 rounded-full">
                  {item.category}
                </span>

                {isEquipped ? (
                  <span className="text-[10px] font-bold text-amber-400 flex items-center gap-1 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                    <Check className="w-3 h-3" /> EQUIPPED
                  </span>
                ) : item.isUnlocked ? (
                  <span className="text-[10px] font-semibold text-slate-400 bg-slate-900 px-2.5 py-0.5 rounded-full">
                    OWNED
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1 bg-slate-900 px-2.5 py-0.5 rounded-full">
                    <Lock className="w-2.5 h-2.5" /> LOCKED
                  </span>
                )}
              </div>

              {/* Decorative Vector box for item visual preview */}
              <div className="h-28 flex items-center justify-center bg-slate-950/35 rounded-lg mb-4 border border-slate-800/60 relative overflow-hidden">
                <div
                  className="absolute w-12 h-12 rounded-full blur-xl opacity-35"
                  style={{ backgroundColor: item.color || '#E2E8F0' }}
                />
                <ShoppingBag
                  className="w-12 h-12 stroke-1 group-hover:scale-110 transition-transform duration-300"
                  style={{ color: item.color || '#94A3B8' }}
                />
              </div>

              {/* Description */}
              <div>
                <h3 className="text-lg font-bold text-slate-100 tracking-tight group-hover:text-amber-300 transition-colors">
                  {item.name}
                </h3>
                <p className="text-xs text-sky-400 font-mono mt-1 mb-5">
                  {item.assetBonus || 'Fictional stadium layout'}
                </p>
              </div>

              {/* Buy / Equip Button */}
              <button
                onClick={() => handlePurchase(item)}
                className={`w-full py-2.5 rounded-lg font-bold transition flex items-center justify-center gap-2 text-sm ${
                  isEquipped
                    ? 'bg-amber-500/10 border border-amber-500/30 text-amber-300 cursor-default'
                    : item.isUnlocked
                    ? 'bg-slate-700 hover:bg-slate-600 text-white shadow-md'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/10'
                }`}
              >
                {isEquipped ? (
                  <>Ready In Locker</>
                ) : item.isUnlocked ? (
                  <>Equip Gear</>
                ) : (
                  <>
                    <Coins className="w-4 h-4 fill-slate-950/20" /> Buy for {item.cost}
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
