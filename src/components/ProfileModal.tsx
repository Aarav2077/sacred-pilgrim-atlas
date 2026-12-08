import React, { useEffect, useState } from 'react';
import { neon } from '../lib/neon';
import type { Temple, UserProfile } from '../types/temples';
import {
  X,
  User,
  Lock,
  Landmark,
  PlusCircle,
  CheckCircle2,
  Clock,
  XCircle,
  Save,
} from 'lucide-react';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  userEmail: string;
  onProfileUpdated: () => Promise<void>;
  onOpenAddTemple: () => void;
  onSelectTemple: (temple: Temple) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  userEmail,
  onProfileUpdated,
  onOpenAddTemple,
  onSelectTemple,
}) => {
  const [firstName, setFirstName] = useState(profile.first_name || '');
  const [lastName, setLastName] = useState(profile.last_name || '');
  const [savingName, setSavingName] = useState(false);
  const [nameMsg, setNameMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [myTemples, setMyTemples] = useState<Temple[]>([]);
  const [loadingTemples, setLoadingTemples] = useState(false);

  useEffect(() => {
    setFirstName(profile.first_name || '');
    setLastName(profile.last_name || '');
  }, [profile]);

  useEffect(() => {
    if (!isOpen || !profile?.id) return;

    const fetchUserTemples = async () => {
      setLoadingTemples(true);
      const { data } = await neon
        .from('temples')
        .select('*')
        .eq('submitted_by', profile.id)
        .order('created_at', { ascending: false });

      if (data) {
        const isAdmin = profile.role === 'admin';
        const contributorFullName = `${profile.first_name} ${profile.last_name}`.trim();

        setMyTemples(
          data.map((row: any) => ({
            ...row,
            contributor_name: isAdmin ? null : contributorFullName || null,
            contributor_username: isAdmin ? null : profile.username || null,
          }))
        );
      }
      setLoadingTemples(false);
    };

    fetchUserTemples();
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingName(true);
    setNameMsg(null);

    try {
      const cleanFirst = firstName.trim();
      const cleanLast = lastName.trim();
      if (!cleanFirst) {
        throw new Error('First name is required.');
      }

      const authRes = await neon.auth.updateUser({
        name: `${cleanFirst} ${cleanLast}`.trim(),
      });

      if (authRes?.error) {
        throw new Error(authRes.error.message || 'Could not update name.');
      }

      const { error } = await neon
        .from('profiles')
        .update({
          first_name: cleanFirst,
          last_name: cleanLast,
        })
        .eq('id', profile.id);

      if (error && !error.message.includes('schema cache')) {
        throw new Error(error.message);
      }

      await onProfileUpdated();
      setNameMsg({ type: 'ok', text: 'Profile name updated.' });
    } catch (err: any) {
      setNameMsg({ type: 'err', text: err.message || 'Could not update name.' });
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    setPasswordMsg(null);

    try {
      if (newPassword.length < 8) {
        throw new Error('New password must be at least 8 characters.');
      }
      if (newPassword !== confirmPassword) {
        throw new Error('New passwords do not match.');
      }

      const res = await (neon.auth as any).changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      });

      if (res?.error) {
        throw new Error(res.error.message || 'Failed to update password.');
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMsg({ type: 'ok', text: 'Password updated successfully.' });
    } catch (err: any) {
      setPasswordMsg({ type: 'err', text: err.message || 'Failed to change password.' });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[700] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 text-slate-100 shadow-2xl space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-lg font-bold text-amber-300">
              Hi {profile.first_name || 'Pilgrim'} — Your Profile
            </h3>
            {userEmail && <p className="text-xs text-slate-400 mt-0.5">{userEmail}</p>}
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section 1: Edit Name */}
        <form
          onSubmit={handleSaveName}
          className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-sm"
        >
          <h4 className="text-xs uppercase tracking-wider text-amber-400 font-semibold flex items-center gap-1.5">
            <User className="w-3.5 h-3.5" /> Personal Details
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">First Name *</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 focus:border-amber-400 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Last Name</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 focus:border-amber-400 outline-none"
              />
            </div>
          </div>

          {nameMsg && (
            <p
              className={`text-xs p-2 rounded-lg ${
                nameMsg.type === 'ok'
                  ? 'text-emerald-300 bg-emerald-500/10'
                  : 'text-rose-400 bg-rose-500/10'
              }`}
            >
              {nameMsg.text}
            </p>
          )}

          <button
            type="submit"
            disabled={savingName}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {savingName ? 'Saving...' : 'Save Name'}
          </button>
        </form>

        {/* Section 2: Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-sm"
        >
          <h4 className="text-xs uppercase tracking-wider text-amber-400 font-semibold flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" /> Change Password
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Current Password *</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 focus:border-amber-400 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">New Password *</label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="Min 8 chars"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 focus:border-amber-400 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Confirm New Password *</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 focus:border-amber-400 outline-none"
              />
            </div>
          </div>

          {passwordMsg && (
            <p
              className={`text-xs p-2 rounded-lg ${
                passwordMsg.type === 'ok'
                  ? 'text-emerald-300 bg-emerald-500/10'
                  : 'text-rose-400 bg-rose-500/10'
              }`}
            >
              {passwordMsg.text}
            </p>
          )}

          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 font-semibold text-xs transition disabled:opacity-50"
          >
            <Lock className="w-3.5 h-3.5" />
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>

        {/* Section 3: Contributed Temples */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
          <h4 className="text-xs uppercase tracking-wider text-amber-400 font-semibold flex items-center gap-1.5">
            <Landmark className="w-3.5 h-3.5" /> Your Contributed Temples ({myTemples.length})
          </h4>

          {loadingTemples ? (
            <p className="text-xs text-slate-400 py-4">Loading your contributions...</p>
          ) : myTemples.length === 0 ? (
            <div className="py-6 px-4 rounded-xl bg-slate-900/70 border border-dashed border-slate-700 text-center space-y-3">
              <p className="text-sm text-slate-300">
                You have not contributed any temples. If you want to, then click this:
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAddTemple();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition"
              >
                <PlusCircle className="w-4 h-4" /> + Add Temple
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {myTemples.map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-sm text-amber-100">{t.name}</p>
                    <p className="text-xs text-slate-400">
                      {t.city}, {t.state} • {t.deity}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {t.status === 'approved' && (
                      <>
                        <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectTemple(t);
                          }}
                          className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300"
                        >
                          View
                        </button>
                      </>
                    )}
                    {t.status === 'pending' && (
                      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        <Clock className="w-3.5 h-3.5" /> Pending Review
                      </span>
                    )}
                    {t.status === 'rejected' && (
                      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
                        <XCircle className="w-3.5 h-3.5" /> Rejected
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};