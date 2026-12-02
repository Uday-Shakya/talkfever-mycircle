'use client';

import { useEffect, useState } from 'react';

function getInitials(name) {
  if (!name) return '?';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Avatar({ name, avatarUrl, size = 'md' }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const sizeClasses = {
    sm: 'h-9 w-9 text-xs',
    md: 'h-12 w-12 text-sm',
    lg: 'h-16 w-16 text-lg',
  }[size] || 'h-12 w-12 text-sm';

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={name || 'User avatar'}
        onError={() => setImgFailed(true)}
        className={`${sizeClasses} shrink-0 rounded-full border border-slate-200 bg-slate-100 object-cover`}
      />
    );
  }

  return (
    <div
      className={`${sizeClasses} flex shrink-0 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 font-semibold text-indigo-700`}
      aria-label={name || 'User avatar'}
    >
      {getInitials(name)}
    </div>
  );
}
