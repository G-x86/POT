import React, { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthProvider.jsx';
import { getAiStatus } from '../lib/potApi.js';
import TopBar from './TopBar.jsx';
import SideRail from './SideRail.jsx';
import GeminiKeyModal from './GeminiKeyModal.jsx';

/* One persistent student shell. The rail and top bar stay mounted while the
   workspace, Resources and Course Registration swap the content below them. */
export default function StudentLayout() {
  const { user } = useAuth();
  const [section, setSection] = useState('canvas');
  const [roundInfo, setRoundInfo] = useState({ current: 0, total: 3 });
  const [selectedCourseId, setSelectedCourseId] = useState('CS211');
  const [aiStatus, setAiStatus] = useState(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const refreshAiStatus = useCallback(async () => {
    try {
      const res = await getAiStatus();
      setAiStatus(res);
    } catch {
      /* ignore transient AI status check errors */
    }
  }, []);

  useEffect(() => {
    void refreshAiStatus();
    const onUpdated = () => void refreshAiStatus();
    window.addEventListener('pot:ai-updated', onUpdated);
    return () => window.removeEventListener('pot:ai-updated', onUpdated);
  }, [refreshAiStatus]);

  const openAiModal = useCallback(() => setAiModalOpen(true), []);

  const routeSection = pathname === '/registration' || pathname === '/courses'
    ? 'courses'
    : pathname === '/resources'
      ? 'resources'
      : section;

  const handleSection = (id) => {
    // Courses / Resources are real routes and SideRail navigates to them.
    if (id === 'courses' || id === 'resources') return;
    setSection(id);
    if (pathname !== '/') navigate('/');
  };

  const handleSelectCourse = (code) => {
    const normalized = String(code || 'CS211').toUpperCase();
    setSelectedCourseId(normalized);
  };

  return (
    <div className="pot-shell">
      <div className="pot-ambient" aria-hidden="true">
        <span /><span /><span />
      </div>
      <TopBar
        roundInfo={roundInfo}
        selectedCourseId={selectedCourseId}
        onSelectCourse={handleSelectCourse}
        aiStatus={aiStatus}
        onOpenAiModal={openAiModal}
        onRefreshAiStatus={refreshAiStatus}
      />
      <div className="pot-body">
        <SideRail
          active={routeSection}
          onChange={handleSection}
          aiStatus={aiStatus}
          onOpenAiModal={openAiModal}
        />
        <Outlet
          context={{
            section,
            setSection,
            roundInfo,
            setRoundInfo,
            selectedCourseId,
            setSelectedCourseId: handleSelectCourse,
            aiStatus,
            openAiModal,
          }}
        />
      </div>
      <GeminiKeyModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        isInstructor={user?.role === 'instructor'}
        onSaved={refreshAiStatus}
      />
    </div>
  );
}
