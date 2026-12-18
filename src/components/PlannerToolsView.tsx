import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  Play,
  Printer,
  RotateCcw,
  Send,
  Upload,
  X,
} from 'lucide-react';
import {
  ALL_DOG_REGIONS,
  BREED_GUIDE,
  DRIVE_TIMES,
  formatTravelTime,
  LOCAL_SERVICES,
  ONBOARDING_PHASES,
  SHELTERS,
} from '../data/nzReference';
import type {
  AdoptionApplication,
  CartItem,
  Dog,
  Order,
  OriginSuburb,
  RedFlagResult,
  WorkspaceState,
} from '../types';
import { exportFamilyPackPdf } from '../utils/pdfExport';
import { AdoptionFormModal } from './AdoptionFormModal';
import { ShortlistPackModal } from './ShortlistPackModal';

type PlannerTab = 'route' | 'budget' | 'onboarding' | 'safety' | 'ai' | 'bots';

interface PlannerToolsViewProps {
  dogs: Dog[];
  workspace: WorkspaceState;
  orders: Order[];
  cart: CartItem[];
  applications: AdoptionApplication[];
  onToggleFavorite: (dogId: string) => void;
  onUpdateNote: (dogId: string, note: string) => void;
  onToggleOnboarding: (taskId: string, done: boolean) => void;
  onAddBotLog: (botName: string, message: string) => void;
  onClearBotLogs: () => void;
  onImportWorkspaceJson: (jsonText: string) => void;
  onResetDemoData: () => Promise<void>;
  onSubmitApplication: (
    payload: Omit<AdoptionApplication, 'id' | 'createdAt'>
  ) => Promise<AdoptionApplication>;
  onToast: (msg: string) => void;
}

const BOT_CREW = [
  { id: 'mw26', name: 'MyWorkerbot26', role: 'Shortlist & Store Sync Orchestrator' },
  { id: 'scout', name: 'ScoutBot', role: 'Drive-Time & Route Monitor' },
  { id: 'guard', name: 'GuardBot', role: 'Safety & Red-Flag Auditor' },
  { id: 'followup', name: 'FollowUpBot', role: 'Inquiry & Order Reminder Tracker' },
] as const;

