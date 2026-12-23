// Regional Omyo field tilts — selecting a squad matching the region + season gives strong tactical advantage
export const REGION_OMYO_AFFINITY = {
    Kansai: { favored: ['Quality', 'Yield'], disfavored: ['Size'], desc: 'Imperial Culture (Quality & Yield)', jaName: '関西', jaDesc: '都の雅（鉄山・陽恵が有利）' },
    Kinki: { favored: ['Value', 'LowVol'], disfavored: ['Momentum'], desc: 'Mountain Shrines (Value & Low Vol)', jaName: '近畿', jaDesc: '霊峰の社（大地・静水が有利）' },
    Shikoku: { favored: ['Liquidity', 'Yield'], disfavored: ['Quality'], desc: 'Seto Sea Winds (Liquidity & Yield)', jaName: '四国', jaDesc: '瀬戸の潮風（清流・陽恵が有利）' },
    Hokuriku: { favored: ['LowVol', 'Quality'], disfavored: ['Liquidity'], desc: 'Snowy Peaks (Low Vol & Quality)', jaName: '北陸', jaDesc: '雪国の守り（静水・鉄山が有利）' },
    Chubu: { favored: ['Momentum', 'Growth'], disfavored: ['LowVol'], desc: 'Crossroads of War (Momentum & Growth)', jaName: '中部', jaDesc: '天下分け目の激戦地（疾風・龍炎が有利）' },
    Kanto: { favored: ['Size', 'Liquidity'], disfavored: ['Value'], desc: 'Eastern Plains (Size & Liquidity)', jaName: '関東', jaDesc: '関東平野の風（迅雷・清流が有利）' },
    Tohoku: { favored: ['Growth', 'Size'], disfavored: ['Yield'], desc: 'Northern Frontier (Growth & Size)', jaName: '東北', jaDesc: '奥羽の龍風（龍炎・迅雷が有利）' },
    BlackShip: { favored: ['Growth', 'Momentum'], disfavored: ['Yield'], desc: 'Black Ship Fortress (Growth & Momentum)', jaName: '黒船要塞', jaDesc: '異国の鉄砦（龍炎・疾風が有利）' }
};

