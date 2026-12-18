import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Download,
  FileText,
  Heart,
  Mail,
  MapPin,
  Phone,
  Plus,
  Printer,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  ALL_DOG_REGIONS,
  DRIVE_TIMES,
  formatTravelTime,
  resolveSpcaRecipient,
} from '../data/nzReference';
import type {
  AdoptionApplication,
  Dog,
  DogRegion,
  DogSize,
  DogStatus,
  KidVote,
  OriginSuburb,
  QuizState,
} from '../types';
import { exportFamilyPackPdf } from '../utils/pdfExport';
import { AdoptionCostCalculator } from './AdoptionCostCalculator';
import { AdoptionFormModal } from './AdoptionFormModal';
import { DogPortrait } from './DogPortrait';
import { ShortlistPackModal } from './ShortlistPackModal';

interface AdoptMatchViewProps {
  dogs: Dog[];
  origin: OriginSuburb;
  favorites: string[];
  statuses: Record<string, DogStatus>;
  notes: Record<string, string>;
  kidVotes: Record<string, KidVote>;
  quiz: QuizState | null;
  applications: AdoptionApplication[];
  onChangeOrigin: (origin: OriginSuburb) => void;
  onToggleFavorite: (dogId: string) => void;
  onSetStatus: (dogId: string, status: DogStatus) => void;
  onApplyQuiz: (quiz: QuizState | null) => void;
  onLogDog: (dog: Omit<Dog, 'id'>) => Promise<void>;
  onSubmitApplication: (
    payload: Omit<AdoptionApplication, 'id' | 'createdAt'>
  ) => Promise<AdoptionApplication>;
  onToast: (msg: string) => void;
  onGoToShop: () => void;
}

const ORIGINS: OriginSuburb[] = [
  'Pukekohe',
  'Papakura / South Auckland',
  'Auckland Central',
  'Hamilton',
];

