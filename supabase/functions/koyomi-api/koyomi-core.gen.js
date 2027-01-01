// 自動で作ったファイル。手で直さない。
// 元：index.html（node tools/build-koyomi-core.js で写す）。暦の正は index.html の1か所。
/* eslint-disable */
var NIJUSHISEKKI_READING = {
  '小寒':'しょうかん','大寒':'だいかん','立春':'りっしゅん','雨水':'うすい',
  '啓蟄':'けいちつ','春分':'しゅんぶん','清明':'せいめい','穀雨':'こくう',
  '立夏':'りっか','小満':'しょうまん','芒種':'ぼうしゅ','夏至':'げし',
  '小暑':'しょうしょ','大暑':'たいしょ','立秋':'りっしゅう','処暑':'しょしょ',
  '白露':'はくろ','秋分':'しゅうぶん','寒露':'かんろ','霜降':'そうこう',
  '立冬':'りっとう','小雪':'しょうせつ','大雪':'たいせつ','冬至':'とうじ'
};

function getNijushiSekkiReading(name) {
  return NIJUSHISEKKI_READING[name] || name;
}

var NIJUSHISEKKI_DESC = {
  '小寒':'寒さが一段と厳しくなる頃',
  '大寒':'一年で最も寒さが極まる頃',
  '立春':'暦の上で春が始まる頃',
  '雨水':'雪が雨に変わり、氷が解け始める頃',
  '啓蟄':'冬ごもりの虫が目覚め、動き出す頃',
  '春分':'昼と夜の長さが等しくなる頃',
  '清明':'万物が清らかに輝き、生き生きとする頃',
  '穀雨':'春雨が百穀を潤し、農作業が始まる頃',
  '立夏':'暦の上で夏が始まる頃',
  '小満':'草木が茂り、天地に満ち始める頃',
  '芒種':'稲や麦の種を蒔く頃',
  '夏至':'一年で最も昼が長くなる頃',
  '小暑':'梅雨が明け、本格的な暑さが始まる頃',
  '大暑':'一年で最も暑さが厳しい頃',
  '立秋':'暦の上で秋が始まる頃',
  '処暑':'厳しい暑さが和らぎ始める頃',
  '白露':'朝の草葉に白い露が宿る頃',
  '秋分':'昼と夜の長さが等しくなる頃',
  '寒露':'野の草に冷たい露が降りる頃',
  '霜降':'霜が降り始め、冬の訪れを感じる頃',
  '立冬':'暦の上で冬が始まる頃',
  '小雪':'寒さが増し、山に雪が降り始める頃',
  '大雪':'雪が本格的に降り積もる頃',
  '冬至':'一年で最も夜が長くなる頃'
};

function getNijushiSekkiDesc(name) {
  return NIJUSHISEKKI_DESC[name] || '';
}

var NIJUSHISEKKI_SOLAR_LONGITUDE = {
  '小寒':285,'大寒':300,'立春':315,'雨水':330,'啓蟄':345,'春分':0,
  '清明':15,'穀雨':30,'立夏':45,'小満':60,'芒種':75,'夏至':90,
  '小暑':105,'大暑':120,'立秋':135,'処暑':150,'白露':165,'秋分':180,
  '寒露':195,'霜降':210,'立冬':225,'小雪':240,'大雪':255,'冬至':270
};

var NIJUSHISEKKI_ORDER = [
  '小寒','大寒','立春','雨水','啓蟄','春分',
  '清明','穀雨','立夏','小満','芒種','夏至',
  '小暑','大暑','立秋','処暑','白露','秋分',
  '寒露','霜降','立冬','小雪','大雪','冬至'
];

var SHICHIJUNI_KOU = [
  // ===== 春 =====
  {sekki:'立春',order:1,name:'東風解凍',  reading:'はるかぜこおりをとく',   icon:'💨',season:'spring',desc:'春の温かい風が氷を解かし始める頃'},
  {sekki:'立春',order:2,name:'黄鶯睍睆',  reading:'うぐいすなく',           icon:'🐦',season:'spring',desc:'鶯が山里で鳴き始める頃'},
  {sekki:'立春',order:3,name:'魚上氷',    reading:'うおこおりをいずる',     icon:'🐟',season:'spring',desc:'割れた氷の間から魚が跳ね上がる頃'},
  {sekki:'雨水',order:1,name:'土脉潤起',  reading:'つちのしょううるおいおこる',icon:'🌧️',season:'spring',desc:'雪が雨に変わり大地が潤い始める頃'},
  {sekki:'雨水',order:2,name:'霞始靆',    reading:'かすみはじめてたなびく', icon:'🌫️',season:'spring',desc:'春霞がたなびき始める頃'},
  {sekki:'雨水',order:3,name:'草木萌動',  reading:'そうもくめばえいずる',   icon:'🌱',season:'spring',desc:'草や木が芽吹き始める頃'},
  {sekki:'啓蟄',order:1,name:'蟄虫啓戸',  reading:'すごもりのむしとをひらく',icon:'🐛',season:'spring',desc:'冬ごもりの虫が穴から出始める頃'},
  {sekki:'啓蟄',order:2,name:'桃始笑',    reading:'もものはなはじめてさく', icon:'🌸',season:'spring',desc:'桃の花が咲き始める頃'},
  {sekki:'啓蟄',order:3,name:'菜虫化蝶',  reading:'なむしちょうとなる',     icon:'🦋',season:'spring',desc:'青虫が羽化して蝶になる頃'},
  {sekki:'春分',order:1,name:'雀始巣',    reading:'すずめはじめてすくう',   icon:'🐦',season:'spring',desc:'雀が巣を作り始める頃'},
  {sekki:'春分',order:2,name:'桜始開',    reading:'さくらはじめてひらく',   icon:'🌸',season:'spring',desc:'桜の花が咲き始める頃'},
  {sekki:'春分',order:3,name:'雷乃発声',  reading:'かみなりすなわちこえをはっす',icon:'⛈️',season:'spring',desc:'遠くで雷が鳴り始める頃'},
  {sekki:'清明',order:1,name:'玄鳥至',    reading:'つばめきたる',           icon:'🐦',season:'spring',desc:'燕が南から渡ってくる頃'},
  // v0.100.62: 【権威】2027-01-01 本人「左側に書いたやつが良き」→ 鴻雁北は「こうがんかえる」（読みは、この表の1か所が画面・🔊・画像・音声ファイルの全部の正）
  {sekki:'清明',order:2,name:'鴻雁北',    reading:'こうがんかえる',         icon:'🪶',season:'spring',desc:'雁がV字飛行で北の故郷へ帰る頃'},
  {sekki:'清明',order:3,name:'虹始見',    reading:'にじはじめてあらわる',   icon:'🌈',season:'spring',desc:'春の雨上がりに虹が見え始める頃'},
  {sekki:'穀雨',order:1,name:'葭始生',    reading:'あしはじめてしょうず',   icon:'🌿',season:'spring',desc:'葦が芽を出し始める頃'},
  {sekki:'穀雨',order:2,name:'霜止出苗',  reading:'しもやんでなえいずる',   icon:'🌾',season:'spring',desc:'霜が降りなくなり苗が育つ頃'},
  {sekki:'穀雨',order:3,name:'牡丹華',    reading:'ぼたんはなさく',         icon:'🌺',season:'spring',desc:'牡丹の花が咲く頃'},
  // ===== 夏 =====
  {sekki:'立夏',order:1,name:'蛙始鳴',    reading:'かわずはじめてなく',     icon:'🐸',season:'summer',desc:'蛙が鳴き始める頃'},
  {sekki:'立夏',order:2,name:'蚯蚓出',    reading:'みみずいずる',           icon:'🪱',season:'summer',desc:'ミミズが地面に出てくる頃'},
  {sekki:'立夏',order:3,name:'竹笋生',    reading:'たけのこしょうず',       icon:'🎋',season:'summer',desc:'筍が生えてくる頃'},
  {sekki:'小満',order:1,name:'蚕起食桑',  reading:'かいこおきてくわをはむ', icon:'🐛',season:'summer',desc:'蚕が桑を食べ始める頃'},
  {sekki:'小満',order:2,name:'紅花栄',    reading:'べにばなさかう',         icon:'🌼',season:'summer',desc:'紅花が咲き誇る頃'},
  {sekki:'小満',order:3,name:'麦秋至',    reading:'むぎのときいたる',       icon:'🌾',season:'summer',desc:'麦が熟して黄金色になる頃'},
  {sekki:'芒種',order:1,name:'螳螂生',    reading:'かまきりしょうず',       icon:'🦗',season:'summer',desc:'カマキリが孵化する頃'},
  {sekki:'芒種',order:2,name:'腐草為蛍',  reading:'くされたるくさほたるとなる',icon:'✨',season:'summer',desc:'蛍が飛び始める頃'},
  {sekki:'芒種',order:3,name:'梅子黄',    reading:'うめのみきばむ',         icon:'💛',season:'summer',desc:'梅の実が黄色く熟す頃'},
  {sekki:'夏至',order:1,name:'乃東枯',    reading:'なつかれくさかるる',     icon:'🌿',season:'summer',desc:'夏枯草が枯れる頃'},
  {sekki:'夏至',order:2,name:'菖蒲華',    reading:'あやめはなさく',         icon:'🌸',season:'summer',desc:'菖蒲の花が咲く頃'},
  {sekki:'夏至',order:3,name:'半夏生',    reading:'はんげしょうず',         icon:'🌿',season:'summer',desc:'半夏が生える頃'},
  {sekki:'小暑',order:1,name:'温風至',    reading:'あつかぜいたる',         icon:'🌬️',season:'summer',desc:'温かい風が吹いてくる頃'},
  {sekki:'小暑',order:2,name:'蓮始開',    reading:'はすはじめてひらく',     icon:'🪷',season:'summer',desc:'蓮の花が咲き始める頃'},
  {sekki:'小暑',order:3,name:'鷹乃学習',  reading:'たかすなわちわざをならう',icon:'🦅',season:'summer',desc:'鷹の雛が飛ぶ練習をする頃'},
  {sekki:'大暑',order:1,name:'桐始結花',  reading:'きりはじめてはなをむすぶ',icon:'🌺',season:'summer',desc:'桐が花を結ぶ頃'},
  {sekki:'大暑',order:2,name:'土潤溽暑',  reading:'つちうるおうてむしあつし',icon:'🌡️',season:'summer',desc:'土が湿って蒸し暑くなる頃'},
  {sekki:'大暑',order:3,name:'大雨時行',  reading:'たいうときどきふる',     icon:'⛈️',season:'summer',desc:'夕立が激しく降る頃'},
  // ===== 秋 =====
  {sekki:'立秋',order:1,name:'涼風至',    reading:'すずかぜいたる',         icon:'🍃',season:'autumn',desc:'涼しい風が吹いてくる頃'},
  {sekki:'立秋',order:2,name:'寒蝉鳴',    reading:'ひぐらしなく',           icon:'🦗',season:'autumn',desc:'ヒグラシが鳴き始める頃'},
  {sekki:'立秋',order:3,name:'蒙霧升降',  reading:'ふかきりまとう',         icon:'🌫️',season:'autumn',desc:'深い霧が立ち込める頃'},
  {sekki:'処暑',order:1,name:'綿柎開',    reading:'わたのはなしべひらく',   icon:'🌿',season:'autumn',desc:'綿の実が開き始める頃'},
  {sekki:'処暑',order:2,name:'天地始粛',  reading:'てんちはじめてさむし',   icon:'🍂',season:'autumn',desc:'空気が澄んで秋らしくなる頃'},
  {sekki:'処暑',order:3,name:'禾乃登',    reading:'こくものすなわちみのる', icon:'🌾',season:'autumn',desc:'稲穂が実り始める頃'},
  {sekki:'白露',order:1,name:'草露白',    reading:'くさのつゆしろし',       icon:'💧',season:'autumn',desc:'草に白い露が降りる頃'},
  {sekki:'白露',order:2,name:'鶺鴒鳴',    reading:'せきれいなく',           icon:'🐦',season:'autumn',desc:'鶺鴒が鳴き始める頃'},
  {sekki:'白露',order:3,name:'玄鳥去',    reading:'つばめさる',             icon:'🐦',season:'autumn',desc:'燕が南へ帰っていく頃'},
  {sekki:'秋分',order:1,name:'雷乃収声',  reading:'かみなりすなわちこえをおさむ',icon:'🌤️',season:'autumn',desc:'雷が鳴らなくなる頃'},
  {sekki:'秋分',order:2,name:'蟄虫坏戸',  reading:'むしかくれてとをふさぐ', icon:'🐛',season:'autumn',desc:'虫が土の中に隠れる頃'},
  {sekki:'秋分',order:3,name:'水始涸',    reading:'みずはじめてかるる',     icon:'🏞️',season:'autumn',desc:'田の水が干上がる頃'},
  {sekki:'寒露',order:1,name:'鴻雁来',    reading:'こうがんきたる',         icon:'🪶',season:'autumn',desc:'雁が北から渡ってくる頃'},
  {sekki:'寒露',order:2,name:'菊花開',    reading:'きくのはなひらく',       icon:'🌼',season:'autumn',desc:'菊の花が咲く頃'},
  {sekki:'寒露',order:3,name:'蟋蟀在戸',  reading:'きりぎりすとにあり',     icon:'🦗',season:'autumn',desc:'コオロギが戸口で鳴く頃'},
  {sekki:'霜降',order:1,name:'霜始降',    reading:'しもはじめてふる',       icon:'❄️',season:'autumn',desc:'霜が降り始める頃'},
  {sekki:'霜降',order:2,name:'霎時施',    reading:'こさめときどきふる',     icon:'🌧️',season:'autumn',desc:'小雨がときどき降る頃'},
  {sekki:'霜降',order:3,name:'楓蔦黄',    reading:'もみじつたきばむ',       icon:'🍁',season:'autumn',desc:'紅葉や蔦が黄色く色づく頃'},
  // ===== 冬 =====
  {sekki:'立冬',order:1,name:'山茶始開',  reading:'つばきはじめてひらく',   icon:'🌺',season:'winter',desc:'山茶花が咲き始める頃'},
  {sekki:'立冬',order:2,name:'地始凍',    reading:'ちはじめてこおる',       icon:'❄️',season:'winter',desc:'大地が凍り始める頃'},
  {sekki:'立冬',order:3,name:'金盞香',    reading:'きんせんかさく',         icon:'🌼',season:'winter',desc:'水仙の花が咲く頃'},
  {sekki:'小雪',order:1,name:'虹蔵不見',  reading:'にじかくれてみえず',     icon:'🌫️',season:'winter',desc:'虹が見られなくなる頃'},
  {sekki:'小雪',order:2,name:'朔風払葉',  reading:'きたかぜこのはをはらう', icon:'🍂',season:'winter',desc:'北風が葉を散らす頃'},
  {sekki:'小雪',order:3,name:'橘始黄',    reading:'たちばなはじめてきばむ', icon:'🍊',season:'winter',desc:'橘の実が黄色くなる頃'},
  {sekki:'大雪',order:1,name:'閉塞成冬',  reading:'そらさむくふゆとなる',   icon:'❄️',season:'winter',desc:'天地が閉ざされ冬が来る頃'},
  {sekki:'大雪',order:2,name:'熊蟄穴',    reading:'くまあなにこもる',       icon:'🐻',season:'winter',desc:'熊が冬眠に入る頃'},
  {sekki:'大雪',order:3,name:'鱖魚群',    reading:'さけのうおむらがる',     icon:'🐟',season:'winter',desc:'鮭が川を遡る頃'},
  {sekki:'冬至',order:1,name:'乃東生',    reading:'なつかれくさしょうず',   icon:'🌱',season:'winter',desc:'夏枯草が芽を出し始める頃'},
  {sekki:'冬至',order:2,name:'麋角解',    reading:'おおしかのつのおつる',   icon:'🦌',season:'winter',desc:'大鹿の角が抜け落ちる頃'},
  {sekki:'冬至',order:3,name:'雪下出麦',  reading:'ゆきわたりてむぎいずる', icon:'🌾',season:'winter',desc:'雪の下で麦が芽吹く頃'},
  {sekki:'小寒',order:1,name:'芹乃栄',    reading:'せりすなわちさかう',     icon:'🌿',season:'winter',desc:'芹がよく育つ頃'},
  {sekki:'小寒',order:2,name:'水泉動',    reading:'しみずあたたかをふくむ', icon:'💧',season:'winter',desc:'地中で泉が動き始める頃'},
  {sekki:'小寒',order:3,name:'雉始雊',    reading:'きじはじめてなく',       icon:'🐦',season:'winter',desc:'雉が鳴き始める頃'},
  {sekki:'大寒',order:1,name:'款冬華',    reading:'ふきのはなさく',         icon:'🌼',season:'winter',desc:'蕗の薹が花を咲かせる頃'},
  {sekki:'大寒',order:2,name:'水沢腹堅',  reading:'さわみずこおりつめる',   icon:'❄️',season:'winter',desc:'沢の水が厚く凍る頃'},
  {sekki:'大寒',order:3,name:'鶏始乳',    reading:'にわとりはじめてとやにつく',icon:'🐔',season:'winter',desc:'鶏が卵を産み始める頃'},
];

