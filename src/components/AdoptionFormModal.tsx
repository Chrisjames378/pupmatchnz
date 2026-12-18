import React, { useState } from 'react';
import { CheckCircle2, Copy, Download, Mail, MapPin, Phone, Printer, X } from 'lucide-react';
import { formatTravelTime, resolveSpcaRecipient } from '../data/nzReference';
import type { AdoptionApplication, Dog, OriginSuburb } from '../types';
import { CelebrationConfetti } from './CelebrationConfetti';
import { DogPortrait } from './DogPortrait';
import { SpcaEmailPanel } from './SpcaEmailPanel';

interface AdoptionFormModalProps {
  dog: Dog;
  origin: OriginSuburb;
  travelMins: number;
  existingApplications: AdoptionApplication[];
  onClose: () => void;
  onSubmitApplication: (
    payload: Omit<AdoptionApplication, 'id' | 'createdAt'>
  ) => Promise<AdoptionApplication>;
  onToast: (msg: string) => void;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const AdoptionFormModal: React.FC<AdoptionFormModalProps> = ({
  dog,
  origin,
  travelMins,
  existingApplications,
  onClose,
  onSubmitApplication,
  onToast,
}) => {
  const defaultHandover: AdoptionApplication['handoverMethod'] =
    dog.region === 'Christchurch / South Island' || dog.region === 'Wellington / Lower North Island'
      ? 'pet_flight_courier'
      : travelMins > 120
        ? 'meet_halfway'
        : 'drive_to_shelter';

  const [mode, setMode] = useState<'online' | 'offline'>('online');
  const [applicantName, setApplicantName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [homeAddress, setHomeAddress] = useState('');
  const [kidsAges, setKidsAges] = useState('Gentle family household (with daughter)');
  const [fencingType, setFencingType] = useState('Fully fenced residential yard');
  const [soloHours, setSoloHours] = useState('2–4 hours');
  const [handoverMethod, setHandoverMethod] =
    useState<AdoptionApplication['handoverMethod']>(defaultHandover);
  const [notes, setNotes] = useState(
    `We are interested in welcoming ${dog.name} from ${dog.shelterName} and would love to arrange a meet-and-greet or transfer plan.`
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedApp, setSubmittedApp] = useState<AdoptionApplication | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);
  const [showOfflineEmailPanel, setShowOfflineEmailPanel] = useState(false);

  const spcaRecipient = resolveSpcaRecipient(dog.shelterName, dog.region);

  const buildPlainTextForm = (blankForPaper = false): string => {
    const line = (val: string) => (blankForPaper || !val.trim() ? '__________________________________________' : val.trim());
    const handoverLabel =
      handoverMethod === 'pet_flight_courier'
        ? 'Air NZ / Licensed Pet Courier Transfer'
        : handoverMethod === 'meet_halfway'
          ? 'Meet Halfway / Arranged Pick-Up'
          : 'Direct Drive & Shelter Meet-and-Greet';

    return [
      'PUPMATCH NZ — DOG ADOPTION APPLICATION FORM',
      '====================================================================',
      `TO PLACE / SHELTER : ${dog.shelterName}`,
      `SHELTER ADDRESS    : ${dog.shelterAddress}`,
      `SHELTER PHONE      : ${dog.phone}`,
      `REGION             : ${dog.region}`,
      '--------------------------------------------------------------------',
      `DOG NAME           : ${dog.name}`,
      `BREED & SIZE       : ${dog.breed} (${dog.size}, ${dog.age})`,
      `ADOPTION FEE       : $${dog.feeNum} NZD`,
      '--------------------------------------------------------------------',
      `APPLICANT NAME     : ${line(applicantName)}`,
      `EMAIL ADDRESS      : ${line(email)}`,
      `PHONE NUMBER       : ${line(phone)}`,
      `HOME ADDRESS       : ${line(homeAddress)}`,
      `HOME AREA / ORIGIN : ${origin}`,
      `CHILDREN AT HOME   : ${line(kidsAges)}`,
      `YARD & FENCING     : ${line(fencingType)}`,
      `ALONE TIME / DAY   : ${line(soloHours)}`,
      `PICKUP / TRANSPORT : ${blankForPaper ? '[ ] Drive to shelter   [ ] Meet halfway   [ ] Pet flight/courier' : handoverLabel}`,
      '',
      'FAMILY & VET NOTES :',
      blankForPaper || !notes.trim() ? '\n____________________________________________________________________\n____________________________________________________________________' : notes.trim(),
      '',
      'DECLARATION: We confirm our household and property details are accurate and',
      'we are prepared for ongoing veterinary care, NZCAR microchip registration,',
      'and local council dog registration.',
      '',
      'Applicant Signature: ________________________   Date: ____ / ____ / 2026',
    ].join('\n');
  };

  const handleDownloadOfflineHtml = () => {
    const htmlContent = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Adoption Application — ${escapeHtml(dog.name)} (${escapeHtml(dog.shelterName)})</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #1c1917; max-width: 780px; margin: 32px auto; padding: 0 20px; line-height: 1.5; }
  h1 { font-size: 22px; margin-bottom: 4px; }
  .sub { color: #57534e; font-size: 13px; margin-bottom: 20px; }
  .box { border: 1px solid #d6d3d1; border-radius: 8px; padding: 14px 16px; margin-bottom: 18px; background: #faf9f6; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .field { border-bottom: 1px solid #a8a29e; padding: 6px 0 4px; font-size: 13px; min-height: 22px; }
  .label { font-size: 11px; font-weight: 600; color: #57534e; text-transform: uppercase; letter-spacing: 0.04em; margin-top: 10px; }
  @media print { button { display: none; } body { margin: 12px auto; } }
</style>
</head>
<body>
  <button onclick="window.print()" style="float:right;padding:8px 14px;background:#134e4a;color:#fff;border:0;border-radius:6px;cursor:pointer;">Print Form</button>
  <h1>Dog Adoption Application Form</h1>
  <p class="sub">Complete offline on paper or fill in digitally and send directly to the shelter below.</p>
  <div class="box">
    <strong>Applying For:</strong> ${escapeHtml(dog.name)} — ${escapeHtml(dog.breed)} (${escapeHtml(dog.size)}, $${dog.feeNum} NZD)<br />
    <strong>Where Located:</strong> ${escapeHtml(dog.shelterName)}<br />
    <strong>Address:</strong> ${escapeHtml(dog.shelterAddress)}<br />
    <strong>Phone:</strong> ${escapeHtml(dog.phone)} &middot; <strong>Region:</strong> ${escapeHtml(dog.region)}
  </div>
  <div class="grid">
    <div><div class="label">Applicant Full Name</div><div class="field">${escapeHtml(applicantName)}</div></div>
    <div><div class="label">Phone Number</div><div class="field">${escapeHtml(phone)}</div></div>
    <div><div class="label">Email Address</div><div class="field">${escapeHtml(email)}</div></div>
    <div><div class="label">Origin Area</div><div class="field">${escapeHtml(origin)}</div></div>
  </div>
  <div class="label">Full Street Address</div><div class="field">${escapeHtml(homeAddress)}</div>
  <div class="grid">
    <div><div class="label">Household &amp; Children Ages</div><div class="field">${escapeHtml(kidsAges)}</div></div>
    <div><div class="label">Property &amp; Fencing</div><div class="field">${escapeHtml(fencingType)}</div></div>
    <div><div class="label">Typical Solo Hours / Day</div><div class="field">${escapeHtml(soloHours)}</div></div>
    <div><div class="label">Transport / Pickup Plan</div><div class="field">${escapeHtml(handoverMethod.replace(/_/g, ' '))}</div></div>
  </div>
  <div class="label">Family Experience &amp; Questions for Shelter</div>
  <div class="field" style="min-height:54px;">${escapeHtml(notes)}</div>
  <div class="grid" style="margin-top:26px;">
    <div><div class="label">Signature</div><div class="field"></div></div>
    <div><div class="label">Date</div><div class="field"></div></div>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `adoption-form-${dog.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onToast(`Downloaded offline form for ${dog.name}.`);
  };

  const handleCopyPlain = (blankForPaper = false) => {
    const text = buildPlainTextForm(blankForPaper);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => onToast('Application form copied to clipboard.'))
        .catch(() => onToast('Copy failed — please print or download the HTML form instead.'));
    } else {
      onToast('Clipboard unavailable — use Print or Download HTML.');
    }
  };

  const handleOnlineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const saved = await onSubmitApplication({
        dogId: dog.id,
        dogName: dog.name,
        dogBreed: dog.breed,
        shelterName: dog.shelterName,
        shelterPhone: dog.phone,
        shelterAddress: dog.shelterAddress,
        region: dog.region,
        mode: 'online',
        applicantName,
        email,
        phone,
        homeAddress,
        originSuburb: origin,
        kidsAges,
        fencingType,
        soloHours,
        handoverMethod,
        notes,
      });
      setSubmittedApp(saved);
      setConfettiKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit adoption application.');
    } finally {
      setSubmitting(false);
    }
  };

  const priorCount = existingApplications.filter((a) => a.dogId === dog.id).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-xs flex items-center justify-center p-4 print-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <CelebrationConfetti activeKey={confettiKey} onComplete={() => setConfettiKey(0)} />
      <div className="bg-white border border-stone-200 rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-5 print-only-area">
        {/* Header with Dog & Exact Place Details */}
        <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-4">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-24 shrink-0 hidden sm:block no-print">
              <DogPortrait dog={dog} />
            </div>
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-medium text-stone-500">
                {dog.region} · {formatTravelTime(travelMins, dog.region)}
              </p>
              <h2 className="font-display text-2xl font-semibold text-stone-950">
                Adoption Form — {dog.name}
              </h2>
              <p className="text-xs text-stone-700 font-medium">
                {dog.shelterName} · <span className="font-mono tabular-nums">${dog.feeNum} NZD</span>
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600 pt-0.5">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-teal-800 shrink-0" />
                  <span>{dog.shelterAddress}</span>
                </span>
                <a
                  href={`tel:${dog.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1 font-mono text-teal-900 font-medium hover:underline"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>{dog.phone}</span>
                </a>
                <span className="inline-flex items-center gap-1 font-mono text-teal-900">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>{spcaRecipient.email}</span>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close adoption form"
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer no-print"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="inline-flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('online')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                mode === 'online'
                  ? 'bg-white text-stone-950 shadow-xs'
                  : 'text-stone-600 hover:text-stone-950'
              }`}
            >
              Fill Out Online
            </button>
            <button
              type="button"
              onClick={() => setMode('offline')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                mode === 'offline'
                  ? 'bg-white text-stone-950 shadow-xs'
                  : 'text-stone-600 hover:text-stone-950'
              }`}
            >
              Offline Printable / Download Form
            </button>
          </div>

          {priorCount > 0 && (
            <span className="text-xs font-medium text-teal-900 tabular-nums">
              {priorCount} saved application{priorCount === 1 ? '' : 's'} for {dog.name}
            </span>
          )}
        </div>

        {/* ================= ONLINE FORM MODE ================= */}
        {mode === 'online' && !submittedApp && (
          <form onSubmit={handleOnlineSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Applicant Full Name *
                </label>
                <input
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Email Address *
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="family@example.nz"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Mobile / Phone Number *
                </label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="021 555 0199"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Home Street Address &amp; Suburb *
                </label>
                <input
                  required
                  value={homeAddress}
                  onChange={(e) => setHomeAddress(e.target.value)}
                  placeholder="14 Elm Street, Pukekohe 2120"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Household &amp; Children
                </label>
                <input
                  value={kidsAges}
                  onChange={(e) => setKidsAges(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Property &amp; Fencing
                </label>
                <select
                  value={fencingType}
                  onChange={(e) => setFencingType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm bg-white"
                >
                  <option value="Fully fenced residential yard">Fully fenced residential yard</option>
                  <option value="Rural / lifestyle block with fenced courtyard">
                    Rural / lifestyle block with fenced courtyard
                  </option>
                  <option value="Townhouse with enclosed courtyard">
                    Townhouse with enclosed courtyard
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Usual Solo Hours per Day
                </label>
                <select
                  value={soloHours}
                  onChange={(e) => setSoloHours(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm bg-white"
                >
                  <option value="0–2 hours">0–2 hours (mostly home)</option>
                  <option value="2–4 hours">2–4 hours (school/part-time)</option>
                  <option value="4–6 hours">4–6 hours (full school/work day)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Collection / Transport Plan from {dog.region}
                </label>
                <select
                  value={handoverMethod}
                  onChange={(e) =>
                    setHandoverMethod(e.target.value as AdoptionApplication['handoverMethod'])
                  }
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm bg-white"
                >
                  <option value="drive_to_shelter">Drive directly to shelter</option>
                  <option value="meet_halfway">Meet halfway / weekend trip</option>
                  <option value="pet_flight_courier">Air NZ / licensed pet courier</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Family Intro &amp; Questions for {dog.shelterName}
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setMode('offline')}
                className="text-xs font-medium text-stone-600 hover:text-stone-950 underline cursor-pointer"
              >
                Prefer paper? Switch to Offline Form
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-xs font-medium cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Submit Online Application'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* ================= ONLINE CONFIRMATION ================= */}
        {mode === 'online' && submittedApp && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-teal-950 space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4 text-teal-800" />
                <span>Application #{submittedApp.id} saved &amp; {dog.name} marked Inquiry Sent</span>
              </div>
              <p className="text-xs text-teal-900 leading-relaxed">
                Send your inquiry straight to <span className="font-mono font-semibold">{spcaRecipient.email}</span>{' '}
                ({spcaRecipient.centreName}) below, or call <span className="font-mono font-semibold">{dog.phone}</span>.
              </p>
            </div>

            <SpcaEmailPanel
              application={submittedApp}
              onToast={onToast}
            />

            <details className="border border-stone-200 rounded-xl bg-stone-50">
              <summary className="px-4 py-2.5 text-xs font-medium text-stone-700 cursor-pointer">
                View Plain-Text Application Copy
              </summary>
              <pre className="px-4 pb-4 text-xs font-mono whitespace-pre-wrap leading-relaxed text-stone-800">
                {buildPlainTextForm(false)}
              </pre>
            </details>

            <div className="flex flex-wrap items-center justify-end gap-2 no-print">
              <button
                type="button"
                onClick={() => handleCopyPlain(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-stone-200 hover:border-stone-300 text-xs font-medium text-stone-800 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Summary</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadOfflineHtml}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-stone-200 hover:border-stone-300 text-xs font-medium text-stone-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Offline Copy</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-xs font-medium cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Copy</span>
              </button>
            </div>
          </div>
        )}

        {/* ================= OFFLINE PRINTABLE / DOWNLOAD MODE ================= */}
        {mode === 'offline' && (
          <div className="space-y-4">
            <div className="bg-stone-50 border border-stone-200 rounded-xl p-5 space-y-4 text-xs text-stone-800">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
                <div>
                  <h3 className="font-display text-lg font-semibold text-stone-950">
                    Offline Paper &amp; Local Application Sheet
                  </h3>
                  <p className="text-stone-600 mt-0.5">
                    Addressed to {dog.shelterName} · {dog.shelterAddress} · {dog.phone}
                  </p>
                </div>
                <span className="font-mono text-stone-700 tabular-nums">
                  Dog: {dog.name} (${dog.feeNum} NZD)
                </span>
              </div>

              <pre className="font-mono text-[11px] sm:text-xs whitespace-pre-wrap leading-relaxed text-stone-800">
                {buildPlainTextForm(!applicantName && !email)}
              </pre>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 no-print">
              <p className="text-xs text-stone-500">
                Works offline: print for handwriting, download HTML, or email directly to {spcaRecipient.centreName}.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowOfflineEmailPanel((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-teal-800 bg-teal-50 hover:bg-teal-100 text-xs font-medium text-teal-950 cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{showOfflineEmailPanel ? 'Hide Email' : 'Email to SPCA'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyPlain(!applicantName && !email)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-200 hover:border-stone-300 text-xs font-medium text-stone-800 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Text Form</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadOfflineHtml}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-200 hover:border-stone-300 text-xs font-medium text-stone-800 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Offline Form</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-xs font-medium cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Form</span>
                </button>
              </div>
            </div>

            {showOfflineEmailPanel && (
              <SpcaEmailPanel
                application={{
                  dogName: dog.name,
                  dogBreed: dog.breed,
                  shelterName: dog.shelterName,
                  shelterPhone: dog.phone,
                  shelterAddress: dog.shelterAddress,
                  region: dog.region,
                  applicantName: applicantName || 'Family Applicant',
                  email: email || '',
                  phone: phone || 'Not provided',
                  homeAddress: homeAddress || origin,
                  originSuburb: origin,
                  kidsAges,
                  fencingType,
                  soloHours,
                  handoverMethod,
                  notes,
                }}
                onToast={onToast}
                onClose={() => setShowOfflineEmailPanel(false)}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
