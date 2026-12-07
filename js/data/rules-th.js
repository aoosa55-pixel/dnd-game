// ============================================================================
// D&D 5e Basic Rules (2018) - Thai Core Rules Data
// Translated & structured from DnD_BasicRules_2018.pdf
// ============================================================================

window.DnD = window.DnD || {};

window.DnD.RULES = {
  abilities: {
    str: {
      id: 'str',
      short: 'STR',
      nameTh: 'พละกำลัง',
      nameEn: 'Strength',
      descTh: 'วัดความแข็งแกร่งทางกายภาพ ใช้สำหรับการโจมตีระยะประชิด พังประตู ยกของหนัก และปีนป่าย'
    },
    dex: {
      id: 'dex',
      short: 'DEX',
      nameTh: 'ความคล่องแคล่ว',
      nameEn: 'Dexterity',
      descTh: 'วัดความว่องไว การทรงตัว และปฏิกิริยา ใช้สำหรับอาวุธระยะไกล อาวุธเบา ค่าเกราะ (AC) ลำดับเทิร์น (Initiative) และการลอบเร้น'
    },
    con: {
      id: 'con',
      short: 'CON',
      nameTh: 'ความอึดทน',
      nameEn: 'Constitution',
      descTh: 'วัดสุขภาพ พลังชีวิต และความอดทน เพิ่มพลังชีวิตสูงสุด (HP) และช่วยรักษาสมาธิเวทมนตร์ (Concentration)'
    },
    int: {
      id: 'int',
      short: 'INT',
      nameTh: 'สติปัญญา',
      nameEn: 'Intelligence',
      descTh: 'วัดความฉลาด ความจำ และการวิเคราะห์ ใช้เป็นค่าหลักของพ่อมด (Wizard) และความรู้ด้านเวทมนตร์/ประวัติศาสตร์'
    },
    wis: {
      id: 'wis',
      short: 'WIS',
      nameTh: 'ปัญญาญาณ',
      nameEn: 'Wisdom',
      descTh: 'วัดประสาทสัมผัส สัญชาตญาณ และความเข้าใจโลก ใช้เป็นค่าหลักของนักบวช (Cleric) และการสังเกตการณ์ (Perception)'
    },
    cha: {
      id: 'cha',
      short: 'CHA',
      nameTh: 'เสน่ห์บารมี',
      nameEn: 'Charisma',
      descTh: 'วัดความมั่นใจ วาทศิลป์ และภาวะผู้นำ ใช้ในการเจรจาต่อรอง หลอกลวง หรือข่มขู่'
    }
  },

  skills: [
    { id: 'athletics', ability: 'str', nameTh: 'กรีฑา / พละกำลัง', nameEn: 'Athletics', descTh: 'ปีนหน้าผา กระโดดไกล ว่ายน้ำฝ่ากระแสน้ำ หรือจับล็อกศัตรู' },
    { id: 'acrobatics', ability: 'dex', nameTh: 'กายกรรม', nameEn: 'Acrobatics', descTh: 'ทรงตัวบนพื้นลื่น ตีลังกาหลบหลีก หรือลงพื้นอย่างปลอดภัย' },
    { id: 'sleightOfHand', ability: 'dex', nameTh: 'มือไว', nameEn: 'Sleight of Hand', descTh: 'ล้วงกระเป๋า ซ่อนของในมือ หรือสะเดาะกลไกอย่างแนบเนียน' },
    { id: 'stealth', ability: 'dex', nameTh: 'ลอบเร้น', nameEn: 'Stealth', descTh: 'ซ่อนตัวในเงามืด ย่องผ่านยาม หรือแอบเข้าใกล้ศัตรูโดยไม่ให้รู้ตัว' },
    { id: 'arcana', ability: 'int', nameTh: 'ศาสตร์เวทมนตร์', nameEn: 'Arcana', descTh: 'ความรู้เรื่องคาถา ไอเทมเวท สัญลักษณ์อาคม และต่างมิติ' },
    { id: 'history', ability: 'int', nameTh: 'ประวัติศาสตร์', nameEn: 'History', descTh: 'จดจำเหตุการณ์ในอดีต อาณาจักรโบราณ สงคราม และตำนาน' },
    { id: 'investigation', ability: 'int', nameTh: 'การสืบสวน', nameEn: 'Investigation', descTh: 'หาเบาะแส วิเคราะห์กับดัก ประตูลับ และปะติดปะต่อข้อมูล' },
    { id: 'nature', ability: 'int', nameTh: 'ธรรมชาติวิทยา', nameEn: 'Nature', descTh: 'ความรู้เรื่องภูมิประเทศ พืช สัตว์ และสภาพอากาศ' },
    { id: 'religion', ability: 'int', nameTh: 'ศาสนาและพิธีกรรม', nameEn: 'Religion', descTh: 'ความรู้เรื่องเทพเจ้า พิธีกรรม สัญลักษณ์ศักดิ์สิทธิ์ และลัทธิลับ' },
    { id: 'animalHandling', ability: 'wis', nameTh: 'การควบคุมสัตว์', nameEn: 'Animal Handling', descTh: 'ทำให้สัตว์เชื่อง สงบลง หรือควบคุมพาหนะยามคับขัน' },
    { id: 'insight', ability: 'wis', nameTh: 'อ่านใจ / หยั่งรู้', nameEn: 'Insight', descTh: 'จับโกหก อ่านภาษากาย และคาดเดาเจตนาที่แท้จริงของอีกฝ่าย' },
    { id: 'medicine', ability: 'wis', nameTh: 'การแพทย์', nameEn: 'Medicine', descTh: 'ปฐมพยาบาลเพื่อนที่ใกล้ตาย (0 HP) หรือวินิจฉัยโรคและพิษ' },
    { id: 'perception', ability: 'wis', nameTh: 'การสังเกต', nameEn: 'Perception', descTh: 'มองเห็น ได้ยิน หรือรับรู้ภัยซ่อนเร้น กับดัก และศัตรูที่ซุ่มอยู่' },
    { id: 'survival', ability: 'wis', nameTh: 'การเอาตัวรอด', nameEn: 'Survival', descTh: 'แกะรอย ล่าสัตว์ นำทางในป่าไม่ให้หลง และพยากรณ์อากาศ' },
    { id: 'deception', ability: 'cha', nameTh: 'การหลอกลวง', nameEn: 'Deception', descTh: 'โกหกหน้าตาย ปลอมตัว หรือเบี่ยงเบนความสนใจด้วยคำพูด' },
    { id: 'intimidation', ability: 'cha', nameTh: 'การข่มขู่', nameEn: 'Intimidation', descTh: 'กดดันด้วยคำขู่ ท่าทางดุดัน เพื่อให้ศัตรูยอมจำนนหรือคายความลับ' },
    { id: 'performance', ability: 'cha', nameTh: 'การแสดง', nameEn: 'Performance', descTh: 'เล่นดนตรี ร้องเพลง เล่านิทาน หรือแสดงละครสร้างความประทับใจ' },
    { id: 'persuasion', ability: 'cha', nameTh: 'การเจรจาโน้มน้าว', nameEn: 'Persuasion', descTh: 'พูดคุยด้วยเหตุผล มารยาท และความจริงใจเพื่อขอความร่วมมือหรือต่อราคา' }
  ],

  standardArray: [15, 14, 13, 12, 10, 8],
  pointBuyCosts: { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 },

  xpTable: [
    { level: 1, xp: 0, prof: 2 },
    { level: 2, xp: 300, prof: 2 },
    { level: 3, xp: 900, prof: 2 },
    { level: 4, xp: 2700, prof: 2 },
    { level: 5, xp: 6500, prof: 3 },
    { level: 6, xp: 14000, prof: 3 },
    { level: 7, xp: 23000, prof: 3 },
    { level: 8, xp: 34000, prof: 3 },
    { level: 9, xp: 48000, prof: 4 },
    { level: 10, xp: 64000, prof: 4 }
  ],

  alignments: [
    { id: 'LG', nameTh: 'มีระเบียบ-ดี (Lawful Good)', descTh: 'ยึดมั่นในความถูกต้อง กฎเกณฑ์ และเกียรติยศ' },
    { id: 'NG', nameTh: 'เป็นกลาง-ดี (Neutral Good)', descTh: 'ทำดีช่วยเหลือผู้อื่นตามความเหมาะสม ไม่ยึดติดกฎมากเกินไป' },
    { id: 'CG', nameTh: 'อิสระ-ดี (Chaotic Good)', descTh: 'รักอิสระ ทำตามเสียงหัวใจเพื่อช่วยเหลือผู้เดือดร้อน' },
    { id: 'LN', nameTh: 'มีระเบียบ-กลาง (Lawful Neutral)', descTh: 'ยึดมั่นในกฎหมาย ธรรมเนียม หรือคำสาบานเป็นหลัก' },
    { id: 'N',  nameTh: 'เป็นกลางแท้ (True Neutral)', descTh: 'ไม่เข้าข้างฝ่ายใด ตัดสินใจตามสถานการณ์ตรงหน้า' },
    { id: 'CN', nameTh: 'อิสระ-กลาง (Chaotic Neutral)', descTh: 'รักอิสระเหนือสิ่งอื่นใด ทำตามอารมณ์และความต้องการของตน' },
    { id: 'LE', nameTh: 'มีระเบียบ-ร้าย (Lawful Evil)', descTh: 'แสวงหาอำนาจและผลประโยชน์อย่างมีแผนการและกติกา' },
    { id: 'NE', nameTh: 'เป็นกลาง-ร้าย (Neutral Evil)', descTh: 'ทำทุกอย่างเพื่อผลประโยชน์ตนเองโดยไม่สนศีลธรรม' },
    { id: 'CE', nameTh: 'อิสระ-ร้าย (Chaotic Evil)', descTh: 'ทำลายล้างตามใจปรารถนา ไร้กฎเกณฑ์' }
  ],

  races: {
    dwarf_hill: {
      id: 'dwarf_hill',
      parent: 'Dwarf',
      nameTh: 'คนแคระเนินเขา (Hill Dwarf)',
      icon: '⛏️',
      speed: 25,
      size: 'กลาง (Medium)',
      darkvision: 60,
      bonuses: { con: 2, wis: 1 },
      hpBonusPerLevel: 1,
      languages: ['ภาษากลาง (Common)', 'ภาษาคนแคระ (Dwarvish)'],
      descTh: 'ทรหดอดทน ประสาทสัมผัสเฉียบคม มีเลือดนักสู้และความต้านทานพิษ เหมาะมากกับนักบวช (Cleric) หรือนักรบสายถึก',
      traits: [
        { name: 'มองเห็นในความมืด (Darkvision 60 ฟุต)', desc: 'มองเห็นในที่มืดสลัวได้เหมือนแสงปกติ และในความมืดสนิทเป็นภาพขาว-ดำ' },
        { name: 'ความทรหดของคนแคระ (Dwarven Resilience)', desc: 'ได้เปรียบ (Advantage) เมื่อทอยต้านพิษ และรับดาเมจพิษเพียงครึ่งเดียว' },
        { name: 'กายาแข็งแกร่ง (Dwarven Toughness)', desc: 'พลังชีวิตสูงสุด (Max HP) เพิ่มขึ้น +1 ทุกเลเวล' },
        { name: 'ความชำนาญอาวุธคนแคระ', desc: 'ชำนาญขวานศึก (Battleaxe), ขวานมือ (Handaxe), ค้อนเบา และค้อนศึก' }
      ]
    },
    dwarf_mountain: {
      id: 'dwarf_mountain',
      parent: 'Dwarf',
      nameTh: 'คนแคระภูเขา (Mountain Dwarf)',
      icon: '🪓',
      speed: 25,
      size: 'กลาง (Medium)',
      darkvision: 60,
      bonuses: { con: 2, str: 2 },
      hpBonusPerLevel: 0,
      languages: ['ภาษากลาง (Common)', 'ภาษาคนแคระ (Dwarvish)'],
      descTh: 'แข็งแกร่งและกำยำ เติบโตในขุนเขาแกร่งกล้า ได้โบนัส STR +2 และ CON +2 เหมาะสุดๆ สำหรับนักรบแนวหน้า (Fighter)',
      traits: [
        { name: 'มองเห็นในความมืด (Darkvision 60 ฟุต)', desc: 'มองเห็นในที่มืดสลัวได้เหมือนแสงปกติ และในความมืดสนิทเป็นภาพขาว-ดำ' },
        { name: 'ความทรหดของคนแคระ (Dwarven Resilience)', desc: 'ได้เปรียบ (Advantage) เมื่อทอยต้านพิษ และรับดาเมจพิษเพียงครึ่งเดียว' },
        { name: 'การฝึกสวมเกราะคนแคระ', desc: 'ชำนาญการสวมเกราะเบา (Light Armor) และเกราะกลาง (Medium Armor)' },
        { name: 'ความชำนาญอาวุธคนแคระ', desc: 'ชำนาญขวานศึก (Battleaxe), ขวานมือ (Handaxe), ค้อนเบา และค้อนศึก' }
      ]
    },
    elf_high: {
      id: 'elf_high',
      parent: 'Elf',
      nameTh: 'ไฮเอลฟ์ (High Elf)',
      icon: '✨',
      speed: 30,
      size: 'กลาง (Medium)',
      darkvision: 60,
      bonuses: { dex: 2, int: 1 },
      skillProficiencies: ['perception'],
      extraCantrip: 'fireBolt',
      languages: ['ภาษากลาง (Common)', 'ภาษาเอลฟ์ (Elvish)', 'ภาษามังกร (Draconic)'],
      descTh: 'สง่างาม ปราดเปรื่อง และเชี่ยวชาญเวทมนตร์ตั้งแต่กำเนิด ได้โบนัส DEX +2, INT +1 และร่ายคาถาพื้นฐานได้เพิ่ม 1 บท เหมาะกับพ่อมด (Wizard)',
      traits: [
        { name: 'มองเห็นในความมืด (Darkvision 60 ฟุต)', desc: 'มองเห็นในความมืดสลัวได้ชัดเจน และมองในความมืดสนิทเป็นภาพขาว-ดำ' },
        { name: 'ประสาทสัมผัสเฉียบไว (Keen Senses)', desc: 'ชำนาญทักษะการสังเกต (Perception) อัตโนมัติ' },
        { name: 'สายเลือดภูต (Fey Ancestry)', desc: 'ได้เปรียบ (Advantage) เมื่อทอยต้านการถูกสะกดจิต (Charmed) และเวทมนตร์ไม่สามารถทำให้หลับได้' },
        { name: 'คาถาติดตัว (High Elf Cantrip)', desc: 'รู้คาถาพื้นฐานของพ่อมด 1 บท (Fire Bolt) โดยใช้ INT ในการร่าย' }
      ]
    },
    elf_wood: {
      id: 'elf_wood',
      parent: 'Elf',
      nameTh: 'เอลฟ์ป่า (Wood Elf)',
      icon: '🏹',
      speed: 35,
      size: 'กลาง (Medium)',
      darkvision: 60,
      bonuses: { dex: 2, wis: 1 },
      skillProficiencies: ['perception'],
      languages: ['ภาษากลาง (Common)', 'ภาษาเอลฟ์ (Elvish)'],
      descTh: 'ว่องไวปราดเปรียว เดินเร็วกว่าเผ่าอื่น (35 ฟุต) ซ่อนตัวในธรรมชาติได้ดี เหมาะกับโจร (Rogue) หรือนักธนู',
      traits: [
        { name: 'ฝีเท้าสายลม (Fleet of Foot)', desc: 'ความเร็วในการเดินพื้นฐานเพิ่มเป็น 35 ฟุต (7 ช่องต่อเทิร์น)' },
        { name: 'หน้ากากแห่งพงไพร (Mask of the Wild)', desc: 'สามารถซ่อนตัวได้แม้มีเพียงพุ่มไม้ หมอก ฝน หรือเงาไม้บังเบาๆ' },
        { name: 'ประสาทสัมผัสเฉียบไว (Keen Senses)', desc: 'ชำนาญทักษะการสังเกต (Perception) อัตโนมัติ' },
        { name: 'สายเลือดภูต (Fey Ancestry)', desc: 'ได้เปรียบ (Advantage) ต้านการถูกสะกดจิต และไม่หลับจากเวทมนตร์' }
      ]
    },
    halfling_lightfoot: {
      id: 'halfling_lightfoot',
      parent: 'Halfling',
      nameTh: 'ฮาล์ฟลิงฝีเท้าเบา (Lightfoot Halfling)',
      icon: '🍀',
      speed: 25,
      size: 'เล็ก (Small)',
      darkvision: 0,
      bonuses: { dex: 2, cha: 1 },
      languages: ['ภาษากลาง (Common)', 'ภาษาฮาล์ฟลิง (Halfling)'],
      descTh: 'ตัวเล็ก คล่องแคล่ว โชคดีสุดๆ (ทอยได้ 1 ทอยใหม่ได้!) และแอบหลังเพื่อนได้เก่งมาก เหมาะสุดๆ สำหรับโจร (Rogue)',
      traits: [
        { name: 'โชคช่วย (Lucky)', desc: 'เมื่อทอย d20 ออก 1 (โจมตี/เช็กสกิล/เซฟ) สามารถทอยใหม่ได้ทันที!' },
        { name: 'ใจกล้า (Brave)', desc: 'ได้เปรียบ (Advantage) เมื่อทอยต้านความหวาดกลัว (Frightened)' },
        { name: 'ลื่นไหลโดยธรรมชาติ (Naturally Stealthy)', desc: 'สามารถซ่อนตัวหลังสิ่งมีชีวิตที่ตัวใหญ่กว่าตัวเองได้' },
        { name: 'ปราดเปรียว (Halfling Nimbleness)', desc: 'เดินผ่านช่องของศัตรูที่ตัวใหญ่กว่าได้' }
      ]
    },
    halfling_stout: {
      id: 'halfling_stout',
      parent: 'Halfling',
      nameTh: 'ฮาล์ฟลิงใจแกร่ง (Stout Halfling)',
      icon: '🛡️',
      speed: 25,
      size: 'เล็ก (Small)',
      darkvision: 0,
      bonuses: { dex: 2, con: 1 },
      languages: ['ภาษากลาง (Common)', 'ภาษาฮาล์ฟลิง (Halfling)'],
      descTh: 'ตัวเล็กแต่ใจใหญ่ อึดทนและต้านพิษได้เหมือนคนแคระ พร้อมสกิลโชคช่วย (Lucky)',
      traits: [
        { name: 'โชคช่วย (Lucky)', desc: 'เมื่อทอย d20 ออก 1 สามารถทอยใหม่ได้ทันที!' },
        { name: 'ใจกล้า (Brave)', desc: 'ได้เปรียบ (Advantage) เมื่อทอยต้านความหวาดกลัว (Frightened)' },
        { name: 'ความทนทานของฮาล์ฟลิง (Stout Resilience)', desc: 'ได้เปรียบ (Advantage) ต้านพิษ และรับดาเมจพิษเพียงครึ่งเดียว' }
      ]
    },
    human: {
      id: 'human',
      parent: 'Human',
      nameTh: 'มนุษย์ (Human)',
      icon: '👑',
      speed: 30,
      size: 'กลาง (Medium)',
      darkvision: 0,
      bonuses: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 },
      languages: ['ภาษากลาง (Common)', 'ภาษาเอลฟ์ (Elvish)'],
      descTh: 'ปรับตัวเก่งและรอบด้าน ได้โบนัสค่าพลังทุกค่า +1 เหมาะกับทุกอาชีพและมือใหม่ที่อยากเล่นสมดุล',
      traits: [
        { name: 'ความรอบด้านของมนุษย์ (Versatile)', desc: 'ค่าพลังทั้ง 6 ค่าเพิ่มขึ้นอย่างละ +1 ทันที' },
        { name: 'ผู้บุกเบิก (Adaptable)', desc: 'เรียนรู้ภาษาเสริมได้อีก 1 ภาษา และเข้ากับทุกเผ่าพันธุ์ได้ดี' }
      ]
    }
  },

  classes: {
    fighter: {
      id: 'fighter',
      nameTh: 'นักรบ (Fighter)',
      roleTh: 'แนวหน้า / ดาเมจกายภาพ / แทงก์',
      icon: '⚔️',
      color: '#c95c3c',
      hitDie: 10,
      primaryAbility: 'str',
      savingThrows: ['str', 'con'],
      skillChoices: 2,
      allowedSkills: ['acrobatics', 'animalHandling', 'athletics', 'history', 'insight', 'intimidation', 'perception', 'survival'],
      armorProf: 'เกราะทุกชนิดและโล่',
      weaponProf: 'อาวุธพื้นฐานและอาวุธสงครามทุกชนิด',
      spellcasting: null,
      startingGold: 15,
      defaultEquipment: {
        armor: 'chain_mail',
        shield: true,
        weapons: ['longsword', 'handaxe'],
        items: ['potion_healing', 'torch', 'rope']
      },
      descTh: 'ปรมาจารย์ด้านการต่อสู้ ถืออาวุธและใส่เกราะหนักได้ทุกชนิด อึดที่สุดในปาร์ตี้ และมีท่าฟื้นเลือดตัวเองได้ (Second Wind)',
      features: [
        { level: 1, id: 'fighting_style', name: 'สไตล์การต่อสู้: ป้องกัน (Defense)', desc: 'เมื่อสวมเกราะ ค่าเกราะ (AC) เพิ่มขึ้น +1' },
        { level: 1, id: 'second_wind', name: 'ฮึดสู้ (Second Wind)', desc: 'ใช้ Bonus Action ฟื้นพลังชีวิต 1d10 + เลเวลนักรบ (1 ครั้งต่อ Short/Long Rest)', usesMax: 1, restType: 'short' },
        { level: 2, id: 'action_surge', name: 'เร่งจังหวะ (Action Surge)', desc: 'ใช้ Action เพิ่มได้อีก 1 ครั้งในเทิร์นนี้ (1 ครั้งต่อ Short/Long Rest)', usesMax: 1, restType: 'short' },
        { level: 3, id: 'improved_critical', name: 'แชมเปี้ยน: โจมตีจุดตาย (Improved Critical)', desc: 'ทอยโจมตีออก 19 หรือ 20 นับเป็น Critical Hit!' }
      ],
      quickBuild: {
        name: 'บรูนอร์ ขวานเหล็ก',
        race: 'dwarf_mountain',
        background: 'soldier',
        alignment: 'LG',
        scores: { str: 15, dex: 12, con: 14, int: 8, wis: 13, cha: 10 },
        skills: ['athletics', 'perception']
      }
    },
    wizard: {
      id: 'wizard',
      nameTh: 'พ่อมด (Wizard)',
      roleTh: 'จอมเวท / ดาเมจหมู่ / ควบคุมสนาม',
      icon: '🔮',
      color: '#4e8df5',
      hitDie: 6,
      primaryAbility: 'int',
      savingThrows: ['int', 'wis'],
      skillChoices: 2,
      allowedSkills: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'religion'],
      armorProf: 'ไม่มีเกราะ',
      weaponProf: 'มีดสั้น ไม้เท้า หน้าไม้เบา',
      spellcasting: {
        ability: 'int',
        cantripsKnown: 3,
        spellsPreparedFormula: 'int+level',
        slotsByLevel: {
          1: { 1: 2 },
          2: { 1: 3 },
          3: { 1: 4, 2: 2 },
          4: { 1: 4, 2: 3 },
          5: { 1: 4, 2: 3, 3: 2 }
        },
        startingCantrips: ['fireBolt', 'rayOfFrost', 'mageHand'],
        startingSpells: ['magicMissile', 'burningHands', 'shield', 'mageArmor', 'sleep']
      },
      startingGold: 10,
      defaultEquipment: {
        armor: 'none',
        shield: false,
        weapons: ['quarterstaff', 'dagger'],
        items: ['potion_healing', 'spellbook', 'arcane_focus']
      },
      descTh: 'นักปราชญ์ผู้เชี่ยวชาญศาสตร์อาคม ตัวบางแต่พลังทำลายล้างและเวทพลิกสถานการณ์สูงมาก ร่ายลูกไฟ แสงน้ำแข็ง และเกราะเวทมนตร์ได้',
      features: [
        { level: 1, id: 'spellcasting_wiz', name: 'การร่ายเวทอาคม (Spellcasting)', desc: 'ใช้ INT ในการคำนวณโบนัสโจมตีเวทและค่า Spell Save DC' },
        { level: 1, id: 'arcane_recovery', name: 'ฟื้นฟูพลังเวท (Arcane Recovery)', desc: 'เมื่อพักสั้น (Short Rest) ฟื้นช่องเวทเลเวล 1 ได้ 1 ช่อง (1 ครั้งต่อวัน)', usesMax: 1, restType: 'long' },
        { level: 2, id: 'sculpt_spells', name: 'สาย Evocation: ป้องกันพวกพ้อง', desc: 'เวทโจมตีวงกว้างสามารถเว้นเพื่อนร่วมทีมไม่ให้โดนดาเมจได้' }
      ],
      quickBuild: {
        name: 'เอลาริส แสงดารา',
        race: 'elf_high',
        background: 'sage',
        alignment: 'NG',
        scores: { str: 8, dex: 14, con: 13, int: 15, wis: 12, cha: 10 },
        skills: ['arcana', 'investigation']
      }
    },
    cleric: {
      id: 'cleric',
      nameTh: 'นักบวช (Cleric)',
      roleTh: 'ฮีลเลอร์ / ซัพพอร์ต / แทงก์รอง',
      icon: '✝️',
      color: '#e6b84c',
      hitDie: 8,
      primaryAbility: 'wis',
      savingThrows: ['wis', 'cha'],
      skillChoices: 2,
      allowedSkills: ['history', 'insight', 'medicine', 'persuasion', 'religion'],
      armorProf: 'เกราะเบา เกราะกลาง เกราะหนัก (Life Domain) และโล่',
      weaponProf: 'อาวุธพื้นฐานทั้งหมด',
      spellcasting: {
        ability: 'wis',
        cantripsKnown: 3,
        spellsPreparedFormula: 'wis+level',
        slotsByLevel: {
          1: { 1: 2 },
          2: { 1: 3 },
          3: { 1: 4, 2: 2 },
          4: { 1: 4, 2: 3 },
          5: { 1: 4, 2: 3, 3: 2 }
        },
        startingCantrips: ['sacredFlame', 'guidance', 'spareTheDying'],
        startingSpells: ['cureWounds', 'healingWord', 'guidingBolt', 'bless', 'shieldOfFaith']
      },
      startingGold: 15,
      defaultEquipment: {
        armor: 'scale_mail',
        shield: true,
        weapons: ['mace', 'light_crossbow'],
        items: ['potion_healing', 'holy_symbol', 'torch']
      },
      descTh: 'ผู้รับใช้ทวยเทพสายชีวิต (Life Domain) ฮีลแรงที่สุดในเกม บัฟเพื่อน ใส่เกราะถือโล่ช่วยชนได้ และปราบอันเดดได้ดีเยี่ยม',
      features: [
        { level: 1, id: 'disciple_of_life', name: 'สาวกแห่งชีวิต (Disciple of Life)', desc: 'เวทรักษาตั้งแต่เลเวล 1 ขึ้นไป จะฮีลเพิ่มอีก 2 + เลเวลเวท (เช่น เวท Lv.1 ฮีลเพิ่ม +3)' },
        { level: 1, id: 'spellcasting_cle', name: 'การร่ายเวทศักดิ์สิทธิ์', desc: 'ใช้ WIS ในการคำนวณโบนัสโจมตีเวทและค่า Spell Save DC' },
        { level: 2, id: 'preserve_life', name: 'สื่อพลังเทพ: รักษาหมู่ (Preserve Life)', desc: 'ฟื้น HP รวม 5 × เลเวล แบ่งให้เพื่อนในระยะ 30 ฟุตได้ (สูงสุดไม่เกินครึ่งหลอด)', usesMax: 1, restType: 'short' }
      ],
      quickBuild: {
        name: 'เซราฟิน่า แห่งรุ่งอรุณ',
        race: 'human',
        background: 'acolyte',
        alignment: 'LG',
        scores: { str: 14, dex: 10, con: 13, int: 8, wis: 15, cha: 12 },
        skills: ['medicine', 'persuasion']
      }
    },
    rogue: {
      id: 'rogue',
      nameTh: 'โจร / นักลอบเร้น (Rogue)',
      roleTh: 'ลอบโจมตี / ดาเมจเดี่ยวสูง / แก้กับดัก',
      icon: '🗡️',
      color: '#9b6bdf',
      hitDie: 8,
      primaryAbility: 'dex',
      savingThrows: ['dex', 'int'],
      skillChoices: 4,
      allowedSkills: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'performance', 'persuasion', 'sleightOfHand', 'stealth'],
      armorProf: 'เกราะเบา',
      weaponProf: 'อาวุธพื้นฐาน ดาบเรเปียร์ ดาบสั้น หน้าไม้มือ',
      spellcasting: null,
      startingGold: 15,
      defaultEquipment: {
        armor: 'leather',
        shield: false,
        weapons: ['rapier', 'shortbow', 'dagger'],
        items: ['potion_healing', 'thieves_tools', 'rope']
      },
      descTh: 'เจ้าแห่งเงามืดและทักษะสารพัดประโยชน์ ลอบโจมตี (Sneak Attack) แรงมาก สะเดาะกลอนและปลดกับดักเก่งที่สุดในปาร์ตี้',
      features: [
        { level: 1, id: 'sneak_attack', name: 'ลอบโจมตี (Sneak Attack +1d6)', desc: 'เทิร์นละ 1 ครั้ง บวกดาเมจพิเศษ +1d6 (เพิ่มเป็น 2d6 ที่ Lv.3) เมื่อโจมตีแบบ Advantage หรือมีเพื่อนยืนประชิดเป้าหมาย' },
        { level: 1, id: 'expertise', name: 'ความเชี่ยวชาญพิเศษ (Expertise)', desc: 'โบนัสความชำนาญ (Proficiency) คูณ 2 สำหรับทักษะลอบเร้น (Stealth) และมือไว/สังเกต' },
        { level: 2, id: 'cunning_action', name: 'ไหวพริบเจ้าเล่ห์ (Cunning Action)', desc: 'ใช้ Bonus Action เพื่อวิ่งเร่ง (Dash), ถอยไม่โดนตีสวน (Disengage), หรือซ่อนตัว (Hide) ได้ทุกเทิร์น' }
      ],
      quickBuild: {
        name: 'ลิล่า เงาจาง',
        race: 'halfling_lightfoot',
        background: 'criminal',
        alignment: 'CN',
        scores: { str: 8, dex: 15, con: 13, int: 12, wis: 10, cha: 14 },
        skills: ['stealth', 'sleightOfHand', 'perception', 'deception']
      }
    }
  },

  backgrounds: {
    soldier: {
      id: 'soldier',
      nameTh: 'ทหารผ่านศึก (Soldier)',
      skills: ['athletics', 'intimidation'],
      featureTh: 'ยศทหาร: ทหารและยามตามเมืองต่างๆ มักให้เกียรติและยอมให้เข้าค่ายทหารที่เป็นมิตรได้',
      traitSample: 'ฉันเผชิญหน้ากับปัญหาตรงๆ และไม่เคยทิ้งเพื่อนไว้ข้างหลัง',
      idealSample: 'ความรับผิดชอบ — ฉันจะทำหน้าที่ปกป้องผู้บริสุทธิ์อย่างสุดกำลัง',
      bondSample: 'ฉันจะไม่ลืมสหายร่วมรบที่เคยช่วยชีวิตฉันไว้ในสนามรบ',
      flawSample: 'ฉันหัวดื้อและไม่ค่อยยอมรับว่าตัวเองคิดผิด'
    },
    sage: {
      id: 'sage',
      nameTh: 'นักปราชญ์ (Sage)',
      skills: ['arcana', 'history'],
      featureTh: 'นักค้นคว้า: หากไม่รู้ข้อมูลใดๆ คุณมักรู้เสมอว่าต้องไปค้นหาจากหอสมุดหรือผู้รู้คนไหน',
      traitSample: 'ไม่มีอะไรที่ฉันชอบมากไปกว่าปริศนาโบราณที่ยังไม่มีใครไขได้',
      idealSample: 'ความรู้ — เส้นทางสู่พลังและการพัฒนาตนเองคือปัญญา',
      bondSample: 'ฉันถือครองบันทึกโบราณที่มีความลับต้องห้ามซึ่งห้ามตกอยู่ในมือคนชั่ว',
      flawSample: 'ฉันมักวอกแวกง่ายเวลาเห็นตำราหรือสิ่งลึกลับตรงหน้า'
    },
    acolyte: {
      id: 'acolyte',
      nameTh: 'ศิษย์วิหาร (Acolyte)',
      skills: ['insight', 'religion'],
      featureTh: 'ที่พักพิงแห่งศรัทธา: คุณและเพื่อนร่วมปาร์ตี้สามารถขอรับการรักษาและที่พักฟรีได้ที่วิหารในศรัทธาเดียวกัน',
      traitSample: 'ฉันเห็นลางบอกเหตุจากทวยเทพในทุกเหตุการณ์ และมองโลกในแง่ดีเสมอ',
      idealSample: 'เมตตาธรรม — ฉันพร้อมช่วยเหลือผู้ตกทุกข์ได้ยากเสมอ',
      bondSample: 'ฉันจะปกป้องวิหารและผู้ศรัทธาด้วยชีวิต',
      flawSample: 'ฉันบางครั้งเชื่อใจคนที่อ้างตัวว่าศรัทธาในเทพองค์เดียวกันง่ายเกินไป'
    },
    criminal: {
      id: 'criminal',
      nameTh: 'อดีตอาชญากร (Criminal)',
      skills: ['deception', 'stealth'],
      featureTh: 'สายข่าวโลกมืด: คุณมีเส้นสายลับที่ช่วยส่งข่าวและหาข้อมูลในตลาดมืดตามเมืองต่างๆ ได้',
      traitSample: 'สิ่งแรกที่ฉันทำเมื่อเข้าห้องใหม่ คือมองหาทางหนีทีไล่และของมีค่า',
      idealSample: 'อิสรภาพ — โซ่ตรวนมีไว้ให้ทำลาย ไม่มีใครมาบงการชีวิตฉันได้',
      bondSample: 'มีของสำคัญที่ถูกขโมยไปจากฉัน และฉันต้องชิงมันกลับมาให้ได้',
      flawSample: 'เวลาเห็นสมบัติล้ำค่า ฉันแทบหยุดคิดเรื่องจะขโมยมันไม่ได้เลย'
    },
    folk_hero: {
      id: 'folk_hero',
      nameTh: 'วีรบุรุษชาวบ้าน (Folk Hero)',
      skills: ['animalHandling', 'survival'],
      featureTh: 'ไมตรีจากสามัญชน: ชาวบ้านทั่วไปยินดีต้อนรับ ให้ที่ซ่อนตัว และแบ่งปันอาหารให้คุณเสมอ',
      traitSample: 'ฉันตัดสินคนจากการกระทำไม่ใช่คำพูด และพร้อมช่วยคนเดือดร้อนทันที',
      idealSample: 'ความยุติธรรม — ไม่มีใครควรอยู่เหนือกฎหมายหรือกดขี่ผู้อ่อนแอ',
      bondSample: 'ฉันสาบานว่าจะปกป้องผู้ที่ไม่อาจปกป้องตนเองได้',
      flawSample: 'ฉันเชื่อมั่นในโชคชะตาของตัวเองมากเกินไปจนบางครั้งประมาท'
    },
    noble: {
      id: 'noble',
      nameTh: 'ขุนนาง (Noble)',
      skills: ['history', 'persuasion'],
      featureTh: 'อภิสิทธิ์ชนชั้นสูง: คุณได้รับการต้อนรับในสังคมชั้นสูงและขอเข้าพบขุนนางท้องถิ่นได้ง่าย',
      traitSample: 'วาจาอันไพเราะและกิริยาสง่างามของฉันทำให้ผู้คนยอมรับนับถือ',
      idealSample: 'หน้าที่ของขุนนาง — ผู้มีอำนาจมีหน้าที่ดูแลคุ้มครองผู้ที่อยู่ใต้ปกครอง',
      bondSample: 'เกียรติยศของตระกูลและพันธสัญญาคือสิ่งสำคัญที่สุด',
      flawSample: 'ฉันไม่ชอบให้มือเปื้อนโคลนและหงุดหงิดง่ายเวลาโดนดูหมิ่น'
    }
  },

  weapons: {
    longsword: {
      id: 'longsword', nameTh: 'ดาบยาว (Longsword)', type: 'melee', ability: 'str',
      damage: '1d8', damageType: 'ฟัน (Slashing)', rangeFt: 5, properties: ['Versatile (1d10)'],
      descTh: 'อาวุธคู่กายอัศวิน ถือมือเดียวคู่โล่ทำดาเมจ 1d8'
    },
    battleaxe: {
      id: 'battleaxe', nameTh: 'ขวานศึก (Battleaxe)', type: 'melee', ability: 'str',
      damage: '1d8', damageType: 'ฟัน (Slashing)', rangeFt: 5, properties: ['Versatile (1d10)'],
      descTh: 'ขวานหนักอันทรงพลังของนักรบคนแคระ'
    },
    handaxe: {
      id: 'handaxe', nameTh: 'ขวานขว้าง (Handaxe)', type: 'thrown', ability: 'str',
      damage: '1d6', damageType: 'ฟัน (Slashing)', rangeFt: 20, properties: ['Light', 'Thrown (20/60)'],
      descTh: 'ใช้ฟันระยะประชิดหรือขว้างใส่ศัตรูระยะ 20 ฟุตได้'
    },
    mace: {
      id: 'mace', nameTh: 'กระบองเหล็ก (Mace)', type: 'melee', ability: 'str',
      damage: '1d6', damageType: 'กระแทก (Bludgeoning)', rangeFt: 5, properties: [],
      descTh: 'อาวุธกระแทกประจำตัวนักบวช เหมาะกับทุบโครงกระดูก (Skeleton)'
    },
    quarterstaff: {
      id: 'quarterstaff', nameTh: 'ไม้เท้าเวท (Quarterstaff)', type: 'melee', ability: 'str',
      damage: '1d6', damageType: 'กระแทก (Bludgeoning)', rangeFt: 5, properties: ['Versatile (1d8)'],
      descTh: 'ไม้เท้ายาวสำหรับร่ายเวทและฟาดป้องกันตัว'
    },
    rapier: {
      id: 'rapier', nameTh: 'ดาบเรเปียร์ (Rapier)', type: 'melee', ability: 'finesse',
      damage: '1d8', damageType: 'แทง (Piercing)', rangeFt: 5, properties: ['Finesse'],
      descTh: 'ดาบปลายแหลมคล่องตัว ใช้ค่า DEX แทน STR ได้'
    },
    dagger: {
      id: 'dagger', nameTh: 'มีดสั้น (Dagger)', type: 'thrown', ability: 'finesse',
      damage: '1d4', damageType: 'แทง (Piercing)', rangeFt: 20, properties: ['Finesse', 'Light', 'Thrown (20/60)'],
      descTh: 'มีดพกน้ำหนักเบา ใช้ DEX แทงใกล้หรือปาใส่เป้าหมายก็ได้'
    },
    shortbow: {
      id: 'shortbow', nameTh: 'ธนูสั้น (Shortbow)', type: 'ranged', ability: 'dex',
      damage: '1d6', damageType: 'แทง (Piercing)', rangeFt: 80, properties: ['Ammunition (80/320)'],
      descTh: 'ยิงเป้าหมายระยะไกลได้แม่นยำ ใช้ค่า DEX'
    },
    light_crossbow: {
      id: 'light_crossbow', nameTh: 'หน้าไม้เบา (Light Crossbow)', type: 'ranged', ability: 'dex',
      damage: '1d8', damageType: 'แทง (Piercing)', rangeFt: 80, properties: ['Ammunition (80/320)', 'Loading'],
      descTh: 'หน้าไม้แรงสูง ยิงระยะไกลได้ถึง 80 ฟุต'
    }
  },

  armors: {
    none:       { id: 'none', nameTh: 'ไม่สวมเกราะ', category: 'none', baseAC: 10, maxDex: 99, stealthDisadv: false },
    leather:    { id: 'leather', nameTh: 'เกราะหนัง (Leather Armor)', category: 'light', baseAC: 11, maxDex: 99, stealthDisadv: false },
    studded:    { id: 'studded', nameTh: 'เกราะหนังหมุดเหล็ก (Studded Leather)', category: 'light', baseAC: 12, maxDex: 99, stealthDisadv: false },
    scale_mail: { id: 'scale_mail', nameTh: 'เกราะเกล็ดเหล็ก (Scale Mail)', category: 'medium', baseAC: 14, maxDex: 2, stealthDisadv: true },
    chain_mail: { id: 'chain_mail', nameTh: 'เกราะโซ่ถัก (Chain Mail)', category: 'heavy', baseAC: 16, maxDex: 0, stealthDisadv: true }
  },

  items: {
    potion_healing: {
      id: 'potion_healing', nameTh: 'น้ำยาฟื้นพลัง (Potion of Healing)', icon: '🧪', usable: true,
      effectType: 'heal', dice: '2d4+2',
      descTh: 'ดื่มโดยใช้ 1 Action เพื่อฟื้นฟู HP ทันที 2d4 + 2 หน่วย'
    },
    torch: {
      id: 'torch', nameTh: 'คบเพลิง (Torch)', icon: '🔥', usable: false,
      descTh: 'ให้แสงสว่างจ้ารัศมี 20 ฟุต และแสงสลัวอีก 20 ฟุต นาน 1 ชั่วโมง'
    },
    rope: {
      id: 'rope', nameTh: 'เชือกป่าน 50 ฟุต (Hempen Rope)', icon: '🪢', usable: false,
      descTh: 'เชือกเหนียวสำหรับปีนผา มัดศัตรู หรือข้ามเหว'
    },
    thieves_tools: {
      id: 'thieves_tools', nameTh: 'ชุดเครื่องมือโจร (Thieves\' Tools)', icon: '🗝️', usable: false,
      descTh: 'เหล็กสะเดาะกลอนและคีมจิ๋ว ใช้ไขประตูที่ล็อกหรือปลดกับดัก'
    },
    holy_symbol: {
      id: 'holy_symbol', nameTh: 'ตราศักดิ์สิทธิ์ (Holy Symbol)', icon: '☀️', usable: false,
      descTh: 'สื่อกลางในการร่ายเวทศักดิ์สิทธิ์ของนักบวช'
    },
    spellbook: {
      id: 'spellbook', nameTh: 'คัมภีร์เวทมนตร์ (Spellbook)', icon: '📖', usable: false,
      descTh: 'สมุดบันทึกคาถาทั้งหมดของพ่อมด'
    },
    arcane_focus: {
      id: 'arcane_focus', nameTh: 'ลูกแก้วสื่อเวท (Arcane Focus)', icon: '🔮', usable: false,
      descTh: 'สื่อกลางในการรวบรวมพลังเวทอาคมแทนวัตถุดิบทั่วไป'
    }
  },

  conditions: {
    blinded:       { id: 'blinded', icon: '🙈', nameTh: 'ตาบอด (Blinded)', descTh: 'มองไม่เห็น โจมตีแบบเสียเปรียบ (Disadvantage) และศัตรูตีเราแบบได้เปรียบ (Advantage)' },
    charmed:       { id: 'charmed', icon: '💫', nameTh: 'ถูกสะกดจิต (Charmed)', descTh: 'โจมตีผู้ร่ายไม่ได้ และผู้ร่ายได้เปรียบในการเจรจาด้วย' },
    frightened:    { id: 'frightened', icon: '😱', nameTh: 'หวาดกลัว (Frightened)', descTh: 'ทอยสกิลและโจมตีแบบเสียเปรียบตราบที่ยังเห็นต้นตอความกลัว และเดินเข้าใกล้ไม่ได้' },
    grappled:      { id: 'grappled', icon: '✊', nameTh: 'ถูกจับล็อก (Grappled)', descTh: 'ความเร็วในการเดินกลายเป็น 0 จนกว่าจะดิ้นหลุด' },
    incapacitated: { id: 'incapacitated', icon: '💫', nameTh: 'หมดสภาพ (Incapacitated)', descTh: 'ไม่สามารถใช้ Action หรือ Reaction ได้' },
    invisible:     { id: 'invisible', icon: '👻', nameTh: 'ล่องหน (Invisible)', descTh: 'ศัตรูมองไม่เห็น โจมตีได้เปรียบ และศัตรูตีเราเสียเปรียบ' },
    paralyzed:     { id: 'paralyzed', icon: '⚡', nameTh: 'อัมพาต (Paralyzed)', descTh: 'ขยับหรือพูดไม่ได้ แพ้ STR/DEX Save ทันที ศัตรูตีได้เปรียบ และถ้าตีระยะประชิดจะติด Critical ทันที!' },
    poisoned:      { id: 'poisoned', icon: '🤢', nameTh: 'ติดพิษ (Poisoned)', descTh: 'ทอยโจมตีและเช็กสกิลแบบเสียเปรียบ (Disadvantage)' },
    prone:         { id: 'prone', icon: '🔻', nameTh: 'ล้มลง (Prone)', descTh: 'โจมตีเสียเปรียบ ศัตรูระยะประชิดตีเราได้เปรียบ (ลุกขึ้นต้องใช้ระยะเดินครึ่งหนึ่ง)' },
    restrained:    { id: 'restrained', icon: '🕸️', nameTh: 'ถูกพันธนาการ (Restrained)', descTh: 'เดินไม่ได้ (Speed 0) โจมตีและ DEX Save เสียเปรียบ ศัตรูตีเราได้เปรียบ' },
    stunned:       { id: 'stunned', icon: '💥', nameTh: 'มึนงง (Stunned)', descTh: 'ทำ Action ไม่ได้ ขยับไม่ได้ แพ้ STR/DEX Save ศัตรูตีเราได้เปรียบ' },
    unconscious:   { id: 'unconscious', icon: '💀', nameTh: 'หมดสติ (Unconscious)', descTh: 'ล้มลงและหมดสติ (0 HP) ต้องทอย Death Saving Throws ทุกเทิร์น' },
    blessed:       { id: 'blessed', icon: '✨', nameTh: 'ได้รับพร (Blessed)', descTh: 'บวก +1d4 ให้กับทุกการทอยโจมตีและ Saving Throw' },
    shielded:      { id: 'shielded', icon: '🛡️', nameTh: 'เกราะศรัทธา (+2 AC)', descTh: 'ได้รับโบนัสค่าเกราะ AC +2' }
  },

  quickGuide: [
    {
      title: '🎲 หัวใจของ D&D: ลูกเต๋า d20',
      body: 'แทบทุกการกระทำที่มีความเสี่ยงจะทอยลูกเต๋า 20 หน้า (d20) แล้วบวกโบนัสที่เกี่ยวข้อง หากได้ผลรวมเท่ากับหรือมากกว่าค่าความยาก (DC) หรือเกราะศัตรู (AC) ถือว่าสำเร็จ! ทอยได้ 20 คือสำเร็จขั้นสุดยอด (Critical Hit) ทอยได้ 1 คือพลาดอย่างแรง'
    },
    {
      title: '⚖️ ได้เปรียบ (Advantage) & เสียเปรียบ (Disadvantage)',
      body: 'ตามกฎ D&D 5e Handbook: เมื่อได้เปรียบ (Advantage) ให้ทอย d20 สองลูกแล้วเลือก "ค่าที่สูงกว่า" ส่วนเมื่อเสียเปรียบ (Disadvantage) ให้ทอยสองลูกแล้วเลือก "ค่าที่ต่ำกว่า"'
    },
    {
      title: '⚔️ ลำดับการต่อสู้ (Turn-Based Combat)',
      body: '1. ทุกคนทอย Initiative (d20 + DEX) เพื่อจัดลำดับเทิร์น\n2. ในเทิร์นของตัวเอง คุณสามารถ: เดิน (Movement 1 ช่อง = 5 ฟุต) + ทำ 1 Action (โจมตี / ร่ายเวท / วิ่ง Dash / ป้องกัน Dodge / ดื่มยา) + 1 Bonus Action (ถ้ามีสกิลหรือเวทที่ใช้ Bonus Action)'
    },
    {
      title: '🏕️ การพักผ่อน (Short Rest & Long Rest)',
      body: '• พักสั้น (Short Rest 1 ชม.): ใช้ Hit Dice ฟื้น HP และรีเซ็ตสกิลบางอย่าง เช่น Second Wind ของนักรบ\n• พักยาว (Long Rest 8 ชม.): ฟื้น HP เต็ม 100%, คืนช่องเวทมนตร์ (Spell Slots) ทั้งหมด และคืน Hit Dice ครึ่งหนึ่ง'
    },
    {
      title: '💀 เมื่อพลังชีวิตเหลือ 0 (Death Saving Throws)',
      body: 'ตัวละครยังไม่ตายทันที แต่จะหมดสติ (Unconscious) และทุกต้นเทิร์นต้องทอย d20: ออก 10+ นับสำเร็จ 1 ครั้ง, ออก 1–9 นับพลาด 1 ครั้ง (ครบ 3 สำเร็จ = พ้นขีดอันตราย / ครบ 3 พลาด = เสียชีวิต / ออก 20 = ฟื้น 1 HP ทันที!)'
    }
  ]
};
