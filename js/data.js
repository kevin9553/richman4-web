// Core game data for Richman 4 Mobile Web Edition
// 6 Original Characters, 4 Classic Maps (36 tiles each), 18 Cards, 10 Stocks, 7 Deities, Events

export const PLAYER_COLORS = ['#E53935', '#1E88E5', '#2E7D32', '#F59E0B'];

export const CHARACTERS = [
  {
    id: 'atu',
    name: '阿土叔',
    title: '樂天農夫',
    color: '#D97706',
    quote: '「貪財貪財，腳踏實地卡實在！」',
    traitName: '起厝達人',
    traitDesc: '蓋屋與升級費用永久 -15%',
    startCashBonus: 0,
    startTickets: 40
  },
  {
    id: 'xiaomei',
    name: '小美',
    title: '元氣少女',
    color: '#0284C7',
    quote: '「好耶！今天也要衝第一！」',
    traitName: '活力滿滿',
    traitDesc: '每次經過起點額外多領 $1,200',
    startCashBonus: 0,
    startTickets: 50
  },
  {
    id: 'qian',
    name: '錢夫人',
    title: '股海名媛',
    color: '#DB2777',
    quote: '「今夜做夢也會笑喔～」',
    traitName: '理財高手',
    traitDesc: '月底存款利息加碼至 15%，初始多帶 1 張紅卡',
    startCashBonus: 0,
    startTickets: 45,
    bonusCards: ['stock_up']
  },
  {
    id: 'sha',
    name: '沙老闆',
    title: '石油大亨',
    color: '#B45309',
    quote: '「錢不是問題，蓋大樓就對了！」',
    traitName: '財大氣粗',
    traitDesc: '開局現金額外 +$6,000，且自帶機車(雙骰)',
    startCashBonus: 6000,
    startTickets: 30,
    startVehicle: 'scooter'
  },
  {
    id: 'ninja',
    name: '忍太郎',
    title: '疾風忍者',
    color: '#15803D',
    quote: '「忍法・點券收集之術！」',
    traitName: '神出鬼沒',
    traitDesc: '每 4 回合自動獲得 1 張隨機實用卡片',
    startCashBonus: 0,
    startTickets: 55
  },
  {
    id: 'baby',
    name: '小貝比',
    title: '幸運萌寶',
    color: '#E11D48',
    quote: '「呀呼～好神通通跟我回家！」',
    traitName: '福星高照',
    traitDesc: '開局贈送遙控骰子＋免費卡，點券格收益 +50%',
    startCashBonus: 0,
    startTickets: 60,
    bonusCards: ['remote_dice', 'free']
  }
];

export const COMMERCIAL_TYPES = {
  hotel: {
    id: 'hotel',
    name: '連鎖飯店',
    icon: '🏨',
    color: '#E11D48',
    buildCost: 2200,
    desc: '超高過路費！Lv.3 以上還會讓路過對手流連忘返休息 1 回合'
  },
  mall: {
    id: 'mall',
    name: '購物中心',
    icon: '🛍️',
    color: '#D97706',
    buildCost: 2000,
    desc: '地產越多收越兇！你每多擁有 1 塊地，收費額外 +18%'
  },
  gas: {
    id: 'gas',
    name: '加油站',
    icon: '⛽',
    color: '#2563EB',
    buildCost: 1800,
    desc: '依對手交通工具收油費：步行1x、機車2.2x、汽車3.5x！'
  },
  lab: {
    id: 'lab',
    name: '研究所',
    icon: '🔬',
    color: '#0D9488',
    buildCost: 2000,
    desc: '每 5 回合自動研發 1 張強力稀有卡片送給屋主！'
  },
  park: {
    id: 'park',
    name: '主題公園',
    icon: '🌳',
    color: '#16A34A',
    buildCost: 1200,
    desc: '免費入園不收過路費，路過賺 +15 點券，且完全免疫怪獸與惡魔！'
  }
};

export const RESIDENTIAL_LEVELS = [
  { lv: 0, name: '空地', icon: '⛳' },
  { lv: 1, name: '溫馨小屋', icon: '🏠' },
  { lv: 2, name: '精緻洋房', icon: '🏡' },
  { lv: 3, name: '豪華別墅', icon: '🏘️' },
  { lv: 4, name: '高級華廈', icon: '🏢' },
  { lv: 5, name: '黃金地標', icon: '🏰' }
];

