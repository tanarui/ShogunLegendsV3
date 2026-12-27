// Beginner Mode IntelliSense Knowledge Base (Bilingual EN / JA)
// Every topic auto-triggers the FIRST time a new player encounters it while Beginner Mode is ON,
// and can also be browsed anytime via the floating Sensei IntelliSense drawer.

export const BEGINNER_STORAGE_KEY = 'shogun_beginner_mode';
export const BEGINNER_SEEN_KEY = 'shogun_beginner_seen_v1';

export const BEGINNER_TOPICS = {
  select_leader: {
    id: 'select_leader',
    icon: '👑',
    category: 'setup',
    phases: ['select_mbti'],
    en: {
      title: 'Choose Your Leader & Homeland',
      what: 'Your chosen samurai becomes YOUR portrait across the entire game and decides your historical starting castle on Japan’s map.',
      tip: 'Unsure who to pick? Tap "5-Question Quiz" above to get matched with a hero who fits your play style!'
    },
    ja: {
      title: '総大将と本拠地を選ぼう',
      what: '選んだ武将があなたの分身（主人公）となり、その武将ゆかりの国から天下統一が始まります。敵対する大名も自動で変化します！',
      tip: '迷ったら右上の「武将診断（全5問）」で、あなたにぴったりの大将を診断できます。'
    }
  },
  hero_quiz: {
    id: 'hero_quiz',
    icon: '✨',
    category: 'setup',
    phases: ['quiz', 'quiz_result'],
    en: {
      title: '5-Question Samurai Quiz',
      what: 'Answer 5 quick questions about how you make decisions. We match you to a Sengoku hero and calculate your 8 Omyo elemental strengths.',
      tip: 'There are no wrong answers — every hero can unite Japan with their own strengths!'
    },
    ja: {
      title: '5問の武将診断',
      what: '5つの質問に答えるだけで、あなたの性格に合った戦国武将と、得意な「陰陽（おんみょう）属性」が決まります。',
      tip: '正解・不正解はありません。直感で選んでOKです！'
    }
  },
  war_council: {
    id: 'war_council',
    icon: '🧩',
    category: 'setup',
    phases: ['recruit'],
    en: {
      title: 'War Council: Build Your 5-Hero Squad',
      what: 'Place your Leader (👑) and 4 loyal retainers onto the 5×5 grid. Enemy-clan heroes are locked at the start — conquer their lands or befriend visitors to unlock more!',
      tip: 'Fastest start: tap "Balanced" in the top bar to auto-fill a well-rounded 5-hero squad in 1 click!'
    },
    ja: {
      title: '部隊編成：5名の出陣部隊を作ろう',
      what: '総大将（👑）と家臣4名を5×5の陣形に配置します。敵対大名の武将は最初は選べず、領土を制圧すると仲間になります！',
      tip: '一番簡単なのは上の「バランス編成」ボタン！ワンクリックで理想の5名部隊が完成します。'
    }
  },
  world_map_first: {
    id: 'world_map_first',
    icon: '🗺️',
    category: 'map',
    phases: ['conquest_map'],
    en: {
      title: 'Welcome to the Map of Japan!',
      what: 'Your HQ (👑) can march 1 step along connected roads each turn. Glowing green roads point to easier neighboring castles to conquer!',
      tip: 'Tap a glowing neighbor castle to inspect your win odds, or tap "End Turn" to collect 🪙 Gold, 🍚 Rice, and ✨ Sparkles.'
    },
    ja: {
      title: '全国マップへようこそ！',
      what: '大将の本陣（👑）から道でつながる隣の城へ出陣できます。緑に光る道は、今の部隊で攻めやすい城の目印です！',
      tip: 'まずは緑に光る隣の城をタップして戦力を確認しよう。「ターン終了」で小判🪙・兵糧🍚・威信✨が貯まります。'
    }
  },
  select_enemy_castle: {
    id: 'select_enemy_castle',
    icon: '⚔️',
    category: 'map',
    phases: ['conquest_map'],
    en: {
      title: '3 Ways to Take a Castle',
      what: 'You can fight in Manual Control (pick every skill), Watch Auto-Battle (let AI command while you watch), use Quick Battle (instant result), or send a Peaceful Invite (🕊️ no battle!).',
      tip: 'Save 🍚 Rice by using Peaceful Invite on friendly castles when you have extra ✨ Sparkles!'
    },
    ja: {
      title: '城を落とす3つの方法',
      what: '自分で戦う「手動指揮」、観戦する「おまかせ指揮」、一瞬で決まる「即決合戦」、戦わず仲間にする「帰順勧告（🕊️）」から選べます。',
      tip: '威信✨が貯まったら「帰順勧告」で兵糧を節約しながら無血開城を狙うのもおすすめです！'
    }
  },
  select_owned_castle: {
    id: 'select_owned_castle',
    icon: '🏯',
    category: 'map',
    phases: ['conquest_map'],
    en: {
      title: 'Developing Your Own Castles',
      what: 'Upgrade Farms (+🍚 Rice), Markets (+🪙 Gold), or Fortress Walls (+Defense) in any owned castle, or train your Guard Captain (🛡️) to protect castles when your General marches away.',
      tip: 'Higher-tier castles grow richer the longer you hold them! You can also relocate your HQ 1 step to reach new fronts.'
    },
    ja: {
      title: '自軍の城を育てよう',
      what: '新田（🍚兵糧↑）・楽市（🪙小判↑）・城砦（防衛↑）を強化したり、留守を守る「城代（🛡️）」を鍛錬できます。',
      tip: '城格（★）が高い城ほど長く治めるほど大増収！前線が遠くなったら本陣を1マス前進させましょう。'
    }
  },
  fortress_upgrade: {
    id: 'fortress_upgrade',
    icon: '🏰',
    category: 'map',
    phases: ['conquest_map'],
    en: {
      title: 'Stronghold Walls & Guard Captain',
      what: 'Upgrading Fortress Walls and your Guard Captain visually fortifies your castles with stone bastions and watchtowers on the map!',
      tip: 'Walls Lv.2+ block late-game enemy flanking raids, and Guard Captain Lv.4+ stops Sanzoku bandit uprisings.'
    },
    ja: {
      title: '城砦強化と城代の見た目アップ',
      what: '城砦や城代を強化すると、マップ上の城に石垣・櫓（やぐら）・盾紋章が追加され、防衛力も大幅に上がります！',
      tip: '城砦Lv.2以上で敵の奇襲奪還を防ぎ、城代Lv.4以上で山賊（一揆）の発生を防げます。'
    }
  },
  rival_diplomacy: {
    id: 'rival_diplomacy',
    icon: '🤝',
    category: 'diplomacy',
    phases: ['conquest_map'],
    en: {
      title: 'Rival Clan Diplomacy & Tea Envoys',
      what: 'Colored castles belong to rival Daimyo clans (like Takeda, Uesugi, Hojo, Oda, or Tokugawa). Sending a Tea Envoy (🍵) raises Goodwill and signs a Peace Truce!',
      tip: 'High Goodwill cuts Peaceful Invite costs by up to 45%, and an active Truce stops that clan from attacking your borders.'
    },
    ja: {
      title: 'ライバル大名との外交・停戦',
      what: '色付きの城は武田・上杉・北条・織田などの大名領です。「茶の使者（🍵）」を送ると友好度が上がり、数ターン停戦できます！',
      tip: '強敵と挟み撃ちになりそうな時は、片方に茶の使者を送って停戦し、もう片方に集中しよう。'
    }
  },
  first_turn_end: {
    id: 'first_turn_end',
    icon: '📜',
    category: 'map',
    phases: ['conquest_map'],
    en: {
      title: 'Turn Chronicle & Rival Moves',
      what: 'At the end of every turn, your castles pay out income and rival clans make their moves across Japan. The chart compares your Omyo portfolio growth against rivals!',
      tip: 'Watch which castles show "NEW!" — rival clans expand from their own crowned HQ just like you do.'
    },
    ja: {
      title: 'ターン終了報告（諸大名の動き）',
      what: 'ターン終了ごとに領地から収入が入り、ライバル大名たちも進軍します。下のグラフでは陰陽（ポートフォリオ）の長期成長を比較できます！',
      tip: '敵大名も王冠マークの本陣から1マスずつ領土を広げます。動きを見て次の一手を決めよう。'
    }
  },
  first_battle: {
    id: 'first_battle',
    icon: '⚡',
    category: 'battle',
    phases: ['battle'],
    en: {
      title: 'Tactical Battle Basics',
      what: 'Follow the Turn Order bar at the top. On a hero’s turn: Attack (+15 MP), Defend (-40% DMG +15 MP), or unleash their Signature Skill! Tap a glowing red enemy (or green ally for heals) to target.',
      tip: 'Want to relax and watch? Toggle "AUTO" in the top-right and boost speed to 2x or 3x anytime!'
    },
    ja: {
      title: '合戦バトルの基本操作',
      what: '上の「行動順」の順に動きます。攻撃（MP+15）・防御（被ダメ40%減＋MP+15）・奥義を選び、光る敵（回復は味方）をタップ！',
      tip: '右上の「オート」をONにすれば自動観戦もOK！速度（2倍・3倍）もいつでも切り替えられます。'
    }
  },
  battle_guard_combo: {
    id: 'battle_guard_combo',
    icon: '🛡️',
    category: 'battle',
    phases: ['battle'],
    en: {
      title: 'Guardians, Cover & Team Combos',
      what: 'Guardians protect adjacent teammates while defending, and Taunt (TARGET) forces attacks onto them. Heroes with high Friendship (61+ Wa) can trigger bonus Team Combo strikes!',
      tip: 'Use a Tactician’s Stun or Heal skill to swing tough fights, and build Friendship in Tea Town for more combos!'
    },
    ja: {
      title: 'かばう・挑発・連携攻撃',
      what: '守護タイプが防御すると隣の味方を「かばう」ことができます。また絆（和）が61以上の仲間同士は「連携攻撃」が発動！',
      tip: '城下町の茶会で絆を上げると、合戦中にド派手な連携攻撃がどんどん出ます！'
    }
  },
  first_victory: {
    id: 'first_victory',
    icon: '🏆',
    category: 'battle',
    phases: ['victory', 'defeat'],
    en: {
      title: 'Victory Rewards & Hero Growth',
      what: 'Every battle grants EXP to level up your heroes! Winning captures the province, moves your HQ forward, earns 🪙 Gold / 🍚 Rice / 🍵 Tea, and can recruit new regional warriors!',
      tip: 'Even if you lose a tough battle, your squad still gains EXP — upgrade heroes or visit Tea Town for permanent buffs!'
    },
    ja: {
      title: '勝利報酬と武将の成長',
      what: '合戦すると武将に経験値が入りレベルアップ！勝利すれば城を制圧して本陣が前進し、小判・兵糧・茶葉や新たな武将が手に入ります。',
      tip: 'もし敗北しても経験値は入ります。城下町でバフを得たり、有利な陰陽の城から攻めよう！'
    }
  },
  tea_town_first: {
    id: 'tea_town_first',
    icon: '🍵',
    category: 'town',
    phases: ['economy', 'tea_house'],
    en: {
      title: 'Octagon Tea Town (Cozy Hub)',
      what: 'Place heroes on the 8 corners around your tea bowl — their traits buff your entire squad in battle! You also get 1 FREE Tea Festival every turn to earn resources & Friendship.',
      tip: 'Tap any corner to assign a hero, greet the Daily Visitor to recruit new warriors, and tap "Start Tea Festival"!'
    },
    ja: {
      title: '八角茶室・城下町へようこそ！',
      what: '八角形の角に武将を配置すると、合戦時のHP・攻撃・防御がアップ！毎ターン1回無料の「つむ茶会」で資源と絆も一気に増やせます。',
      tip: '角をタップして武将を配置し、今日の来客（ゲスト）に話しかけて新しい仲間を増やそう！'
    }
  },
  tea_minigame: {
    id: 'tea_minigame',
    icon: '🫧',
    category: 'town',
    phases: ['economy', 'tea_house'],
    en: {
      title: 'Tsum-Tea Pop & Golden Pour',
      what: 'Tap or drag across 2+ matching orbs (larger chains give massive Fever bonuses!), then stop the Golden Pour meter right in the gold center zone for a 2.0× reward multiplier!',
      tip: 'Look for clusters of 3+ matching orbs first — big chains fill the Fever meter fast!'
    },
    ja: {
      title: '八角つむ茶ミニゲーム',
      what: '同じ色の玉を2個以上なぞって（またはタップで）消そう！たくさん繋ぐほどフィーバーで大報酬、最後の「黄金注ぎ」で中央を狙えば倍率2倍！',
      tip: '3個以上固まっている玉から狙うと、一気にフィーバーゲージが溜まります！'
    }
  },
  clan_rules: {
    id: 'clan_rules',
    icon: '📜',
    category: 'town',
    phases: ['economy', 'tea_house'],
    en: {
      title: 'Clan Rules (Edicts) & Market',
      what: 'Switch your Clan Rule (1 free change per turn) to tailor your strategy: boost Rice/Gold income, discount Battle marches, or boost Tea/Peaceful Invite power!',
      tip: 'Use the Market right below to trade surplus 🪙 Gold, 🍚 Rice, or 🍵 Tea whenever you need a quick top-up.'
    },
    ja: {
      title: '国策（法令）と市場トレード',
      what: '国策を1ターン1回無料で切り替えられます。出陣コスト軽減・内政増収・茶道外交など、今の状況に合わせて選ぼう！',
      tip: '兵糧や茶葉が足りない時は、下の「市場」で小判とすぐに交換できます。'
    }
  },
  omyoji_available: {
    id: 'omyoji_available',
    icon: '🔮',
    category: 'omyo',
    phases: ['conquest_map', 'economy'],
    en: {
      title: 'Master Omyo-ji Unlocked!',
      what: 'Hiring the Master Omyo-ji (70🪙 + 1🍵) unlocks Omyo Vision: you’ll see live Magic Seasons, which castles give your squad a 🔥 power boost or ❄️ penalty, and rival AI surges!',
      tip: 'Recruit the Omyo-ji as soon as you can afford it — matching your squad to 🔥 favored battlefields makes tough castles way easier!'
    },
    ja: {
      title: '陰陽師の招聘が解放！',
      what: '陰陽師を招く（70🪙＋1🍵）と「陰陽眼」が開眼！出陣前に戦場の有利（🔥）・不利（❄️）や敵大名の勢いをすべて見抜けます。',
      tip: '軍資金が貯まったら最優先で招聘しよう。🔥マークの城を狙うだけで勝率がグッと上がります！'
    }
  },
  omyo_vision: {
    id: 'omyo_vision',
    icon: '☯️',
    category: 'omyo',
    phases: ['omyo_reveal', 'conquest_map', 'economy'],
    en: {
      title: 'Omyo Magic Seasons & Compounding',
      what: 'Every 2 turns, the Magic Season shifts which of the 8 Omyo elements surge or dip. Over many turns, a balanced or well-timed squad compounds your realm’s wealth and battle power!',
      tip: 'In War Council, tap "Best Elements" once you have an Omyo-ji to instantly build a squad aligned with the current season.'
    },
    ja: {
      title: '陰陽の巡りと複利の力',
      what: '2ターンごとに「陰陽の季節」が移ろい、有利な属性と不利な属性が変化します。相性の良い部隊を揃えるほど長期的に国力と戦力が複利成長します！',
      tip: '部隊編成の「陰陽重視」ボタンを使えば、今期の陰陽に最適な部隊を一発で組めます。'
    }
  },
  omyo_council: {
    id: 'omyo_council',
    icon: '🏛️',
    category: 'omyo',
    phases: ['conquest_map', 'economy'],
    en: {
      title: 'Omyo Council Auto-Mandates',
      what: 'Once you hold 20% of Japan and an Omyo-ji, you can establish the Omyo Council (160🪙 + 2🍵 + 50✨). Convening it runs up to 4 auto-turns (with convening fee, per-turn upkeep, and a short cooldown).',
      tip: 'Great for delegating routine expansion — it automatically pauses for major Coalition counter-attacks so you stay in control!'
    },
    ja: {
      title: '陰陽評議会（期間限定の自動進行）',
      what: '領土20%以上＆陰陽師ありで設立可能（160🪙+2🍵+50✨）。招集すると最大4ターン自動で進軍・内政してくれます（招集費・維持費・待機ターンあり）。',
      tip: '大反撃が起きると自動で一時停止するので安心。要所は自分の手で指揮しよう！'
    }
  },
  defense_invasion: {
    id: 'defense_invasion',
    icon: '🚨',
    category: 'crisis',
    phases: ['conquest_map'],
    en: {
      title: 'Castle Under Attack!',
      what: 'A rival clan is marching on your castle! If your HQ (👑) is stationed there, you can fight directly. Otherwise, your Guard Captain defends (losing 1 Captain Lv on victory) or you can sign a Tea Truce.',
      tip: 'Check the Guard Captain win chance first — if it’s low, a 🍵 Tea Truce saves your castle AND gives 3 turns of peace!'
    },
    ja: {
      title: '敵軍襲来！防衛戦の選び方',
      what: '敵大名があなたの城に攻めてきました！大将（👑）がいれば直接迎撃でき、不在なら城代の自動防衛（勝利時Lv-1）か停戦交渉で守ります。',
      tip: '城代の勝率が低い時は「🍵 停戦交渉」で城を守りつつ3ターン安全を確保するのが賢い選択！'
    }
  },
  sanzoku_bandits: {
    id: 'sanzoku_bandits',
    icon: '🏴‍☠️',
    category: 'crisis',
    phases: ['conquest_map'],
    en: {
      title: 'Rogue Sanzoku Bandits!',
      what: 'Unattended castles can be seized by fierce Sanzoku Bandits if your Guard Captain level is below Lv.4. Bandits refuse diplomacy — you must defeat them in battle to reclaim your castle!',
      tip: 'Train your Guard Captain to Lv.4+ from any owned castle sidebar to keep bandits from rising up!'
    },
    ja: {
      title: '山賊（一揆）の発生！',
      what: '城代がLv.4未満のまま大将不在の城が増えると、山賊が城を占拠します。山賊には外交が通じないので合戦で討伐して奪還しよう！',
      tip: '城代をLv.4以上まで鍛錬しておけば、山賊の発生をピタッと防げます。'
    }
  },
  grand_coalition: {
    id: 'grand_coalition',
    icon: '🔥',
    category: 'crisis',
    phases: ['conquest_map'],
    en: {
      title: 'Grand Coalition & Late-Game Counter-Attacks!',
      what: 'You control half the realm — remaining clans now rally together with catch-up levels, Omyo resistance, and coordinated counter-offensives against your borders!',
      tip: 'Upgrade frontline castles to Fortress Walls Lv.2+ to stop flanking recaptures, and keep your squad leveled up!'
    },
    ja: {
      title: '大名包囲網 ＆ 終盤の大反撃！',
      what: '天下の過半を制したことで、残る敵大名たちが連合して強化！レベル補正や陰陽耐性を得て、前線の城へ大反撃を仕掛けてきます！',
      tip: '前線の城は「城砦Lv.2以上」にしておくと敵の奇襲奪還を防げます。最後まで気を抜かずに統一を目指そう！'
    }
  },
  secret_extra_map: {
    id: 'secret_extra_map',
    icon: '🛸',
    category: 'crisis',
    phases: ['conquest_map', 'battle'],
    en: {
      title: 'Secret Map: Black Ship Fortress!',
      what: 'Storm 7 cyber-fortresses defended by Guard Droids to reach 🗽 Trump Citadel! Peaceful Invites don’t work here — and in the final boss fight, Guard Protocol Droids intercept attacks aimed at Donald Trump!',
      tip: 'Use AoE skills (hitting ALL enemies) or take out the Guard Droids first before focusing Donald Trump!'
    },
    ja: {
      title: '隠し外伝：黒船ドロイド要塞！',
      what: '7つの異国要塞を突破し、最奥の「🗽 トランプ要塞」を目指せ！帰順勧告は不可。ボス戦ではドロイドがトランプへの攻撃をかばいます！',
      tip: '全体攻撃の奥義を使うか、先にガードドロイドを撃破してからトランプ本体を叩こう！'
    }
  }
};

