import React, { useState } from 'react';
import { neon } from '../lib/neon';
import { uploadTemplePhoto, isImageUploadConfigured } from '../lib/imageUpload';
import {
  INDIA_STATES_AND_UTS,
  fetchRegionalTempleName,
  getRegionLanguage,
  isGooglePlacesConfigured,
} from '../lib/indiaRegions';
import type { Temple, TempleCategory, UserProfile } from '../types/temples';
import {
  X,
  CheckCircle2,
  XCircle,
  MapPin,
  ShieldAlert,
  ImagePlus,
  Trash2,
  Languages,
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onAuthSuccess }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (mode === 'signup') {
        const cleanFirst = firstName.trim();
        const cleanLast = lastName.trim();
        if (!cleanFirst) {
          throw new Error('Please enter your first name.');
        }

        const fullName = `${cleanFirst} ${cleanLast}`.trim();
        const generatedUsername =
          `${cleanFirst}_${cleanLast}`
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, '')
            .slice(0, 20) +
          '_' +
          Math.floor(100 + Math.random() * 900);

        const res = await neon.auth.signUp.email({
          email,
          password,
          name: fullName,
        });

        if (res.error) throw new Error(res.error.message || 'Sign up failed');

        const userId = res.data?.user?.id;
        if (userId) {
          const { error: profileError } = await neon.from('profiles').insert({
            id: userId,
            first_name: cleanFirst,
            last_name: cleanLast,
            username: generatedUsername,
            role: 'user',
          });
          if (profileError) throw new Error(profileError.message);
        }
      } else {
        const res = await neon.auth.signIn.email({ email, password });
        if (res.error) throw new Error(res.error.message || 'Sign in failed');
      }

      onAuthSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Authentication error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[700] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-amber-300">
            {mode === 'signup' ? 'Join as a Pilgrim Contributor' : 'Sign In to Pilgrim Atlas'}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          {mode === 'signup' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">First Name *</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-amber-400 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Last Name *</label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-amber-400 outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs text-slate-400 mb-1">Email *</label>
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-amber-400 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Password *</label>
            <input
              type="password"
              required
              minLength={8}
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-amber-400 outline-none"
            />
          </div>

          {error && <p className="text-xs text-rose-400 bg-rose-500/10 p-2.5 rounded-lg">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold transition disabled:opacity-50"
          >
            {loading ? 'Please wait...' : mode === 'signup' ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <p className="text-xs text-center text-slate-400 mt-4">
          {mode === 'signup' ? 'Already have an account?' : 'New contributor?'}{' '}
          <button
            type="button"
            onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')}
            className="text-amber-300 underline font-medium"
          >
            {mode === 'signup' ? 'Sign In' : 'Create Account'}
          </button>
        </p>
      </div>
    </div>
  );
};

interface SubmitTempleModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  pickedCoords: { lat: number; lng: number } | null;
  onRequestMapPick: () => void;
  onSubmitted: () => void;
}