export const VEHICLES = {
  walk: { id: 'walk', name: '步行', icon: '👟', maxDice: 1 },
  scooter: { id: 'scooter', name: '機車', icon: '🛵', maxDice: 2 },
  car: { id: 'car', name: '跑車', icon: '🚗', maxDice: 3 }
};

export const DEITIES = {
  wealth: {
    id: 'wealth',
    name: '大財神',
    icon: '🧧',
    good: true,
    duration: 5,
    color: '#DC2626',
    desc: '5 回合內免付任何過路費，買地再享 8 折！'
  },
  fortune: {
    id: 'fortune',
    name: '福神',
    icon: '🍀',
    good: true,
    duration: 5,
    color: '#16A34A',
    desc: '5 回合內踩到自己地免費升 1 級，路過點券格收益加倍！'
  },
  earth: {
    id: 'earth',
    name: '土地公',
    icon: '👴',
    good: true,
    duration: 3,
    color: '#D97706',
    desc: '3 回合內踩到別人一般住宅地直接免費強佔為己有！'
  },
  angel: {
    id: 'angel',
    name: '小天使',
    icon: '🪽',
    good: true,
    duration: 4,
    color: '#0284C7',
    desc: '每回合結束隨機幫你一塊地免費升級！'
  },
  poor: {
    id: 'poor',
    name: '窮神',
    icon: '😭',
    good: false,
    duration: 4,
    color: '#475569',
    desc: '4 回合內每回合漏財 $800，且付過路費加倍！快用送神卡！'
  },
  badluck: {
    id: 'badluck',
    name: '衰神',
    icon: '💀',
    good: false,
    duration: 4,
    color: '#6B21A8',
    desc: '4 回合內踩到自家地也無法升級，每回合可能隨機罰款！'
  },
  devil: {
    id: 'devil',
    name: '小惡魔',
    icon: '😈',
    good: false,
    duration: 3,
    color: '#991B1B',
    desc: '3 回合內踩到非公園建築就將其降級 1 級（不分敵我）！'
  }
};

