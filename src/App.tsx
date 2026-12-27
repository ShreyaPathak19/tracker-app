import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { FocusHistoryPage } from './components/FocusHistory';
import { FocusLock } from './components/FocusTimer';
import { MainTabs } from './components/Layout';
import { useFocus, useFocusSync, useRole, useSpaceHidden } from './lib/focus';
import { supabase } from './lib/supabase';
import { Home } from './screens/Home';
import { Profile } from './screens/Profile';
import { Progress } from './screens/Progress';
import { Avatar } from './screens/gym/Avatar';
import { GymOverview } from './screens/gym/GymOverview';
import { PinGate } from './screens/space/PinGate';
import { Scheduled } from './screens/space/Scheduled';
import { SpaceHome } from './screens/space/SpaceHome';
import { SpaceSettings } from './screens/space/SpaceSettings';
import { Studio } from './screens/space/Studio';
import { Triggers } from './screens/space/Triggers';
import { CourseDetails } from './screens/study/CourseDetails';
import { StudyOverview } from './screens/study/StudyOverview';
import { SubjectDetails } from './screens/study/SubjectDetails';
import { useCloudSync } from './store/cloud';
import { useAppState, useHousekeeping } from './store/store';

export function App() {
  const { theme, spacePin } = useAppState();
  const { pathname } = useLocation();
  useHousekeeping();
  useCloudSync();
  useFocusSync();
  const focus = useFocus();
  const role = useRole();
  const spaceHidden = useSpaceHidden();
  // Shreya's own phone shows the timer in Your Space but is never locked by it.
  const running = focus && !focus.pausedLeft && !(supabase && role === 'partner') ? focus : null;
  // Your Space stays reachable during a timer: its PIN is what guards the Stop button.
  const locked = !!running && !(spacePin && !spaceHidden && /^\/space(\/|$)/.test(pathname));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0d1117' : '#f7f6f3');
  }, [theme]);

  // Braces matter: newer browsers return a promise from scrollTo, and React would call it as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="mx-auto min-h-dvh max-w-[430px] flex flex-col bg-surface sm:border-x sm:border-outline-variant">
      {/* inert: nothing behind the focus screen can be tapped or tabbed to. */}
      <div inert={locked} className="flex-1 flex flex-col">
        <Routes>
          <Route element={<MainTabs />}>
            <Route path="/" element={<Home />} />
            <Route path="/study" element={<StudyOverview />} />
            <Route path="/study/course/:courseId" element={<CourseDetails />} />
            <Route path="/study/:subjectId" element={<SubjectDetails />} />
            <Route path="/gym" element={<GymOverview />} />
            <Route path="/gym/avatar" element={<Avatar />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/progress/focus" element={<FocusHistoryPage back="/progress" backLabel="Progress" />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
          {/* Typing the address doesn't open it either: the catch-all sends him Home. */}
          <Route element={spaceHidden ? <Navigate to="/" replace /> : <PinGate />}>
            <Route path="/space" element={<SpaceHome />} />
            <Route path="/space/focus" element={<FocusHistoryPage back="/space" backLabel="Your Space" />} />
            <Route path="/space/studio" element={<Studio />} />
            <Route path="/space/scheduled" element={<Scheduled />} />
            <Route path="/space/triggers" element={<Triggers />} />
            <Route path="/space/settings" element={<SpaceSettings />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      {running && <FocusLock focus={running} hidden={!locked} />}
    </div>
  );
}