var NIJUSHISEKKI_INTL = {
  '小寒':{zh:'小寒',pinyin:'xiǎohán',romaji:'Shōkan'},
  '大寒':{zh:'大寒',pinyin:'dàhán',romaji:'Daikan'},
  '立春':{zh:'立春',pinyin:'lìchūn',romaji:'Risshun'},
  '雨水':{zh:'雨水',pinyin:'yǔshuǐ',romaji:'Usui'},
  '啓蟄':{zh:'惊蛰',pinyin:'jīngzhé',romaji:'Keichitsu'},
  '春分':{zh:'春分',pinyin:'chūnfēn',romaji:'Shunbun'},
  '清明':{zh:'清明',pinyin:'qīngmíng',romaji:'Seimei'},
  '穀雨':{zh:'谷雨',pinyin:'gǔyǔ',romaji:'Kokuu'},
  '立夏':{zh:'立夏',pinyin:'lìxià',romaji:'Rikka'},
  '小満':{zh:'小满',pinyin:'xiǎomǎn',romaji:'Shōman'},
  '芒種':{zh:'芒种',pinyin:'mángzhòng',romaji:'Bōshu'},
  '夏至':{zh:'夏至',pinyin:'xiàzhì',romaji:'Geshi'},
  '小暑':{zh:'小暑',pinyin:'xiǎoshǔ',romaji:'Shōsho'},
  '大暑':{zh:'大暑',pinyin:'dàshǔ',romaji:'Taisho'},
  '立秋':{zh:'立秋',pinyin:'lìqiū',romaji:'Risshū'},
  '処暑':{zh:'处暑',pinyin:'chǔshǔ',romaji:'Shosho'},
  '白露':{zh:'白露',pinyin:'báilù',romaji:'Hakuro'},
  '秋分':{zh:'秋分',pinyin:'qiūfēn',romaji:'Shūbun'},
  '寒露':{zh:'寒露',pinyin:'hánlù',romaji:'Kanro'},
  '霜降':{zh:'霜降',pinyin:'shuāngjiàng',romaji:'Sōkō'},
  '立冬':{zh:'立冬',pinyin:'lìdōng',romaji:'Rittō'},
  '小雪':{zh:'小雪',pinyin:'xiǎoxuě',romaji:'Shōsetsu'},
  '大雪':{zh:'大雪',pinyin:'dàxuě',romaji:'Taisetsu'},
  '冬至':{zh:'冬至',pinyin:'dōngzhì',romaji:'Tōji'}
};

