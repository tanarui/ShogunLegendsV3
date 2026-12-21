// Regional Omyo field tilts — selecting a squad matching the region + season gives strong tactical advantage
export const REGION_OMYO_AFFINITY = {
    Kansai: { favored: ['Quality', 'Yield'], disfavored: ['Size'], desc: 'Imperial Culture (Quality & Yield)', jaName: '関西', jaDesc: '都の雅（鉄山・陽恵が有利）' },
    Kinki: { favored: ['Value', 'LowVol'], disfavored: ['Momentum'], desc: 'Mountain Shrines (Value & Low Vol)', jaName: '近畿', jaDesc: '霊峰の社（大地・静水が有利）' },
    Shikoku: { favored: ['Liquidity', 'Yield'], disfavored: ['Quality'], desc: 'Seto Sea Winds (Liquidity & Yield)', jaName: '四国', jaDesc: '瀬戸の潮風（清流・陽恵が有利）' },
    Hokuriku: { favored: ['LowVol', 'Quality'], disfavored: ['Liquidity'], desc: 'Snowy Peaks (Low Vol & Quality)', jaName: '北陸', jaDesc: '雪国の守り（静水・鉄山が有利）' },
    Chubu: { favored: ['Momentum', 'Growth'], disfavored: ['LowVol'], desc: 'Crossroads of War (Momentum & Growth)', jaName: '中部', jaDesc: '天下分け目の激戦地（疾風・龍炎が有利）' },
    Kanto: { favored: ['Size', 'Liquidity'], disfavored: ['Value'], desc: 'Eastern Plains (Size & Liquidity)', jaName: '関東', jaDesc: '関東平野の風（迅雷・清流が有利）' },
    Tohoku: { favored: ['Growth', 'Size'], disfavored: ['Yield'], desc: 'Northern Frontier (Growth & Size)', jaName: '東北', jaDesc: '奥羽の龍風（龍炎・迅雷が有利）' }
};

export const MAP_NODES = [
    // Kansai & West
    { id: 'harima', x: 6, y: 48, name: 'Harima (Hyogo)', jaName: '播磨（兵庫）', baseDifficulty: 2, region: 'Kansai' },
    { id: 'yamashiro', x: 15, y: 55, name: 'Yamashiro (Kyoto)', jaName: '山城（京都）', baseDifficulty: 1, region: 'Kansai' },
    { id: 'settsu', x: 8, y: 65, name: 'Settsu (Osaka)', jaName: '摂津（大阪）', baseDifficulty: 2, region: 'Kansai' },
    { id: 'yamato', x: 18, y: 70, name: 'Yamato (Nara)', jaName: '大和（奈良）', baseDifficulty: 1, region: 'Kansai' },
    { id: 'omi', x: 25, y: 45, name: 'Omi (Shiga)', jaName: '近江（滋賀）', baseDifficulty: 2, region: 'Kansai' },
    // Shikoku & Kinki
    { id: 'awa', x: 6, y: 80, name: 'Awa (Tokushima)', jaName: '阿波（徳島）', baseDifficulty: 3, region: 'Shikoku' },
    { id: 'kii', x: 20, y: 84, name: 'Kii (Wakayama)', jaName: '紀伊（和歌山）', baseDifficulty: 2, region: 'Kinki' },
    { id: 'ise', x: 32, y: 72, name: 'Ise (Mie)', jaName: '伊勢（三重）', baseDifficulty: 2, region: 'Kinki' },
    // Hokuriku
    { id: 'wakasa', x: 17, y: 33, name: 'Wakasa (Obama)', jaName: '若狭（小浜）', baseDifficulty: 2, region: 'Hokuriku' },
    { id: 'echizen', x: 28, y: 25, name: 'Echizen (Fukui)', jaName: '越前（福井）', baseDifficulty: 3, region: 'Hokuriku' },
    { id: 'kaga', x: 43, y: 19, name: 'Kaga (Ishikawa)', jaName: '加賀（石川）', baseDifficulty: 4, region: 'Hokuriku' },
    { id: 'echigo', x: 62, y: 16, name: 'Echigo (Niigata)', jaName: '越後（新潟）', baseDifficulty: 5, region: 'Hokuriku' },
    // Chubu
    { id: 'mino', x: 38, y: 40, name: 'Mino (Gifu)', jaName: '美濃（岐阜）', baseDifficulty: 3, region: 'Chubu' },
    { id: 'owari', x: 41, y: 52, name: 'Owari (Nagoya)', jaName: '尾張（名古屋）', baseDifficulty: 4, region: 'Chubu' },
    { id: 'mikawa', x: 48, y: 63, name: 'Mikawa', jaName: '三河', baseDifficulty: 3, region: 'Chubu' },
    { id: 'totomi', x: 56, y: 67, name: 'Totomi', jaName: '遠江', baseDifficulty: 3, region: 'Chubu' },
    { id: 'shinano', x: 58, y: 34, name: 'Shinano (Nagano)', jaName: '信濃（長野）', baseDifficulty: 5, region: 'Chubu' },
    { id: 'suruga', x: 64, y: 61, name: 'Suruga', jaName: '駿河', baseDifficulty: 4, region: 'Chubu' },
    { id: 'kai', x: 68, y: 47, name: 'Kai (Yamanashi)', jaName: '甲斐（山梨）', baseDifficulty: 6, region: 'Chubu' },
    // Kanto & Tohoku
    { id: 'sagami', x: 78, y: 66, name: 'Sagami (Kanagawa)', jaName: '相模（神奈川）', baseDifficulty: 5, region: 'Kanto' },
    { id: 'musashi', x: 85, y: 52, name: 'Musashi (Edo)', jaName: '武蔵（江戸）', baseDifficulty: 7, region: 'Kanto' },
    { id: 'kozuke', x: 77, y: 34, name: 'Kozuke (Gunma)', jaName: '上野（群馬）', baseDifficulty: 4, region: 'Kanto' },
    { id: 'shimotsuke', x: 85, y: 24, name: 'Shimotsuke (Tochigi)', jaName: '下野（栃木）', baseDifficulty: 4, region: 'Kanto' },
    { id: 'kazusa', x: 92, y: 63, name: 'Kazusa (Chiba)', jaName: '上総（千葉）', baseDifficulty: 3, region: 'Kanto' },
    { id: 'shimosa', x: 94, y: 48, name: 'Shimosa', jaName: '下総', baseDifficulty: 3, region: 'Kanto' },
    { id: 'hitachi', x: 95, y: 34, name: 'Hitachi (Ibaraki)', jaName: '常陸（茨城）', baseDifficulty: 4, region: 'Kanto' },
    { id: 'mutsu', x: 84, y: 11, name: 'Mutsu (Sendai)', jaName: '陸奥（仙台）', baseDifficulty: 5, region: 'Tohoku' }
];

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
    const found = MAP_NODES.find(n => n.id === id);
    return found?.baseDifficulty || 1;
};

export const getProvinceName = (nodeOrId, lang = 'en') => {
    const node = typeof nodeOrId === 'string' ? MAP_NODES.find(n => n.id === nodeOrId) : nodeOrId;
    if (!node) return typeof nodeOrId === 'string' ? nodeOrId : '';
    return lang === 'ja' ? (node.jaName || node.name) : node.name;
};

export const getRegionName = (region, lang = 'en') => {
    const info = REGION_OMYO_AFFINITY[region];
    if (!info) return region;
    return lang === 'ja' ? (info.jaName || region) : region;
};