export const CARDS = [
  {
    id: 'remote_dice',
    name: '遙控骰子',
    icon: '🎯',
    cost: 25,
    cat: 'move',
    target: 'dice',
    desc: '指定本次擲骰點數（1～6 任選），精準搶地與避雷神卡！'
  },
  {
    id: 'turtle',
    name: '烏龜卡',
    icon: '🐢',
    cost: 20,
    cat: 'attack',
    target: 'player',
    desc: '讓自己或對手連續 3 回合只能走 1 步（可連踩飯店或慢速佔地）！'
  },
  {
    id: 'roadblock',
    name: '路障卡',
    icon: '🚧',
    cost: 20,
    cat: 'attack',
    target: 'road',
    desc: '在前方 1～8 格放置路障，任何經過者會立刻強制停在該格！'
  },
  {
    id: 'mine',
    name: '地雷卡',
    icon: '💥',
    cost: 30,
    cat: 'attack',
    target: 'road',
    desc: '在前方 1～8 格埋設地雷，踩中者直接炸進醫院住院 2 回合！'
  },
  {
    id: 'time_bomb',
    name: '定時炸彈',
    icon: '💣',
    cost: 35,
    cat: 'attack',
    target: 'opponent',
    desc: '裝在對手身上！對方再走 4 步就會爆炸送進醫院 2 回合！'
  },
  {
    id: 'buy_land',
    name: '購地卡',
    icon: '🏷️',
    cost: 40,
    cat: 'economy',
    target: 'self',
    desc: '直接以原價強制買下目前腳下站立的對手地產（含建築）！'
  },
  {
    id: 'monster',
    name: '怪獸卡',
    icon: '🦖',
    cost: 45,
    cat: 'attack',
    target: 'enemy_building',
    desc: '召喚小怪獸將指定一棟對手建築夷為平地（公園除外）！'
  },
  {
    id: 'equal_rich',
    name: '均富卡',
    icon: '⚖️',
    cost: 50,
    cat: 'economy',
    target: 'self',
    desc: '全體玩家手上的現金總和平均分配！翻盤神卡！'
  },
  {
    id: 'equal_poor',
    name: '劫富卡',
    icon: '💸',
    cost: 45,
    cat: 'attack',
    target: 'self',
    desc: '把現金最多玩家的一半現金拿來平分給其他玩家！'
  },
  {
    id: 'stay',
    name: '停留卡',
    icon: '🛑',
    cost: 18,
    cat: 'move',
    target: 'self',
    desc: '本回合不擲骰，直接停在原地再觸發一次目前格子效果！'
  },
  {
    id: 'turn_around',
    name: '轉向卡',
    icon: '🔁',
    cost: 15,
    cat: 'move',
    target: 'self',
    desc: '立刻原地掉頭，改往反方向前進！'
  },
  {
    id: 'free',
    name: '免費卡',
    icon: '🎫',
    cost: 22,
    cat: 'defense',
    target: 'passive',
    desc: '踩到對手高價地產時自動提示使用，免付本次過路費！'
  },
  {
    id: 'sleep',
    name: '冬眠卡',
    icon: '❄️',
    cost: 32,
    cat: 'attack',
    target: 'opponent',
    desc: '讓指定對手原地昏睡 2 回合，昏睡期間無法收取過路費！'
  },
  {
    id: 'banish',
    name: '送神卡',
    icon: '🙏',
    cost: 18,
    cat: 'defense',
    target: 'self',
    desc: '立刻請走身上附身的窮神、衰神或惡魔！'
  },
  {
    id: 'robot',
    name: '機器娃娃',
    icon: '🤖',
    cost: 22,
    cat: 'defense',
    target: 'self',
    desc: '派出機器娃娃往前清掃 10 格，自動拆除所有路障與地雷！'
  },
  {
    id: 'stock_up',
    name: '紅卡',
    icon: '📈',
    cost: 30,
    cat: 'stock',
    target: 'stock',
    desc: '操縱股市！讓指定股票立刻漲停大漲 +10%！'
  },
  {
    id: 'stock_down',
    name: '黑卡',
    icon: '📉',
    cost: 28,
    cat: 'stock',
    target: 'stock',
    desc: '放出利空消息！讓指定股票立刻跌停重挫 -10%！'
  },
  {
    id: 'car_upgrade',
    name: '跑車卡',
    icon: '🚗',
    cost: 55,
    cat: 'move',
    target: 'self',
    desc: '升級豪華跑車！以後每回合可自由選擇擲 1、2 或 3 顆骰子！'
  }
];

export const CARD_MAP = Object.fromEntries(CARDS.map(c => [c.id, c]));

export const STOCKS_TEMPLATE = [
  { id: 'softstar', name: '大富資訊', sector: '遊戲', price: 32, vol: 0.085 },
  { id: 'tsmc', name: '寶島晶圓', sector: '科技', price: 68, vol: 0.065 },
  { id: 'evergreen', name: '長風海運', sector: '航運', price: 24, vol: 0.10 },
  { id: 'atufarm', name: '阿土生鮮', sector: '食品', price: 18, vol: 0.055 },
  { id: 'qianland', name: '錢氏建設', sector: '地產', price: 46, vol: 0.075 },
  { id: 'shaoil', name: '沙氏能源', sector: '石油', price: 54, vol: 0.08 },
  { id: 'sakura', name: '櫻花百貨', sector: '零售', price: 29, vol: 0.06 },
  { id: 'wallbank', name: '環球金控', sector: '金融', price: 40, vol: 0.05 },
  { id: 'skyair', name: '飛龍航空', sector: '旅遊', price: 21, vol: 0.09 },
  { id: 'futureai', name: '未來智控', sector: 'AI', price: 58, vol: 0.11 }
];

// Generate 36 perimeter coordinates on an 11x9 board (clockwise from top-left)
export function getPerimeterCoords() {
  const coords = [];
  for (let x = 0; x <= 10; x++) coords.push({ gx: x, gy: 0 });
  for (let y = 1; y <= 8; y++) coords.push({ gx: 10, gy: y });
  for (let x = 9; x >= 0; x--) coords.push({ gx: x, gy: 8 });
  for (let y = 7; y >= 1; y--) coords.push({ gx: 0, gy: y });
  return coords; // length 36
}