var SHICHIJUNI_KOU_INTL = [
  {sekki:'立春',order:1,romaji:'Harukaze kōri o toku',zh:'东风解冻',pinyin:'dōng fēng jiě dòng'},
  {sekki:'立春',order:2,romaji:'Uguisu naku',zh:'蛰虫始振',pinyin:'zhé chóng shǐ zhèn'},
  {sekki:'立春',order:3,romaji:'Uo kōri o izuru',zh:'鱼陟负冰',pinyin:'yú zhì fù bīng'},
  {sekki:'雨水',order:1,romaji:'Tsuchi no shō uruoi okoru',zh:'獭祭鱼',pinyin:'tǎ jì yú'},
  {sekki:'雨水',order:2,romaji:'Kasumi hajimete tanabiku',zh:'鸿雁来',pinyin:'hóng yàn lái'},
  {sekki:'雨水',order:3,romaji:'Sōmoku mebae izuru',zh:'草木萌动',pinyin:'cǎo mù méng dòng'},
  {sekki:'啓蟄',order:1,romaji:'Sugomori no mushi to o hiraku',zh:'桃始华',pinyin:'táo shǐ huā'},
  {sekki:'啓蟄',order:2,romaji:'Momo no hana hajimete saku',zh:'仓庚鸣',pinyin:'cāng gēng míng'},
  {sekki:'啓蟄',order:3,romaji:'Namushi chō to naru',zh:'鹰化为鸠',pinyin:'yīng huà wéi jiū'},
  {sekki:'春分',order:1,romaji:'Suzume hajimete sukuu',zh:'玄鸟至',pinyin:'xuán niǎo zhì'},
  {sekki:'春分',order:2,romaji:'Sakura hajimete hiraku',zh:'雷乃发声',pinyin:'léi nǎi fā shēng'},
  {sekki:'春分',order:3,romaji:'Kaminari sunawachi koe o hassu',zh:'始电',pinyin:'shǐ diàn'},
  {sekki:'清明',order:1,romaji:'Tsubame kitaru',zh:'桐始华',pinyin:'tóng shǐ huā'},
  {sekki:'清明',order:2,romaji:'Kōgan kita e kaeru',zh:'田鼠化为鴽',pinyin:'tián shǔ huà wéi rú'},
  {sekki:'清明',order:3,romaji:'Niji hajimete arawaru',zh:'虹始见',pinyin:'hóng shǐ xiàn'},
  {sekki:'穀雨',order:1,romaji:'Ashi hajimete shōzu',zh:'萍始生',pinyin:'píng shǐ shēng'},
  {sekki:'穀雨',order:2,romaji:'Shimo yande nae izuru',zh:'鸣鸠拂其羽',pinyin:'míng jiū fú qí yǔ'},
  {sekki:'穀雨',order:3,romaji:'Botan hana saku',zh:'戴胜降于桑',pinyin:'dài shèng jiàng yú sāng'},
  {sekki:'立夏',order:1,romaji:'Kawazu hajimete naku',zh:'蝼蝈鸣',pinyin:'lóu guō míng'},
  {sekki:'立夏',order:2,romaji:'Mimizu izuru',zh:'蚯蚓出',pinyin:'qiū yǐn chū'},
  {sekki:'立夏',order:3,romaji:'Takenoko shōzu',zh:'王瓜生',pinyin:'wáng guā shēng'},
  {sekki:'小満',order:1,romaji:'Kaiko okite kuwa o hamu',zh:'苦菜秀',pinyin:'kǔ cài xiù'},
  {sekki:'小満',order:2,romaji:'Benibana sakau',zh:'靡草死',pinyin:'mǐ cǎo sǐ'},
  {sekki:'小満',order:3,romaji:'Mugi no toki itaru',zh:'麦秋至',pinyin:'mài qiū zhì'},
  {sekki:'芒種',order:1,romaji:'Kamakiri shōzu',zh:'螳螂生',pinyin:'táng láng shēng'},
  {sekki:'芒種',order:2,romaji:'Kusaretaru kusa hotaru to naru',zh:'䴗始鸣',pinyin:'jú shǐ míng'},
  {sekki:'芒種',order:3,romaji:'Ume no mi kibamu',zh:'反舌无声',pinyin:'fǎn shé wú shēng'},
  {sekki:'夏至',order:1,romaji:'Natsukarekusa karuru',zh:'鹿角解',pinyin:'lù jiǎo jiě'},
  {sekki:'夏至',order:2,romaji:'Ayame hana saku',zh:'蜩始鸣',pinyin:'tiáo shǐ míng'},
  {sekki:'夏至',order:3,romaji:'Hange shōzu',zh:'半夏生',pinyin:'bàn xià shēng'},
  {sekki:'小暑',order:1,romaji:'Atsukaze itaru',zh:'温风至',pinyin:'wēn fēng zhì'},
  {sekki:'小暑',order:2,romaji:'Hasu hajimete hiraku',zh:'蟋蟀居宇',pinyin:'xī shuài jū yǔ'},
  {sekki:'小暑',order:3,romaji:'Taka sunawachi waza o narau',zh:'鹰始鸷',pinyin:'yīng shǐ zhì'},
  {sekki:'大暑',order:1,romaji:'Kiri hajimete hana o musubu',zh:'腐草为萤',pinyin:'fǔ cǎo wéi yíng'},
  {sekki:'大暑',order:2,romaji:'Tsuchi uruoute mushiatsushi',zh:'土润溽暑',pinyin:'tǔ rùn rù shǔ'},
  {sekki:'大暑',order:3,romaji:'Taiu tokidoki furu',zh:'大雨时行',pinyin:'dà yǔ shí xíng'},
  {sekki:'立秋',order:1,romaji:'Suzukaze itaru',zh:'凉风至',pinyin:'liáng fēng zhì'},
  {sekki:'立秋',order:2,romaji:'Higurashi naku',zh:'白露降',pinyin:'bái lù jiàng'},
  {sekki:'立秋',order:3,romaji:'Fukakiri matou',zh:'寒蝉鸣',pinyin:'hán chán míng'},
  {sekki:'処暑',order:1,romaji:'Wata no hanashibe hiraku',zh:'鹰乃祭鸟',pinyin:'yīng nǎi jì niǎo'},
  {sekki:'処暑',order:2,romaji:'Tenchi hajimete samushi',zh:'天地始肃',pinyin:'tiān dì shǐ sù'},
  {sekki:'処暑',order:3,romaji:'Kokumono sunawachi minoru',zh:'禾乃登',pinyin:'hé nǎi dēng'},
  {sekki:'白露',order:1,romaji:'Kusa no tsuyu shiroshi',zh:'鸿雁来',pinyin:'hóng yàn lái'},
  {sekki:'白露',order:2,romaji:'Sekirei naku',zh:'玄鸟归',pinyin:'xuán niǎo guī'},
  {sekki:'白露',order:3,romaji:'Tsubame saru',zh:'群鸟养羞',pinyin:'qún niǎo yǎng xiū'},
  {sekki:'秋分',order:1,romaji:'Kaminari sunawachi koe o osamu',zh:'雷始收声',pinyin:'léi shǐ shōu shēng'},
  {sekki:'秋分',order:2,romaji:'Mushi kakurete to o fusagu',zh:'蛰虫坯户',pinyin:'zhé chóng pī hù'},
  {sekki:'秋分',order:3,romaji:'Mizu hajimete karuru',zh:'水始涸',pinyin:'shuǐ shǐ hé'},
  {sekki:'寒露',order:1,romaji:'Kōgan kitaru',zh:'鸿雁来宾',pinyin:'hóng yàn lái bīn'},
  {sekki:'寒露',order:2,romaji:'Kiku no hana hiraku',zh:'雀入大水为蛤',pinyin:'què rù dà shuǐ wéi gé'},
  {sekki:'寒露',order:3,romaji:'Kirigirisu to ni ari',zh:'菊有黄华',pinyin:'jú yǒu huáng huā'},
  {sekki:'霜降',order:1,romaji:'Shimo hajimete furu',zh:'豺乃祭兽',pinyin:'chái nǎi jì shòu'},
  {sekki:'霜降',order:2,romaji:'Kosame tokidoki furu',zh:'草木黄落',pinyin:'cǎo mù huáng luò'},
  {sekki:'霜降',order:3,romaji:'Momiji tsuta kibamu',zh:'蛰虫咸俯',pinyin:'zhé chóng xián fǔ'},
  {sekki:'立冬',order:1,romaji:'Tsubaki hajimete hiraku',zh:'水始冰',pinyin:'shuǐ shǐ bīng'},
  {sekki:'立冬',order:2,romaji:'Chi hajimete kōru',zh:'地始冻',pinyin:'dì shǐ dòng'},
  {sekki:'立冬',order:3,romaji:'Kinsenka saku',zh:'雉入大水为蜃',pinyin:'zhì rù dà shuǐ wéi shèn'},
  {sekki:'小雪',order:1,romaji:'Niji kakurete miezu',zh:'虹藏不见',pinyin:'hóng cáng bù xiàn'},
  {sekki:'小雪',order:2,romaji:'Kitakaze konoha o harau',zh:'天气上升地气下降',pinyin:'tiān qì shàng shēng dì qì xià jiàng'},
  {sekki:'小雪',order:3,romaji:'Tachibana hajimete kibamu',zh:'闭塞而成冬',pinyin:'bì sè ér chéng dōng'},
  {sekki:'大雪',order:1,romaji:'Sora samuku fuyu to naru',zh:'鹖鴠不鸣',pinyin:'hé dàn bù míng'},
  {sekki:'大雪',order:2,romaji:'Kuma ana ni komoru',zh:'虎始交',pinyin:'hǔ shǐ jiāo'},
  {sekki:'大雪',order:3,romaji:'Sake no uo muragaru',zh:'荔挺出',pinyin:'lì tǐng chū'},
  {sekki:'冬至',order:1,romaji:'Natsukarekusa shōzu',zh:'蚯蚓结',pinyin:'qiū yǐn jié'},
  {sekki:'冬至',order:2,romaji:'Ōshika no tsuno otsuru',zh:'麋角解',pinyin:'mí jiǎo jiě'},
  {sekki:'冬至',order:3,romaji:'Yuki watarite mugi izuru',zh:'水泉动',pinyin:'shuǐ quán dòng'},
  {sekki:'小寒',order:1,romaji:'Seri sunawachi sakau',zh:'雁北乡',pinyin:'yàn běi xiàng'},
  {sekki:'小寒',order:2,romaji:'Shimizu atataka o fukumu',zh:'鹊始巢',pinyin:'què shǐ cháo'},
  {sekki:'小寒',order:3,romaji:'Kiji hajimete naku',zh:'雉始雊',pinyin:'zhì shǐ gòu'},
  {sekki:'大寒',order:1,romaji:'Fuki no hana saku',zh:'鸡始乳',pinyin:'jī shǐ rǔ'},
  {sekki:'大寒',order:2,romaji:'Sawamizu kōri tsumeru',zh:'征鸟厉疾',pinyin:'zhēng niǎo lì jí'},
  {sekki:'大寒',order:3,romaji:'Niwatori hajimete toya ni tsuku',zh:'水泽腹坚',pinyin:'shuǐ zé fù jiān'}
];

var _VSOP_L = [[[175347046.0,0,0],[3341656.0,4.6692568,6283.07585],[34894.0,4.6261,12566.1517],[3497.0,2.7441,5753.3849],[3418.0,2.8289,3.5231],[3136.0,3.6277,77713.7715],[2676.0,4.4181,7860.4194],[2343.0,6.1352,3930.2097],[1324.0,0.7425,11506.7698],[1273.0,2.0371,529.691],[1199.0,1.1096,1577.3435],[990,5.233,5884.927],[902,2.045,26.298],[857,3.508,398.149],[780,1.179,5223.694],[753,2.533,5507.553],[505,4.583,18849.228],[492,4.205,775.523],[357,2.92,0.067],[317,5.849,11790.629],[284,1.899,796.298],[271,0.315,10977.079],[243,0.345,5486.778],[206,4.806,2544.314],[205,1.869,5573.143],[202,2.458,6069.777],[156,0.833,213.299],[132,3.411,2942.463],[126,1.083,20.775],[115,0.645,0.98],[103,0.636,4694.003],[102,0.976,15720.839],[102,4.267,7.114],[99,6.21,2146.17],[98,0.68,155.42],[86,5.98,161000.69],[85,1.3,6275.96],[85,3.67,71430.7],[80,1.81,17260.15],[79,3.04,12036.46],[75,1.76,5088.63],[74,3.5,3154.69],[74,4.68,801.82],[70,0.83,9437.76],[62,3.98,8827.39],[61,1.82,7084.9],[57,2.78,6286.6],[56,4.39,14143.5],[56,3.47,6279.55],[52,0.19,12139.55],[52,1.33,1748.02],[51,0.28,5856.48],[49,0.49,1194.45],[41,5.37,8429.24],[41,2.4,19651.05],[39,6.17,10447.39],[37,6.04,10213.29],[37,2.57,1059.38],[36,1.71,2352.87],[36,1.78,6812.77],[33,0.59,17789.85],[30,0.44,83996.85],[30,2.74,1349.87],[25,3.16,4690.48]],[[628331966747.0,0,0],[206059.0,2.678235,6283.07585],[4303.0,2.6351,12566.1517],[425.0,1.59,3.523],[119.0,5.796,26.298],[109.0,2.966,1577.344],[93,2.59,18849.23],[72,1.14,529.69],[68,1.87,398.15],[67,4.41,5507.55],[59,2.89,5223.69],[56,2.17,155.42],[45,0.4,796.3],[36,0.47,775.52],[29,2.65,7.11],[21,5.34,0.98],[19,1.85,5486.78],[19,4.97,213.3],[17,2.99,6275.96],[16,0.03,2544.31],[16,1.43,2146.17],[15,1.21,10977.08],[12,2.83,1748.02],[12,3.26,5088.63],[12,5.27,1194.45],[12,2.08,4694],[11,0.77,553.57],[10,1.3,6286.6],[10,4.24,1349.87],[9,2.7,242.73],[9,5.64,951.72],[8,5.3,2352.87],[6,2.65,9437.76],[6,4.67,4690.48]],[[52919.0,0,0],[8720.0,1.0721,6283.0758],[309.0,0.867,12566.152],[27,0.05,3.52],[16,5.19,26.3],[16,3.68,155.42],[10,0.76,18849.23],[9,2.06,77713.77],[7,0.83,775.52],[5,4.66,1577.34],[4,1.03,7.11],[4,3.44,5573.14],[3,5.14,796.3],[3,6.05,5507.55],[3,1.19,242.73],[3,6.12,529.69],[3,0.31,398.15],[3,2.28,553.57],[2,4.38,5223.69],[2,3.75,0.98]],[[289.0,5.844,6283.076],[35,0,0],[17,5.49,12566.15],[3,5.2,155.42],[1,4.72,3.52],[1,5.3,18849.23],[1,5.97,242.73]],[[114.0,3.142,0],[8,4.13,6283.08],[1,3.84,12566.15]],[[1,3.14,0]]];

