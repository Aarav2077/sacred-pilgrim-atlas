import { useEffect, useMemo, useState } from 'react';
import { neon, isNeonConfigured } from './lib/neon';
import { SEED_TEMPLES } from './data/seedTemples';
import type { Temple, TempleCategory, UserProfile } from './types/temples';
import { IndiaTempleMap } from './components/IndiaTempleMap';
import { TempleDossierDrawer } from './components/TempleDossierDrawer';
import {
  AuthModal,
  SubmitTempleModal,
  AdminQueueModal,
} from './components/AuthSubmitAndAdminModals';
import { EditTempleModal } from './components/EditTempleModal';
import { ProfileModal } from './components/ProfileModal';
import {
  Search,
  PlusCircle,
  ShieldCheck,
  LogIn,
  LogOut,
  UserCircle,
} from 'lucide-react';

const FILTER_OPTIONS: { id: TempleCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All Temples' },
  { id: 'char_dham', label: 'Char Dham' },
  { id: 'chota_char_dham', label: 'Chota Char Dham' },
  { id: 'jyotirlinga', label: 'Jyotirlingas' },
  { id: 'shakti_peetha', label: 'Shakti Peethas' },
  { id: 'sapta_puri', label: 'Sapta Puri' },
  { id: 'famous', label: 'Famous Temples' },
];

const HIDDEN_SEED_SLUGS_KEY = 'sacred_pilgrim_atlas_hidden_seed_slugs';

