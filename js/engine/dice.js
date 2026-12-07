// ============================================================================
// D&D 5e Dice Engine + Procedural Web Audio SFX
// Supports d4..d100, Advantage/Disadvantage, Halfling Lucky, Criticals
// ============================================================================

window.DnD = window.DnD || {};

window.DnD.SFX = (function () {
  let ctx = null;
  let muted = false;

  function getCtx() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, duration, type = 'triangle', gainVal = 0.08, delay = 0) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    setMuted(v) { muted = !!v; },
    isMuted() { return muted; },
    dice() {
      [240, 310, 270, 360, 420].forEach((f, i) => tone(f + Math.random() * 60, 0.06, 'triangle', 0.07, i * 0.045));
    },
    crit() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'sine', 0.1, i * 0.08));
    },
    fumble() {
      [220, 185, 146].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.07, i * 0.09));
    },
    hit() {
      tone(140, 0.14, 'sawtooth', 0.09, 0);
      tone(95, 0.18, 'square', 0.06, 0.04);
    },
    heal() {
      [440, 554, 659, 880].forEach((f, i) => tone(f, 0.22, 'sine', 0.07, i * 0.07));
    },
    spell() {
      [330, 494, 659, 988].forEach((f, i) => tone(f, 0.18, 'triangle', 0.07, i * 0.05));
    },
    click() {
      tone(520, 0.04, 'triangle', 0.04, 0);
    }
  };
})();

window.DnD.Dice = {
  rollDie(sides) {
    return Math.floor(Math.random() * sides) + 1;
  },

  /**
   * Parse and roll expression like "2d6+3", "1d8", "3d4+3", "1d20-1"
   * If isCrit = true, doubles the dice count per D&D 5e rules!
   */
  rollExpression(expr, isCrit = false) {
    const clean = String(expr || '1d4').replace(/\s+/g, '').toLowerCase();
    const match = clean.match(/^(\d+)d(\d+)([+-]\d+)?$/);
    if (!match) {
      const flat = parseInt(clean, 10) || 0;
      return { expr: clean, rolls: [], modifier: flat, total: flat, text: String(flat) };
    }
    const baseCount = parseInt(match[1], 10);
    const count = isCrit ? baseCount * 2 : baseCount;
    const sides = parseInt(match[2], 10);
    const modifier = match[3] ? parseInt(match[3], 10) : 0;

    const rolls = [];
    for (let i = 0; i < count; i++) rolls.push(this.rollDie(sides));
    const sum = rolls.reduce((a, b) => a + b, 0);
    const total = Math.max(1, sum + modifier);
    const modStr = modifier > 0 ? ` + ${modifier}` : modifier < 0 ? ` - ${Math.abs(modifier)}` : '';
    const text = `[${rolls.join(', ')}]${modStr} = ${total}`;
    return { expr: `${count}d${sides}${modStr}`, rolls, modifier, total, text, isCrit };
  },

  /**
   * Core D&D 5e d20 roll with Advantage/Disadvantage, Halfling Lucky, and Bless (+1d4)
   * mode: 'normal' | 'adv' | 'dis'
   */
  rollD20({ modifier = 0, mode = 'normal', lucky = false, blessed = false, critRange = 20 } = {}) {
    let r1 = this.rollDie(20);
    let r2 = mode !== 'normal' ? this.rollDie(20) : null;
    let luckyTriggered = false;

    let chosen = r1;
    if (mode === 'adv') chosen = Math.max(r1, r2);
    else if (mode === 'dis') chosen = Math.min(r1, r2);

    // Halfling Lucky: reroll a natural 1 once
    if (lucky && chosen === 1) {
      const reroll = this.rollDie(20);
      luckyTriggered = true;
      chosen = reroll;
    }

    const blessRoll = blessed ? this.rollDie(4) : 0;
    const total = chosen + modifier + blessRoll;
    const isNat20 = chosen >= critRange;
    const isNat1 = chosen === 1;

    const modeLabel = mode === 'adv' ? 'ได้เปรียบ (Adv)' : mode === 'dis' ? 'เสียเปรียบ (Dis)' : 'ปกติ';
    const rawDetail = r2 !== null ? `d20(${r1}, ${r2})→${chosen}` : `d20(${chosen})`;
    const modStr = modifier >= 0 ? `+${modifier}` : `${modifier}`;
    const blessStr = blessRoll ? ` +พร(${blessRoll})` : '';
    const luckyStr = luckyTriggered ? ' [🍀โชคช่วยทอยใหม่!]' : '';

    return {
      r1,
      r2,
      natural: chosen,
      modifier,
      blessRoll,
      total,
      mode,
      modeLabel,
      isNat20,
      isNat1,
      luckyTriggered,
      formulaText: `${rawDetail} ${modStr}${blessStr}${luckyStr} = ${total}`
    };
  },

  /** Roll 4d6 drop lowest (for Character Creator ability generation) */
  roll4d6DropLowest() {
    const dice = [this.rollDie(6), this.rollDie(6), this.rollDie(6), this.rollDie(6)];
    dice.sort((a, b) => b - a);
    return dice[0] + dice[1] + dice[2];
  }
};
