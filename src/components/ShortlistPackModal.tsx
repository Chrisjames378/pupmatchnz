import React, { useState } from 'react';
import { Download, Mail, MapPin, Phone, Printer, Star, X } from 'lucide-react';
import { formatTravelTime, MEET_QUESTIONS, resolveSpcaRecipient } from '../data/nzReference';
import type { AdoptionApplication, Dog, KidVote, OriginSuburb } from '../types';
import { exportFamilyPackPdf } from '../utils/pdfExport';
import { SpcaEmailPanel } from './SpcaEmailPanel';

interface ShortlistPackModalProps {
  origin: OriginSuburb;
  shortlistedDogs: Dog[];
  applications: AdoptionApplication[];
  statuses: Record<string, string>;
  notes: Record<string, string>;
  kidVotes: Record<string, KidVote>;
  getDriveMins: (dog: Dog) => number;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const ShortlistPackModal: React.FC<ShortlistPackModalProps> = ({
  origin,
  shortlistedDogs,
  applications,
  statuses,
  notes,
  kidVotes,
  getDriveMins,
  onClose,
  onToast,
}) => {
  const [emailingAppId, setEmailingAppId] = useState<string | null>(null);

  const handleDownloadPdf = () => {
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
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-xs flex items-center justify-center p-4 print-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-stone-200 rounded-2xl max-w-4xl w-full p-6 max-h-[90vh] overflow-y-auto space-y-6 print-only-area">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4 no-print">
          <div>
            <h2 className="font-display text-xl font-semibold text-stone-950">
              Family Shortlist &amp; Applications Pack
            </h2>
            <p className="text-xs text-stone-600 mt-0.5">
              Offline review pack for parents and kids — print or export a PDF file.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-xs font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-stone-200 hover:border-stone-300 text-stone-800 text-xs font-medium cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Pack</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close offline pack"
              className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="space-y-6">
          <div className="border-b border-stone-200 pb-3">
            <h3 className="font-display text-xl font-semibold text-stone-950">
              PupMatch NZ · Family Shortlist &amp; Applications Review
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              Origin: {origin} · {new Date().toLocaleDateString()} · {shortlistedDogs.length}{' '}
              shortlisted · {applications.length} application{applications.length === 1 ? '' : 's'}
            </p>
          </div>

          {/* Section 1: Shortlisted Dog Profiles */}
          <div className="space-y-3">
            <h4 className="font-display text-base font-semibold text-stone-950">
              1. Shortlisted Rescue Dog Profiles
            </h4>
            {shortlistedDogs.length === 0 ? (
              <p className="text-xs text-stone-500 p-4 rounded-xl bg-stone-50 border border-stone-200">
                No shortlisted dogs yet. Heart dogs on Adopt &amp; Match to include their profiles here.
              </p>
            ) : (
              shortlistedDogs.map((d) => {
                const vote = kidVotes[d.id];
                return (
                  <div
                    key={d.id}
                    className="border border-stone-200 rounded-xl p-4 space-y-2.5 break-inside-avoid"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h5 className="font-display text-base font-semibold text-stone-950">
                        {d.name} — {d.breed} ({d.size}, {d.age})
                      </h5>
                      <span className="font-mono text-xs text-teal-900 font-semibold tabular-nums">
                        {formatTravelTime(getDriveMins(d), d.region)} · ${d.feeNum} NZD ·{' '}
                        {statuses[d.id] || 'Watching'}
                      </span>
                    </div>

                    <p className="text-xs text-stone-700 leading-relaxed">{d.bio}</p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600">
                      <span className="font-semibold text-stone-800">{d.shelterName}</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-teal-800" />
                        <span>{d.shelterAddress}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Phone className="w-3 h-3 text-teal-800" />
                        <span>{d.phone}</span>
                      </span>
                    </div>

                    <div className="text-xs text-stone-500 flex flex-wrap gap-x-3 gap-y-1">
                      <span>{d.lowShed ? 'Low-Shedding' : 'Regular Coat'}</span>
                      <span>·</span>
                      <span>{d.kids ? 'Kid-Friendly' : 'Older Kids'}</span>
                      <span>·</span>
                      <span>{d.soloOk ? 'OK Solo 4–6 hrs' : 'Needs Company'}</span>
                    </div>

                    {vote && (
                      <p className="text-xs text-amber-900 flex items-center gap-1.5 pt-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 shrink-0" />
                        <span>
                          Kids Score: Fluff {vote.fluff}/5 · Cuddle {vote.cuddle}/5 · Fun{' '}
                          {vote.energy}/5
                          {vote.note ? ` — "${vote.note}"` : ''}
                        </span>
                      </p>
                    )}

                    <p className="text-xs text-stone-500 pt-2 border-t border-dashed border-stone-200">
                      Parent Notes: {notes[d.id] || '________________________________________'}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          {/* Section 2: Submitted Adoption Applications */}
          <div className="space-y-3">
            <h4 className="font-display text-base font-semibold text-stone-950">
              2. Submitted Adoption Applications
            </h4>
            {applications.length === 0 ? (
              <p className="text-xs text-stone-500 p-4 rounded-xl bg-stone-50 border border-stone-200">
                No online applications submitted yet. Use Online / Offline Form on any dog card to
                log an application.
              </p>
            ) : (
              applications.map((app) => {
                const spca = resolveSpcaRecipient(app.shelterName, app.region);
                const isOpenEmail = emailingAppId === app.id;
                return (
                  <div
                    key={app.id}
                    className="border border-stone-200 rounded-xl p-4 space-y-2 text-xs break-inside-avoid"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-stone-950">
                        Application #{app.id} — {app.dogName} ({app.dogBreed})
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-stone-500 tabular-nums">
                          {new Date(app.createdAt).toLocaleDateString()} · {app.mode.toUpperCase()}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEmailingAppId(isOpenEmail ? null : app.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-teal-800/40 bg-teal-50 hover:bg-teal-100 text-teal-950 font-medium cursor-pointer no-print"
                        >
                          <Mail className="w-3 h-3" />
                          <span>{isOpenEmail ? 'Close Email' : 'Email to SPCA'}</span>
                        </button>
                      </div>
                    </div>
                    <p className="text-stone-700">
                      <span className="font-medium">Place:</span> {app.shelterName} ·{' '}
                      {app.shelterAddress} · {app.shelterPhone}
                      {' · '}
                      <span className="font-mono text-teal-900">{spca.email}</span>
                    </p>
                    <p className="text-stone-700">
                      <span className="font-medium">Applicant:</span> {app.applicantName} · {app.phone}{' '}
                      · {app.email} · {app.homeAddress}
                    </p>
                    <p className="text-stone-600">
                      {app.kidsAges} · {app.fencingType} · Solo {app.soloHours} · Pickup:{' '}
                      {app.handoverMethod.replace(/_/g, ' ')}
                    </p>
                    {app.notes && <p className="text-stone-500 italic">“{app.notes}”</p>}
                    {isOpenEmail && (
                      <div className="pt-2">
                        <SpcaEmailPanel
                          application={app}
                          onToast={onToast}
                          onClose={() => setEmailingAppId(null)}
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Section 3: Meet-and-Greet Questions */}
          <div className="border border-stone-200 rounded-xl p-4 space-y-2 text-xs break-inside-avoid">
            <h4 className="font-display text-base font-semibold text-stone-950">
              3. Questions for Shelter &amp; Meet-and-Greet
            </h4>
            <ul className="space-y-1 pl-4 list-disc text-stone-700">
              {MEET_QUESTIONS.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
