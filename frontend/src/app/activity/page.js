'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  Check,
  Clock,
  RefreshCw,
  ShieldCheck,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import Avatar from '@/components/Avatar';
import Pagination from '@/components/Pagination';
import StatusBanner from '@/components/StatusBanner';
import { api } from '@/lib/api';

function describeActivity(item) {
  const actorName = item.isActor ? 'You' : item.actor.name;
  const targetName = item.isActor ? item.targetUser.name : 'you';

  switch (item.action) {
    case 'added':
      return `${actorName} added ${targetName} to ${item.isActor ? 'your' : 'their'} Circle`;
    case 'circled_back':
      return `${actorName} circled back ${targetName}`;
    case 'requested':
      return `${actorName} sent a connection request to ${targetName}`;
    case 'accepted':
      return `${actorName} accepted ${item.isActor ? `${targetName}'s` : 'your'} connection request`;
    case 'rejected':
      return `You rejected ${item.targetUser.name}'s connection request`;
    case 'cancelled':
      return `You cancelled your pending request to ${item.targetUser.name}`;
    case 'removed':
      return `You removed ${item.targetUser.name} from your Circle`;
    case 'blocked':
      return `You blocked ${item.targetUser.name}`;
    case 'unblocked':
      return `You unblocked ${item.targetUser.name}`;
    default:
      return `${actorName} ${item.action} ${targetName}`;
  }
}

function getActionMeta(action) {
  switch (action) {
    case 'added':
      return { icon: UserPlus, badge: 'bg-indigo-50 text-indigo-600 border-indigo-200' };
    case 'circled_back':
      return { icon: RefreshCw, badge: 'bg-indigo-50 text-indigo-600 border-indigo-200' };
    case 'requested':
      return { icon: Clock, badge: 'bg-amber-50 text-amber-600 border-amber-200' };
    case 'accepted':
      return { icon: Check, badge: 'bg-emerald-50 text-emerald-600 border-emerald-200' };
    case 'rejected':
    case 'cancelled':
      return { icon: X, badge: 'bg-slate-100 text-slate-600 border-slate-200' };
    case 'removed':
      return { icon: UserMinus, badge: 'bg-rose-50 text-rose-600 border-rose-200' };
    case 'blocked':
      return { icon: Ban, badge: 'bg-rose-50 text-rose-600 border-rose-200' };
    case 'unblocked':
      return { icon: ShieldCheck, badge: 'bg-emerald-50 text-emerald-600 border-emerald-200' };
    default:
      return { icon: Clock, badge: 'bg-slate-100 text-slate-600 border-slate-200' };
  }
}

function ActivityContent() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadActivity = useCallback(async (targetPage) => {
    setLoading(true);
    try {
      const data = await api.getActivity(targetPage, 15);
      setItems(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActivity(page);
  }, [page, loadActivity]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Activity Timeline</h1>
        <p className="mt-1 text-sm text-slate-500">
          Recent additions, requests, approvals, removals, and block actions.
        </p>
      </div>

      <StatusBanner type="error" message={error} onDismiss={() => setError('')} />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-16 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Clock className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">No activity yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Your Circle events will show up here as a timeline.
          </p>
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <ol className="relative space-y-6 border-l border-slate-200 pl-6">
              {items.map((item) => {
                const { icon: Icon, badge } = getActionMeta(item.action);
                const otherPerson = item.isActor ? item.targetUser : item.actor;

                return (
                  <li key={item.id} className="relative">
                    <span
                      className={`absolute -left-[37px] flex h-7 w-7 items-center justify-center rounded-full border ${badge}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={otherPerson.name}
                          avatarUrl={otherPerson.avatarUrl}
                          size="sm"
                        />
                        <p className="text-sm font-medium text-slate-800">
                          {describeActivity(item)}
                        </p>
                      </div>
                      <time className="text-xs text-slate-400">
                        {new Date(item.createdAt).toLocaleString()}
                      </time>
                    </div>
                  </li>
                );
              })}
            </ol>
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

export default function ActivityPage() {
  return (
    <ProtectedRoute>
      <ActivityContent />
    </ProtectedRoute>
  );
}
