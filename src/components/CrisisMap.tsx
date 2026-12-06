import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { ShieldAlert, MapPin, Check } from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type { Incident, UrgencyLevel } from '../shared/types';

interface CrisisMapProps {
  incidents: Incident[];
  selectedIncidentId: string | null;
  onSelectIncident: (id: string) => void;
  onEditIncident: (incident: Incident) => void;
  t: TranslationStrings;
}

const MARKER_COLORS: Record<UrgencyLevel, string> = {
  Critical: '#DE0000',
  High: '#D97706',
  Medium: '#2274B4',
  Low: '#4FAB2F',
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export const CrisisMap: React.FC<CrisisMapProps> = ({
  incidents,
  selectedIncidentId,
  onSelectIncident,
  onEditIncident,
  t,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // STRICT RULE: ONLY plot incidents that are BOTH verified AND have grounded coordinates
  const verifiedMappedIncidents = incidents.filter(
    (inc) => inc.verificationStatus === 'verified' && inc.coordinates !== null
  );
  const withheldIncidents = incidents.filter(
    (inc) => !(inc.verificationStatus === 'verified' && inc.coordinates !== null)
  );

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [22.25, 88.35],
      zoom: 8,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds: L.LatLngTuple[] = [];

    for (const inc of verifiedMappedIncidents) {
      if (!inc.coordinates) continue;
      const { lat, lng } = inc.coordinates;
      bounds.push([lat, lng]);

      const color = MARKER_COLORS[inc.urgency];
      const isSelected = inc.id === selectedIncidentId;

      const marker = L.circleMarker([lat, lng], {
        radius: isSelected ? 12 : 9,
        fillColor: color,
        color: '#21252A',
        weight: isSelected ? 3 : 2,
        opacity: 1,
        fillOpacity: 0.9,
      });

      const popupHtml = `
        <div style="min-width:210px;font-family:Lato,sans-serif;">
          <div style="font-size:11px;font-weight:900;color:${color};text-transform:uppercase;">
            ${escapeHtml(inc.urgency)} · ${escapeHtml(inc.id)}
          </div>
          <div style="font-size:13px;font-weight:700;color:#1A1A1A;margin-top:2px;">
            ${escapeHtml(inc.incidentType)}
          </div>
          <div style="font-size:12px;color:#40444A;margin-top:4px;">
            <strong>Location:</strong> ${escapeHtml(inc.location ?? '')}
          </div>
          <div style="font-size:12px;color:#40444A;margin-top:2px;">
            <strong>People:</strong> ${inc.peopleCount !== null ? inc.peopleCount : 'Unknown'}
          </div>
          <div style="font-size:12px;color:#1A1A1A;margin-top:6px;line-height:1.4;">
            ${escapeHtml(inc.reason)}
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => onSelectIncident(inc.id));
      marker.addTo(group);

      if (isSelected) {
        map.setView([lat, lng], 10, { animate: true });
        marker.openPopup();
      }
    }

    if (!selectedIncidentId && bounds.length > 0) {
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 10 });
    }
  }, [verifiedMappedIncidents, selectedIncidentId, onSelectIncident]);

  return (
    <section aria-label={t.mapTitle} className="space-y-4">
      <div className="bg-white border border-[#D8DCE2] rounded-md p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-black text-[#21252A]">{t.mapTitle}</h2>
            <p className="text-sm text-[#525860] mt-1">{t.mapSubtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#21252A]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#DE0000] border border-[#21252A]" />
              Critical
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#D97706] border border-[#21252A]" />
              High
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#2274B4] border border-[#21252A]" />
              Medium
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#4FAB2F] border border-[#21252A]" />
              Low
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Interactive Map Canvas */}
        <div className="lg:col-span-8 bg-white border border-[#D8DCE2] rounded-md overflow-hidden">
          <div
            ref={mapContainerRef}
            data-testid="verified-crisis-map"
            aria-label="Verified incidents geographic map"
            className="w-full h-[500px]"
          />
          <div className="px-4 py-2.5 bg-[#FAFAFA] border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2 text-xs text-[#525860]">
            <span className="font-mono tabular-nums font-bold text-[#21252A]">
              {verifiedMappedIncidents.length} verified pin(s) plotted · {withheldIncidents.length} report(s) withheld
            </span>
            <span>OpenStreetMap tiles · Zero-hallucination location filter active</span>
          </div>
        </div>

        {/* Plotted vs Withheld Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-[#D8DCE2] rounded-md p-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-[#166534] flex items-center gap-1.5 pb-2.5 border-b border-[#E5E7EB]">
              <Check className="w-4 h-4" />
              <span>
                {t.mapPlottedHeading} ({verifiedMappedIncidents.length})
              </span>
            </h3>
            {verifiedMappedIncidents.length === 0 ? (
              <p className="text-xs text-[#60646B] mt-3">
                No verified geo-located reports yet. Confirm an incident with a valid location to plot it here.
              </p>
            ) : (
              <ul className="divide-y divide-[#F3F4F6] mt-2">
                {verifiedMappedIncidents.map((inc) => (
                  <li key={inc.id} className="py-2.5">
                    <button
                      type="button"
                      onClick={() => onSelectIncident(inc.id)}
                      className={`w-full text-left rounded p-1.5 -m-1.5 transition-colors cursor-pointer ${
                        selectedIncidentId === inc.id ? 'bg-[#FFFBEB]' : 'hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-[#21252A]">{inc.id}</span>
                        <span
                          className="font-bold"
                          style={{ color: MARKER_COLORS[inc.urgency] }}
                        >
                          {inc.urgency}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-[#1A1A1A] mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#525860] shrink-0" />
                        <span className="truncate">{inc.location}</span>
                      </div>
                      <p className="text-xs text-[#525860] mt-0.5 line-clamp-2">
                        {inc.incidentType}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white border border-[#D8DCE2] rounded-md p-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-[#8A6500] flex items-center gap-1.5 pb-2.5 border-b border-[#E5E7EB]">
              <ShieldAlert className="w-4 h-4" />
              <span>
                {t.mapWithheldHeading} ({withheldIncidents.length})
              </span>
            </h3>
            {withheldIncidents.length === 0 ? (
              <p className="text-xs text-[#60646B] mt-3">All active reports have verified map pins.</p>
            ) : (
              <ul className="divide-y divide-[#F3F4F6] mt-2">
                {withheldIncidents.map((inc) => {
                  const reasonText =
                    inc.verificationStatus === 'rejected'
                      ? 'Rejected by operator'
                      : !inc.location
                      ? 'Location missing (null)'
                      : inc.verificationStatus === 'needs_verification'
                      ? 'Pending human verification'
                      : 'Location outside verified gazetteer';
                  return (
                    <li key={inc.id} className="py-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-[#21252A]">{inc.id}</span>
                        <span className="text-[#8A6500] font-semibold">{reasonText}</span>
                      </div>
                      <p className="text-[#40444A] mt-0.5 line-clamp-2">{inc.incidentType}</p>
                      {inc.verificationStatus !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => onEditIncident(inc)}
                          className="mt-1.5 text-xs font-bold text-[#2274B4] hover:underline cursor-pointer"
                        >
                          Verify / Add Location
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