export const BEGINNER_TOPIC_ORDER = Object.keys(BEGINNER_TOPICS);

export const CATEGORY_LABELS = {
  setup: { icon: '👑', en: 'Getting Started', ja: 'はじめの一歩' },
  map: { icon: '🗺️', en: 'World Map', ja: '全国マップ' },
  battle: { icon: '⚔️', en: 'Battles', ja: '合戦バトル' },
  town: { icon: '🍵', en: 'Tea Town', ja: '城下町・茶室' },
  diplomacy: { icon: '🤝', en: 'Diplomacy', ja: '外交・同盟' },
  omyo: { icon: '🔮', en: 'Omyo Magic', ja: '陰陽・評議会' },
  crisis: { icon: '🚨', en: 'Alerts & Bosses', ja: '防衛・大反撃' }
};

// Broadcast a first-encounter IntelliSense topic from ANY component without prop-drilling!
export const notifyBeginnerIntel = (topicId) => {
  if (typeof window === 'undefined' || !topicId || !BEGINNER_TOPICS[topicId]) return;
  window.dispatchEvent(new CustomEvent('shogun-beginner-intel', { detail: { topicId } }));
};

// Open a specific IntelliSense topic immediately on demand (even if already seen)
export const inspectBeginnerIntel = (topicId) => {
  if (typeof window === 'undefined' || !topicId || !BEGINNER_TOPICS[topicId]) return;
  window.dispatchEvent(new CustomEvent('shogun-beginner-intel', { detail: { topicId, force: true } }));
};
