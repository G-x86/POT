import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import TopBar from '../components/TopBar.jsx';
import SideRail from '../components/SideRail.jsx';
import Workspace from '../components/Workspace.jsx';
import CognitiveGraph from '../components/CognitiveGraph.jsx';
import Progress from '../components/Progress.jsx';
import PotHistory from '../components/PotHistory.jsx';
import PotResources from '../components/PotResources.jsx';
import StatusBar from '../components/StatusBar.jsx';
import { IconCheck } from '../components/PotIcons.jsx';
import { assignmentBriefs } from '../data.js';

export default function SocraticWorkspace() {
  const navigate = useNavigate()
  const [section, setSection] = useState('canvas');
  const [tab, setTab] = useState('workspace');
  const [briefId, setBriefId] = useState('a2');
  const brief = assignmentBriefs[briefId];
  /* The dialogue lives here because both panels read it: the workspace shows the
     turns, the cognitive graph draws one node per turn. `focus` is the turn that
     is lit on both sides. */
  const [messages, setMessages] = useState(brief.seed);
  const [focus, setFocus] = useState(null);
  const [responses, setResponses] = useState(18);
  const [generating, setGenerating] = useState(false);
  const [pulse, setPulse] = useState(0);
  const [toast, setToast] = useState(null);
  const timers = useRef([]);

  const handleSection = (id) => {
    if(id==='settings'){
      setToast(`${id} — Coming soon`)
      setTimeout(()=>setToast(null),2200)
      return
    }
    setSection(id)
  }

  // Switching assignment reloads the brief and its dialogue — Workspace is keyed
  // on the id, so the feed and the tutor's follow-ups restart from that brief.
  const openBrief = (id) => {
    const next = assignmentBriefs[id];
    if (!next) return;
    setSection('canvas');
    setTab('workspace');
    if (id === briefId) return;
    setBriefId(id);
    setMessages(next.seed);
    setFocus(null);
    setToast(`เปลี่ยนไปทำ ${next.code} · ${next.title}`);
    timers.current.push(setTimeout(() => setToast(null), 2600));
  };

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Progress / History / Resources replace both work panels with a single full-width list
  const onProgress = section === 'progress';
  const onHistory = section === 'history';
  const onResources = section === 'resources';

  const generate = () => {
    if (generating) return;
    setGenerating(true);
    setPulse((p) => p + 1);
    setSection('canvas');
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
        <SideRail active={section} onChange={handleSection} />

        <div className="pot-work">
          {!onProgress && !onHistory && !onResources && (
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
          )}

          <div className="pot-panels" data-view={onResources ? 'resources' : onHistory ? 'history' : onProgress ? 'progress' : 'split'}>
            {onResources ? (
              <section className="pot-panel pot-enter" style={{ '--d': '80ms' }}>
                <div className="pot-panel-head">
                  <h2 className="pot-panel-title">Resources</h2>
                  <span className="pot-hint" aria-hidden="true">?</span>
                  <div className="pot-spacer" />
                  <span className="pot-chip pot-live">
                    <i aria-hidden="true" />
                    รายสัปดาห์ · เล่นได้
                  </span>
                </div>
                <PotResources />
              </section>
            ) : onHistory ? (
              <section className="pot-panel pot-enter" style={{ '--d': '80ms' }}>
                <div className="pot-panel-head">
                  <h2 className="pot-panel-title">History</h2>
                  <span className="pot-hint" aria-hidden="true">?</span>
                  <div className="pot-spacer" />
                  <span className="pot-chip pot-live">
                    <i aria-hidden="true" />
                    5 sessions
                  </span>
                </div>
                <PotHistory onOpenCanvas={openBrief} />
              </section>
            ) : onProgress ? (
              <section className="pot-panel pot-enter" style={{ '--d': '80ms' }}>
                <div className="pot-panel-head">
                  <h2 className="pot-panel-title">Progress</h2>
                  <span className="pot-hint" aria-hidden="true">?</span>
                  <div className="pot-spacer" />
                  <span className="pot-chip pot-live">
                    <i aria-hidden="true" />
                    A2 กำลังทำอยู่
                  </span>
                </div>
                <Progress onOpen={openBrief} />
              </section>
            ) : (
              <>
                <section
                  className="pot-panel pot-enter"
                  style={{ '--d': '120ms' }}
                  data-hidden={tab !== 'workspace'}
                >
                  <div className="pot-panel-head">
                    <h2 className="pot-panel-title">Socratic Workspace</h2>
                    <span className="pot-hint" aria-hidden="true">?</span>
                    <div className="pot-spacer" />
                    <span className="pot-chip">{brief.code} · {brief.title}</span>
                  </div>
                  <Workspace
                    key={brief.id}
                    brief={brief}
                    messages={messages}
                    setMessages={setMessages}
                    focusId={focus}
                    onFocus={setFocus}
                    onSelectBrief={openBrief}
                    onCount={setResponses}
                  />
                </section>

                <section
                  className="pot-panel pot-enter"
                  style={{ '--d': '210ms' }}
                  data-hidden={tab !== 'graph'}
                >
                  <CognitiveGraph
                    pulse={pulse}
                    brief={brief}
                    messages={messages}
                    focusId={focus}
                    onFocus={setFocus}
                  />
                </section>
              </>
            )}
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

