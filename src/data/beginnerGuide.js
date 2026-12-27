// Beginner Mode Spotlight IntelliSense Guide (Ultra-concise, Step-by-Step, Pointing Directly at Real UI Elements!)

export const BEGINNER_STORAGE_KEY = 'shogun_beginner_mode';
export const BEGINNER_SEEN_KEY = 'shogun_beginner_seen_v1';

export const BEGINNER_TOPICS = {
  select_leader: {
    id: 'select_leader',
    icon: '👑',
    category: 'setup',
    phases: ['select_mbti'],
    en: { title: 'Pick Your Hero', what: 'Choose your leader & home castle, or take the 5-question quiz.' },
    ja: { title: '総大将を選ぶ', what: '自分の分身とスタート地点を選びます（5問診断もOK）。' },
    steps: [
      {
        selector: '[data-guide="quiz-btn"]',
        en: { title: '✨ Hero Quiz', text: 'Not sure? Take 5 quick questions to match your samurai!' },
        ja: { title: '✨ 武将診断', text: '迷ったらここから！5問で相性の良い武将を診断。' }
      },
      {
        selector: '[data-guide="leader-card-0"]',
        en: { title: '🏯 Leader & Home', text: 'Or tap any hero. 🏯 shows where you start on Japan.' },
        ja: { title: '🏯 武将と本拠地', text: '直接選んでもOK！🏯がスタート地点です。' }
      }
    ]
  },
  hero_quiz: {
    id: 'hero_quiz',
    icon: '✨',
    category: 'setup',
    phases: ['quiz', 'quiz_result'],
    en: { title: '5-Question Quiz', what: 'Pick what feels right — no wrong answers!' },
    ja: { title: '武将診断', what: '直感で答えよう。どの武将でも天下統一できます！' },
    steps: [
      {
        selector: null,
        en: { title: '✨ Answer 5 Questions', text: 'Pick what fits you — matches your hero & elements!' },
        ja: { title: '✨ 直感で5問回答', text: 'あなたに合う武将と陰陽属性が決まります！' }
      }
    ]
  },
  war_council: {
    id: 'war_council',
    icon: '🧩',
    category: 'setup',
    phases: ['recruit'],
    en: { title: 'Build 5-Hero Squad', what: 'Auto-fill a balanced team in 1 click, then march!' },
    ja: { title: '5名の部隊編成', what: '自動編成でサクッと5名揃えて出陣しよう！' },
    steps: [
      {
        selector: '[data-guide="autofill-balanced"]',
        en: { title: '⚡ 1-Click Squad', text: 'Tap here to build a balanced 5-hero team instantly.' },
        ja: { title: '⚡ ワンクリック編成', text: 'ここを押すだけで5名のバランス部隊が完成！' }
      },
      {
        selector: '[data-guide="deploy-btn"]',
        en: { title: '🚀 Start Campaign', text: 'Once 5/5 heroes are set, tap here to enter Japan!' },
        ja: { title: '🚀 全国マップへ', text: '5人揃ったら、ここから天下統一へ出陣！' }
      }
    ]
  },
  world_map_first: {
    id: 'world_map_first',
    icon: '🗺️',
    category: 'map',
    phases: ['conquest_map'],
    en: { title: 'Map Basics', what: 'Check resources, tap a glowing neighbor castle, or end turn.' },
    ja: { title: '全国マップの基本', what: '資源を見て、光る隣の城を攻めるかターン終了しよう。' },
    steps: [
      {
        selector: '[data-guide="hud-resources"]',
        en: { title: '💰 Clan Resources', text: '🪙 Build · 🍚 March · 🍵 Diplomacy · ✨ Peaceful Invite.' },
        ja: { title: '💰 4つの資源', text: '🪙建設・🍚出陣・🍵外交・✨帰順勧告に使用！' }
      },
      {
        selector: '[data-guide="map-adjacent-enemy"]',
        en: { title: '⚔️ Next Target', text: 'Tap a glowing neighbor castle to battle or invite!' },
        ja: { title: '⚔️ 最初の目標', text: '光る隣の城をタップして攻めてみよう！' }
      },
      {
        selector: '[data-guide="end-turn-btn"]',
        en: { title: '⏭️ End Turn', text: 'Collect 🪙/🍚 income and let rival clans move.' },
        ja: { title: '⏭️ ターン終了', text: '収入を受け取り、次のターンへ進みます。' }
      }
    ]
  },
  select_enemy_castle: {
    id: 'select_enemy_castle',
    icon: '⚔️',
    category: 'map',
    phases: ['conquest_map'],
    en: { title: 'Take a Castle', what: 'Fight live, watch Auto-General, Quick Battle, or Peaceful Invite.' },
    ja: { title: '城の攻略法', what: '手動合戦・おまかせ観戦・即決合戦・帰順勧告から選択！' },
    steps: [
      {
        selector: '[data-guide="battle-mode-toggle"]',
        en: { title: '🎮 Manual vs Auto', text: 'Fight yourself, or switch to Auto-General to watch.' },
        ja: { title: '🎮 手動 ／ おまかせ', text: '自分で戦うか、AI観戦かを選べます。' }
      },
      {
        selector: '[data-guide="march-battle-btn"]',
        en: { title: '⚔️ March to Battle', text: 'Spend 🍚 Rice & 🪙 Gold to attack this castle!' },
        ja: { title: '⚔️ 合戦へ出陣', text: '兵糧🍚と小判🪙を使って出陣します！' }
      },
      {
        selector: '[data-guide="peaceful-invite-btn"]',
        en: { title: '🕊️ Peaceful Invite', text: 'Spend ✨ Sparkles to win this castle with zero fighting!' },
        ja: { title: '🕊️ 帰順勧告', text: '威信✨を使えば戦わずに仲間にできます！' }
      }
    ]
  },
  select_owned_castle: {
    id: 'select_owned_castle',
    icon: '🏯',
    category: 'map',
    phases: ['conquest_map'],
    en: { title: 'Upgrade Your Castle', what: 'Upgrade Walls, Farms/Markets, or train your Guard Captain.' },
    ja: { title: '城の内政・防衛', what: '城砦や城代を強化して、敵や山賊から城を守ろう！' },
    steps: [
      {
        selector: '[data-guide="upgrade-forts-btn"]',
        en: { title: '🏰 Fortress Walls', text: 'Visually upgrades this castle. Lv.2+ blocks flank raids!' },
        ja: { title: '🏰 城砦強化', text: '見た目＆防衛UP！Lv.2以上で敵の奇襲を防止。' }
      },
      {
        selector: '[data-guide="train-captain-btn"]',
        en: { title: '🛡️ Guard Captain', text: 'Defends away castles. Lv.4+ stops Sanzoku bandits!' },
        ja: { title: '🛡️ 城代の鍛錬', text: '留守の城を防衛！Lv.4以上で山賊発生を防止。' }
      }
    ]
  },
  fortress_upgrade: {
    id: 'fortress_upgrade',
    icon: '🏰',
    category: 'map',
    phases: ['conquest_map'],
    en: { title: 'Stronghold Upgraded!', what: 'Upgraded castles gain stone bastions & towers right on the map!' },
    ja: { title: '要塞ビジュアル強化！', what: '強化した城はマップ上で石垣や櫓が豪華になります！' },
    steps: [
      {
        selector: '[data-guide="stronghold-card"]',
        en: { title: '🏰 Stronghold Tier', text: 'Walls Lv.2+ = Flank-Proof · Captain Lv.4+ = Revolt-Proof!' },
        ja: { title: '🏰 要塞レベル', text: '城砦Lv.2で奇襲防止・城代Lv.4で山賊防止！' }
      }
    ]
  },
  rival_diplomacy: {
    id: 'rival_diplomacy',
    icon: '🤝',
    category: 'diplomacy',
    phases: ['conquest_map'],
    en: { title: 'Rival Diplomacy', what: 'Send a Tea Envoy to pause border attacks & cut Invite costs.' },
    ja: { title: '大名外交・停戦', what: '茶の使者で停戦し、帰順コストも軽減！' },
    steps: [
      {
        selector: '[data-guide="tea-envoy-btn"]',
        en: { title: '🍵 Tea Envoy', text: 'Signs a Peace Truce (no raids!) and raises Goodwill.' },
        ja: { title: '🍵 茶の使者', text: '数ターン停戦＆友好度アップで安全を確保！' }
      }
    ]
  },
  first_turn_end: {
    id: 'first_turn_end',
    icon: '📜',
    category: 'map',
    phases: ['conquest_map'],
    en: { title: 'Turn Chronicle', what: 'Review income, rival clan moves & Omyo growth each turn.' },
    ja: { title: 'ターン終了報告', what: '収入・敵大名の動き・陰陽の成長を確認しよう。' },
    steps: [
      {
        selector: '[data-guide="chronicle-close-btn"]',
        en: { title: '📜 Turn Report', text: 'Shows turn income & rival moves. Tap to continue!' },
        ja: { title: '📜 ターン報告', text: '収入と敵大名の動きを確認して次へ進もう！' }
      }
    ]
  },
  first_battle: {
    id: 'first_battle',
    icon: '⚡',
    category: 'battle',
    phases: ['battle'],
    en: { title: 'Battle Controls', what: 'Pick Attack, Defend, or Skill — or toggle AUTO to watch!' },
    ja: { title: '合戦の基本操作', what: '攻撃・防御・奥義を選ぶだけ。オート観戦もOK！' },
    steps: [
      {
        selector: '[data-guide="battle-turn-order"]',
        en: { title: '⏱️ Turn Order', text: 'Leftmost glowing hero acts next.' },
        ja: { title: '⏱️ 行動順', text: '左の黄色い武将が今動く番です。' }
      },
      {
        selector: '[data-guide="battle-actions"]',
        en: { title: '⚔️ Pick Action', text: 'Choose Attack (+MP), Guard, or Skill — then tap a target!' },
        ja: { title: '⚔️ コマンド選択', text: '攻撃・防御・奥義を選び、光る相手をタップ！' }
      },
      {
        selector: '[data-guide="battle-auto-btn"]',
        en: { title: '🤖 Auto & Speed', text: 'Tap AUTO to watch, or 2x to speed up!' },
        ja: { title: '🤖 オート＆倍速', text: '押すだけで自動観戦や2倍速にできます！' }
      }
    ]
  },
  battle_guard_combo: {
    id: 'battle_guard_combo',
    icon: '🛡️',
    category: 'battle',
    phases: ['battle'],
    en: { title: 'Cover & Combos', what: 'Defending Guardians cover allies; 61+ Friendship triggers Combos!' },
    ja: { title: 'かばう＆連携攻撃', what: '守護の防御で味方を守り、絆61以上で連携発動！' },
    steps: [
      {
        selector: '[data-guide="battle-actions"]',
        en: { title: '🛡️ Cover & Combos', text: 'Guardians shield neighbors; high-Wa friends deal bonus combos!' },
        ja: { title: '🛡️ かばう＆連携', text: '守護は隣の味方をかばい、絆が高い仲間と連携攻撃！' }
      }
    ]
  },
  first_victory: {
    id: 'first_victory',
    icon: '🏆',
    category: 'battle',
    phases: ['victory', 'defeat'],
    en: { title: 'Battle Rewards', what: 'Heroes earn EXP every fight; wins capture castles & loot!' },
    ja: { title: '合戦の報酬', what: '戦うだけで経験値UP！勝てば城制圧＆新武将も加入！' },
    steps: [
      {
        selector: null,
        en: { title: '🏆 EXP & Territory', text: 'Your squad levels up! Winning captures the castle & moves HQ.' },
        ja: { title: '🏆 成長と制圧', text: '経験値でレベルUP！勝利すると城を制圧できます。' }
      }
    ]
  },
  tea_town_first: {
    id: 'tea_town_first',
    icon: '🍵',
    category: 'town',
    phases: ['economy', 'tea_house'],
    en: { title: 'Octagon Tea Town', what: 'Place heroes on corners for buffs & play the FREE Tea game!' },
    ja: { title: '八角茶室・城下町', what: '角に武将を置いて強化＆毎ターン無料の茶会を楽しもう！' },
    steps: [
      {
        selector: '[data-guide="tea-corner-0"]',
        en: { title: '🏯 Corner Buffs', text: 'Tap any corner to place heroes for permanent battle buffs!' },
        ja: { title: '🏯 八角バフ配置', text: '角をタップして武将を置くと合戦能力が永続UP！' }
      },
      {
        selector: '[data-guide="tea-festival-btn"]',
        en: { title: '🍵 Free Tea Game', text: 'Play 1 FREE mini-game per turn for resources & Friendship!' },
        ja: { title: '🍵 無料つむ茶会', text: '毎ターン1回無料！資源と絆を一気に増やせます。' }
      },
      {
        selector: '[data-guide="world-map-btn"]',
        en: { title: '🗺️ Back to Map', text: 'Return to Japan anytime you’re ready to march.' },
        ja: { title: '🗺️ 全国マップへ', text: '準備ができたらここからマップへ戻れます。' }
      }
    ]
  },
  tea_minigame: {
    id: 'tea_minigame',
    icon: '🫧',
    category: 'town',
    phases: ['economy', 'tea_house'],
    en: { title: 'Tsum-Tea Mini-Game', what: 'Tap/swipe 2+ matching orbs, then stop in the gold zone!' },
    ja: { title: 'つむ茶の遊び方', what: '同じ玉を2個以上つなげて消し、最後に黄金ゾーンを狙おう！' },
    steps: [
      {
        selector: null,
        en: { title: '🫧 Pop Linked Orbs', text: 'Tap or swipe 2+ matching orbs — bigger chains = Fever!' },
        ja: { title: '🫧 玉をつなげて消そう', text: '同じ色の玉を2個以上なぞるかタップ！大連鎖でフィーバー！' }
      }
    ]
  },
  clan_rules: {
    id: 'clan_rules',
    icon: '📜',
    category: 'town',
    phases: ['economy', 'tea_house'],
    en: { title: 'Clan Rules & Market', what: 'Switch 1 free Rule per turn, or trade Gold/Rice/Tea below.' },
    ja: { title: '国策と市場', what: '1ターン1回無料で国策変更。下で資源交換もできます！' },
    steps: [
      {
        selector: null,
        en: { title: '📜 Rules & Market', text: 'Pick 1 free Rule/turn to boost income, battles, or tea!' },
        ja: { title: '📜 国策＆市場', text: '状況に合う国策を選び、不足資源は市場で交換しよう。' }
      }
    ]
  },
  omyoji_available: {
    id: 'omyoji_available',
    icon: '🔮',
    category: 'omyo',
    phases: ['conquest_map', 'economy'],
    en: { title: 'Hire Omyo-ji!', what: 'Reveals 🔥/❄️ battlefield boosts & rival surges before marching.' },
    ja: { title: '陰陽師を招聘！', what: '戦場の有利🔥・不利❄️と敵の勢いが出陣前に見えます！' },
    steps: [
      {
        selector: '[data-guide="recruit-omyoji-btn"]',
        en: { title: '🔮 Hire Omyo-ji', text: 'Unlocks Omyo Vision — see 🔥 strong & ❄️ weak castles!' },
        ja: { title: '🔮 陰陽師を招聘', text: '押して招聘！有利な🔥の城がひと目で分かります！' }
      }
    ]
  },
  omyo_vision: {
    id: 'omyo_vision',
    icon: '☯️',
    category: 'omyo',
    phases: ['omyo_reveal', 'conquest_map', 'economy'],
    en: { title: 'Omyo Seasons', what: 'Favored elements boost stats & compound your realm’s economy!' },
    ja: { title: '陰陽の巡り', what: '有利属性が戦力と国力を長期的に複利アップします！' },
    steps: [
      {
        selector: null,
        en: { title: '☯️ Magic Seasons', text: '🔥 boosts matching heroes; ❄️ weakens them. Shifts every 2 turns.' },
        ja: { title: '☯️ 陰陽の季節', text: '🔥は強化・❄️は弱化。2ターンごとに巡りが変わります！' }
      }
    ]
  },
  omyo_council: {
    id: 'omyo_council',
    icon: '🏛️',
    category: 'omyo',
    phases: ['conquest_map', 'economy'],
    en: { title: 'Omyo Council', what: 'Runs 3–4 auto-turns (uses fee, upkeep & cooldown).' },
    ja: { title: '陰陽評議会', what: '3〜4ターン自動進行（招集費・維持費・待機あり）。' },
    steps: [
      {
        selector: '[data-guide="omyo-council-btn"]',
        en: { title: '🏛️ Omyo Council', text: 'Delegate 3–4 turns at a time. Pauses on big enemy raids!' },
        ja: { title: '🏛️ 陰陽評議会', text: '数ターン自動進行！大反撃時は自動で一時停止します。' }
      }
    ]
  },
  defense_invasion: {
    id: 'defense_invasion',
    icon: '🚨',
    category: 'crisis',
    phases: ['conquest_map'],
    en: { title: 'Under Attack!', what: 'Fight directly, let Captain defend, or sign a 🍵 Tea Truce.' },
    ja: { title: '敵軍襲来！', what: '直接迎撃・城代防衛・🍵停戦交渉から選ぼう！' },
    steps: [
      {
        selector: '[data-guide="defense-options"]',
        en: { title: '🚨 Defend Castle', text: 'Fight directly, use Guard Captain, or sign a 🍵 Truce!' },
        ja: { title: '🚨 防衛方法を選択', text: '直接迎撃・城代防衛・🍵停戦から選んで守ろう！' }
      }
    ]
  },
  sanzoku_bandits: {
    id: 'sanzoku_bandits',
    icon: '🏴‍☠️',
    category: 'crisis',
    phases: ['conquest_map'],
    en: { title: 'Sanzoku Bandits', what: 'Defeat them in battle! Train Captain to Lv.4+ to prevent.' },
    ja: { title: '山賊発生！', what: '合戦で討伐しよう！城代Lv.4以上で発生を防げます。' },
    steps: [
      {
        selector: null,
        en: { title: '🏴‍☠️ Bandits!', text: 'Beat them in battle — train Captain to Lv.4+ to stop revolts!' },
        ja: { title: '🏴‍☠️ 山賊占拠！', text: '合戦で奪還しよう！城代Lv.4以上で防げます。' }
      }
    ]
  },
  grand_coalition: {
    id: 'grand_coalition',
    icon: '🔥',
    category: 'crisis',
    phases: ['conquest_map'],
    en: { title: 'Grand Coalition!', what: 'Rivals unite & counter-attack! Fortify borders to Walls Lv.2+.' },
    ja: { title: '大名包囲網！', what: '敵が強化され大反撃！前線を城砦Lv.2以上で守ろう。' },
    steps: [
      {
        selector: '[data-guide="coalition-badge"]',
        en: { title: '🔥 Coalition Alert', text: 'Rivals gain catch-up buffs! Upgrade border Walls to Lv.2+.' },
        ja: { title: '🔥 包囲網発動', text: '敵が大幅強化＆大反撃！前線は城砦Lv.2以上が安全。' }
      }
    ]
  },
  secret_extra_map: {
    id: 'secret_extra_map',
    icon: '🛸',
    category: 'crisis',
    phases: ['conquest_map', 'battle'],
    en: { title: 'Black Ship Boss Map', what: 'Defeat Guard Droids first (they shield Trump). No Invites!' },
    ja: { title: '黒船ドロイド要塞', what: 'ドロイドがトランプをかばう！全体攻撃か先に撃破しよう。' },
    steps: [
      {
        selector: '[data-guide="extra-map-badge"]',
        en: { title: '🛸 Secret Boss Map', text: 'Storm 7 forts to 🗽 Trump Citadel! Knock out Guard Droids first.' },
        ja: { title: '🛸 隠し外伝マップ', text: '7要塞を突破せよ！ボス戦はドロイドを先に倒そう。' }
      }
    ]
  }
};

export const BEGINNER_TOPIC_ORDER = Object.keys(BEGINNER_TOPICS);

export const CATEGORY_LABELS = {
  setup: { icon: '👑', en: 'Start', ja: '準備' },
  map: { icon: '🗺️', en: 'Map', ja: 'マップ' },
  battle: { icon: '⚔️', en: 'Battle', ja: '合戦' },
  town: { icon: '🍵', en: 'Town', ja: '茶室' },
  diplomacy: { icon: '🤝', en: 'Diplomacy', ja: '外交' },
  omyo: { icon: '🔮', en: 'Omyo', ja: '陰陽' },
  crisis: { icon: '🚨', en: 'Alerts', ja: '危機' }
};

export const notifyBeginnerIntel = (topicId) => {
  if (typeof window === 'undefined' || !topicId || !BEGINNER_TOPICS[topicId]) return;
  window.dispatchEvent(new CustomEvent('shogun-beginner-intel', { detail: { topicId } }));
};

export const inspectBeginnerIntel = (topicId) => {
  if (typeof window === 'undefined' || !topicId || !BEGINNER_TOPICS[topicId]) return;
  window.dispatchEvent(new CustomEvent('shogun-beginner-intel', { detail: { topicId, force: true } }));
};
