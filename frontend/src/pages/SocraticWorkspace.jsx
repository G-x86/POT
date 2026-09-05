import React, { useEffect, useRef, useState } from 'react';
import TopBar from '../components/TopBar.jsx';
import SideRail from '../components/SideRail.jsx';
import Workspace from '../components/Workspace.jsx';
import CognitiveGraph from '../components/CognitiveGraph.jsx';
import StatusBar from '../components/StatusBar.jsx';
import { IconCheck } from '../components/PotIcons.jsx';

export default function SocraticWorkspace() {
  const [section, setSection] = useState('canvas');
  const [tab, setTab] = useState('workspace');
  const [responses, setResponses] = useState(18);
  const [generating, setGenerating] = useState(false);
  const [pulse, setPulse] = useState(0);
  const [toast, setToast] = useState(null);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const generate = () => {
    if (generating) return;
    setGenerating(true);
    setPulse((p) => p + 1);
    setTab('graph');
    timers.current.push(
      setTimeout(() => {
        setGenerating(false);
        setToast('PoT report ready — 7 reasoning nodes across 2 rounds.');
      }, 2400),
      setTimeout(() => setToast(null), 7200)
    );
  };

  return (
    <div className="pot-shell">
      <div className="pot-ambient" aria-hidden="true">
        <span /><span /><span />
      </div>

      <TopBar onGenerate={generate} generating={generating} />

      <div className="pot-body">
        <SideRail active={section} onChange={setSection} />

        <div className="pot-work">
          <div className="pot-tabs" role="tablist" aria-label="Panel">
            <button
              type="button"
              role="tab"
              className="pot-tab"
              aria-selected={tab === 'workspace'}
              onClick={() => setTab('workspace')}
            >
              Socratic Workspace
            </button>
            <button
              type="button"
              role="tab"
              className="pot-tab"
              aria-selected={tab === 'graph'}
              onClick={() => setTab('graph')}
            >
              Cognitive Graph
            </button>
          </div>

          <div className="pot-panels">
            <section
              className="pot-panel pot-enter"
              style={{ '--d': '120ms' }}
              data-hidden={tab !== 'workspace'}
            >
              <div className="pot-panel-head">
                <h2 className="pot-panel-title">Socratic Workspace</h2>
                <span className="pot-hint" aria-hidden="true">?</span>
              </div>
              <Workspace onCount={setResponses} />
            </section>

            <section
              className="pot-panel pot-enter"
              style={{ '--d': '210ms' }}
              data-hidden={tab !== 'graph'}
            >
              <CognitiveGraph pulse={pulse} />
            </section>
          </div>

          <StatusBar responses={responses} />
        </div>
      </div>

      <div className="pot-toast-slot" aria-live="polite">
        {toast && (
          <div className="pot-toast">
            <span className="pot-toast-mark">
              <IconCheck size={15} />
            </span>
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}
