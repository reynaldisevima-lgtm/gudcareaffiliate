'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function DetailTabs({ label = 'Bagian detail', items, active }) {
  const [fragment, setFragment] = useState('');
  const jumpLinks = items[0]?.href.startsWith('#');

  useEffect(() => {
    if (!jumpLinks) return;
    const sync = () => setFragment(window.location.hash);
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [jumpLinks]);

  const selected = active || (jumpLinks && (fragment || items[0]?.href));
  return <nav className="tabs detail-tabs" aria-label={label}>{items.map(({ href, label: name }) => (
    jumpLinks ? <a key={href} href={href} className={href === selected ? 'active' : undefined} aria-current={href === selected ? 'location' : undefined}>{name}</a>
      : <Link key={href} href={href} className={href === selected ? 'active' : undefined} aria-current={href === selected ? 'page' : undefined}>{name}</Link>
  ))}</nav>;
}
