import React, { useEffect, useState } from 'react';
import { Calculator, RotateCcw, X } from 'lucide-react';
import type { Dog, DogRegion, DogSize } from '../types';

interface AdoptionCostCalculatorProps {
  dogs: Dog[];
  favorites: string[];
  initialDogId?: string | null;
  onClose?: () => void;
}

const NZ_COUNCILS = [
  { id: 'auckland', label: 'Auckland Council (Desexed)', fee: 110, regionMatch: 'Auckland' },
  { id: 'hamilton', label: 'Hamilton City Council (Desexed)', fee: 95, regionMatch: 'Hamilton' },
  { id: 'tauranga', label: 'Tauranga City Council (Desexed)', fee: 98, regionMatch: 'Bay of Plenty' },
  { id: 'whangarei', label: 'Whangārei District Council (Desexed)', fee: 88, regionMatch: 'Northland' },
  { id: 'wellington', label: 'Wellington City Council (Desexed)', fee: 129, regionMatch: 'Wellington' },
  { id: 'christchurch', label: 'Christchurch City Council (Desexed)', fee: 105, regionMatch: 'Christchurch' },
] as const;

function mapRegionToCouncil(region: DogRegion): string {
  if (region.includes('Hamilton')) return 'hamilton';
  if (region.includes('Tauranga')) return 'tauranga';
  if (region.includes('Whangārei')) return 'whangarei';
  if (region.includes('Wellington')) return 'wellington';
  if (region.includes('Christchurch')) return 'christchurch';
  return 'auckland';
}

