'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Compass,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const FEATURES = [
  {
    icon: UserPlus,
    title: 'One-way connections',
    description:
      'Add people you want to keep up with without creating automatic reverse connections. Removing someone only updates your side.',
  },
  {
    icon: ShieldCheck,
    title: 'Your privacy, your pace',
    description:
      'Switch between "Anyone can add me" for instant joins and "Ask me first" to approve or decline requests before they go live.',
  },
  {
    icon: RefreshCw,
    title: 'Circle Back & full control',
    description:
      'Spot who added you at a glance, Circle Back with one click, withdraw pending requests anytime, or block accounts cleanly.',
  },
];

export default function HomePage() {
  const { user, loading } = useAuth();

  return (
    <div className="space-y-16 py-4 sm:py-8">
      {/* Hero Section */}
      <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-indigo-700">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
            Intentional one-way networking
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
            Build your Circle,{' '}
            <span className="text-indigo-600">on your own terms.</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Discover people, add the ones you care about, and stay in control of who can connect
            with you—no forced mutual friending, no inflated pending counts.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {!loading && user ? (
              <>
                <Link
                  href="/discover"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  <Compass className="h-4 w-4" />
                  Explore Discover
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/circle"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Users className="h-4 w-4" />
                  Open My Circle
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  Get started free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-600" />
              Active-only counts
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-600" />
              Open or approval-based privacy
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-600" />
              Activity timeline &amp; blocking
            </span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-slate-200/60">
            <Image
              src="/hero-circle.jpg"
              alt="People joining hands in a connected circle"
              width={1200}
              height={900}
              className="h-[21rem] w-full object-cover object-center sm:h-[25rem]"
              priority
            />
          </div>
        </div>
      </section>

      {/* Core Principles */}
      <section className="space-y-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Simple rules, clear boundaries
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
            Every connection is independent, transparent, and backed by server-side privacy
            guarantees.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-300"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-600 to-indigo-700 px-6 py-10 text-center text-white shadow-sm sm:px-10">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Ready to start your Circle?
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-indigo-100 sm:text-base">
          Set up your profile in under a minute, choose your privacy setting, and connect with
          people cleanly.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {!loading && user ? (
            <Link
              href="/discover"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
            >
              Go to Discover
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
              >
                Create an account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-400 bg-indigo-500/30 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500/50"
              >
                Sign in
              </Link>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
