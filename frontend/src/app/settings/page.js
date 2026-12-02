'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Globe, Loader2, Lock, Save, ShieldOff, Trash2, Upload } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import Avatar from '@/components/Avatar';
import StatusBanner from '@/components/StatusBanner';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { readAndResizeAvatarFile } from '@/lib/imageUtils';

function SettingsContent() {
  const { user, setUser } = useAuth();
  const fileInputRef = useRef(null);

  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [privacySetting, setPrivacySetting] = useState('anyone');
  const [saving, setSaving] = useState(false);

  const [blockedUsers, setBlockedUsers] = useState([]);
  const [loadingBlocks, setLoadingBlocks] = useState(true);
  const [unblockingId, setUnblockingId] = useState(null);

  const [banner, setBanner] = useState({ type: 'success', message: '' });

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setBio(user.bio || '');
      setAvatarUrl(user.avatarUrl || '');
      setPrivacySetting(user.privacySetting || 'anyone');
    }
  }, [user]);

  const loadBlocked = useCallback(async () => {
    setLoadingBlocks(true);
    try {
      const data = await api.getBlockedUsers();
      setBlockedUsers(data.items || []);
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    } finally {
      setLoadingBlocks(false);
    }
  }, []);

  useEffect(() => {
    loadBlocked();
  }, [loadBlocked]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setBanner({ type: 'success', message: '' });

    try {
      const data = await api.updateProfile({
        name: name.trim(),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim() || null,
        privacySetting,
      });
      setUser(data.user);
      const extraNote =
        data.autoAcceptedCount > 0
          ? ` ${data.autoAcceptedCount} pending incoming request(s) were automatically accepted.`
          : '';
      setBanner({
        type: 'success',
        message: `Profile settings saved.${extraNote}`,
      });
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleUnblock = async (targetUserId, targetName) => {
    setUnblockingId(targetUserId);
    setBanner({ type: 'success', message: '' });
    try {
      await api.unblockUser(targetUserId);
      setBanner({ type: 'success', message: `Unblocked ${targetName}.` });
      await loadBlocked();
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    } finally {
      setUnblockingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Profile &amp; Privacy Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Update how others find you and control how new connections work.
        </p>
      </div>

      <StatusBanner
        type={banner.type}
        message={banner.message}
        onDismiss={() => setBanner({ type: 'success', message: '' })}
      />

      <form
        onSubmit={handleSaveProfile}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          <Avatar name={name || user?.name} avatarUrl={avatarUrl} size="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-semibold text-slate-900">{name || user?.name}</h2>
            <p className="truncate text-sm text-slate-500">{user?.email}</p>
          </div>
        </div>

        <div>
          <label htmlFor="settings-name" className="mb-1.5 block text-sm font-medium text-slate-700">
            Display name
          </label>
          <input
            id="settings-name"
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label htmlFor="settings-bio" className="mb-1.5 block text-sm font-medium text-slate-700">
            Bio
          </label>
          <textarea
            id="settings-bio"
            rows={3}
            maxLength={500}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share a bit about yourself..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
          <p className="mt-1 text-right text-xs text-slate-400">{bio.length}/500</p>
        </div>

        <div>
          <span className="mb-1.5 block text-sm font-medium text-slate-700">
            Profile photo
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBanner({ type: 'error', message: '' });
              try {
                const dataUrl = await readAndResizeAvatarFile(file);
                setAvatarUrl(dataUrl);
              } catch (err) {
                setBanner({ type: 'error', message: err.message });
              } finally {
                e.target.value = '';
              }
            }}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Upload className="h-4 w-4 text-indigo-600" />
              {avatarUrl.startsWith('data:image/') ? 'Change uploaded photo' : 'Upload from device'}
            </button>
            {avatarUrl && (
              <button
                type="button"
                onClick={() => setAvatarUrl('')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove photo
              </button>
            )}
          </div>

          {avatarUrl.startsWith('data:image/') ? (
            <p className="mt-2 text-xs font-medium text-emerald-700">
              Photo selected from your device (click &ldquo;Save changes&rdquo; to apply).
            </p>
          ) : (
            <input
              id="settings-avatar"
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="Or paste an image URL (https://...)"
              className="mt-2.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          )}
        </div>

        <div>
          <span className="mb-2 block text-sm font-medium text-slate-700">
            Circle Privacy Setting
          </span>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setPrivacySetting('anyone')}
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-left transition ${
                privacySetting === 'anyone'
                  ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Globe className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Anyone can add me</p>
                <p className="text-xs text-slate-500">
                  New additions become active right away.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPrivacySetting('approval')}
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-left transition ${
                privacySetting === 'approval'
                  ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Ask me first</p>
                <p className="text-xs text-slate-500">
                  Additions start as pending requests until you accept.
                </p>
              </div>
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Note: Switching from &ldquo;Ask me first&rdquo; to &ldquo;Anyone can add me&rdquo; automatically
            approves any pending requests currently waiting on you.
          </p>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save changes
              </>
            )}
          </button>
        </div>
      </form>

      {/* Blocked Users Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Blocked Users</h2>
        <p className="mt-1 text-sm text-slate-500">
          People you block cannot see you in Discover or add you to their Circle.
        </p>

        {loadingBlocks ? (
          <div className="mt-4 h-16 animate-pulse rounded-xl bg-slate-100" />
        ) : blockedUsers.length === 0 ? (
          <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
            You haven&apos;t blocked anyone.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
            {blockedUsers.map((entry) => (
              <div
                key={entry.blockId}
                className="flex items-center justify-between gap-3 p-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={entry.user.name} avatarUrl={entry.user.avatarUrl} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {entry.user.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">{entry.user.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={unblockingId === entry.user.id}
                  onClick={() => handleUnblock(entry.user.id, entry.user.name)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  <ShieldOff className="h-3.5 w-3.5" />
                  Unblock
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <ProtectedRoute>
      <SettingsContent />
    </ProtectedRoute>
  );
}
