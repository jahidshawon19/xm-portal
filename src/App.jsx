import { useState, useEffect, useCallback } from 'react'
import HomePage from './components/HomePage.jsx'
import ExamConfig from './components/ExamConfig.jsx'
import QuizScreen from './components/QuizScreen.jsx'
import ResultScreen from './components/ResultScreen.jsx'
import RepeatedQuestions from './components/RepeatedQuestions.jsx'
import ConstitutionScreen from './components/ConstitutionScreen.jsx'
import VocabularyScreen from './components/VocabularyScreen.jsx'
import VideoClassesScreen from './components/VideoClassesScreen.jsx'
import './App.css'

export default function App() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [screen, setScreen] = useState('home')
  const [examMode, setExamMode] = useState(null) // 'mini' | 'mock' | 'full' | 'flashcards'
  const [selectedTopic, setSelectedTopic] = useState(null)
  const [examConfig, setExamConfig] = useState(null)
  const [quizQuestions, setQuizQuestions] = useState([])
  const [results, setResults] = useState(null)

  const loadData = useCallback(() => {
    setLoading(true)
    setError(null)
    Promise.all([
      fetch('/data/all_bcs_by_topic.json').then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() }),
      fetch('/data/501_sentence_completion.json').then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() }),
      fetch('/data/gre_sentence_completion.json').then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() }),
      fetch('/data/mcq_data-v2.json').then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() }),
      fetch('/data/sat_sentence_completion_mcq.json').then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() }),
    ])
      .then(([bcs, raw501, rawGRE, rawMajortest, rawSATSC]) => {
        const topic501 = transform501(raw501)
        const topicGRE = transformGRE(rawGRE)
        const topicMajortest = transformMajortest(rawMajortest)
        const topicSATSC = transformSATSC(rawSATSC)
        const extras = [topic501, topicGRE, topicMajortest, topicSATSC]
        const merged = {
          ...bcs,
          topics: [...bcs.topics, ...extras],
          total_questions: bcs.total_questions + extras.reduce((s, t) => s + t.total_questions, 0),
          total_topics: bcs.total_topics + extras.length,
        }
        setData(merged)
        setLoading(false)
      })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [])

  function transformGRE(raw) {
    const questions = raw.map(q => ({
      exam: `Test ${q.test}`,
      exam_slug: `test-${q.test}`,
      question_no: q.question_number,
      question: q.question,
      options: q.options,
      correct_answer: q.correct_answer,
      explanation: q.explanation || '',
    }))
    return {
      subject_key: 'GRE-SENTENCE-COMPLETION',
      subject: 'GRE Sentence Completion',
      total_questions: questions.length,
      questions,
      questionBatchSize: 30,
    }
  }

  function transform501(raw) {
    const questions = raw.map(q => ({
      exam: `Chapter ${q.chapter}`,
      exam_slug: `chapter-${q.chapter}`,
      question_no: q.question_number,
      question: q.question,
      options: q.options,
      correct_answer: q.correct_answer,
      explanation: q.explanation,
    }))
    return {
      subject_key: '501-SENTENCE-COMPLETION',
      subject: '501 Sentence Completion',
      total_questions: questions.length,
      questions,
      batchSizeOverrides: { mini: 5, mock: 20 },
    }
  }

  function transformMajortest(raw) {
    const questions = raw.tests.flatMap(test =>
      test.questions.map(q => ({
        exam: test.test_title,
        exam_slug: test.test_id,
        question_no: q.id,
        question: q.question,
        options: q.options,
        correct_answer: q.correct_answer,
        explanation: '',
      }))
    )
    return {
      subject_key: 'MAJORTEST-IBA',
      subject: 'Majortest Sentence Completion for IBA',
      total_questions: questions.length,
      questions,
      batchSizeOverrides: { mini: 5, mock: 20 },
    }
  }

  function transformSATSC(raw) {
    const questions = raw.tests.flatMap(test =>
      test.questions.map(q => ({
        exam: test.test_title,
        exam_slug: test.test_id,
        question_no: q.id,
        question: q.question,
        options: q.options,
        correct_answer: q.correct_answer,
        explanation: q.explanation || '',
      }))
    )
    return {
      subject_key: 'SAT-SENTENCE-COMPLETION',
      subject: 'SAT Sentence Completion',
      total_questions: questions.length,
      questions,
      batchSizeOverrides: { mini: 5, mock: 20 },
    }
  }

  useEffect(() => { loadData() }, [loadData])

  const handleModeSelect = (mode) => {
    setExamMode(mode)
  }

  const handleTopicSelect = (topic) => {
    setSelectedTopic(topic)
    setScreen('config')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleStartExam = (config) => {
    const topicData = data.topics.find(t => t.subject_key === selectedTopic.subject_key)
    let questions

    if (config.selectedQuestions) {
      // Question-count batch mode: questions already selected
      questions = config.selectedQuestions.filter(q => q.correct_answer)
    } else {
      questions = topicData.questions.filter(q => q.correct_answer)
      // Filter to specific exam slugs (mini / mock) or use all (full)
      if (config.selectedExamSlugs?.length) {
        questions = questions.filter(q => config.selectedExamSlugs.includes(q.exam_slug))
      }
    }

    if (config.randomize) {
      for (let i = questions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [questions[i], questions[j]] = [questions[j], questions[i]]
      }
    }

    // Full mode allows limiting count; mini/mock use all from the batch
    if (config.count != null) {
      questions = questions.slice(0, config.count)
    }

    setExamConfig(config)
    setQuizQuestions(questions)
    setScreen('quiz')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleQuizComplete = (res) => {
    setResults(res)
    setScreen('results')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleRestart = () => {
    setScreen('home')
    setSelectedTopic(null)
    setExamConfig(null)
    setQuizQuestions([])
    setResults(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleVideoClasses = () => {
    setScreen('videos')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleFlashcards = () => {
    setScreen('flashcards')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleRepeatedQuestions = () => {
    setScreen('repeated')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleConstitution = () => {
    setScreen('constitution')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleVocabulary = () => {
    setScreen('vocabulary')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleWordsmart = () => {
    setScreen('wordsmart')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (loading) {
    return (
      <div className="app">
        <AppHeader
          data={null}
          onLogoClick={() => {}}
          onVideoClasses={() => {}}
          onFlashcards={() => {}}
          onRepeated={() => {}}
          onConstitution={() => {}}
          onVocabulary={() => {}}
          onWordsmart={() => {}}
          currentScreen="home"
        />
        <main className="app-main">
          <div className="loading-screen">
            <div className="loader" />
            <p className="loading-text">প্রশ্নব্যাংক লোড হচ্ছে...</p>
          </div>
        </main>
      </div>
    )
  }

  if (error) {
    return (
      <div className="app">
        <AppHeader
          data={null}
          onLogoClick={() => {}}
          onVideoClasses={() => {}}
          onFlashcards={() => {}}
          onRepeated={() => {}}
          onConstitution={() => {}}
          onVocabulary={() => {}}
          onWordsmart={() => {}}
          currentScreen="home"
        />
        <main className="app-main">
          <div className="error-screen">
            <h2>⚠️ লোড করা যায়নি</h2>
            <p>ডেটা লোড করতে সমস্যা হয়েছে: {error}</p>
            <button className="error-retry-btn" onClick={loadData}>আবার চেষ্টা করুন</button>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="app">
      <AppHeader
        data={data}
        onLogoClick={handleRestart}
        onVideoClasses={handleVideoClasses}
        onFlashcards={handleFlashcards}
        onRepeated={handleRepeatedQuestions}
        onConstitution={handleConstitution}
        onVocabulary={handleVocabulary}
        onWordsmart={handleWordsmart}
        currentScreen={screen}
      />
      <main className={`app-main${(screen === 'flashcards' || screen === 'wordsmart') ? ' app-main--fullscreen' : ''}`}>
        {screen === 'home' && (
          <HomePage
            data={data}
            examMode={examMode}
            onModeSelect={handleModeSelect}
            onTopicSelect={handleTopicSelect}
          />
        )}
        {screen === 'config' && (
          <ExamConfig
            examMode={examMode}
            topic={selectedTopic}
            topicData={data.topics.find(t => t.subject_key === selectedTopic.subject_key)}
            onStart={handleStartExam}
            onBack={() => setScreen('home')}
          />
        )}
        {screen === 'quiz' && (
          <QuizScreen
            questions={quizQuestions}
            config={examConfig}
            topic={selectedTopic}
            onComplete={handleQuizComplete}
            onExit={handleRestart}
          />
        )}
        {screen === 'results' && (
          <ResultScreen
            results={results}
            topic={selectedTopic}
            examMode={examMode}
            onRestart={handleRestart}
            onRetake={() => handleStartExam(examConfig)}
          />
        )}
        {screen === 'videos' && (
          <VideoClassesScreen onBack={handleRestart} />
        )}
        {screen === 'flashcards' && <FlashcardScreen />}
        {screen === 'wordsmart' && <WordsmartScreen />}
        {screen === 'repeated' && (
          <RepeatedQuestions data={data} onBack={handleRestart} />
        )}
        {screen === 'constitution' && (
          <ConstitutionScreen data={data} onBack={handleRestart} />
        )}
        {screen === 'vocabulary' && (
          <VocabularyScreen data={data} onBack={handleRestart} />
        )}
      </main>
      {!['flashcards', 'wordsmart', 'repeated', 'constitution', 'vocabulary', 'videos'].includes(screen) && <AppFooter />}
    </div>
  )
}

function WordsmartScreen() {
  return (
    <iframe
      src="/wordsmart.html"
      title="Word Smart Flash Card"
      style={{ width: '100%', flex: 1, border: 'none', display: 'block', minHeight: 0 }}
    />
  )
}

function FlashcardScreen() {
  return (
    <iframe
      src="/flashcards.html"
      title="GRE 333 Flash Card"
      style={{ width: '100%', flex: 1, border: 'none', display: 'block', minHeight: 0 }}
    />
  )
}

function AppFooter() {
  return (
    <footer className="app-footer">
      <p>
        Developed by{' '}
        <a
          href="https://jahidshawon.netlify.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="footer-link"
        >
          Jahid Hasan Shawon
        </a>
      </p>
    </footer>
  )
}

function AppHeader({
  data,
  onLogoClick,
  onVideoClasses,
  onFlashcards,
  onRepeated,
  onConstitution,
  onVocabulary,
  onWordsmart,
  currentScreen,
}) {
  const [menuOpen, setMenuOpen] = useState(false)

  const navItems = [
    {
      id: 'videos',
      label: ' Video Classes',
      icon: '🎬',
      onClick: onVideoClasses,
    },
    {
      id: 'vocabulary',
      label: ' Vocabulary',
      icon: '📖',
      onClick: onVocabulary,
    },
    {
      id: 'constitution',
      label: ' সংবিধান',
      icon: '⚖️',
      onClick: onConstitution,
    },
    {
      id: 'repeated',
      label: ' বারবার আসা প্রশ্ন',
      icon: '🔁',
      onClick: onRepeated,
    },
    {
      id: 'flashcards',
      label: ' GRE 333',
      icon: '🃏',
      onClick: onFlashcards,
    },
    {
      id: 'wordsmart',
      label: ' Wordsmart',
      icon: '📚',
      onClick: onWordsmart,
    },
  ]

  // Close the mobile menu whenever the active screen changes.
  useEffect(() => {
    setMenuOpen(false)
  }, [currentScreen])

  // Allow keyboard users to close the mobile menu with Escape.
  useEffect(() => {
    if (!menuOpen) return undefined

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [menuOpen])

  const handleNavigation = (callback) => {
    setMenuOpen(false)
    callback()
  }

  const renderNavItems = () =>
    navItems.map((item) => (
      <button
        key={item.id}
        type="button"
        className={`header-nav-btn${
          currentScreen === item.id ? ' header-nav-btn--active' : ''
        }`}
        onClick={() => handleNavigation(item.onClick)}
        aria-current={currentScreen === item.id ? 'page' : undefined}
      >
        <span aria-hidden="true">{item.icon}</span>
        <span className="header-nav-label">{item.label}</span>
      </button>
    ))

  const renderStats = () => (
    <div className="header-badges">
      <span className="header-badge">
        {data.total_questions.toLocaleString()} প্রশ্ন
      </span>
      <span className="header-badge">{data.total_exams} পরীক্ষা</span>
      <span className="header-badge">{data.total_topics} বিষয়</span>
    </div>
  )

  return (
    <header className="app-header">
      <div className="header-content">
        {/* Brand / Home button */}
        <button
          type="button"
          className="logo"
          onClick={onLogoClick}
          aria-label="বাকের ভাই - হোম"
        >
          <img src="/avatar.png" alt="" className="logo-avatar" />
          <span className="logo-text">বাকের ভাই</span>
        </button>

        {/* Desktop navigation */}
        <nav className="header-nav" aria-label="Main navigation">
          {renderNavItems()}
        </nav>

        {/* Statistics */}
        {data && renderStats()}

        {/* Mobile hamburger button */}
        <button
          type="button"
          className={`mobile-menu-toggle${menuOpen ? ' is-open' : ''}`}
          onClick={() => setMenuOpen((previous) => !previous)}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      {/* Mobile navigation dropdown */}
      <div
        id="mobile-navigation"
        className={`mobile-nav-panel${menuOpen ? ' is-open' : ''}`}
        aria-hidden={!menuOpen}
        inert={!menuOpen ? '' : undefined}
      >
        <nav className="mobile-nav-links" aria-label="Mobile navigation">
          {renderNavItems()}
        </nav>

        {data && renderStats()}
      </div>
    </header>
  )
}