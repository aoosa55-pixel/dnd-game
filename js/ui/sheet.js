// ============================================================================
// Lost Mine of Phandelver Book-Style Character Sheet (100% Read-Only Data Sheet)
// Clean printed D&D 5e Handbook typography on aged parchment:
//   - Small-caps burgundy Hero Title + Italic Race/Class/Alignment subtitle
//   - Signature Tapered Burgundy Wedge Dividers
//   - Read-only AC / HP / Speed / Initiative / Inspiration / XP / Gold vitals
//   - Read-only 6-Column Horizontal Ability Stat Bar (STR..CHA)
//   - Read-only Weapon Reference Rows with Light/Finesse/Two-Handed/Ranged tags
//   - Read-only Spells, Skills, Saving Throws, Equipment & Features
//   - Pure paper conveniences ONLY: Hero switcher tabs, Beginner/18-Skill view
//     toggle, and paper Spell Slot checkboxes (✓)
// ============================================================================

window.DnD = window.DnD || {};

window.DnD.SheetUI = (function () {
  let activeSubTab = 'attacks'; // 'attacks' | 'spells' | 'gear'
  let showAllSkills = false;

  function isLightWeapon(w) {
    if (!w) return false;
    const props = Array.isArray(w.properties) ? w.properties : [];
    return props.some(p => /\blight\b/i.test(String(p)) || String(p).includes('เบา'));
  }

  function formatWeaponProperties(w) {
    const tags = [];
    const seen = new Set();
    const addTag = (key, label, cls) => {
      if (seen.has(key)) return;
      seen.add(key);
      tags.push({ label, cls });
    };

    const props = Array.isArray(w.properties) ? w.properties : [];
    const hasProp = (regex) => props.some(p => regex.test(String(p)));

    if (w.type === 'ranged') {
      addTag('ranged', 'ระยะไกล (Ranged)', 'prop-ranged');
    } else if (w.type === 'thrown') {
      addTag('melee', 'ประชิด/ขว้าง', 'prop-melee');
    } else {
      addTag('melee', 'ประชิด (Melee)', 'prop-melee');
    }

    props.forEach(rawProp => {
      const p = String(rawProp || '').trim();
      if (!p) return;
      if (/\blight\b/i.test(p)) {
        addTag('light', 'เบา (Light • ถือคู่ได้)', 'prop-light');
      } else if (/\bfinesse\b/i.test(p)) {
        addTag('finesse', 'คล่องแคล่ว (Finesse)', 'prop-finesse');
      } else if (/two[\s-]?handed/i.test(p)) {
        addTag('two-handed', 'สองมือ (Two-Handed)', 'prop-two-handed');
      } else if (/versatile/i.test(p)) {
        const m = p.match(/\(([^)]+)\)/);
        addTag('versatile', `มือเดียว/สองมือ (${m ? m[1] : 'Versatile'})`, 'prop-versatile');
      } else if (/thrown/i.test(p)) {
        const m = p.match(/\(([^)]+)\)/);
        addTag('thrown', `ขว้างได้ (${m ? m[1] + ' ฟุต' : 'Thrown'})`, 'prop-thrown');
      } else if (/ammunition/i.test(p)) {
        const m = p.match(/\(([^)]+)\)/);
        addTag('ammo', `กระสุน (${m ? m[1] + ' ฟุต' : 'Ammo'})`, 'prop-ranged');
      } else if (/loading/i.test(p)) {
        addTag('loading', 'บรรจุทีละนัด (Loading)', 'prop-other');
      } else if (/heavy/i.test(p)) {
        addTag('heavy', 'หนัก (Heavy)', 'prop-other');
      } else if (/reach/i.test(p)) {
        addTag('reach', 'ระยะเอื้อม (Reach 10 ฟุต)', 'prop-other');
      } else {
        addTag(p.toLowerCase(), p, 'prop-other');
      }
    });

    // Ensure Ranged / Finesse hints match weapon ability/type even if properties array omitted them
    if (w.ability === 'finesse' && !hasProp(/\bfinesse\b/i)) {
      addTag('finesse', 'คล่องแคล่ว (Finesse)', 'prop-finesse');
    }

    return tags;
  }

  function formatSpellRange(sp) {
    if (!sp) return '-';
    if (sp.rangeTh) return sp.rangeTh;
    const r = Number(sp.rangeFt);
    if (!Number.isFinite(r) || r === 0) return 'ตนเอง (Self)';
    if (r === 5) return 'สัมผัส / 5 ฟุต';
    return `${r} ฟุต`;
  }

  function render(container, opts = {}) {
    if (!container) return;
    const party = opts.party || [];
    const selectedCharId = opts.selectedCharId;
    const callbacks = opts.callbacks || {};

    container.classList.add('sheet-readonly');

    if (party.length === 0) {
      container.innerHTML = `
        <div class="page-scroll sheet-readonly" style="text-align:center;padding-top:40px;">
          <h3 style="margin-bottom:8px;">📜 ยังไม่มีตัวละครในปาร์ตี้</h3>
          <p style="color:var(--ink-muted);font-size:14px;">สร้างตัวละครหรือใช้ปาร์ตี้สำเร็จรูปเพื่อเริ่มเปิดสมุดผจญภัย</p>
          <button type="button" class="btn btn-gold" data-open-creator="1">✨ สร้างตัวละครใหม่</button>
        </div>
      `;
      const btn = container.querySelector('[data-open-creator]');
      if (btn && callbacks.onOpenCreator) {
        btn.addEventListener('click', () => callbacks.onOpenCreator());
      }
      return;
    }

    const char = party.find(c => c.id === selectedCharId) || party[0];
    const d = window.DnD.Character.compute(char);
    const rules = window.DnD.RULES;
    const bg = rules.backgrounds[char.backgroundId || char.background] || { nameTh: 'นักผจญภัย' };
    const alignObj = (rules.alignments || []).find(a => a.id === char.alignment);
    const alignLabel = alignObj ? alignObj.nameTh : (char.alignment || 'Neutral Good');
    const hpPct = Math.max(0, Math.min(100, Math.round((char.hp / Math.max(1, d.maxHp)) * 100)));
    const hitDiceLeft = Math.max(0, char.level - (char.hitDiceUsed || 0));

    // Party Character Switcher Tabs (pure inspection tabs)
    const tabsHtml = party.map(p => {
      const pd = window.DnD.Character.compute(p);
      const isActive = p.id === char.id;
      return `
        <button type="button" class="party-tab ${isActive ? 'active' : ''}" data-select-char="${escapeHtml(p.id)}">
          <span>${p.avatar || pd.cls.icon} ${escapeHtml(p.name)}</span>
          <span class="hp-mini">❤️${p.hp}/${pd.maxHp}</span>
        </button>
      `;
    }).join('') + (callbacks.onOpenCreator
      ? `<button type="button" class="party-tab" data-open-creator="1" title="เพิ่มตัวละครเข้าปาร์ตี้">＋ เพิ่มฮีโร่</button>`
      : '');

    const condHtml = (char.conditions && char.conditions.length > 0)
      ? `<div class="sheet-conditions" style="display:flex;gap:5px;flex-wrap:wrap;margin:6px 0;">
          ${char.conditions.map(cid => {
            const c = rules.conditions[cid];
            return c ? `<span class="badge" data-tooltip="${escapeHtml(c.descTh)}">${c.icon} ${escapeHtml(c.nameTh)}</span>` : '';
          }).join('')}
        </div>`
      : '';

    // Read-only Death Saving Throws status (rolls happen on the Left-Page dice tray)
    const deathSaveHtml = char.hp <= 0 ? `
      <div class="phb-callout death-save-readonly" style="border-color:var(--danger);background:var(--danger-soft);margin-top:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <strong style="color:var(--danger);">💀 หมดสติ — Death Saving Throws</strong>
          <span class="readonly-hint-tag">ทอย d20 ที่ถาดลูกเต๋าฝั่งซ้าย</span>
        </div>
        <div style="font-size:13px;margin-top:4px;">
          รอด (10+): ${'🟢'.repeat(char.deathSaves?.successes || 0)}${'⚪'.repeat(Math.max(0, 3 - (char.deathSaves?.successes || 0)))} &nbsp;|&nbsp;
          พลาด (1–9): ${'🔴'.repeat(char.deathSaves?.failures || 0)}${'⚪'.repeat(Math.max(0, 3 - (char.deathSaves?.failures || 0)))}
        </div>
      </div>
    ` : '';

    // Exact LMoP Page 57 6-Column Horizontal Ability Stat Bar (100% Read-Only)
    const statStripHtml = Object.values(rules.abilities).map(ab => {
      const score = d.scores[ab.id];
      const mod = d.mods[ab.id];
      return `
        <div class="lmop-stat-cell stat-readonly" data-tooltip="${escapeHtml(ab.nameTh)}: ${escapeHtml(ab.descTh)}">
          <div class="lmop-stat-lbl">${escapeHtml(ab.short)}</div>
          <div class="lmop-stat-val">${score} (<strong>${window.DnD.Character.formatMod(mod)}</strong>)</div>
        </div>
      `;
    }).join('');

    // Skills (Beginner Top 5 vs Full 18 + 6 Saving Throws — 100% Read-Only)
    const sortedSkills = [...rules.skills].sort((a, b) => {
      const sa = d.skills[a.id];
      const sb = d.skills[b.id];
      if (sa.proficient !== sb.proficient) return sa.proficient ? -1 : 1;
      return sb.bonus - sa.bonus;
    });
    const visibleSkills = showAllSkills ? rules.skills : sortedSkills.slice(0, 5);

    const skillsHtml = visibleSkills.map(sk => {
      const st = d.skills[sk.id];
      const dotCls = st.expertise ? 'exp' : st.proficient ? 'prof' : '';
      return `
        <div class="skill-row skill-readonly" data-tooltip="${escapeHtml(sk.descTh)}">
          <span><span class="skill-dot ${dotCls}"></span>${escapeHtml(sk.nameTh)} <small style="color:var(--ink-light)">(${sk.ability.toUpperCase()})</small></span>
          <strong style="color:var(--dnd-red)">${window.DnD.Character.formatMod(st.bonus)}</strong>
        </div>
      `;
    }).join('');

    const savesHtml = showAllSkills ? `
      <div class="phb-heading" style="font-size:13px;margin-top:8px;">Saving Throws (ทอยป้องกัน)</div>
      <div class="skill-list save-readonly-list" style="margin-bottom:8px;">
        ${Object.values(rules.abilities).map(ab => {
          const sv = d.saves[ab.id];
          return `
            <div class="skill-row skill-readonly save-readonly">
              <span><span class="skill-dot ${sv.proficient ? 'prof' : ''}"></span>${escapeHtml(ab.nameTh)} (${escapeHtml(ab.short)})</span>
              <strong style="color:var(--dnd-red)">${window.DnD.Character.formatMod(sv.bonus)}</strong>
            </div>
          `;
        }).join('')}
      </div>
    ` : '';

    // Subtab Content
    let subContent = '';

    if (activeSubTab === 'attacks') {
      // Pure D&D 5e Handbook Weapon Reference Rows (100% Read-Only, no + พิมพ์ or attack buttons)
      const lightMeleeCount = d.weaponStats.filter(w => isLightWeapon(w) && w.type !== 'ranged').length;
      const dualWieldTipHtml = lightMeleeCount >= 2
        ? `<div class="dual-wield-tip">⚔️ อาวุธเบา 2 ชิ้น: พิมพ์โจมตีมือหลัก + โบนัสแอ็กชันมือรองได้เลย</div>`
        : '';

      const actionsHtml = d.weaponStats.length > 0
        ? d.weaponStats.map(w => {
            const propTagsHtml = formatWeaponProperties(w)
              .map(t => `<span class="weapon-prop-tag ${t.cls}">${escapeHtml(t.label)}</span>`)
              .join('');
            return `
              <div class="lmop-action-entry weapon-readonly">
                <div class="lmop-action-head">
                  <span class="lmop-action-name">${escapeHtml(w.nameTh)}</span>
                  <span class="weapon-atk-pill">โจมตี <strong>${window.DnD.Character.formatMod(w.hitBonus)}</strong></span>
                </div>
                <div class="weapon-stats-line">
                  <span><em>ดาเมจ:</em> <strong>${escapeHtml(w.damageFormula)}</strong> ${escapeHtml(w.damageType)}</span>
                  <span>• <em>ระยะ:</em> ${w.rangeFt} ฟุต</span>
                </div>
                ${propTagsHtml ? `<div class="weapon-props">${propTagsHtml}</div>` : ''}
                ${w.descTh ? `<div class="weapon-desc">${escapeHtml(w.descTh)}</div>` : ''}
              </div>
            `;
          }).join('')
        : `<div class="phb-callout">ยังไม่มีอาวุธที่สวมใส่ — สามารถพิมพ์บอก DM เพื่อโจมตีมือเปล่า (Unarmed Strike) หรือหยิบอาวุธในฉากได้</div>`;

      // Read-only Class Features & Traits (no clickable feature buttons)
      const featuresHtml = d.cls.features.filter(f => f.level <= char.level).map(f => {
        const uses = f.usesMax ? (char.featureUses?.[f.id] ?? f.usesMax) : null;
        const usesBadge = uses !== null
          ? `<span class="badge feature-uses-badge">ใช้ได้ ${uses}/${f.usesMax}</span>`
          : '';
        return `
          <div class="lmop-action-entry feature-readonly">
            <div class="lmop-action-head">
              <span class="lmop-action-name">${escapeHtml(f.name)}.</span>
              ${usesBadge}
            </div>
            <div style="font-size:13.2px;color:var(--ink-muted);margin-top:2px;">${escapeHtml(f.desc)}</div>
          </div>
        `;
      }).join('');

      subContent = `
        <div class="phb-heading">Weapons &amp; Attacks (อาวุธและค่าโจมตี)</div>
        ${dualWieldTipHtml}
        <div class="weapon-readonly-list">${actionsHtml}</div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin:12px 0 6px;border-bottom:1.5px solid var(--dnd-gold);padding-bottom:3px;">
          <span style="font-family:var(--font-display);font-weight:700;font-size:14px;color:var(--dnd-red);">
            ${showAllSkills ? 'Skills &amp; Saving Throws (ครบ 18 ทักษะ)' : 'Skills (5 ทักษะเด่น)'}
          </span>
          <button type="button" class="btn btn-xs" data-toggle-all-skills="1">
            ${showAllSkills ? 'ย่อโหมดมือใหม่' : 'ดูครบ 18 ทักษะ &amp; เซฟ'}
          </button>
        </div>
        ${savesHtml}
        <div class="skill-list skill-readonly-list">${skillsHtml}</div>

        <div class="phb-heading" style="margin-top:14px;">Features &amp; Traits (ความสามารถประจำอาชีพ)</div>
        <div class="feature-readonly-list">${featuresHtml}</div>
      `;
    } else if (activeSubTab === 'spells') {
      const hasAnySpells = (char.cantripsKnown && char.cantripsKnown.length > 0) || (char.spellsKnown && char.spellsKnown.length > 0);
      if (!hasAnySpells) {
        subContent = `<div class="phb-callout">อาชีพ <strong>${escapeHtml(d.cls.nameTh)}</strong> ไม่มีระบบเวทมนตร์ เน้นอาวุธ ทักษะ และความคิดสร้างสรรค์ในการผจญภัยครับ!</div>`;
      } else {
        // Paper Spell Slot Checkboxes (pure paper tracking convenience — kept!)
        const slotsHtml = Object.entries(char.spellSlotsMax || {}).map(([lvl, max]) => {
          const cur = (char.spellSlotsCurrent && char.spellSlotsCurrent[lvl]) || 0;
          const boxes = Array.from({ length: max }, (_, i) => {
            const avail = i < cur;
            return `<button type="button" class="slot-check-btn ${avail ? '' : 'used'}" data-toggle-slot="${escapeHtml(lvl)}" data-slot-idx="${i}" title="ขีดใช้/คืนช่องเวทเลเวล ${escapeHtml(lvl)} เหมือนใบกระดาษ">${avail ? '✓' : ''}</button>`;
          }).join('');
          return `
            <div class="slot-row">
              <span>🔮 ช่องเวทเลเวล ${escapeHtml(lvl)} <small>(เหลือ ${cur}/${max})</small></span>
              <div style="display:flex;align-items:center;">${boxes}</div>
            </div>
          `;
        }).join('');

        // Pure Read-Only Spell Reference Rows (no + พิมพ์ or cast buttons)
        const renderSpellList = (ids, label) => {
          if (!ids || ids.length === 0) return '';
          return `<div class="phb-heading" style="margin-top:10px;">${label}</div><div class="spell-readonly-list">` +
            ids.map(sid => {
              const sp = window.DnD.SPELLS[sid];
              if (!sp) return '';
              const levelLabel = sp.level > 0 ? `เลเวล ${sp.level}` : 'Cantrip';
              const castTime = sp.castingTime || '1 Action';
              const rangeStr = formatSpellRange(sp);
              const dmgStr = sp.damage || sp.damageDice;
              const effectParts = [];
              if (dmgStr) {
                effectParts.push(`💥 ${dmgStr}${sp.damageType ? ' ' + sp.damageType : ''}`);
              } else if (sp.healDice) {
                effectParts.push(`💚 ฟื้น ${sp.healDice}${sp.addSpellMod ? ' + Mod' : ''}`);
              }
              if (sp.saveAbility) {
                effectParts.push(`🎯 ${sp.saveAbility.toUpperCase()} Save DC ${d.spellSaveDC || 10}`);
              } else if (sp.rollType === 'attack') {
                effectParts.push(`🎯 โจมตีเวท ${window.DnD.Character.formatMod(d.spellAttackBonus || 0)}`);
              }
              return `
                <div class="lmop-action-entry spell-readonly">
                  <div class="lmop-action-head">
                    <span class="lmop-action-name">${sp.icon || '✨'} ${escapeHtml(sp.nameTh)}</span>
                    <span class="spell-level-badge">${escapeHtml(levelLabel)}</span>
                  </div>
                  <div class="spell-meta">
                    <span>⏱️ ${escapeHtml(castTime)}</span>
                    <span>• 📏 ${escapeHtml(rangeStr)}</span>
                    ${effectParts.length ? `<span>• <strong>${escapeHtml(effectParts.join(' | '))}</strong></span>` : ''}
                  </div>
                  <div class="spell-desc">${escapeHtml(sp.descTh)}</div>
                </div>
              `;
            }).join('') + `</div>`;
        };

        subContent = `
          <div class="phb-callout" style="margin-bottom:10px;font-size:13.5px;">
            <strong>Spellcasting.</strong> โบนัสโจมตีเวท: <strong>${window.DnD.Character.formatMod(d.spellAttackBonus || 0)}</strong> &nbsp;•&nbsp;
            Spell Save DC: <strong>${d.spellSaveDC || 10}</strong><br>
            <small style="color:var(--ink-muted);">ติ๊กช่อง <strong>✓</strong> เพื่อขีดใช้/คืนช่องเวทมนตร์เหมือนใบกระดาษจริง (ร่ายเวทโดยพิมพ์เล่าในช่องแชทฝั่งซ้าย)</small>
          </div>
          ${slotsHtml}
          ${renderSpellList(char.cantripsKnown, 'Cantrips (คาถาพื้นฐาน — ร่ายได้ไม่จำกัด)')}
          ${renderSpellList(char.spellsKnown, 'Prepared Spells (เวทมนตร์หลัก)')}
        `;
      }
    } else if (activeSubTab === 'gear') {
      // Read-Only Equipment & Background Reference (no + พิมพ์ or ใช้เลย buttons)
      const invHtml = (char.inventory && char.inventory.length > 0)
        ? char.inventory.map(entry => {
            const it = rules.items[entry.id] || (entry.nameTh ? {
              icon: entry.icon || '🎁',
              nameTh: entry.nameTh,
              descTh: entry.descTh || 'ไอเทมพิเศษที่ได้รับจาก Dungeon Master'
            } : null);
            if (!it) return '';
            return `
              <div class="lmop-action-entry item-readonly">
                <div class="lmop-action-head">
                  <span class="lmop-action-name">${it.icon || '🎒'} ${escapeHtml(it.nameTh)}</span>
                  <span class="badge">x${entry.qty}</span>
                </div>
                <div style="font-size:13px;color:var(--ink-muted);margin-top:2px;">${escapeHtml(it.descTh)}</div>
              </div>
            `;
          }).join('')
        : `<div class="phb-callout">ยังไม่มีไอเทมในกระเป๋า</div>`;

      subContent = `
        <div class="lmop-vital-lines" style="margin-bottom:8px;">
          <div class="lmop-vital-row">
            <span><span class="lmop-vital-key">Coins (เงินติดตัว):</span> <strong>${char.gold || 0} gp</strong></span>
            <span><span class="lmop-vital-key">Armor:</span> ${escapeHtml(d.armor.nameTh)}${char.shield ? ' + โล่' : ''}</span>
          </div>
        </div>
        <div class="phb-heading">Equipment (สัมภาระในกระเป๋า)</div>
        <div class="item-readonly-list">${invHtml}</div>
        <div class="phb-callout" style="margin-top:12px;">
          <strong>Background: ${escapeHtml(bg.nameTh)}</strong>
          <div style="margin-top:4px;font-size:13.2px;line-height:1.55;">
            <em>Personality:</em> ${escapeHtml(char.personality)}<br>
            <em>Ideal:</em> ${escapeHtml(char.ideal)}<br>
            <em>Bond:</em> ${escapeHtml(char.bond)}
            ${char.flaw ? `<br><em>Flaw:</em> ${escapeHtml(char.flaw)}` : ''}
          </div>
        </div>
        ${callbacks.onExportChar ? `
          <div style="margin-top:10px;">
            <button type="button" class="btn btn-sm" style="width:100%;" data-export-char="${escapeHtml(char.id)}">💾 บันทึกไฟล์ใบตัวละคร (.json)</button>
          </div>
        ` : ''}
      `;
    }

    container.innerHTML = `
      <div class="party-tabs">${tabsHtml}</div>
      <div class="page-scroll sheet-readonly">
        <!-- OFFICIAL LMoP PAGE 57 READ-ONLY STAT-BLOCK HEADER -->
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
          <div>
            <div class="lmop-hero-title">${char.avatar || d.cls.icon} ${escapeHtml(char.name)}</div>
            <div class="lmop-hero-sub">${escapeHtml(d.race.nameTh.split(' (')[0])} • ${escapeHtml(d.cls.nameTh.split(' (')[0])} เลเวล ${char.level}, ${escapeHtml(alignLabel)} (${escapeHtml(bg.nameTh.split(' (')[0])})</div>
          </div>
          <span class="badge insp-readonly ${char.inspiration ? 'insp-active' : 'insp-none'}" data-tooltip="แรงบันดาลใจ (Inspiration): ใช้ขอทอยแบบได้เปรียบ (Adv) ได้ 1 ครั้งเมื่อบอก DM">
            ${char.inspiration ? '🌟 แรงบันดาลใจ' : '☆ แรงบันดาลใจ'}
          </span>
        </div>

        <hr class="lmop-taper-rule" />

        <!-- READ-ONLY VITAL LINES (EXACT PAGE 57 FORMAT) -->
        <div class="lmop-vital-lines vitals-readonly">
          <div class="lmop-vital-row">
            <span><span class="lmop-vital-key">Armor Class</span> <strong>${d.ac}</strong> <small style="color:var(--ink-light);">(${escapeHtml(d.armor.nameTh.split(' (')[0])}${char.shield ? ' + โล่' : ''})</small></span>
            <span>
              <span class="lmop-vital-key">Speed</span> ${d.speed} ft. &nbsp;•&nbsp;
              <span class="lmop-vital-key">Initiative</span> <strong>${window.DnD.Character.formatMod(d.initiative)}</strong>
            </span>
          </div>
          <div class="lmop-vital-row">
            <span><span class="lmop-vital-key">Hit Points</span> <strong style="font-size:15.5px;color:var(--dnd-red);">${char.hp} / ${d.maxHp}</strong> <small style="color:var(--ink-light);">(Hit Dice ${hitDiceLeft}/${char.level} d${d.cls.hitDie})</small></span>
            <span style="font-size:12.5px;color:var(--ink-muted);"><span class="lmop-vital-key">Gold</span> <strong>${char.gold || 0} gp</strong></span>
          </div>
          <div class="hp-bar-track" style="height:6px;margin:2px 0;"><div class="hp-bar-fill" style="width:${hpPct}%"></div></div>
          <div style="font-size:12.5px;color:var(--ink-muted);display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
            <span><span class="lmop-vital-key">Senses</span> Passive Perception ${d.passivePerception}</span>
            <span><span class="lmop-vital-key">Proficiency</span> +${d.prof} &nbsp;•&nbsp; <span class="lmop-vital-key">XP</span> ${char.xp || 0}</span>
          </div>
        </div>

        ${condHtml}
        ${deathSaveHtml}

        <hr class="lmop-taper-rule" />

        <!-- 6-COLUMN READ-ONLY ABILITY STRIP (EXACT PAGE 57 STAT BLOCK) -->
        <div class="lmop-stat-strip stat-readonly-strip">${statStripHtml}</div>

        <hr class="lmop-taper-rule" />

        <!-- SUBTABS (DISPLAY ONLY) -->
        <div class="sheet-subtabs">
          <button type="button" class="sheet-subtab ${activeSubTab === 'attacks' ? 'active' : ''}" data-subtab="attacks">⚔️ อาวุธ &amp; ทักษะ</button>
          <button type="button" class="sheet-subtab ${activeSubTab === 'spells' ? 'active' : ''}" data-subtab="spells">✨ เวทมนตร์</button>
          <button type="button" class="sheet-subtab ${activeSubTab === 'gear' ? 'active' : ''}" data-subtab="gear">🎒 กระเป๋า &amp; ประวัติ</button>
        </div>

        ${subContent}
      </div>
    `;

    // Wire ONLY pure paper-sheet reading/tracking conveniences (ZERO gameplay/roll triggers)
    container.querySelectorAll('[data-select-char]').forEach(el => {
      el.addEventListener('click', () => {
        if (callbacks.onSelectChar) callbacks.onSelectChar(el.dataset.selectChar);
      });
    });

    const addBtn = container.querySelector('[data-open-creator]');
    if (addBtn && callbacks.onOpenCreator) {
      addBtn.addEventListener('click', () => callbacks.onOpenCreator());
    }

    container.querySelectorAll('[data-subtab]').forEach(el => {
      el.addEventListener('click', () => {
        activeSubTab = el.dataset.subtab;
        render(container, { party, selectedCharId: char.id, callbacks });
      });
    });

    const toggleSk = container.querySelector('[data-toggle-all-skills]');
    if (toggleSk) {
      toggleSk.addEventListener('click', () => {
        showAllSkills = !showAllSkills;
        render(container, { party, selectedCharId: char.id, callbacks });
      });
    }

    container.querySelectorAll('[data-toggle-slot]').forEach(el => {
      el.addEventListener('click', () => {
        if (callbacks.onToggleSpellSlot) {
          callbacks.onToggleSpellSlot(char.id, el.dataset.toggleSlot, parseInt(el.dataset.slotIdx, 10));
        }
      });
    });

    const expBtn = container.querySelector('[data-export-char]');
    if (expBtn && callbacks.onExportChar) {
      expBtn.addEventListener('click', () => callbacks.onExportChar(char.id));
    }
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  return { render };
})();

// Alias for public API safety
window.DnD.Sheet = window.DnD.SheetUI;
