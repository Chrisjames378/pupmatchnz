import React, { useMemo, useState } from 'react';
import { Heart, MapPin, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { DRIVE_TIMES } from '../data/nzReference';
import type {
  Dog,
  DogRegion,
  DogSize,
  DogStatus,
  OriginSuburb,
  QuizState,
} from '../types';

interface AdoptMatchViewProps {
  dogs: Dog[];
  origin: OriginSuburb;
  favorites: string[];
  statuses: Record<string, DogStatus>;
  quiz: QuizState | null;
  onChangeOrigin: (origin: OriginSuburb) => void;
  onToggleFavorite: (dogId: string) => void;
  onSetStatus: (dogId: string, status: DogStatus) => void;
  onApplyQuiz: (quiz: QuizState | null) => void;
  onLogDog: (dog: Omit<Dog, 'id'>) => Promise<void>;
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
  quiz,
  onChangeOrigin,
  onToggleFavorite,
  onSetStatus,
  onApplyQuiz,
  onLogDog,
  onGoToShop,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'All' | DogRegion>('All');
  const [sizeFilter, setSizeFilter] = useState<'All' | DogSize>(quiz?.size ?? 'All');
  const [sortBy, setSortBy] = useState<'drive' | 'fee' | 'name'>('drive');
  const [kidsOnly, setKidsOnly] = useState(true);
  const [lowShedOnly, setLowShedOnly] = useState(quiz?.lowShed ?? false);
  const [soloOnly, setSoloOnly] = useState(false);

  const [quizOpen, setQuizOpen] = useState(false);
  const [quizDraft, setQuizDraft] = useState<QuizState>(
    quiz ?? { energy: 'Low-Medium', lowShed: true, size: 'Small' }
  );

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [addError, setAddError] = useState('');
  const [newName, setNewName] = useState('');
  const [newBreed, setNewBreed] = useState('');
  const [newRegion, setNewRegion] = useState<DogRegion>('South Auckland / Franklin');
  const [newSize, setNewSize] = useState<DogSize>('Small');
  const [newShelter, setNewShelter] = useState('');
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
    if (sortBy === 'fee') {
      return [...list].sort((a, b) => a.feeNum - b.feeNum);
    }
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [dogs, regionFilter, sizeFilter, kidsOnly, lowShedOnly, soloOnly, quiz, searchQuery, sortBy, origin]);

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
      setNewFee('350');
      setNewUrl('');
      setNewBio('');
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Unable to save dog listing.');
    } finally {
      setAddSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header & Origin Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <p className="text-xs font-medium text-stone-500">
            Auckland · South Auckland &amp; Franklin · Waikato
          </p>
          <h1 className="font-display text-3xl font-semibold text-stone-950 mt-1">
            Small-to-Medium Family Dog Finder
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Browse verified SPCA &amp; rescue listings sorted by drive time from {origin}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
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
            onClick={() => setQuizOpen((v) => !v)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              quiz
                ? 'border-teal-900 bg-teal-50 text-teal-950'
                : 'border-stone-200 bg-white text-stone-800 hover:border-stone-300'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{quiz ? 'Matchmaker Active' : 'Family Matchmaker'}</span>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search breed, name, or shelter..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:border-teal-800"
            />
          </div>

          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value as 'All' | DogRegion)}
            className="px-3 py-2 rounded-lg border border-stone-200 text-sm bg-white"
          >
            <option value="All">All Regions (AKL &amp; HAM)</option>
            <option value="South Auckland / Franklin">South AKL / Franklin</option>
            <option value="Auckland">Auckland</option>
            <option value="Hamilton">Hamilton / Waikato</option>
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
            onChange={(e) => setSortBy(e.target.value as 'drive' | 'fee' | 'name')}
            className="px-3 py-2 rounded-lg border border-stone-200 text-sm bg-white"
          >
            <option value="drive">Sort: Shortest Drive</option>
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

            return (
              <article
                key={dog.id}
                className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-stone-500">
                        {dog.region} · ~{mins} min drive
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
                      className={`p-2 rounded-lg border transition-colors cursor-pointer ${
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
                </div>

                <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="text-stone-600 truncate">{dog.shelterName}</p>
                    <button
                      type="button"
                      onClick={onGoToShop}
                      className="text-[11px] font-medium text-teal-800 hover:underline cursor-pointer"
                    >
                      Shop {dog.size} Starter Kit →
                    </button>
                  </div>

                  <select
                    value={status}
                    onChange={(e) => onSetStatus(dog.id, e.target.value as DogStatus)}
                    aria-label={`Status for ${dog.name}`}
                    className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-stone-50 text-xs font-medium text-stone-900"
                  >
                    <option value="Watching">Watching</option>
                    <option value="Inquiry Sent">Inquiry Sent</option>
                    <option value="Meet & Greet">Meet &amp; Greet</option>
                    <option value="Adopted">Adopted</option>
                  </select>
                </div>
              </article>
            );
          })}
        </div>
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
                  <option value="South Auckland / Franklin">South Auckland / Franklin</option>
                  <option value="Auckland">Auckland</option>
                  <option value="Hamilton">Hamilton</option>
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
                  type="number"
                  min={0}
                  max={5000}
                  value={newFee}
                  onChange={(e) => setNewFee(e.target.value)}
                  placeholder="Fee ($ NZD)"
                  className="px-3 py-2 rounded-lg border border-stone-200 text-sm font-mono"
                />
              </div>

              <input
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="Listing URL (https://...)"
                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
              />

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
