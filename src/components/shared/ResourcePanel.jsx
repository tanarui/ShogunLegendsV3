import React, { useState } from 'react';
import { TrendingUp, TrendingDown, ArrowRight, X } from 'lucide-react';

const ResourcePanel = ({
    language = 'en',
    resources,
    setResources,
    conquest,
    setConquest,
    showEndTurn = false,
    onEndTurn
}) => {
    const [notification, setNotification] = useState(null);
    const isJa = language === 'ja';

    const showNotification = (message, type = 'info') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 3000);
    };

    const handleSellKoku = () => {
        const kokuToSell = 10;
        const goldGained = 5;

        if (resources.koku < kokuToSell) {
            showNotification(isJa ? `兵糧が${kokuToSell}🍚足りません。` : `Not enough Koku! Need ${kokuToSell} Koku to trade.`, 'error');
            return;
        }

        setResources({
            ...resources,
            koku: resources.koku - kokuToSell,
            gold: resources.gold + goldGained
        });

        showNotification(isJa ? `兵糧${kokuToSell}🍚を売却し、小判${goldGained}🪙を得た。` : `Traded ${kokuToSell} Koku for ${goldGained} Gold`, 'success');
    };

    const handleIncreaseTax = () => {
        const stabilityPenalty = 10;
        const currentTaxRate = conquest.taxRate || 1.0;

        if (currentTaxRate >= 2.0) {
            showNotification(isJa ? '年貢率はすでに最大（200%）です！' : 'Tax rate is already at maximum (200%)!', 'error');
            return;
        }

        if (conquest.stability <= 20) {
            showNotification(isJa ? '民心が低すぎるため、これ以上の増税はできません。' : 'Stability too low! Cannot increase taxes further.', 'error');
            return;
        }

        setConquest({
            ...conquest,
            stability: Math.max(0, conquest.stability - stabilityPenalty),
            taxRate: Math.min(2.0, Math.round((currentTaxRate + 0.1) * 10) / 10)
        });

        showNotification(isJa
            ? `年貢率を${Math.round(Math.min(2.0, currentTaxRate + 0.1) * 100)}%に引き上げた（民心-${stabilityPenalty}%）`
            : `Tax rate increased to ${Math.round(Math.min(2.0, currentTaxRate + 0.1) * 100)}% (-${stabilityPenalty}% Stability)`, 'success');
    };

    const handleLowerTax = () => {
        const stabilityGain = 5;
        const currentTaxRate = conquest.taxRate || 1.0;

        if (currentTaxRate <= 0.5) {
            showNotification(isJa ? '年貢率はすでに最小（50%）です！' : 'Tax rate already at minimum (50%)!', 'error');
            return;
        }

        setConquest({
            ...conquest,
            stability: Math.min(100, conquest.stability + stabilityGain),
            taxRate: Math.max(0.5, Math.round((currentTaxRate - 0.1) * 10) / 10)
        });

        showNotification(isJa
            ? `年貢率を${Math.round(Math.max(0.5, currentTaxRate - 0.1) * 100)}%に引き下げた（民心+${stabilityGain}%）`
            : `Tax rate decreased to ${Math.round(Math.max(0.5, currentTaxRate - 0.1) * 100)}% (+${stabilityGain}% Stability)`, 'success');
    };

    const handleBuyTea = () => {
        const goldCost = 30;
        const teaGained = 1;

        if (resources.gold < goldCost) {
            showNotification(isJa ? `茶葉の購入には小判${goldCost}🪙が必要です。` : `Not enough Gold! Need ${goldCost} Gold to buy tea.`, 'error');
            return;
        }

        setResources({
            ...resources,
            gold: resources.gold - goldCost,
            teaLeaves: resources.teaLeaves + teaGained
        });

        showNotification(isJa ? `小判${goldCost}🪙で茶葉${teaGained}🍵を仕入れた！` : `Purchased ${teaGained} Tea Leaf for ${goldCost} Gold`, 'success');
    };

    const handleEndTurnClick = () => {
        if (!onEndTurn) return;
        const { kokuIncome, goldIncome = 0, ownedCount, taxRate, aiNotifications } = onEndTurn();

        let msg = isJa
            ? `${(conquest.gameTime || 0) + 1}ターン完了！ +${kokuIncome}🍚・+${goldIncome}🪙（${ownedCount}カ国・年貢${(taxRate * 100).toFixed(0)}%）`
            : `Turn ${(conquest.gameTime || 0) + 1} Complete! +${kokuIncome} Koku, +${goldIncome} Gold (${ownedCount} provinces, Tax ${(taxRate * 100).toFixed(0)}%)`;
        if (aiNotifications && aiNotifications.length > 0) {
            msg += '\n' + aiNotifications.join('\n');
        }
        showNotification(msg, 'success');
    };

    return (
        <div className="w-full bg-slate-800/95 border-b border-slate-700 px-6 py-3 backdrop-blur-sm relative">
            {notification && (
                <div className={`absolute top-full left-1/2 transform -translate-x-1/2 mt-2 z-50 px-4 py-3 rounded-lg shadow-2xl border-2 flex items-start gap-2 min-w-[300px] animate-in slide-in-from-top ${notification.type === 'error'
                        ? 'bg-red-900/95 border-red-500 text-red-100'
                        : 'bg-green-900/95 border-green-500 text-green-100'
                    }`}>
                    <div className="flex-1 whitespace-pre-line text-sm font-medium">{notification.message}</div>
                    <button
                        onClick={() => setNotification(null)}
                        className="text-white/80 hover:text-white transition-colors">
                        <X size={16} />
                    </button>
                </div>
            )}

            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                    <button
                        onClick={handleSellKoku}
                        disabled={resources.koku < 10}
                        className={`px-3 py-2 rounded border transition-all text-xs font-medium ${resources.koku >= 10
                            ? 'bg-blue-900/30 border-blue-500 hover:bg-blue-800/50 text-blue-200'
                            : 'bg-gray-800/30 border-gray-600 cursor-not-allowed opacity-50 text-gray-500'
                            }`}>
                        10 🍚 → 5 🪙
                    </button>

                    <button
                        onClick={handleIncreaseTax}
                        disabled={conquest.stability <= 20}
                        className={`px-3 py-2 rounded border transition-all text-xs font-medium ${conquest.stability > 20
                            ? 'bg-yellow-900/30 border-yellow-500 hover:bg-yellow-800/50 text-yellow-200'
                            : 'bg-gray-800/30 border-gray-600 cursor-not-allowed opacity-50 text-gray-500'
                            }`}>
                        <TrendingUp size={12} className="inline mr-1" />
                        {isJa ? '増税' : 'Tax+'}
                    </button>

                    <button
                        onClick={handleLowerTax}
                        disabled={(conquest.taxRate || 1.0) <= 0.5}
                        className={`px-3 py-2 rounded border transition-all text-xs font-medium ${(conquest.taxRate || 1.0) > 0.5
                            ? 'bg-green-900/30 border-green-500 hover:bg-green-800/50 text-green-200'
                            : 'bg-gray-800/30 border-gray-600 cursor-not-allowed opacity-50 text-gray-500'
                            }`}>
                        <TrendingDown size={12} className="inline mr-1" />
                        {isJa ? '減税' : 'Tax-'}
                    </button>

                    <button
                        onClick={handleBuyTea}
                        disabled={resources.gold < 30}
                        className={`px-3 py-2 rounded border transition-all text-xs font-medium ${resources.gold >= 30
                            ? 'bg-purple-900/30 border-purple-500 hover:bg-purple-800/50 text-purple-200'
                            : 'bg-gray-800/30 border-gray-600 cursor-not-allowed opacity-50 text-gray-500'
                            }`}>
                        30 🪙 → 1 🍵
                    </button>
                </div>

                <div className="flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-2">
                        <span className="text-gray-400">{isJa ? '民心：' : 'Stability:'}</span>
                        <span className={`font-bold ${conquest.stability > 60 ? 'text-green-400' :
                            conquest.stability > 30 ? 'text-yellow-400' : 'text-red-400'
                            }`}>{conquest.stability}%</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-gray-400">{isJa ? '年貢率：' : 'Tax Rate:'}</span>
                        <span className="font-bold text-blue-400">{((conquest.taxRate || 1.0) * 100).toFixed(0)}%</span>
                    </div>
                </div>

                {showEndTurn && (
                    <button
                        onClick={handleEndTurnClick}
                        className="bg-green-600 hover:bg-green-500 text-white font-bold px-4 py-2 rounded flex items-center gap-2 transition-colors shadow-lg text-sm">
                        {isJa ? 'ターン終了' : 'End Turn'} <ArrowRight size={14} />
                    </button>
                )}
            </div>
        </div>
    );
};

export default ResourcePanel;