export const AdoptionCostCalculator: React.FC<AdoptionCostCalculatorProps> = ({
  dogs,
  favorites,
  initialDogId,
  onClose,
}) => {
  const defaultDog =
    dogs.find((d) => d.id === initialDogId) ??
    dogs.find((d) => favorites.includes(d.id)) ??
    dogs[0] ??
    null;

  const [selectedDogId, setSelectedDogId] = useState<string>(defaultDog?.id ?? 'custom');
  const [adoptionFee, setAdoptionFee] = useState<number>(defaultDog?.feeNum ?? 400);
  const [dogSize, setDogSize] = useState<DogSize>(defaultDog?.size ?? 'Small');
  const [councilId, setCouncilId] = useState<string>(
    defaultDog ? mapRegionToCouncil(defaultDog.region) : 'auckland'
  );
  const [vetOption, setVetOption] = useState<'wellness' | 'full_booster' | 'included'>('wellness');
  const [microchipOption, setMicrochipOption] = useState<'implant_nzcar' | 'transfer_only'>('transfer_only');
  const [foodTier, setFoodTier] = useState<'standard' | 'premium'>('standard');
  const [includeTravelTransfer, setIncludeTravelTransfer] = useState<boolean>(
    Boolean(
      defaultDog &&
        (defaultDog.region.includes('Wellington') || defaultDog.region.includes('Christchurch'))
    )
  );
  const [includeStarterKit, setIncludeStarterKit] = useState<boolean>(true);

  useEffect(() => {
    if (!initialDogId) return;
    const match = dogs.find((d) => d.id === initialDogId);
    if (!match) return;
    setSelectedDogId(match.id);
    setAdoptionFee(match.feeNum);
    setDogSize(match.size);
    setCouncilId(mapRegionToCouncil(match.region));
    setIncludeTravelTransfer(
      match.region.includes('Wellington') || match.region.includes('Christchurch')
    );
  }, [initialDogId, dogs]);

  const handleSelectDog = (id: string) => {
    setSelectedDogId(id);
    if (id === 'custom') return;
    const match = dogs.find((d) => d.id === id);
    if (!match) return;
    setAdoptionFee(match.feeNum);
    setDogSize(match.size);
    setCouncilId(mapRegionToCouncil(match.region));
    setIncludeTravelTransfer(
      match.region.includes('Wellington') || match.region.includes('Christchurch')
    );
  };

  const council = NZ_COUNCILS.find((c) => c.id === councilId) ?? NZ_COUNCILS[0];
  const vetCheckCost = vetOption === 'included' ? 0 : vetOption === 'wellness' ? 95 : 185;
  const microchipCost = microchipOption === 'transfer_only' ? 15 : 80; // $65 clinic implant + $15 NZCAR
  const annualFoodCost =
    dogSize === 'Small'
      ? foodTier === 'standard'
        ? 720
        : 960
      : foodTier === 'standard'
        ? 1080
        : 1380;
  const monthlyFoodCost = Math.round(annualFoodCost / 12);
  const travelCost = includeTravelTransfer ? 180 : 0;
  const starterKitCost = includeStarterKit ? 280 : 0;

  const dayOneTotal =
    adoptionFee + vetCheckCost + microchipCost + council.fee + travelCost + starterKitCost;
  const firstYearTotal = dayOneTotal + annualFoodCost;
  const monthlyOngoing = Math.round((annualFoodCost + council.fee) / 12);

  const selectedDog = dogs.find((d) => d.id === selectedDogId) ?? null;

  const handleReset = () => {
    handleSelectDog(defaultDog?.id ?? 'custom');
    setVetOption('wellness');
    setMicrochipOption('transfer_only');
    setFoodTier('standard');
    setIncludeStarterKit(true);
  };

  return (
    <section
      aria-label="New Zealand Adoption Cost Calculator"
      className="bg-white border border-stone-200 rounded-xl p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-teal-900">
            <Calculator className="w-3.5 h-3.5" />
            <span>NZD Cost Breakdown</span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-stone-950">
            Adoption Cost Calculator
          </h2>
          <p className="text-xs text-stone-600">
            Estimate initial vet checks, microchipping &amp; NZCAR transfer, food, and NZ council
            registration in New Zealand dollars.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 hover:border-stone-300 text-xs font-medium text-stone-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cost calculator"
              className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls Column */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Pre-fill from Rescue Dog
              </label>
              <select
                value={selectedDogId}
                onChange={(e) => handleSelectDog(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm"
              >
                <option value="custom">Custom Estimate</option>
                {dogs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.size}, ${d.feeNum} NZD — {d.region})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                NZ Council Registration
              </label>
              <select
                value={councilId}
                onChange={(e) => setCouncilId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm"
              >
                {NZ_COUNCILS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label} — ${c.fee}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Shelter / Rescue Fee ($ NZD)
              </label>
              <input
                type="number"
                min={0}
                max={3000}
                value={adoptionFee}
                onChange={(e) => setAdoptionFee(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Dog Weight Class (Food Portion)
              </label>
              <select
                value={dogSize}
                onChange={(e) => setDogSize(e.target.value as DogSize)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm"
              >
                <option value="Small">Small (&lt;10kg)</option>
                <option value="Medium">Medium (10–20kg)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Initial Vet Check
              </label>
              <select
                value={vetOption}
                onChange={(e) =>
                  setVetOption(e.target.value as 'wellness' | 'full_booster' | 'included')
                }
                className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs sm:text-sm"
              >
                <option value="wellness">Clinic Wellness Check ($95)</option>
                <option value="full_booster">Check + Boosters + Worm ($185)</option>
                <option value="included">Recent Shelter Vet Cert ($0)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Microchipping &amp; NZCAR
              </label>
              <select
                value={microchipOption}
                onChange={(e) =>
                  setMicrochipOption(e.target.value as 'implant_nzcar' | 'transfer_only')
                }
                className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs sm:text-sm"
              >
                <option value="transfer_only">NZCAR Transfer Only ($15)</option>
                <option value="implant_nzcar">Clinic Chip + NZCAR ($80)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Daily Food Tier
              </label>
              <select
                value={foodTier}
                onChange={(e) => setFoodTier(e.target.value as 'standard' | 'premium')}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs sm:text-sm"
              >
                <option value="standard">
                  Quality NZ Kibble (${dogSize === 'Small' ? 60 : 90}/mo)
                </option>
                <option value="premium">
                  Freeze-Dried Mix (${dogSize === 'Small' ? 80 : 115}/mo)
                </option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1 text-xs text-stone-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeStarterKit}
                onChange={(e) => setIncludeStarterKit(e.target.checked)}
                className="rounded text-teal-900"
              />
              <span>Include bed, harness, bowls &amp; crate ($280 NZD)</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeTravelTransfer}
                onChange={(e) => setIncludeTravelTransfer(e.target.checked)}
                className="rounded text-teal-900"
              />
              <span>Include inter-region pet courier / fuel ($180 NZD)</span>
            </label>
          </div>
        </div>

        {/* NZD Breakdown Column */}
        <div className="lg:col-span-5 bg-stone-50 border border-stone-200 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="grid grid-cols-3 gap-3 border-b border-stone-200 pb-4">
            <div>
              <p className="text-[11px] font-medium text-stone-500">Day-One Setup</p>
              <p className="font-mono text-lg sm:text-xl font-semibold text-stone-950 tabular-nums mt-0.5">
                ${dayOneTotal.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-stone-500">First-Year NZD</p>
              <p className="font-mono text-lg sm:text-xl font-semibold text-teal-900 tabular-nums mt-0.5">
                ${firstYearTotal.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-stone-500">Ongoing / mo</p>
              <p className="font-mono text-lg sm:text-xl font-semibold text-stone-950 tabular-nums mt-0.5">
                ${monthlyOngoing}
              </p>
            </div>
          </div>

          <div className="divide-y divide-stone-200/80 text-xs">
            {[
              [
                selectedDog ? `Adoption Fee (${selectedDog.name})` : 'Adoption Fee',
                adoptionFee,
              ],
              ['Initial Vet Wellness Check', vetCheckCost],
              ['Microchipping & NZCAR Fee', microchipCost],
              [council.label, council.fee],
              [`First-Year Food ($${monthlyFoodCost}/mo × 12)`, annualFoodCost],
              ...(includeStarterKit ? [['Starter Bed, Harness & Bowls', starterKitCost]] : []),
              ...(includeTravelTransfer ? [['Regional Travel / Air NZ Pet Transfer', travelCost]] : []),
            ].map(([label, amount]) => (
              <div key={String(label)} className="py-2 flex items-center justify-between gap-2">
                <span className="text-stone-700">{label}</span>
                <span className="font-mono font-semibold text-stone-950 tabular-nums">
                  ${Number(amount).toLocaleString()} NZD
                </span>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-stone-500">
            Estimates are in NZD and reflect typical 2026 NZ shelter, vet clinic, and council
            desexed-dog fee schedules.
          </p>
        </div>
      </div>
    </section>
  );
};