export const MAP_NODES = [
    // Kansai & West
    { id: 'harima', x: 6, y: 46, name: 'Harima (Hyogo)', jaName: '播磨（兵庫）', baseDifficulty: 2, region: 'Kansai', labelPos: 'top' },
    { id: 'yamashiro', x: 17, y: 54, name: 'Yamashiro (Kyoto)', jaName: '山城（京都）', baseDifficulty: 1, region: 'Kansai', labelPos: 'top' },
    { id: 'settsu', x: 7, y: 63, name: 'Settsu (Osaka)', jaName: '摂津（大阪）', baseDifficulty: 2, region: 'Kansai', labelPos: 'bottom' },
    { id: 'yamato', x: 19, y: 70, name: 'Yamato (Nara)', jaName: '大和（奈良）', baseDifficulty: 1, region: 'Kansai', labelPos: 'bottom' },
    { id: 'omi', x: 26, y: 44, name: 'Omi (Shiga)', jaName: '近江（滋賀）', baseDifficulty: 2, region: 'Kansai', labelPos: 'bottom' },
    // Shikoku & Kinki
    { id: 'awa', x: 6, y: 82, name: 'Awa (Tokushima)', jaName: '阿波（徳島）', baseDifficulty: 3, region: 'Shikoku', labelPos: 'bottom' },
    { id: 'kii', x: 20, y: 86, name: 'Kii (Wakayama)', jaName: '紀伊（和歌山）', baseDifficulty: 2, region: 'Kinki', labelPos: 'bottom' },
    { id: 'ise', x: 33, y: 74, name: 'Ise (Mie)', jaName: '伊勢（三重）', baseDifficulty: 2, region: 'Kinki', labelPos: 'bottom' },
    // Hokuriku
    { id: 'wakasa', x: 17, y: 31, name: 'Wakasa (Obama)', jaName: '若狭（小浜）', baseDifficulty: 2, region: 'Hokuriku', labelPos: 'top' },
    { id: 'echizen', x: 29, y: 24, name: 'Echizen (Fukui)', jaName: '越前（福井）', baseDifficulty: 3, region: 'Hokuriku', labelPos: 'top' },
    { id: 'kaga', x: 44, y: 18, name: 'Kaga (Ishikawa)', jaName: '加賀（石川）', baseDifficulty: 4, region: 'Hokuriku', labelPos: 'top' },
    { id: 'echigo', x: 62, y: 15, name: 'Echigo (Niigata)', jaName: '越後（新潟）', baseDifficulty: 5, region: 'Hokuriku', labelPos: 'top' },
    // Chubu
    { id: 'mino', x: 39, y: 38, name: 'Mino (Gifu)', jaName: '美濃（岐阜）', baseDifficulty: 3, region: 'Chubu', labelPos: 'top' },
    { id: 'owari', x: 41, y: 53, name: 'Owari (Nagoya)', jaName: '尾張（名古屋）', baseDifficulty: 4, region: 'Chubu', labelPos: 'bottom' },
    { id: 'mikawa', x: 48, y: 65, name: 'Mikawa', jaName: '三河', baseDifficulty: 3, region: 'Chubu', labelPos: 'bottom' },
    { id: 'totomi', x: 56, y: 74, name: 'Totomi', jaName: '遠江', baseDifficulty: 3, region: 'Chubu', labelPos: 'bottom' },
    { id: 'shinano', x: 58, y: 33, name: 'Shinano (Nagano)', jaName: '信濃（長野）', baseDifficulty: 5, region: 'Chubu', labelPos: 'top' },
    { id: 'suruga', x: 65, y: 61, name: 'Suruga', jaName: '駿河', baseDifficulty: 4, region: 'Chubu', labelPos: 'bottom' },
    { id: 'kai', x: 67, y: 46, name: 'Kai (Yamanashi)', jaName: '甲斐（山梨）', baseDifficulty: 6, region: 'Chubu', labelPos: 'top' },
    // Kanto & Tohoku
    { id: 'sagami', x: 77, y: 69, name: 'Sagami (Kanagawa)', jaName: '相模（神奈川）', baseDifficulty: 5, region: 'Kanto', labelPos: 'bottom' },
    { id: 'musashi', x: 83, y: 52, name: 'Musashi (Edo)', jaName: '武蔵（江戸）', baseDifficulty: 7, region: 'Kanto', labelPos: 'top' },
    { id: 'kozuke', x: 75, y: 33, name: 'Kozuke (Gunma)', jaName: '上野（群馬）', baseDifficulty: 4, region: 'Kanto', labelPos: 'top' },
    { id: 'shimotsuke', x: 86, y: 23, name: 'Shimotsuke (Tochigi)', jaName: '下野（栃木）', baseDifficulty: 4, region: 'Kanto', labelPos: 'top' },
    { id: 'kazusa', x: 91, y: 66, name: 'Kazusa (Chiba)', jaName: '上総（千葉）', baseDifficulty: 3, region: 'Kanto', labelPos: 'bottom' },
    { id: 'shimosa', x: 94, y: 50, name: 'Shimosa', jaName: '下総', baseDifficulty: 3, region: 'Kanto', labelPos: 'bottom' },
    { id: 'hitachi', x: 95, y: 34, name: 'Hitachi (Ibaraki)', jaName: '常陸（茨城）', baseDifficulty: 4, region: 'Kanto', labelPos: 'top' },
    { id: 'mutsu', x: 83, y: 10, name: 'Mutsu (Sendai)', jaName: '陸奥（仙台）', baseDifficulty: 5, region: 'Tohoku', labelPos: 'top' }
];

// SECRET POST-CONQUEST EXTRA MAP: Black Ship Fortress — Donald Trump & The Droids!
export const TRUMP_EXTRA_NODES = [
    { id: 'landing_cove', x: 12, y: 54, name: 'Landing Cove', jaName: '上陸拠点', baseDifficulty: 1, region: 'Kansai', labelPos: 'bottom' },
    { id: 'tariff_gate', x: 30, y: 36, name: 'Tariff Sea Gate', jaName: '関税の海門', baseDifficulty: 4, region: 'BlackShip', labelPos: 'top' },
    { id: 'drone_pier', x: 30, y: 72, name: 'Droid Pier', jaName: 'ドロイド桟橋', baseDifficulty: 4, region: 'BlackShip', labelPos: 'bottom' },
    { id: 'golden_tower', x: 52, y: 52, name: 'Golden Tower', jaName: '黄金の塔', baseDifficulty: 5, region: 'BlackShip', labelPos: 'top' },
    { id: 'droid_foundry', x: 70, y: 32, name: 'Droid Foundry', jaName: 'ドロイド工廠', baseDifficulty: 6, region: 'BlackShip', labelPos: 'top' },
    { id: 'cyber_wall', x: 70, y: 72, name: 'Iron Border Wall', jaName: '鉄壁の国境壁', baseDifficulty: 6, region: 'BlackShip', labelPos: 'bottom' },
    { id: 'trump_citadel', x: 88, y: 52, name: '🗽 Trump Citadel', jaName: '🗽 トランプ要塞', baseDifficulty: 7, region: 'BlackShip', isSecretBoss: true, labelPos: 'top' }
];