var _VSOP_R = [[[100013989.0,0,0],[1670700.0,3.0984635,6283.07585],[13956.0,3.05525,12566.1517],[3084.0,5.1985,77713.7715],[1628.0,1.1739,5753.3849],[1576.0,2.8469,7860.4194],[925.0,5.453,11506.77],[542.0,4.564,3930.21],[472.0,3.661,5884.927],[346.0,0.964,5507.553],[329.0,5.9,5223.694],[307.0,0.299,5573.143],[243.0,4.273,11790.629],[212.0,5.847,1577.344],[186.0,5.022,10977.079],[175.0,3.012,18849.228],[110.0,5.055,5486.778],[98,0.89,6069.78],[86,5.69,15720.84],[86,1.27,161000.69],[65,0.27,17260.15],[63,0.92,529.69],[57,2.01,83996.85],[56,5.24,71430.7],[49,3.25,2544.31],[47,2.58,775.52],[45,5.54,9437.76],[43,6.01,6275.96],[39,5.36,4694],[38,2.39,8827.39],[37,0.83,19651.05],[37,4.9,12139.55],[36,1.67,12036.46],[35,1.84,2942.46],[33,0.24,7084.9],[32,0.18,5088.63],[32,1.78,398.15],[28,1.21,6286.6],[28,1.9,6279.55],[26,4.59,10447.39]],[[103019.0,1.10749,6283.07585],[1721.0,1.0644,12566.1517],[702.0,3.142,0],[32,1.02,18849.23],[31,2.84,5507.55],[25,1.32,5223.69],[18,1.42,1577.34],[10,5.91,10977.08],[9,1.42,6275.96],[9,0.27,5486.78]],[[4359.0,5.7846,6283.0758],[124.0,5.579,12566.152],[12,3.14,0],[9,3.63,77713.77],[6,1.87,5573.14],[3,5.47,18849.23]],[[145.0,4.273,6283.076],[7,3.92,12566.15]],[[4,2.56,6283.08]]];

var _NUT_Y = [[0,0,0,0,1],[-2,0,0,2,2],[0,0,0,2,2],[0,0,0,0,2],[0,1,0,0,0],[0,0,1,0,0],[-2,1,0,2,2],[0,0,0,2,1],[0,0,1,2,2],[-2,-1,0,2,2],[-2,0,1,0,0],[-2,0,0,2,1],[0,0,-1,2,2],[2,0,0,0,0],[0,0,1,0,1],[2,0,-1,2,2],[0,0,-1,0,1],[0,0,1,2,1],[-2,0,2,0,0],[0,0,-2,2,1],[2,0,0,2,2],[0,0,2,2,2],[0,0,2,0,0],[-2,0,1,2,2],[0,0,0,2,0],[-2,0,0,2,0],[0,0,-1,2,1],[0,2,0,0,0],[2,0,-1,0,1],[-2,2,0,2,2],[0,1,0,0,1],[-2,0,1,0,1],[0,-1,0,0,1],[0,0,2,-2,0],[2,0,-1,2,1],[2,0,1,2,2],[0,1,0,2,2],[-2,1,1,0,0],[0,-1,0,2,2],[2,0,0,2,1],[2,0,1,0,0],[-2,0,2,2,2],[-2,0,1,2,1],[2,0,-2,0,1],[2,0,0,0,1],[0,-1,1,0,0],[-2,-1,0,2,1],[-2,0,0,0,1],[0,0,2,2,1],[-2,0,2,0,1],[-2,1,0,2,1],[0,0,1,-2,0],[-1,0,1,0,0],[-2,1,0,0,0],[1,0,0,0,0],[0,0,1,2,0],[0,0,-2,2,2],[-1,-1,1,0,0],[0,1,1,0,0],[0,-1,1,2,2],[2,-1,-1,2,2],[0,0,3,2,2],[2,-1,0,2,2]];

var _NUT_AB = [[-171996,-174.2],[-13187,-1.6],[-2274,-0.2],[2062,0.2],[1426,-3.4],[712,0.1],[-517,1.2],[-386,-0.4],[-301,0],[217,-0.5],[-158,0],[129,0.1],[123,0],[63,0],[63,0.1],[-59,0],[-58,-0.1],[-51,0],[48,0],[46,0],[-38,0],[-31,0],[29,0],[29,0],[26,0],[-22,0],[21,0],[17,-0.1],[16,0],[-16,0.1],[-15,0],[-13,0],[-12,0],[11,0],[-10,0],[-8,0],[7,0],[-7,0],[-7,0],[-7,0],[6,0],[6,0],[6,0],[-6,0],[-6,0],[5,0],[-5,0],[-5,0],[-5,0],[4,0],[4,0],[4,0],[-4,0],[-4,0],[-4,0],[3,0],[-3,0],[-3,0],[-3,0],[-3,0],[-3,0],[-3,0],[-3,0]];

function calcSolarLongitudeForShichijuniKou(jd) {
  var year = 2000 + (jd - 2451545.0) / 365.25;
  var jde = jd + ((typeof _deltaTSeconds === 'function') ? _deltaTSeconds(year) : 69) / 86400;
  var jce = (jde - 2451545.0) / 36525.0, jme = jce / 10;
  var series = function(S) {
    var total = 0, tp = 1;
    for (var i = 0; i < S.length; i++) {
      var s = 0, t = S[i];
      for (var k = 0; k < t.length; k++) s += t[k][0] * Math.cos(t[k][1] + t[k][2] * jme);
      total += s * tp; tp *= jme;
    }
    return total / 1e8;
  };
  var rad = Math.PI / 180;
  var Lh = series(_VSOP_L) / rad;                 // 地球の日心黄経（度）
  var Rr = series(_VSOP_R);                       // 太陽までの距離（天文単位）
  var theta = ((Lh + 180) % 360 + 360) % 360;     // 地球から見た太陽の黄経
  // 章動（地軸の揺れ）の黄経成分
  var X = [
    297.85036 + 445267.111480 * jce - 0.0019142 * jce * jce + jce * jce * jce / 189474,
    357.52772 + 35999.050340 * jce - 0.0001603 * jce * jce - jce * jce * jce / 300000,
    134.96298 + 477198.867398 * jce + 0.0086972 * jce * jce + jce * jce * jce / 56250,
    93.27191 + 483202.017538 * jce - 0.0036825 * jce * jce + jce * jce * jce / 327270,
    125.04452 - 1934.136261 * jce + 0.0020708 * jce * jce + jce * jce * jce / 450000
  ];
  var dpsi = 0;
  for (var n = 0; n < _NUT_Y.length; n++) {
    var y = _NUT_Y[n], arg = X[0] * y[0] + X[1] * y[1] + X[2] * y[2] + X[3] * y[3] + X[4] * y[4];
    dpsi += (_NUT_AB[n][0] + _NUT_AB[n][1] * jce) * Math.sin(arg * rad);
  }
  dpsi /= 36000000;                               // 0.0001秒角 → 度
  var aberr = -20.4898 / (3600 * Rr);             // 光行差（度）
  var lon = (theta + dpsi + aberr) % 360;
  return lon < 0 ? lon + 360 : lon;
}

var _sekkiJdCache = {};

function calcNijushiSekkiJulianDate(year, targetLon) {
  // targetLonの太陽黄経になる日のユリウス日を計算
  // v0.47.53: 精密な式は重いので、同じ年・同じ角度の答えは覚えて使い回す。
  // 答えは入力だけで決まる（今日の日付などに左右されない）ので、覚えても結果は変わらない。
  var _ck = year + ':' + targetLon;
  if (_sekkiJdCache.hasOwnProperty(_ck)) return _sekkiJdCache[_ck];
  if (typeof convertDateToJulianDateForKou !== 'function') return 0;
  var approxDoy = Math.round(targetLon / 360 * 365.25);
  var jd = convertDateToJulianDateForKou(year, 1, 1, 12) + approxDoy;
  for (var i = 0; i < 50; i++) {
    var lon = calcSolarLongitudeForShichijuniKou(jd);
    var diff = targetLon - lon;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    if (Math.abs(diff) < 0.00001) break;
    jd += diff / 360 * 365.25;
  }
  _sekkiJdCache[_ck] = jd;
  return jd;
}

function convertDateToJulianDateForKou(year, month, day, hour) {
  hour = hour || 12;
  if (month <= 2) { year--; month += 12; }
  var A = Math.floor(year / 100);
  var B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + hour / 24 + B - 1524.5;
}

function getCurrentShichijuniKou(dateObj) {
  // 今日がどの七十二候かを返す
  if (!dateObj) dateObj = new Date();
  var year = dateObj.getFullYear();
  // v0.45.643〜: 暦の慣習通り「節気となる日のJST 0時から新節気」と判定する
  //   経緯：
  //     v0.45.642（前回）でhour=3に変更したが、立夏例（5/5 19:48 JST切替）で
  //     todayJD(JST正午=UT3時)が立夏JD(UT10:48)より早く、5/5を穀雨と誤判定。
  //     5/15時点で立夏10日目（正解11日目）、候も次候(正解=末候)とずれた。
  //   真因：節気の切替時刻がJST 0:00-24:00 のどこにあっても、暦の慣習では
  //     「その日全体が新節気」として扱うべき。JD直接比較ではこの慣習を実装できない。
  //   修正：todayJDをJST 12時(UT 3時)とし、節気JDの方をJST 0時に正規化する。
  //     これにより、5/5 19:48 JST切替 → 5/5 0時から立夏扱い → 5/15 = 11日目に。
  // 補助関数：JST 0時に正規化（節気JDをJSTの「その日0時のJD」に丸める）
  function _normalizeToJST0(jd) {
    // jd を JST に変換し、JST 0時のJDを返す
    // JST 0時 = UT 前日 15:00 → JD-0.5-9/24
    var jdJST = jd + 9/24;
    var dayInt = Math.floor(jdJST + 0.5);  // JST 正午丸めの整数値
    return dayInt - 0.5 - 9/24;  // JST 0時のJD
  }
  // todayJD は JST 12時 のJDを使う（JST 0時以降は確実に当日扱いになる位置）
  var todayJD = convertDateToJulianDateForKou(year, dateObj.getMonth() + 1, dateObj.getDate(), 3);

  // 今年・前後年の全節気JDを計算（JST 0時に正規化）
  var sekkiDates = [];
  [-1, 0, 1].forEach(function(dy) {
    var y = year + dy;
    NIJUSHISEKKI_ORDER.forEach(function(name) {
      var rawJD = calcNijushiSekkiJulianDate(y, NIJUSHISEKKI_SOLAR_LONGITUDE[name]);
      sekkiDates.push({ name: name, jd: _normalizeToJST0(rawJD) });
    });
  });
  sekkiDates.sort(function(a, b) { return a.jd - b.jd; });

  // 今日が含まれる節気区間を特定
  var curSekki = null, nextSekki = null;
  for (var i = 0; i < sekkiDates.length - 1; i++) {
    if (todayJD >= sekkiDates[i].jd && todayJD < sekkiDates[i + 1].jd) {
      curSekki = sekkiDates[i];
      nextSekki = sekkiDates[i + 1];
      break;
    }
  }
  if (!curSekki) return null;

  // 節気内の経過日数と候番号
  // v0.45.643〜: 暦の伝統に合わせて「初候5日・次候5日・末候残り」で分割。
  //   旧式：sekkiLen/3 の3等分（5.33日刻み）→ 5/15が次候判定になる誤り
  //   新式：整数日数で初候=0-4日目、次候=5-9日目、末候=10日目以降
  //         立夏16日間 → 5/5-5/9(初候5日)・5/10-5/14(次候5日)・5/15-5/20(末候6日) ✅
  var sekkiLen = nextSekki.jd - curSekki.jd;
  var sekkiTotalDays_calc = Math.round(sekkiLen);
  // dayInSekki_int: その節気の何日目か（0始まり）
  var dayInSekki_int = Math.floor(todayJD - curSekki.jd);
  // 候番号：初候=0-4, 次候=5-9, 末候=10以降
  var kouOrder;
  if (dayInSekki_int < 5) kouOrder = 1;
  else if (dayInSekki_int < 10) kouOrder = 2;
  else kouOrder = 3;
  // 各候の開始・終了JD（JST 0時基準）
  var kouStartJD = curSekki.jd + (kouOrder - 1) * 5;
  var kouEndJD = kouOrder < 3 ? curSekki.jd + kouOrder * 5 : nextSekki.jd;
  var dayInKou = dayInSekki_int - (kouOrder - 1) * 5 + 1;
  var totalDays = Math.round(kouEndJD - kouStartJD);

  // 候データ取得
  var kouDef = null;
  for (var j = 0; j < SHICHIJUNI_KOU.length; j++) {
    if (SHICHIJUNI_KOU[j].sekki === curSekki.name && SHICHIJUNI_KOU[j].order === kouOrder) {
      kouDef = SHICHIJUNI_KOU[j]; break;
    }
  }
  if (!kouDef) return null;

  // 節気の日付範囲（JD→JST日付文字列）
  function _jdToMD(jd) {
    var jdJST = jd + 9/24;
    var z = Math.floor(jdJST + 0.5);
    var A = z >= 2299161 ? (function(){ var a=Math.floor((z-1867216.25)/36524.25); return z+1+a-Math.floor(a/4); })() : z;
    var B=A+1524, C=Math.floor((B-122.1)/365.25), D=Math.floor(365.25*C), E=Math.floor((B-D)/30.6001);
    var d=B-D-Math.floor(30.6001*E), m=E<14?E-1:E-13;
    return String(m).padStart(2,'0') + '/' + String(d).padStart(2,'0');
  }
  var sekkiStartStr = _jdToMD(curSekki.jd);
  var sekkiEndStr   = _jdToMD(nextSekki.jd - 1);
  var kouStartStr   = _jdToMD(kouStartJD);
  var kouEndStr     = _jdToMD(kouEndJD - 1);
  var dayInSekki    = Math.floor(todayJD - curSekki.jd) + 1;
  var sekkiTotalDays= Math.round(nextSekki.jd - curSekki.jd);

  return {
    id: curSekki.name + '_' + kouOrder,
    sekkiName: curSekki.name,
    kouOrder: kouOrder,
    name: kouDef.name,
    reading: kouDef.reading,
    icon: kouDef.icon,
    season: kouDef.season,
    desc: kouDef.desc,
    dayInKou: dayInKou,
    totalDays: totalDays,
    sekkiStart: sekkiStartStr,
    sekkiEnd: sekkiEndStr,
    sekkiDay: dayInSekki,
    sekkiTotalDays: sekkiTotalDays,
    kouStart: kouStartStr,
    kouEnd: kouEndStr
  };
}

