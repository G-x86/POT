import React, { useState } from 'react';
import TopBar from '../components/TopBar.jsx';
import SideRail from '../components/SideRail.jsx';
import PotResources from '../components/PotResources.jsx';

export default function Resources(){
  const [section, setSection] = useState('resources');

  const handleSection = (id) => {
    if(id === 'resources'){ setSection('resources'); return; }
    if(['canvas','progress','history','courses'].includes(id)){
      window.location.href = id === 'courses' ? '/registration' : id === 'history' ? '/history' : '/';
      return;
    }
    // settings etc handled by SideRail toast or remain
    setSection(id);
  };

  return (
    <div className="pot-shell">
      <div className="pot-ambient" aria-hidden><span/><span/><span/></div>
      <TopBar onGenerate={()=>{}} generating={false} />
      <div className="pot-body">
        <SideRail active={section} onChange={handleSection} />
        <div className="pot-work">
          <div className="pot-panels" data-view="resources">
            <section className="pot-panel pot-enter" style={{'--d':'80ms'}}>
              <div className="pot-panel-head">
                <h2 className="pot-panel-title">Resources</h2>
                <span className="pot-hint" aria-hidden>?</span>
                <div className="pot-spacer" />
                <span className="pot-chip pot-live"><i aria-hidden/> CS211 · รายสัปดาห์</span>
              </div>
              <PotResources />
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