// Helper to build a 36-tile map concisely
function buildTiles(spec) {
  const coords = getPerimeterCoords();
  return spec.map((t, idx) => ({
    index: idx,
    gx: coords[idx].gx,
    gy: coords[idx].gy,
    ...t
  }));
}

export const MAPS = {
  taiwan: {
    id: 'taiwan',
    name: '寶島台灣',
    subtitle: '台北 101・日月潭・墾丁陽光之旅',
    badge: '🇹🇼 台灣篇',
    theme: {
      ocean: '#4FC3F7',
      oceanDeep: '#0288D1',
      land: '#A5D6A7',
      landInner: '#C8E6C9',
      accent: '#14B8A6',
      road: '#FFFDF5'
    },
    landmark: 'taiwan',
    tiles: buildTiles([
      { type: 'start', name: '台北起點' },
      { type: 'land', name: '西門町', group: 0, color: '#EF4444', price: 1400 },
      { type: 'land', name: '大稻埕', group: 0, color: '#EF4444', price: 1500 },
      { type: 'chance', name: '命運機會' },
      { type: 'land', name: '忠孝東路', group: 0, color: '#EF4444', price: 1800 },
      { type: 'commercial', name: '信義商圈', color: '#E11D48', price: 3200 },
      { type: 'bank', name: '台灣銀行' },
      { type: 'land', name: '淡水老街', group: 1, color: '#F59E0B', price: 1600 },
      { type: 'land', name: '九份山城', group: 1, color: '#F59E0B', price: 1700 },
      { type: 'ticket', name: '點券站', tickets: 30 },
      { type: 'hospital', name: '台大醫院' },
      { type: 'land', name: '陽明山', group: 1, color: '#F59E0B', price: 2000 },
      { type: 'shop', name: '道具屋' },
      { type: 'land', name: '新竹竹科', group: 2, color: '#10B981', price: 2400 },
      { type: 'commercial', name: '台中七期', color: '#059669', price: 3000 },
      { type: 'news', name: '新聞快報' },
      { type: 'land', name: '日月潭', group: 2, color: '#10B981', price: 2200 },
      { type: 'land', name: '阿里山', group: 2, color: '#10B981', price: 2300 },
      { type: 'minigame', name: '夜市遊樂場' },
      { type: 'land', name: '台南安平', group: 3, color: '#3B82F6', price: 1900 },
      { type: 'land', name: '赤崁樓', group: 3, color: '#3B82F6', price: 1900 },
      { type: 'news', name: '新聞快報' },
      { type: 'commercial', name: '高雄亞灣', color: '#2563EB', price: 3100 },
      { type: 'land', name: '愛河碼頭', group: 3, color: '#3B82F6', price: 2100 },
      { type: 'bank', name: '第一銀行' },
      { type: 'land', name: '墾丁大街', group: 4, color: '#8B5CF6', price: 2500 },
      { type: 'chance', name: '命運機會' },
      { type: 'land', name: '鵝鑾鼻', group: 4, color: '#8B5CF6', price: 2300 },
      { type: 'prison', name: '綠島監獄' },
      { type: 'land', name: '知本溫泉', group: 4, color: '#8B5CF6', price: 2400 },
      { type: 'shop', name: '卡片專賣' },
      { type: 'land', name: '太魯閣', group: 5, color: '#EC4899', price: 2600 },
      { type: 'commercial', name: '宜蘭礁溪', color: '#DB2777', price: 2900 },
      { type: 'ticket', name: '紅利點券', tickets: 40 },
      { type: 'minigame', name: '幸運轉盤' },
      { type: 'news', name: '頭條新聞' }
    ])
  },

  china: {
    id: 'china',
    name: '神州大陸',
    subtitle: '萬里長城・上海外灘・西湖山水',
    badge: '🏯 大陸篇',
    theme: {
      ocean: '#64B5F6',
      oceanDeep: '#1976D2',
      land: '#DCE775',
      landInner: '#F0F4C3',
      accent: '#DC2626',
      road: '#FFFDF5'
    },
    landmark: 'china',
    tiles: buildTiles([
      { type: 'start', name: '北京起點' },
      { type: 'land', name: '王府井', group: 0, color: '#EF4444', price: 1800 },
      { type: 'land', name: '紫禁城', group: 0, color: '#EF4444', price: 2200 },
      { type: 'chance', name: '江湖奇遇' },
      { type: 'land', name: '萬里長城', group: 0, color: '#EF4444', price: 2400 },
      { type: 'commercial', name: '陸家嘴區', color: '#E11D48', price: 3600 },
      { type: 'bank', name: '神州銀行' },
      { type: 'land', name: '上海外灘', group: 1, color: '#F59E0B', price: 2500 },
      { type: 'land', name: '南京東路', group: 1, color: '#F59E0B', price: 2200 },
      { type: 'ticket', name: '點券驛站', tickets: 35 },
      { type: 'hospital', name: '協和醫院' },
      { type: 'land', name: '蘇州園林', group: 1, color: '#F59E0B', price: 1900 },
      { type: 'shop', name: '百寶閣' },
      { type: 'land', name: '杭州西湖', group: 2, color: '#10B981', price: 2300 },
      { type: 'commercial', name: '香港中環', color: '#059669', price: 3800 },
      { type: 'news', name: '大富新聞' },
      { type: 'land', name: '維多利亞港', group: 2, color: '#10B981', price: 2600 },
      { type: 'land', name: '澳門大三巴', group: 2, color: '#10B981', price: 2300 },
      { type: 'minigame', name: '廟會遊樂' },
      { type: 'land', name: '廣州珠江', group: 3, color: '#3B82F6', price: 2100 },
      { type: 'land', name: '桂林山水', group: 3, color: '#3B82F6', price: 2000 },
      { type: 'news', name: '財經快訊' },
      { type: 'commercial', name: '深圳灣區', color: '#2563EB', price: 3400 },
      { type: 'land', name: '張家界', group: 3, color: '#3B82F6', price: 2100 },
      { type: 'bank', name: '錢莊分行' },
      { type: 'land', name: '成都錦里', group: 4, color: '#8B5CF6', price: 2000 },
      { type: 'chance', name: '命運機會' },
      { type: 'land', name: '九寨溝', group: 4, color: '#8B5CF6', price: 2400 },
      { type: 'prison', name: '天牢禁地' },
      { type: 'land', name: '西安古城', group: 4, color: '#8B5CF6', price: 2200 },
      { type: 'shop', name: '神妙道具店' },
      { type: 'land', name: '兵馬俑', group: 5, color: '#EC4899', price: 2500 },
      { type: 'commercial', name: '重慶洪崖洞', color: '#DB2777', price: 3000 },
      { type: 'ticket', name: '紅利點券', tickets: 40 },
      { type: 'minigame', name: '黃金轉盤' },
      { type: 'news', name: '天下新聞' }
    ])
  },

  japan: {
    id: 'japan',
    name: '櫻花日本',
    subtitle: '東京銀座・富士山・京都古都',
    badge: '🗻 日本篇',
    theme: {
      ocean: '#7DD3FC',
      oceanDeep: '#0369A1',
      land: '#FBCFE8',
      landInner: '#FCE7F3',
      accent: '#EC4899',
      road: '#FFFDF8'
    },
    landmark: 'japan',
    tiles: buildTiles([
      { type: 'start', name: '東京車站' },
      { type: 'land', name: '新宿歌舞伎', group: 0, color: '#EF4444', price: 2000 },
      { type: 'land', name: '澀谷十字口', group: 0, color: '#EF4444', price: 2100 },
      { type: 'chance', name: '神社抽籤' },
      { type: 'land', name: '秋葉原', group: 0, color: '#EF4444', price: 2200 },
      { type: 'commercial', name: '銀座大街', color: '#E11D48', price: 3600 },
      { type: 'bank', name: '櫻花銀行' },
      { type: 'land', name: '淺草雷門', group: 1, color: '#F59E0B', price: 1900 },
      { type: 'land', name: '橫濱港未來', group: 1, color: '#F59E0B', price: 2000 },
      { type: 'ticket', name: '點券販賣機', tickets: 35 },
      { type: 'hospital', name: '中央病院' },
      { type: 'land', name: '箱根溫泉', group: 1, color: '#F59E0B', price: 2300 },
      { type: 'shop', name: '忍具卡片屋' },
      { type: 'land', name: '富士山麓', group: 2, color: '#10B981', price: 2600 },
      { type: 'commercial', name: '大阪難波', color: '#059669', price: 3300 },
      { type: 'news', name: '號外新聞' },
      { type: 'land', name: '道頓堀', group: 2, color: '#10B981', price: 2200 },
      { type: 'land', name: '京都清水寺', group: 2, color: '#10B981', price: 2400 },
      { type: 'minigame', name: '祭典撈金幣' },
      { type: 'land', name: '嵐山竹林', group: 3, color: '#3B82F6', price: 2100 },
      { type: 'land', name: '奈良公園', group: 3, color: '#3B82F6', price: 1800 },
      { type: 'news', name: '新聞速報' },
      { type: 'commercial', name: '神戶港區', color: '#2563EB', price: 3100 },
      { type: 'land', name: '名古屋城', group: 3, color: '#3B82F6', price: 2000 },
      { type: 'bank', name: '大和銀行' },
      { type: 'land', name: '博多運河', group: 4, color: '#8B5CF6', price: 2100 },
      { type: 'chance', name: '御神籤' },
      { type: 'land', name: '沖繩國際通', group: 4, color: '#8B5CF6', price: 2500 },
      { type: 'prison', name: '江戶奉行所' },
      { type: 'land', name: '金澤兼六園', group: 4, color: '#8B5CF6', price: 2200 },
      { type: 'shop', name: '百鬼道具店' },
      { type: 'land', name: '札幌時計台', group: 5, color: '#EC4899', price: 2400 },
      { type: 'commercial', name: '小樽運河', color: '#DB2777', price: 3000 },
      { type: 'ticket', name: '祭典點券', tickets: 40 },
      { type: 'minigame', name: '柏青哥轉盤' },
      { type: 'news', name: '櫻花日報' }
    ])
  },

  usa: {
    id: 'usa',
    name: '星條美國',
    subtitle: '時代廣場・好萊塢・金門大橋',
    badge: '🗽 美國篇',
    theme: {
      ocean: '#60A5FA',
      oceanDeep: '#1D4ED8',
      land: '#FDE68A',
      landInner: '#FEF3C7',
      accent: '#2563EB',
      road: '#FFFDF5'
    },
    landmark: 'usa',
    tiles: buildTiles([
      { type: 'start', name: '紐約起點' },
      { type: 'land', name: '時代廣場', group: 0, color: '#EF4444', price: 2400 },
      { type: 'land', name: '第五大道', group: 0, color: '#EF4444', price: 2600 },
      { type: 'chance', name: '美夢機會' },
      { type: 'land', name: '中央公園', group: 0, color: '#EF4444', price: 2200 },
      { type: 'commercial', name: '華爾街區', color: '#E11D48', price: 4000 },
      { type: 'bank', name: '聯邦銀行' },
      { type: 'land', name: '自由女神島', group: 1, color: '#F59E0B', price: 2300 },
      { type: 'land', name: '波士頓港', group: 1, color: '#F59E0B', price: 2000 },
      { type: 'ticket', name: '點券中心', tickets: 35 },
      { type: 'hospital', name: '紐約醫院' },
      { type: 'land', name: '華盛頓特區', group: 1, color: '#F59E0B', price: 2400 },
      { type: 'shop', name: '卡片超市' },
      { type: 'land', name: '芝加哥千禧', group: 2, color: '#10B981', price: 2200 },
      { type: 'commercial', name: '邁阿密海灘', color: '#059669', price: 3400 },
      { type: 'news', name: '華爾街快訊' },
      { type: 'land', name: '奧蘭多樂園', group: 2, color: '#10B981', price: 2500 },
      { type: 'land', name: '紐奧良爵士', group: 2, color: '#10B981', price: 2000 },
      { type: 'minigame', name: '拉斯維加斯' },
      { type: 'land', name: '大峽谷', group: 3, color: '#3B82F6', price: 2200 },
      { type: 'land', name: '黃石公園', group: 3, color: '#3B82F6', price: 2100 },
      { type: 'news', name: '頭條新聞' },
      { type: 'commercial', name: '比佛利山莊', color: '#2563EB', price: 3800 },
      { type: 'land', name: '好萊塢大道', group: 3, color: '#3B82F6', price: 2600 },
      { type: 'bank', name: '加州銀行' },
      { type: 'land', name: '矽谷園區', group: 4, color: '#8B5CF6', price: 2800 },
      { type: 'chance', name: '好運降臨' },
      { type: 'land', name: '金門大橋', group: 4, color: '#8B5CF6', price: 2500 },
      { type: 'prison', name: '惡魔島監獄' },
      { type: 'land', name: '西雅圖太空', group: 4, color: '#8B5CF6', price: 2300 },
      { type: 'shop', name: '神秘道具店' },
      { type: 'land', name: '夏威夷威基基', group: 5, color: '#EC4899', price: 2700 },
      { type: 'commercial', name: '拉斯維加斯大道', color: '#DB2777', price: 3600 },
      { type: 'ticket', name: '幸運點券', tickets: 45 },
      { type: 'minigame', name: '好萊塢遊樂' },
      { type: 'news', name: '環球日報' }
    ])
  }
};

