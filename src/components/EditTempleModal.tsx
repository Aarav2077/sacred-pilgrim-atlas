import React, { useEffect, useState } from 'react';
import { neon } from '../lib/neon';
import { uploadTemplePhoto, isImageUploadConfigured } from '../lib/imageUpload';
import {
  INDIA_STATES_AND_UTS,
  fetchRegionalTempleName,
  getRegionLanguage,
  isGooglePlacesConfigured,
} from '../lib/indiaRegions';
import type { Temple, TempleCategory, UserProfile } from '../types/temples';
import { X, ImagePlus, Trash2, Save, Languages } from 'lucide-react';

const CATEGORY_OPTIONS: { id: TempleCategory; label: string }[] = [
  { id: 'char_dham', label: 'Char Dham' },
  { id: 'chota_char_dham', label: 'Chota Char Dham' },
  { id: 'jyotirlinga', label: 'Jyotirlinga' },
  { id: 'shakti_peetha', label: 'Shakti Peetha' },
  { id: 'sapta_puri', label: 'Sapta Puri' },
  { id: 'famous', label: 'Famous Temple' },
];

interface EditTempleModalProps {
  isOpen: boolean;
  temple: Temple | null;
  profile: UserProfile;
  onClose: () => void;
  onSaved: (updated: Temple) => void;
  canDelete?: boolean;
  onDelete?: (temple: Temple) => Promise<void>;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const EditTempleModal: React.FC<EditTempleModalProps> = ({
  isOpen,
  temple,
  profile,
  onClose,
  onSaved,
  canDelete = false,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [sanskritName, setSanskritName] = useState('');
  const [deity, setDeity] = useState('');
  const [categories, setCategories] = useState<TempleCategory[]>(['famous']);
  const [stateName, setStateName] = useState('');
  const [city, setCity] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [itihasa, setItihasa] = useState('');
  const [sources, setSources] = useState('');
  const [address, setAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [morningHours, setMorningHours] = useState('');
  const [eveningHours, setEveningHours] = useState('');
  const [dressCode, setDressCode] = useState('');
  const [nearestRail, setNearestRail] = useState('');
  const [nearestAirport, setNearestAirport] = useState('');
  const [bestSeason, setBestSeason] = useState('');
  const [fetchingRegional, setFetchingRegional] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!temple) return;
    setName(temple.name || '');
    setSanskritName(temple.sanskrit_name || '');
    setDeity(temple.deity || '');
    setCategories(temple.categories?.length ? temple.categories : ['famous']);
    setStateName(temple.state || '');
    setCity(temple.city || '');
    setLat(String(temple.latitude ?? ''));
    setLng(String(temple.longitude ?? ''));
    setPhotoFile(null);
    setPhotoPreview('');
    setPhotoUrlInput(temple.image_url || '');
    setItihasa(temple.itihasa_summary || '');
    setSources((temple.scriptural_sources || []).join(', '));
    setAddress(temple.address || '');
    setWebsite(temple.official_website || '');
    setMorningHours(temple.timings?.morning || '5:00 AM – 12:30 PM');
    setEveningHours(temple.timings?.evening || '4:00 PM – 9:00 PM');
    setDressCode(temple.pilgrim_info?.dress_code || 'Modest traditional attire');
    setNearestRail(temple.pilgrim_info?.nearest_rail || '');
    setNearestAirport(temple.pilgrim_info?.nearest_airport || '');
    setBestSeason(temple.pilgrim_info?.best_season || 'October to March');
    setConfirmDelete(false);
    setDeleting(false);
    setError(null);
  }, [temple]);

  if (!isOpen || !temple || profile.role !== 'admin') return null;

  const regionInfo = getRegionLanguage(stateName || 'India');
  const hasCustomState =
    Boolean(stateName.trim()) &&
    !INDIA_STATES_AND_UTS.some(
      (item) => item.name.toLowerCase() === stateName.trim().toLowerCase()
    );

