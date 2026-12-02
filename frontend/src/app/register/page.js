'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Globe, Loader2, Lock, Trash2, Upload, UserPlus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import StatusBanner from '@/components/StatusBanner';
import Avatar from '@/components/Avatar';
import { readAndResizeAvatarFile } from '@/lib/imageUtils';

export default function RegisterPage() {
  const router = useRouter();
  const { user, loading, register } = useAuth();
  const fileInputRef = useRef(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [privacySetting, setPrivacySetting] = useState('anyone');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isLocalUpload = avatarUrl.startsWith('data:image/');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await readAndResizeAvatarFile(file);
      setAvatarUrl(dataUrl);
    } catch (err) {
      setError(err.message || 'Could not load the selected image.');
    } finally {
      e.target.value = '';
    }
  };

  useEffect(() => {
    if (!loading && user) {
      router.replace('/discover');
    }
  }, [loading, user, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim() || null,
        privacySetting,
      });
      router.push('/discover');
    } catch (err) {
      setError(err.message || 'Could not create your account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto mt-6 max-w-lg">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Create your profile</h1>
          <p className="mt-1 text-sm text-slate-500">
            Join My Circle and choose who can connect with you.
          </p>
        </div>

        <StatusBanner type="error" message={error} onDismiss={() => setError('')} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-3">
            <Avatar name={name || 'You'} avatarUrl={avatarUrl} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-800">{name || 'Your Name'}</p>
              <p className="truncate text-xs text-slate-500">
                {privacySetting === 'anyone'
                  ? 'Anyone can add you immediately'
                  : 'People must send you a request first'}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-slate-700">
                Full name
              </label>
              <input
                id="name"
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label htmlFor="bio" className="mb-1.5 block text-sm font-medium text-slate-700">
              Short bio <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="bio"
              rows={2}
              maxLength={500}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell people what you're working on or interested in..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-slate-700">
              Profile photo <span className="font-normal text-slate-400">(optional)</span>
            </span>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <Upload className="h-4 w-4 text-indigo-600" />
                {isLocalUpload ? 'Change uploaded photo' : 'Upload from device'}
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

            {isLocalUpload ? (
              <p className="mt-2 text-xs font-medium text-emerald-700">
                Photo selected from your device (ready to save).
              </p>
            ) : (
              <div className="mt-2.5">
                <label htmlFor="avatarUrl" className="sr-only">
                  Or paste an image URL
                </label>
                <input
                  id="avatarUrl"
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="Or paste an image URL (https://...)"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            )}
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium text-slate-700">
              Who can add you to their Circle?
            </span>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPrivacySetting('anyone')}
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                  privacySetting === 'anyone'
                    ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Anyone can add me</p>
                  <p className="text-xs text-slate-500">Connections activate immediately.</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPrivacySetting('approval')}
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                  privacySetting === 'approval'
                    ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">Ask me first</p>
                  <p className="text-xs text-slate-500">Review requests before approval.</p>
                </div>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                Create account
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