export const NEWS_EVENTS = [
  { id: 'tax_cut', title: '政府普發消費大紅包！', desc: '全體玩家每人獲得現金 $2,000！', icon: '🧧', effect: 'all_cash', amount: 2000 },
  { id: 'rich_tax', title: '豪宅奢侈稅開徵！', desc: '持有地產最多的地主必須繳納稅金 $2,500！', icon: '🏛️', effect: 'most_land_tax', amount: 2500 },
  { id: 'poor_aid', title: '低收入補助發放！', desc: '現金最少的玩家獲得政府補助 $3,500！', icon: '🤝', effect: 'poorest_bonus', amount: 3500 },
  { id: 'bull_market', title: '全球股市超級牛市！', desc: '所有股票今日全面大漲 +10%！', icon: '📈', effect: 'all_stocks', delta: 0.10 },
  { id: 'bear_market', title: '金融海嘯警報！', desc: '所有股票今日全面重挫 -10%！', icon: '📉', effect: 'all_stocks', delta: -0.10 },
  { id: 'bank_bonus', title: '銀行週年慶加碼！', desc: '所有玩家立刻獲得銀行存款 12% 紅利！', icon: '🏦', effect: 'bank_dividend', rate: 0.12 },
  { id: 'ticket_fest', title: '大富翁嘉年華開幕！', desc: '全體玩家每人獲贈 35 點券！', icon: '🎟️', effect: 'all_tickets', amount: 35 },
  { id: 'inflation', title: '物價指數飆升！', desc: '經濟過熱，物價指數立刻上升 +0.3x！', icon: '🔥', effect: 'price_index', delta: 0.3 },
  { id: 'typhoon', title: '強颱過境！建築受損！', desc: '隨機一棟非公園建築被強風吹壞，降低 1 級！', icon: '🌀', effect: 'random_downgrade' },
  { id: 'urban_boom', title: '都更計畫啟動！', desc: '隨機一棟玩家建築免費升級 1 級！', icon: '🏗️', effect: 'random_upgrade' },
  { id: 'land_subsidy', title: '觀光熱潮！旅宿大賺！', desc: '每位玩家依名下地產數量，每塊獲得 $500 觀光分紅！', icon: '✈️', effect: 'per_land_bonus', amount: 500 },
  { id: 'card_rain', title: '天降神秘大禮包！', desc: '全體玩家各獲得 1 張隨機道具卡片！', icon: '🎁', effect: 'all_card' }
];