export const SubmitTempleModal: React.FC<SubmitTempleModalProps> = ({
  isOpen,
  onClose,
  profile,
  pickedCoords,
  onRequestMapPick,
  onSubmitted,
}) => {
  const [name, setName] = useState('');
  const [sanskritName, setSanskritName] = useState('');
  const [deity, setDeity] = useState('');
  const [category, setCategory] = useState<TempleCategory>('famous');
  const [stateName, setStateName] = useState('');
  const [city, setCity] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [itihasa, setItihasa] = useState('');
  const [sources, setSources] = useState('');
  const [address, setAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [morningHours, setMorningHours] = useState('5:00 AM – 12:30 PM');
  const [eveningHours, setEveningHours] = useState('4:00 PM – 9:00 PM');
  const [dressCode, setDressCode] = useState('Modest traditional attire');
  const [nearestRail, setNearestRail] = useState('');
  const [nearestAirport, setNearestAirport] = useState('');
  const [bestSeason, setBestSeason] = useState('October to March');
  const [fetchingRegional, setFetchingRegional] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (pickedCoords) {
      setLat(String(pickedCoords.lat));
      setLng(String(pickedCoords.lng));
    }
  }, [pickedCoords]);

  if (!isOpen) return null;

  const isAdmin = profile.role === 'admin';
  const contributorFullName =
    `${profile.first_name} ${profile.last_name}`.trim() || profile.username || 'Pilgrim';
  const regionInfo = getRegionLanguage(stateName || 'India');
  const hasCustomState =
    Boolean(stateName.trim()) &&
    !INDIA_STATES_AND_UTS.some(
      (item) => item.name.toLowerCase() === stateName.trim().toLowerCase()
    );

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      let finalImageUrl: string | null = null;
      if (photoFile) {
        finalImageUrl = await uploadTemplePhoto(photoFile);
      } else if (photoUrlInput.trim()) {
        finalImageUrl = photoUrlInput.trim();
      }

      const slug =
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') +
        '-' +
        Math.floor(1000 + Math.random() * 9000);

      const { error: insertError } = await neon.from('temples').insert({
        slug,
        name,
        sanskrit_name: sanskritName.trim() || null,
        deity,
        categories: [category],
        state: stateName,
        city,
        latitude: parseFloat(lat),
        longitude: parseFloat(lng),
        image_url: finalImageUrl,
        itihasa_summary: itihasa,
        scriptural_sources: sources
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        address,
        official_website: website || null,
        timings: { morning: morningHours, evening: eveningHours },
        pilgrim_info: {
          dress_code: dressCode,
          nearest_rail: nearestRail,
          nearest_airport: nearestAirport,
          best_season: bestSeason,
        },
        status: isAdmin ? 'approved' : 'pending',
        approved_at: isAdmin ? new Date().toISOString() : null,
        submitted_by: profile.id,
      });

      if (insertError) throw new Error(insertError.message);

      clearPhoto();
      onSubmitted();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit temple');
    } finally {
      setSubmitting(false);
    }
  };

  const activePreview = photoPreview || photoUrlInput.trim();

  return (
    <div className="fixed inset-0 z-[700] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-lg font-bold text-amber-300">Contribute a Sacred Shrine</h3>
            {isAdmin ? (
              <p className="text-xs text-slate-400">
                Admin entries publish directly to the live map as part of the{' '}
                <span className="text-emerald-400 font-semibold">Verified Core Archive</span>.
              </p>
            ) : (
              <p className="text-xs text-slate-400">
                Once approved by an admin, it will go live with{' '}
                <span className="text-amber-300 font-semibold">
                  Contributed by {contributorFullName}
                </span>
              </p>
            )}
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Temple Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Shri Trimbakeshwar Jyotirlinga"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Presiding Deity *</label>
              <input
                required
                value={deity}
                onChange={(e) => setDeity(e.target.value)}
                placeholder="e.g., Lord Shiva"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Circuit Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TempleCategory)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              >
                <option value="char_dham">Char Dham</option>
                <option value="chota_char_dham">Chota Char Dham</option>
                <option value="jyotirlinga">Jyotirlinga</option>
                <option value="shakti_peetha">Shakti Peetha</option>
                <option value="famous">Famous Temple</option>
              </select>
            </div>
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

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                <ImagePlus className="w-3.5 h-3.5" /> Temple Photograph (1 Photo Optional, Max 4 MB)
              </span>
              {activePreview && (
                <button
                  type="button"
                  onClick={clearPhoto}
                  className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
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
              placeholder={
                isImageUploadConfigured
                  ? 'Or paste a direct image URL (https://...)'
                  : 'Paste a direct temple image URL (https://...)'
              }
              className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs"
            />

            {activePreview && (
              <div className="relative h-36 w-full rounded-lg overflow-hidden border border-slate-700 bg-slate-900">
                <img
                  src={activePreview}
                  alt="Temple submission preview"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-300">Exact Map Coordinates *</span>
              <button
                type="button"
                onClick={onRequestMapPick}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-300 hover:bg-amber-500/30"
              >
                <MapPin className="w-3.5 h-3.5" /> Pick Directly on Map
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                type="number"
                step="any"
                placeholder="Latitude (e.g., 19.9322)"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs"
              />
              <input
                required
                type="number"
                step="any"
                placeholder="Longitude (e.g., 73.5307)"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Itihāsa & Puranic Lore (Why is this shrine sacred?) *
            </label>
            <textarea
              required
              rows={3}
              value={itihasa}
              onChange={(e) => setItihasa(e.target.value)}
              placeholder="Summarize the Mahabharata, Ramayana, or Puranic account associated with this temple..."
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
                placeholder="Shiva Purana, Skanda Purana"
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
              <label className="block text-xs text-slate-400 mb-1">Nearest Railway Station *</label>
              <input
                required
                value={nearestRail}
                onChange={(e) => setNearestRail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Nearest Airport *</label>
              <input
                required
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

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold transition disabled:opacity-50"
          >
            {submitting
              ? isAdmin
                ? 'Uploading & Publishing...'
                : 'Uploading & Submitting...'
              : isAdmin
              ? 'Publish Temple Directly'
              : 'Submit Temple for Review'}
          </button>
        </form>
      </div>
    </div>
  );
};

interface AdminQueueModalProps {
  isOpen: boolean;
  onClose: () => void;
  pendingTemples: Temple[];
  onModerate: (templeId: string, decision: 'approved' | 'rejected') => Promise<void>;
}

export const AdminQueueModal: React.FC<AdminQueueModalProps> = ({
  isOpen,
  onClose,
  pendingTemples,
  onModerate,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAction = async (id: string, decision: 'approved' | 'rejected') => {
    setBusyId(id);
    await onModerate(id, decision);
    setBusyId(null);
  };

  return (
    <div className="fixed inset-0 z-[700] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl max-h-[85vh] overflow-y-auto p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            <h3 className="text-lg font-bold text-amber-300">
              Admin Moderation Queue ({pendingTemples.length} Pending)
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {pendingTemples.length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center">
            No pending community submissions right now.
          </p>
        ) : (
          <div className="space-y-4">
            {pendingTemples.map((t) => (
              <div
                key={t.id}
                className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5 text-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-amber-200 text-base">{t.name}</h4>
                    <p className="text-xs text-slate-400">
                      {t.city}, {t.state} • Deity: {t.deity} • Coords: {t.latitude}, {t.longitude}
                    </p>
                    <p className="text-xs text-amber-400 mt-0.5">
                      Submitted by{' '}
                      {t.contributor_name ||
                        (t.contributor_username ? `@${t.contributor_username}` : 'Admin / Core')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      disabled={busyId === t.id}
                      onClick={() => handleAction(t.id, 'approved')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Approve & Publish
                    </button>
                    <button
                      disabled={busyId === t.id}
                      onClick={() => handleAction(t.id, 'rejected')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-semibold"
                    >
                      <XCircle className="w-4 h-4" /> Reject
                    </button>
                  </div>
                </div>

                {t.image_url && (
                  <div className="h-40 w-full rounded-lg overflow-hidden border border-slate-800 bg-slate-900">
                    <img
                      src={t.image_url}
                      alt={t.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <p className="text-xs text-slate-300 leading-relaxed">{t.itihasa_summary}</p>
                <p className="text-xs text-slate-400">
                  <strong>Address:</strong> {t.address}{' '}
                  {t.official_website && (
                    <>
                      •{' '}
                      <a
                        href={t.official_website}
                        target="_blank"
                        rel="noreferrer"
                        className="text-amber-300 underline"
                      >
                        Official Website
                      </a>
                    </>
                  )}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};