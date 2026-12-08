import React, { useEffect, useState } from 'react';
import type { Temple, TempleCategory } from '../types/temples';
import {
  X,
  BookOpen,
  Clock,
  Train,
  ExternalLink,
  MapPin,
  Copy,
  Check,
  UserCheck,
  ShieldCheck,
  Sparkles,
  Pencil,
} from 'lucide-react';

interface TempleDossierDrawerProps {
  temple: Temple | null;
  onClose: () => void;
  canEdit?: boolean;
  onEdit?: (temple: Temple) => void;
}

const CATEGORY_LABELS: Record<TempleCategory, { label: string; style: string }> = {
  char_dham: { label: 'Char Dham', style: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
  chota_char_dham: { label: 'Chota Char Dham', style: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40' },
  jyotirlinga: { label: 'Jyotirlinga', style: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
  shakti_peetha: { label: 'Shakti Peetha', style: 'bg-purple-500/20 text-purple-300 border-purple-500/40' },
  famous: { label: 'Sacred Shrine', style: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
};

export const TempleDossierDrawer: React.FC<TempleDossierDrawerProps> = ({
  temple,
  onClose,
  canEdit = false,
  onEdit,
}) => {
  const [activeTab, setActiveTab] = useState<'itihasa' | 'timings' | 'pilgrim'>('itihasa');
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    setActiveTab('itihasa');
  }, [temple?.id]);

  if (!temple) return null;

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(temple.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${temple.latitude},${temple.longitude}`;
  const hasBannerImage = Boolean(temple.image_url && !imgFailed);

  return (
    <aside className="fixed top-0 right-0 z-[600] h-full w-full max-w-lg bg-slate-950/95 backdrop-blur-xl border-l border-amber-500/20 text-slate-100 shadow-2xl flex flex-col">
      {hasBannerImage && (
        <div className="relative h-48 w-full shrink-0 bg-slate-900 overflow-hidden border-b border-slate-800">
          <img
            src={temple.image_url!}
            alt={temple.name}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
          <div className="absolute top-3 right-3 flex items-center gap-2">
            {canEdit && onEdit && (
              <button
                onClick={() => onEdit(temple)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-amber-400/50 text-amber-200 text-xs font-semibold transition"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit Entry
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-950/80 hover:bg-slate-900 text-slate-200 border border-slate-700/70 transition"
              aria-label="Close temple dossier"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      <div className="p-5 border-b border-slate-800 flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {temple.categories.map((cat) => (
              <span
                key={cat}
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${CATEGORY_LABELS[cat].style}`}
              >
                {CATEGORY_LABELS[cat].label}
              </span>
            ))}
          </div>
          <h2 className="text-xl font-bold text-amber-100">{temple.name}</h2>
          {temple.sanskrit_name && (
            <p className="text-sm text-amber-400/90 font-medium">{temple.sanskrit_name}</p>
          )}
          <p className="text-xs text-slate-400 mt-1">
            Deity: <span className="text-slate-200">{temple.deity}</span> • {temple.city}, {temple.state}
          </p>
        </div>

        {!hasBannerImage && (
          <div className="flex items-center gap-2 shrink-0">
            {canEdit && onEdit && (
              <button
                onClick={() => onEdit(temple)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-semibold transition"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit Entry
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition"
              aria-label="Close temple dossier"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      <div className="px-5 py-2.5 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between text-xs">
        {temple.contributor_username ? (
          <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
            <UserCheck className="w-3.5 h-3.5" />
            Contributed by <span className="underline">@{temple.contributor_username}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            Verified Core Archive
          </span>
        )}
        <span className="text-slate-500">
          {temple.latitude.toFixed(4)}° N, {temple.longitude.toFixed(4)}° E
        </span>
      </div>

      <div className="grid grid-cols-3 border-b border-slate-800 bg-slate-900/40 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('itihasa')}
          className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
            activeTab === 'itihasa'
              ? 'border-amber-400 text-amber-300 bg-amber-500/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" /> Itihāsa & Lore
        </button>
        <button
          onClick={() => setActiveTab('timings')}
          className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
            activeTab === 'timings'
              ? 'border-amber-400 text-amber-300 bg-amber-500/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Clock className="w-3.5 h-3.5" /> Timings & Portal
        </button>
        <button
          onClick={() => setActiveTab('pilgrim')}
          className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
            activeTab === 'pilgrim'
              ? 'border-amber-400 text-amber-300 bg-amber-500/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Train className="w-3.5 h-3.5" /> Pilgrim Guide
        </button>
      </div>

      <div className="p-5 overflow-y-auto flex-1 space-y-5 text-sm leading-relaxed">
        {activeTab === 'itihasa' && (
          <>
            <div>
              <h3 className="text-xs uppercase tracking-wider text-amber-400 font-semibold mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Sacred History & Scriptural Context
              </h3>
              <p className="text-slate-200">{temple.itihasa_summary}</p>
            </div>

            {temple.scriptural_sources?.length > 0 && (
              <div>
                <h4 className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-2">
                  Primary Scriptural References
                </h4>
                <div className="flex flex-wrap gap-2">
                  {temple.scriptural_sources.map((src) => (
                    <span
                      key={src}
                      className="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 text-xs text-amber-200"
                    >
                      {src}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'timings' && (
          <>
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-3">
              <div className="flex justify-between">
                <span className="text-slate-400">Morning Darshan</span>
                <span className="font-semibold text-amber-200">{temple.timings.morning}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Evening Darshan</span>
                <span className="font-semibold text-amber-200">{temple.timings.evening}</span>
              </div>
              {temple.timings.seasonal_note && (
                <p className="text-xs text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-lg p-2.5">
                  {temple.timings.seasonal_note}
                </p>
              )}
            </div>

            <div>
              <h4 className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-1.5">
                Temple Address
              </h4>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-start justify-between gap-2">
                <p className="text-slate-200 text-xs">{temple.address}</p>
                <button
                  onClick={handleCopyAddress}
                  className="shrink-0 p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300"
                  title="Copy address"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {temple.official_website && (
                <a
                  href={temple.official_website}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition"
                >
                  Official Trust Portal <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs transition"
              >
                Open in Google Maps <MapPin className="w-3.5 h-3.5" />
              </a>
            </div>
          </>
        )}

        {activeTab === 'pilgrim' && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-xs text-slate-400 block">Nearest Railway Station</span>
              <span className="text-slate-100 font-medium">{temple.pilgrim_info.nearest_rail}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-xs text-slate-400 block">Nearest Airport</span>
              <span className="text-slate-100 font-medium">{temple.pilgrim_info.nearest_airport}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-xs text-slate-400 block">Best Season to Visit</span>
              <span className="text-slate-100 font-medium">{temple.pilgrim_info.best_season}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-xs text-slate-400 block">Dress Code & Sanctum Rules</span>
              <span className="text-slate-100">{temple.pilgrim_info.dress_code}</span>
            </div>
            {temple.pilgrim_info.special_notes && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
                <strong>Yatra Advisory:</strong> {temple.pilgrim_info.special_notes}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};