export const CHANCE_EVENTS = [
  { title: '撿到金元寶！', desc: '路邊踢到閃亮元寶，現金 +$2,500！', icon: '💰', effect: 'cash', amount: 2500 },
  { title: '統一發票中大獎！', desc: '手氣爆棚！現金 +$3,000，點券 +20！', icon: '🧾', effect: 'cash_ticket', amount: 3000, tickets: 20 },
  { title: '神秘老翁贈卡！', desc: '獲得 2 張強力隨機卡片！', icon: '🃏', effect: 'cards', count: 2 },
  { title: '超速紅單一張', desc: '一時太趕收到罰單，罰款 $1,200！', icon: '🚨', effect: 'cash', amount: -1200 },
  { title: '好心扶老奶奶過馬路', desc: '大財神被你感動，立刻降臨附身！', icon: '🧧', effect: 'deity', deityId: 'wealth' },
  { title: '踩到香蕉皮滑倒！', desc: '哎呀摔了一跤，送進醫院休息 1 回合！', icon: '🍌', effect: 'hospital', turns: 1 },
  { title: '誤闖紅燈被盤查', desc: '被請去喝茶反省，關進監獄 1 回合！', icon: '🚔', effect: 'prison', turns: 1 },
  { title: '免費升級代步車！', desc: '車行老闆大方贊助，載具免費升級！', icon: '🛵', effect: 'upgrade_vehicle' },
  { title: '股神內線明牌', desc: '免費獲贈 10 張隨機熱門股票！', icon: '📊', effect: 'free_stock', lots: 10 },
  { title: '點券大放送', desc: '刮刮樂中獎，獲得 +50 點券！', icon: '🎟️', effect: 'tickets', amount: 50 }
];

