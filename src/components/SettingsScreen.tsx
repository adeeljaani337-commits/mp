import React, { useState } from 'react';
import { GameSettings, SavedState } from '../types';
import { sound } from '../lib/audio';
import { dbManager } from '../lib/db';
import { Volume2, Shield, Eye, ShieldCheck, Download, Upload, RefreshCw } from 'lucide-react';

interface SettingsScreenProps {
  settings: GameSettings;
  onSaveSettings: (newSettings: GameSettings) => void;
  fullState: SavedState;
  onImportState: (newState: SavedState) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onSaveSettings,
  fullState,
  onImportState,
}) => {
  const [localSettings, setLocalSettings] = useState<GameSettings>({ ...settings });
  const [importText, setImportText] = useState('');
  const [backupString, setBackupString] = useState('');
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');

  const handleChange = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    const updated = { ...localSettings, [key]: value };
    setLocalSettings(updated);
    onSaveSettings(updated);

    // Apply audio volumes instantly
    if (key === 'musicVolume' || key === 'sfxVolume') {
      sound.setVolumes(1.0, updated.sfxVolume, updated.musicVolume);
      if (key === 'musicVolume') {
        sound.stopLobbyMusic();
        sound.startLobbyMusic();
      }
    }
  };

  const handleExport = () => {
    sound.playClick();
    const enc = dbManager.exportState(fullState);
    setBackupString(enc);
    navigator.clipboard.writeText(enc);
    alert("Encrypted backup string generated and copied to clipboard!");
  };

  const handleImport = () => {
    sound.playClick();
    setImportError('');
    setImportSuccess('');
    if (!importText.trim()) {
      setImportError("Please paste a valid backup code first.");
      return;
    }
    const imported = dbManager.importState(importText.trim());
    if (imported) {
      onImportState(imported);
      setImportSuccess("Game state successfully restored from backup!");
      setImportText('');
    } else {
      setImportError("Invalid or corrupted backup code. Please verify.");
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-700 shadow-2xl text-white overflow-y-auto max-h-[85vh] scrollbar-thin">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
        <h2 className="text-3xl font-bold font-sans tracking-tight text-amber-400 flex items-center gap-3">
          <Shield className="w-8 h-8 text-amber-400" />
          SYSTEM SETTINGS
        </h2>
        <span className="text-xs font-mono text-slate-400">BUILD V3.2.1-OFFLINE</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Graphics & Gameplay Settings */}
        <div className="space-y-6">
          <h3 className="text-lg font-semibold text-slate-300 border-b border-slate-800 pb-2 flex items-center gap-2">
            <Eye className="w-5 h-5 text-sky-400" /> Graphics & Performance
          </h3>

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Graphics Preset</label>
            <div className="grid grid-cols-3 gap-2">
              {['Low', 'Medium', 'High'].map((preset) => (
                <button
                  key={preset}
                  onClick={() => { sound.playClick(); handleChange('graphicsQuality', preset as any); }}
                  className={`py-2 px-4 rounded-lg font-medium border transition-all text-sm ${
                    localSettings.graphicsQuality === preset
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300 shadow-lg shadow-amber-500/10'
                      : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-1">Adjusts stadium crowd rendering density and light filters.</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Target FPS Locker</label>
            <div className="grid grid-cols-3 gap-2">
              {[30, 60, 120].map((fps) => (
                <button
                  key={fps}
                  onClick={() => { sound.playClick(); handleChange('fpsLimit', fps as any); }}
                  className={`py-2 px-4 rounded-lg font-medium border transition-all text-sm ${
                    localSettings.fpsLimit === fps
                      ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                      : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {fps} FPS
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Colorblind Filters</label>
            <select
              value={localSettings.colorBlindMode}
              onChange={(e) => handleChange('colorBlindMode', e.target.value as any)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-300 focus:outline-none focus:border-amber-500"
            >
              <option value="None">None (Standard Display)</option>
              <option value="Protanopia">Protanopia (Red-Blind)</option>
              <option value="Deuteranopia">Deuteranopia (Green-Blind)</option>
              <option value="Tritanopia">Tritanopia (Blue-Blind)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Default Camera Mode</label>
            <select
              value={localSettings.stadiumCamera}
              onChange={(e) => handleChange('stadiumCamera', e.target.value as any)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-300 focus:outline-none focus:border-amber-500"
            >
              <option value="Broadcast">Broadcast TV View</option>
              <option value="Behind-Batsman">Behind Batsman (Pro Play)</option>
              <option value="Bowler-End">Bowler End View</option>
              <option value="Dynamic">Dynamic Action Cam</option>
            </select>
          </div>
        </div>

        {/* Audio & Difficulty Settings */}
        <div className="space-y-6">
          <h3 className="text-lg font-semibold text-slate-300 border-b border-slate-800 pb-2 flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-amber-400" /> Audio Mixer & Engine
          </h3>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm text-slate-400 mb-1">
                <span>Music Volume</span>
                <span>{Math.round(localSettings.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={localSettings.musicVolume}
                onChange={(e) => handleChange('musicVolume', parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-sm text-slate-400 mb-1">
                <span>Sound FX Volume</span>
                <span>{Math.round(localSettings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={localSettings.sfxVolume}
                onChange={(e) => handleChange('sfxVolume', parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-sm text-slate-400 mb-1">
                <span>Commentary Volume</span>
                <span>{Math.round(localSettings.commentaryVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={localSettings.commentaryVolume}
                onChange={(e) => handleChange('commentaryVolume', parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Commentary Audio Language</label>
            <select
              value={localSettings.commentaryLanguage}
              onChange={(e) => handleChange('commentaryLanguage', e.target.value as any)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-300 focus:outline-none focus:border-amber-500"
            >
              <option value="English">English Broadcast</option>
              <option value="Hindi">Hindi (हिन्दी) Commentary</option>
              <option value="Spanish">Spanish (Español) Narrator</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Gameplay Difficulty</label>
            <select
              value={localSettings.difficulty}
              onChange={(e) => handleChange('difficulty', e.target.value as any)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-300 focus:outline-none"
            >
              <option value="Easy">Easy (Slower deliveries, generous hit window)</option>
              <option value="Medium">Medium (Standard offline experience)</option>
              <option value="Hard">Hard (Smart fielding AI, faster swing)</option>
              <option value="Pro">Pro (Highly competitive bowlling lines)</option>
              <option value="Legendary">Legendary (Ultra-realistic timing required)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Backup, Anti-Cheat, and Restore (IndexedDB Integration) */}
      <div className="mt-8 border-t border-slate-800 pt-6">
        <h3 className="text-lg font-semibold text-slate-300 border-b border-slate-800 pb-2 mb-4 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-400" /> Save Management & Backup Restore
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-slate-400 flex items-center gap-2">
              <Download className="w-4 h-4" /> Export Offline State
            </h4>
            <p className="text-xs text-slate-500">
              Generate an encrypted, tamper-resistant text backup. Safe to paste anywhere to resume your career or achievements on any device.
            </p>
            <button
              onClick={handleExport}
              className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold transition"
            >
              Copy Encrypted Save Code
            </button>
            {backupString && (
              <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800">
                <textarea
                  readOnly
                  value={backupString}
                  rows={2}
                  className="w-full bg-transparent font-mono text-[10px] text-emerald-400 border-0 p-0 focus:outline-none focus:ring-0 resize-none"
                />
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-slate-400 flex items-center gap-2">
              <Upload className="w-4 h-4" /> Import Backup State
            </h4>
            <p className="text-xs text-slate-500">
              Paste your saved backup string below to instantly load and restore your domestic and career progress.
            </p>
            <input
              type="text"
              placeholder="Paste encrypted backup string here..."
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-300 focus:outline-none focus:border-sky-500 font-mono"
            />
            <button
              onClick={handleImport}
              className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-semibold transition"
            >
              Restore State Now
            </button>

            {importError && <p className="text-xs text-red-400 font-medium">{importError}</p>}
            {importSuccess && <p className="text-xs text-emerald-400 font-medium">{importSuccess}</p>}
          </div>
        </div>
      </div>
    </div>
  );
};