export const PlannerToolsView: React.FC<PlannerToolsViewProps> = ({
  dogs,
  workspace,
  orders,
  cart,
  applications,
  onToggleFavorite,
  onUpdateNote,
  onToggleOnboarding,
  onAddBotLog,
  onClearBotLogs,
  onImportWorkspaceJson,
  onResetDemoData,
  onSubmitApplication,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<PlannerTab>('route');
  const [formDog, setFormDog] = useState<Dog | null>(null);

  // Route & Compare / Print / Import
  const [compareOpen, setCompareOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>(workspace.notes);

  useEffect(() => {
    setNoteDrafts(workspace.notes);
  }, [workspace.notes]);

  // Budget estimator
  const [council, setCouncil] = useState<'Auckland' | 'Hamilton'>('Auckland');
  const [budgetSize, setBudgetSize] = useState<'Small' | 'Medium'>('Small');
  const [adoptionFee, setAdoptionFee] = useState(400);
  const [includeGrooming, setIncludeGrooming] = useState(true);

  // Shelters, Red-flag & Breeds
  const [inquiryText, setInquiryText] = useState(
    `Kia ora team,\n\nWe are a loving family based in the ${workspace.origin} area looking for a gentle small-to-medium dog to join our home and be a wonderful companion for our daughter. We have a secure section, plenty of time for daily walks, and are happy to travel across Auckland or Hamilton for a meet-and-greet.\n\nCould you please let us know:\n1. Is the dog still available and comfortable around children?\n2. Current routine around toilet training, being left solo during school/work hours, and desexing/vaccination status?\n\nThank you so much!\nNgā mihi`
  );
  const [redFlagInput, setRedFlagInput] = useState('');
  const [redFlagResult, setRedFlagResult] = useState<RedFlagResult | null>(null);
  const [redFlagError, setRedFlagError] = useState('');
  const [breedSearch, setBreedSearch] = useState('');

  // Services & AI Advisor
  const [serviceCat, setServiceCat] = useState<'All' | 'Vet' | 'Park' | 'Training' | 'Groomer'>('All');
  const [aiProvider, setAiProvider] = useState<'auto' | 'groq' | 'openai' | 'gemini'>('auto');
  const [aiStatus, setAiStatus] = useState<{ groq: boolean; openai: boolean; gemini: boolean }>({
    groq: false,
    openai: false,
    gemini: false,
  });
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<
    { role: 'user' | 'assistant'; text: string; badge?: string }[]
  >([
    {
      role: 'assistant',
      text: 'Kia ora! Ask me anything about choosing a small-to-medium dog across Auckland and Hamilton, preparing your daughter for meet-and-greets, or pairing the right starter gear.',
    },
  ]);

  // Bots
  const [autoLoop, setAutoLoop] = useState(false);
  const [customBotTask, setCustomBotTask] = useState('');

  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setAiStatus(data);
      })
      .catch(() => {});
  }, []);

  const getDriveMins = (dog: Dog): number => {
    const table = DRIVE_TIMES[workspace.origin as OriginSuburb] ?? DRIVE_TIMES.Pukekohe;
    return table[dog.region] ?? 45;
  };

  const favDogs = dogs.filter((d) => workspace.favorites.includes(d.id));

  const copyTextSafe = (text: string, msg: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => onToast(msg))
        .catch(() => onToast('Copy failed — please select and copy manually.'));
    } else {
      onToast('Clipboard unavailable in this browser.');
    }
  };

  const handleCopyRoute = () => {
    if (!favDogs.length) {
      onToast('Save a dog to your shortlist first.');
      return;
    }
    const text =
      `PupMatch NZ Weekend Route (from ${workspace.origin}):\n` +
      favDogs
        .map(
          (d) =>
            `- ${d.name} (${d.region}, ${formatTravelTime(getDriveMins(d), d.region)}) @ ${d.shelterName} [${
              workspace.statuses[d.id] || 'Watching'
            }]`
        )
        .join('\n');
    copyTextSafe(text, 'Weekend route summary copied.');
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(
      {
        origin: workspace.origin,
        exportedAt: new Date().toISOString(),
        shortlist: favDogs,
      },
      null,
      2
    );
    copyTextSafe(payload, 'Shortlist JSON copied.');
  };

  // Budget math
  const councilReg = council === 'Auckland' ? 110 : 95;
  const foodCost = budgetSize === 'Small' ? 720 : 1080;
  const vetInsCost = budgetSize === 'Small' ? 780 : 920;
  const starterGear = 320;
  const groomCost = includeGrooming ? (budgetSize === 'Small' ? 480 : 570) : 0;
  const firstYearTotal = adoptionFee + starterGear + councilReg + foodCost + vetInsCost + groomCost;
  const monthlyOngoing = Math.round((foodCost + vetInsCost + groomCost + councilReg) / 12);

  // Onboarding math
  const totalTasks = ONBOARDING_PHASES.reduce((s, p) => s + p.items.length, 0);
  const completedTasks = ONBOARDING_PHASES.reduce(
    (s, p) => s + p.items.filter((i) => workspace.onboarding[i.id]).length,
    0
  );
  const onboardingPct = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Red-flag check
  const runRedFlag = async (sampleText?: string) => {
    const text = (sampleText ?? redFlagInput).trim();
    if (!text) {
      setRedFlagError('Paste listing text first.');
      return;
    }
    setRedFlagError('');
    try {
      const res = await fetch('/api/redflag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed.');
      setRedFlagResult(data);
    } catch (err) {
      setRedFlagError(err instanceof Error ? err.message : 'Unable to analyze listing.');
    }
  };

  // Offline quick guide (explicit user-invoked local helper)
  const buildOfflineGuide = (prompt: string): string => {
    const p = prompt.toLowerCase();
    if (p.includes('shortlist') || p.includes('compare')) {
      if (!favDogs.length) {
        return 'Shortlist one or two dogs on Adopt & Match first so we can compare drive times and suitability.';
      }
      const closest = [...favDogs].sort((a, b) => getDriveMins(a) - getDriveMins(b))[0];
      return `From your ${favDogs.length} shortlisted dog(s), ${closest.name} (${closest.breed}) is closest at ${formatTravelTime(
        getDriveMins(closest),
        closest.region
      )} from ${workspace.origin}. Low-shedding dogs like Cavoodles and Bichons simplify indoor family care.`;
    }
    if (p.includes('spca') || p.includes('question')) {
      return 'Top 3 SPCA questions: (1) How do they react around gentle children moving quickly? (2) Can they settle comfortably solo for 4–6 hours? (3) Is there any toy, bed, or food guarding history?';
    }
    return 'In Week 1, give your dog a quiet bolster bed away from busy hallways, keep greeting sessions calm and seated, and reward gentle eye contact with soft NZ lamb treats.';
  };

  const submitAiPrompt = async (promptOverride?: string) => {
    const prompt = (promptOverride ?? aiPrompt).trim();
    if (!prompt) return;
    if (!promptOverride) setAiPrompt('');
    setAiMessages((prev) => [...prev, { role: 'user', text: prompt }]);
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          provider: aiProvider,
          origin: workspace.origin,
          favoriteIds: workspace.favorites,
          cartSummary: cart.map((c) => `${c.quantity}x ${c.name}`),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text: data.error || 'AI service unavailable.',
            badge: 'Setup Required',
          },
        ]);
      } else {
        setAiMessages((prev) => [
          ...prev,
          { role: 'assistant', text: data.reply, badge: data.model },
        ]);
      }
    } catch {
      setAiMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Network error reaching the server AI route.',
          badge: 'Connection Error',
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  // Bots
  const runBot = (id: string) => {
    if (id === 'mw26') {
      onAddBotLog(
        'MyWorkerbot26',
        `Synced ${favDogs.length} shortlisted dogs and ${orders.length} order(s) from ${workspace.origin}.`
      );
    } else if (id === 'scout') {
      const closest = [...favDogs].sort((a, b) => getDriveMins(a) - getDriveMins(b))[0];
      const further = favDogs.filter((d) => getDriveMins(d) > 105).length;
      onAddBotLog(
        'ScoutBot',
        closest
          ? `Closest is ${closest.name} (${formatTravelTime(getDriveMins(closest), closest.region)}). ${further} wider-NZ option(s) shortlisted.`
          : 'No shortlisted dogs to route yet.'
      );
    } else if (id === 'guard') {
      onAddBotLog(
        'GuardBot',
        `Verified ${dogs.length} listings — ${dogs.filter((d) => d.kids).length} marked kid-friendly.`
      );
    } else if (id === 'followup') {
      const watching = favDogs.filter(
        (d) => (workspace.statuses[d.id] ?? 'Watching') === 'Watching'
      ).length;
      onAddBotLog(
        'FollowUpBot',
        watching
          ? `${watching} shortlisted dog(s) still on Watching — send your inquiry message soon.`
          : 'All shortlisted dogs have active follow-ups.'
      );
    }
  };

  const runAllBots = () => {
    BOT_CREW.forEach((b) => runBot(b.id));
    onToast('Automation crew scan complete.');
  };

  useEffect(() => {
    if (!autoLoop) return;
    const timer = setInterval(runAllBots, 30000);
    return () => clearInterval(timer);
  }, [autoLoop, favDogs.length, orders.length, workspace.origin]);

  const watchingCount = favDogs.filter(
    (d) => (workspace.statuses[d.id] ?? 'Watching') === 'Watching'
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Workspace Header & Sub-Nav */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 pb-5 no-print">
        <div>
          <p className="text-xs font-medium text-stone-500">
            Origin: {workspace.origin} · {favDogs.length} shortlisted
          </p>
          <h1 className="font-display text-3xl font-semibold text-stone-950 mt-1">
            Adoption Planner &amp; NZ Toolkit
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 bg-white hover:border-stone-300 font-medium text-stone-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 bg-white hover:border-stone-300 font-medium text-stone-700 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>
          <button
            type="button"
            onClick={onResetDemoData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-200 bg-white hover:border-stone-300 font-medium text-stone-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 no-print">
        {[
          { id: 'route', label: 'Route & Shortlist' },
          { id: 'budget', label: 'Cost Estimator' },
          { id: 'onboarding', label: 'First 30 Days' },
          { id: 'safety', label: 'Shelters & Red-Flag' },
          { id: 'ai', label: 'Services & AI Advisor' },
          {
            id: 'bots',
            label: watchingCount > 0 ? `MyWorkerbot26 (${watchingCount})` : 'MyWorkerbot26',
          },
        ].map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as PlannerTab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ================= 1. ROUTE & SHORTLIST ================= */}
      {subTab === 'route' && (
        <div className="space-y-6 no-print">
          <div className="bg-white border border-stone-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-950">
                Weekend Route Planner
              </h2>
              <p className="text-xs text-stone-600 mt-1">
                Grouped by region from {workspace.origin} for one calm Saturday trip.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={favDogs.length < 2}
                onClick={() => setCompareOpen(true)}
                className="px-4 py-2 rounded-lg bg-teal-900 hover:bg-teal-950 disabled:bg-stone-300 text-white text-xs font-medium cursor-pointer"
              >
                Compare Side-by-Side
              </button>
              <button
                type="button"
                disabled={favDogs.length === 0 && applications.length === 0}
                onClick={() => setPrintOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-stone-200 hover:border-stone-300 disabled:opacity-40 text-xs font-medium text-stone-800 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / PDF Pack</span>
              </button>
              <button
                type="button"
                disabled={favDogs.length === 0 && applications.length === 0}
                onClick={() => {
                  exportFamilyPackPdf({
                    origin: workspace.origin,
                    shortlistedDogs: favDogs,
                    applications,
                    statuses: workspace.statuses,
                    notes: workspace.notes,
                    kidVotes: workspace.kidVotes,
                    getDriveMins,
                  });
                  onToast('Downloaded pupmatch-nz-family-pack.pdf');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-stone-200 hover:border-stone-300 disabled:opacity-40 text-xs font-medium text-stone-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export PDF</span>
              </button>
              <button
                type="button"
                onClick={handleCopyRoute}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-stone-200 hover:border-stone-300 text-xs font-medium text-stone-800 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Route</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {ALL_DOG_REGIONS.filter(
              (reg) =>
                reg === 'South Auckland / Franklin' ||
                reg === 'Auckland' ||
                reg === 'Hamilton' ||
                favDogs.some((d) => d.region === reg)
            ).map((reg) => {
              const items = favDogs.filter((d) => d.region === reg);
              const mins =
                (DRIVE_TIMES[workspace.origin as OriginSuburb] ?? DRIVE_TIMES.Pukekohe)[reg] ?? 45;

              return (
                <div
                  key={reg}
                  className="bg-white border border-stone-200 rounded-xl p-5 space-y-4"
                >
                  <div className="flex items-baseline justify-between border-b border-stone-100 pb-3">
                    <h3 className="font-display text-lg font-semibold text-stone-950">{reg}</h3>
                    <span className="font-mono text-xs text-stone-600 tabular-nums">
                      {formatTravelTime(mins, reg)}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <p className="text-xs text-stone-400 py-6 text-center">
                      No shortlisted dogs in this region yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {items.map((dog) => (
                        <div
                          key={dog.id}
                          className="p-3.5 rounded-lg bg-stone-50 border border-stone-200 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-stone-900">
                              {dog.name} · {dog.breed}
                            </span>
                            <button
                              type="button"
                              onClick={() => onToggleFavorite(dog.id)}
                              className="text-xs text-rose-700 hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                          <p className="text-xs text-stone-600">
                            {dog.shelterName} ·{' '}
                            <span className="font-mono tabular-nums">${dog.feeNum}</span>
                          </p>
                          <p className="text-[11px] text-stone-500">
                            {dog.shelterAddress} ·{' '}
                            <a
                              href={`tel:${dog.phone.replace(/\s+/g, '')}`}
                              className="font-mono text-teal-900 hover:underline"
                            >
                              {dog.phone}
                            </a>
                          </p>
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setFormDog(dog)}
                              className="text-[11px] font-medium text-teal-900 hover:underline cursor-pointer"
                            >
                              Open Online / Offline Form →
                            </button>
                          </div>
                          <input
                            type="text"
                            value={noteDrafts[dog.id] ?? ''}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({ ...prev, [dog.id]: e.target.value }))
                            }
                            onBlur={() => onUpdateNote(dog.id, noteDrafts[dog.id] ?? '')}
                            placeholder="Meet-and-greet note (saves on blur)..."
                            className="w-full px-2.5 py-1.5 rounded-md border border-stone-200 bg-white text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= 2. COST ESTIMATOR ================= */}
      {subTab === 'budget' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-stone-950">
              NZ First-Year Cost Estimator
            </h2>
            <p className="text-xs text-stone-600">
              Compare Auckland Council vs. Hamilton City Council annual registration and ongoing costs.
            </p>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Council Region
              </label>
              <select
                value={council}
                onChange={(e) => setCouncil(e.target.value as 'Auckland' | 'Hamilton')}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm"
              >
                <option value="Auckland">Auckland Council (Desexed ~$110/yr)</option>
                <option value="Hamilton">Hamilton City Council (Desexed ~$95/yr)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Dog Size</label>
              <select
                value={budgetSize}
                onChange={(e) => setBudgetSize(e.target.value as 'Small' | 'Medium')}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm"
              >
                <option value="Small">Small (&lt;10kg)</option>
                <option value="Medium">Medium (10–20kg)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Adoption Fee ($ NZD)
              </label>
              <input
                type="number"
                min={0}
                max={2000}
                value={adoptionFee}
                onChange={(e) => setAdoptionFee(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm font-mono tabular-nums"
              />
              {favDogs.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {favDogs.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setAdoptionFee(d.feeNum);
                        setBudgetSize(d.size);
                      }}
                      className="text-[11px] px-2 py-1 rounded border border-stone-200 hover:border-teal-800 text-stone-700 cursor-pointer"
                    >
                      Use {d.name} (${d.feeNum})
                    </button>
                  ))}
                </div>
              )}
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeGrooming}
                onChange={(e) => setIncludeGrooming(e.target.checked)}
                className="rounded text-teal-900"
              />
              Include professional grooming (~6 visits/year)
            </label>
          </div>

          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 space-y-5">
            <div className="flex items-baseline justify-between border-b border-stone-200 pb-4">
              <div>
                <p className="text-xs font-medium text-stone-500">Estimated First-Year Total</p>
                <p className="font-mono text-3xl font-semibold text-stone-950 tabular-nums mt-1">
                  ${firstYearTotal.toLocaleString()} NZD
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-stone-500">Monthly Ongoing</p>
                <p className="font-mono text-xl font-semibold text-teal-900 tabular-nums mt-1">
                  ${monthlyOngoing}/mo
                </p>
              </div>
            </div>

            <div className="divide-y divide-stone-100 text-sm">
              {[
                ['Adoption Fee (one-off)', adoptionFee],
                ['Starter Gear (bed, crate, harness)', starterGear],
                [`${council} Council Registration`, councilReg],
                ['Quality Food & Treats (12 mo)', foodCost],
                ['Vet Wellness / Insurance Est. (12 mo)', vetInsCost],
                ['Grooming (~6 visits/yr)', groomCost],
              ].map(([label, val]) => (
                <div key={String(label)} className="py-2.5 flex justify-between">
                  <span className="text-stone-600">{label}</span>
                  <span className="font-mono font-semibold text-stone-950 tabular-nums">
                    ${val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= 3. FIRST 30 DAYS (3-3-3) ================= */}
      {subTab === 'onboarding' && (
        <div className="space-y-5">
          <div className="bg-white border border-stone-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-950">
                First 30 Days — The 3-3-3 Rescue Roadmap
              </h2>
              <p className="text-xs text-stone-600 mt-1">
                Track settling-in milestones across the first 3 days, 3 weeks, and 3 months.
              </p>
            </div>
            <span className="font-mono text-sm font-semibold text-teal-900 tabular-nums">
              {onboardingPct}% complete ({completedTasks}/{totalTasks})
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {ONBOARDING_PHASES.map((group) => (
              <div
                key={group.phase}
                className="bg-white border border-stone-200 rounded-xl p-5 space-y-3"
              >
                <h3 className="font-display text-lg font-semibold text-stone-950">
                  {group.phase}
                </h3>
                <div className="space-y-2">
                  {group.items.map((item) => {
                    const checked = Boolean(workspace.onboarding[item.id]);
                    return (
                      <label
                        key={item.id}
                        className="flex items-start gap-2.5 p-2.5 rounded-lg bg-stone-50 border border-stone-200 cursor-pointer text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => onToggleOnboarding(item.id, e.target.checked)}
                          className="mt-0.5 rounded text-teal-900"
                        />
                        <span className={checked ? 'line-through text-stone-400' : 'text-stone-800'}>
                          {item.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= 4. SHELTERS, RED-FLAG & BREEDS ================= */}
      {subTab === 'safety' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SHELTERS.map((s) => (
              <div
                key={s.name}
                className="bg-white border border-stone-200 hover:border-teal-800 rounded-xl p-5 transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <p className="text-xs text-stone-500">{s.region}</p>
                  <h3 className="font-display text-lg font-semibold text-stone-950">{s.name}</h3>
                  <p className="text-xs text-stone-700">{s.address}</p>
                  <p className="text-xs font-mono text-teal-900">{s.phone}</p>
                  <p className="text-xs text-stone-600 leading-relaxed pt-1">{s.summary}</p>
                </div>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-xs font-medium text-teal-900 underline"
                >
                  Open live listings →
                </a>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Inquiry Template */}
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold text-stone-950">
                    Shelter Inquiry Template
                  </h2>
                  <p className="text-xs text-stone-500">
                    Customize and copy before contacting SPCA or foster rescues.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyTextSafe(inquiryText, 'Inquiry template copied.')}
                  className="px-3.5 py-2 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-xs font-medium cursor-pointer"
                >
                  Copy Message
                </button>
              </div>
              <textarea
                rows={7}
                value={inquiryText}
                onChange={(e) => setInquiryText(e.target.value)}
                className="w-full p-3.5 rounded-lg border border-stone-200 text-xs leading-relaxed"
              />
            </div>

            {/* Red-Flag Checker */}
            <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-stone-950">
                  Listing Red-Flag &amp; Safety Checker
                </h2>
                <p className="text-xs text-stone-500">
                  Paste any Trade Me or social post to check for missing medical or safety details.
                </p>
              </div>
              <textarea
                rows={4}
                value={redFlagInput}
                onChange={(e) => setRedFlagInput(e.target.value)}
                placeholder="Paste adoption or rehoming text here..."
                className="w-full p-3.5 rounded-lg border border-stone-200 text-xs"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => runRedFlag()}
                  className="px-4 py-2 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-xs font-medium cursor-pointer"
                >
                  Analyze Listing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const sample =
                      "Free to good home! Cute small puppy, urgent rehome this weekend. Not yet desexed or vaccinated, hasn't been around young kids.";
                    setRedFlagInput(sample);
                    runRedFlag(sample);
                  }}
                  className="px-4 py-2 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Try Sample Post
                </button>
              </div>

              {redFlagError && <p className="text-xs text-rose-700">{redFlagError}</p>}

              {redFlagResult && (
                <div className="space-y-2 pt-2">
                  <p className="text-xs font-semibold text-stone-900">
                    Risk Assessment: {redFlagResult.riskLevel}
                  </p>
                  {redFlagResult.flags.length === 0 ? (
                    <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-teal-900 text-xs flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        No major red flags detected. Still verify vet records and NZCAR microchip.
                      </span>
                    </div>
                  ) : (
                    redFlagResult.flags.map((flag, i) => (
                      <div
                        key={i}
                        className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2"
                      >
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                        <span>{flag}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Breed Guide */}
          <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-stone-950">
                NZ Small-to-Medium Breed Compatibility Guide
              </h2>
              <input
                type="text"
                value={breedSearch}
                onChange={(e) => setBreedSearch(e.target.value)}
                placeholder="Filter breeds..."
                className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {BREED_GUIDE.filter((b) =>
                b.name.toLowerCase().includes(breedSearch.trim().toLowerCase())
              ).map((b) => (
                <div
                  key={b.name}
                  className="p-4 rounded-lg bg-stone-50 border border-stone-200 space-y-1.5"
                >
                  <div className="flex items-baseline justify-between">
                    <h3 className="font-display text-base font-semibold text-stone-950">
                      {b.name}
                    </h3>
                    <span className="font-mono text-xs text-teal-900">Kids {b.kidScore}</span>
                  </div>
                  <p className="text-[11px] text-stone-500">
                    {b.size} · Shedding: {b.shed} · {b.groom}
                  </p>
                  <p className="text-xs text-stone-700">{b.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= 5. SERVICES & AI ADVISOR ================= */}
      {subTab === 'ai' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* AI Advisor */}
          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-stone-950">
                  PupMatch AI Adoption &amp; Gear Advisor
                </h2>
                <p className="text-xs text-stone-600 mt-0.5">
                  Powered on the server by Groq, OpenAI, or Gemini (configured via Settings &gt;
                  Secrets).
                </p>
              </div>
              <select
                value={aiProvider}
                onChange={(e) =>
                  setAiProvider(e.target.value as 'auto' | 'groq' | 'openai' | 'gemini')
                }
                aria-label="AI Provider"
                className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-medium"
              >
                <option value="auto">Auto (Best Configured)</option>
                <option value="groq">Groq {aiStatus.groq ? '(Active)' : '(Not Set)'}</option>
                <option value="openai">OpenAI {aiStatus.openai ? '(Active)' : '(Not Set)'}</option>
                <option value="gemini">Gemini {aiStatus.gemini ? '(Active)' : '(Not Set)'}</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                'Which of my shortlisted dogs fits a gentle kid-friendly home?',
                'Give me 3 questions to ask SPCA Mangere about a small rescue dog',
                'How do I help a shy rescue dog bond with my daughter in week 1?',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => submitAiPrompt(q)}
                  className="px-3 py-1.5 rounded-lg border border-stone-200 hover:border-teal-800 text-xs text-stone-700 cursor-pointer text-left"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-3 min-h-[240px] max-h-[360px] overflow-y-auto text-xs sm:text-sm">
              {aiMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-lg ${
                    msg.role === 'user'
                      ? 'bg-teal-900 text-white ml-8'
                      : 'bg-white border border-stone-200 text-stone-800 mr-8'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-semibold opacity-80">
                      {msg.role === 'user' ? 'You' : 'PupMatch Advisor'}
                    </span>
                    {msg.badge && (
                      <span className="text-[11px] font-mono text-stone-500">{msg.badge}</span>
                    )}
                  </div>
                  <p className="leading-relaxed whitespace-pre-line">{msg.text}</p>
                </div>
              ))}
              {aiLoading && <p className="text-xs text-stone-500">Thinking...</p>}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitAiPrompt();
              }}
              className="flex flex-wrap gap-2"
            >
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Ask about breeds, council fees, SPCA visits, or starter gear..."
                className="flex-1 min-w-[200px] px-3.5 py-2.5 rounded-lg border border-stone-200 text-sm"
              />
              <button
                type="submit"
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-xs font-medium cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Ask AI</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const q = aiPrompt.trim() || 'Compare my shortlist';
                  if (aiPrompt.trim()) setAiPrompt('');
                  setAiMessages((prev) => [
                    ...prev,
                    { role: 'user', text: q },
                    { role: 'assistant', text: buildOfflineGuide(q), badge: 'Offline Guide' },
                  ]);
                }}
                className="px-3.5 py-2.5 rounded-lg border border-stone-200 hover:border-stone-300 text-xs font-medium text-stone-700 cursor-pointer"
              >
                Offline Guide
              </button>
            </form>
          </div>

          {/* Local Services */}
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-950">
                Pukekohe &amp; Franklin Services
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Vets, fenced dog parks, gentle trainers, and low-shed groomers.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Vet', 'Park', 'Training', 'Groomer'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setServiceCat(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    serviceCat === cat
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {LOCAL_SERVICES.filter((s) => serviceCat === 'All' || s.cat === serviceCat).map(
                (service) => (
                  <div
                    key={service.name}
                    className="p-3.5 rounded-lg bg-stone-50 border border-stone-200 space-y-1"
                  >
                    <p className="text-[11px] text-stone-500">
                      {service.cat} · {service.area}
                    </p>
                    <h3 className="text-sm font-semibold text-stone-950">{service.name}</h3>
                    <p className="text-xs text-stone-600">{service.info}</p>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= 6. MYWORKERBOT26 AUTOMATION CREW ================= */}
      {subTab === 'bots' && (
        <div className="space-y-5">
          <div className="bg-stone-900 text-stone-100 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-white">
                MyWorkerbot26 &amp; Automation Crew
              </h2>
              <p className="text-xs sm:text-sm text-stone-300 mt-1">
                Monitors your shortlist drive times, safety filters, follow-ups, and storefront orders.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={runAllBots}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-medium cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Run Full Crew</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoLoop((v) => !v);
                  onAddBotLog('MyWorkerbot26', autoLoop ? 'Auto-loop paused.' : 'Auto-loop started (30s).');
                }}
                className="px-4 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-xs font-medium cursor-pointer"
              >
                Auto-Loop (30s): {autoLoop ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={onClearBotLogs}
                className="px-3 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-medium cursor-pointer"
              >
                Clear Log
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-3">
              {BOT_CREW.map((bot) => (
                <div
                  key={bot.id}
                  className="bg-white border border-stone-200 rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-stone-950">{bot.name}</h3>
                    <p className="text-xs text-stone-500">{bot.role}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => runBot(bot.id)}
                    className="px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-medium cursor-pointer"
                  >
                    Run
                  </button>
                </div>
              ))}
            </div>

            <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-stone-950">Activity Log</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!customBotTask.trim()) return;
                    onAddBotLog('MyWorkerbot26', `Queued task: "${customBotTask.trim()}"`);
                    setCustomBotTask('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={customBotTask}
                    onChange={(e) => setCustomBotTask(e.target.value)}
                    placeholder="Queue task for MyWorkerbot26..."
                    className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-medium cursor-pointer"
                  >
                    Queue
                  </button>
                </form>
              </div>

              <div className="bg-stone-950 text-stone-200 font-mono text-xs rounded-xl p-4 space-y-2 min-h-[220px] max-h-[320px] overflow-y-auto">
                {workspace.botLogs.length === 0 ? (
                  <p className="text-stone-400">
                    Crew standing by. Click Run Full Crew to audit your shortlist and orders.
                  </p>
                ) : (
                  workspace.botLogs.map((log, i) => <div key={i}>{log}</div>)
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODALS ================= */}
      {/* Compare Side-by-Side Modal */}
      {compareOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCompareOpen(false);
          }}
        >
          <div className="bg-white border border-stone-200 rounded-2xl max-w-4xl w-full p-6 max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-stone-950">
                Side-by-Side Shortlist Comparison
              </h2>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200">
                    <th className="p-2.5 text-stone-500">Feature</th>
                    {favDogs.map((d) => (
                      <th key={d.id} className="p-2.5 font-display text-sm text-stone-950">
                        {d.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  <tr>
                    <td className="p-2.5 font-semibold">Breed</td>
                    {favDogs.map((d) => (
                      <td key={d.id} className="p-2.5">{d.breed}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-2.5 font-semibold">Travel Time</td>
                    {favDogs.map((d) => (
                      <td key={d.id} className="p-2.5 font-mono tabular-nums">
                        {formatTravelTime(getDriveMins(d), d.region)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-2.5 font-semibold">Adoption Fee</td>
                    {favDogs.map((d) => (
                      <td key={d.id} className="p-2.5 font-mono tabular-nums">${d.feeNum}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-2.5 font-semibold">Low-Shedding</td>
                    {favDogs.map((d) => (
                      <td key={d.id}>{d.lowShed ? 'Yes' : 'No'}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-2.5 font-semibold">Comfortable Solo</td>
                    {favDogs.map((d) => (
                      <td key={d.id}>{d.soloOk ? 'Yes' : 'Needs company'}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Printable & PDF Family Shortlist + Applications Pack Modal */}
      {printOpen && (
        <ShortlistPackModal
          origin={workspace.origin}
          shortlistedDogs={favDogs}
          applications={applications}
          statuses={workspace.statuses}
          notes={workspace.notes}
          kidVotes={workspace.kidVotes}
          getDriveMins={getDriveMins}
          onClose={() => setPrintOpen(false)}
          onToast={onToast}
        />
      )}

      {/* Import JSON Modal */}
      {importOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setImportOpen(false);
          }}
        >
          <div className="bg-white border border-stone-200 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-stone-950">
                Import Shortlist JSON
              </h2>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={6}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='{"origin": "Pukekohe", "shortlist": [...]}'
              className="w-full p-3 rounded-lg border border-stone-200 text-xs font-mono"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="px-4 py-2 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onImportWorkspaceJson(importText);
                  setImportText('');
                  setImportOpen(false);
                }}
                className="px-4 py-2 rounded-lg bg-teal-900 text-white text-xs font-medium cursor-pointer"
              >
                Restore Shortlist
              </button>
            </div>
          </div>
        </div>
      )}
      {formDog && (
        <AdoptionFormModal
          dog={formDog}
          origin={workspace.origin}
          travelMins={getDriveMins(formDog)}
          existingApplications={applications}
          onClose={() => setFormDog(null)}
          onSubmitApplication={onSubmitApplication}
          onToast={onToast}
        />
      )}
    </div>
  );
};