// Original speech-bubble lines per character and situation
export const CHAR_LINES = {
  atu: {
    turn: ['來來來，換阿土叔囉！', '慢慢走，穩穩賺～', '今天天氣好，適合買地！'],
    buy: ['這塊地，阿土叔買了！', '好地好地，買起來放！'],
    build: ['起厝囉！', '再加一層，給孫子住！'],
    pay: ['唉唷，心在淌血啊…', '這過路費也太貴了吧！'],
    earn: ['多謝光臨，歡迎再來！', '嘿嘿，收錢收到手軟～'],
    boom: ['哎呀我的老腰喔！'],
    good: ['神明保佑，感謝感謝！'],
    bad: ['怎麼這麼衰啦…']
  },
  xiaomei: {
    turn: ['換我了！衝衝衝！', '小美出發～'],
    buy: ['這裡我要了！', '買下來當秘密基地！'],
    build: ['蓋一間可愛的房子！', '再蓋高一點！'],
    pay: ['嗚嗚，我的零用錢…', '好啦好啦，給你就是了！'],
    earn: ['謝謝惠顧唷～', '耶！又進帳了！'],
    boom: ['好痛喔～～'],
    good: ['好耶！神明站在我這邊！'],
    bad: ['不要跟著我啦！']
  },
  qian: {
    turn: ['本夫人要出門了。', '看看今天能賺多少～'],
    buy: ['這點小錢，買了。', '地段不錯，收下了～'],
    build: ['蓋棟像樣點的。', '格調要有，再升級！'],
    pay: ['哼，算你走運。', '這點錢我不放在眼裡…才怪！'],
    earn: ['呵呵呵，謝謝捧場～', '錢呀，快到碗裡來～'],
    boom: ['我的新衣服！'],
    good: ['財神爺果然識貨～'],
    bad: ['真掃興！']
  },
  sha: {
    turn: ['老闆駕到！', '錢不是問題！'],
    buy: ['整條街我都要！', '買！通通買！'],
    build: ['蓋大樓！要最高的！', '加蓋！錢我有！'],
    pay: ['小錢小錢，拿去吧。', '這點零頭…'],
    earn: ['生意興隆！', '收租收租～'],
    boom: ['我的油田啊——！'],
    good: ['好運跟著有錢人走！'],
    bad: ['誰把這傢伙放出來的！']
  },
  ninja: {
    turn: ['忍！出發！', '影分身…不，是擲骰子！'],
    buy: ['此地歸我所有。', '忍法・圈地之術！'],
    build: ['忍法・蓋屋之術！', '築城完成！'],
    pay: ['可惡，中了埋伏…', '忍…忍住…'],
    earn: ['收下了，忍！', '修行的成果！'],
    boom: ['唔哇——被炸飛了！'],
    good: ['神明的加護！'],
    bad: ['是敵人的忍術嗎…'],
  },
  baby: {
    turn: ['呀～換寶寶了！', '咿呀咿呀，出發！'],
    buy: ['這個寶寶要！', '買買～'],
    build: ['蓋積木囉～', '高高的房子！'],
    pay: ['嗚哇～哇～', '寶寶的糖果錢…'],
    earn: ['咯咯咯～謝謝！', '錢錢進來了！'],
    boom: ['哇啊啊啊——'],
    good: ['神仙陪寶寶玩！'],
    bad: ['寶寶不要這個…']
  }
};
