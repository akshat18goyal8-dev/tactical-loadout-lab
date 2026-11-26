import { CheckCircle2, Coins, Lock, Shield, Sparkles } from 'lucide-react'
import { TacticalCard } from '../layout/TacticalCard'
import { SafeImage } from '../shared/SafeImage'
import type { LoadoutRecommendation } from '../../types/roulette'

export function LoadoutBreakdownCard({ loadout, agentName }: { loadout: LoadoutRecommendation; agentName?: string }) {
  const spendRatio =
    loadout.availableCredits > 0 ? Math.min(100, Math.round((loadout.totalSpent / loadout.availableCredits) * 100)) : 0

  return (
    <TacticalCard accent="crimson" className="p-5 space-y-5">
      {/* Header Budget Telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#ff4655]/20 border border-[#ff4655]/40 text-[#ff7380] text-[11px] font-mono-tactical font-bold">
              {loadout.strategy} STRATEGY
            </span>
            <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300 text-[11px] font-mono-tactical">
              {loadout.roundType}
            </span>
            {loadout.ultReady && (
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[11px] font-mono-tactical inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> ULT READY
              </span>
            )}
          </div>
          <h3 className="font-display text-xl font-bold uppercase text-white mt-2">
            {agentName ? `${agentName} — ` : ''}Recommended Tactical Buy
          </h3>
        </div>

        <div className="flex items-center gap-4 text-right">
          <div>
            <div className="text-[10px] font-mono-tactical uppercase text-slate-400">Total Spent</div>
            <div className="font-display text-2xl font-bold text-[#ff4655] flex items-center gap-1 justify-end">
              <Coins className="w-4 h-4" />
              {loadout.totalSpent}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-mono-tactical uppercase text-slate-400">Remaining</div>
            <div className="font-display text-2xl font-bold text-emerald-400">{loadout.remainingCredits}</div>
          </div>
        </div>
      </div>

      {/* Budget Meter */}
      <div className="space-y-1.5">
        <div className="flex justify-between gap-2 text-[11px] font-mono-tactical text-slate-400">
          <span>Credit Allocation ({spendRatio}% used)</span>
          <span>Budget Cap: {loadout.availableCredits} CR</span>
        </div>
        <div className="h-2 rounded-full bg-black/60 overflow-hidden border border-white/10">
          <div
            className="h-full bg-gradient-to-r from-[#ff4655] to-amber-400 transition-all duration-300"
            style={{ width: `${spendRatio}%` }}
          />
        </div>
      </div>

      {/* Weapons + Armor Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Primary */}
        <div className="rounded-xl bg-black/40 border border-white/10 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] font-mono-tactical uppercase text-slate-400">
            <span>Primary Firearm</span>
            <span className="text-white">
              {loadout.primaryWeapon ? (loadout.primaryWeapon.alreadyOwned ? 'OWNED (0 CR)' : `${loadout.primaryWeapon.cost} CR`) : 'SKIPPED'}
            </span>
          </div>
          {loadout.primaryWeapon ? (
            <div className="my-3 flex flex-col items-center">
              <SafeImage
                src={loadout.primaryWeapon.displayIcon}
                alt={loadout.primaryWeapon.displayName}
                className="h-14 w-full object-contain drop-shadow-[0_4px_14px_rgba(255,70,85,0.2)]"
              />
              <div className="mt-2 font-display text-lg font-bold text-white uppercase">
                {loadout.primaryWeapon.displayName}
              </div>
              <div className="text-[11px] text-slate-400">{loadout.primaryWeapon.category}</div>
            </div>
          ) : (
            <div className="my-6 text-center text-xs text-slate-500">Save / Sidearm Round — No Primary</div>
          )}
        </div>

        {/* Sidearm */}
        <div className="rounded-xl bg-black/40 border border-white/10 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] font-mono-tactical uppercase text-slate-400">
            <span>Sidearm</span>
            <span className="text-white">
              {loadout.sidearm.alreadyOwned ? 'OWNED / FREE' : `${loadout.sidearm.cost} CR`}
            </span>
          </div>
          <div className="my-3 flex flex-col items-center">
            <SafeImage
              src={loadout.sidearm.displayIcon}
              alt={loadout.sidearm.displayName}
              className="h-12 w-full object-contain"
            />
            <div className="mt-2 font-display text-lg font-bold text-white uppercase">{loadout.sidearm.displayName}</div>
            <div className="text-[11px] text-slate-400">Secondary Slot</div>
          </div>
        </div>

        {/* Shield */}
        <div className="rounded-xl bg-black/40 border border-white/10 p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] font-mono-tactical uppercase text-slate-400">
            <span>Armor / Shield</span>
            <span className="text-white">{loadout.shield.cost} CR</span>
          </div>
          <div className="my-3 flex flex-col items-center">
            {loadout.shield.displayIcon ? (
              <SafeImage src={loadout.shield.displayIcon} alt={loadout.shield.displayName} className="h-12 w-12 object-contain" />
            ) : (
              <Shield className="w-10 h-10 text-slate-600 my-1" />
            )}
            <div className="mt-2 font-display text-lg font-bold text-white uppercase">{loadout.shield.displayName}</div>
            <div className="text-[11px] text-slate-400">Defensive Gear</div>
          </div>
        </div>
      </div>

      {/* Ability Breakdown */}
      <div>
        <div className="text-[11px] font-mono-tactical uppercase tracking-wider text-slate-400 mb-2">
          Ability Purchase Breakdown
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {loadout.abilities.map((ab) => (
            <div
              key={ab.slot}
              className={`rounded-lg p-3 border flex items-center gap-3 ${
                !ab.allowed
                  ? 'bg-red-950/25 border-red-500/30 opacity-65'
                  : ab.recommendedCharges > 0
                  ? 'bg-white/5 border-white/15'
                  : 'bg-black/30 border-white/5 opacity-75'
              }`}
            >
              {ab.displayIcon ? (
                <img src={ab.displayIcon} alt={ab.displayName} className="w-8 h-8 object-contain shrink-0" />
              ) : (
                <div className="w-8 h-8 rounded bg-white/10 flex items-center justify-center text-[10px] font-mono-tactical">
                  {ab.keybind}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-white truncate">{ab.displayName}</span>
                  {!ab.allowed && <Lock className="w-3 h-3 text-red-400 shrink-0" />}
                </div>
                <div className="text-[10px] font-mono-tactical text-slate-400 mt-0.5">
                  [{ab.keybind}] {ab.isUltimate ? (ab.recommendedCharges ? 'READY' : 'CHARGING') : `${ab.recommendedCharges}/${ab.maxCharges} charges`}
                </div>
                <div className="text-[11px] font-mono-tactical text-[#ff7380]">
                  {!ab.allowed ? 'RESTRICTED' : ab.totalCost === 0 ? '0 CR' : `${ab.totalCost} CR`}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Reasoning */}
      {loadout.reasoning.length > 0 && (
        <div className="rounded-lg bg-black/40 border border-white/10 p-3.5 space-y-1.5">
          <div className="text-[10px] font-mono-tactical uppercase tracking-wider text-cyan-300">
            Tactical Economy Breakdown
          </div>
          {loadout.reasoning.map((line, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-slate-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>{line}</span>
            </div>
          ))}
        </div>
      )}
    </TacticalCard>
  )
}
