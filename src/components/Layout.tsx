/* The three headers and two bottom menus of the design. */
import { useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { useSpaceHidden } from '../lib/focus';
import { dismissWelcome } from '../store/actions';
import { update, useAppState } from '../store/store';
import { Icon, type IconName } from './Icon';
import { WelcomeModal } from './WelcomeModal';

interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  iconOn: IconName;
}

const MAIN_NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: 'home', iconOn: 'homeFill' },
  { to: '/study', label: 'Study', icon: 'book', iconOn: 'bookFill' },
  { to: '/gym', label: 'Gym', icon: 'gym', iconOn: 'gymFill' },
  { to: '/progress', label: 'Progress', icon: 'chart', iconOn: 'chartFill' },
  { to: '/profile', label: 'Profile', icon: 'person', iconOn: 'personFill' },
];

const SPACE_NAV: NavItem[] = [
  { to: '/space', label: 'Home', icon: 'heart', iconOn: 'heartFill' },
  { to: '/space/studio', label: 'Studio', icon: 'note', iconOn: 'noteFill' },
  { to: '/space/scheduled', label: 'Scheduled', icon: 'clock', iconOn: 'clockFill' },
  { to: '/space/triggers', label: 'Milestones', icon: 'trophy', iconOn: 'trophyFill' },
  { to: '/space/settings', label: 'Settings', icon: 'tune', iconOn: 'tuneFill' },
];

function BottomNav({ items, label, activeColor }: { items: NavItem[]; label: string; activeColor: string }) {
  return (
    <nav
      aria-label={label}
      className="fixed bottom-0 inset-x-0 z-40 mx-auto max-w-[430px] bg-surface-container-lowest/95 backdrop-blur border-t border-outline-variant px-gutter-sm pt-gutter-sm pb-[max(8px,env(safe-area-inset-bottom))]"
    >
      <ul className="grid grid-cols-5">
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.to === '/' || item.to === '/space'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-gutter-xs py-gutter-xs ${isActive ? activeColor : 'text-on-surface-variant hover:text-on-surface'}`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon name={isActive ? item.iconOn : item.icon} size={22} />
                  <span className="text-small">{item.label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export const MainTabs = () => (
  <>
    <Outlet />
    <BottomNav items={MAIN_NAV} label="Primary navigation" activeColor="text-primary" />
  </>
);

export const SpaceTabs = () => (
  <>
    <Outlet />
    <BottomNav items={SPACE_NAV} label="Your Space navigation" activeColor="text-love" />
  </>
);

const bar =
  'sticky top-0 z-30 bg-surface/95 backdrop-blur border-b border-outline-variant px-page pb-gutter-md pt-[max(12px,env(safe-area-inset-top))] flex items-center justify-between gap-gutter-md';

export function BrandHeader() {
  const { welcomed } = useAppState();
  const spaceHidden = useSpaceHidden();
  // Opens by itself once, on a fresh install; after that only from the ? button.
  const [guide, setGuide] = useState(!welcomed);

  return (
    <header className={bar}>
      <div className="flex items-center gap-gutter-sm">
        <span className="w-1.5 h-5 bg-primary -skew-x-[16deg]" />
        <span className="font-display text-heading tracking-wide uppercase">After Hours</span>
      </div>
      <div className="flex items-center gap-gutter-sm">
        <button
          type="button"
          aria-label="How After Hours works"
          aria-haspopup="dialog"
          onClick={() => setGuide(true)}
          className="size-9 rounded-full flex items-center justify-center border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary"
        >
          <Icon name="help" size={20} />
        </button>
        {guide && (
          <WelcomeModal
            onClose={() => {
              setGuide(false);
              update(dismissWelcome);
            }}
          />
        )}
        {!spaceHidden && (
          <Link
            to="/space"
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-love-container border border-love/30 text-on-love-container"
          >
            <Icon name="heartFill" size={14} className="text-love" />
            <span className="font-mono text-tag">YOUR SPACE</span>
          </Link>
        )}
      </div>
    </header>
  );
}

export function BackHeader({ to, label, aside }: { to: string; label: string; aside?: ReactNode }) {
  return (
    <header className={bar}>
      <Link to={to} className="inline-flex items-center gap-gutter-xs text-on-surface-variant hover:text-on-surface">
        <Icon name="back" />
        <span className="text-label">{label}</span>
      </Link>
      {aside}
    </header>
  );
}

/** Page body. `nav` leaves room for the bottom menu. */
export function Main({ children, nav = true, className = '' }: { children: ReactNode; nav?: boolean; className?: string }) {
  return (
    <main className={`flex-1 flex flex-col gap-gutter-xl px-page pt-gutter-lg ${nav ? 'pb-28' : 'pb-12'} ${className}`}>
      {children}
    </main>
  );
}
