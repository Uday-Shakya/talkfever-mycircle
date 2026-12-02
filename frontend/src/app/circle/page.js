'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Inbox,
  Loader2,
  RefreshCw,
  Send,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import Avatar from '@/components/Avatar';
import Pagination from '@/components/Pagination';
import StatusBanner from '@/components/StatusBanner';
import { api } from '@/lib/api';

const TABS = [
  { id: 'following', label: 'Added by Me', icon: UserCheck },
  { id: 'followers', label: 'Added Me', icon: Users },
  { id: 'sent', label: 'Requests Sent', icon: Send },
  { id: 'received', label: 'Waiting on Me', icon: Inbox },
];

function CircleContent() {
  const [activeTab, setActiveTab] = useState('following');
  const [overview, setOverview] = useState({
    counts: { followingCount: 0, followersCount: 0 },
    pendingCounts: { sentCount: 0, receivedCount: 0 },
  });
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [banner, setBanner] = useState({ type: 'error', message: '' });

  const loadData = useCallback(async (tab, targetPage) => {
    setLoading(true);
    try {
      const fetchList = {
        following: () => api.getFollowing(targetPage, 10),
        followers: () => api.getFollowers(targetPage, 10),
        sent: () => api.getSentRequests(targetPage, 10),
        received: () => api.getReceivedRequests(targetPage, 10),
      }[tab];

      const [overviewRes, listRes] = await Promise.all([api.getCircleOverview(), fetchList()]);
      setOverview(overviewRes);
      setItems(listRes.items);
      setPagination(listRes.pagination);
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(activeTab, page);
  }, [activeTab, page, loadData]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setPage(1);
  };

  const runAction = async (id, fn, successMessage) => {
    setBusyId(id);
    setBanner({ type: 'error', message: '' });
    try {
      await fn();
      setBanner({ type: 'success', message: successMessage });
      await loadData(activeTab, page);
    } catch (err) {
      setBanner({ type: 'error', message: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const tabCountFor = (tabId) => {
    if (tabId === 'following') return overview.counts.followingCount;
    if (tabId === 'followers') return overview.counts.followersCount;
    if (tabId === 'sent') return overview.pendingCounts.sentCount;
    if (tabId === 'received') return overview.pendingCounts.receivedCount;
    return 0;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Circle</h1>
          <p className="mt-1 text-sm text-slate-500">
            One-way connections: your counts reflect active connections only, excluding pending requests.
          </p>
        </div>

        <Link
          href="/discover"
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          Find people
        </Link>
      </div>

      {/* Active-only connection count cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            People I&apos;ve Added (Active)
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {overview.counts.followingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            People Who Added Me (Active)
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {overview.counts.followersCount}
          </p>
        </div>
      </div>

      <StatusBanner
        type={banner.type}
        message={banner.message}
        onDismiss={() => setBanner({ type: 'error', message: '' })}
      />

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          const count = tabCountFor(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleTabChange(id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  active ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            {activeTab === 'following' && 'You have not added anyone yet'}
            {activeTab === 'followers' && 'No one has added you yet'}
            {activeTab === 'sent' && 'No pending outgoing requests'}
            {activeTab === 'received' && 'No requests waiting on you'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {activeTab === 'following' || activeTab === 'sent'
              ? 'Head over to Discover to find people and build your Circle.'
              : 'When someone adds you or sends a request, they will appear here.'}
          </p>
          {(activeTab === 'following' || activeTab === 'sent') && (
            <Link
              href="/discover"
              className="mt-4 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Browse Discover
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {items.map((entry) => {
              const person = entry.user;
              const isBusy = busyId === entry.connectionId || busyId === person.id;

              return (
                <div
                  key={entry.connectionId}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <Avatar name={person.name} avatarUrl={person.avatarUrl} size="md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-base font-semibold text-slate-900">
                          {person.name}
                        </h3>
                        {activeTab === 'following' && entry.followsYouBack && (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                            Mutual
                          </span>
                        )}
                        {activeTab === 'followers' && entry.myOutgoingStatus === 'active' && (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                            In your Circle
                          </span>
                        )}
                        {activeTab === 'followers' && entry.myOutgoingStatus === 'pending' && (
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                            Request sent
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-slate-500">{person.email}</p>
                      {person.bio && (
                        <p className="mt-1 line-clamp-1 text-sm text-slate-600">{person.bio}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {activeTab === 'following' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runAction(
                            entry.connectionId,
                            () => api.removeConnection(entry.connectionId),
                            `Removed ${person.name} from your Circle.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <UserMinus className="h-4 w-4" />
                        )}
                        Remove
                      </button>
                    )}

                    {activeTab === 'followers' && entry.canCircleBack && (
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
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4" />
                        )}
                        Circle Back
                      </button>
                    )}

                    {activeTab === 'followers' && entry.myOutgoingStatus === 'pending' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runAction(
                            entry.myOutgoingId,
                            () => api.cancelRequest(entry.myOutgoingId),
                            `Cancelled request to ${person.name}.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60"
                      >
                        <Clock className="h-4 w-4" />
                        Cancel Request
                      </button>
                    )}

                    {activeTab === 'sent' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runAction(
                            entry.connectionId,
                            () => api.cancelRequest(entry.connectionId),
                            `Withdrew request to ${person.name}.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <X className="h-4 w-4" />
                        )}
                        Cancel Request
                      </button>
                    )}

                    {activeTab === 'received' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              entry.connectionId,
                              () => api.acceptRequest(entry.connectionId),
                              `Accepted ${person.name}'s request.`
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Check className="h-4 w-4" />
                          )}
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              entry.connectionId,
                              () => api.rejectRequest(entry.connectionId),
                              `Rejected ${person.name}'s request.`
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                        >
                          <X className="h-4 w-4" />
                          Reject
                        </button>
                      </>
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

export default function CirclePage() {
  return (
    <ProtectedRoute>
      <CircleContent />
    </ProtectedRoute>
  );
}
