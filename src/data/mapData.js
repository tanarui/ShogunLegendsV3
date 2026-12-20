// Regional Omyo field tilts — selecting a squad matching the region + season gives strong tactical advantage
export const REGION_OMYO_AFFINITY = {
    Kansai: { favored: ['Quality', 'Yield'], disfavored: ['Size'], desc: 'Imperial Culture (Quality & Yield)' },
    Kinki: { favored: ['Value', 'LowVol'], disfavored: ['Momentum'], desc: 'Mountain Shrines (Value & Low Vol)' },
    Hokuriku: { favored: ['LowVol', 'Quality'], disfavored: ['Liquidity'], desc: 'Snowy Peaks (Low Vol & Quality)' },
    Chubu: { favored: ['Momentum', 'Growth'], disfavored: ['LowVol'], desc: 'Crossroads of War (Momentum & Growth)' },
    Kanto: { favored: ['Size', 'Liquidity'], disfavored: ['Value'], desc: 'Eastern Plains (Size & Liquidity)' }
};

export const MAP_NODES = [
    { id: 'yamashiro', x: 15, y: 55, name: 'Yamashiro (Kyoto)', baseDifficulty: 1, region: 'Kansai' },
    { id: 'settsu', x: 8, y: 65, name: 'Settsu (Osaka)', baseDifficulty: 2, region: 'Kansai' },
    { id: 'yamato', x: 18, y: 70, name: 'Yamato (Nara)', baseDifficulty: 1, region: 'Kansai' },
    { id: 'omi', x: 25, y: 45, name: 'Omi (Shiga)', baseDifficulty: 2, region: 'Kansai' },
    { id: 'echizen', x: 28, y: 25, name: 'Echizen (Fukui)', baseDifficulty: 3, region: 'Hokuriku' },
    { id: 'ise', x: 32, y: 72, name: 'Ise (Mie)', baseDifficulty: 2, region: 'Kinki' },
    { id: 'mino', x: 38, y: 40, name: 'Mino (Gifu)', baseDifficulty: 3, region: 'Chubu' },
    { id: 'owari', x: 41, y: 52, name: 'Owari (Nagoya)', baseDifficulty: 4, region: 'Chubu' },
    { id: 'mikawa', x: 48, y: 63, name: 'Mikawa', baseDifficulty: 3, region: 'Chubu' },
    { id: 'totomi', x: 56, y: 67, name: 'Totomi', baseDifficulty: 3, region: 'Chubu' },
    { id: 'shinano', x: 58, y: 34, name: 'Shinano (Nagano)', baseDifficulty: 5, region: 'Chubu' },
    { id: 'suruga', x: 64, y: 61, name: 'Suruga', baseDifficulty: 4, region: 'Chubu' },
    { id: 'kai', x: 68, y: 47, name: 'Kai (Yamanashi)', baseDifficulty: 6, region: 'Chubu' },
    { id: 'sagami', x: 78, y: 66, name: 'Sagami (Kanagawa)', baseDifficulty: 5, region: 'Kanto' },
    { id: 'musashi', x: 85, y: 52, name: 'Musashi (Edo)', baseDifficulty: 7, region: 'Kanto' },
    { id: 'kozuke', x: 77, y: 34, name: 'Kozuke (Gunma)', baseDifficulty: 4, region: 'Kanto' },
    { id: 'shimotsuke', x: 85, y: 24, name: 'Shimotsuke (Tochigi)', baseDifficulty: 4, region: 'Kanto' },
    { id: 'kazusa', x: 92, y: 63, name: 'Kazusa (Chiba)', baseDifficulty: 3, region: 'Kanto' },
    { id: 'shimosa', x: 94, y: 48, name: 'Shimosa', baseDifficulty: 3, region: 'Kanto' },
    { id: 'hitachi', x: 95, y: 34, name: 'Hitachi (Ibaraki)', baseDifficulty: 4, region: 'Kanto' }
];