const getHiddenSeedSlugs = (): Set<string> => {
  try {
    const raw = localStorage.getItem(HIDDEN_SEED_SLUGS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set<string>();
  }
};

const addHiddenSeedSlug = (slug: string) => {
  try {
    const slugs = getHiddenSeedSlugs();
    slugs.add(slug);
    localStorage.setItem(HIDDEN_SEED_SLUGS_KEY, JSON.stringify([...slugs]));
  } catch {
    // Ignore storage quota/access errors
  }
};

export function App() {
  const [dbTemples, setDbTemples] = useState<Temple[]>([]);
  const [pendingTemples, setPendingTemples] = useState<Temple[]>([]);
  const [selectedTemple, setSelectedTemple] = useState<Temple | null>(null);
  const [editingTemple, setEditingTemple] = useState<Temple | null>(null);
  const [activeFilter, setActiveFilter] = useState<TempleCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [hiddenSeedSlugs, setHiddenSeedSlugs] = useState<Set<string>>(() => getHiddenSeedSlugs());

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const [pickMode, setPickMode] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number } | null>(null);

  const loadSessionAndProfile = async () => {
    if (!isNeonConfigured) return;

    const session = await neon.auth.getSession();
    const user = session.data?.user;
    if (!user?.id) {
      setProfile(null);
      setUserEmail('');
      return;
    }

    setUserEmail(user.email || '');

    const { data } = await neon
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (data) {
      const derivedFirst =
        data.first_name ||
        (user.name ? user.name.split(' ')[0] : '') ||
        data.username ||
        'Pilgrim';
      const derivedLast =
        data.last_name ||
        (user.name ? user.name.split(' ').slice(1).join(' ') : '');

      setProfile({
        id: data.id,
        first_name: derivedFirst,
        last_name: derivedLast,
        username: data.username || null,
        role: data.role || 'user',
        approved_contributions_count: data.approved_contributions_count ?? 0,
      });
    }
  };

  const loadTemples = async () => {
    if (!isNeonConfigured) return;

    let { data: approvedData, error: approvedError } = await neon
      .from('temples')
      .select('*, profiles:submitted_by(first_name, last_name, username, role)')
      .eq('status', 'approved');

    if (approvedError) {
      const fallbackRes = await neon
        .from('temples')
        .select('*')
        .eq('status', 'approved');
      approvedData = fallbackRes.data;
    }

    if (approvedData) {
      const mapped: Temple[] = approvedData.map((row: any) => {
        const isAdmin = row.profiles?.role === 'admin';
        const fullName = [row.profiles?.first_name, row.profiles?.last_name]
          .filter(Boolean)
          .join(' ')
          .trim();

        return {
          ...row,
          contributor_name: isAdmin ? null : fullName || null,
          contributor_username: isAdmin ? null : row.profiles?.username || null,
        };
      });
      setDbTemples(mapped);
    }

    if (profile?.role === 'admin') {
      const { data: pendingData } = await neon
        .from('temples')
        .select('*, profiles:submitted_by(first_name, last_name, username, role)')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (pendingData) {
        setPendingTemples(
          pendingData.map((row: any) => {
            const isAdmin = row.profiles?.role === 'admin';
            const fullName = [row.profiles?.first_name, row.profiles?.last_name]
              .filter(Boolean)
              .join(' ')
              .trim();

            return {
              ...row,
              contributor_name: isAdmin ? null : fullName || null,
              contributor_username: isAdmin ? null : row.profiles?.username || null,
            };
          })
        );
      }
    }
  };

  useEffect(() => {
    loadSessionAndProfile();
  }, []);

  useEffect(() => {
    loadTemples();
  }, [profile]);

  const allApprovedTemples = useMemo(() => {
    const dbSlugs = new Set(dbTemples.map((t) => t.slug));
    const visibleSeeds = SEED_TEMPLES.filter(
      (s) => !dbSlugs.has(s.slug) && !hiddenSeedSlugs.has(s.slug)
    );
    return [...visibleSeeds, ...dbTemples];
  }, [dbTemples, hiddenSeedSlugs]);

  const filteredTemples = useMemo(() => {
    return allApprovedTemples.filter((t) => {
      const matchesCategory = activeFilter === 'all' || t.categories.includes(activeFilter);
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.city.toLowerCase().includes(q) ||
        t.state.toLowerCase().includes(q) ||
        t.deity.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [allApprovedTemples, activeFilter, searchQuery]);

  const handleModerate = async (templeId: string, decision: 'approved' | 'rejected') => {
    await neon
      .from('temples')
      .update({
        status: decision,
        approved_at: decision === 'approved' ? new Date().toISOString() : null,
      })
      .eq('id', templeId);

    await loadTemples();
  };

  const handleDeleteTemple = async (temple: Temple) => {
    if (profile?.role !== 'admin') return;

    const matchingDbRow = dbTemples.find((t) => t.id === temple.id || t.slug === temple.slug);
    if (matchingDbRow) {
      const { error } = await neon.from('temples').delete().eq('id', matchingDbRow.id);
      if (error) {
        throw new Error(error.message || 'Failed to delete temple from database.');
      }
    }

    if (temple.slug) {
      addHiddenSeedSlug(temple.slug);
      setHiddenSeedSlugs(getHiddenSeedSlugs());
    }

    if (selectedTemple?.id === temple.id || selectedTemple?.slug === temple.slug) {
      setSelectedTemple(null);
    }
    if (editingTemple?.id === temple.id || editingTemple?.slug === temple.slug) {
      setEditingTemple(null);
    }

    await loadTemples();
  };

  const handleSignOut = async () => {
    await neon.auth.signOut();
    setProfile(null);
    setUserEmail('');
    setPendingTemples([]);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 text-slate-100 flex flex-col">
      <header className="z-20 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="Sacred Pilgrim Atlas of India logo"
            className="w-10 h-10 rounded-xl object-cover border border-amber-400/50 bg-slate-900 shrink-0 shadow-md"
          />
          <div>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-amber-200 leading-tight">
              Sacred Pilgrim Atlas of India
            </h1>
            <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
              Made by <span className="text-amber-300/90 font-medium">Aarav Shrivastava</span> • &copy; 2026
            </p>
          </div>
        </div>

        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search shrine, city, state, deity..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs focus:border-amber-400 outline-none"
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          {profile ? (
            <>
              <span className="hidden sm:inline text-amber-200 font-medium px-1.5">
                Hi {profile.first_name}
              </span>

              <button
                onClick={() => setProfileModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold transition"
              >
                <UserCircle className="w-4 h-4 text-amber-400" /> View Profile
              </button>

              <button
                onClick={() => setSubmitModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold transition"
              >
                <PlusCircle className="w-4 h-4" /> Add Temple
              </button>

              {profile.role === 'admin' && (
                <button
                  onClick={() => setAdminModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold transition"
                >
                  <ShieldCheck className="w-4 h-4" /> Review Queue ({pendingTemples.length})
                </button>
              )}

              <button
                onClick={handleSignOut}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 font-semibold transition"
            >
              <LogIn className="w-4 h-4" /> Sign In to Contribute
            </button>
          )}
        </div>
      </header>

      <div className="z-10 bg-slate-900/85 border-b border-slate-800 px-4 py-2 flex items-center gap-2 overflow-x-auto">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            onClick={() => setActiveFilter(opt.id)}
            className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition ${
              activeFilter === opt.id
                ? 'bg-amber-500 text-slate-950 font-semibold'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {opt.label}
          </button>
        ))}
        <span className="ml-auto text-xs text-slate-400 shrink-0">
          Showing {filteredTemples.length} temples
        </span>
      </div>

      <main className="relative flex-1">
        <IndiaTempleMap
          temples={filteredTemples}
          selectedTemple={selectedTemple}
          onSelectTemple={(temple) => setSelectedTemple(temple)}
          pickMode={pickMode}
          pickedCoords={pickedCoords}
          onPickCoords={(coords) => {
            setPickedCoords(coords);
            setPickMode(false);
            setSubmitModalOpen(true);
          }}
        />
      </main>

      <TempleDossierDrawer
        temple={selectedTemple}
        onClose={() => setSelectedTemple(null)}
        canEdit={profile?.role === 'admin'}
        onEdit={(templeToEdit) => setEditingTemple(templeToEdit)}
        canDelete={profile?.role === 'admin'}
        onDelete={handleDeleteTemple}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={loadSessionAndProfile}
      />

      {profile && (
        <ProfileModal
          isOpen={profileModalOpen}
          onClose={() => setProfileModalOpen(false)}
          profile={profile}
          userEmail={userEmail}
          onProfileUpdated={loadSessionAndProfile}
          onOpenAddTemple={() => setSubmitModalOpen(true)}
          onSelectTemple={(temple) => setSelectedTemple(temple)}
        />
      )}

      {profile && (
        <SubmitTempleModal
          isOpen={submitModalOpen}
          onClose={() => {
            setPickedCoords(null);
            setSubmitModalOpen(false);
          }}
          profile={profile}
          pickedCoords={pickedCoords}
          onRequestMapPick={() => {
            setSubmitModalOpen(false);
            setPickMode(true);
          }}
          onSubmitted={() => {
            setPickedCoords(null);
            loadTemples();
          }}
        />
      )}

      {profile?.role === 'admin' && (
        <EditTempleModal
          isOpen={Boolean(editingTemple)}
          temple={editingTemple}
          profile={profile}
          onClose={() => setEditingTemple(null)}
          onSaved={(updated) => {
            void (async () => {
              setSelectedTemple(updated);
              await loadTemples();
            })();
          }}
          canDelete={profile?.role === 'admin'}
          onDelete={handleDeleteTemple}
        />
      )}

      {profile?.role === 'admin' && (
        <AdminQueueModal
          isOpen={adminModalOpen}
          onClose={() => setAdminModalOpen(false)}
          pendingTemples={pendingTemples}
          onModerate={handleModerate}
        />
      )}
    </div>
  );
}

export default App;