'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  Check,
  Clock,
  Globe,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import Avatar from '@/components/Avatar';
import Pagination from '@/components/Pagination';
import StatusBanner from '@/components/StatusBanner';
import { api } from '@/lib/api';

function RelationshipBadges({ rel }) {
  const badges = [];

  if (rel.outgoingStatus === 'active' && rel.incomingStatus === 'active') {
    badges.push({
      key: 'mutual',
      label: 'Mutual Circle',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    });
  } else {
    if (rel.outgoingStatus === 'active') {
      badges.push({
        key: 'out-active',
        label: 'In your Circle',
        classes: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      });
    } else if (rel.outgoingStatus === 'pending') {
      badges.push({
        key: 'out-pending',
        label: 'Request sent',
        classes: 'bg-amber-50 text-amber-700 border-amber-200',
      });
    }

    if (rel.incomingStatus === 'active') {
      badges.push({
        key: 'in-active',
        label: 'Added you',
        classes: 'bg-sky-50 text-sky-700 border-sky-200',
      });
    } else if (rel.incomingStatus === 'pending') {
      badges.push({
        key: 'in-pending',
        label: 'Requested you',
        classes: 'bg-purple-50 text-purple-700 border-purple-200',
      });
    }
  }

  if (badges.length === 0) {
    return (
      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-500">
        Not connected
      </span>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {badges.map((badge) => (
        <span
          key={badge.key}
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.classes}`}
        >
          {badge.label}
        </span>
      ))}
    </div>
  );
}

function DiscoverContent() {
  const [searchInput, setSearchInput] = useState('');
  const [queryTerm, setQueryTerm] = useState('');
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState(null);
  const [banner, setBanner] = useState({ type: 'error', message: '' });

  const loadUsers = useCallback(async (targetQuery, targetPage) => {
    setLoading(true);
    try {
      const data = await api.searchUsers({ q: targetQuery, page: targetPage, limit: 9 });
      setUsers(data.users);
      setPagination(data.pagination);
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers(queryTerm, page);
  }, [queryTerm, page, loadUsers]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setQueryTerm(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setPage(1);
    setQueryTerm('');
  };

  const runAction = async (userId, fn, successMessage) => {
    setBusyUserId(userId);
    setBanner({ type: 'error', message: '' });
    try {
      await fn();
      if (successMessage) {
        setBanner({ type: 'success', message: successMessage });
      }
      await loadUsers(queryTerm, page);
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Discover People</h1>
          <p className="mt-1 text-sm text-slate-500">
            Search by name or email and see your connection state at a glance.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 sm:w-auto sm:min-w-[340px]">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name or email..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
            {searchInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            Search
          </button>
        </form>
      </div>

      <StatusBanner
        type={banner.type}
        message={banner.message}
        onDismiss={() => setBanner({ type: 'error', message: '' })}
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-slate-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-2/3 rounded bg-slate-200" />
                  <div className="h-3 w-1/2 rounded bg-slate-100" />
                </div>
              </div>
              <div className="mt-4 h-10 rounded bg-slate-100" />
              <div className="mt-6 h-9 rounded-xl bg-slate-200" />
            </div>
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">No people found</h2>
          <p className="mt-1 text-sm text-slate-500">
            {queryTerm
              ? `No users matched "${queryTerm}". Try another name or email.`
              : 'No other users have joined yet.'}
          </p>
          {queryTerm && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="mt-4 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Show everyone
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {users.map((person) => {
              const rel = person.relationship;
              const isBusy = busyUserId === person.id;

              return (
                <div
                  key={person.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={person.name} avatarUrl={person.avatarUrl} size="md" />
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-semibold text-slate-900">
                            {person.name}
                          </h3>
                          <p className="truncate text-xs text-slate-500">{person.email}</p>
                        </div>
                      </div>
                      <span
                        title={
                          person.privacySetting === 'anyone'
                            ? 'Anyone can add'
                            : 'Requires approval'
                        }
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                      >
                        {person.privacySetting === 'anyone' ? (
                          <>
                            <Globe className="h-3 w-3" /> Open
                          </>
                        ) : (
                          <>
                            <Lock className="h-3 w-3" /> Ask first
                          </>
                        )}
                      </span>
                    </div>

                    <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm text-slate-600">
                      {person.bio || 'No bio added yet.'}
                    </p>

                    <div className="mt-3">
                      <RelationshipBadges rel={rel} />
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                    <div className="flex items-center gap-2">
                      {rel.outgoingStatus === 'none' && rel.canCircleBack && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              person.id,
                              () => api.circleBack(person.id),
                              person.privacySetting === 'anyone'
                                ? `Circled back ${person.name}.`
                                : `Sent a Circle Back request to ${person.name}.`
                            )
                          }
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <RefreshCw className="h-4 w-4" />
                          )}
                          Circle Back
                        </button>
                      )}

                      {rel.outgoingStatus === 'none' && !rel.canCircleBack && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              person.id,
                              () => api.addConnection(person.id),
                              person.privacySetting === 'anyone'
                                ? `Added ${person.name} to your Circle.`
                                : `Sent a connection request to ${person.name}.`
                            )
                          }
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <UserPlus className="h-4 w-4" />
                          )}
                          {person.privacySetting === 'anyone' ? 'Add to Circle' : 'Send Request'}
                        </button>
                      )}

                      {rel.outgoingStatus === 'pending' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              person.id,
                              () => api.cancelRequest(rel.outgoingId),
                              `Cancelled pending request to ${person.name}.`
                            )
                          }
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Clock className="h-4 w-4" />
                          )}
                          Cancel Request
                        </button>
                      )}

                      {rel.outgoingStatus === 'active' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              person.id,
                              () => api.removeConnection(rel.outgoingId),
                              `Removed ${person.name} from your Circle.`
                            )
                          }
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <UserMinus className="h-4 w-4" />
                          )}
                          Remove
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        title={`Block ${person.name}`}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Block ${person.name}? This will remove any existing connections or requests between you two.`
                            )
                          ) {
                            runAction(
                              person.id,
                              () => api.blockUser(person.id),
                              `Blocked ${person.name}.`
                            );
                          }
                        }}
                        className="rounded-xl border border-slate-200 p-2 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                      >
                        <Ban className="h-4 w-4" />
                      </button>
                    </div>

                    {rel.incomingStatus === 'pending' && rel.incomingId && (
                      <div className="flex items-center gap-2 rounded-xl bg-purple-50/70 p-2">
                        <span className="flex-1 text-xs font-medium text-purple-800">
                          Wants to add you
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              person.id,
                              () => api.acceptRequest(rel.incomingId),
                              `Accepted ${person.name}'s request.`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              person.id,
                              () => api.rejectRequest(rel.incomingId),
                              `Rejected ${person.name}'s request.`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            onPageChange={(nextPage) => setPage(nextPage)}
          />
        </>
      )}
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <ProtectedRoute>
      <DiscoverContent />
    </ProtectedRoute>
  );
}
