import React from 'react';
import { useOutletContext } from 'react-router-dom';
import PotResources from '../components/PotResources.jsx';

export default function Resources() {
  const outlet = useOutletContext() || {};
  const courseCode = String(outlet.selectedCourseId || 'CS211').toUpperCase();

  return (
    <div className="pot-work">
      <div className="pot-panels" data-view="resources">
        <section className="pot-panel" style={{ '--d': '80ms' }}>
          <div className="pot-panel-head">
            <h2 className="pot-panel-title">Resources</h2>
            <span className="pot-hint" aria-hidden>?</span>
            <div className="pot-spacer" />
            <span className="pot-chip pot-live">
              <i aria-hidden /> {courseCode} · รายสัปดาห์
            </span>
          </div>
          <PotResources courseId={courseCode} />
        </section>
      </div>
    </div>
  );
}
