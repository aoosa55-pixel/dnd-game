// ============================================================================
// Step-by-Step Thai D&D 5e Character Creator Wizard + Quick-Build Presets
// ============================================================================

window.DnD = window.DnD || {};

window.DnD.CreatorUI = (function () {
  let draft = null;
  let step = 1; // 1: Race, 2: Class, 3: Abilities, 4: Background & Name

  function resetDraft(ownerId, ownerName) {
    draft = {
      ownerId: ownerId || 'local',
      ownerName: ownerName || 'ผู้เล่น',
      name: '',
      raceId: 'human',
      classId: 'fighter',
      backgroundId: 'soldier',
      alignment: 'NG',
      baseScores: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 },
      chosenSkills: ['athletics', 'perception'],
      personality: '',
      ideal: '',
      bond: '',
      flaw: ''
    };
    step = 1;
  }

  function render(container, { ownerId, ownerName, onComplete, onCancel, onQuickParty }) {
    if (!draft) resetDraft(ownerId, ownerName);
    const rules = window.DnD.RULES;
    const previewChar = window.DnD.Character.create(draft);
    const d = window.DnD.Character.compute(previewChar);

    let stepContent = '';

    if (step === 1) {
      stepContent = `
        <h3 style="margin-bottom:8px;">ขั้นที่ 1: เลือกเผ่าพันธุ์ (Race)</h3>
        <p style="color:var(--text-muted);font-size:14px;margin-top:0;">แต่ละเผ่าจะเพิ่มค่าพลังและความสามารถพิเศษติดตัวให้ตัวละครของคุณ</p>
        <div class="option-grid">
          ${Object.values(rules.races).map(r => {
            const bonusTxt = Object.entries(r.bonuses).map(([k, v]) => `${k.toUpperCase()} +${v}`).join(', ');
            return `
              <div class="option-card ${draft.raceId === r.id ? 'selected' : ''}" data-pick-race="${r.id}">
                <div style="font-size:22px;margin-bottom:4px;">${r.icon}</div>
                <div style="font-weight:700;color:var(--gold-bright);">${r.nameTh}</div>
                <div class="badge" style="margin:5px 0;">${bonusTxt} • เดิน ${r.speed} ฟุต</div>
                <div style="font-size:12.5px;color:var(--text-muted);">${r.descTh}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else if (step === 2) {
      stepContent = `
        <h3 style="margin-bottom:8px;">ขั้นที่ 2: เลือกอาชีพ (Class)</h3>
        <p style="color:var(--text-muted);font-size:14px;margin-top:0;">อาชีพกำหนดสไตล์การเล่น อาวุธ ชุดเกราะ เวทมนตร์ และพลังชีวิต (HP) ของคุณ</p>
        <div class="option-grid">
          ${Object.values(rules.classes).map(c => `
            <div class="option-card ${draft.classId === c.id ? 'selected' : ''}" data-pick-class="${c.id}">
              <div style="font-size:24px;margin-bottom:4px;">${c.icon}</div>
              <div style="font-weight:700;color:var(--gold-bright);">${c.nameTh}</div>
              <div class="badge" style="margin:5px 0;">${c.roleTh} • เต๋าเลือด d${c.hitDie}</div>
              <div style="font-size:12.5px;color:var(--text-muted);">${c.descTh}</div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (step === 3) {
      const cls = rules.classes[draft.classId];
      const race = rules.races[draft.raceId];
      stepContent = `
        <h3 style="margin-bottom:6px;">ขั้นที่ 3: กำหนดค่าพลังทั้ง 6 (Ability Scores)</h3>
        <p style="color:var(--text-muted);font-size:13.5px;margin-top:0;">
          แนะนำสำหรับ <strong>${cls.nameTh}</strong>: เน้นค่า <strong>${cls.primaryAbility.toUpperCase()}</strong> และ <strong>CON</strong> ให้สูงไว้!
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <button class="btn btn-gold btn-sm" data-score-preset="recommended">✨ จัดค่าแนะนำให้อัตโนมัติ</button>
          <button class="btn btn-sm" data-score-preset="roll4d6">🎲 สุ่มทอยลูกเต๋า 4d6 (ตัดลูกต่ำสุด)</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:10px;margin-bottom:14px;">
          ${Object.values(rules.abilities).map(ab => {
            const base = draft.baseScores[ab.id];
            const bonus = (race.bonuses && race.bonuses[ab.id]) || 0;
            const total = base + bonus;
            const mod = window.DnD.Character.getMod(total);
            return `
              <div class="mini-card">
                <div style="font-weight:700;color:var(--gold-bright);">${ab.short} — ${ab.nameTh}</div>
                <div style="display:flex;align-items:center;justify-content:space-between;margin:6px 0;">
                  <button class="btn btn-xs" data-score-adj="${ab.id}:-1">−</button>
                  <span style="font-family:var(--font-display);font-size:20px;font-weight:700;">${total} <small style="color:var(--gold-main)">(${window.DnD.Character.formatMod(mod)})</small></span>
                  <button class="btn btn-xs" data-score-adj="${ab.id}:1">+</button>
                </div>
                <div style="font-size:11.5px;color:var(--text-muted);">พื้นฐาน ${base} ${bonus ? `+ เผ่า ${bonus}` : ''}</div>
              </div>
            `;
          }).join('')}
        </div>
        <h4 style="margin-bottom:6px;">เลือกทักษะที่ชำนาญจากอาชีพ (เลือกได้ ${cls.skillChoices} อย่าง)</h4>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${cls.allowedSkills.map(sid => {
            const sk = rules.skills.find(s => s.id === sid);
            const active = draft.chosenSkills.includes(sid);
            return `<button class="btn btn-sm ${active ? 'btn-primary' : ''}" data-toggle-skill="${sid}">
              ${active ? '✓ ' : ''}${sk.nameTh} (${sk.ability.toUpperCase()})
            </button>`;
          }).join('')}
        </div>
      `;
    } else {
      stepContent = `
        <h3 style="margin-bottom:8px;">ขั้นที่ 4: ตั้งชื่อ ภูมิหลัง และบุคลิก</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">
          <div>
            <label style="font-size:13px;color:var(--text-muted);">ชื่อตัวละคร</label>
            <input type="text" id="creator-name-input" placeholder="เช่น อารากอร์น, เมอร์ลิน, ไลร่า..." value="${escapeAttr(draft.name)}" />
          </div>
          <div>
            <label style="font-size:13px;color:var(--text-muted);">อุดมการณ์ / แนวทาง (Alignment)</label>
            <select id="creator-align-select">
              ${rules.alignments.map(a => `<option value="${a.id}" ${draft.alignment === a.id ? 'selected' : ''}>${a.nameTh}</option>`).join('')}
            </select>
          </div>
        </div>

        <div style="font-size:13px;color:var(--text-muted);margin-bottom:6px;">เลือกภูมิหลัง (Background) — ได้ทักษะเพิ่มอีก 2 อย่างฟรี!</div>
        <div class="option-grid" style="margin-bottom:12px;">
          ${Object.values(rules.backgrounds).map(b => `
            <div class="option-card ${draft.backgroundId === b.id ? 'selected' : ''}" data-pick-bg="${b.id}">
              <div style="font-weight:700;color:var(--gold-bright);">${b.nameTh}</div>
              <div style="font-size:12px;color:var(--text-muted);margin-top:4px;">${b.featureTh}</div>
            </div>
          `).join('')}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="creator-wrap">
        <div class="creator-header">
          <div>
            <h2>📜 สร้างตัวละครนักผจญภัย (D&D 5e)</h2>
            <div style="color:var(--text-muted);font-size:14px;">สร้างทีละขั้นตอน หรือกดสร้างด่วน (Quick Build) เพื่อเริ่มเล่นกับเพื่อนได้ทันที</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-gold btn-sm" data-quick-hero="fighter">⚔️ นักรบด่วน</button>
            <button class="btn btn-arcane btn-sm" data-quick-hero="wizard">🔮 พ่อมดด่วน</button>
            <button class="btn btn-emerald btn-sm" data-quick-hero="cleric">✝️ นักบวชด่วน</button>
            <button class="btn btn-sm" data-quick-hero="rogue">🗡️ โจรด่วน</button>
            ${onQuickParty ? `<button class="btn btn-primary btn-sm" data-quick-party="1">👥 สร้างปาร์ตี้ 4 คนพร้อมลุย!</button>` : ''}
            <button class="btn btn-sm" data-creator-cancel="1">← กลับ</button>
          </div>
        </div>

        <div class="creator-steps">
          <button class="step-pill ${step === 1 ? 'active' : ''}" data-go-step="1">1. เผ่าพันธุ์</button>
          <button class="step-pill ${step === 2 ? 'active' : ''}" data-go-step="2">2. อาชีพ</button>
          <button class="step-pill ${step === 3 ? 'active' : ''}" data-go-step="3">3. ค่าพลัง & ทักษะ</button>
          <button class="step-pill ${step === 4 ? 'active' : ''}" data-go-step="4">4. ชื่อ & ภูมิหลัง</button>
        </div>

        <div class="creator-grid">
          <div class="ornate-panel" style="padding:18px;">
            ${stepContent}
            <hr class="gold-divider" />
            <div style="display:flex;justify-content:space-between;">
              <button class="btn" ${step === 1 ? 'disabled' : ''} data-prev-step="1">← ย้อนกลับ</button>
              ${step < 4
                ? `<button class="btn btn-gold" data-next-step="1">ขั้นตอนถัดไป →</button>`
                : `<button class="btn btn-primary" data-finish-creator="1">✅ ยืนยันและเข้าสู่การผจญภัย!</button>`}
            </div>
          </div>

          <div class="ornate-panel" style="padding:16px;">
            <h3 style="margin-bottom:10px;">🛡️ สรุปตัวละคร (คำนวณอัตโนมัติ)</h3>
            <div class="sheet-hero">
              <div class="sheet-avatar" style="background:${d.cls.color}">${d.cls.icon}</div>
              <div>
                <h4 style="margin:0;">${escapeHtml(draft.name || d.cls.quickBuild.name)}</h4>
                <div style="font-size:13px;color:var(--text-muted);">${d.race.nameTh} • ${d.cls.nameTh}</div>
              </div>
            </div>
            <div class="vitals-grid">
              <div class="vital-card"><div class="vital-val">${d.maxHp}</div><div class="vital-lbl">❤️ HP</div></div>
              <div class="vital-card"><div class="vital-val">${d.ac}</div><div class="vital-lbl">🛡️ AC</div></div>
              <div class="vital-card"><div class="vital-val">${window.DnD.Character.formatMod(d.initiative)}</div><div class="vital-lbl">⚡ Init</div></div>
              <div class="vital-card"><div class="vital-val">${d.speed}</div><div class="vital-lbl">🥾 Speed</div></div>
            </div>
            <div class="abilities-grid">
              ${Object.values(rules.abilities).map(ab => `
                <div class="ability-box" style="cursor:default;">
                  <div class="ab-short">${ab.short}</div>
                  <div class="ab-mod">${window.DnD.Character.formatMod(d.mods[ab.id])}</div>
                  <div class="ab-score">${d.scores[ab.id]}</div>
                </div>
              `).join('')}
            </div>
            <div class="mini-card">
              <div class="mini-card-title">⚔️ อาวุธและอุปกรณ์เริ่มต้น</div>
              <div class="mini-card-desc">${d.weaponStats.map(w => `${w.nameTh} (${w.damageFormula})`).join(', ')} • ${d.armor.nameTh}</div>
            </div>
            ${d.cls.spellcasting ? `
              <div class="mini-card">
                <div class="mini-card-title">✨ เวทมนตร์เริ่มต้น (Save DC ${d.spellSaveDC})</div>
                <div class="mini-card-desc">
                  ${[...previewChar.cantripsKnown, ...previewChar.spellsKnown].map(id => window.DnD.SPELLS[id]?.nameTh).filter(Boolean).join(', ')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;

    // Bindings
    const rerender = () => render(container, { ownerId, ownerName, onComplete, onCancel, onQuickParty });

    container.querySelectorAll('[data-go-step]').forEach(el => {
      el.addEventListener('click', () => { step = parseInt(el.dataset.goStep, 10); rerender(); });
    });
    const prev = container.querySelector('[data-prev-step]');
    if (prev) prev.addEventListener('click', () => { step = Math.max(1, step - 1); rerender(); });
    const next = container.querySelector('[data-next-step]');
    if (next) next.addEventListener('click', () => { step = Math.min(4, step + 1); rerender(); });

    container.querySelectorAll('[data-pick-race]').forEach(el => {
      el.addEventListener('click', () => { draft.raceId = el.dataset.pickRace; rerender(); });
    });
    container.querySelectorAll('[data-pick-class]').forEach(el => {
      el.addEventListener('click', () => {
        draft.classId = el.dataset.pickClass;
        const qb = rules.classes[draft.classId].quickBuild;
        draft.baseScores = { ...qb.scores };
        draft.chosenSkills = [...qb.skills];
        draft.backgroundId = qb.background;
        rerender();
      });
    });
    container.querySelectorAll('[data-pick-bg]').forEach(el => {
      el.addEventListener('click', () => { draft.backgroundId = el.dataset.pickBg; rerender(); });
    });

    container.querySelectorAll('[data-score-preset]').forEach(el => {
      el.addEventListener('click', () => {
        if (el.dataset.scorePreset === 'recommended') {
          draft.baseScores = { ...rules.classes[draft.classId].quickBuild.scores };
        } else {
          window.DnD.SFX.dice();
          ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(ab => {
            draft.baseScores[ab] = window.DnD.Dice.roll4d6DropLowest();
          });
        }
        rerender();
      });
    });

    container.querySelectorAll('[data-score-adj]').forEach(el => {
      el.addEventListener('click', () => {
        const [ab, delta] = el.dataset.scoreAdj.split(':');
        draft.baseScores[ab] = Math.max(6, Math.min(18, draft.baseScores[ab] + parseInt(delta, 10)));
        rerender();
      });
    });

    container.querySelectorAll('[data-toggle-skill]').forEach(el => {
      el.addEventListener('click', () => {
        const sid = el.dataset.toggleSkill;
        const max = rules.classes[draft.classId].skillChoices;
        if (draft.chosenSkills.includes(sid)) {
          draft.chosenSkills = draft.chosenSkills.filter(s => s !== sid);
        } else {
          if (draft.chosenSkills.length >= max) draft.chosenSkills.shift();
          draft.chosenSkills.push(sid);
        }
        rerender();
      });
    });

    const nameInp = container.querySelector('#creator-name-input');
    if (nameInp) nameInp.addEventListener('input', (e) => { draft.name = e.target.value; });
    const alignSel = container.querySelector('#creator-align-select');
    if (alignSel) alignSel.addEventListener('change', (e) => { draft.alignment = e.target.value; });

    container.querySelectorAll('[data-quick-hero]').forEach(el => {
      el.addEventListener('click', () => {
        const ch = window.DnD.Character.createPreset(el.dataset.quickHero, ownerId, ownerName);
        resetDraft(ownerId, ownerName);
        onComplete(ch);
      });
    });

    const qpBtn = container.querySelector('[data-quick-party]');
    if (qpBtn && onQuickParty) {
      qpBtn.addEventListener('click', () => {
        resetDraft(ownerId, ownerName);
        onQuickParty();
      });
    }

    const cancelBtn = container.querySelector('[data-creator-cancel]');
    if (cancelBtn) cancelBtn.addEventListener('click', () => onCancel());

    const finishBtn = container.querySelector('[data-finish-creator]');
    if (finishBtn) {
      finishBtn.addEventListener('click', () => {
        const finalName = (draft.name || '').trim() || rules.classes[draft.classId].quickBuild.name;
        const ch = window.DnD.Character.create({ ...draft, name: finalName, ownerId, ownerName });
        resetDraft(ownerId, ownerName);
        onComplete(ch);
      });
    }
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }
  function escapeAttr(s) {
    return escapeHtml(s);
  }

  return { render, resetDraft };
})();
