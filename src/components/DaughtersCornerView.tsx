import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import { KID_CHORES } from '../data/nzReference';
import type { Dog, KidVote } from '../types';

interface DaughtersCornerViewProps {
  dogs: Dog[];
  favorites: string[];
  kidVotes: Record<string, KidVote>;
  kidNames: string[];
  kidChores: Record<string, boolean>;
  onSetKidVote: (dogId: string, field: 'fluff' | 'cuddle' | 'energy', val: number) => void;
  onSetKidNote: (dogId: string, note: string) => void;
  onAddKidName: (name: string) => void;
  onRemoveKidName: (index: number) => void;
  onToggleChore: (choreId: string, done: boolean) => void;
  onResetChores: () => void;
}

export const DaughtersCornerView: React.FC<DaughtersCornerViewProps> = ({
  dogs,
  favorites,
  kidVotes,
  kidNames,
  kidChores,
  onSetKidVote,
  onSetKidNote,
  onAddKidName,
  onRemoveKidName,
  onToggleChore,
  onResetChores,
}) => {
  const [nameInput, setNameInput] = useState('');
  const favDogs = dogs.filter((d) => favorites.includes(d.id));

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    onAddKidName(trimmed);
    setNameInput('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-amber-700">Family Helper Space</p>
          <h1 className="font-display text-3xl font-semibold text-stone-950 mt-1">
            Daughter&apos;s Corner
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Rate your shortlisted pups, collect favourite dog names, and tick off gentle daily helper jobs.
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-2xl font-semibold text-teal-900 tabular-nums">
            {Object.values(kidChores).filter(Boolean).length}/{KID_CHORES.length}
          </p>
          <p className="text-xs text-stone-500">Helper jobs done today</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 1. Vote on Shortlisted Pups */}
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-stone-950">
              1. Rate Your Shortlisted Pups
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Tap the stars to score each saved dog on Fluffiness, Cuddle Factor, and Energy Fun.
            </p>
          </div>

          {favDogs.length === 0 ? (
            <div className="p-8 rounded-xl bg-stone-50 border border-stone-200 text-center text-xs text-stone-600">
              Heart a few dogs on Adopt &amp; Match first so you can rate them here.
            </div>
          ) : (
            <div className="space-y-4">
              {favDogs.map((dog) => {
                const vote = kidVotes[dog.id] ?? { fluff: 3, cuddle: 3, energy: 3, note: '' };
                const renderStars = (field: 'fluff' | 'cuddle' | 'energy', label: string) => (
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-stone-700">{label}</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => {
                        const active = n <= (vote[field] || 0);
                        return (
                          <button
                            key={n}
                            type="button"
                            onClick={() => onSetKidVote(dog.id, field, n)}
                            aria-label={`${label} ${n} stars for ${dog.name}`}
                            className="p-0.5 cursor-pointer transition-transform hover:scale-110"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                active ? 'fill-amber-400 text-amber-500' : 'text-stone-300'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );

                return (
                  <div
                    key={dog.id}
                    className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3"
                  >
                    <div className="flex items-baseline justify-between">
                      <h3 className="font-display text-lg font-semibold text-stone-950">
                        {dog.name}
                      </h3>
                      <span className="text-xs text-stone-500">{dog.breed}</span>
                    </div>
                    {renderStars('fluff', 'Fluffiness')}
                    {renderStars('cuddle', 'Cuddle Factor')}
                    {renderStars('energy', 'Energy Fun')}
                    <input
                      type="text"
                      value={vote.note || ''}
                      onChange={(e) => onSetKidNote(dog.id, e.target.value)}
                      placeholder="Add a sweet note (e.g. Looks like a little teddy bear!)"
                      className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Favourite Names & 3. Daily Helper Chart */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-stone-950">
              2. Favourite Dog Names
            </h2>
            <form onSubmit={handleNameSubmit} className="flex gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="e.g. Mochi, Poppy, Biscuit..."
                className="flex-1 px-3 py-2 rounded-lg border border-stone-200 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-xs font-medium cursor-pointer"
              >
                Save
              </button>
            </form>

            <div className="divide-y divide-stone-100">
              {kidNames.map((name, idx) => (
                <div key={`${name}-${idx}`} className="py-2 flex items-center justify-between text-sm">
                  <span className="font-medium text-stone-800">{name}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveKidName(idx)}
                    aria-label={`Remove ${name}`}
                    className="text-stone-400 hover:text-rose-700 p-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-stone-950">
                3. Daily Helper Chart
              </h2>
              <button
                type="button"
                onClick={onResetChores}
                className="text-xs font-medium text-teal-800 hover:underline cursor-pointer"
              >
                Reset Day
              </button>
            </div>
            <div className="space-y-2">
              {KID_CHORES.map((chore) => {
                const done = Boolean(kidChores[chore.id]);
                return (
                  <label
                    key={chore.id}
                    className="flex items-center gap-2.5 p-2.5 rounded-lg bg-stone-50 border border-stone-200 cursor-pointer hover:bg-stone-100/70 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={(e) => onToggleChore(chore.id, e.target.checked)}
                      className="rounded text-teal-900"
                    />
                    <span
                      className={`text-xs font-medium ${
                        done ? 'line-through text-stone-400' : 'text-stone-800'
                      }`}
                    >
                      {chore.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