export const getActiveMapNodes = (conquest = null) => {
    return conquest?.mapMode === 'trump_extra' ? TRUMP_EXTRA_NODES : MAP_NODES;
};

const ALL_KNOWN_NODES = [...MAP_NODES, ...TRUMP_EXTRA_NODES];

// Generate randomized province tiers each campaign so every map feels fresh!
export const generateRandomizedNodeTiers = () => {
    const tiers = {};
    MAP_NODES.forEach(node => {
        const r = Math.random();
        let delta = 0;
        if (r < 0.08) delta = -2;
        else if (r < 0.34) delta = -1;
        else if (r < 0.66) delta = 0;
        else if (r < 0.92) delta = 1;
        else delta = 2;
        tiers[node.id] = Math.max(1, Math.min(7, (node.baseDifficulty || 1) + delta));
    });
    return tiers;
};

export const getNodeTier = (nodeOrId, nodeTiers = null) => {
    const id = typeof nodeOrId === 'string' ? nodeOrId : nodeOrId?.id;
    if (id && nodeTiers && typeof nodeTiers[id] === 'number') {
        return nodeTiers[id];
    }
    if (typeof nodeOrId === 'object' && nodeOrId?.baseDifficulty) return nodeOrId.baseDifficulty;
    const found = ALL_KNOWN_NODES.find(n => n.id === id);
    return found?.baseDifficulty || 1;
};

export const getProvinceName = (nodeOrId, lang = 'en') => {
    const node = typeof nodeOrId === 'string' ? ALL_KNOWN_NODES.find(n => n.id === nodeOrId) : nodeOrId;
    if (!node) return typeof nodeOrId === 'string' ? nodeOrId : '';
    return lang === 'ja' ? (node.jaName || node.name) : node.name;
};

export const getShortProvinceName = (nodeOrId, lang = 'en') => {
    const full = getProvinceName(nodeOrId, lang);
    return full.replace(/\s*\([^)]*\)\s*/g, '').replace(/（[^）]*）/g, '').trim();
};

export const getRegionName = (region, lang = 'en') => {
    const info = REGION_OMYO_AFFINITY[region];
    if (!info) return region;
    return lang === 'ja' ? (info.jaName || region) : region;
};

// Map graph adjacency distance threshold (all 27 provinces form a single connected graph)
export const MAP_ADJ_DIST = 25;

const getNodeObj = (nodeOrId) => {
    if (!nodeOrId) return null;
    if (typeof nodeOrId === 'string') return ALL_KNOWN_NODES.find(n => n.id === nodeOrId) || null;
    return nodeOrId;
};

export const areNodesAdjacent = (aOrId, bOrId) => {
    const a = getNodeObj(aOrId);
    const b = getNodeObj(bOrId);
    if (!a || !b || a.id === b.id) return false;
    const isExtra = TRUMP_EXTRA_NODES.some(n => n.id === a.id) && TRUMP_EXTRA_NODES.some(n => n.id === b.id);
    const threshold = isExtra ? 30 : MAP_ADJ_DIST;
    return Math.hypot(a.x - b.x, a.y - b.y) < threshold;
};

export const getAdjacentNodeIds = (nodeOrId) => {
    const src = getNodeObj(nodeOrId);
    if (!src) return [];
    const isExtra = TRUMP_EXTRA_NODES.some(n => n.id === src.id);
    const pool = isExtra ? TRUMP_EXTRA_NODES : MAP_NODES;
    const threshold = isExtra ? 30 : MAP_ADJ_DIST;
    return pool
        .filter(n => n.id !== src.id && Math.hypot(n.x - src.x, n.y - src.y) < threshold)
        .map(n => n.id);
};

// BFS helper: returns the immediate 1-hop neighbor ID from `fromId` on the shortest path to any node matching `targetPredicate`.
// Optional `canTraverse(nodeId)` restricts intermediate stepping nodes (e.g. moving only through owned territory).
export const getShortestPathNextStep = (fromId, targetPredicate, canTraverse = null) => {
    if (!fromId || !targetPredicate) return null;
    const visited = new Set([fromId]);
    const queue = [];
    for (const nb of getAdjacentNodeIds(fromId)) {
        if (targetPredicate(nb)) return nb;
        if (!canTraverse || canTraverse(nb)) {
            visited.add(nb);
            queue.push({ id: nb, firstStep: nb });
        }
    }
    while (queue.length > 0) {
        const cur = queue.shift();
        for (const nb of getAdjacentNodeIds(cur.id)) {
            if (visited.has(nb)) continue;
            if (targetPredicate(nb)) return cur.firstStep;
            if (!canTraverse || canTraverse(nb)) {
                visited.add(nb);
                queue.push({ id: nb, firstStep: cur.firstStep });
            }
        }
    }
    return null;
};
