// ============================================================================
// D&D 5e Basic Rules (2018) - Thai Monster & NPC Stat Blocks
// Translated from Chapter 12 (Pages 115–164)
// ============================================================================

window.DnD = window.DnD || {};

window.DnD.MONSTERS = {
  goblin: {
    id: 'goblin',
    nameTh: 'ก็อบลิน (Goblin)',
    typeTh: 'มนุษย์เผ่าก็อบลิน ขนาดเล็ก',
    icon: '👺',
    color: '#5b8c3e',
    cr: '1/4',
    xp: 50,
    ac: 15,
    maxHp: 7,
    speed: 30,
    abilities: { str: 8, dex: 14, con: 10, int: 10, wis: 8, cha: 8 },
    traits: ['หลบหนีคล่องแคล่ว (Nimble Escape): ใช้ Bonus Action ซ่อนตัวหรือถอยหนีได้'],
    attacks: [
      { nameTh: 'ดาบโค้ง (Scimitar)', type: 'melee', rangeFt: 5, hitBonus: 4, damage: '1d6+2', damageType: 'ฟัน' },
      { nameTh: 'ธนูสั้น (Shortbow)', type: 'ranged', rangeFt: 80, hitBonus: 4, damage: '1d6+2', damageType: 'แทง' }
    ],
    descTh: 'ก็อบลินเจ้าเล่ห์ร่างเล็ก ชอบดักซุ่มโจมตีเป็นฝูงและยิงธนูจากเงามืด'
  },
  goblin_boss: {
    id: 'goblin_boss',
    nameTh: 'หัวหน้าก็อบลิน (Goblin Chieftain)',
    typeTh: 'มนุษย์เผ่าก็อบลิน ขนาดเล็ก',
    icon: '👹',
    color: '#8f3a2e',
    cr: '1',
    xp: 200,
    ac: 16,
    maxHp: 21,
    speed: 30,
    abilities: { str: 12, dex: 14, con: 12, int: 10, wis: 10, cha: 10 },
    traits: ['โจมตีต่อเนื่อง (Multiattack): ฟันได้ 2 ครั้งหากเป้าหมายอยู่ใกล้'],
    attacks: [
      { nameTh: 'ดาบโค้งคู่ (Scimitar)', type: 'melee', rangeFt: 5, hitBonus: 4, damage: '1d6+2', damageType: 'ฟัน' },
      { nameTh: 'หอกซัด (Javelin)', type: 'ranged', rangeFt: 30, hitBonus: 3, damage: '1d6+1', damageType: 'แทง' }
    ],
    descTh: 'จ่าฝูงก็อบลินสวมเกราะหนังหนา ชอบสั่งลูกน้องออกไปรับดาบแทน'
  },
  wolf: {
    id: 'wolf',
    nameTh: 'หมาป่าดุร้าย (Wolf)',
    typeTh: 'สัตว์ป่า ขนาดกลาง',
    icon: '🐺',
    color: '#6b7280',
    cr: '1/4',
    xp: 50,
    ac: 13,
    maxHp: 11,
    speed: 40,
    abilities: { str: 12, dex: 15, con: 12, int: 3, wis: 12, cha: 6 },
    traits: ['ยุทธวิธีฝูง (Pack Tactics): โจมตีได้เปรียบเมื่อมีพวกอยู่ติดเป้าหมาย'],
    attacks: [
      { nameTh: 'เขี้ยวขย้ำ (Bite)', type: 'melee', rangeFt: 5, hitBonus: 4, damage: '2d4+2', damageType: 'แทง', onHitEffect: 'ล้มลง (STR DC 11)' }
    ],
    descTh: 'หมาป่านักล่าที่วิ่งเร็วและออกล่าเป็นฝูง หากกัดโดนอาจทำให้เหยื่อล้มลง'
  },
  skeleton: {
    id: 'skeleton',
    nameTh: 'นักรบโครงกระดูก (Skeleton)',
    typeTh: 'อันเดด ขนาดกลาง',
    icon: '💀',
    color: '#cbd5e1',
    cr: '1/4',
    xp: 50,
    ac: 13,
    maxHp: 13,
    speed: 30,
    abilities: { str: 10, dex: 14, con: 15, int: 6, wis: 8, cha: 5 },
    vulnerabilities: ['กระแทก (Bludgeoning)'],
    traits: ['แพ้อาวุธกระแทก (Bludgeoning) โดนดาเมจ x2, ภูมิคุ้มกันพิษ'],
    attacks: [
      { nameTh: 'ดาบสั้นขึ้นสนิม (Shortsword)', type: 'melee', rangeFt: 5, hitBonus: 4, damage: '1d6+2', damageType: 'แทง' },
      { nameTh: 'ธนูสั้น (Shortbow)', type: 'ranged', rangeFt: 80, hitBonus: 4, damage: '1d6+2', damageType: 'แทง' }
    ],
    descTh: 'โครงกระดูกที่ถูกปลุกชีพด้วยมนตร์ดำ คอยเฝ้าสุสานและหอคอยโบราณอย่างไม่รู้จักเหน็ดเหนื่อย'
  },
  zombie: {
    id: 'zombie',
    nameTh: 'ซอมบี้ (Zombie)',
    typeTh: 'อันเดด ขนาดกลาง',
    icon: '🧟',
    color: '#4d7c0f',
    cr: '1/4',
    xp: 50,
    ac: 8,
    maxHp: 22,
    speed: 20,
    abilities: { str: 13, dex: 6, con: 16, int: 3, wis: 6, cha: 5 },
    traits: ['อึดเกินตาย (Undead Fortitude): เมื่อเหลือ 0 HP มีโอกาสลุกขึ้นมาเหลือ 1 HP (ยกเว้นโดนแสงศักดิ์สิทธิ์หรือ Critical)'],
    attacks: [
      { nameTh: 'ทุบกระแทก (Slam)', type: 'melee', rangeFt: 5, hitBonus: 3, damage: '1d6+1', damageType: 'กระแทก' }
    ],
    descTh: 'ศพเดินได้ที่เคลื่อนไหวช้าแต่ตายยากมาก แพ้ทางพลังศักดิ์สิทธิ์ของนักบวช'
  },
  bandit: {
    id: 'bandit',
    nameTh: 'โจรป่า (Bandit)',
    typeTh: 'มนุษย์ ขนาดกลาง',
    icon: '🥷',
    color: '#92400e',
    cr: '1/8',
    xp: 25,
    ac: 12,
    maxHp: 11,
    speed: 30,
    abilities: { str: 11, dex: 12, con: 12, int: 10, wis: 10, cha: 10 },
    traits: [],
    attacks: [
      { nameTh: 'ดาบโค้ง (Scimitar)', type: 'melee', rangeFt: 5, hitBonus: 3, damage: '1d6+1', damageType: 'ฟัน' },
      { nameTh: 'หน้าไม้เบา (Light Crossbow)', type: 'ranged', rangeFt: 80, hitBonus: 3, damage: '1d8+1', damageType: 'แทง' }
    ],
    descTh: 'โจรดักปล้นตามเส้นทางคาราวาน มักทำงานเป็นกลุ่ม'
  },
  cultist: {
    id: 'cultist',
    nameTh: 'สาวกลัทธิมืด (Cultist)',
    typeTh: 'มนุษย์ ขนาดกลาง',
    icon: '🧙‍♂️',
    color: '#6b21a8',
    cr: '1/8',
    xp: 25,
    ac: 12,
    maxHp: 9,
    speed: 30,
    abilities: { str: 11, dex: 12, con: 10, int: 10, wis: 11, cha: 10 },
    traits: ['ศรัทธาอันมืดมิด (Dark Devotion): ได้เปรียบเมื่อทอยต้านการถูกสะกดจิตหรือหวาดกลัว'],
    attacks: [
      { nameTh: 'กริชพิธีกรรม (Scimitar)', type: 'melee', rangeFt: 5, hitBonus: 3, damage: '1d6+1', damageType: 'ฟัน' }
    ],
    descTh: 'ผู้คลั่งไคล้ศาสตร์มืดในผ้าคลุมสีหม่น ยอมสละชีวิตเพื่อพิธีกรรมต้องห้าม'
  },
  orc: {
    id: 'orc',
    nameTh: 'ออร์ค (Orc)',
    typeTh: 'มนุษย์เผ่าออร์ค ขนาดกลาง',
    icon: '🧌',
    color: '#3f6212',
    cr: '1/2',
    xp: 100,
    ac: 13,
    maxHp: 15,
    speed: 30,
    abilities: { str: 16, dex: 12, con: 16, int: 7, wis: 11, cha: 10 },
    traits: ['พุ่งเข้าชาร์จ (Aggressive): ใช้ Bonus Action วิ่งพุ่งเข้าหาศัตรูได้เต็มระยะ'],
    attacks: [
      { nameTh: 'ขวานยักษ์ (Greataxe)', type: 'melee', rangeFt: 5, hitBonus: 5, damage: '1d12+3', damageType: 'ฟัน' },
      { nameTh: 'หอกซัด (Javelin)', type: 'ranged', rangeFt: 30, hitBonus: 5, damage: '1d6+3', damageType: 'แทง' }
    ],
    descTh: 'นักรบออร์คดุดัน ฟันขวานยักษ์แรงมาก หากไม่รีบจัดการอาจโค่นแนวหน้าได้ในพริบตา'
  },
  bugbear: {
    id: 'bugbear',
    nameTh: 'บักแบร์ (Bugbear)',
    typeTh: 'มนุษย์เผ่าก็อบลิน ขนาดกลาง',
    icon: '🐻',
    color: '#7c2d12',
    cr: '1',
    xp: 200,
    ac: 16,
    maxHp: 27,
    speed: 30,
    abilities: { str: 15, dex: 14, con: 13, int: 8, wis: 11, cha: 9 },
    traits: ['จอมโหด (Brute): โจมตีประชิดแรงเป็นพิเศษ', 'ลอบโจมตี (Surprise Attack): +2d6 ดาเมจหากศัตรูไม่ทันตั้งตัว'],
    attacks: [
      { nameTh: 'ลูกตุ้มหนาม (Morningstar)', type: 'melee', rangeFt: 5, hitBonus: 4, damage: '2d8+2', damageType: 'แทง' },
      { nameTh: 'หอกซัด (Javelin)', type: 'ranged', rangeFt: 30, hitBonus: 4, damage: '1d6+2', damageType: 'แทง' }
    ],
    descTh: 'ยักษ์ขนปุยสายพันธุ์ก็อบลินขนาดใหญ่ ชอบซุ่มโจมตีและทุบด้วยลูกตุ้มหนามสุดโหด'
  },
  giant_spider: {
    id: 'giant_spider',
    nameTh: 'แมงมุมยักษ์ (Giant Spider)',
    typeTh: 'สัตว์ป่า ขนาดใหญ่',
    icon: '🕷️',
    color: '#312e81',
    cr: '1',
    xp: 200,
    ac: 14,
    maxHp: 26,
    speed: 30,
    abilities: { str: 14, dex: 16, con: 12, int: 2, wis: 11, cha: 4 },
    traits: ['ไต่กำแพง (Spider Climb)', 'พ่นใยพันธนาการ (Web)'],
    attacks: [
      { nameTh: 'เขี้ยวพิษ (Bite)', type: 'melee', rangeFt: 5, hitBonus: 5, damage: '1d8+3', damageType: 'แทง + พิษ (2d8 CON DC 11)' },
      { nameTh: 'พ่นใยเหนียว (Web)', type: 'ranged', rangeFt: 30, hitBonus: 5, damage: '0', damageType: 'พันธนาการ (Restrained)', applyCondition: 'restrained' }
    ],
    descTh: 'แมงมุมยักษ์ที่ซ่อนตัวตามเพดานถ้ำ พ่นใยตรึงเหยื่อแล้วพุ่งมากัดด้วยเขี้ยวพิษ'
  },
  dark_acolyte: {
    id: 'dark_acolyte',
    nameTh: 'จอมเวทศิลาดำ (Dark Acolyte)',
    typeTh: 'มนุษย์จอมเวท ขนาดกลาง (บอส)',
    icon: '🧙',
    color: '#7e22ce',
    cr: '2',
    xp: 450,
    ac: 14,
    maxHp: 34,
    speed: 30,
    abilities: { str: 10, dex: 12, con: 13, int: 15, wis: 14, cha: 12 },
    traits: ['ผู้คุมคัมภีร์เงา: ร่ายเวทมืดจากระยะไกลได้'],
    attacks: [
      { nameTh: 'ศรเงามืด (Shadow Bolt)', type: 'ranged', rangeFt: 60, hitBonus: 5, damage: '2d6+2', damageType: 'ความตาย (Necrotic)' },
      { nameTh: 'คทาศิลา (Dark Staff)', type: 'melee', rangeFt: 5, hitBonus: 3, damage: '1d8+1', damageType: 'กระแทก' }
    ],
    descTh: 'ผู้นำลัทธิเงาผู้พยายามปลุกชีพนักรบโครงกระดูกบนยอดหอคอยศิลาดำ'
  }
};