function _rkNewMoonJD(k) {
  var T = k / 1236.85;
  var jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.000000150 * T * T * T;
  var E = 1 - 0.002516 * T - 0.0000074 * T * T;
  var rad = Math.PI / 180;
  var M  = (2.5534 + 29.10535670 * k - 0.0000014 * T * T) * rad;
  var Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T * T) * rad;
  var F  = (160.7108 + 390.67050284 * k - 0.0016118 * T * T) * rad;
  var O  = (124.7746 - 1.56375588 * k + 0.0020672 * T * T) * rad;
  var c = -0.40720 * Math.sin(Mp) + 0.17241 * E * Math.sin(M) + 0.01608 * Math.sin(2 * Mp)
    + 0.01039 * Math.sin(2 * F) + 0.00739 * E * Math.sin(Mp - M) - 0.00514 * E * Math.sin(Mp + M)
    + 0.00208 * E * E * Math.sin(2 * M) - 0.00111 * Math.sin(Mp - 2 * F) - 0.00057 * Math.sin(Mp + 2 * F)
    + 0.00056 * E * Math.sin(2 * Mp + M) - 0.00042 * Math.sin(3 * Mp) + 0.00042 * E * Math.sin(M + 2 * F)
    + 0.00038 * E * Math.sin(M - 2 * F) - 0.00024 * E * Math.sin(2 * Mp - M) - 0.00017 * Math.sin(O)
    - 0.00007 * Math.sin(Mp + 2 * M);
  return jde + c;
}

function _rkToJD(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  var a = Math.floor(y / 100), b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5;
}

function _rkSunLon(jd) {
  var T = (jd - 2451545.0) / 36525;
  var L = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  var M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * Math.PI / 180;
  var C = (1.914602 - 0.004817 * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M)
        + 0.000289 * Math.sin(3 * M);
  return ((L + C) % 360 + 360) % 360;
}

function _koyomiDeltaTDays(y) {
  var t = y - 2000;   // NASA の近似式（2005〜2050年）。範囲外も大きくは外れない
  return (62.92 + 0.32217 * t + 0.005589 * t * t) / 86400;
}

function _koyomiSunApparentLon(jdUT) {
  var jd = jdUT + _koyomiDeltaTDays(2000 + (jdUT - 2451545.0) / 365.25);
  var T = (jd - 2451545.0) / 36525;
  var om = (125.04 - 1934.136 * T) * Math.PI / 180;
  return (((_rkSunLon(jd) - 0.00569 - 0.00478 * Math.sin(om)) % 360) + 360) % 360;
}

function _koyomiDayNum(y, m, d) { return Math.floor(_rkToJD(y, m, d) + 0.5); }

function _koyomiNewMoonDay(k, tz) {
  var jdUT = _rkNewMoonJD(k) - _koyomiDeltaTDays(2000 + k / 12.3685);
  return Math.floor(jdUT + tz / 24 + 0.5);
}

function _koyomiSunLonAtDayStart(dayNum, tz) { return _koyomiSunApparentLon(dayNum - 0.5 - tz / 24); }

function _koyomiWinterSolsticeDay(y, tz) {
  var jd = _rkToJD(y, 12, 21);
  for (var i = 0; i < 8; i++) {
    var diff = ((270 - _koyomiSunApparentLon(jd) + 540) % 360) - 180;
    jd += diff / 0.98564736;
  }
  return Math.floor(jd + tz / 24 + 0.5);
}

function _koyomiMonth11K(y, tz) {
  var ws = _koyomiWinterSolsticeDay(y, tz);
  var k = Math.round((_rkToJD(y, 12, 21) - 2451550.09766) / 29.530588861);
  while (_koyomiNewMoonDay(k, tz) > ws) k--;
  while (_koyomiNewMoonDay(k + 1, tz) <= ws) k++;
  return k;
}

var _koyomiLunarCache = {};

function koyomiLunarDate(dateOrStr, tz) {
  try {
    tz = (typeof tz === 'number') ? tz : 9;
    var dt = dateOrStr instanceof Date ? dateOrStr : new Date(String(dateOrStr || '').replace(/-/g, '/'));
    if (isNaN(dt.getTime())) return null;
    var y = dt.getFullYear(), m = dt.getMonth() + 1, d = dt.getDate();
    var key = tz + ':' + y + '-' + m + '-' + d;
    if (_koyomiLunarCache[key]) return _koyomiLunarCache[key];
    var D = _koyomiDayNum(y, m, d);
    var kA = _koyomiMonth11K(y - 1, tz), kB = _koyomiMonth11K(y, tz);
    if (D >= _koyomiNewMoonDay(kB, tz)) { kA = kB; kB = _koyomiMonth11K(y + 1, tz); }
    // 閏月：11月から次の11月までに月が13回あるとき、最初の「中気を含まない月」
    var leapK = -1;
    if (kB - kA === 13) {
      for (var j = kA + 1; j < kB; j++) {
        var a = Math.floor(_koyomiSunLonAtDayStart(_koyomiNewMoonDay(j, tz), tz) / 30);
        var b = Math.floor(_koyomiSunLonAtDayStart(_koyomiNewMoonDay(j + 1, tz), tz) / 30);
        if (a === b) { leapK = j; break; }
      }
    }
    // 11月から次の11月の前まで、月を順に並べる（閏月は前の月と同じ番号で、閏の印）
    var months = [], mo = 11;
    for (var kk = kA; kk < kB; kk++) {
      if (kk === kA) { months.push({ k: kk, month: 11, leap: false }); continue; }
      if (kk === leapK) months.push({ k: kk, month: mo, leap: true });
      else { mo = mo % 12 + 1; months.push({ k: kk, month: mo, leap: false }); }
    }
    var cur = months[0], first = null;
    months.forEach(function(e) {
      if (_koyomiNewMoonDay(e.k, tz) <= D) cur = e;
      if (!first && e.month === 1 && !e.leap) first = e;
    });
    var day = D - _koyomiNewMoonDay(cur.k, tz) + 1;
    var month = cur.month, leap = cur.leap;
    // 旧暦の年：1月が始まった日の西暦の年。11月・12月で、まだ1月が来ていなければ前の年
    var firstDay = first ? _koyomiNewMoonDay(first.k, tz) : null;
    var firstYear = firstDay != null ? new Date((firstDay - 2440587.5) * 86400000 + 43200000).getUTCFullYear() : y;
    var lunarYear = (first && cur.k >= first.k) ? firstYear : firstYear - 1;
    var r = { year: lunarYear, month: month, day: day, leap: leap };
    if (Object.keys(_koyomiLunarCache).length > 3000) _koyomiLunarCache = {};   // 長く開いていても大きくなりすぎないように
    _koyomiLunarCache[key] = r;
    return r;
  } catch (e) { return null; }
}

var _TOKYO_GEO = { lat: 35.6581, lng: 139.7414 };

function _moonGeoPosition(jd) {
  var rad = Math.PI / 180;
  var T = (jd - 2451545.0) / 36525;
  var Lp = 218.3164477 + 481267.88123421 * T;   // 月の平均黄経
  var D  = (297.8501921 + 445267.1114034 * T) * rad;   // 月と太陽の離れ
  var M  = (357.5291092 + 35999.0502909 * T) * rad;    // 太陽の平均近点角
  var Mp = (134.9633964 + 477198.8675055 * T) * rad;   // 月の平均近点角
  var F  = (93.2720950 + 483202.0175233 * T) * rad;    // 月の昇交点からの離れ
  var lon = Lp + 6.288774 * Math.sin(Mp) + 1.274027 * Math.sin(2 * D - Mp) + 0.658314 * Math.sin(2 * D) + 0.213618 * Math.sin(2 * Mp)
    - 0.185116 * Math.sin(M) - 0.114332 * Math.sin(2 * F) + 0.058793 * Math.sin(2 * D - 2 * Mp) + 0.057066 * Math.sin(2 * D - M - Mp)
    + 0.053322 * Math.sin(2 * D + Mp) + 0.045758 * Math.sin(2 * D - M);
  var lat = 5.128122 * Math.sin(F) + 0.280602 * Math.sin(Mp + F) + 0.277693 * Math.sin(Mp - F) + 0.173237 * Math.sin(2 * D - F)
    + 0.055413 * Math.sin(2 * D - F + Mp) + 0.046271 * Math.sin(2 * D - F - Mp);
  var distKm = 385000.56 - 20905.355 * Math.cos(Mp) - 3699.111 * Math.cos(2 * D - Mp) - 2955.968 * Math.cos(2 * D) - 569.925 * Math.cos(2 * Mp);
  return { lon: lon, lat: lat, parallax: Math.asin(6378.14 / distKm) };   // parallax はラジアン（地上から見たずれの大きさ）
}

