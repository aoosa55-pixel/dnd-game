// ============================================================================
// Lost Mine of Phandelver — Complete Thai D&D 5e Tabletop Campaign Module
// Adapted faithfully from Lost Mine of Phandelver.pdf (Parts 1–4, Lv. 1–5)
// 2-Set Map Architecture:
//   - Player-Safe Maps (assets/lmop/): AI-cleaned (NO room numbers, NO S/C, NO traps!)
//   - DM-Only Secret Archive (bridge/dm_maps/ + dmWorldNotes Trap & Secret Keys)
// Complete 25 Handouts + 4 Real LMoP Watercolor Chapter Headers (29 total assets!)
// ============================================================================

window.DnD = window.DnD || {};

window.DnD.LMOP_CAMPAIGN = {
  id: 'lost_mine_of_phandelver',
  titleTh: 'เหมืองลับแห่งแฟนเดลเวอร์',
  titleEn: 'Lost Mine of Phandelver',
  levelRange: 'เลเวล 1–5',
  settingTh: 'ชายฝั่งดาบ (Sword Coast) — เส้นทางจากเนเวอร์วินเทอร์สู่เมืองแฟนดาลิน',
  synopsisTh: 'กุนเดรน ร็อกซีคเกอร์ คนแคระพ่อค้าว่าจ้างปาร์ตี้ให้คุ้มกันเกวียนเสบียงจากเมืองเนเวอร์วินเทอร์ไปยังเมืองชายแดน “แฟนดาลิน” แต่ระหว่างทางบนถนนไตรบอร์กลับพบม้าสองตัวถูกธนูก็อบลินยิงล้มขวางทาง! การตามหาตัวคนแคระที่หายไปจะพาปาร์ตี้ดำดิ่งสู่เครือข่ายโจรผ้าคลุมแดง ปราสาทก็อบลิน มังกรเขียว และตำนาน “ถ้ำคลื่นสะท้อน (Wave Echo Cave)” ที่สูญหายไปหลายศตวรรษ!',

  chapterHeaders: {
    part1: 'assets/lmop/header_part1.jpg',
    part2: 'assets/lmop/header_part2.jpg',
    part3: 'assets/lmop/header_part3.jpg',
    part4: 'assets/lmop/header_part4.jpg'
  },

  handouts: [
    // --- WORLD & TOWN MAPS (2) ---
    {
      id: 'map_sword_coast',
      category: 'world',
      part: 'บทนำ & ทั้งเรื่อง',
      titleTh: 'แผนที่ภูมิภาค Sword Coast (เนเวอร์วินเทอร์ – แฟนดาลิน)',
      descTh: 'แผนที่เดินทางภูมิภาคชายฝั่งดาบ 1 ช่องหกเหลี่ยม = 5 ไมล์ (High Road, Triboar Trail, Neverwinter Wood, Sword Mountains)',
      src: 'assets/lmop/map_sword_coast.jpg',
      spoiler: false
    },
    {
      id: 'map_phandalin',
      category: 'world',
      part: 'บทที่ 2: Phandalin',
      titleTh: 'แผนที่เมืองชายแดนแฟนดาลิน (Town of Phandalin)',
      descTh: 'โรงเตี๊ยม Stonehill Inn, ร้าน Barthen\'s Provisions, Lionshield Coster, Townmaster\'s Hall, Sleeping Giant และซากคฤหาสน์ Tresendar Manor',
      src: 'assets/lmop/map_phandalin.jpg',
      spoiler: false
    },

    // --- PLAYER-SAFE DUNGEON MAPS (5 — AI-Cleaned, NO S/C, NO Traps, NO Room Numbers!) ---
    {
      id: 'map_cragmaw_hideout',
      category: 'dungeon',
      part: 'บทที่ 1: Goblin Arrows',
      titleTh: 'แผนที่ถ้ำก็อบลิน Cragmaw Hideout (ฉบับผู้เล่น)',
      descTh: 'แผนที่ถ้ำริมลำธารของกลุ่มก็อบลินเผ่า Cragmaw (ลบเลขห้องแล้ว — ปลอดภัยสำหรับผู้เล่น!)',
      src: 'assets/lmop/map_cragmaw_hideout.jpg',
      spoiler: false
    },
    {
      id: 'map_redbrand_hideout',
      category: 'dungeon',
      part: 'บทที่ 2: Phandalin',
      titleTh: 'แผนที่รังโจรผ้าคลุมแดง Redbrand Hideout (ฉบับผู้เล่น)',
      descTh: 'ห้องใต้ดินใต้คฤหาสน์ Tresendar Manor (ลบประตูลับ S, กับดักหลุม และเลขห้องออกหมดแล้ว — ไร้สปอยล์!)',
      src: 'assets/lmop/map_redbrand_hideout.jpg',
      spoiler: false
    },
    {
      id: 'map_thundertree',
      category: 'dungeon',
      part: 'บทที่ 3: The Spider\'s Web',
      titleTh: 'แผนที่ซากเมืองร้าง Thundertree (ฉบับผู้เล่น)',
      descTh: 'หมู่บ้านร้างริมป่าเนเวอร์วินเทอร์และหอคอยโบราณ (ลบเลขพื้นที่ออกหมดแล้ว — ไร้สปอยล์!)',
      src: 'assets/lmop/map_thundertree.jpg',
      spoiler: false
    },
    {
      id: 'map_cragmaw_castle',
      category: 'dungeon',
      part: 'บทที่ 3: The Spider\'s Web',
      titleTh: 'แผนที่ปราสาท Cragmaw Castle (ฉบับผู้เล่น)',
      descTh: 'ปราสาทเจ็ดหอคอยที่พังทลาย (ลบประตูลับ C, กับดักเพดาน และเลขห้องออกหมดแล้ว — ไร้สปอยล์!)',
      src: 'assets/lmop/map_cragmaw_castle.jpg',
      spoiler: false
    },
    {
      id: 'map_wave_echo_cave',
      category: 'dungeon',
      part: 'บทที่ 4: Wave Echo Cave',
      titleTh: 'แผนที่ถ้ำคลื่นสะท้อน Wave Echo Cave (ฉบับผู้เล่น)',
      descTh: 'เหมืองเวทมนตร์โบราณแห่งพันธสัญญาแฟนเดลเวอร์ (ลบเลขห้องและเครื่องหมายลับออกหมดแล้ว — ไร้สปอยล์!)',
      src: 'assets/lmop/map_wave_echo_cave.jpg',
      spoiler: false
    },

    // --- MONSTERS & VILLAINS (11) ---
    {
      id: 'art_goblins',
      category: 'monster',
      part: 'บทที่ 1',
      titleTh: 'กลุ่มก็อบลินเผ่า Cragmaw (Goblins)',
      descTh: 'นักรบก็อบลินตัวเล็กเจ้าเล่ห์ ชอบซุ่มโจมตีตามพุ่มไม้และยิงธนูจากที่กำบัง (AC 15, HP 7)',
      src: 'assets/lmop/art_goblins.jpg',
      spoiler: false
    },
    {
      id: 'art_bugbear',
      category: 'monster',
      part: 'บทที่ 1 & 3',
      titleTh: 'บักแบร์ — คลาร์ก / ราชาโกรล (Bugbear)',
      descTh: 'ยักษ์ก็อบลินขนดกสูงใหญ่ ถือกระบองหนาม Morningstar โจมตีทีเผลอรุนแรงมาก (AC 16, HP 27)',
      src: 'assets/lmop/art_bugbear.jpg',
      spoiler: false
    },
    {
      id: 'art_glasstaff',
      category: 'monster',
      part: 'บทที่ 2 (บอส)',
      titleTh: 'อิอาร์โน “กลาสสตาฟฟ์” อัลเบรก (Glasstaff)',
      descTh: 'จอมเวทชุดคลุมผู้บัญชาการแก๊งผ้าคลุมแดง ถือไม้เท้าแก้วเวทมนตร์ Staff of Defense (AC 12/15, HP 22)',
      src: 'assets/lmop/art_glasstaff.jpg',
      spoiler: false
    },
    {
      id: 'art_nothic',
      category: 'monster',
      part: 'บทที่ 2',
      titleTh: 'โนธิก อสูรตาเดียว (Nothic)',
      descTh: 'อดีตจอมเวทที่ถูกคำสาปจนกลายเป็นอสูรตาเดียว อ่านความลับในใจคนและสื่อสารทางโทรจิตได้ (AC 15, HP 45)',
      src: 'assets/lmop/art_nothic.jpg',
      spoiler: false
    },
    {
      id: 'art_venomfang',
      category: 'monster',
      part: 'บทที่ 3',
      titleTh: 'เวนอมแฟงก์ — มังกรเขียวหนุ่ม (Venomfang)',
      descTh: 'มังกรเขียวจอมเจ้าเล่ห์ผู้ยึดหอคอยเมืองร้าง Thundertree ลมหายใจเป็นแก๊สพิษร้ายแรง (AC 18, HP 136)',
      src: 'assets/lmop/art_venomfang.jpg',
      spoiler: false
    },
    {
      id: 'art_owlbear',
      category: 'monster',
      part: 'บทที่ 3',
      titleTh: 'อสูรหมีนกฮูก (Owlbear)',
      descTh: 'สัตว์ประหลาดร่างหมีมหึมาหัวเป็นนกฮูก ดุร้ายมหาศาล ถูกขังไว้ในหอคอยปราสาท Cragmaw (AC 13, HP 59)',
      src: 'assets/lmop/art_owlbear.jpg',
      spoiler: false
    },
    {
      id: 'art_ogre',
      category: 'monster',
      part: 'บทที่ 3',
      titleTh: 'ยักษ์โอเกอร์ (Ogre)',
      descTh: 'ยักษ์ร่างใหญ่สูงสิบฟุตถือกระบองยักษ์ จับกลุ่มกับออร์คที่หุบเขา Wyvern Tor (AC 11, HP 59)',
      src: 'assets/lmop/art_ogre.jpg',
      spoiler: false
    },
    {
      id: 'art_doppelganger',
      category: 'monster',
      part: 'บทที่ 3 & 4',
      titleTh: 'ดอปเพลแกงเกอร์ นักแปลงกาย (Doppelganger)',
      descTh: 'อสูรปลอมตัวไร้ใบหน้า สามารถลอกเลียนรูปลักษณ์และอ่านความคิดผิวเผินของเหยื่อได้ (AC 14, HP 52)',
      src: 'assets/lmop/art_doppelganger.jpg',
      spoiler: false
    },
    {
      id: 'art_stirge',
      category: 'monster',
      part: 'บทที่ 4',
      titleTh: 'สเตอร์จ ค้างคาวดูดเลือด (Stirge)',
      descTh: 'สัตว์ประหลาดมีปีกปากแหลมคมขนาดเล็ก ชอบบินเกาะดูดเลือดเหยื่อในถ้ำมืด (AC 14, HP 2)',
      src: 'assets/lmop/art_stirge.jpg',
      spoiler: false
    },
    {
      id: 'art_spectator',
      category: 'monster',
      part: 'บทที่ 4',
      titleTh: 'สเปกเตเตอร์ ผู้พิทักษ์เตาหลอมเวท (Spectator)',
      descTh: 'อสูรตาเดียวลอยกลางอากาศพร้อมก้านตา 4 ก้านที่ยิงลำแสงเวทได้ เฝ้าเตาหลอมเวทมานานนับร้อยปี (AC 14, HP 39)',
      src: 'assets/lmop/art_spectator.jpg',
      spoiler: false
    },
    {
      id: 'art_black_spider',
      category: 'monster',
      part: 'บทที่ 4 (บอสใหญ่)',
      titleTh: 'เนซซนาร์ “แมงมุมดำ” (Nezznar the Black Spider)',
      descTh: 'จอมเวทเอลฟ์มืด (Drow) ผู้อยู่เบื้องหลังแผนการทั้งหมด ถือไม้เท้าแมงมุม (Spider Staff) และบัญชาการแมงมุมยักษ์',
      src: 'assets/lmop/art_black_spider.jpg',
      spoiler: false
    },

    // --- STORY SCENES & MAGIC ITEMS (7) ---
    {
      id: 'art_cover',
      category: 'scene',
      part: 'หน้าปก',
      titleTh: 'ภาพปก Lost Mine of Phandelver',
      descTh: 'เหล่านักผจญภัยปะทะฝูงก็อบลินและเงามังกรเขียวแห่งชายฝั่งดาบ',
      src: 'assets/lmop/art_cover.jpg',
      spoiler: false
    },
    {
      id: 'art_intro_scene',
      category: 'scene',
      part: 'บทนำ',
      titleTh: 'ตำนานพันธสัญญาแฟนเดลเวอร์ (Intro Scene)',
      descTh: 'บรรยากาศการผจญภัยแห่งดินแดน Forgotten Realms และชายฝั่งดาบ',
      src: 'assets/lmop/art_intro_scene.jpg',
      spoiler: false
    },
    {
      id: 'art_cragmaw_shrine',
      category: 'scene',
      part: 'บทที่ 3',
      titleTh: 'แท่นบูชาก็อบลินในปราสาท Cragmaw (Goblin Shrine)',
      descTh: 'แท่นบูชาหินโบราณเปื้อนเลือดที่พวกก็อบลินยึดไว้บูชาเทพแม็กลูบิเยต์',
      src: 'assets/lmop/art_cragmaw_shrine.jpg',
      spoiler: false
    },
    {
      id: 'art_wraith_scene',
      category: 'scene',
      part: 'บทที่ 4',
      titleTh: 'วิญญาณร้ายแห่งถ้ำคลื่นสะท้อน (Mormesk the Wraith)',
      descTh: 'เงาวิญญาณแค้นและโครงกระดูกโบราณผู้หลอกหลอนอยู่ในเหมืองร้าง',
      src: 'assets/lmop/art_wraith_scene.jpg',
      spoiler: false
    },
    {
      id: 'art_magic_items_1',
      category: 'scene',
      part: 'ภาคผนวก: ไอเทมวิเศษ',
      titleTh: 'คลังไอเทมวิเศษ ชุดที่ 1 (Boots, Gauntlets & Potion)',
      descTh: 'รองเท้าก้าวกระโดด (Boots of Striding), ถุงมือพลังยักษ์ (Gauntlets of Ogre Power) และน้ำยาบิน (Potion of Flying)',
      src: 'assets/lmop/art_magic_items_1.jpg',
      spoiler: false
    },
    {
      id: 'art_magic_items_2',
      category: 'scene',
      part: 'ภาคผนวก: ไอเทมวิเศษ',
      titleTh: 'คลังไอเทมวิเศษ ชุดที่ 2 (Staffs, Wand & Ring)',
      descTh: 'ไม้เท้าแมงมุม (Spider Staff), ไม้เท้าแก้ว (Staff of Defense), คทาจรวดเวท, แหวนพิทักษ์ และน้ำยาฟื้นพลัง',
      src: 'assets/lmop/art_magic_items_2.jpg',
      spoiler: false
    },
    {
      id: 'art_conclusion',
      category: 'scene',
      part: 'บทสรุป',
      titleTh: 'ชัยชนะแห่งเหมืองแฟนเดลเวอร์ (Conclusion)',
      descTh: 'เหล่านักผจญภัยและพี่น้องคนแคระร็อกซีคเกอร์กอบกู้ถ้ำคลื่นสะท้อนกลับคืนมาได้สำเร็จ',
      src: 'assets/lmop/art_conclusion.jpg',
      spoiler: false
    }
  ],

  dmWorldNotes: `=== แคมเปญทางการ: Lost Mine of Phandelver (D&D 5e, เลเวล 1–5) ===
รหัสภาพประกอบ (ทุกภาพเป็นเวอร์ชันผู้เล่นไร้สปอยล์แล้ว — สั่งกางลงโต๊ะได้ทันทีด้วย [SHOW_HANDOUT:id]):
- แผนที่โลก/เมือง: map_sword_coast, map_phandalin
- แผนที่ดันเจี้ยน (เวอร์ชันผู้เล่น ลบเลขห้อง/ทางลับ/กับดักแล้ว!): map_cragmaw_hideout, map_redbrand_hideout, map_thundertree, map_cragmaw_castle, map_wave_echo_cave
- ภาพมอนสเตอร์/บอส: art_goblins, art_bugbear, art_glasstaff, art_nothic, art_venomfang, art_owlbear, art_ogre, art_doppelganger, art_stirge, art_spectator, art_black_spider
- ฉาก & ไอเทมวิเศษ: art_cragmaw_shrine, art_wraith_scene, art_magic_items_1, art_magic_items_2, art_conclusion

=== ⚠️ ข้อมูลลับเฉพาะ DM (DM-ONLY SECRET DOORS, TRAPS & ROOM BLUEPRINT) ===
*(ผู้เล่นจะเห็นเฉพาะแผนที่เวอร์ชันสะอาดที่ลบประตูลับและกับดักแล้ว — คุณในฐานะ DM ต้องเก็บความลับเหล่านี้ไว้จนกว่าผู้เล่นจะสำรวจเจอหรือเหยียบโดนเอง!)*

[1. ถ้ำก็อบลิน CRAGMAW HIDEOUT — แผนที่ DM: bridge/dm_maps/map_cragmaw_hideout_dm.jpg]
- เส้นทางป่าก่อนถึงถ้ำ: มีกับดักบ่วงเชือก (Snare, Passive Perception 12 / DC 12 Survival) และหลุมพรางพรางกิ่งไม้ (Pit Trap, DC 12 Perception, 1d6 bludgeoning)
- ปากถ้ำ (Area 1–2): ยามก็อบลิน 2 ตัวซ่อนในพุ่มไม้ฝั่งตะวันออกของลำธาร
- คอกหมาป่า (Area 3): หมาป่าล่ามโซ่ 3 ตัว (สงบได้ด้วย Animal Handling DC 15 หรือให้เนื้อ DC 10) + **ปล่องหินลับด้านในสุดของคอกหมาป่า (Chimney Shaft)** ปีนขึ้น 30 ฟุต (DC 10 Athletics) ทะลุขึ้นห้องหัวหน้า Klarg (Area 8) ได้โดยตรง!
- สะพาน (Area 5) & เขื่อนหิน (Area 7): ก็อบลินบนสะพานสามารถส่งสัญญาณให้พวกใน Area 7 พังเขื่อนปล่อย **กับดักน้ำป่าไหลหลาก (Flood Trap)** ซัดทุกคนในทางเดินหลัก (DC 10 DEX save หลบ หรือ DC 15 STR เกาะผนัง ไม่ผ่านโดนซัดออกปากถ้ำ + 1d6 bludgeoning)
- ถ้ำกินข้าว (Area 6): **ยีมิก (Yeemik)** จับ **ซิลดาร์ ฮอลล์วินเทอร์** เป็นตัวประกัน ยอมแลกตัวถ้าปาร์ตี้ไปฆ่า Klarg
- ห้องหัวหน้า (Area 8): **คลาร์ก (Klarg)** บักแบร์ (AC 16, HP 27) + หมาป่า Ripper + ลังสินค้า Lionshield Coster

[2. เมือง PHANDALIN & รังโจรผ้าคลุมแดง REDBRAND HIDEOUT — แผนที่ DM: bridge/dm_maps/map_redbrand_hideout_dm.jpg]
- NPC เมือง Phandalin: Elmar Barthen (จ่ายค่าจ้าง 10 gp/คน), Toblen Stonehill (ข่าวลือ), Linene Graywind (รางวัล 50 gp), Halia Thornton (ค่าหัว Glasstaff 100 gp), Qelline & Carp Alderleaf (**เด็กชาย Carp รู้อุโมงค์ลับจากป่าหลังคฤหาสน์ทะลุตรงเข้าห้อง 8 Crevasse!**), Daran Edermath (เควสต์ Old Owl Well), Sister Garaele (เควสต์ผีแบนชี Agatha), Harbin Wester (เควสต์ออร์ค Wyvern Tor 100 gp)
- **ความลับ & กับดักใน Redbrand Hideout (ใต้คฤหาสน์ Tresendar Manor):**
  - ห้อง 1 (Cellar): มีถุงกันน้ำซ่อนใต้น้ำในบ่อเก็บน้ำ (Cistern — เจอเมื่อค้นหา: Potion of Healing + เงิน 50 gp!)
  - **ประตูลับ S1:** ผนังใต้/ตะวันตกของห้อง 1 เชื่อมไปยังห้อง 2/ทางอ้อม (DC 10 Perception/Investigation เพื่อหาเจอ ช่วยหลบกับดักห้อง 3!)
  - **กับดักหลุมห้อง 3 (Trapped Hall):** พื้นหินปลอมกลางทางเดินลึก 20 ฟุต (Passive Perception 15 หรือค้นหา DC 15; เหยียบแล้วทอย DEX Save DC 15 ไม่ผ่านตกหลุมรับ 2d6 bludgeoning; ขอบข้างผนังกว้างพอเดินเลาะได้ด้วย DC 10 Acrobatics)
  - ห้อง 4 (Crypts): โครงกระดูก 3 ตัว (ถ้าไม่สวมผ้าคลุมแดงหรือพูดรหัสจะลุกขึ้นโจมตี!)
  - ห้อง 5 (Slave Pens): คุกขังภรรยาและลูกของช่างไม้ Dendrar (มิร์นาจะบอกที่ซ่อนสร้อยมรกตในร้านสมุนไพรที่ Thundertree!)
  - **ประตูลับ S2 & S3 (ห้อง 7 Storeroom):** ห้องเก็บของมีประตูลับ 2 บาน (DC 10 Perception) — บานทิศเหนือเปิดเข้าคลังอาวุธ (ห้อง 6) และบานทิศตะวันตกเปิดทะลุเข้า **ห้องทำงานของ Glasstaff (ห้อง 12)** โดยตรง!
  - **ห้อง 8 (Crevasse) — อสูรตาเดียว Nothic & กับดักสะพาน:** สะพานไม้ฝั่งใต้ถูกดัดแปลงให้ **พังลงเมื่อน้ำหนักเกิน 50 ปอนด์** (DC 15 Investigation เพื่อสังเกต; ตกลงเหวลึก 20 ฟุต = 2d6 bludgeoning); อสูร **Nothic** ซ่อนอยู่หลังเสา คุยโทรจิตต่อรองด้วยเนื้อสดได้ มีหีบสมบัติซ่อนใต้สะพานเหนือ (มีดาบยาววิเศษ *Talon +1*!)
  - **ห้อง 12 (Glasstaff's Quarters) & ประตูลับ S4:** **Iarno "Glasstaff" Albrek** (AC 12/15, HP 22, ถือ *Staff of Defense*, [SHOW_HANDOUT:art_glasstaff]) มีหนูรับใช้ (Familiar) คอยดูต้นทาง หากรู้ตัวก่อนจะหนีออกทาง **ประตูลับ S4** ลงห้อง 7/8! บนโต๊ะมีจดหมายลงชื่อ "แมงมุมดำ (The Black Spider)"

[3. เควสต์รอบภูมิภาค & ปราสาท CRAGMAW CASTLE — แผนที่ DM: bridge/dm_maps/map_thundertree_dm.jpg & map_cragmaw_castle_dm.jpg]
- **Conyberry / Agatha's Lair:** เจรจากับผีแบนชี Agatha ถามได้ 1 คำถามสำคัญ
- **Old Owl Well:** จอมเวทเนโครแมนเซอร์ Hamun Kost + ซอมบี้ 12 ตัว
- **Wyvern Tor:** แก๊งออร์ค + ยักษ์ Ogre ([SHOW_HANDOUT:art_ogre])
- **Ruins of Thundertree:** ซอมบี้เถ้าถ่าน (Ash Puff: CON DC 10 หรือติด Disadvantage), ดรูอิด Reidoth (รู้ทางไปปราสาท Cragmaw & Wave Echo Cave), ร้านสมุนไพร (Area 9: กล่องลับใต้ชั้น DC 15 Perception มีสร้อยมรกต 200 gp), หอคอย (Area 7): **มังกรเขียว Venomfang** ([SHOW_HANDOUT:art_venomfang], AC 18, HP 136 — บินหนีเมื่อ HP เหลือครึ่ง มีขวาน *Hew +1*)
- **ความลับ & กับดักใน Cragmaw Castle:**
  - **กับดักเพดานถล่มห้อง 2 (Trapped Hall):** ลวดสะดุดทองแดงซ่อนในกองซากปูนหน้าประตูสู่ห้อง 8 (Passive Perception 20 หรือค้นหา DC 10; สะดุดแล้วเพดานถล่ม DEX Save DC 10 รับ 3d6 bludgeoning ครึ่งหนึ่งเมื่อผ่าน และเสียงดังเรียกกองกำลังทั้งปราสาท!)
  - **ประตูลับผ้าใบ C (ผนังด้านทิศเหนือ — Area 10/11):** ช่องกำแพงพังที่ขึงผ้าใบทาสีหินพรางตาไว้ (DC 15 Perception จากภายนอก — ให้ปาร์ตี้ลอบเข้าทางหลังปราสาทได้!)
  - **หอคอยหมีนกฮูก (Area 13):** ประตูลงกลอนไม้หนักจากด้านนอก เปิดออกจะเจอ **Owlbear** ([SHOW_HANDOUT:art_owlbear] — โยนเนื้อสดให้มันจะไม่โจมตี!)
  - **ห้องบัลลังก์ (Area 14):** **ราชาโกรล (King Grol, Bugbear HP 45)** + หมาป่า Snarl + **ดอปเพลแกงเกอร์ Vyerith** ([SHOW_HANDOUT:art_doppelganger]) ปลอมเป็นสาวเอลฟ์มืด + **กุนเดรน ร็อกซีคเกอร์** นอนหมดสติพร้อมแผนที่ถ้ำคลื่นสะท้อนซ่อนใต้ที่นอน!

[4. ถ้ำคลื่นสะท้อน WAVE ECHO CAVE — แผนที่ DM: bridge/dm_maps/map_wave_echo_cave_dm.jpg]
- ปากถ้ำ (Area 1): ศพธาร์เดน ร็อกซีคเกอร์ + รองเท้าวิเศษ *Boots of Striding and Springing*
- **กับดักแก๊สเห็ดพิษ (Area 8 Fungi Cavern):** เดินผ่านเห็ดเรืองแสงโดยไม่ระวังปล่อยแก๊สพิษ (CON Save DC 11 ไม่ผ่านรับ 3d6 poison + ติด Poisoned 10 นาที)
- เตาหลอมเก่า & กะโหลกไฟ (Area 12): Flameskull + ซอมบี้; ห้อง 14: **Mormesk the Wraith** ([SHOW_HANDOUT:art_wraith_scene])
- **เตาหลอมเวทมนตร์ Forge of Spells (Area 15):** เปลวไฟสีเขียวชุบอาวุธ/เกราะเป็น +1 ชั่วคราว 1d12 ชม. เฝ้าโดย **Spectator** ([SHOW_HANDOUT:art_spectator], AC 14, HP 39 — หลอกด้วย Deception DC 15 ให้ปลดประจำการได้!) มี *Lightbringer (+1 mace)* & *Dragonguard (+1 breastplate)*
- **วิหารดูมาธอยน์ (Area 19 — บอสใหญ่):** **Nezznar the Black Spider** ([SHOW_HANDOUT:art_black_spider], AC 11/14, HP 27, ถือ *Spider Staff*) + แมงมุมยักษ์ 4 ตัว + กุญแจหัวทั่งตีเหล็กสำหรับไขห้อง 20 (หรือสะเดาะกลอน DC 15 Thieves' Tools) เพื่อช่วยน้องชาย **นุนโดร (Nundro)**!`,

  startSceneId: 'goblin_arrows',

  scenes: {
    goblin_arrows: {
      id: 'goblin_arrows',
      titleTh: 'บทที่ 1: ลูกธนูก็อบลิน (Part 1: Goblin Arrows)',
      locationTh: 'ถนนไตรบอร์ (Triboar Trail) — มุ่งหน้าสู่เมืองแฟนดาลิน',
      atmosphere: 'forest',
      bannerIcon: '🏹',
      narrationTh: `ณ นครเนเวอร์วินเทอร์ คนแคระนามว่า **กุนเดรน ร็อกซีคเกอร์ (Gundren Rockseeker)** ได้ว่าจ้างพวกคุณให้คุมเกวียนบรรทุกเสบียงและอุปกรณ์ทำเหมืองไปยังเมืองชายแดน **“แฟนดาลิน (Phandalin)”** ซึ่งอยู่ห่างออกไปทางตะวันออกเฉียงใต้ราวสองวันเดินทาง กุนเดรนดูตื่นเต้นและมีลับลมคมในอย่างมาก เขาเอ่ยเพียงว่าตัวเขากับพี่น้องเพิ่งค้นพบ **“บางสิ่งที่ยิ่งใหญ่”** และตกลงจ่ายค่าจ้างให้พวกคุณคนละ **10 เหรียญทอง (gp)** หากส่งสินค้าถึงร้าน **Barthen's Provisions** อย่างปลอดภัย ก่อนที่เขาจะควบม้าล่วงหน้าไปพร้อมนักรบคุ้มกันนามว่า **ซิลดาร์ ฮอลล์วินเทอร์ (Sildar Hallwinter)**

พวกคุณเดินทางตามถนนใหญ่ High Road ลงใต้มาหลายวัน จนเพิ่งเลี้ยวเข้าสู่ **ถนนไตรบอร์ (Triboar Trail)** ทางตะวันออกได้ราวครึ่งวัน แม้ที่ผ่านมาจะยังไร้เหตุร้าย แต่ดินแดนแถบนี้ขึ้นชื่อเรื่องโจรป่าและพวกนอกกฎหมาย...

ทันใดนั้น เมื่อเกวียนวัวเลี้ยวพ้นโค้งถนน พวกคุณก็เห็น **ม้าสองตัวนอนตายขวางทางอยู่ข้างหน้าราว 50 ฟุต!** บนร่างม้าทั้งสองมี **ลูกธนูขนนกสีดำ** ปักอยู่หลายดอก สองข้างทางเป็นตลิ่งลาดชันและพุ่มไม้หนาทึบที่เงียบสงัดจนน่าขนลุก`,
      dmHint: 'เริ่มบทที่ 1 Goblin Arrows: ม้าทั้งสองตัวเป็นของ Gundren และ Sildar (ตรวจสอบใกล้ๆ จะพบซองแผนที่หนังเปล่าและกระเป๋าอานที่ถูกรื้อ) มีก็อบลิน 4 ตัวซุ่มอยู่ในพุ่มไม้สองข้างทางรอโจมตี หากปาร์ตี้เข้าใกล้หรือสังเกตเห็น ให้โชว์ภาพ [SHOW_HANDOUT:art_goblins] และเมื่อตามรอยถึงถ้ำก็อบลินให้โชว์แผนที่ผู้เล่น [SHOW_HANDOUT:map_cragmaw_hideout] ได้เลย!'
    }
  }
};
