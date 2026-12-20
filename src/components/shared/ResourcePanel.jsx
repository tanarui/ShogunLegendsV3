import React, { useState } from 'react';
import { TrendingUp, TrendingDown, ShoppingCart, AlertTriangle, ArrowRight, X } from 'lucide-react';

const ResourcePanel = ({
    resources,
    setResources,
    conquest,
    setConquest,
    setPhase,
    showEndTurn = false,
    onEndTurn
}) => {
    const [notification, setNotification] = useState(null);

    // Show notification and auto-dismiss after 3 seconds
    const showNotification = (message, type = 'info') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 3000);
    };

    // Sell Koku for Gold (10 Koku → 5 Gold)
    const handleSellKoku = () => {
        const kokuToSell = 10;
        const goldGained = 5;

        if (resources.koku < kokuToSell) {
            showNotification(`Not enough Koku! Need ${kokuToSell} Koku to trade.`, 'error');
            return;
        }

        setResources({
            ...resources,
            koku: resources.koku - kokuToSell,
            gold: resources.gold + goldGained
        });

        showNotification(`Traded ${kokuToSell} Koku for ${goldGained} Gold`, 'success');
    };

    // Increase Tax Rate (more Koku income but reduces stability)
    const handleIncreaseTax = () => {
        const stabilityPenalty = 10;
        const currentTaxRate = conquest.taxRate || 1.0;

        if (currentTaxRate >= 2.0) {
            showNotification("Tax rate is already at maximum (200%)!", 'error');
            return;
        }

        if (conquest.stability <= 20) {
            showNotification("Stability too low! Cannot increase taxes further.", 'error');
            return;
        }

        setConquest({
            ...conquest,
            stability: Math.max(0, conquest.stability - stabilityPenalty),
            taxRate: Math.min(2.0, Math.round((currentTaxRate + 0.1) * 10) / 10)
        });

        showNotification(`Tax rate increased to ${Math.round(Math.min(2.0, currentTaxRate + 0.1) * 100)}% (-${stabilityPenalty}% Stability)`, 'success');
    };

    // Lower Tax Rate (less Koku income but increases stability)
    const handleLowerTax = () => {
        const stabilityGain = 5;
        const currentTaxRate = conquest.taxRate || 1.0;

        if (currentTaxRate <= 0.5) {
            showNotification("Tax rate already at minimum (50%)!", 'error');
            return;
        }

        setConquest({
            ...conquest,
            stability: Math.min(100, conquest.stability + stabilityGain),
            taxRate: Math.max(0.5, Math.round((currentTaxRate - 0.1) * 10) / 10)
        });

        showNotification(`Tax rate decreased to ${Math.round(Math.max(0.5, currentTaxRate - 0.1) * 100)}% (+${stabilityGain}% Stability)`, 'success');
    };

    // Buy Tea Leaves with Gold (30 Gold → 1 Tea)
    const handleBuyTea = () => {
        const goldCost = 30;
        const teaGained = 1;

        if (resources.gold < goldCost) {
            showNotification(`Not enough Gold! Need ${goldCost} Gold to buy tea.`, 'error');
            return;
        }

        setResources({
            ...resources,
            gold: resources.gold - goldCost,
            teaLeaves: resources.teaLeaves + teaGained
        });

        showNotification(`Purchased ${teaGained} Tea Leaf for ${goldCost} Gold`, 'success');
    };

    const handleEndTurnClick = () => {
        if (!onEndTurn) return;
        const { kokuIncome, goldIncome = 0, ownedCount, taxRate, aiNotifications } = onEndTurn();
        
        let msg = `Turn ${(conquest.gameTime || 0) + 1} Complete! +${kokuIncome} Koku, +${goldIncome} Gold (${ownedCount} provinces, Tax ${(taxRate * 100).toFixed(0)}%)`;
        if (aiNotifications && aiNotifications.length > 0) {
            msg += '\n' + aiNotifications.join('\n');
        }
        showNotification(msg, 'success');
    };

    return (
        <div className="w-full bg-slate-800/95 border-b border-slate-700 px-6 py-3 backdrop-blur-sm relative">
            {/* Notification Popup */}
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
                {/* Trading Buttons */}
                <div className="flex items-center gap-2">
                    {/* Sell Koku */}
                    <button
                        onClick={handleSellKoku}
                        disabled={resources.koku < 10}
                        className={`px-3 py-2 rounded border transition-all text-xs font-medium ${resources.koku >= 10
                            ? 'bg-blue-900/30 border-blue-500 hover:bg-blue-800/50 text-blue-200'
                            : 'bg-gray-800/30 border-gray-600 cursor-not-allowed opacity-50 text-gray-500'
                            }`}>
                        10 🍚 → 5 🪙
                    </button>

                    {/* Increase Tax */}
                    <button
                        onClick={handleIncreaseTax}
                        disabled={conquest.stability <= 20}
                        className={`px-3 py-2 rounded border transition-all text-xs font-medium ${conquest.stability > 20
                            ? 'bg-yellow-900/30 border-yellow-500 hover:bg-yellow-800/50 text-yellow-200'
                            : 'bg-gray-800/30 border-gray-600 cursor-not-allowed opacity-50 text-gray-500'
                            }`}>
                        <TrendingUp size={12} className="inline mr-1" />
                        Tax+
                    </button>

                    {/* Lower Tax */}
                    <button
                        onClick={handleLowerTax}
                        disabled={(conquest.taxRate || 1.0) <= 0.5}
                        className={`px-3 py-2 rounded border transition-all text-xs font-medium ${(conquest.taxRate || 1.0) > 0.5
                            ? 'bg-green-900/30 border-green-500 hover:bg-green-800/50 text-green-200'
                            : 'bg-gray-800/30 border-gray-600 cursor-not-allowed opacity-50 text-gray-500'
                            }`}>
                        <TrendingDown size={12} className="inline mr-1" />
                        Tax-
                    </button>

                    {/* Buy Tea */}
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

                {/* Status Display */}
                <div className="flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-2">
                        <span className="text-gray-400">Stability:</span>
                        <span className={`font-bold ${conquest.stability > 60 ? 'text-green-400' :
                            conquest.stability > 30 ? 'text-yellow-400' : 'text-red-400'
                            }`}>{conquest.stability}%</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-gray-400">Tax Rate:</span>
                        <span className="font-bold text-blue-400">{((conquest.taxRate || 1.0) * 100).toFixed(0)}%</span>
                    </div>
                </div>

                {/* End Turn Button */}
                {showEndTurn && (
                    <button
                        onClick={handleEndTurnClick}
                        className="bg-green-600 hover:bg-green-500 text-white font-bold px-4 py-2 rounded flex items-center gap-2 transition-colors shadow-lg text-sm">
                        End Turn <ArrowRight size={14} />
                    </button>
                )}
            </div>
        </div>
    );
};

export default ResourcePanel;