function _calcMoonTiltDeg(date, geo) {
      var rad = Math.PI / 180, deg = 180 / Math.PI;
      var g = (geo && typeof geo.lat === 'number') ? geo : _TOKYO_GEO;
      var d = (date instanceof Date) ? date : new Date();
      // ユリウス日（UTC基準）
      var jd = d.getTime() / 86400000 + 2440587.5;
      var T = (jd - 2451545.0) / 36525;

      // 太陽の黄経（低精度）
      var L0 = 280.46646 + 36000.76983 * T;
      var M  = 357.52911 + 35999.05029 * T;
      var C  = (1.914602 - 0.004817 * T) * Math.sin(M * rad) + 0.019993 * Math.sin(2 * M * rad);
      var sunLon = (L0 + C) % 360;

      // 月の黄経・黄緯（v0.58.13: 補正の項を足した共通の道具から）
      var _mp = _moonGeoPosition(jd);
      var moonLon = _mp.lon, moonLat = _mp.lat;

      var eps = 23.439 - 0.0000004 * (jd - 2451545.0);   // 地軸の傾き

      // 黄道座標 → 赤道座標
      function toEquatorial(lon, lat) {
        var l = lon * rad, b = lat * rad, e = eps * rad;
        var ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
        var dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
        return { ra: ra, dec: dec };
      }
      var S = toEquatorial(sunLon, 0);
      var Mo = toEquatorial(moonLon, moonLat);

      // グリニッジ恒星時 → その土地の恒星時 → 月の時角
      // 時角は -180〜180 に収める。収めないと視差角が大きく狂う
      // （373度のような値のまま計算し、上弦の向きが100度近くずれていた）。
      var gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0);
      var lstDeg = ((gmst + g.lng) % 360 + 360) % 360;
      var Hdeg = ((lstDeg - Mo.ra * deg + 540) % 360) - 180;
      var H = Hdeg * rad;
      // v0.58.13: 地上から見たずれ（視差）。月は近いので、地球の中心から見た位置と、地上から見た位置が最大で約1度ずれる（ミーウス第40章）
      (function() {
        var phi = g.lat * rad, sp = Math.sin(_mp.parallax);
        var den = Math.cos(Mo.dec) - Math.cos(phi) * sp * Math.cos(H);
        var dA = Math.atan2(-Math.cos(phi) * sp * Math.sin(H), den);
        var decT = Math.atan2((Math.sin(Mo.dec) - Math.sin(phi) * sp) * Math.cos(dA), den);
        Mo = { ra: Mo.ra + dA, dec: decT };
        H = H - dA;
      })();

      // ① 太陽の向き（月から見て、天の北極を0度として東回りに測る角度）
      // 分子は「太陽の赤経が月よりどれだけ東にあるか」。
      // ra の引き算の向きを逆にすると、明るい側が左右反対になる。
      // 上弦の夕方（南の空・右が光る）で 0度付近になることを確かめてある。
      var chi = Math.atan2(
        Math.cos(S.dec) * Math.sin(Mo.ra - S.ra),
        Math.sin(S.dec) * Math.cos(Mo.dec) - Math.cos(S.dec) * Math.sin(Mo.dec) * Math.cos(Mo.ra - S.ra)
      );
      // ② 天の北極が、地平線に対してどれだけ傾いているか（視差角）
      var q = Math.atan2(
        Math.sin(H),
        Math.tan(g.lat * rad) * Math.cos(Mo.dec) - Math.sin(Mo.dec) * Math.cos(H)
      );
      // ③ 地平線から測った「明るい側の向き」
      // chi と q は測る向きが逆なので、引くのではなく足す。
      // 引く形にしていたときは、上弦の夕方が70度ずれていた。
      var tilt = (chi + q) * deg;
      // 0度＝右が光る、90度＝上、-90度＝下。-180〜180 に収める
      var out = 90 - tilt;
      while (out > 180) out -= 360;
      while (out < -180) out += 360;
      return out;
    }

function _moonSunAltDeg(date, geo) {
      var rad = Math.PI / 180, deg = 180 / Math.PI;
      var g = (geo && typeof geo.lat === 'number') ? geo : _TOKYO_GEO;
      var jd = date.getTime() / 86400000 + 2440587.5;
      var T = (jd - 2451545.0) / 36525;
      var L0 = 280.46646 + 36000.76983 * T, M = 357.52911 + 35999.05029 * T;
      var C = (1.914602 - 0.004817 * T) * Math.sin(M * rad) + 0.019993 * Math.sin(2 * M * rad);
      var sunLon = L0 + C;
      var _mp = _moonGeoPosition(jd);   // v0.58.13: 補正の項を足した共通の道具から
      var moonLon = _mp.lon, moonLat = _mp.lat;
      var e = 23.439 * rad, p = g.lat * rad;
      var gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0);
      var lst = (((gmst + g.lng) % 360) + 360) % 360 * rad;
      function alt(lon, lat) {
        var l = lon * rad, b = lat * rad;
        var ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
        var dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
        var H = lst - ra;
        return Math.asin(Math.sin(dec) * Math.sin(p) + Math.cos(dec) * Math.cos(H) * Math.cos(p)) * deg;
      }
      var mAlt = alt(moonLon, moonLat);
      mAlt -= (_mp.parallax * deg) * Math.cos(mAlt * rad);   // v0.58.13: 地上から見ると、月は少し低く見える（視差）
      return { moon: mAlt, sun: alt(sunLon, 0) };
    }

function _moonViewTime(date, geo, dayStartMs) {
      var base = (typeof dayStartMs === 'number' && isFinite(dayStartMs)) ? new Date(dayStartMs)
        : new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0);
      var best = null, bestAlt = -99;
      for (var m = 16 * 60; m <= 32 * 60; m += 15) {     // その日16時〜翌朝8時
        var t = new Date(base.getTime() + m * 60000);
        var a = _moonSunAltDeg(t, geo);
        if (a.sun <= -6 && a.moon >= 5 && a.moon > bestAlt) { bestAlt = a.moon; best = t; }
      }
      if (best) return best;
      for (var m2 = 0; m2 < 24 * 60; m2 += 15) {          // 夜に出ないときは、その日の昼
        var t2 = new Date(base.getTime() + m2 * 60000);
        var a2 = _moonSunAltDeg(t2, geo);
        if (a2.moon > bestAlt) { bestAlt = a2.moon; best = t2; }
      }
      return best || new Date(base.getTime() + 12 * 3600000);
    }

function _naojGetNearestNewMoon(ts) {
  // v0.63.8: 表ではなく計算で、ts より前の、いちばん近い新月の時刻（ミリ秒）を返す。期限なし
  var jd = ts / 86400000 + 2440587.5;
  var k = Math.floor((jd - 2451550.09766) / 29.530588861) + 1;
  for (var i = 0; i < 4; i++, k--) {
    var ut = _rkNewMoonJD(k) - _koyomiDeltaTDays(2000 + k / 12.3685);
    if (ut <= jd) return Math.round((ut - 2440587.5) * 86400000);
  }
  return null;
}

function calcMoonAgeNAOJ(date) {
  // v0.63.8: 新月を計算で出して数える（前は表で、2027年12月で切れ、そのあとは平均の周期で数える予備の計算だった）。
  // 今この瞬間の月齢（リアルタイム）。正午の月齢がほしい所は、呼ぶ側で正午の時刻を渡す
  if (!date) date = new Date();
  var ts = date.getTime();
  var nm = _naojGetNearestNewMoon(ts);
  if (nm === null) return null;
  return Math.round((ts - nm) / 86400000 * 10) / 10;
}

var KOYOMI_MOON_DAY_NAMES = [null,
  ['新月', 'しんげつ', [['朔', 'さく']], '月が太陽と同じ方向にあって、見えない月'],
  ['二日月', 'ふつかづき', [['既朔', 'きさく']], {near: 3}],
  ['三日月', 'みかづき', [['眉月', 'まゆづき'], ['若月', 'わかづき'], ['初月', 'ういづき']], '夕方の西の空に、細く光る月'],
  ['四日月', 'よっかづき', [], {near: 3}],
  ['五日月', 'いつかづき', [], ['五日の月', 'いつかのつき', '三日月より太って、夕方の西の空で光る月']],
  ['六日月', 'むいかづき', [], {near: 7}],
  ['七日月', 'なのかづき', [], ['上弦の月', 'じょうげんのつき', '右半分が光る半月。夕方の南の空に見える月']],
  ['八日月', 'ようかづき', [], {as: 7}],
  ['九日月', 'ここのかづき', [], {near: 10}],
  ['十日月', 'とおかづき', [], ['十日夜の月', 'とおかんやのつき', '田の神さまに、その年の実りを感謝した夜の月']],
  ['十一日月', 'じゅういちにちづき', [], {near: 10}],
  ['十二日月', 'じゅうににちづき', [], {near: 13}],
  ['十三夜月', 'じゅうさんやづき', [['十三夜', 'じゅうさんや']], ['十三夜', 'じゅうさんや', '満月の少し手前。十五夜に次いで美しいとされる月']],
  ['小望月', 'こもちづき', [['十四日月', 'じゅうよっかづき'], ['待宵の月', 'まつよいのつき'], ['幾望', 'きぼう']], ['待宵の月', 'まつよいのつき', '明日の満月を待つ宵の月']],
  ['十五夜', 'じゅうごや', [['望月', 'もちづき'], ['三五の月', 'さんごのつき']], 'まんまるの望月（もちづき）'],
  ['十六夜', 'いざよい', [['既望', 'きぼう'], ['不知夜月', 'いざよいづき']], '満月より少し遅れて、ためらうように昇る月'],
  ['立待月', 'たちまちづき', [['十七夜', 'じゅうしちや']], '立って待つうちに昇ってくる月'],
  ['居待月', 'いまちづき', [['十八夜', 'じゅうはちや']], '座って待つうちに昇ってくる月'],
  ['寝待月', 'ねまちづき', [['臥待月', 'ふしまちづき'], ['十九夜', 'じゅうくや']], '寝て待つほど、遅く昇ってくる月'],
  ['更待月', 'ふけまちづき', [['二十日月', 'はつかづき'], ['亥中の月', 'いなかのつき']], '夜が更けるまで待って、やっと昇ってくる月'],
  ['二十一日月', 'にじゅういちにちづき', [], {near: 20}],
  ['二十二日月', 'にじゅうににちづき', [], ['下弦の月', 'かげんのつき', '左半分が光る半月。夜中に昇ってくる月']],
  ['二十三夜月', 'にじゅうさんやづき', [['二十三夜', 'にじゅうさんや']], {as: 22}],
  ['二十四日月', 'にじゅうよっかづき', [], ['二十四日の月', 'にじゅうよっかのつき', '下弦をすぎて、夜中に昇り、明け方の空に残る月']],
  ['二十五日月', 'にじゅうごにちづき', [], {near: 26}],
  ['二十六夜月', 'にじゅうろくやづき', [['二十六夜', 'にじゅうろくや']], ['有明の月', 'ありあけのつき', '夜明けの空に残る、細い月']],
  ['有明月', 'ありあけづき', [['二十七日月', 'にじゅうしちにちづき']], {near: 26}],
  ['有明月', 'ありあけづき', [['二十八日月', 'にじゅうはちにちづき']], ['二十八日の月', 'にじゅうはちにちのつき', '夜明け前の東の低い空に、ごく細く光る月']],
  ['晦日月', 'みそかづき', [['二十九日月', 'にじゅうくにちづき']], ['つごもりの月', 'つごもりのつき', '月が隠れていくころ。夜明けの直前に、かすかに見えるかどうかの月']],
  ['晦日月', 'みそかづき', [['三十日月', 'みそかづき'], ['晦', 'つごもり']], ['つごもりの月', 'つごもりのつき', '月が隠れていくころ。新月の直前で、ほとんど見えない月']]];

function koyomiMoonEmoji(age, southern) {
  var i = Math.round(((age % 29.530588) / 29.530588) * 8) % 8;
  var north = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'], south = ['🌑', '🌘', '🌗', '🌖', '🌕', '🌔', '🌓', '🌒'];
  return (southern ? south : north)[i];
}