  const toggleCategory = (cat: TempleCategory) => {
    setCategories((prev) => {
      if (prev.includes(cat)) {
        return prev.length > 1 ? prev.filter((c) => c !== cat) : prev;
      }
      return [...prev, cat];
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setPhotoFile(selected);
    setPhotoUrlInput('');
    setPhotoPreview(URL.createObjectURL(selected));
  };

  const clearPhoto = () => {
    setPhotoFile(null);
    setPhotoPreview('');
    setPhotoUrlInput('');
  };

  const handleFetchRegionalName = async () => {
    if (!name.trim() || !stateName.trim()) {
      setError('Please enter the Temple Name and select a State/(U.T.) first.');
      return;
    }

    setFetchingRegional(true);
    setError(null);
    setSanskritName('');

    try {
      const parsedLat = parseFloat(lat);
      const parsedLng = parseFloat(lng);
      const { regionalName, languageLabel } = await fetchRegionalTempleName({
        templeName: name,
        city,
        stateOrUt: stateName,
        latitude: Number.isNaN(parsedLat) ? undefined : parsedLat,
        longitude: Number.isNaN(parsedLng) ? undefined : parsedLng,
      });
      setSanskritName(regionalName);
      if (!regionalName) {
        setError(`No ${languageLabel} name returned for this query.`);
      }
    } catch (err: any) {
      setError(err.message || 'Could not fetch regional name from Google Maps.');
    } finally {
      setFetchingRegional(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!onDelete) return;

    if (!confirmDelete) {
      setConfirmDelete(true);
      setError(null);
      return;
    }

    setDeleting(true);
    setError(null);
    try {
      await onDelete(temple);
      setConfirmDelete(false);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete temple.');
      setDeleting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      let finalImageUrl: string | null = null;
      if (photoFile) {
        finalImageUrl = await uploadTemplePhoto(photoFile);
      } else if (photoUrlInput.trim()) {
        finalImageUrl = photoUrlInput.trim();
      }

      const payload = {
        name: name.trim(),
        sanskrit_name: sanskritName.trim() || null,
        deity: deity.trim(),
        categories,
        state: stateName.trim(),
        city: city.trim(),
        latitude: parseFloat(lat),
        longitude: parseFloat(lng),
        image_url: finalImageUrl,
        itihasa_summary: itihasa.trim(),
        scriptural_sources: sources
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        address: address.trim(),
        official_website: website.trim() || null,
        timings: {
          morning: morningHours.trim(),
          evening: eveningHours.trim(),
        },
        pilgrim_info: {
          dress_code: dressCode.trim(),
          nearest_rail: nearestRail.trim(),
          nearest_airport: nearestAirport.trim(),
          best_season: bestSeason.trim(),
        },
      };

      const isDbRow = Boolean(temple.id && UUID_REGEX.test(temple.id));

      if (isDbRow) {
        const { data, error: updateError } = await neon
          .from('temples')
          .update(payload)
          .eq('id', temple.id)
          .select('*')
          .single();

        if (updateError) throw new Error(updateError.message);
        onSaved({ ...temple, ...data });
      } else {
        const { data, error: upsertError } = await neon
          .from('temples')
          .upsert(
            {
              slug: temple.slug,
              ...payload,
              status: 'approved',
              approved_at: new Date().toISOString(),
              submitted_by: profile.id,
            },
            { onConflict: 'slug' }
          )
          .select('*')
          .single();

        if (upsertError) throw new Error(upsertError.message);
        onSaved({
          ...temple,
          ...data,
          contributor_name: null,
          contributor_username: null,
        });
      }

      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const activePreview = photoPreview || photoUrlInput.trim();

  return (
    <div className="fixed inset-0 z-[750] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-lg font-bold text-amber-300">Edit Shrine Details (Admin)</h3>
            <p className="text-xs text-slate-400">
              Changes update the live map immediately across all users.
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Temple Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Presiding Deity *</label>
              <input
                required
                value={deity}
                onChange={(e) => setDeity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Circuit Categories * <span className="text-slate-500">(Select all that apply)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_OPTIONS.map((opt) => {
                const selected = categories.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleCategory(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                      selected
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    {selected ? '✓ ' : '+ '}
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">City / Town *</label>
              <input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">State/(U.T.) *</label>
              <select
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              >
                <option value="">Select State or U.T.</option>
                {hasCustomState && <option value={stateName}>{stateName}</option>}
                {INDIA_STATES_AND_UTS.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs text-slate-400">
                Regional / Sanskrit Name{' '}
                {stateName ? `(${regionInfo.languageLabel})` : '(Optional)'}
              </label>
              {isGooglePlacesConfigured && (
                <button
                  type="button"
                  disabled={fetchingRegional}
                  onClick={handleFetchRegionalName}
                  className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 transition disabled:opacity-50"
                >
                  <Languages className="w-3.5 h-3.5" />
                  {fetchingRegional ? 'Fetching...' : 'Fetch from Google Maps'}
                </button>
              )}
            </div>
            <input
              value={sanskritName}
              onChange={(e) => setSanskritName(e.target.value)}
              placeholder="Regional script name or type manually"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700"
            />
          </div>

          {/* Photo Editor */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                <ImagePlus className="w-3.5 h-3.5" /> Temple Photograph
              </span>
              {activePreview && (
                <button
                  type="button"
                  onClick={clearPhoto}
                  className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove Photo
                </button>
              )}
            </div>

            {isImageUploadConfigured && (
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="block w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-amber-500/20 file:text-amber-300 hover:file:bg-amber-500/30 cursor-pointer"
              />
            )}

            <input
              type="url"
              value={photoUrlInput}
              onChange={(e) => {
                setPhotoFile(null);
                setPhotoPreview('');
                setPhotoUrlInput(e.target.value);
              }}
              placeholder="Paste direct image URL (https://...)"
              className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs"
            />

            {activePreview && (
              <div className="relative h-40 w-full rounded-lg overflow-hidden border border-slate-700 bg-slate-900">
                <img
                  src={activePreview}
                  alt="Temple preview"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          {/* Coordinates */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Latitude *</label>
              <input
                required
                type="number"
                step="any"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Longitude *</label>
              <input
                required
                type="number"
                step="any"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Itihāsa & Puranic Lore *</label>
            <textarea
              required
              rows={3}
              value={itihasa}
              onChange={(e) => setItihasa(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Scriptural Sources (comma-separated)
              </label>
              <input
                value={sources}
                onChange={(e) => setSources(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Official Website URL</label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Full Postal Address *</label>
            <input
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Morning Timings *</label>
              <input
                required
                value={morningHours}
                onChange={(e) => setMorningHours(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Evening Timings *</label>
              <input
                required
                value={eveningHours}
                onChange={(e) => setEveningHours(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Nearest Railway Station</label>
              <input
                value={nearestRail}
                onChange={(e) => setNearestRail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Nearest Airport</label>
              <input
                value={nearestAirport}
                onChange={(e) => setNearestAirport(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Dress Code & Entry Rules</label>
              <input
                value={dressCode}
                onChange={(e) => setDressCode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Best Season to Visit</label>
              <input
                value={bestSeason}
                onChange={(e) => setBestSeason(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
          </div>

          {error && <p className="text-xs text-rose-400 bg-rose-500/10 p-2.5 rounded-lg">{error}</p>}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            <button
              type="submit"
              disabled={saving || deleting}
              className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold inline-flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving Changes...' : 'Save Shrine Changes'}
            </button>

            {canDelete && onDelete && (
              <div className="flex items-center gap-2">
                {confirmDelete && (
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition disabled:opacity-50"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving || deleting}
                  onClick={handleDeleteClick}
                  className={`py-2.5 px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-50 ${
                    confirmDelete
                      ? 'bg-rose-600 hover:bg-rose-500 text-white'
                      : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  {deleting ? 'Deleting...' : confirmDelete ? 'Confirm Delete' : 'Delete Shrine'}
                </button>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};