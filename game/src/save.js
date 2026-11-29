// LocalStorage progress, high scores, stars, and contraption blueprint persistence
const STORAGE_KEY = 'contraption_canyon_save';

export class SaveManager {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // LocalStorage unavailable
    }
    return {
      levels: {}, // { [levelId]: { stars: 0, bestCost: Infinity, completed: false } }
      blueprints: {}, // { [levelId]: [parts] }
    };
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // LocalStorage quota or blocked
    }
  }

  getLevelStars(levelId) {
    return this.data.levels[levelId]?.stars || 0;
  }

  recordLevelCompletion(levelId, stars, budgetUsed) {
    if (!this.data.levels[levelId]) {
      this.data.levels[levelId] = { stars: 0, bestCost: Infinity, completed: false };
    }
    const rec = this.data.levels[levelId];
    rec.completed = true;
    rec.stars = Math.max(rec.stars, stars);
    rec.bestCost = Math.min(rec.bestCost, budgetUsed);
    this.save();
  }

  saveBlueprint(levelId, partsData) {
    this.data.blueprints[levelId] = partsData;
    this.save();
  }

  getBlueprint(levelId) {
    return this.data.blueprints[levelId] || null;
  }
}