var _KOYOMI_MOON_L_TERMS=[[0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],[0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],[2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],[0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],[4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],[2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036],[2,0,2,0,3994],[4,0,0,0,3861],[2,0,-3,0,3665],[0,1,-2,0,-2689],[2,0,-1,2,-2602],[2,-1,-2,0,2390],[1,0,1,0,-2348],[2,-2,0,0,2236],[0,1,2,0,-2120],[0,2,0,0,-2069],[2,-2,-1,0,2048],[2,0,1,-2,-1773],[2,0,0,2,-1595],[4,-1,-1,0,1215],[0,0,2,2,-1110],[3,0,-1,0,-892],[2,1,1,0,-810],[4,-1,-2,0,759],[0,2,-1,0,-713],[2,2,-1,0,-700],[2,1,-2,0,691],[2,-1,0,-2,596],[4,0,1,0,549],[0,0,4,0,537],[4,-1,0,0,520],[1,0,-2,0,-487],[2,1,0,-2,-399],[0,0,2,-2,-381],[1,1,1,0,351],[3,0,-2,0,-340],[4,0,-3,0,330],[2,-1,2,0,327],[0,2,1,0,-323],[1,1,-1,0,299],[2,0,3,0,294]];

function _koyomiMoonLonTT(jde){
  var r=Math.PI/180, T=(jde-2451545)/36525;
  var Lp=218.3164477+481267.88123421*T-0.0015786*T*T+T*T*T/538841-T*T*T*T/65194000;
  var D=297.8501921+445267.1114034*T-0.0018819*T*T+T*T*T/545868-T*T*T*T/113065000;
  var M=357.5291092+35999.0502909*T-0.0001536*T*T+T*T*T/24490000;
  var Mp=134.9633964+477198.8675055*T+0.0087414*T*T+T*T*T/69699-T*T*T*T/14712000;
  var F=93.2720950+483202.0175233*T-0.0036539*T*T-T*T*T/3526000+T*T*T*T/863310000;
  var A1=119.75+131.849*T, A2=53.09+479264.290*T, E=1-0.002516*T-0.0000074*T*T;
  var s=0; _KOYOMI_MOON_L_TERMS.forEach(function(t){ var arg=(t[0]*D+t[1]*M+t[2]*Mp+t[3]*F)*r; var c=t[4]; if(Math.abs(t[1])===1)c*=E; else if(Math.abs(t[1])===2)c*=E*E; s+=c*Math.sin(arg); });
  s+=3958*Math.sin(A1*r)+1962*Math.sin((Lp-F)*r)+318*Math.sin(A2*r);
  // 章動（黄経）
  var om=(125.04452-1934.136261*T)*r, Ls=(280.4665+36000.7698*T)*r, Lm=(218.3165+481267.8813*T)*r;
  var dpsi=(-17.20*Math.sin(om)-1.32*Math.sin(2*Ls)-0.23*Math.sin(2*Lm)+0.21*Math.sin(2*om))/3600;
  return (((Lp+s/1e6+dpsi)%360)+360)%360;
}

var _KOYOMI_MOON_B_TERMS = [[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],[2,0,-1,-1,46271],
  [2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],[2,0,1,1,4200]];

function _koyomiMoonLatDistTT(jde) {
  var r = Math.PI / 180, T = (jde - 2451545) / 36525;
  var Lp = 218.3164477 + 481267.88123421 * T, D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T;
  var Mp = 134.9633964 + 477198.8675055 * T, F = 93.2720950 + 483202.0175233 * T, E = 1 - 0.002516 * T;
  var A1 = 119.75 + 131.849 * T, A3 = 313.45 + 481266.484 * T, b = 0;
  _KOYOMI_MOON_B_TERMS.forEach(function(t) { var c = t[4]; if (Math.abs(t[1]) === 1) c *= E; b += c * Math.sin((t[0] * D + t[1] * M + t[2] * Mp + t[3] * F) * r); });
  b += -2235 * Math.sin(Lp * r) + 382 * Math.sin(A3 * r) + 175 * Math.sin((A1 - F) * r) + 175 * Math.sin((A1 + F) * r) + 127 * Math.sin((Lp - Mp) * r) - 115 * Math.sin((Lp + Mp) * r);
  var dist = 385000.56 - 20905.355 * Math.cos(Mp * r) - 3699.111 * Math.cos((2 * D - Mp) * r) - 2955.968 * Math.cos(2 * D * r) - 569.925 * Math.cos(2 * Mp * r);
  return { lat: b / 1e6, dist: dist };
}

function _koyomiEclToHorizon(lonDeg, latDeg, jdUT, lat, lng, parallaxDeg) {
  var r = Math.PI / 180, T = (jdUT - 2451545.0) / 36525;
  var eps = (23.439291 - 0.0130042 * T + 0.00256 * Math.cos((125.04 - 1934.136 * T) * r)) * r;
  var l = lonDeg * r, b = latDeg * r;
  var ra = Math.atan2(Math.sin(l) * Math.cos(eps) - Math.tan(b) * Math.sin(eps), Math.cos(l));
  var dec = Math.asin(Math.sin(b) * Math.cos(eps) + Math.cos(b) * Math.sin(eps) * Math.sin(l));
  var lst = _koyomiSiderealDeg(jdUT, lng);
  var H = (lst * r - ra), phi = lat * r;
  var alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)) / r;
  var az = (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / r + 180 + 360) % 360;
  if (parallaxDeg) alt -= parallaxDeg * Math.cos(alt * r);   // 地球の表面から見たときのずれ（月だけ大きい）
  return { alt: alt, az: az };
}

function _koyomiRefract(alt) {   // 大気で浮き上がって見えるぶん（度）。地平線で約0.5度
  if (alt < -2) return alt;
  var h = Math.max(alt, -1.9);
  return alt + (1.02 / Math.tan((h + 10.3 / (h + 5.11)) * Math.PI / 180)) / 60;
}

function koyomiSkyBodies(ms, lat, lng) {
  var jd = ms / 86400000 + 2440587.5, jde = jd + _koyomiDeltaTDays(2000 + (jd - 2451545) / 365.25);
  var sLon = _koyomiSunApparentLon(jd);
  var sun = _koyomiEclToHorizon(sLon, 0, jd, lat, lng, 0.0024);
  var mLon = _koyomiMoonLonTT(jde), ml = _koyomiMoonLatDistTT(jde);
  var moon = _koyomiEclToHorizon(mLon, ml.lat, jd, lat, lng, Math.asin(6378.14 / ml.dist) * 180 / Math.PI);
  var r = Math.PI / 180;
  var cosE = Math.cos(ml.lat * r) * Math.cos((mLon - sLon) * r);   // 太陽と月の離れ具合
  var elong = ((mLon - sLon) % 360 + 360) % 360;
  return {
    sun: { alt: _koyomiRefract(sun.alt), az: sun.az, trueAlt: sun.alt },
    moon: { alt: _koyomiRefract(moon.alt), az: moon.az, trueAlt: moon.alt, distKm: ml.dist,
            lit: (1 - cosE) / 2, waxing: elong < 180, elong: elong }
  };
}

function koyomiDirName(az) {
  var n = ['北','北北東','北東','東北東','東','東南東','南東','南南東','南','南南西','南西','西南西','西','西北西','北西','北北西'];
  return n[Math.round((((az % 360) + 360) % 360) / 22.5) % 16];
}

function _moonPhaseJDE(k, type) {
      var rad = Math.PI / 180;
      var T = k / 1236.85, T2 = T * T, T3 = T2 * T, T4 = T3 * T;
      var jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T2 - 0.000000150 * T3 + 0.00000000073 * T4;
      var E = 1 - 0.002516 * T - 0.0000074 * T2;
      var M  = (2.5534 + 29.10535670 * k - 0.0000014 * T2 - 0.00000011 * T3) * rad;
      var Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4) * rad;
      var F  = (160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4) * rad;
      var Om = (124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3) * rad;
      var s = Math.sin, c = Math.cos, x = 0;
      if (type === 0 || type === 2) {
        var nm = (type === 0);
        x += (nm ? -0.40720 : -0.40614) * s(Mp);
        x += (nm ?  0.17241 :  0.17302) * E * s(M);
        x += (nm ?  0.01608 :  0.01614) * s(2 * Mp);
        x += (nm ?  0.01039 :  0.01043) * s(2 * F);
        x += (nm ?  0.00739 :  0.00734) * E * s(Mp - M);
        x += (nm ? -0.00514 : -0.00515) * E * s(Mp + M);
        x += (nm ?  0.00208 :  0.00209) * E * E * s(2 * M);
        x += -0.00111 * s(Mp - 2 * F);
        x += -0.00057 * s(Mp + 2 * F);
        x +=  0.00056 * E * s(2 * Mp + M);
        x += -0.00042 * s(3 * Mp);
        x +=  0.00042 * E * s(M + 2 * F);
        x +=  0.00038 * E * s(M - 2 * F);
        x += -0.00024 * E * s(2 * Mp - M);
        x += -0.00017 * s(Om);
        x += -0.00007 * s(Mp + 2 * M);
        x +=  0.00004 * s(2 * Mp - 2 * F);
        x +=  0.00004 * s(3 * M);
        x +=  0.00003 * s(Mp + M - 2 * F);
        x +=  0.00003 * s(2 * Mp + 2 * F);
        x += -0.00003 * s(Mp + M + 2 * F);
        x +=  0.00003 * s(Mp - M + 2 * F);
        x += -0.00002 * s(Mp - M - 2 * F);
        x += -0.00002 * s(3 * Mp + M);
        x +=  0.00002 * s(4 * Mp);
      } else {
        x += -0.62801 * s(Mp);
        x +=  0.17172 * E * s(M);
        x += -0.01183 * E * s(Mp + M);
        x +=  0.00862 * s(2 * Mp);
        x +=  0.00804 * s(2 * F);
        x +=  0.00454 * E * s(Mp - M);
        x +=  0.00204 * E * E * s(2 * M);
        x += -0.00180 * s(Mp - 2 * F);
        x += -0.00070 * s(Mp + 2 * F);
        x += -0.00040 * s(3 * Mp);
        x += -0.00034 * E * s(2 * Mp - M);
        x +=  0.00032 * E * s(M + 2 * F);
        x +=  0.00032 * E * s(M - 2 * F);
        x += -0.00028 * E * E * s(Mp + 2 * M);
        x +=  0.00027 * E * s(2 * Mp + M);
        x += -0.00017 * s(Om);
        x += -0.00005 * s(Mp - M - 2 * F);
        x +=  0.00004 * s(2 * Mp + 2 * F);
        x += -0.00004 * s(Mp + M + 2 * F);
        x +=  0.00004 * s(Mp - 2 * M);
        x +=  0.00003 * s(Mp + M - 2 * F);
        x +=  0.00003 * s(3 * M);
        x +=  0.00002 * s(2 * Mp - 2 * F);
        x +=  0.00002 * s(Mp - M + 2 * F);
        x += -0.00002 * s(3 * Mp + M);
        var W = 0.00306 - 0.00038 * E * c(M) + 0.00026 * c(Mp) - 0.00002 * c(Mp - M) +
                0.00002 * c(Mp + M) + 0.00002 * c(2 * F);
        x += (type === 1) ? W : -W;
      }
      // 惑星による小さな補正
      var A = [
        299.77 + 0.107408 * k - 0.009173 * T2, 251.88 + 0.016321 * k, 251.83 + 26.651886 * k,
        349.42 + 36.412478 * k, 84.66 + 18.206239 * k, 141.74 + 53.303771 * k, 207.14 + 2.453732 * k,
        154.84 + 7.306860 * k, 34.52 + 27.261239 * k, 207.19 + 0.121824 * k, 291.34 + 1.844379 * k,
        161.72 + 24.198154 * k, 239.56 + 25.513099 * k, 331.55 + 3.592518 * k
      ];
      var Ac = [0.000325, 0.000165, 0.000164, 0.000126, 0.000110, 0.000062, 0.000060,
                0.000056, 0.000047, 0.000042, 0.000040, 0.000037, 0.000035, 0.000023];
      for (var i = 0; i < 14; i++) x += Ac[i] * s(A[i] * rad);
      return jde + x;
    }

