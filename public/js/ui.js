import { LEVELS } from './levels.js';
import { audio } from './audio.js';

const STORAGE_UNLOCKED_KEY = 'contra_vanguard_unlocked_sector';
const STORAGE_CLEARED_KEY = 'contra_vanguard_cleared_sectors';

export class UIManager {
  constructor(engine, network) {
    this.engine = engine;
    this.network = network;

    this.selectedLevelId = 1;
    this.unlockAll = false;
    this.unlockedUpTo = this._loadUnlockedUpTo();
    this.clearedSectors = this._loadClearedSectors();

    this._cacheElements();
    this._bindEvents();
    this.renderSectorMap();
    this.showScreen('menu-screen');
  }

  _loadUnlockedUpTo() {
    const raw = parseInt(localStorage.getItem(STORAGE_UNLOCKED_KEY) || '1', 10);
    return Number.isFinite(raw) ? Math.max(1, Math.min(LEVELS.length, raw)) : 1;
  }

  _loadClearedSectors() {
    try {
      const arr = JSON.parse(localStorage.getItem(STORAGE_CLEARED_KEY) || '[]');
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  _saveProgress(clearedId) {
    this.clearedSectors.add(clearedId);
    if (clearedId + 1 > this.unlockedUpTo) {
      this.unlockedUpTo = Math.min(LEVELS.length, clearedId + 1);
    }
    localStorage.setItem(STORAGE_UNLOCKED_KEY, String(this.unlockedUpTo));
    localStorage.setItem(STORAGE_CLEARED_KEY, JSON.stringify([...this.clearedSectors]));
    this.renderSectorMap();
  }

  _cacheElements() {
    const $ = (id) => document.getElementById(id);

    this.screens = {
      'menu-screen': $('menu-screen'),
      'campaign-screen': $('campaign-screen'),
      'briefing-screen': $('briefing-screen'),
      'pause-screen': $('pause-screen'),
      'level-clear-screen': $('level-clear-screen'),
      'victory-screen': $('victory-screen'),
      'gameover-screen': $('gameover-screen'),
    };

    // Menu & Online Lobby
    this.modeSelector = $('mode-selector');
    this.btnModeLocal = $('btn-mode-local');
    this.btnModeOnline = $('btn-mode-online');
    this.btnModeSolo = $('btn-mode-solo');
    this.onlineLobby = $('online-lobby');
    this.btnOnlineBack = $('btn-online-back');
    this.btnCreateRoom = $('btn-create-room');
    this.inputRoomCode = $('input-room-code');
    this.btnJoinRoom = $('btn-join-room');
    this.roomStatus = $('room-status');
    this.btnCampaignMap = $('btn-campaign-map');
    this.btnMenuSettings = $('btn-menu-settings');

    // Campaign Holo-Map
    this.campaignModeBadge = $('campaign-mode-badge');
    this.toggleUnlockAll = $('toggle-unlock-all');
    this.btnCampaignBack = $('btn-campaign-back');
    this.sectorGrid = $('sector-grid');

    // Briefing
    this.briefingSectorCode = $('briefing-sector-code');
    this.briefingTitle = $('briefing-title');
    this.briefingSubtitle = $('briefing-subtitle');
    this.briefingText = $('briefing-text');
    this.briefingObjective = $('briefing-objective');
    this.briefingBossName = $('briefing-boss-name');
    this.btnBriefingBack = $('btn-briefing-back');
    this.btnLaunchMission = $('btn-launch-mission');

    // HUD
    this.hud = $('hud');
    this.hudSectorLabel = $('hud-sector-label');
    this.hudScore = $('hud-score');
    this.hudProgressFill = $('hud-progress-fill');
    this.hudObjectiveText = $('hud-objective-text');
    this.hudCombo = $('hud-combo');
    this.comboCount = $('combo-count');
    this.bossHud = $('boss-hud');
    this.bossName = $('boss-name');
    this.bossTitle = $('boss-title');
    this.bossHpText = $('boss-hp-text');
    this.bossHpFill = $('boss-hp-fill');
    this.btnHudPause = $('btn-hud-pause');

    this.p1Hud = {
      name: $('p1-name'),
      lives: $('p1-lives'),
      hpFill: $('p1-hp-fill'),
      hpText: $('p1-hp-text'),
      shieldFill: $('p1-shield-fill'),
      shieldText: $('p1-shield-text'),
      odFill: $('p1-overdrive-fill'),
      odText: $('p1-overdrive-text'),
      weapon: $('p1-weapon-name'),
      weaponEmblem: $('p1-weapon-emblem'),
      ammo: $('p1-ammo'),
      downed: $('p1-downed-banner'),
    };
    this.p2Hud = {
      name: $('p2-name'),
      lives: $('p2-lives'),
      hpFill: $('p2-hp-fill'),
      hpText: $('p2-hp-text'),
      shieldFill: $('p2-shield-fill'),
      shieldText: $('p2-shield-text'),
      odFill: $('p2-overdrive-fill'),
      odText: $('p2-overdrive-text'),
      weapon: $('p2-weapon-name'),
      weaponEmblem: $('p2-weapon-emblem'),
      ammo: $('p2-ammo'),
      downed: $('p2-downed-banner'),
    };

    // Pause / Settings
    this.btnResume = $('btn-resume');
    this.diffButtons = [
      $('diff-recruit'),
      $('diff-vanguard'),
      $('diff-legend'),
    ].filter(Boolean);
    this.toggleAutoAim = $('toggle-auto-aim');
    this.sliderMusicVol = $('slider-music-vol');
    this.sliderSfxVol = $('slider-sfx-vol');
    this.toggleMute = $('toggle-mute');
    this.btnQuitToMenu = $('btn-quit-to-menu');
    this.btnQuitToMap = $('btn-quit-to-map');
    this.btnRestartSector = $('btn-restart-sector');

    // Results
    this.clearSectorTitle = $('clear-sector-title');
    this.clearTime = $('clear-time');
    this.clearKills = $('clear-kills');
    this.clearCombo = $('clear-combo');
    this.clearScore = $('clear-score');
    this.btnClearMap = $('btn-clear-map');
    this.btnNextSector = $('btn-next-sector');

    this.victoryScore = $('victory-score');
    this.victoryKills = $('victory-kills');
    this.btnVictoryMap = $('btn-victory-map');
    this.btnVictoryMenu = $('btn-victory-menu');

    this.gameoverSector = $('gameover-sector');
    this.gameoverScore = $('gameover-score');
    this.btnGameoverMenu = $('btn-gameover-menu');
    this.btnRetrySector = $('btn-retry-sector');
  }

  _bindEvents() {
    const click = (el, fn) => {
      if (!el) return;
      el.addEventListener('click', () => {
        audio.init();
        audio.playUiClick();
        fn();
      });
    };

    // Mode Selection
    click(this.btnModeLocal, () => {
      this.engine.setMode('local');
      this._updateModeBadge();
      this.showScreen('campaign-screen');
    });

    click(this.btnModeSolo, () => {
      this.engine.setMode('solo_ai');
      this._updateModeBadge();
      this.showScreen('campaign-screen');
    });

    click(this.btnModeOnline, () => {
      this.engine.setMode('online');
      this._updateModeBadge();
      if (this.modeSelector) this.modeSelector.classList.add('hidden');
      if (this.onlineLobby) this.onlineLobby.classList.remove('hidden');
    });

    click(this.btnOnlineBack, () => {
      if (this.onlineLobby) this.onlineLobby.classList.add('hidden');
      if (this.modeSelector) this.modeSelector.classList.remove('hidden');
    });

    click(this.btnCreateRoom, () => {
      this.setRoomStatus('Connecting to tactical relay...');
      this.network.createRoom();
    });

    click(this.btnJoinRoom, () => {
      const code = (this.inputRoomCode?.value || '').trim().toUpperCase();
      if (code.length !== 4) {
        this.setRoomStatus('Enter a valid 4-character room code.', true);
        return;
      }
      this.setRoomStatus(`Joining room ${code}...`);
      this.network.joinRoom(code);
    });

    click(this.btnCampaignMap, () => {
      this._updateModeBadge();
      this.showScreen('campaign-screen');
    });

    click(this.btnMenuSettings, () => {
      this.showScreen('pause-screen');
    });

    // Campaign Holo-Map
    if (this.toggleUnlockAll) {
      this.toggleUnlockAll.addEventListener('change', (e) => {
        this.unlockAll = Boolean(e.target.checked);
        audio.playUiClick();
        this.renderSectorMap();
      });
    }

    click(this.btnCampaignBack, () => {
      this.showScreen('menu-screen');
    });

    // Briefing
    click(this.btnBriefingBack, () => {
      this.showScreen('campaign-screen');
    });

    click(this.btnLaunchMission, () => {
      this.launchMission(this.selectedLevelId);
    });

    // HUD Pause
    click(this.btnHudPause, () => {
      this.togglePause();
    });

    // Pause / Settings
    click(this.btnResume, () => {
      if (this.engine.state === 'paused') {
        this.engine.resume();
        this.hideAllScreens();
        this.setHudVisible(true);
      } else {
        this.showScreen('menu-screen');
      }
    });

    for (const btn of this.diffButtons) {
      click(btn, () => {
        const diff = btn.dataset.difficulty;
        this.engine.setDifficulty(diff);
        for (const b of this.diffButtons) {
          b.classList.toggle('active', b === btn);
        }
      });
    }

    if (this.toggleAutoAim) {
      this.toggleAutoAim.addEventListener('change', (e) => {
        this.engine.setAutoAim(e.target.checked);
      });
    }

    if (this.sliderMusicVol) {
      this.sliderMusicVol.addEventListener('input', (e) => {
        audio.setMusicVolume(Number(e.target.value) / 100);
      });
    }

    if (this.sliderSfxVol) {
      this.sliderSfxVol.addEventListener('input', (e) => {
        audio.setSfxVolume(Number(e.target.value) / 100);
      });
    }

    if (this.toggleMute) {
      this.toggleMute.addEventListener('change', (e) => {
        audio.setMuted(e.target.checked);
      });
    }

    click(this.btnQuitToMenu, () => {
      this.engine.stop();
      this.setHudVisible(false);
      this.showScreen('menu-screen');
    });

    click(this.btnQuitToMap, () => {
      this.engine.stop();
      this.setHudVisible(false);
      this.showScreen('campaign-screen');
    });

    click(this.btnRestartSector, () => {
      this.launchMission(this.selectedLevelId);
    });

    // Results
    click(this.btnClearMap, () => {
      this.engine.stop();
      this.setHudVisible(false);
      this.showScreen('campaign-screen');
    });

    click(this.btnNextSector, () => {
      const nextId = Math.min(LEVELS.length, this.selectedLevelId + 1);
      this.openBriefing(nextId);
    });

    click(this.btnVictoryMap, () => {
      this.engine.stop();
      this.setHudVisible(false);
      this.showScreen('campaign-screen');
    });

    click(this.btnVictoryMenu, () => {
      this.engine.stop();
      this.setHudVisible(false);
      this.showScreen('menu-screen');
    });

    click(this.btnGameoverMenu, () => {
      this.engine.stop();
      this.setHudVisible(false);
      this.showScreen('menu-screen');
    });

    click(this.btnRetrySector, () => {
      this.launchMission(this.selectedLevelId);
    });
  }

  _updateModeBadge() {
    if (!this.campaignModeBadge) return;
    const labels = {
      local: 'MODE: 2P LOCAL',
      online: 'MODE: 2P ONLINE',
      solo_ai: 'MODE: 1P + AI WINGMAN',
    };
    this.campaignModeBadge.textContent = labels[this.engine.mode] || 'MODE: 2P LOCAL';
  }

  setRoomStatus(msg, isError = false) {
    if (!this.roomStatus) return;
    this.roomStatus.textContent = msg;
    this.roomStatus.style.color = isError ? '#ff3d5a' : '#00e5ff';
  }

  showScreen(id) {
    for (const [key, el] of Object.entries(this.screens)) {
      if (!el) continue;
      el.classList.toggle('active', key === id);
    }
  }

  hideAllScreens() {
    for (const el of Object.values(this.screens)) {
      if (el) el.classList.remove('active');
    }
  }

  setHudVisible(visible) {
    if (this.hud) {
      this.hud.classList.toggle('hidden', !visible);
    }
  }

  togglePause() {
    if (this.engine.state === 'playing') {
      this.engine.pause();
      this.showScreen('pause-screen');
    } else if (this.engine.state === 'paused') {
      this.engine.resume();
      this.hideAllScreens();
    }
  }

  renderSectorMap() {
    if (!this.sectorGrid) return;
    this.sectorGrid.innerHTML = '';

    const MAP_PINS = [
      ['13.2%', '71.8%'],
      ['21.4%', '58.3%'],
      ['28.6%', '45.4%'],
      ['40.5%', '32.4%'],
      ['51.4%', '39.8%'],
      ['57.7%', '27.4%'],
      ['61.4%', '52.8%'],
      ['69.5%', '67.6%'],
      ['75.9%', '45.4%'],
      ['80.5%', '52.8%'],
    ];

    for (let i = 0; i < LEVELS.length; i++) {
      const lvl = LEVELS[i];
      const unlocked = this.unlockAll || lvl.id <= this.unlockedUpTo;
      const cleared = this.clearedSectors.has(lvl.id);
      const [left, top] = MAP_PINS[i] || ['50%', '50%'];

      const card = document.createElement('button');
      card.className = 'sector-card map-pin';
      card.style.left = left;
      card.style.top = top;
      if (!unlocked) card.classList.add('locked');
      if (cleared) card.classList.add('cleared');

      card.innerHTML = `
        <span class="sector-code">${lvl.code}</span>
        <span class="sector-name">${lvl.name}</span>
        <span class="sector-status">${cleared ? 'CLEARED' : unlocked ? 'DEPLOY' : 'LOCKED'}</span>
      `;

      if (unlocked) {
        card.addEventListener('click', () => {
          audio.init();
          audio.playUiClick();
          this.openBriefing(lvl.id);
        });
      }

      this.sectorGrid.appendChild(card);
    }
  }

  openBriefing(levelId) {
    const lvl = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    this.selectedLevelId = lvl.id;

    if (this.briefingSectorCode) this.briefingSectorCode.textContent = lvl.code;
    if (this.briefingTitle) this.briefingTitle.textContent = lvl.name.toUpperCase();
    if (this.briefingSubtitle) this.briefingSubtitle.textContent = lvl.subtitle.toUpperCase();
    if (this.briefingText) this.briefingText.textContent = lvl.briefing;
    if (this.briefingObjective) this.briefingObjective.textContent = lvl.objective;
    if (this.briefingBossName) {
      this.briefingBossName.textContent = lvl.boss ? `${lvl.boss.name} (${lvl.boss.title})` : 'UNKNOWN';
    }

    this.showScreen('briefing-screen');
  }

  launchMission(levelId) {
    this.selectedLevelId = levelId || this.selectedLevelId;
    this.hideAllScreens();
    this.setHudVisible(true);
    this.engine.startLevel(this.selectedLevelId);

    // If online host, notify guest to start same level
    if (this.engine.mode === 'online' && this.engine.localPlayerId === 1) {
      this.network.sendStartLevel(this.selectedLevelId);
    }
  }

  updateHud(data) {
    if (!data) return;
    if (this.hudSectorLabel) this.hudSectorLabel.textContent = data.sectorLabel;
    if (this.hudScore) this.hudScore.textContent = String(data.score).padStart(6, '0');
    if (this.hudProgressFill) this.hudProgressFill.style.width = `${Math.round(data.progress * 100)}%`;
    if (this.hudObjectiveText) this.hudObjectiveText.textContent = data.objective;

    if (this.hudCombo && this.comboCount) {
      if (data.combo >= 2) {
        this.hudCombo.classList.remove('hidden');
        this.comboCount.textContent = `${data.combo}x`;
      } else {
        this.hudCombo.classList.add('hidden');
      }
    }

    const updatePlayerHud = (hud, p) => {
      if (!p) return;
      if (hud.name) hud.name.textContent = p.name.toUpperCase();
      if (hud.lives) hud.lives.textContent = `×${Math.max(0, p.lives)}`;
      if (hud.hpFill) hud.hpFill.style.width = `${Math.round((p.hp / Math.max(1, p.maxHp)) * 100)}%`;
      if (hud.hpText) hud.hpText.textContent = String(p.hp);
      if (hud.shieldFill) hud.shieldFill.style.width = `${Math.round((p.shield / Math.max(1, p.maxShield)) * 100)}%`;
      if (hud.shieldText) hud.shieldText.textContent = String(p.shield);
      if (hud.odFill) hud.odFill.style.width = `${Math.min(100, p.overdrive)}%`;
      if (hud.odText) hud.odText.textContent = `${Math.min(100, p.overdrive)}%`;
      if (hud.weapon) hud.weapon.textContent = p.weaponName.toUpperCase();
      if (hud.weaponEmblem && p.weaponCode) hud.weaponEmblem.textContent = p.weaponCode;
      if (hud.ammo) hud.ammo.textContent = p.ammo;
      if (hud.downed) hud.downed.classList.toggle('hidden', !p.downed);
    };

    updatePlayerHud(this.p1Hud, data.p1);
    updatePlayerHud(this.p2Hud, data.p2);

    if (this.bossHud) {
      if (data.boss) {
        this.bossHud.classList.remove('hidden');
        if (this.bossName) this.bossName.textContent = data.boss.name.toUpperCase();
        if (this.bossTitle) this.bossTitle.textContent = data.boss.title.toUpperCase();
        const pct = Math.max(0, Math.round((data.boss.hp / Math.max(1, data.boss.maxHp)) * 100));
        if (this.bossHpText) this.bossHpText.textContent = `${pct}%`;
        if (this.bossHpFill) this.bossHpFill.style.width = `${pct}%`;
      } else {
        this.bossHud.classList.add('hidden');
      }
    }
  }

  onLevelClear(stats) {
    this._saveProgress(stats.levelId);
    if (this.clearSectorTitle) this.clearSectorTitle.textContent = `${stats.levelName.toUpperCase()} CLEARED`;
    if (this.clearTime) this.clearTime.textContent = this._formatTime(stats.time);
    if (this.clearKills) this.clearKills.textContent = String(stats.kills);
    if (this.clearCombo) this.clearCombo.textContent = `${stats.maxCombo}x`;
    if (this.clearScore) this.clearScore.textContent = String(stats.score);
    this.showScreen('level-clear-screen');
  }

  onVictory(stats) {
    this._saveProgress(stats.levelId);
    if (this.victoryScore) this.victoryScore.textContent = String(stats.score);
    if (this.victoryKills) this.victoryKills.textContent = String(stats.kills);
    this.showScreen('victory-screen');
  }

  onGameOver(stats) {
    if (this.gameoverSector) this.gameoverSector.textContent = stats.levelName.toUpperCase();
    if (this.gameoverScore) this.gameoverScore.textContent = String(stats.score);
    this.showScreen('gameover-screen');
  }

  _formatTime(sec) {
    const total = Math.max(0, Math.floor(sec || 0));
    const m = String(Math.floor(total / 60)).padStart(2, '0');
    const s = String(total % 60).padStart(2, '0');
    return `${m}:${s}`;
  }
}
