(function (root) {
  'use strict';

  const SECTORS = [
    {
      id: 'farm',
      name: '农渔垦荒',
      icon: 'assets/icons/field.svg',
      hint: '开垦文澜江畔水田并组织博铺近海捕捞，保障五百元老与归化民口粮。'
    },
    {
      id: 'mining',
      name: '伐木采矿',
      icon: 'assets/icons/dig.svg',
      hint: '砍伐林木、烧砖制瓦、开采马袅石灰石与铁砂，稳定提供煤铁建材。'
    },
    {
      id: 'industry',
      name: '机械化工',
      icon: 'assets/icons/windmill.svg',
      hint: '每人每月消耗 1 单位煤铁建材，炼制酸碱、钢件与工业产值。'
    },
    {
      id: 'hygiene',
      name: '卫生基建',
      icon: 'assets/icons/mend.svg',
      hint: '清挖下水道、烧开水、灭蚊蝇，提升「卫生容限」预防亚热带瘟疫。'
    },
    {
      id: 'defense',
      name: '伏波军巡防',
      icon: 'assets/icons/tower.svg',
      hint: '操练陆海军新兵、巡哨博铺海面与县城要道，撑住节点武装试探。'
    }
  ];

  const BUILDINGS = [
    {
      id: 'clinic',
      name: '百仞滩卫生隔离营',
      shortName: '卫生营',
      icon: 'assets/icons/fountain.svg',
      cost: { mat: 35, food: 15 },
      prereq: null,
      legacyReduction: 0,
      plot: { x: 26, y: 52 },
      effect: '卫生容限 +45，合格时每月多吸纳 +2 名流民。',
      lore: '剃头、肥皂洗澡、煮沸饮水——这是五百废穿越后对明末降维打击的第一步。'
    },
    {
      id: 'dock',
      name: '博铺港木质码头',
      shortName: '博铺码头',
      icon: 'assets/icons/dock.svg',
      cost: { mat: 45, ind: 10 },
      prereq: null,
      legacyReduction: 0,
      plot: { x: 73, y: 79 },
      effect: '解锁「博铺海贸换粮」指令；伐木采矿产出 +25%。',
      lore: '没有深水泊位，丰城号和广东海商的大船就只能干瞪眼。'
    },
    {
      id: 'farm',
      name: '百仞示范农庄',
      shortName: '示范农庄',
      icon: 'assets/icons/town-farming.svg',
      cost: { mat: 40, ind: 15 },
      prereq: null,
      legacyReduction: 0,
      plot: { x: 14, y: 47 },
      effect: '农渔垦荒基础人均产出由 3 提升至 4 粮食/人。',
      lore: '吴南海拿出的高产杂交良种和深翻耕作法，让海南红壤第一次出了高产。'
    },
    {
      id: 'wall',
      name: '百仞城土石城墙',
      shortName: '百仞城墙',
      icon: 'assets/icons/wall.svg',
      cost: { mat: 60, ind: 20 },
      prereq: null,
      legacyReduction: 0,
      plot: { x: 35, y: 63 },
      effect: '防务战备 +25；守御台风与宵小偷袭更稳固。',
      lore: '棱堡雏形配上铁丝网和沙袋，足够让没见过现代火器的流寇喝一壶。'
    },
    {
      id: 'acid',
      name: '马袅土法硫酸厂',
      shortName: '硫酸厂',
      icon: 'assets/icons/style-3-tudor.svg',
      cost: { mat: 55, ind: 30 },
      prereq: null,
      legacyReduction: 1,
      tierLabel: '工业替代 I',
      plot: { x: 84, y: 50 },
      effect: '旧时空月耗 -1；机械化工产值 +30%。',
      lore: '三酸两碱是一切现代化工的母亲，哪怕刚开始只是铅室里呛鼻子的黄烟。'
    },
    {
      id: 'school',
      name: '芳草地寄宿学校',
      shortName: '芳草地',
      icon: 'assets/icons/town-gardens.svg',
      cost: { mat: 50, ind: 25, food: 25 },
      prereq: null,
      legacyReduction: 0,
      plot: { x: 9, y: 66 },
      effect: '全领地综合生产效率 +15%，每月额外稳定民心 +1。',
      lore: '第一批能写简化字、会算阿拉伯数字的土著少年，正从这里走向各车间。'
    },
    {
      id: 'lathe',
      name: '文澜河机械车床坊',
      shortName: '车床坊',
      icon: 'assets/icons/windmill.svg',
      cost: { mat: 75, ind: 50 },
      prereq: 'acid',
      legacyReduction: 1,
      tierLabel: '工业替代 II',
      plot: { x: 57, y: 48 },
      effect: '需硫酸厂；旧时空月耗 -1；解锁蒸汽站与米尼枪兵工厂。',
      lore: '用一台母机复制更多机床，工匠们第一次听见了标准化公差的精密咬合声。'
    },
    {
      id: 'fort',
      name: '博铺海防炮台灯塔',
      shortName: '海防炮台',
      icon: 'assets/icons/lighthouse.svg',
      cost: { mat: 70, ind: 55 },
      prereq: 'dock',
      legacyReduction: 0,
      plot: { x: 88, y: 74 },
      effect: '需博铺码头；防务战备 +35；海上来犯可先手炮击。',
      lore: '高高耸立的灯塔不光指引澳宋商船，底下掩体里的重炮更是海盗噩梦。'
    },
    {
      id: 'steam',
      name: '百仞蒸汽动力站',
      shortName: '蒸汽站',
      icon: 'assets/icons/town-castle.svg',
      cost: { mat: 100, ind: 85 },
      prereq: 'lathe',
      legacyReduction: 2,
      tierLabel: '工业替代 III',
      plot: { x: 63, y: 64 },
      effect: '需车床坊；旧时空月耗 -2（达成工业自持！）；矿建与化工产出各 +35%。',
      lore: '当第一台国产往复式蒸汽机喷出白汽转动飞轮，大明彻底进入了新纪元。'
    },
    {
      id: 'arsenal',
      name: '伏波军米尼枪兵工厂',
      shortName: '兵工厂',
      icon: 'assets/icons/bomb.svg',
      cost: { mat: 90, ind: 95 },
      prereq: 'lathe',
      legacyReduction: 0,
      plot: { x: 47, y: 46 },
      effect: '需车床坊；防务战备 +50，且每名巡防士兵战备加成翻倍（+4/人）。',
      lore: '划出膛线的米尼步枪配上雷汞火帽，将让任何敢于扑向临高的冷兵器队列绝望。'
    }
  ];

  const EXEC_ACTIONS = [
    {
      id: 'recruit',
      name: '开仓招抚流民',
      icon: 'assets/icons/people.svg',
      desc: '粮 -20 → +6 归化民, +3 民心'
    },
    {
      id: 'feast',
      name: '元老食堂红烧肉',
      icon: 'assets/icons/coffee.svg',
      desc: '粮 -25 旧库存 -4 → +14 元老'
    },
    {
      id: 'trade',
      name: '博铺海贸换粮',
      icon: 'assets/icons/stall.svg',
      desc: '需码头：工业 -15 → +45 粮 +20 建材'
    }
  ];

  const SEASONS = [
    { id: 'spring', name: '春', icon: 'assets/icons/season-spring.svg', skyClass: '' },
    { id: 'summer', name: '夏', icon: 'assets/icons/season-summer.svg', skyClass: '' },
    { id: 'autumn', name: '秋', icon: 'assets/icons/season-autumn.svg', skyClass: 'sky-autumn' },
    { id: 'winter', name: '冬', icon: 'assets/icons/season-winter.svg', skyClass: '' }
  ];

  const WEATHER_TYPES = {
    clear: { id: 'clear', name: '晴朗', icon: 'assets/icons/weather-clear.svg', farmMult: 1.05, skyClass: '' },
    cloudy: { id: 'cloudy', name: '多云', icon: 'assets/icons/weather-cloudy.svg', farmMult: 1.0, skyClass: '' },
    wind: { id: 'wind', name: '海风阵阵', icon: 'assets/icons/weather-wind.svg', farmMult: 0.95, skyClass: '' },
    rain: { id: 'rain', name: '南海连阴雨', icon: 'assets/icons/weather-rain.svg', farmMult: 0.85, skyClass: 'sky-rain' },
    storm: { id: 'storm', name: '台风擦边', icon: 'assets/icons/weather-storm.svg', farmMult: 0.75, skyClass: 'sky-storm' }
  };

  const MILESTONES = {
    12: {
      id: 'milestone_12',
      dept: '海军部与伏波军联合作战室 · 紧急军情',
      title: '博铺港海盗夜袭（第 12 月大考）',
      body: '刘香余党勾结本地水匪趁着夜潮摸近博铺湾，二十余条福船与沙船试图抢滩劫掠仓库！企划院必须立即依托现有防务迎敌（建议战备 ≥ 35）。',
      requiredDefense: 35,
      passTitle: '火炮轰鸣，海盗狼狈溃逃！',
      passDesc: '博铺海岸防线在信号弹照亮下精准齐射，击沉敌哨船两艘，缴获大批生丝、铁料与补给！战备达标。',
      passEffects: { food: 20, mat: 30, morale: 10, senate: 10 },
      failTitle: '防线吃紧，港岸货棚遭焚掠',
      failDesc: '由于巡防力量与工事不足，匪帮趁乱烧毁了部分近岸堆场并抢走一批粮料，好在元老队拼死守住核心营区。',
      failEffects: { food: -30, mat: -25, morale: -14, senate: -10 }
    },
    24: {
      id: 'milestone_24',
      dept: '执委会联席防务会议 · 一级战备',
      title: '澄迈乡绅联合广东水师试探（第 24 月大考）',
      body: '临高髡贼日益坐大的消息惊动了琼州府。澄迈土豪凑出乡勇并请动广东水师官兵乘船来犯，企图“一举剿灭澳宋”（建议战备 ≥ 70）。',
      requiredDefense: 70,
      passTitle: '伏波军列阵迎敌，官军望风披靡！',
      passDesc: '严整的排队枪毙与岸防炮齐鸣彻底粉碎了“大明王师”的企图，周边村社纷纷遣人纳粮归附。',
      passEffects: { pop: 8, food: 25, mat: 25, morale: 12, senate: 14 },
      failTitle: '苦战虽退敌，百仞元气大伤',
      failDesc: '官军虽因补给不继退走，但伏波军弹药库见底、近郊农田受损严重，元老院内一片喧哗自省。',
      failEffects: { food: -40, mat: -35, legacy: -8, morale: -15, senate: -14 }
    }
  };

  const EVENTS = [
    {
      id: 'haircut_bath',
      dept: '卫生与民政口 · 请示件',
      title: '隔离营剃头洗澡风波',
      body: '新接收的十余名饥民听闻进营先要“剃发、热水擦洗、撒石灰”，哭喊着“身体发肤受之父母，髡贼莫非要杀头祭旗”，门口乱作一团。',
      weight: (s) => (s.month <= 6 ? 3 : 1),
      choices: [
        {
          label: '照章执行：每人发一碗红糖姜汤，理发师先剃自己示范',
          hint: '粮食 -10 · 民心 +6 · 归化民 +2',
          effects: { food: -10, morale: 6, pop: 2 },
          news: '卫生营推出“剃头赠糖水”制度，流民直呼比亲爹还亲。'
        },
        {
          label: '严格强制：政保局现场维持秩序，绝不妥协卫生底线',
          hint: '民心 -4 · 元老 +5 · 粮食 +0',
          effects: { morale: -4, senate: 5 },
          news: '执委会重申卫生隔离铁律，百仞滩无一人染疫。'
        }
      ]
    },
    {
      id: 'maid_debate',
      dept: '元老院全体大会 · 争议提案',
      title: '《女仆分配暂行条例》激辩',
      body: '几名宅男元老联名抗议“天天吃大锅饭干苦力却连个叠被洗袜的都没有”，文主席与马督公则在台上痛斥“腐化堕落”，大会吵得不可开交。',
      weight: (s) => (s.senate < 65 ? 2.5 : 1.2),
      choices: [
        {
          label: '折中方案：设“生活勤务班”，按功勋与加班积分轮流配属',
          hint: '元老 +9 · 民心 -3 · 工业 -5',
          effects: { senate: 9, morale: -3, ind: -5 },
          news: '《元老勤务积分制》试行，部分宅男元老干劲陡增。'
        },
        {
          label: '当场驳回：全部精壮人力优先投入百仞滩基建！',
          hint: '元老 -7 · 煤铁 +12 · 民心 +4',
          effects: { senate: -7, mat: 12, morale: 4 },
          news: '马督公拍桌怒斥享乐提案，全体元老含泪继续搬砖。'
        }
      ]
    },
    {
      id: 'diesel_parts',
      dept: '机械动力总厂 · 紧急报告',
      title: '旧时空柴油机活塞环磨损告急',
      body: '随船带来的主力发电机组出现异响，若不立刻拆封备用原厂密封件更换，整条木材锯切线和夜间探照灯都要停摆。',
      weight: (s) => (!s.built.includes('lathe') ? 2.2 : 0.7),
      choices: [
        {
          label: '动用旧时空备件抢修，保住当前产线连续运转',
          hint: '旧时空库存 -6 · 工业 +14',
          effects: { legacy: -6, ind: 14 },
          news: '旧时空原厂备件救场，柴油机重新轰鸣照亮百仞夜空。'
        },
        {
          label: '土法凑合：用本土黄铜与生铁手工研磨替代件顶一顶',
          hint: '煤铁 -15 · 工业 +4 · 元老 -3',
          effects: { mat: -15, ind: 4, senate: -3 },
          news: '工匠硬磨出土制活塞环，虽漏点机油但省下了珍贵库存。'
        }
      ]
    },
    {
      id: 'wen_ma_line',
      dept: '执委会联席会议 · 路线争论',
      title: '工业优先还是贸易安民？',
      body: '文总提议先用高档玻璃镜和精盐去广州捞第一桶银子买粮；马督公却坚持“没有重工打底，赚再多银子也是替大明养肥猪”。',
      weight: () => 1.4,
      choices: [
        {
          label: '支持马督公：紧缩消费，全力倾注煤铁与机床生产',
          hint: '煤铁 +18 · 工业 +12 · 民心 -4',
          effects: { mat: 18, ind: 12, morale: -4 },
          news: '执委会拍板重工业优先路线，百仞熔铁炉昼夜不熄。'
        },
        {
          label: '支持文总：抽出部分工艺品外贸换回现成口粮',
          hint: '粮食 +28 · 元老 +5 · 工业 -8',
          effects: { food: 28, senate: 5, ind: -8 },
          news: '首船澳宋奇货南下换回满舱糙米，食堂伙食明显改善。'
        }
      ]
    },
    {
      id: 'goujiazhuang_gift',
      dept: '临高县乡绅联络组 · 密报',
      title: '苟家庄大户携厚礼前来探虚实',
      body: '本地大户苟承绚派管家牵着两头肥猪、拉着十车糙米来到营门外，口称“慰劳天兵”，实则想打听髡贼到底有多少火炮、是否久留。',
      weight: () => 1.5,
      choices: [
        {
          label: '收下粮猪，邀其参观伏波军实弹打靶“礼貌震慑”',
          hint: '粮食 +20 · 防务额外 +4 · 旧库存 -2',
          effects: { food: 20, defenseBonus: 4, legacy: -2 },
          news: '苟家管家亲眼见识百步穿杨步枪后两股战战，连夜回庄告诫族人不可招惹。'
        },
        {
          label: '拒礼退回：趁势宣传“不拿本地一针一线，只收公道市价”',
          hint: '民心 +8 · 元老 +4',
          effects: { morale: 8, senate: 4 },
          news: '髡贼秋毫无犯的传言传遍临高十里八乡，大批佃户动心。'
        }
      ]
    },
    {
      id: 'fishermen_chart',
      dept: '海军部航道科 · 喜报',
      title: '博铺老渔民献上暗礁水文图',
      body: '一位祖辈在博铺湾讨海的老渔夫主动送来祖传潮汐与浅滩记录，换取其孙儿进入芳草地学校免费吃饭读书的资格。',
      weight: () => 1.5,
      choices: [
        {
          label: '破格录取其孙，并聘老人为海军航道顾问',
          hint: '粮食 -8 · 煤铁 +14 · 战备 +5 · 民心 +5',
          effects: { food: -8, mat: 14, defenseBonus: 5, morale: 5 },
          news: '博铺深水航道彻底摸清，货船进港再不搁浅。'
        },
        {
          label: '发十斤大米与两块香皂打发走即可',
          hint: '粮食 -4 · 民心 -2',
          effects: { food: -4, morale: -2 },
          news: '渔民失望离去，海军水兵只得自己划舢板慢慢测深。'
        }
      ]
    },
    {
      id: 'coking_smoke',
      dept: '百仞环保与民生科 · 投诉',
      title: '土法炼焦浓烟呛哭农庄居民',
      body: '马袅与百仞之间架起了几排蜂窝煤与土焦窑，一刮东风，黑灰和硫磺味全飘进新建窝棚区，不少归化民咳嗽不止。',
      weight: (s) => (s.workers.industry >= 4 ? 1.8 : 0.8),
      choices: [
        {
          label: '加砌高烟囱并搬到下风口荒坡，再发一批绿豆汤',
          hint: '煤铁 -12 · 粮食 -8 · 民心 +7',
          effects: { mat: -12, food: -8, morale: 7 },
          news: '土高炉竖起十米砖烟囱，百仞营区空气好转，大家气顺了不少。'
        },
        {
          label: '工业化哪有不冒烟的！给炼焦工人加津贴照常满负荷烧',
          hint: '工业 +12 · 民心 -6 · 粮食 -4',
          effects: { ind: 12, morale: -6, food: -4 },
          news: '工业产值稳步攀升，但《临高时报》读者来信版骂声一片。'
        }
      ]
    },
    {
      id: 'coupon_currency',
      dept: '财政金融委员会 · 试行草案',
      title: '首版「元老院流通券」发行试验',
      body: '随船带来的银元铜钱有限，企划院印好了一批带水印防伪的纸质“流通券”，准备先在内部食堂与小卖部代替实物配给发工资。',
      weight: (s) => (s.month >= 4 ? 1.6 : 0.6),
      choices: [
        {
          label: '公开承诺“凭券随时兑大米食盐”，稳稳建立信用',
          hint: '粮食 -12 · 工业 +10 · 民心 +6 · 元老 +5',
          effects: { food: -12, ind: 10, morale: 6, senate: 5 },
          news: '流通券竟在县城集市也能流通，百姓称之“髡券比官银实在”。'
        },
        {
          label: '暂时强推不设兑付上限，先缓解眼前财政吃紧',
          hint: '煤铁 +15 · 民心 -7 · 元老 -3',
          effects: { mat: 15, morale: -7, senate: -3 },
          news: '部分摊贩暗中折价拒收流通券，政保局忙着去市场抓黑市。'
        }
      ]
    },
    {
      id: 'plague_refugees',
      dept: '百仞城防与卫生联合岗哨 · 急电',
      title: '北岸逃荒流民携热病求收留',
      body: '粤西连旱，一艘破木船载着二十来个瘦骨嶙峋的难民漂到博铺滩头，其中两人高热腹泻，营区卫生员神色紧张。',
      weight: (s) => (s.pop >= 30 ? 1.7 : 0.9),
      choices: [
        {
          label: '全数接收并就地搭棚隔离，动用旧时空抗生素抢救',
          hint: '归化民 +6 · 旧库存 -6 · 粮食 -12 · 民心 +8',
          effects: { pop: 6, legacy: -6, food: -12, morale: 8 },
          news: '抗生素显神威！二十余名流民死里逃生，对元老院磕头不止。'
        },
        {
          label: '只给一袋米和两桶淡水，婉拒入营劝其南下',
          hint: '粮食 -8 · 民心 -5 · 元老 +3',
          effects: { food: -8, morale: -5, senate: 3 },
          news: '门岗严控疫情输入，营区内风平浪静但气氛略显沉重。'
        }
      ]
    },
    {
      id: 'guangzhou_merchant',
      dept: '外事与情报局 · 密呈',
      title: '广州行商偷渡来探玻璃镜来源',
      body: '高举敬号派来的掌柜化装成卖盐商贩摸到博铺，看见亮晶晶的水银玻璃镜与自动打火机后两眼放光，愿出高价长期采购。',
      weight: () => 1.4,
      choices: [
        {
          label: '限量出售工业小商品，换取铁料、木炭与生药材',
          hint: '工业 -10 · 煤铁 +26 · 旧库存 +2',
          effects: { ind: -10, mat: 26, legacy: 2 },
          news: '澳宋玻璃镜轰动广州城，第一批铁锭源源不断运回博铺。'
        },
        {
          label: '请他吃顿西餐再签订保密商约，打探大明官场动向',
          hint: '粮食 -6 · 战备 +5 · 元老 +6',
          effects: { food: -6, defenseBonus: 5, senate: 6 },
          news: '政保局顺藤摸瓜在广州建立首个秘密情报落脚点。'
        }
      ]
    },
    {
      id: 'fangcaodi_show',
      dept: '文教与宣传委员会 · 邀请函',
      title: '芳草地首届识字班汇报演出',
      body: '原本只懂抓泥鳅的土著娃娃们，如今穿着统一蓝布校服，在空地上大声背诵九九乘法表与《三大纪律八项注意》，引来百十号大人围观。',
      weight: (s) => (s.built.includes('school') ? 2.4 : 1.0),
      choices: [
        {
          label: '全体元老出席鼓掌，当场给优秀学员发铅笔与奶糖',
          hint: '旧库存 -2 · 民心 +9 · 元老 +8',
          effects: { legacy: -2, morale: 9, senate: 8 },
          news: '“读书就有白米饭和工作”，全县佃户抢着把孩子送进芳草地。'
        },
        {
          label: '直接把识字拔尖的大孩子抽调进车床与会计实习班',
          hint: '工业 +10 · 煤铁 +8 · 民心 +2',
          effects: { ind: 10, mat: 8, morale: 2 },
          news: '首批本土记账员上岗，企划院表格终于不再缺胳膊少腿。'
        }
      ]
    },
    {
      id: 'live_fire_ammo',
      dept: '伏波军司令部 · 物资申请',
      title: '实弹操练消耗底火请求追加',
      body: '席亚洲部下汇报，新兵大多没听过枪响，上场容易慌神，强烈要求每月多批一批复装黑火药与铜帽打实弹靶。',
      weight: (s) => (s.workers.defense >= 4 || s.month >= 8 ? 1.8 : 0.8),
      choices: [
        {
          label: '准奏！平时多流汗多打靶，战时少流血',
          hint: '工业 -10 · 旧库存 -3 · 战备 +8 · 元老 +4',
          effects: { ind: -10, legacy: -3, defenseBonus: 8, senate: 4 },
          news: '靶场枪声震天，伏波军三段击队列已有几分近代陆军气象。'
        },
        {
          label: '改用木枪刺杀操与空枪瞄准训练，节约工业弹药',
          hint: '战备 +2 · 煤铁 +6',
          effects: { defenseBonus: 2, mat: 6 },
          news: '新兵们喊着号子苦练拼刺，省下来的铜料全部拉去补锅炉。'
        }
      ]
    },
    {
      id: 'salt_pan_expand',
      dept: '轻工与盐务局 · 建议书',
      title: '马袅滩涂扩建晒盐场',
      body: '琼北日照充足，只要修几道石堤引海水晒盐，再经简易结晶精制，就能产出雪白无苦味的“澳宋雪花盐”，暴利堪比印钞。',
      weight: () => 1.5,
      choices: [
        {
          label: '拨建材修盐池，就地雇佣沿岸渔妇晒盐换粮',
          hint: '煤铁 -15 · 粮食 +24 · 民心 +4',
          effects: { mat: -15, food: 24, morale: 4 },
          news: '第一批雪白精盐装袋运往琼州城，换回大批稻谷。'
        },
        {
          label: '先将粗盐卤水留作化工制碱与氯气原料',
          hint: '工业 +14 · 煤铁 +6',
          effects: { ind: 14, mat: 6 },
          news: '盐卤水送进化工实验棚，小试制碱终于见到了白沫。'
        }
      ]
    },
    {
      id: 'otaku_fruit_wine',
      dept: '政保局内勤科 · 哭笑不得的通报',
      title: '几名元老暗中私酿海南菠萝酒',
      body: '巡逻队夜里在仓库后面闻到浓烈酒香，顺藤摸瓜抓到几个工科元老用试验烧瓶和椰壳蒸馏热带水果酒，美其名曰“研究工业酒精”。',
      weight: () => 1.5,
      choices: [
        {
          label: '没收一半充公当医用消毒酒精，剩下一半允许周末聚餐喝',
          hint: '旧库存 +2 · 元老 +8 · 粮食 -4',
          effects: { legacy: 2, senate: 8, food: -4 },
          news: '医务室多出两坛土制医用酒精，元老周末烧烤会也格外欢快。'
        },
        {
          label: '贴大字报通报批评，罚去清理两天猪圈排水沟',
          hint: '民心 +5 · 元老 -6 · 工业 +5',
          effects: { morale: 5, senate: -6, ind: 5 },
          news: '“元老与民同甘共苦”传为美谈，当事人脸色发黑地刷着猪圈。'
        }
      ]
    },
    {
      id: 'typhoon_leak',
      dept: '百仞工程抢险队 · 急报',
      title: '热带气旋袭来，竹木工棚漏雨',
      body: '南海风眼虽未正面撞上临高，但连夜倾盆暴雨仍吹掀了十几间窝棚屋顶，库房存粮也有受潮发芽之虞。',
      weight: (s) => (s.weather === 'storm' || s.weather === 'rain' ? 3.0 : 0.7),
      choices: [
        {
          label: '立刻抢苫帆布并架火烘粮，加盖稳固砖瓦棚',
          hint: '煤铁 -16 · 粮食 -5 · 民心 +6',
          effects: { mat: -16, food: -5, morale: 6 },
          news: '抢险队冒雨护住粮仓，无一袋军粮霉变。'
        },
        {
          label: '优先保住精密车间仪器，民棚由住户自行抢修',
          hint: '粮食 -16 · 民心 -6 · 工业 +6',
          effects: { food: -16, morale: -6, ind: 6 },
          news: '车间干爽无恙，但窝棚区一夜之间多了许多怨声。'
        }
      ]
    },
    {
      id: 'nanyang_sugar',
      dept: '外贸船队 · 电报',
      title: '安南与暹罗杂货船停靠外海问价',
      body: '一艘路过北部湾的南洋商船听说临高有奇特的铁锅与印花棉布，愿意用蔗糖、硬木和少量西药丸交换。',
      weight: (s) => (s.built.includes('dock') ? 2.2 : 0.9),
      choices: [
        {
          label: '以工业日用品换取硬木建材与稀缺药品',
          hint: '工业 -14 · 煤铁 +22 · 旧库存 +4',
          effects: { ind: -14, mat: 22, legacy: 4 },
          news: '南洋铁力木卸上博铺码头，工部直呼“比本地杂木耐用十倍”。'
        },
        {
          label: '换进大批红糖与干鱼，改善全营冬春伙食',
          hint: '工业 -10 · 粮食 +26 · 民心 +5',
          effects: { ind: -10, food: 26, morale: 5 },
          news: '食堂连续一星期供应糖水绿豆粥，归化民干活都带风。'
        }
      ]
    },
    {
      id: 'secret_letter',
      dept: '政治保卫局 · 机密档案',
      title: '截获城内大族通往海盗的密信',
      body: '政保局暗哨在城隍庙茶摊抓到一名形迹可疑的脚夫，从鞋底搜出一封写给海上水匪头目的潮汐时刻与城防草图。',
      weight: (s) => (s.month >= 6 ? 1.6 : 0.7),
      choices: [
        {
          label: '秘而不宣，顺藤摸瓜设下伏兵反钓鱼',
          hint: '战备 +7 · 元老 +5 · 粮食 -5',
          effects: { defenseBonus: 7, senate: 5, food: -5 },
          news: '伏波军摸清匪帮暗桩分布，海防预警能力大增。'
        },
        {
          label: '公开公审并抄没内鬼家产充公',
          hint: '粮食 +18 · 煤铁 +15 · 民心 -3',
          effects: { food: 18, mat: 15, morale: -3 },
          news: '百仞广场首次公审震慑宵小，罚没财物全数充入企划院账房。'
        }
      ]
    },
    {
      id: 'shipyard_launch',
      dept: '博铺造船厂 · 庆典请示',
      title: '第一艘仿造广船改型巡逻艇下水',
      body: '海军部结合明式福船船壳与西式纵帆操舵设计的小型武装帆船终于合拢刷漆，只差一瓶好酒和红绸子办个下水礼。',
      weight: (s) => (s.built.includes('dock') ? 2.2 : 0.8),
      choices: [
        {
          label: '大办下水仪式！元老与归化民同庆，鼓舞士气',
          hint: '粮食 -10 · 战备 +8 · 民心 +7 · 元老 +7',
          effects: { food: -10, defenseBonus: 8, morale: 7, senate: 7 },
          news: '“镇海一号”鸣礼炮滑入博铺港湾，岸边欢呼响彻海天。'
        },
        {
          label: '省去庆典直接出海巡逻驱赶渔霸',
          hint: '战备 +6 · 粮食 +10',
          effects: { defenseBonus: 6, food: 10 },
          news: '新船首航便缴获两船走私私盐鱼干，实用至上。'
        }
      ]
    },
    {
      id: 'hungry_grumble',
      dept: '总务办公室 · 紧急预警',
      title: '粮仓见底，工地出现偷嚼生木薯现象',
      body: '近期口粮吃紧，食堂稀粥越来越清澈。工头汇报已有体力透支的土工在林子里挖野木薯生啃，多人上吐下泻。',
      weight: (s) => (s.food < 55 ? 4.5 : 0),
      choices: [
        {
          label: '动用旧时空压缩饼干与肠胃药救急，保住劳动力',
          hint: '旧库存 -5 · 粮食 +22 · 民心 +6',
          effects: { legacy: -5, food: 22, morale: 6 },
          news: '发下去的压缩干粮让工地暂稳阵脚，但大家盯着日渐空荡的集装箱直叹气。'
        },
        {
          label: '组织突击渔队连夜挂网出海，并压缩非一线杂役口粮',
          hint: '粮食 +16 · 民心 -6 · 元老 -4',
          effects: { food: 16, morale: -6, senate: -4 },
          news: '熬过艰难半月，渔船总算拖回两千斤海鱼填了锅底。'
        }
      ]
    },
    {
      id: 'senate_bickering',
      dept: '办公厅信访室 · 吐槽汇总',
      title: '五百废元老集体怀念空调与外卖',
      body: '湿热的海南夜里蚊子能把人抬走，几位原本敲键盘的程序员元老瘫在竹床上哀叹“为什么穿越不带个冷库和可乐工厂”。',
      weight: (s) => (s.senate < 55 ? 3.5 : 0.9),
      choices: [
        {
          label: '办一场“旧时空回忆音乐会”，放点存货电影与冷饮',
          hint: '旧库存 -4 · 元老 +12',
          effects: { legacy: -4, senate: 12 },
          news: '《钢铁是怎样炼成的》露天放映让元老们重新找回了穿越初心。'
        },
        {
          label: '抓紧制造一批风力扇与冰硝土制冰镇酸梅汤',
          hint: '工业 -8 · 粮食 -6 · 元老 +8 · 民心 +4',
          effects: { ind: -8, food: -6, senate: 8, morale: 4 },
          news: '土法硝石制冰大获成功，元老院办公室终于降下三度。'
        }
      ]
    },
    {
      id: 'printing_press',
      dept: '新闻出版署 · 喜讯',
      title: '《临高时报》手摇铅印机试印成功',
      body: '不再靠油印蜡纸手推了！机械口拼出了一台简易圆盘印报机，今后公告、课本、识字卡都能批量吐出来。',
      weight: (s) => (s.ind >= 35 ? 1.7 : 0.9),
      choices: [
        {
          label: '加印识字手册与农技小报，免费发往周边村镇',
          hint: '煤铁 -10 · 民心 +8 · 归化民 +3',
          effects: { mat: -10, morale: 8, pop: 3 },
          news: '会认字的百姓越传越多，临高境内人人传看澳宋白话报。'
        },
        {
          label: '专心印制工厂操作规程、图纸与账册表格',
          hint: '工业 +12 · 元老 +5',
          effects: { ind: 12, senate: 5 },
          news: '标准化图纸普及到每个班组，废品率直线下降。'
        }
      ]
    },
    {
      id: 'brick_kiln_boom',
      dept: '基建工程部 · 捷报',
      title: '文澜江新粘土砖窑出窑千块红砖',
      body: '告别潮湿漏风的茅草竹棚吧！第一批烧透的红砖敲起来当当响，足够盖起好几排结实的厂房宿舍。',
      weight: () => 1.5,
      choices: [
        {
          label: '优先加固仓库与工业厂房墙体',
          hint: '煤铁 +20 · 工业 +6',
          effects: { mat: 20, ind: 6 },
          news: '红砖青瓦的新车间矗立在文澜江边，格外显眼。'
        },
        {
          label: '拨出砖料改建归化民连排砖房与公共厕所',
          hint: '煤铁 +8 · 民心 +8',
          effects: { mat: 8, morale: 8 },
          news: '住进干爽红砖屋的工人们激动得连夜加班不肯歇。'
        }
      ]
    },
    {
      id: 'veteran_medic',
      dept: '总医院门诊部 · 发现',
      title: '老郎中愿以秘制草药方换现代解剖课',
      body: '临高城外一位行医四十年的老中医见识了青霉素奇迹后心服口服，带着三个徒弟拎着晒干青蒿与金银花来拜师学“新医”。',
      weight: () => 1.4,
      choices: [
        {
          label: '成立中西医结合小组，大量采集本地退热消炎草药',
          hint: '旧库存 +4 · 民心 +5 · 粮食 -6',
          effects: { legacy: 4, morale: 5, food: -6 },
          news: '青蒿熬剂缓解了不少轻症疟疾，旧时空西药消耗压力骤轻。'
        },
        {
          label: '培训其徒弟担任各生产连队专职卫生兵',
          hint: '归化民 +2 · 战备 +4 · 民心 +4',
          effects: { pop: 2, defenseBonus: 4, morale: 4 },
          news: '伏波军从此有了随队救护员，士气大振。'
        }
      ]
    },
    {
      id: 'iron_ore_vein',
      dept: '地质勘探小分队 · 重大发现',
      title: '西南荒岭发现露头褐铁矿脉',
      body: '勘探元老背着地质锤在丛林里走了半个月，终于敲出一块沉甸甸的富铁矿石，虽需修条大车路才能运出，但含铁量极高。',
      weight: () => 1.5,
      choices: [
        {
          label: '立刻调人开山修便道，抢运矿石回炉',
          hint: '粮食 -12 · 煤铁 +28 · 工业 +8',
          effects: { food: -12, mat: 28, ind: 8 },
          news: '大车吱呀呀拖回首车富铁矿，高炉里的铁水亮得晃眼。'
        },
        {
          label: '先标定坐标留档，等人力充裕再大举开发',
          hint: '元老 +4 · 煤铁 +8',
          effects: { senate: 4, mat: 8 },
          news: '矿脉档案稳稳锁进企划院保险柜，留下日后重工腾飞的后手。'
        }
      ]
    },
    {
      id: 'navy_smuggler_catch',
      dept: '博铺水上缉私队 · 战果',
      title: '巡逻艇截获无证私枭铁锅走私船',
      body: '两名胆大包天的海商企图半夜把走私生铁锅和硫磺偷运出海南，正好撞上伏波军巡逻小艇的探照灯。',
      weight: (s) => (s.workers.defense >= 2 ? 1.6 : 0.7),
      choices: [
        {
          label: '人船并扣，充公全船铁器硫磺入库！',
          hint: '煤铁 +22 · 工业 +8 · 战备 +3',
          effects: { mat: 22, ind: 8, defenseBonus: 3 },
          news: '缉私大捷！充公的生铁锅回炉成了宝贵工业铸件。'
        },
        {
          label: '罚款后招安其船队，令其戴罪专跑广州货线',
          hint: '粮食 +18 · 煤铁 +10 · 民心 +3',
          effects: { food: 18, mat: 10, morale: 3 },
          news: '多了一条熟门熟路的走私航线，紧缺物资宽裕不少。'
        }
      ]
    },
    {
      id: 'boiler_explosion_scare',
      dept: '安全生产监督小组 · 虚惊警报',
      title: '土法锅炉压力表爆裂险情',
      body: '一位归化民学徒看火太猛，土法铁皮锅炉呜呜直抖，好在安全阀及时弹开喷出白汽才没出人命，车间停摆半天。',
      weight: (s) => (s.built.includes('acid') || s.built.includes('lathe') ? 1.8 : 0.6),
      choices: [
        {
          label: '全厂停工半日开展安全整顿，嘉奖按规安装安全阀的师傅',
          hint: '工业 -6 · 元老 +6 · 民心 +5',
          effects: { ind: -6, senate: 6, morale: 5 },
          news: '“安全第一”大标语挂进每一间车间，再无人敢蛮干冒险。'
        },
        {
          label: '换上备用表继续抢进度，决不能耽误本月指标',
          hint: '工业 +10 · 旧库存 -3 · 民心 -4',
          effects: { ind: 10, legacy: -3, morale: -4 },
          news: '车间顶着压力完成当月产量，总工头擦了一把冷汗。'
        }
      ]
    }
  ];

  const ENDINGS = {
    starvation: {
      badge: '执政崩盘 · 饥荒四起',
      title: '百仞滩断炊，大明南荒梦碎',
      desc: '粮仓彻底见底，归化民四散逃亡，连五百元老也只能在海边啃生螃蟹维生。没有粮食支撑的工业化成了无源之水，百仞营区被迫弃守。'
    },
    legacy_empty: {
      badge: '执政崩盘 · 依赖断裂',
      title: '旧时空库存耗尽，机器全面停摆',
      desc: '最后一个原厂零件损坏、最后一盒抗生素用完时，本土替代工业却仍未建立。柴油机熄火，黑夜重新吞没了百仞滩的灯火。'
    },
    mutiny: {
      badge: '执政崩盘 · 民变火起',
      title: '归化民哗变，火烧博铺堆场',
      desc: '长期高压劳役、克扣口粮与卫生恶化终于引爆积怨。某夜工棚区火光冲天，数千名流民冲击执委会大院，百仞基业毁于一旦。'
    },
    impeached: {
      badge: '执政崩盘 · 元老弹劾',
      title: '元老院全票通过不信任案',
      desc: '“连饭都吃不饱还画大饼！”在吵翻天的元老院紧急大会上，你被剥夺企划院值班主任职务，发配去博铺港掏三年下水道。'
    },
    plague_collapse: {
      badge: '执政崩盘 · 疫疠横行',
      title: '热带疫病失控，百仞营区被迫封港',
      desc: '长期忽视下水道排污与隔离检疫，终于在湿热季风里酿成致命热病。医务室药物耗尽、工棚十室九空，幸存元老含恨退回大海。'
    },
    victory_tier3: {
      badge: '最高评价 · 澳宋铁拳 · 星辰大海',
      title: '1631 临高工业立足大成！',
      desc: '三年披荆斩棘，硫酸、车床与蒸汽机相继轰鸣，你彻底摆脱了对旧时空库存的依赖！伏波军列装米尼步枪横扫琼北水匪与官军，博铺港千帆竞发，《临高时报》印遍两广——一个工业帝国已在南海站稳了脚跟！'
    },
    victory_tier2: {
      badge: '优良评价 · 临高工业初成',
      title: '熬过艰难三年，火种已扎根琼崖',
      desc: '尽管过程惊险万分，你成功在旧时空备件归零前打通了本土工业替代链，并在兵锋试探中守住了百仞滩与博铺港。从今往后，这片热土再也无法被轻易抹去。'
    },
    victory_tier1: {
      badge: '及格评价 · 百仞滩勉强立足',
      title: '磕磕绊绊撑过三十六个月',
      desc: '虽然工业自持尚欠火候、城头也曾险象环生，但五百废与归化民咬紧牙关顶住了最危险的头三年！元老院赞许你“苦劳卓著”，下一步该向珠江口进发了。'
    }
  };

  root.LINGAO_DATA = {
    SECTORS,
    BUILDINGS,
    EXEC_ACTIONS,
    SEASONS,
    WEATHER_TYPES,
    MILESTONES,
    EVENTS,
    ENDINGS
  };
})(typeof window !== 'undefined' ? window : globalThis);