var _DT_TABLE = [[1990,56.86],[1995,60.79],[2000,63.83],[2005,64.69],[2010,66.07],[2015,67.64],[2020,69.36],[2025,69.20]];

function _deltaTSeconds(year) {
      if (year >= 1990 && year < 2025) {
        for (var i = 0; i < _DT_TABLE.length - 1; i++) {
          var a0 = _DT_TABLE[i], a1 = _DT_TABLE[i + 1];
          if (year >= a0[0] && year <= a1[0]) return a0[1] + (a1[1] - a0[1]) * (year - a0[0]) / (a1[0] - a0[0]);
        }
      }
      if (year >= 2025 && year < 2050) return 69.20 + 0.1 * (year - 2025);
      var t;
      if (year >= 2005 && year < 2050) { t = year - 2000; return 62.92 + 0.32217 * t + 0.005589 * t * t; }
      if (year >= 1986 && year < 2005) {
        t = year - 2000;
        return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t * t * t +
               0.000651814 * Math.pow(t, 4) + 0.00002373599 * Math.pow(t, 5);
      }
      if (year >= 1961 && year < 1986) { t = year - 1975; return 45.45 + 1.067 * t - t * t / 260 - t * t * t / 718; }
      if (year >= 2050 && year < 2150) { t = (year - 1820) / 100; return -20 + 32 * t * t - 0.5628 * (2150 - year); }
      t = (year - 1820) / 100; return -20 + 32 * t * t;
    }

var MOON_PHASE_NAMES = ['新月', '上弦', '満月', '下弦'];

var MOON_PHASE_ICONS = ['🌑', '🌓', '🌕', '🌗'];

var _moonPhaseCache = {};

function _p2z(v) { return String(v).padStart(2, '0'); }

function _jstDateTime(utMs) {
      var jst = new Date(utMs + 9 * 3600000);
      var date = jst.getUTCFullYear() + '-' + _p2z(jst.getUTCMonth() + 1) + '-' + _p2z(jst.getUTCDate());
      var r = new Date(Math.round((utMs + 9 * 3600000) / 60000) * 60000);
      var sameDay = r.getUTCDate() === jst.getUTCDate();
      var time = sameDay ? (_p2z(r.getUTCHours()) + ':' + _p2z(r.getUTCMinutes())) : '23:59';
      return { date: date, time: time, year: jst.getUTCFullYear() };
    }

function getMoonPhaseEvents(year) {
      if (_moonPhaseCache[year]) return _moonPhaseCache[year];
      var out = [];
      var k0 = Math.floor((year - 2000) * 12.3685) - 2;
      for (var kk = k0; kk <= k0 + 16; kk++) {
        for (var type = 0; type < 4; type++) {
          var jde = _moonPhaseJDE(kk + type * 0.25, type);
          var utMs = (jde - 2440587.5) * 86400000 - _deltaTSeconds(year) * 1000;
          // v0.47.53: 日付は本当の瞬間で決め、表示の時刻だけ四捨五入する（_jstDateTime）。
          // 先に四捨五入すると、23:59台の新月が翌日の印になってしまう。
          var dt = _jstDateTime(utMs);
          if (dt.year !== year) continue;
          out.push({
            type: type, name: MOON_PHASE_NAMES[type], icon: MOON_PHASE_ICONS[type],
            date: dt.date, time: dt.time, ms: utMs
          });
        }
      }
      out.sort(function(a, b) { return a.ms - b.ms; });
      _moonPhaseCache[year] = out;
      return out;
    }

var MOON_PHASE_NAMES_JA = ['🌑新月（しんげつ）','🌒繊月（せんげつ）','🌒繊月（せんげつ）','🌒三日月（みかづき）','🌒三日月（みかづき）','🌒三日月（みかづき）','🌒三日月（みかづき）','🌓弓張月（ゆみはりづき）※上弦','🌓弓張月（ゆみはりづき）※上弦','🌔十日月（とおかづき）','🌔十日月（とおかづき）','🌔十三夜月（じゅうさんやづき）','🌔十三夜月（じゅうさんやづき）','🌔小望月（こもちづき）','🌕満月（まんげつ）・望月（もちづき）','🌕満月（まんげつ）・望月（もちづき）','🌖十六夜（いざよい）','🌖立待月（たちまちづき）','🌖居待月（いまちづき）','🌖寝待月（ねまちづき）','🌗更待月（ふけまちづき）','🌗更待月（ふけまちづき）','🌗弓張月（ゆみはりづき）※下弦','🌘弓張月（ゆみはりづき）※下弦','🌘有明月（ありあけのつき）','🌘有明月（ありあけのつき）','🌘有明月（ありあけのつき）','🌘晦日月（みそかづき）・残月（ざんげつ）','🌘晦日月（みそかづき）・残月（ざんげつ）','🌑晦日月（みそかづき）'];

function moonShapeInfo(age) {
  var a = Number(age);
  if (!isFinite(a)) return { name: '', reading: '', note: '', label: '' };
  var raw = MOON_PHASE_NAMES_JA[Math.min(Math.round(Math.round(a * 10) / 10), 29)] || '';
  var label = raw.replace(/^[\uD83C][\uDF00-\uDFFF]/, '');
  var m = label.match(/^([^（]+)（([^）]*)）(.*)$/);
  return m ? { name: m[1], reading: m[2], note: m[3].replace(/^・/, ''), label: label } : { name: label, reading: '', note: '', label: label };
}

function koyomiNextCrossing(body, ms, lat, lng, rising) {
  var top = function(t) {
    var b = koyomiSkyBodies(t, lat, lng);
    // 国立天文台と同じ決め方：太陽は koyomiSunH0（大気で浮く分35分8秒＋太陽の半径）。月は大気で浮く分34分と、距離で変わる半径
    return body === 'sun' ? b.sun.trueAlt - koyomiSunH0(t / 86400000 + 2440587.5) : b.moon.trueAlt + 0.5667 + 0.2725 * 6378.14 / b.moon.distKm * 57.2958 / 1;
  };
  var prev = top(ms), step = 5 * 60000;
  for (var t = ms + step; t <= ms + 26 * 3600000; t += step) {
    var cur = top(t);
    if (rising ? (prev < 0 && cur >= 0) : (prev >= 0 && cur < 0)) {
      var lo = t - step, hi = t;
      while (hi - lo > 1000) { var mid = (lo + hi) / 2, v = top(mid); if ((v >= 0) === rising) hi = mid; else lo = mid; }
      var at = (lo + hi) / 2;
      if (body === 'sun') { var ex = _koyomiSunHorizonMs(lat, lng, at, rising); if (ex !== null && Math.abs(ex - at) < 120000) at = ex; }
      var b2 = koyomiSkyBodies(at, lat, lng);
      return { ms: koyomiRoundMinuteMs(at), az: body === 'sun' ? b2.sun.az : b2.moon.az };
    }
    prev = cur;
  }
  return null;
}

function _koyomiSiderealDeg(jdUT, lng) {
  var T = (jdUT - 2451545.0) / 36525, om = (125.04 - 1934.136 * T) * Math.PI / 180;
  return ((280.46061837 + 360.98564736629 * (jdUT - 2451545.0) + lng - 0.00438 * Math.sin(om)) % 360 + 360) % 360;
}

function koyomiSunH0(jdUT) {
  var T = (jdUT - 2451545.0) / 36525, M = (357.52911 + 35999.05029 * T) * Math.PI / 180;
  var au = 1.000140 - 0.016708 * Math.cos(M) - 0.000141 * Math.cos(2 * M);
  return -(0.26656 / au + 35 / 60 + 8 / 3600);
}

function koyomiRoundMinuteMs(ms) { return (typeof ms === 'number' && isFinite(ms)) ? Math.round(ms / 60000) * 60000 : ms; }

function _koyomiSunHorizonMs(lat, lng, approxMs, rising, h0) {
  var rad = Math.PI / 180, t = approxMs / 86400000 + 2440587.5;
  for (var i = 0; i < 10; i++) {
    var lam = _koyomiSunApparentLon(t) * rad, T = (t - 2451545.0) / 36525;
    var eps = (23.439291 - 0.0130042 * T + 0.00256 * Math.cos((125.04 - 1934.136 * T) * rad)) * rad;
    var ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) / rad, dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    var hh = (typeof h0 === 'number') ? h0 : koyomiSunH0(t);
    var cosH = (Math.sin(hh * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
    if (!(cosH >= -1 && cosH <= 1)) return null;
    var H = Math.acos(cosH) / rad, target = rising ? ra - H : ra + H;
    var diff = ((target - _koyomiSiderealDeg(t, lng)) % 360 + 540) % 360 - 180;
    t += diff / 360.98564736629;
    if (Math.abs(diff) < 1e-5) break;
  }
  var ms = (t - 2440587.5) * 86400000;
  return isFinite(ms) ? ms : null;
}

var KOYOMI_DIR_YOMI = { '北': 'きた', '北北東': 'ほくほくとう', '北東': 'ほくとう', '東北東': 'とうほくとう', '東': 'ひがし', '東南東': 'とうなんとう', '南東': 'なんとう', '南南東': 'なんなんとう',
  '南': 'みなみ', '南南西': 'なんなんせい', '南西': 'なんせい', '西南西': 'せいなんせい', '西': 'にし', '西北西': 'せいほくせい', '北西': 'ほくせい', '北北西': 'ほくほくせい' };

var _koyomiSunriseCache = {};

function koyomiSunriseOf(ymd) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || ''));
  if (!m || typeof koyomiNextCrossing !== 'function' || typeof _TOKYO_GEO === 'undefined') return null;
  if (_koyomiSunriseCache[ymd] !== undefined) return _koyomiSunriseCache[ymd];
  var start = Date.UTC(+m[1], +m[2] - 1, +m[3]) - 9 * 3600000, out = null;   // 日本時間のその日の0時
  try {
    var ev = koyomiNextCrossing('sun', start, _TOKYO_GEO.lat, _TOKYO_GEO.lng, true);
    if (ev && ev.ms < start + 24 * 3600000) {
      var az = ((ev.az % 360) + 360) % 360, j = new Date(ev.ms + 9 * 3600000), h = j.getUTCHours(), mi = j.getUTCMinutes(), dir = koyomiDirName(az);
      out = { ms: ev.ms, az: az, deg: Math.round(az), dir: dir, dirYomi: KOYOMI_DIR_YOMI[dir] || '', time: (h < 12 ? '午前' + h : '午後' + (h - 12)) + '時' + mi + '分', first: m[2] === '01' && m[3] === '01' };
    }
  } catch (e) { out = null; }
  _koyomiSunriseCache[ymd] = out;
  return out;
}

export const DATA_VERSION = '14743b977505';
export { NIJUSHISEKKI_ORDER, NIJUSHISEKKI_SOLAR_LONGITUDE, SHICHIJUNI_KOU, NIJUSHISEKKI_INTL, SHICHIJUNI_KOU_INTL, getNijushiSekkiReading, getNijushiSekkiDesc, getCurrentShichijuniKou, koyomiLunarDate, calcNijushiSekkiJulianDate, _rkNewMoonJD, _koyomiDeltaTDays, _TOKYO_GEO, _calcMoonTiltDeg, _moonSunAltDeg, _moonViewTime, calcMoonAgeNAOJ, KOYOMI_MOON_DAY_NAMES, koyomiMoonEmoji, koyomiSkyBodies, koyomiDirName, getMoonPhaseEvents, moonShapeInfo, koyomiSunriseOf };