export const AdoptMatchView: React.FC<AdoptMatchViewProps> = ({
  dogs,
  origin,
  favorites,
  statuses,
  notes,
  kidVotes,
  quiz,
  applications,
  onChangeOrigin,
  onToggleFavorite,
  onSetStatus,
  onApplyQuiz,
  onLogDog,
  onSubmitApplication,
  onToast,
  onGoToShop,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [distanceScope, setDistanceScope] = useState<'all' | 'nearby' | 'further'>('further');
  const [regionFilter, setRegionFilter] = useState<'All' | DogRegion>('All');
  const [sizeFilter, setSizeFilter] = useState<'All' | DogSize>(quiz?.size ?? 'Small');
  const [sortBy, setSortBy] = useState<'drive' | 'drive_desc' | 'fee' | 'name'>('drive');
  const [kidsOnly, setKidsOnly] = useState(true);
  const [lowShedOnly, setLowShedOnly] = useState(quiz?.lowShed ?? false);
  const [soloOnly, setSoloOnly] = useState(false);

  const [quizOpen, setQuizOpen] = useState(false);
  const [quizDraft, setQuizDraft] = useState<QuizState>(
    quiz ?? { energy: 'Low-Medium', lowShed: true, size: 'Small' }
  );

  const [calcOpen, setCalcOpen] = useState(true);
  const [calcDogId, setCalcDogId] = useState<string | null>(null);
  const [packOpen, setPackOpen] = useState(false);
  const [formDog, setFormDog] = useState<Dog | null>(null);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [addError, setAddError] = useState('');
  const [newName, setNewName] = useState('');
  const [newBreed, setNewBreed] = useState('');
  const [newRegion, setNewRegion] = useState<DogRegion>('South Auckland / Franklin');
  const [newSize, setNewSize] = useState<DogSize>('Small');
  const [newShelter, setNewShelter] = useState('');
  const [newShelterAddress, setNewShelterAddress] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newFee, setNewFee] = useState('350');
  const [newUrl, setNewUrl] = useState('');
  const [newBio, setNewBio] = useState('');
  const [newKids, setNewKids] = useState(true);
  const [newLowShed, setNewLowShed] = useState(false);
  const [newSolo, setNewSolo] = useState(true);

  const getDriveMins = (dog: Dog): number => {
    const table = DRIVE_TIMES[origin] ?? DRIVE_TIMES.Pukekohe;
    return table[dog.region] ?? 45;
  };

  const filteredDogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = dogs.filter((d) => {
      const mins = getDriveMins(d);
      if (distanceScope === 'nearby' && mins > 105) return false;
      if (distanceScope === 'further' && mins <= 105) return false;
      if (regionFilter !== 'All' && d.region !== regionFilter) return false;
      if (sizeFilter !== 'All' && d.size !== sizeFilter) return false;
      if (kidsOnly && !d.kids) return false;
      if (lowShedOnly && !d.lowShed) return false;
      if (soloOnly && !d.soloOk) return false;
      if (quiz && quiz.energy !== 'Any' && d.energy !== quiz.energy) return false;
      if (q && !`${d.name} ${d.breed} ${d.shelterName} ${d.region}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    if (sortBy === 'drive') {
      return [...list].sort((a, b) => getDriveMins(a) - getDriveMins(b));
    }
    if (sortBy === 'drive_desc') {
      return [...list].sort((a, b) => getDriveMins(b) - getDriveMins(a));
    }
    if (sortBy === 'fee') {
      return [...list].sort((a, b) => a.feeNum - b.feeNum);
    }
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [dogs, distanceScope, regionFilter, sizeFilter, kidsOnly, lowShedOnly, soloOnly, quiz, searchQuery, sortBy, origin]);

  const handleApplyQuiz = () => {
    onApplyQuiz(quizDraft);
    setSizeFilter(quizDraft.size);
    setLowShedOnly(quizDraft.lowShed);
    setQuizOpen(false);
  };

  const handleClearQuiz = () => {
    onApplyQuiz(null);
    setSizeFilter('All');
    setLowShedOnly(false);
    setQuizOpen(false);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    setAddSubmitting(true);
    try {
      await onLogDog({
        name: newName,
        breed: newBreed,
        region: newRegion,
        size: newSize,
        age: 'Logged listing',
        feeNum: Number(newFee) || 350,
        shelterName: newShelter || 'Private / Rescue Listing',
        shelterAddress: newShelterAddress || `${newRegion}, New Zealand`,
        phone: newPhone || 'Contact via listing',
        photoUrl: newPhotoUrl || undefined,
        url: newUrl || undefined,
        kids: newKids,
        lowShed: newLowShed,
        soloOk: newSolo,
        energy: 'Low-Medium',
        bio: newBio || 'Added from live family search.',
      });
      setAddModalOpen(false);
      setNewName('');
      setNewBreed('');
      setNewShelter('');
      setNewShelterAddress('');
      setNewPhone('');
      setNewPhotoUrl('');
      setNewFee('350');
      setNewUrl('');
      setNewBio('');
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Unable to save dog listing.');
    } finally {
      setAddSubmitting(false);
    }
  };

  const shortlistedDogs = useMemo(
    () => dogs.filter((d) => favorites.includes(d.id)),
    [dogs, favorites]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className={formDog || packOpen ? 'space-y-6 no-print' : 'space-y-6'}>
      {/* Header & Origin Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <p className="text-xs font-medium text-stone-500">
            Auckland · Waikato · Bay of Plenty · Northland · Wellington · Canterbury
          </p>
          <h1 className="font-display text-3xl font-semibold text-stone-950 mt-1">
            Small-to-Medium Family Dog Finder
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Explore local and further-away NZ rescue listings sorted by travel distance from {origin}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs text-stone-600">
            <MapPin className="w-3.5 h-3.5 text-teal-800" />
            <span>From:</span>
            <select
              value={origin}
              onChange={(e) => onChangeOrigin(e.target.value as OriginSuburb)}
              className="font-semibold text-stone-950 bg-transparent focus:outline-none"
            >
              {ORIGINS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => setCalcOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              calcOpen
                ? 'border-teal-900 bg-teal-50 text-teal-950'
                : 'border-stone-200 bg-white text-stone-800 hover:border-stone-300'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>{calcOpen ? 'Cost Calculator On' : 'NZ Cost Calculator'}</span>
          </button>

          <button
            type="button"
            onClick={() => setPackOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-200 bg-white hover:border-stone-300 text-xs font-medium text-stone-800 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF Pack</span>
          </button>

          <button
            type="button"
            onClick={() => {
              exportFamilyPackPdf({
                origin,
                shortlistedDogs,
                applications,
                statuses,
                notes,
                kidVotes,
                getDriveMins,
              });
              onToast('Downloaded pupmatch-nz-family-pack.pdf');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-200 bg-white hover:border-stone-300 text-xs font-medium text-stone-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export PDF</span>
          </button>

          <button
            type="button"
            onClick={() => setQuizOpen((v) => !v)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              quiz
                ? 'border-teal-900 bg-teal-50 text-teal-950'
                : 'border-stone-200 bg-white text-stone-800 hover:border-stone-300'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{quiz ? 'Matchmaker Active' : 'Matchmaker'}</span>
          </button>

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Dog</span>
          </button>
        </div>
      </div>

      {/* Inline Adoption Cost Calculator (NZD Breakdown) */}
      {calcOpen && (
        <div id="adoption-cost-calculator">
          <AdoptionCostCalculator
            dogs={dogs}
            favorites={favorites}
            initialDogId={calcDogId}
            onClose={() => setCalcOpen(false)}
          />
        </div>
      )}

      {/* Collapsible Matchmaker Panel */}
      {quizOpen && (
        <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-950">
                Family Matchmaker Quiz
              </h2>
              <p className="text-xs text-stone-600 mt-0.5">
                Answer 3 quick questions to narrow down your best weekend meet-and-greets.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQuizOpen(false)}
              className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-stone-800">1. Family Energy Pace</p>
              <div className="flex flex-col gap-1.5">
                {(['Low-Medium', 'Medium', 'Any'] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setQuizDraft({ ...quizDraft, energy: val })}
                    className={`px-3 py-2 rounded-lg border text-xs font-medium text-left cursor-pointer ${
                      quizDraft.energy === val
                        ? 'border-teal-900 bg-teal-900 text-white'
                        : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {val === 'Low-Medium'
                      ? 'Calm / Low-Medium'
                      : val === 'Medium'
                        ? 'Playful / Medium'
                        : 'Any Energy Level'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-stone-800">2. Coat &amp; Shedding</p>
              <div className="flex flex-col gap-1.5">
                {[
                  { label: 'Low-shedding preferred', val: true },
                  { label: "Don't mind regular shedding", val: false },
                ].map((opt) => (
                  <button
                    key={String(opt.val)}
                    type="button"
                    onClick={() => setQuizDraft({ ...quizDraft, lowShed: opt.val })}
                    className={`px-3 py-2 rounded-lg border text-xs font-medium text-left cursor-pointer ${
                      quizDraft.lowShed === opt.val
                        ? 'border-teal-900 bg-teal-900 text-white'
                        : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-stone-800">3. Preferred Size</p>
              <div className="flex flex-col gap-1.5">
                {(['Small', 'Medium', 'All'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setQuizDraft({ ...quizDraft, size: sz })}
                    className={`px-3 py-2 rounded-lg border text-xs font-medium text-left cursor-pointer ${
                      quizDraft.size === sz
                        ? 'border-teal-900 bg-teal-900 text-white'
                        : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {sz === 'Small'
                      ? 'Small (<10kg)'
                      : sz === 'Medium'
                        ? 'Medium (10–20kg)'
                        : 'Either Small or Medium'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleApplyQuiz}
              className="px-5 py-2.5 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-xs font-medium cursor-pointer"
            >
              Show Best Matches
            </button>
            <button
              type="button"
              onClick={handleClearQuiz}
              className="px-4 py-2.5 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              Clear Matchmaker
            </button>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div className="inline-flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
            {[
              { id: 'further', label: 'Further Away (100+ min / Fly)' },
              { id: 'nearby', label: 'Nearby (AKL & HAM)' },
              { id: 'all', label: 'All NZ Regions' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setDistanceScope(opt.id as 'all' | 'nearby' | 'further');
                  setRegionFilter('All');
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  distanceScope === opt.id
                    ? 'bg-white text-stone-950 shadow-xs'
                    : 'text-stone-600 hover:text-stone-950'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setDistanceScope('all');
              setRegionFilter('All');
              setSizeFilter('All');
              setLowShedOnly(false);
              setSoloOnly(false);
            }}
            className="text-xs font-medium text-teal-800 hover:underline cursor-pointer"
          >
            Show All Dogs
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search breed, name, region, or shelter..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:border-teal-800"
            />
          </div>

          <select
            value={regionFilter}
            onChange={(e) => {
              const val = e.target.value as 'All' | DogRegion;
              setRegionFilter(val);
              if (val !== 'All') setDistanceScope('all');
            }}
            className="px-3 py-2 rounded-lg border border-stone-200 text-sm bg-white"
          >
            <option value="All">All Matching Regions</option>
            {ALL_DOG_REGIONS.map((reg) => (
              <option key={reg} value={reg}>
                {reg}
              </option>
            ))}
          </select>

          <select
            value={sizeFilter}
            onChange={(e) => setSizeFilter(e.target.value as 'All' | DogSize)}
            className="px-3 py-2 rounded-lg border border-stone-200 text-sm bg-white"
          >
            <option value="All">Small &amp; Medium</option>
            <option value="Small">Small Only (&lt;10kg)</option>
            <option value="Medium">Medium Only (10–20kg)</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'drive' | 'drive_desc' | 'fee' | 'name')
            }
            className="px-3 py-2 rounded-lg border border-stone-200 text-sm bg-white"
          >
            <option value="drive">Sort: Closest First</option>
            <option value="drive_desc">Sort: Furthest First</option>
            <option value="fee">Sort: Lowest Fee</option>
            <option value="name">Sort: Name A–Z</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-stone-700">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={kidsOnly}
                onChange={(e) => setKidsOnly(e.target.checked)}
                className="rounded text-teal-900"
              />
              Kid-Friendly Only
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={lowShedOnly}
                onChange={(e) => setLowShedOnly(e.target.checked)}
                className="rounded text-teal-900"
              />
              Low-Shedding
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={soloOnly}
                onChange={(e) => setSoloOnly(e.target.checked)}
                className="rounded text-teal-900"
              />
              Comfortable Solo (4–6 hrs)
            </label>
          </div>
          <p className="text-xs text-stone-500 tabular-nums">
            Showing {filteredDogs.length} dog{filteredDogs.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Dogs Grid */}
      {filteredDogs.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-10 text-center text-sm text-stone-600">
          No dogs match those filters right now. Try relaxing a checkbox or clicking Log Dog.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDogs.map((dog) => {
            const isFav = favorites.includes(dog.id);
            const mins = getDriveMins(dog);
            const status = statuses[dog.id] ?? 'Watching';
            const appCount = applications.filter((a) => a.dogId === dog.id).length;
            const spca = resolveSpcaRecipient(dog.shelterName, dog.region);

            return (
              <article
                key={dog.id}
                className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <DogPortrait dog={dog} />

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-stone-500">
                        {dog.region} · {formatTravelTime(mins, dog.region)}
                      </p>
                      <h2 className="font-display text-xl font-semibold text-stone-950 mt-0.5">
                        {dog.name}
                      </h2>
                      <p className="text-xs text-stone-600">
                        {dog.breed} · {dog.age} · {dog.size}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(dog.id)}
                      aria-label={isFav ? `Remove ${dog.name} from shortlist` : `Save ${dog.name} to shortlist`}
                      className={`p-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                        isFav
                          ? 'bg-rose-50 border-rose-200 text-rose-700'
                          : 'bg-white border-stone-200 text-stone-400 hover:text-stone-700'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <p className="text-xs text-stone-600 leading-relaxed">{dog.bio}</p>

                  {/* Clean unboxed metadata */}
                  <div className="text-xs text-stone-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-mono font-semibold text-stone-900 tabular-nums">
                      ${dog.feeNum} NZD
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{dog.lowShed ? 'Low-Shed' : 'Regular Coat'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{dog.kids ? 'Kid-Friendly' : 'Older Kids'}</span>
                    {dog.soloOk && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>OK Solo</span>
                      </>
                    )}
                  </div>

                  {/* Shelter Address & Phone Number */}
                  <div className="pt-2.5 border-t border-stone-100 space-y-1 text-xs">
                    <p className="font-semibold text-stone-800">{dog.shelterName}</p>
                    <p className="text-stone-600 flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-teal-800 shrink-0 mt-0.5" />
                      <span>{dog.shelterAddress}</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <a
                        href={`tel:${dog.phone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1.5 font-mono text-teal-900 hover:underline font-medium"
                      >
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        <span>{dog.phone}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setFormDog(dog)}
                        className="inline-flex items-center gap-1 font-mono text-stone-600 hover:text-teal-900 hover:underline cursor-pointer"
                      >
                        <Mail className="w-3.5 h-3.5 shrink-0 text-teal-800" />
                        <span className="truncate max-w-[190px]">{spca.email}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-100 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setFormDog(dog)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-900 hover:bg-teal-950 text-white font-medium transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{appCount > 0 ? `Apply (${appCount})` : 'Online / Offline Form'}</span>
                    </button>

                    <select
                      value={status}
                      onChange={(e) => onSetStatus(dog.id, e.target.value as DogStatus)}
                      aria-label={`Status for ${dog.name}`}
                      className="px-2.5 py-2 rounded-lg border border-stone-200 bg-stone-50 text-xs font-medium text-stone-900"
                    >
                      <option value="Watching">Watching</option>
                      <option value="Inquiry Sent">Inquiry Sent</option>
                      <option value="Meet & Greet">Meet &amp; Greet</option>
                      <option value="Adopted">Adopted</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCalcDogId(dog.id);
                        setCalcOpen(true);
                        document
                          .getElementById('adoption-cost-calculator')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                      }}
                      className="text-[11px] font-medium text-stone-600 hover:text-stone-950 underline cursor-pointer"
                    >
                      Calculate NZD Costs
                    </button>
                    <button
                      type="button"
                      onClick={onGoToShop}
                      className="text-[11px] font-medium text-teal-800 hover:underline cursor-pointer"
                    >
                      Shop {dog.size} Starter Kit →
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      </div>

      {packOpen && (
        <ShortlistPackModal
          origin={origin}
          shortlistedDogs={shortlistedDogs}
          applications={applications}
          statuses={statuses}
          notes={notes}
          kidVotes={kidVotes}
          getDriveMins={getDriveMins}
          onClose={() => setPackOpen(false)}
          onToast={onToast}
        />
      )}

      {formDog && (
        <AdoptionFormModal
          dog={formDog}
          origin={origin}
          travelMins={getDriveMins(formDog)}
          existingApplications={applications}
          onClose={() => setFormDog(null)}
          onSubmitApplication={onSubmitApplication}
          onToast={onToast}
        />
      )}

      {/* Log Dog Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddModalOpen(false);
          }}
        >
          <div className="bg-white border border-stone-200 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-stone-950">
                Log a Rescue or Private Listing
              </h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {addError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs">
                {addError}
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Dog Name"
                  className="px-3 py-2 rounded-lg border border-stone-200 text-sm"
                />
                <input
                  required
                  value={newBreed}
                  onChange={(e) => setNewBreed(e.target.value)}
                  placeholder="Breed / Mix"
                  className="px-3 py-2 rounded-lg border border-stone-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newRegion}
                  onChange={(e) => setNewRegion(e.target.value as DogRegion)}
                  className="px-3 py-2 rounded-lg border border-stone-200 text-sm bg-white"
                >
                  {ALL_DOG_REGIONS.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg}
                    </option>
                  ))}
                </select>
                <select
                  value={newSize}
                  onChange={(e) => setNewSize(e.target.value as DogSize)}
                  className="px-3 py-2 rounded-lg border border-stone-200 text-sm bg-white"
                >
                  <option value="Small">Small (&lt;10kg)</option>
                  <option value="Medium">Medium (10–20kg)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input
                  value={newShelter}
                  onChange={(e) => setNewShelter(e.target.value)}
                  placeholder="Shelter or Rescue"
                  className="px-3 py-2 rounded-lg border border-stone-200 text-sm"
                />
                <input
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="Phone (e.g. 07 578 0245)"
                  className="px-3 py-2 rounded-lg border border-stone-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input
                  value={newShelterAddress}
                  onChange={(e) => setNewShelterAddress(e.target.value)}
                  placeholder="Place Street Address"
                  className="px-3 py-2 rounded-lg border border-stone-200 text-sm"
                />
                <input
                  type="number"
                  min={0}
                  max={5000}
                  value={newFee}
                  onChange={(e) => setNewFee(e.target.value)}
                  placeholder="Fee ($ NZD)"
                  className="px-3 py-2 rounded-lg border border-stone-200 text-sm font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input
                  value={newPhotoUrl}
                  onChange={(e) => setNewPhotoUrl(e.target.value)}
                  placeholder="Photo URL (optional)"
                  className="px-3 py-2 rounded-lg border border-stone-200 text-sm"
                />
                <input
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="Listing URL (https://...)"
                  className="px-3 py-2 rounded-lg border border-stone-200 text-sm"
                />
              </div>

              <textarea
                rows={2}
                value={newBio}
                onChange={(e) => setNewBio(e.target.value)}
                placeholder="Temperament notes, age, vaccinations..."
                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
              />

              <div className="flex flex-wrap gap-4 text-xs text-stone-700">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newKids}
                    onChange={(e) => setNewKids(e.target.checked)}
                  />
                  Kid-friendly
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newLowShed}
                    onChange={(e) => setNewLowShed(e.target.checked)}
                  />
                  Low-shedding
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newSolo}
                    onChange={(e) => setNewSolo(e.target.checked)}
                  />
                  OK solo
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addSubmitting}
                  className="px-5 py-2 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-xs font-medium cursor-pointer"
                >
                  {addSubmitting ? 'Saving...' : 'Save to Directory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
