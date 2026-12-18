import { jsPDF } from 'jspdf';
import { formatTravelTime, MEET_QUESTIONS } from '../data/nzReference';
import type { AdoptionApplication, Dog, KidVote, OriginSuburb } from '../types';

interface ExportPackParams {
  origin: OriginSuburb;
  shortlistedDogs: Dog[];
  applications: AdoptionApplication[];
  statuses: Record<string, string>;
  notes: Record<string, string>;
  kidVotes: Record<string, KidVote>;
  getDriveMins: (dog: Dog) => number;
}

export function exportFamilyPackPdf({
  origin,
  shortlistedDogs,
  applications,
  statuses,
  notes,
  kidVotes,
  getDriveMins,
}: ExportPackParams): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const maxTextWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  const addWrappedLine = (text: string, fontSize = 9.5, color: [number, number, number] = [41, 37, 36]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, maxTextWidth) as string[];
    ensureSpace(lines.length * (fontSize * 0.45) + 2);
    doc.text(lines, margin, y);
    y += lines.length * (fontSize * 0.45) + 1.5;
  };

  // Title Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(19, 78, 74); // Deep teal
  doc.text('PupMatch NZ — Family Shortlist & Applications Pack', margin, y);
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(87, 83, 78);
  doc.text(
    `Origin: ${origin}  |  Generated: ${new Date().toLocaleDateString()}  |  Shortlisted Dogs: ${shortlistedDogs.length}  |  Applications: ${applications.length}`,
    margin,
    y
  );
  y += 6;
  doc.setDrawColor(214, 211, 209);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  // Section 1: Shortlisted Rescue Dog Profiles
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(28, 25, 23);
  doc.text('1. Shortlisted Rescue Dog Profiles', margin, y);
  y += 6;

  if (shortlistedDogs.length === 0) {
    addWrappedLine('No dogs are currently shortlisted. Tap the heart icon on any dog in Adopt & Match to include them here.');
  } else {
    shortlistedDogs.forEach((dog, idx) => {
      ensureSpace(34);
      doc.setFillColor(250, 249, 246);
      doc.setDrawColor(214, 211, 209);
      doc.roundedRect(margin, y, maxTextWidth, 6, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(28, 25, 23);
      doc.text(`${idx + 1}. ${dog.name} — ${dog.breed}`, margin + 2.5, y + 4.3);

      const badgeText = `$${dog.feeNum} NZD  |  ${statuses[dog.id] || 'Watching'}`;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(19, 78, 74);
      doc.text(badgeText, pageWidth - margin - 2.5, y + 4.3, { align: 'right' });
      y += 9;

      addWrappedLine(
        `${dog.size} (${dog.age})  ·  ${dog.region} (${formatTravelTime(getDriveMins(dog), dog.region)})  ·  ${
          dog.lowShed ? 'Low-Shed' : 'Regular Coat'
        }  ·  ${dog.kids ? 'Kid-Friendly' : 'Older Kids'}  ·  ${dog.soloOk ? 'OK Solo 4-6h' : 'Needs Company'}`
      );
      addWrappedLine(`Where: ${dog.shelterName} — ${dog.shelterAddress}  |  Phone: ${dog.phone}`);
      addWrappedLine(`Profile: ${dog.bio}`);

      const vote = kidVotes[dog.id];
      if (vote) {
        addWrappedLine(
          `Kids Score: Fluff ${vote.fluff}/5, Cuddle ${vote.cuddle}/5, Fun ${vote.energy}/5${
            vote.note ? ` — "${vote.note}"` : ''
          }`,
          9,
          [120, 53, 15]
        );
      }
      if (notes[dog.id]) {
        addWrappedLine(`Parent Note: ${notes[dog.id]}`, 9, [68, 64, 60]);
      }
      y += 3;
    });
  }

  // Section 2: Submitted Adoption Applications
  ensureSpace(22);
  y += 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(28, 25, 23);
  doc.text('2. Adoption Applications', margin, y);
  y += 6;

  if (applications.length === 0) {
    addWrappedLine('No adoption applications submitted yet. Use Online / Offline Form on any dog profile to submit or print an application.');
  } else {
    applications.forEach((app, idx) => {
      ensureSpace(28);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(19, 78, 74);
      doc.text(
        `${idx + 1}. Application #${app.id} — ${app.dogName} (${app.dogBreed}) [${app.mode.toUpperCase()}]`,
        margin,
        y
      );
      y += 5;
      addWrappedLine(`Shelter: ${app.shelterName}  |  ${app.shelterAddress}  |  Ph: ${app.shelterPhone}`);
      addWrappedLine(`Applicant: ${app.applicantName}  |  Phone: ${app.phone}  |  Email: ${app.email}`);
      addWrappedLine(`Home Address: ${app.homeAddress} (Origin: ${app.originSuburb})`);
      addWrappedLine(
        `Household: ${app.kidsAges}  ·  Fencing: ${app.fencingType}  ·  Solo: ${app.soloHours}  ·  Pickup: ${app.handoverMethod.replace(/_/g, ' ')}`
      );
      if (app.notes) {
        addWrappedLine(`Notes: ${app.notes}`, 9, [87, 83, 78]);
      }
      y += 2.5;
    });
  }

  // Section 3: Weekend Meet-and-Greet Checklist
  ensureSpace(28);
  y += 3;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(28, 25, 23);
  doc.text('3. Weekend Shelter Questions for Parents & Kids', margin, y);
  y += 6;

  MEET_QUESTIONS.forEach((q) => {
    addWrappedLine(`[  ] ${q}`);
  });

  doc.save('pupmatch-nz-family-pack.pdf');
}
