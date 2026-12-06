import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { DISASTER_GAZETTEER } from '../shared/gazetteer';
import type { Incident, UrgencyLevel, VerificationStatus } from '../shared/types';

interface EditIncidentModalProps {
  incident: Incident | null;
  onClose: () => void;
  onSave: (
    id: string,
    payload: {
      location: string | null;
      peopleCount: number | null;
      injuries: string | null;
      urgency: UrgencyLevel;
      resourcesNeeded: string[];
      operatorNotes: string;
      verificationStatus: VerificationStatus;
    }
  ) => Promise<void>;
}

export const EditIncidentModal: React.FC<EditIncidentModalProps> = ({
  incident,
  onClose,
  onSave,
}) => {
  const [location, setLocation] = useState('');
  const [peopleCount, setPeopleCount] = useState('');
  const [injuries, setInjuries] = useState('');
  const [urgency, setUrgency] = useState<UrgencyLevel>('Medium');
  const [resourcesText, setResourcesText] = useState('');
  const [operatorNotes, setOperatorNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!incident) return;
    setLocation(incident.location ?? '');
    setPeopleCount(incident.peopleCount !== null ? String(incident.peopleCount) : '');
    setInjuries(incident.injuries ?? '');
    setUrgency(incident.urgency);
    setResourcesText(incident.resourcesNeeded.join(', '));
    setOperatorNotes(incident.operatorNotes ?? '');
  }, [incident]);

  if (!incident) return null;

  const handleSubmit = async (status: VerificationStatus) => {
    setSaving(true);
    try {
      const parsedPeople = peopleCount.trim() ? Number.parseInt(peopleCount.trim(), 10) : null;
      await onSave(incident.id, {
        location: location.trim() || null,
        peopleCount: parsedPeople !== null && Number.isFinite(parsedPeople) && parsedPeople >= 0 ? parsedPeople : null,
        injuries: injuries.trim() || null,
        urgency,
        resourcesNeeded: resourcesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        operatorNotes: operatorNotes.trim(),
        verificationStatus: status,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-incident-title"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#D8DCE2] rounded-md w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 bg-[#21252A] text-white">
          <div>
            <h2 id="edit-incident-title" className="text-base font-black">
              Verify &amp; Edit Incident {incident.id}
            </h2>
            <p className="text-xs text-[#C7CAD1] mt-0.5">
              Human-in-the-loop verification — confirmed locations plot on the Crisis Map
            </p>
          </div>
          <button
            type="button"
            aria-label="Close edit modal"
            onClick={onClose}
            className="p-1.5 text-[#C7CAD1] hover:text-white rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-[#FAFAFA] border border-[#E5E7EB] rounded px-3.5 py-2.5 text-xs text-[#40444A]">
            <span className="font-bold text-[#21252A]">Citizen message (PII masked): </span>
            {incident.maskedMessage}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="edit-location" className="block text-xs font-bold text-[#21252A] mb-1">
                Verified Location (leave blank if unknown)
              </label>
              <input
                id="edit-location"
                type="text"
                list="gazetteer-locations"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Canning, South 24 Parganas"
                className="w-full rounded border border-[#C7CAD1] px-3 py-2 text-sm text-[#1A1A1A] focus:border-[#21252A] focus:outline-2 focus:outline-[#FFC334]"
              />
              <datalist id="gazetteer-locations">
                {DISASTER_GAZETTEER.map((g) => (
                  <option key={g.canonicalName} value={g.canonicalName} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="edit-urgency" className="block text-xs font-bold text-[#21252A] mb-1">
                Priority Level
              </label>
              <select
                id="edit-urgency"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                className="w-full rounded border border-[#C7CAD1] px-3 py-2 text-sm text-[#1A1A1A] bg-white focus:border-[#21252A] focus:outline-2 focus:outline-[#FFC334]"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div>
              <label htmlFor="edit-people" className="block text-xs font-bold text-[#21252A] mb-1">
                People Affected (blank if unknown)
              </label>
              <input
                id="edit-people"
                type="number"
                min={0}
                value={peopleCount}
                onChange={(e) => setPeopleCount(e.target.value)}
                placeholder="Unknown"
                className="w-full rounded border border-[#C7CAD1] px-3 py-2 text-sm font-mono text-[#1A1A1A] focus:border-[#21252A] focus:outline-2 focus:outline-[#FFC334]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="edit-injuries" className="block text-xs font-bold text-[#21252A] mb-1">
                Injuries / Medical Notes
              </label>
              <input
                id="edit-injuries"
                type="text"
                value={injuries}
                onChange={(e) => setInjuries(e.target.value)}
                placeholder="None stated"
                className="w-full rounded border border-[#C7CAD1] px-3 py-2 text-sm text-[#1A1A1A] focus:border-[#21252A] focus:outline-2 focus:outline-[#FFC334]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="edit-resources" className="block text-xs font-bold text-[#21252A] mb-1">
                Resources Needed (comma-separated)
              </label>
              <input
                id="edit-resources"
                type="text"
                value={resourcesText}
                onChange={(e) => setResourcesText(e.target.value)}
                placeholder="Swift-Water Rescue Boat, Paramedic Unit"
                className="w-full rounded border border-[#C7CAD1] px-3 py-2 text-sm text-[#1A1A1A] focus:border-[#21252A] focus:outline-2 focus:outline-[#FFC334]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="edit-notes" className="block text-xs font-bold text-[#21252A] mb-1">
                Operator Verification Notes
              </label>
              <textarea
                id="edit-notes"
                rows={2}
                value={operatorNotes}
                onChange={(e) => setOperatorNotes(e.target.value)}
                placeholder="Callback source, radio confirmation, or cross-check log..."
                className="w-full rounded border border-[#C7CAD1] px-3 py-2 text-sm text-[#1A1A1A] focus:border-[#21252A] focus:outline-2 focus:outline-[#FFC334]"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 px-5 py-3.5 bg-[#F9FAFB] border-t border-[#E5E7EB]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-[#40444A] bg-white border border-[#C7CAD1] rounded hover:bg-[#F3F4F6] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit('needs_verification')}
            className="px-4 py-2 text-xs font-bold text-[#21252A] bg-white border border-[#21252A] rounded hover:bg-[#F3F4F6] disabled:opacity-60 cursor-pointer"
          >
            Save &amp; Keep Flagged
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit('verified')}
            className="px-4 py-2 text-xs font-bold text-[#1A1A1A] bg-[#FFC334] rounded hover:bg-[#E3AC24] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save & Confirm Verified'}
          </button>
        </div>
      </div>
    </div>
  );
};
