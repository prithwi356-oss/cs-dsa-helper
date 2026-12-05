import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Send,
  Check,
  Eye,
  RotateCcw,
  Settings,
  X,
  BookOpen,
  ArrowRight,
  AlertTriangle,
  ShieldCheck,
  Search,
  ArrowLeft,
  Copy,
  Bookmark,
  BookmarkCheck,
  Clock,
  RefreshCw,
  Terminal
} from 'lucide-react';
import {
  DEFAULT_HACKATHON_MODE,
  buildSections,
  EXAMPLE_SEARCH_CHIPS,
  CHECKPOINT_ITEMS,
  SAMPLE_TEST_INPUTS,
  GUIDED_SNIPPETS
} from './config/sections.js';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion.js';
import { callTutorBackend } from './services/tutorApi.js';
import { HallwayParallaxBackdrop } from './components/hallway/HallwayParallaxBackdrop.jsx';
import { LockerDoorCard } from './components/hallway/LockerDoorCard.jsx';
import { SchoolLocker3DStage } from './components/hallway/SchoolLocker3DStage.jsx';

export default function App() {
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const id = 'hallway-tutor-fonts';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  const depthStyleTag = (
    <style>{`
      .font-fraunces { font-family: 'Fraunces', Georgia, serif; }
      .font-handwriting { font-family: 'Caveat', cursive; }
      .paper-plate {
        background-color: #f3ecde;
        border: 1px solid #cfc2ac;
        border-radius: 0.85rem;
        box-shadow:
          0 1px 0 rgba(255, 252, 245, 0.9) inset,
          0 3px 0 #dcd0bc,
          0 10px 24px -6px rgba(38, 34, 32, 0.14);
      }
      .metal-plate {
        background: linear-gradient(180deg, #f6efe2 0%, #ebe1cf 100%);
        border: 1px solid #c6b9a3;
        border-radius: 0.85rem;
        box-shadow:
          0 1px 0 rgba(255, 255, 255, 0.8) inset,
          0 3px 0 #c9bca6,
          0 8px 20px -6px rgba(38, 34, 32, 0.14);
      }
      .tactile-btn {
        box-shadow: 0 2px 0 rgba(38, 34, 32, 0.28), 0 4px 10px rgba(38, 34, 32, 0.1);
        transition: transform 120ms ease, box-shadow 120ms ease, background-color 150ms ease;
      }
      .tactile-btn:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: 0 3px 0 rgba(38, 34, 32, 0.3), 0 6px 14px rgba(38, 34, 32, 0.14);
      }
      .tactile-btn:active:not(:disabled) {
        transform: translateY(2px);
        box-shadow: 0 0 0 rgba(38, 34, 32, 0.25), 0 1px 3px rgba(38, 34, 32, 0.1);
      }
      @keyframes viewEnterDepth {
        from {
          opacity: 0;
          transform: ${reducedMotion ? 'none' : 'translate3d(0, 12px, 0) scale(0.99)'};
        }
        to {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
        }
      }
      .view-enter {
        animation: viewEnterDepth ${reducedMotion ? '180ms' : '360ms'} cubic-bezier(0.22, 1, 0.36, 1) both;
      }
    `}</style>
  );

  const [hackathonMode, setHackathonMode] = useState(DEFAULT_HACKATHON_MODE);
  const sections = useMemo(() => buildSections(hackathonMode), [hackathonMode]);

  const [appMode, setAppMode] = useState('learn');
  const [activeSectionId, setActiveSectionId] = useState(null);
  const [openingSectionId, setOpeningSectionId] = useState(null);
  const openTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (openTimerRef.current) clearTimeout(openTimerRef.current);
    };
  }, []);

  const openSectionWithDoorSwing = (section, afterOpenCallback) => {
    if (openingSectionId) return;
    setShowSettingsMenu(false);
    setDryRunResult(null);
    setShowDryRunPanel(false);

    if (reducedMotion) {
      if (section.id === 'binary-search') setAppMode('learn');
      else setAppMode('answer');
      setActiveSectionId(section.id);
      if (afterOpenCallback) afterOpenCallback();
      return;
    }

    setOpeningSectionId(section.id);
    openTimerRef.current = setTimeout(() => {
      if (section.id === 'binary-search') setAppMode('learn');
      else setAppMode('answer');
      setActiveSectionId(section.id);
      setOpeningSectionId(null);
      if (afterOpenCallback) afterOpenCallback();
    }, 580);
  };

  const [homeSearchQuery, setHomeSearchQuery] = useState('');
  const [isClassifyingHome, setIsClassifyingHome] = useState(false);
  const [homeSearchNotice, setHomeSearchNotice] = useState('');
  const homeSearchInputRef = useRef(null);

  useEffect(() => {
    const handleGlobalKey = (e) => {
      if (
        e.key === '/' &&
        !hackathonMode &&
        activeSectionId === null &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        homeSearchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [hackathonMode, activeSectionId]);

  const [recentQuestions, setRecentQuestions] = useState(() => {
    try {
      const saved = localStorage.getItem('dsa_helper_recent_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [bookmarks, setBookmarks] = useState(() => {
    try {
      const saved = localStorage.getItem('dsa_helper_bookmarks_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('dsa_helper_recent_v1', JSON.stringify(recentQuestions.slice(0, 10)));
    } catch {}
  }, [recentQuestions]);

  useEffect(() => {
    try {
      localStorage.setItem('dsa_helper_bookmarks_v1', JSON.stringify(bookmarks));
    } catch {}
  }, [bookmarks]);

  const [runId, setRunId] = useState(null);
  const [turn, setTurn] = useState(0);
  const [hints, setHints] = useState(0);
  const [clarificationUsed, setClarificationUsed] = useState(false);
  const [status, setStatus] = useState('active');
  const [fallbackMode, setFallbackMode] = useState(false);

  const [summaryData, setSummaryData] = useState(null);

  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'tutor',
      noteLabel: 'Opening note',
      text: 'Nine numbered school lockers hold [3, 8, 12, 17, 23, 31, 38, 42, 56]. Walk me through how Binary Search finds target 31—including initial boundaries, every mid checked, boundary updates, final index, and total middle elements inspected.'
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);

  const [selectedIndex, setSelectedIndex] = useState(null);
  const [replayStep, setReplayStep] = useState(0);
  const [showConceptNotes, setShowConceptNotes] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [serverKeyInput, setServerKeyInput] = useState('');

  const [answerStates, setAnswerStates] = useState({});
  const [codeLang, setCodeLang] = useState('python');
  const [copiedKey, setCopiedKey] = useState('');

  const [showDryRunPanel, setShowDryRunPanel] = useState(false);
  const [dryRunCode, setDryRunCode] = useState('');
  const [dryRunSample, setDryRunSample] = useState('arr = [3, 8, 12, 17, 23, 31], target = 23');
  const [dryRunResult, setDryRunResult] = useState(null);
  const [dryRunError, setDryRunError] = useState('');
  const [isDryRunning, setIsDryRunning] = useState(false);

  const chatEndRef = useRef(null);
  const inputRef = useRef(null);
  const sectionQuestionInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    callTutorBackend({ actionType: 'start_run' }).then((data) => {
      if (!active) return;
      setRunId(data.runId);
      setTurn(data.turn);
      setHints(data.hints);
      setClarificationUsed(data.clarificationUsed);
      setStatus(data.status);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, status, isEvaluating]);

  const handleStartNewRun = async () => {
    const fresh = await callTutorBackend({ actionType: 'start_run' });
    setRunId(fresh.runId);
    setTurn(fresh.turn);
    setHints(fresh.hints);
    setClarificationUsed(fresh.clarificationUsed);
    setStatus(fresh.status);
    setSummaryData(null);
    setInputValue('');
    setSelectedIndex(null);
    setReplayStep(0);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'tutor',
        noteLabel: 'Fresh page',
        text: 'Fresh run started! Explain how Binary Search locates target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56].'
      }
    ]);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleShowSolution = async () => {
    if (status !== 'active' || isEvaluating) return;

    setIsEvaluating(true);
    setMessages((prev) => [
      ...prev,
      {
        id: `learner-show-${Date.now()}`,
        sender: 'learner',
        noteLabel: `Turn ${turn + 1}`,
        text: 'Show Solution'
      }
    ]);

    const res = await callTutorBackend({
      actionType: 'show_solution',
      runId
    });

    setTurn(res.turn);
    setHints(res.hints);
    setClarificationUsed(res.clarificationUsed);
    setStatus(res.status);
    setFallbackMode(Boolean(res.fallbackMode));

    if (res.summary) {
      setSummaryData(res.summary);
      setReplayStep(Math.max(0, (res.summary.referenceTrace?.length || 1) - 1));
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `tutor-show-${Date.now() + 1}`,
        sender: 'tutor',
        noteLabel: 'Solution revealed',
        text: res.tutorMessage
      }
    ]);
    setIsEvaluating(false);
  };

  const handleSubmitAttempt = async (e) => {
    if (e) e.preventDefault();
    if (status !== 'active' || isEvaluating) return;

    const submittedText = inputValue;
    setInputValue('');
    setIsEvaluating(true);

    setMessages((prev) => [
      ...prev,
      {
        id: `learner-${Date.now()}`,
        sender: 'learner',
        noteLabel: `Turn ${turn + 1} of 3`,
        text: submittedText.trim() ? submittedText : '(Empty submission)'
      }
    ]);

    const res = await callTutorBackend({
      actionType: 'submit_turn',
      runId,
      message: submittedText
    });

    setTurn(res.turn);
    setHints(res.hints);
    setClarificationUsed(res.clarificationUsed);
    setStatus(res.status);
    setFallbackMode(Boolean(res.fallbackMode));

    let noteLabel = 'Margin note';
    if (res.action === 'clarify') {
      noteLabel = 'Clarifying question (1 of 1)';
    } else if (res.action === 'hint') {
      noteLabel = `Hint ${res.hints} of ${res.clarificationUsed ? 1 : 2}`;
    } else if (res.action === 'redirect') {
      noteLabel = 'Gentle nudge';
    } else if (res.action === 'summary') {
      noteLabel = 'Well done!';
    } else if (res.action === 'reveal') {
      noteLabel = 'Solution revealed';
    }

    if (res.summary) {
      setSummaryData(res.summary);
      setReplayStep(Math.max(0, (res.summary.referenceTrace?.length || 1) - 1));
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `tutor-${Date.now() + 1}`,
        sender: 'tutor',
        noteLabel,
        text: res.tutorMessage
      }
    ]);
    setIsEvaluating(false);
  };

  const maxHintsAllowed = clarificationUsed ? 1 : 2;
  const finalCheckpoints =
    status === 'completed' && summaryData?.checkpointsMet
      ? summaryData.checkpointsMet
      : [false, false, false, false, false];
  const finalTickCount = finalCheckpoints.filter(Boolean).length;

  const activeSection = sections.find((s) => s.id === activeSectionId) || null;

  const triggerDsaAnswer = async (sec, questionText, depthMode = 'standard') => {
    const trimmed = (questionText || '').trim();
    if (!trimmed) return;

    setAnswerStates((prev) => ({
      ...prev,
      [sec.id]: {
        ...(prev[sec.id] || {}),
        draft: trimmed,
        lastQuestion: trimmed,
        depthMode,
        isLoading: true,
        streamText: '',
        error: ''
      }
    }));

    setRecentQuestions((prev) => {
      const filtered = prev.filter(
        (item) => !(item.question === trimmed && item.sectionId === sec.id)
      );
      return [
        {
          id: `${sec.id}-${Date.now()}`,
          sectionId: sec.id,
          sectionTitle: sec.title,
          question: trimmed,
          timestamp: Date.now()
        },
        ...filtered
      ].slice(0, 10);
    });

    const res = await callTutorBackend({
      actionType: 'dsa_answer',
      sectionId: sec.id,
      topic: sec.topic,
      message: trimmed,
      depthMode,
      onChunk: (partial) => {
        setAnswerStates((prev) => ({
          ...prev,
          [sec.id]: {
            ...(prev[sec.id] || {}),
            streamText: partial
          }
        }));
      }
    });

    if (res.error) {
      setFallbackMode(Boolean(res.fallbackMode));
      setAnswerStates((prev) => ({
        ...prev,
        [sec.id]: {
          ...(prev[sec.id] || {}),
          isLoading: false,
          error: res.error
        }
      }));
      return;
    }

    setFallbackMode(Boolean(res.fallbackMode));
    setAnswerStates((prev) => ({
      ...prev,
      [sec.id]: {
        ...(prev[sec.id] || {}),
        isLoading: false,
        streamText: '',
        error: '',
        result: res.data
      }
    }));
  };

  const handleHomeSearchSubmit = async (e, overrideQuery) => {
    if (e) e.preventDefault();
    if (hackathonMode) return;
    const query = (overrideQuery !== undefined ? overrideQuery : homeSearchQuery).trim();
    if (!query || isClassifyingHome) return;

    setHomeSearchNotice('');
    setIsClassifyingHome(true);

    const classified = await callTutorBackend({
      actionType: 'classify_question',
      message: query
    });

    setIsClassifyingHome(false);
    if (classified.fallbackMode !== undefined) {
      setFallbackMode(Boolean(classified.fallbackMode));
    }

    if (classified.error) {
      setHomeSearchNotice(classified.error);
      return;
    }

    if (!classified.onTopic) {
      setHomeSearchNotice(
        classified.message ||
          'Please ask a Computer Science or Data Structures & Algorithms question.'
      );
      return;
    }

    const targetSec =
      sections.find((s) => s.id === classified.sectionId) || sections[1];
    setHomeSearchQuery('');
    setAppMode('answer');
    setActiveSectionId(targetSec.id);
    await triggerDsaAnswer(targetSec, query, 'standard');
  };

  const handleToggleBookmark = (sec, question, resultData) => {
    if (!question || !resultData) return;
    const existingIdx = bookmarks.findIndex(
      (b) => b.sectionId === sec.id && b.question === question
    );
    if (existingIdx >= 0) {
      setBookmarks((prev) => prev.filter((_, idx) => idx !== existingIdx));
    } else {
      setBookmarks((prev) => [
        {
          id: `bm-${Date.now()}`,
          sectionId: sec.id,
          sectionTitle: sec.title,
          question,
          result: resultData,
          savedAt: Date.now()
        },
        ...prev
      ]);
    }
  };

  const handleCopyCode = (text, key) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const handleDryRunSubmit = async (e, sec) => {
    if (e) e.preventDefault();
    if (isDryRunning) return;
    setDryRunError('');
    setIsDryRunning(true);

    const res = await callTutorBackend({
      actionType: 'dry_run_code',
      sectionId: sec.id,
      topic: sec.topic,
      codeInput: dryRunCode,
      sampleInput: dryRunSample,
      language: codeLang
    });

    setIsDryRunning(false);
    if (res.error) {
      setDryRunError(res.error);
      return;
    }
    setFallbackMode(Boolean(res.fallbackMode));
    setDryRunResult(res.trace);
  };

  const renderHeaderControls = () => {
    const canUseAnswerMode = !hackathonMode;
    const isBinarySearch = activeSection?.id === 'binary-search';

    return (
      <div className="flex flex-wrap items-center gap-3">
        <div
          role="group"
          aria-label="Tutor mode"
          className="inline-flex rounded-lg bg-[#ebe1ce] p-1 border border-[#d6cbb7] text-xs font-medium"
        >
          <button
            type="button"
            onClick={() => {
              setAppMode('learn');
              if (activeSection && activeSection.id !== 'binary-search') {
                setActiveSectionId('binary-search');
              }
            }}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              appMode === 'learn'
                ? 'bg-[#262220] text-[#faf5eb]'
                : 'text-[#4d463f] hover:text-[#262220]'
            }`}
          >
            Learn mode
          </button>

          {canUseAnswerMode && (
            <button
              type="button"
              onClick={() => setAppMode('answer')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                appMode === 'answer'
                  ? 'bg-[#d94e3f] text-white'
                  : 'text-[#4d463f] hover:text-[#262220]'
              }`}
            >
              Answer mode
            </button>
          )}
        </div>

        {isBinarySearch && appMode === 'learn' && (
          <div className="hidden sm:flex items-center gap-3 text-xs text-[#4d463f]">
            <span>
              Turn <strong className="text-[#262220] font-semibold">{turn} of 3</strong>
            </span>
            <span className="text-[#cfc4b0]">|</span>
            <span>
              Hints <strong className="text-[#262220] font-semibold">{hints} of {maxHintsAllowed}</strong>
            </span>
          </div>
        )}

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowSettingsMenu((prev) => !prev)}
            aria-label="Open tutor settings and test scenarios"
            className={`tactile-btn p-2 rounded-lg border transition-colors ${
              showSettingsMenu
                ? 'bg-[#262220] text-[#faf5eb] border-[#262220]'
                : 'bg-[#f2eadb] text-[#262220] border-[#cfc2ac] hover:bg-[#e8decb]'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>

          {showSettingsMenu && (
            <div className="paper-plate absolute right-0 mt-2.5 w-80 sm:w-96 p-4 z-50 space-y-4">
              <div className="flex items-center justify-between border-b border-[#e3d9c6] pb-2.5">
                <span className="font-fraunces font-semibold text-base text-[#262220]">
                  Workspace & Server Settings
                </span>
                <button
                  type="button"
                  onClick={() => setShowSettingsMenu(false)}
                  className="text-[#696057] hover:text-[#262220] p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 bg-[#f2eadb] p-3 rounded-lg border border-[#dcd0bc]">
                <div>
                  <div className="text-xs font-semibold text-[#262220]">
                    HACKATHON_MODE
                  </div>
                  <div className="text-[11px] text-[#696057]">
                    {hackathonMode
                      ? 'Enabled: Binary Search & Learn mode only'
                      : 'Disabled: All 13 DSA sections & Answer mode unlocked'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !hackathonMode;
                    setHackathonMode(next);
                    if (next) {
                      setAppMode('learn');
                      if (activeSectionId && activeSectionId !== 'binary-search') {
                        setActiveSectionId(null);
                      }
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    hackathonMode
                      ? 'bg-[#262220] text-[#faf5eb]'
                      : 'bg-[#d94e3f] text-white'
                  }`}
                >
                  {hackathonMode ? 'true' : 'false'}
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#262220] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#d94e3f]" />
                    Serverless GEMINI_API_KEY
                  </span>
                  <span className="text-[#696057]">
                    {fallbackMode ? 'Fallback mode' : 'Server AI ready'}
                  </span>
                </div>
                <input
                  type="password"
                  value={serverKeyInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setServerKeyInput(val);
                    if (typeof window !== 'undefined') {
                      window.__SERVER_GEMINI_API_KEY__ = val.trim();
                    }
                    if (val.trim()) setFallbackMode(false);
                  }}
                  placeholder="Configure server env GEMINI_API_KEY..."
                  className="w-full rounded-lg bg-[#f2eadb] border border-[#cfc3ae] px-3 py-2 text-xs font-mono text-[#262220] placeholder:text-[#8c8276] focus:outline-none focus:border-[#d94e3f]"
                />
                <p className="text-[11px] text-[#696057] leading-snug">
                  Held in server runtime memory only. Never exposed in browser state.
                </p>
              </div>

              {activeSectionId === 'binary-search' && appMode === 'learn' && (
                <div className="space-y-1.5 pt-1 border-t border-[#e3d9c6]">
                  <p className="text-xs font-semibold text-[#262220]">
                    Sample Test Inputs (Binary Search)
                  </p>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {SAMPLE_TEST_INPUTS.map((sample, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={async () => {
                          if (status !== 'active') await handleStartNewRun();
                          setInputValue(sample.text);
                          setShowSettingsMenu(false);
                          setTimeout(() => inputRef.current?.focus(), 60);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg bg-[#f2eadb] hover:bg-[#e6dcc8] border border-[#dcd0bc] text-xs text-[#262220] transition-colors"
                      >
                        {sample.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  if (!activeSection) {
    return (
      <div
        style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
        className="relative min-h-screen bg-[#faf5eb] text-[#262220] flex flex-col selection:bg-[#d94e3f]/20 selection:text-[#262220]"
      >
        {depthStyleTag}
        <HallwayParallaxBackdrop reducedMotion={reducedMotion} />

        <header className="relative z-20 bg-[#faf5eb]/92 backdrop-blur-xs border-b border-[#d8ccb8] shadow-[0_2px_10px_rgba(38,34,32,0.06)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-fraunces text-xl sm:text-2xl font-bold tracking-tight text-[#262220]">
                AI Learning Companion — CS & DSA Helper
              </h1>
              <p className="text-xs sm:text-sm text-[#696057]">
                {hackathonMode
                  ? 'Hackathon Mode: Binary Search Socratic Locker Tutor.'
                  : 'Switch between Learn mode (Socratic) and Answer mode (structured DSA explainer).'}
              </p>
            </div>
            {renderHeaderControls()}
          </div>

          {fallbackMode && (
            <div className="bg-[#262220] text-[#faf5eb] border-t border-[#3b3531]">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#d94e3f]" />
                  <span>
                    <strong>Fallback mode:</strong> Server AI unavailable or unconfigured. Using deterministic DSA explanations.
                  </span>
                </span>
              </div>
            </div>
          )}
        </header>

        <main className="view-enter relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
          {!hackathonMode && (
            <section className="max-w-3xl mx-auto text-center space-y-4">
              <h2 className="font-fraunces text-2xl sm:text-4xl font-bold text-[#262220]">
                Ask any DSA question
              </h2>
              <p className="text-sm text-[#696057]">
                Press <kbd className="px-1.5 py-0.5 rounded-sm bg-[#ebe1ce] border border-[#cfc3ae] font-mono text-xs text-[#262220]">/</kbd> anywhere to focus. We will route your question to the right topic and build a worked trace.
              </p>

              <form onSubmit={handleHomeSearchSubmit} className="relative">
                <div className="paper-plate flex items-center px-4 py-3 transition-colors focus-within:border-[#d94e3f]">
                  <Search className="w-5 h-5 text-[#696057] mr-3 shrink-0" />
                  <input
                    ref={homeSearchInputRef}
                    type="text"
                    value={homeSearchQuery}
                    onChange={(e) => setHomeSearchQuery(e.target.value)}
                    disabled={isClassifyingHome}
                    placeholder="Ask any DSA question (e.g., Stack vs Queue, How does Quick Sort partition?)..."
                    className="w-full bg-transparent text-sm sm:text-base text-[#262220] placeholder:text-[#8c8276] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isClassifyingHome || !homeSearchQuery.trim()}
                    className="tactile-btn ml-3 px-4 py-2 rounded-lg bg-[#d94e3f] hover:bg-[#c23f31] text-white text-xs sm:text-sm font-semibold shrink-0 disabled:opacity-50"
                  >
                    {isClassifyingHome ? 'Routing...' : 'Explain'}
                  </button>
                </div>
              </form>

              {homeSearchNotice && (
                <div className="paper-plate text-left border-[#d94e3f]/60 px-4 py-2.5 text-xs sm:text-sm text-[#262220]">
                  {homeSearchNotice}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {EXAMPLE_SEARCH_CHIPS.map((chip, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={isClassifyingHome}
                    onClick={() => handleHomeSearchSubmit(null, chip)}
                    className="tactile-btn px-3 py-1.5 rounded-lg bg-[#f2eadb] hover:bg-[#e6dcc8] border border-[#cfc2ac] text-xs text-[#3b3531] text-left"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </section>
          )}

          {!hackathonMode && (recentQuestions.length > 0 || bookmarks.length > 0) && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {recentQuestions.length > 0 && (
                <div className="paper-plate p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-fraunces text-base font-semibold text-[#262220] flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#d94e3f]" />
                      <span>Recent Questions</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => setRecentQuestions([])}
                      className="text-xs text-[#696057] hover:text-[#262220]"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {recentQuestions.slice(0, 5).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={async () => {
                          const sec =
                            sections.find((s) => s.id === item.sectionId) || sections[1];
                          setAppMode('answer');
                          setActiveSectionId(sec.id);
                          await triggerDsaAnswer(sec, item.question, 'standard');
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg bg-[#faf5eb] hover:bg-[#e8decb] border border-[#dfd5c3] text-xs flex items-center justify-between gap-2"
                      >
                        <span className="truncate text-[#262220] font-medium">
                          {item.question}
                        </span>
                        <span className="text-[11px] text-[#696057] shrink-0">
                          {item.sectionTitle}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {bookmarks.length > 0 && (
                <div className="paper-plate p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-fraunces text-base font-semibold text-[#262220] flex items-center gap-2">
                      <BookmarkCheck className="w-4 h-4 text-[#d94e3f]" />
                      <span>Saved Bookmarks ({bookmarks.length})</span>
                    </h3>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {bookmarks.map((bm) => (
                      <button
                        key={bm.id}
                        type="button"
                        onClick={() => {
                          setAppMode('answer');
                          setActiveSectionId(bm.sectionId);
                          setAnswerStates((prev) => ({
                            ...prev,
                            [bm.sectionId]: {
                              draft: bm.question,
                              lastQuestion: bm.question,
                              depthMode: 'standard',
                              isLoading: false,
                              streamText: '',
                              error: '',
                              result: bm.result
                            }
                          }));
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg bg-[#faf5eb] hover:bg-[#e8decb] border border-[#dfd5c3] text-xs flex items-center justify-between gap-2"
                      >
                        <span className="truncate text-[#262220] font-medium">
                          {bm.question}
                        </span>
                        <span className="text-[11px] text-[#d94e3f] font-medium shrink-0">
                          {bm.sectionTitle}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          <section className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-fraunces text-2xl font-bold text-[#262220]">
                DSA Hallway Lockers
              </h2>
              <span className="text-xs sm:text-sm text-[#696057]">
                {hackathonMode
                  ? 'Click Locker #01 (Binary Search) to swing the door open'
                  : 'Click any locker door to swing it open and enter that topic'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {sections.map((section, idx) => (
                <LockerDoorCard
                  key={section.id}
                  section={section}
                  number={idx + 1}
                  isEnabled={section.active}
                  isOpening={openingSectionId === section.id}
                  reducedMotion={reducedMotion}
                  onSelect={(sec) => openSectionWithDoorSwing(sec)}
                />
              ))}
            </div>
          </section>
        </main>
      </div>
    );
  }

  if (appMode === 'answer' && !hackathonMode) {
    const secState = answerStates[activeSection.id] || {
      draft: '',
      lastQuestion: '',
      depthMode: 'standard',
      isLoading: false,
      streamText: '',
      error: '',
      result: null
    };
    const resData = secState.result;
    const isBookmarked =
      resData &&
      bookmarks.some(
        (b) => b.sectionId === activeSection.id && b.question === secState.lastQuestion
      );

    return (
      <div
        style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
        className="min-h-screen bg-[#faf5eb] text-[#262220] flex flex-col selection:bg-[#d94e3f]/20 selection:text-[#262220]"
      >
        {depthStyleTag}

        <header className="bg-[#faf5eb]/95 backdrop-blur-xs border-b border-[#d8ccb8] shadow-[0_2px_10px_rgba(38,34,32,0.06)] sticky top-0 z-30">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setShowSettingsMenu(false);
                  setActiveSectionId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#d94e3f] hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to sections</span>
              </button>
              <h1 className="font-fraunces text-xl sm:text-2xl font-bold tracking-tight text-[#262220]">
                {activeSection.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#696057]">
                {activeSection.subtitle}
              </p>
            </div>

            {renderHeaderControls()}
          </div>

          {fallbackMode && (
            <div className="bg-[#262220] text-[#faf5eb] border-t border-[#3b3531]">
              <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#d94e3f]" />
                  <span>
                    <strong>Fallback mode:</strong> Server AI unavailable or unconfigured. Showing grounded fallback explanation.
                  </span>
                </span>
              </div>
            </div>
          )}
        </header>

        <main className="view-enter flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
          <section className="paper-plate p-5 space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                triggerDsaAnswer(activeSection, secState.draft, 'standard');
              }}
              className="space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="dsa-answer-input"
                  className="font-fraunces text-lg font-semibold text-[#262220]"
                >
                  Ask a question in {activeSection.title}
                </label>

                <button
                  type="button"
                  onClick={() => setShowDryRunPanel((prev) => !prev)}
                  className={`tactile-btn px-3 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 ${
                    showDryRunPanel
                      ? 'bg-[#262220] text-[#faf5eb] border-[#262220]'
                      : 'bg-[#faf5eb] hover:bg-[#e8decb] text-[#262220] border-[#cfc3ae]'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5 text-[#d94e3f]" />
                  <span>Dry run my code</span>
                </button>
              </div>

              <textarea
                id="dsa-answer-input"
                ref={sectionQuestionInputRef}
                rows={2}
                value={secState.draft || ''}
                onChange={(e) =>
                  setAnswerStates((prev) => ({
                    ...prev,
                    [activeSection.id]: {
                      ...(prev[activeSection.id] || {}),
                      draft: e.target.value
                    }
                  }))
                }
                disabled={secState.isLoading}
                placeholder={`Ask any concept, algorithm, or comparison question about ${activeSection.title}...`}
                className="w-full rounded-lg bg-[#faf5eb] border border-[#cfc3ae] px-3.5 py-2.5 text-sm text-[#262220] placeholder:text-[#8c8276] focus:outline-none focus:border-[#d94e3f] resize-y"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    triggerDsaAnswer(activeSection, secState.draft, 'standard');
                  }
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#696057]">
                  Structured answer with trace table, Python/C++/Java code, and complexity
                </span>
                <button
                  type="submit"
                  disabled={secState.isLoading || !(secState.draft || '').trim()}
                  className="tactile-btn px-5 py-2 rounded-lg bg-[#d94e3f] hover:bg-[#c23f31] text-white font-semibold text-sm inline-flex items-center gap-2 disabled:opacity-50"
                >
                  <span>{secState.isLoading ? 'Generating...' : 'Get Answer'}</span>
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>

            {showDryRunPanel && (
              <div className="pt-4 border-t border-[#d6cbb7] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-fraunces text-base font-semibold text-[#262220]">
                    Dry Run My Code (Static Step-by-Step Trace)
                  </h3>
                  <span className="text-xs text-[#696057]">
                    Traced safely by AI — user code is never executed
                  </span>
                </div>

                <form
                  onSubmit={(e) => handleDryRunSubmit(e, activeSection)}
                  className="space-y-3"
                >
                  <textarea
                    rows={5}
                    value={dryRunCode}
                    onChange={(e) => setDryRunCode(e.target.value)}
                    placeholder="Paste your Python, C++, or Java function here..."
                    className="w-full rounded-lg bg-[#262220] text-[#faf5eb] font-mono text-xs p-3.5 border border-[#3b3531] focus:outline-none focus:border-[#d94e3f]"
                  />

                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      value={dryRunSample}
                      onChange={(e) => setDryRunSample(e.target.value)}
                      placeholder="Sample input (e.g., arr = [2, 5, 8, 12], target = 8)"
                      className="flex-1 min-w-[220px] rounded-lg bg-[#faf5eb] border border-[#cfc3ae] px-3 py-2 text-xs font-mono text-[#262220]"
                    />
                    <button
                      type="submit"
                      disabled={isDryRunning || !dryRunCode.trim()}
                      className="px-4 py-2 rounded-lg bg-[#262220] hover:bg-[#3b3531] text-[#faf5eb] text-xs font-semibold transition-colors disabled:opacity-50"
                    >
                      {isDryRunning ? 'Tracing...' : 'Trace Sample Input'}
                    </button>
                  </div>
                </form>

                {dryRunError && (
                  <div className="text-xs text-[#d94e3f] font-medium">{dryRunError}</div>
                )}

                {dryRunResult && (
                  <div className="bg-[#faf5eb] rounded-lg border border-[#d6cbb7] p-4 space-y-3">
                    <p className="text-xs sm:text-sm text-[#262220] font-medium">
                      {dryRunResult.summary}
                    </p>
                    <div className="overflow-x-auto rounded-lg border border-[#d6cbb7]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#ebe1ce] text-[#262220] border-b border-[#d6cbb7]">
                            {dryRunResult.trace_headers.map((h, i) => (
                              <th key={i} className="py-2 px-3 font-semibold">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e3d9c6]">
                          {dryRunResult.trace_rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="py-2 px-3 font-mono text-[#3b3531]">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {dryRunResult.bugs_or_edge_cases?.length > 0 && (
                      <div className="text-xs text-[#4d463f] space-y-1">
                        <strong className="text-[#262220]">Edge-case checks:</strong>
                        {dryRunResult.bugs_or_edge_cases.map((b, idx) => (
                          <div key={idx}>• {b}</div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          {secState.error && (
            <div className="paper-plate border-[#d94e3f] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-[#262220]">{secState.error}</div>
              <button
                type="button"
                onClick={() =>
                  triggerDsaAnswer(
                    activeSection,
                    secState.lastQuestion || secState.draft,
                    secState.depthMode || 'standard'
                  )
                }
                className="tactile-btn px-3.5 py-1.5 rounded-lg bg-[#d94e3f] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {secState.isLoading && (
            <section className="paper-plate p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#d94e3f]">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Streaming structured explanation...</span>
              </div>
              {secState.streamText && (
                <p className="text-sm text-[#262220] whitespace-pre-line leading-relaxed">
                  {secState.streamText}
                </p>
              )}
            </section>
          )}

          {!secState.isLoading && resData && !resData.on_topic && (
            <section className="paper-plate p-5">
              <p className="font-handwriting text-2xl text-[#262220]">
                {resData.off_topic_message}
              </p>
            </section>
          )}

          {!secState.isLoading && resData && resData.on_topic && (
            <article className="paper-plate p-5 sm:p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dcd0bc] pb-4">
                <div>
                  <span className="text-xs text-[#696057] block">Question</span>
                  <h2 className="font-fraunces text-lg sm:text-xl font-bold text-[#262220]">
                    {secState.lastQuestion}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      triggerDsaAnswer(activeSection, secState.lastQuestion, 'simpler')
                    }
                    className={`tactile-btn px-3 py-1.5 rounded-lg text-xs font-medium border ${
                      secState.depthMode === 'simpler'
                        ? 'bg-[#262220] text-[#faf5eb] border-[#262220]'
                        : 'bg-[#faf5eb] hover:bg-[#e8decb] text-[#262220] border-[#cfc3ae]'
                    }`}
                  >
                    Explain simpler
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      triggerDsaAnswer(activeSection, secState.lastQuestion, 'deeper')
                    }
                    className={`tactile-btn px-3 py-1.5 rounded-lg text-xs font-medium border ${
                      secState.depthMode === 'deeper'
                        ? 'bg-[#262220] text-[#faf5eb] border-[#262220]'
                        : 'bg-[#faf5eb] hover:bg-[#e8decb] text-[#262220] border-[#cfc3ae]'
                    }`}
                  >
                    Explain deeper
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleToggleBookmark(activeSection, secState.lastQuestion, resData)
                    }
                    className="tactile-btn px-3 py-1.5 rounded-lg text-xs font-medium bg-[#faf5eb] hover:bg-[#e8decb] border border-[#cfc3ae] text-[#262220] inline-flex items-center gap-1.5"
                  >
                    {isBookmarked ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5 text-[#d94e3f]" />
                        <span>Bookmarked</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3.5 h-3.5 text-[#d94e3f]" />
                        <span>Bookmark</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {resData.is_comparison && resData.comparison?.rows?.length > 0 && (
                <section className="space-y-2">
                  <h3 className="font-fraunces text-base font-semibold text-[#262220]">
                    Side-by-Side Comparison
                  </h3>
                  <div className="overflow-x-auto rounded-lg border border-[#d6cbb7]">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-[#262220] text-[#faf5eb]">
                          <th className="py-2.5 px-3.5 font-semibold">Aspect</th>
                          <th className="py-2.5 px-3.5 font-semibold">
                            {resData.comparison.left_title}
                          </th>
                          <th className="py-2.5 px-3.5 font-semibold">
                            {resData.comparison.right_title}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e3d9c6] bg-[#faf5eb]">
                        {resData.comparison.rows.map((r, i) => (
                          <tr key={i}>
                            <td className="py-2.5 px-3.5 font-semibold text-[#262220]">
                              {r.aspect}
                            </td>
                            <td className="py-2.5 px-3.5 text-[#3b3531]">{r.left_value}</td>
                            <td className="py-2.5 px-3.5 text-[#3b3531]">{r.right_value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              <section className="bg-[#faf5eb] rounded-lg border-l-4 border-[#d94e3f] p-4">
                <h3 className="text-xs font-semibold text-[#d94e3f] mb-1">
                  1. Short answer
                </h3>
                <p className="text-sm sm:text-base text-[#262220] font-medium leading-relaxed">
                  {resData.short_answer}
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-fraunces text-base font-semibold text-[#262220]">
                  2. Step-by-step explanation
                </h3>
                <ol className="space-y-2 text-sm text-[#3b3531]">
                  {(resData.step_by_step || []).map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 bg-[#faf5eb] p-3 rounded-lg border border-[#dfd5c3]"
                    >
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-sm bg-[#262220] text-[#faf5eb] shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </section>

              <section className="space-y-2.5">
                <h3 className="font-fraunces text-base font-semibold text-[#262220]">
                  3. Worked example & trace table
                </h3>
                <p className="text-xs sm:text-sm text-[#4d463f]">
                  {resData.worked_example?.description}
                </p>
                {resData.worked_example?.trace_headers?.length > 0 && (
                  <div className="overflow-x-auto rounded-lg border border-[#d6cbb7]">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#ebe1ce] text-[#262220] border-b border-[#d6cbb7]">
                          {resData.worked_example.trace_headers.map((h, i) => (
                            <th key={i} className="py-2 px-3 font-semibold">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e3d9c6] bg-[#faf5eb]">
                        {(resData.worked_example.trace_rows || []).map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="py-2 px-3 font-mono text-[#262220]">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-fraunces text-base font-semibold text-[#262220]">
                    4. Implementation
                  </h3>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex rounded-lg bg-[#ebe1ce] p-1 border border-[#d6cbb7] text-xs font-medium">
                      {[
                        { id: 'python', label: 'Python' },
                        { id: 'cpp', label: 'C++' },
                        { id: 'java', label: 'Java' }
                      ].map((lang) => (
                        <button
                          key={lang.id}
                          type="button"
                          onClick={() => setCodeLang(lang.id)}
                          className={`px-2.5 py-1 rounded-md transition-colors ${
                            codeLang === lang.id
                              ? 'bg-[#262220] text-[#faf5eb]'
                              : 'text-[#4d463f] hover:text-[#262220]'
                          }`}
                        >
                          {lang.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleCopyCode(resData.code?.[codeLang] || '', `${activeSection.id}-${codeLang}`)
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#faf5eb] hover:bg-[#e8decb] border border-[#cfc3ae] text-xs font-medium text-[#262220] inline-flex items-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5 text-[#d94e3f]" />
                      <span>
                        {copiedKey === `${activeSection.id}-${codeLang}` ? 'Copied' : 'Copy'}
                      </span>
                    </button>
                  </div>
                </div>

                <pre className="bg-[#262220] text-[#faf5eb] rounded-lg p-4 text-xs font-mono overflow-x-auto leading-relaxed">
                  <code>{resData.code?.[codeLang] || ''}</code>
                </pre>
              </section>

              <section className="space-y-2.5">
                <h3 className="font-fraunces text-base font-semibold text-[#262220]">
                  5. Time & space complexity
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-[#faf5eb] rounded-lg border border-[#dfd5c3] p-3.5">
                    <div className="text-xs text-[#696057]">Time Complexity</div>
                    <div className="font-mono text-base font-bold text-[#d94e3f] mt-0.5">
                      {resData.complexity?.time}
                    </div>
                    <p className="text-xs text-[#3b3531] mt-1">
                      {resData.complexity?.time_reason}
                    </p>
                  </div>

                  <div className="bg-[#faf5eb] rounded-lg border border-[#dfd5c3] p-3.5">
                    <div className="text-xs text-[#696057]">Space Complexity</div>
                    <div className="font-mono text-base font-bold text-[#262220] mt-0.5">
                      {resData.complexity?.space}
                    </div>
                    <p className="text-xs text-[#3b3531] mt-1">
                      {resData.complexity?.space_reason}
                    </p>
                  </div>
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="font-fraunces text-base font-semibold text-[#262220]">
                  6. Common mistakes
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#3b3531]">
                  {(resData.common_mistakes || []).map((mistake, idx) => (
                    <li
                      key={idx}
                      className="bg-[#faf5eb] border border-[#dfd5c3] rounded-lg px-3.5 py-2.5 flex items-start gap-2.5"
                    >
                      <span className="text-[#d94e3f] font-bold">•</span>
                      <span>{mistake}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {resData.related_topics?.length > 0 && (
                <section className="space-y-2">
                  <h3 className="font-fraunces text-base font-semibold text-[#262220]">
                    7. Related topics
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {resData.related_topics.map((relId) => {
                      const relSec = sections.find((s) => s.id === relId);
                      if (!relSec) return null;
                      return (
                        <button
                          key={relId}
                          type="button"
                          onClick={() => {
                            setActiveSectionId(relSec.id);
                            setShowDryRunPanel(false);
                            setDryRunResult(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#faf5eb] hover:bg-[#e8decb] border border-[#cfc3ae] text-xs font-medium text-[#262220] inline-flex items-center gap-1.5"
                        >
                          <span>{relSec.title}</span>
                          <ArrowRight className="w-3 h-3 text-[#d94e3f]" />
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {resData.follow_up_questions?.length > 0 && (
                <section className="space-y-2 pt-2 border-t border-[#dcd0bc]">
                  <h3 className="font-fraunces text-base font-semibold text-[#262220]">
                    8. Follow-up questions
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {resData.follow_up_questions.slice(0, 3).map((fq, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => triggerDsaAnswer(activeSection, fq, 'standard')}
                        className="px-3.5 py-2 rounded-lg bg-[#faf5eb] hover:bg-[#e8decb] border border-[#cfc3ae] text-xs text-left text-[#262220] transition-colors"
                      >
                        {fq}
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </article>
          )}
        </main>
      </div>
    );
  }

  return (
    <div
      style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
      className="min-h-screen bg-[#faf5eb] text-[#262220] flex flex-col selection:bg-[#d94e3f]/20 selection:text-[#262220]"
    >
      {depthStyleTag}

      <header className="bg-[#faf5eb]/95 backdrop-blur-xs border-b border-[#d8ccb8] shadow-[0_2px_10px_rgba(38,34,32,0.06)] sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                setShowSettingsMenu(false);
                setActiveSectionId(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#d94e3f] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to sections</span>
            </button>
            <h1 className="font-fraunces text-xl sm:text-2xl font-bold tracking-tight text-[#262220]">
              Binary Search — Teach, Don’t Tell
            </h1>
            <p className="text-xs sm:text-sm text-[#696057]">
              Sorted lockers: <span className="font-mono text-[#262220]">[3, 8, 12, 17, 23, 31, 38, 42, 56]</span> · Target: <strong className="font-mono text-[#d94e3f]">31</strong>
            </p>
          </div>

          {renderHeaderControls()}
        </div>

        {fallbackMode && (
          <div className="bg-[#262220] text-[#faf5eb] border-t border-[#3b3531]">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#d94e3f] shrink-0" />
                <span>
                  <strong className="font-semibold text-[#faf5eb]">Fallback mode:</strong>{' '}
                  The AI provider is unavailable or no server API key is configured. Using basic rule-based replies grounded in the Binary Search Concept Card.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowSettingsMenu(true)}
                className="text-[#f4b961] hover:underline font-medium shrink-0"
              >
                Configure key
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="view-enter flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        <SchoolLocker3DStage
          revealedTrace={summaryData?.referenceTrace || null}
          status={status}
          replayStep={replayStep}
          setReplayStep={setReplayStep}
          selectedIndex={selectedIndex}
          setSelectedIndex={setSelectedIndex}
          reducedMotion={reducedMotion}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 paper-plate p-5 space-y-5">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-fraunces text-lg font-semibold text-[#262220]">
                  Five Things to Cover
                </h2>
                {status === 'completed' ? (
                  <span className="text-xs font-medium text-[#d94e3f]">
                    {finalTickCount} of 5 demonstrated
                  </span>
                ) : (
                  <span className="text-xs text-[#696057]">
                    Scored in final summary
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#696057] mt-1">
                {status === 'completed'
                  ? 'Final checkpoint assessment based on your submitted responses:'
                  : 'Include all five details in your explanation. Ticks appear in the final summary.'}
              </p>
            </div>

            <ul className="space-y-2.5">
              {CHECKPOINT_ITEMS.map((item, idx) => {
                const isTicked = status === 'completed' && Boolean(finalCheckpoints[idx]);
                return (
                  <li
                    key={idx}
                    className={`flex items-start gap-3 p-3 rounded-lg border transition-all duration-300 ${
                      isTicked
                        ? 'bg-[#faf5eb] border-[#d94e3f]/50 shadow-2xs'
                        : 'bg-[#f7f1e5]/70 border-[#ded3bf]'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 transition-colors duration-300 ${
                        isTicked
                          ? 'bg-[#d94e3f] text-white'
                          : 'border border-[#b8ad99] bg-[#faf5eb] text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                    </span>
                    <div className="text-xs sm:text-sm leading-snug">
                      <span
                        className={`font-semibold block transition-colors ${
                          isTicked ? 'text-[#262220]' : 'text-[#3b3531]'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span className="text-[#696057] text-xs">{item.detail}</span>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="pt-2 border-t border-[#dcd0bc]">
              <button
                type="button"
                onClick={() => setShowConceptNotes((prev) => !prev)}
                className="w-full flex items-center justify-between text-left text-xs sm:text-sm font-medium text-[#262220] hover:text-[#d94e3f] transition-colors py-1"
              >
                <span className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#d94e3f]" />
                  <span>Binary Search Concept Card Notes</span>
                </span>
                <span className="text-xs text-[#696057]">
                  {showConceptNotes ? 'Hide' : 'Show'}
                </span>
              </button>

              {showConceptNotes && (
                <div className="mt-3 p-3.5 rounded-lg bg-[#faf5eb] border border-[#dcd0bc] text-xs text-[#4d463f] space-y-2 leading-relaxed">
                  <p className="font-mono text-[#262220] font-semibold">
                    mid = floor((low + high) / 2)
                  </p>
                  <p>• Initialise low to index 0 and high to the last index.</p>
                  <p>• If array[mid] == target, the element has been found.</p>
                  <p>• If array[mid] &lt; target, search the right half: low = mid + 1.</p>
                  <p>• If array[mid] &gt; target, search the left half: high = mid - 1.</p>
                  <p>• Repeat while low &lt;= high. Time: O(log n), Auxiliary space: O(1).</p>
                </div>
              )}
            </div>
          </section>

          <section className="lg:col-span-7 space-y-5">
            <div className="paper-plate overflow-hidden">
              <div className="px-5 py-3.5 bg-[#ebe1ce] border-b border-[#d6cbb7] flex items-center justify-between gap-3">
                <h2 className="font-fraunces text-lg font-semibold text-[#262220]">
                  Your Attempt & Tutor Margin Notes
                </h2>

                {status === 'active' ? (
                  <button
                    type="button"
                    onClick={handleShowSolution}
                    disabled={isEvaluating}
                    className="tactile-btn px-3 py-1.5 rounded-lg text-xs font-medium text-[#262220] bg-[#faf5eb] hover:bg-[#e5dbc7] border border-[#cfc3ae] flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#d94e3f]" />
                    <span>Show Solution</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStartNewRun}
                    className="tactile-btn px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#d94e3f] hover:bg-[#c23f31] text-white flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Start New Run</span>
                  </button>
                )}
              </div>

              <div className="p-5 space-y-5 max-h-[380px] overflow-y-auto bg-[#faf5eb]">
                {messages.map((msg) => {
                  const isLearner = msg.sender === 'learner';

                  if (isLearner) {
                    return (
                      <div key={msg.id} className="pl-6 sm:pl-12">
                        <div className="text-xs text-[#696057] mb-1 text-right">
                          You — {msg.noteLabel}
                        </div>
                        <div className="bg-[#f2eadb] border border-[#d6cbb7] rounded-xl px-4 py-3 text-sm text-[#262220] leading-relaxed whitespace-pre-wrap">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className="border-l-2 border-[#d94e3f] pl-4 py-0.5 pr-4"
                    >
                      <div className="text-xs font-medium text-[#d94e3f] mb-0.5">
                        Tutor margin note — {msg.noteLabel}
                      </div>
                      <p className="font-handwriting text-2xl sm:text-[26px] leading-[1.25] text-[#262220] whitespace-pre-line">
                        {msg.text}
                      </p>
                    </div>
                  );
                })}

                {isEvaluating && (
                  <div className="border-l-2 border-[#d94e3f]/50 pl-4 py-1">
                    <p className="font-handwriting text-2xl text-[#696057] animate-pulse">
                      Evaluating your reasoning...
                    </p>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>

              {status === 'active' && (
                <div className="px-5 py-2.5 bg-[#f2eadb] border-t border-[#dfd5c3] flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[#696057]">Insert starter:</span>
                  {GUIDED_SNIPPETS.map((item, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setInputValue((prev) =>
                          prev ? `${prev.trim()} ${item.snippet}` : item.snippet
                        );
                        inputRef.current?.focus();
                      }}
                      className="text-xs px-2.5 py-1 rounded-md bg-[#faf5eb] hover:bg-[#e8decb] border border-[#d6cbb7] text-[#262220] transition-colors"
                    >
                      + {item.label}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={handleSubmitAttempt}
                className="p-4 bg-[#f2eadb] border-t border-[#d6cbb7]"
              >
                {status === 'active' ? (
                  <div className="space-y-3">
                    <textarea
                      ref={inputRef}
                      rows={3}
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      disabled={isEvaluating}
                      placeholder="Write your step-by-step explanation here (even an empty submission counts as a turn)..."
                      className="w-full rounded-lg bg-[#faf5eb] border border-[#cfc3ae] px-3.5 py-2.5 text-sm text-[#262220] placeholder:text-[#8c8276] focus:outline-none focus:border-[#d94e3f] resize-y"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSubmitAttempt();
                        }
                      }}
                    />
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs text-[#696057]">
                        Turn {turn + 1} of 3 · Press Enter to submit
                      </span>
                      <button
                        type="submit"
                        disabled={isEvaluating}
                        className="tactile-btn px-5 py-2 rounded-lg bg-[#d94e3f] hover:bg-[#c23f31] text-white font-semibold text-sm flex items-center gap-2 disabled:opacity-50"
                      >
                        <span>Submit Attempt</span>
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-[#faf5eb] px-4 py-3 rounded-lg border border-[#d6cbb7]">
                    <span className="text-xs sm:text-sm text-[#4d463f]">
                      Run complete ({turn} of 3 turns used).
                    </span>
                    <button
                      type="button"
                      onClick={handleStartNewRun}
                      className="tactile-btn px-4 py-2 rounded-lg bg-[#d94e3f] hover:bg-[#c23f31] text-white font-semibold text-xs sm:text-sm flex items-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Start New Run</span>
                    </button>
                  </div>
                )}
              </form>
            </div>

            {status === 'completed' && summaryData && (
              <div className="paper-plate p-5 space-y-4">
                <div className="border-b border-[#dcd0bc] pb-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs text-[#696057] block">
                      Understanding summary
                    </span>
                    <h3 className="font-fraunces text-xl font-bold text-[#d94e3f]">
                      {summaryData.understandingLabel}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={handleStartNewRun}
                    className="tactile-btn px-4 py-2 rounded-lg bg-[#d94e3f] hover:bg-[#c23f31] text-white font-semibold text-xs sm:text-sm flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Start New Run</span>
                  </button>
                </div>

                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="bg-[#faf5eb] rounded-lg p-3.5 border border-[#dfd5c3]">
                    <h4 className="font-semibold text-[#262220] mb-1">
                      Why this label was assigned
                    </h4>
                    <p className="text-[#4d463f] leading-relaxed">{summaryData.reason}</p>
                  </div>

                  <div className="bg-[#faf5eb] rounded-lg p-3.5 border border-[#dfd5c3]">
                    <h4 className="font-semibold text-[#262220] mb-1 flex items-center gap-1.5">
                      <ArrowRight className="w-4 h-4 text-[#d94e3f]" />
                      <span>Recommended next step</span>
                    </h4>
                    <p className="text-[#4d463f] leading-relaxed">
                      {summaryData.nextStepRecommendation}
                    </p>
                  </div>
                </div>

                {Array.isArray(summaryData.referenceTrace) && (
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                      <h4 className="text-xs font-semibold text-[#262220]">
                        Worked Locker Trace (click any row to highlight in 3D)
                      </h4>
                      <span className="text-[11px] text-[#696057]">
                        {summaryData.referenceSummary}
                      </span>
                    </div>
                    <div className="overflow-x-auto rounded-lg border border-[#d6cbb7]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#ebe1ce] text-[#262220] border-b border-[#d6cbb7] font-semibold">
                            <th className="py-2 px-3">Iteration</th>
                            <th className="py-2 px-3">Low</th>
                            <th className="py-2 px-3">High</th>
                            <th className="py-2 px-3">Mid</th>
                            <th className="py-2 px-3">Array[Mid]</th>
                            <th className="py-2 px-3">Decision</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e3d9c6] bg-[#faf5eb]">
                          {summaryData.referenceTrace.map((row, idx) => (
                            <tr
                              key={row.iteration}
                              onClick={() => setReplayStep(idx)}
                              className={`cursor-pointer transition-colors ${
                                replayStep === idx
                                  ? 'bg-[#d94e3f]/12 font-semibold text-[#262220]'
                                  : 'text-[#4d463f] hover:bg-[#f2eadb]'
                              }`}
                            >
                              <td className="py-2 px-3 font-mono">{row.iteration}</td>
                              <td className="py-2 px-3 font-mono">{row.low}</td>
                              <td className="py-2 px-3 font-mono">{row.high}</td>
                              <td className="py-2 px-3 font-mono text-[#d94e3f] font-bold">
                                #{row.mid}
                              </td>
                              <td className="py-2 px-3 font-mono font-bold">{row.arrayMid}</td>
                              <td className="py-2 px-3">{row.decision}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
