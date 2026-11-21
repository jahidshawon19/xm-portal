import { useMemo, useState } from 'react'
import { cleanText } from '../utils/math.js'
import './ConstitutionScreen.css'

const CATEGORIES = [
  { key: 'all',       label: 'সব প্রশ্ন',          icon: '📋', color: '#4f46e5' },
  { key: 'general',   label: 'সাধারণ',              icon: '📜', color: '#1d4ed8' },
  { key: 'article',   label: 'অনুচ্ছেদ',            icon: '§',  color: '#065f46' },
  { key: 'amendment', label: 'সংশোধনী',             icon: '✏️', color: '#b45309' },
  { key: 'rights',    label: 'মৌলিক অধিকার',       icon: '⚖️', color: '#7c2d12' },
]

function tagQuestion(text) {
  if (text.includes('সংশোধন'))       return 'amendment'
  if (text.includes('অনুচ্ছেদ'))     return 'article'
  if (text.includes('মৌলিক অধিকার')) return 'rights'
  return 'general'
}

function getBcsNum(exam) {
  const m = exam.match(/^(\d+)/)
  return m ? parseInt(m[1], 10) : 0
}

function buildConstitutionData(topics) {
  const questions = []
  for (const topic of topics) {
    for (const q of topic.questions) {
      const t = q.question
      if (t.includes('সংবিধান') || t.includes('সাংবিধানিক')) {
        questions.push({
          ...q,
          subject: topic.subject,
          subject_key: topic.subject_key,
          tag: tagQuestion(t),
          bcsNum: getBcsNum(q.exam),
        })
      }
    }
  }
  questions.sort((a, b) => a.bcsNum - b.bcsNum)
  return questions
}

function QuestionCard({ q, index }) {
  const [open, setOpen] = useState(false)
  const cat = CATEGORIES.find(c => c.key === q.tag) || CATEGORIES[1]

  return (
    <div className={`cs-qcard ${open ? 'cs-qcard--open' : ''}`}>
      <button
        className="cs-qcard-header"
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
      >
        <div className="cs-qcard-meta">
          <span className="cs-exam-badge">{q.exam}</span>
          <span
            className="cs-cat-badge"
            style={{ '--cat-color': cat.color }}
          >
            {cat.icon} {cat.label}
          </span>
        </div>
        <p className="cs-qtext">{cleanText(q.question)}</p>
        <div className="cs-qcard-footer">
          <span className="cs-qnum">প্রশ্ন #{index + 1}</span>
          <span className="cs-chevron" aria-hidden="true">{open ? '▲' : '▼'}</span>
        </div>
      </button>

      {open && (
        <div className="cs-qcard-body">
          <div className="cs-options">
            {Object.entries(q.options).map(([key, val]) => {
              const isCorrect = key === q.correct_answer
              return (
                <div
                  key={key}
                  className={`cs-option ${isCorrect ? 'cs-option--correct' : ''}`}
                >
                  <span className="cs-opt-key">{key}</span>
                  <span className="cs-opt-val">{cleanText(val)}</span>
                  {isCorrect && <span className="cs-opt-check">✓ সঠিক</span>}
                </div>
              )
            })}
          </div>
          {q.explanation && (
            <div className="cs-explanation">
              <span className="cs-exp-label">ব্যাখ্যা</span>
              <p>{q.explanation}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function ConstitutionScreen({ data, onBack }) {
  const [activeTab, setActiveTab]   = useState('all')
  const [search, setSearch]         = useState('')
  const [openAll, setOpenAll]       = useState(false)

  const allQuestions = useMemo(() => buildConstitutionData(data.topics), [data])

  const counts = useMemo(() => {
    const c = { all: allQuestions.length }
    for (const cat of CATEGORIES.slice(1)) {
      c[cat.key] = allQuestions.filter(q => q.tag === cat.key).length
    }
    return c
  }, [allQuestions])

  const filtered = useMemo(() => {
    let qs = activeTab === 'all' ? allQuestions : allQuestions.filter(q => q.tag === activeTab)
    if (search.trim()) {
      const s = search.trim().toLowerCase()
      qs = qs.filter(q =>
        q.question.toLowerCase().includes(s) ||
        Object.values(q.options).some(v => v.toLowerCase().includes(s))
      )
    }
    return qs
  }, [allQuestions, activeTab, search])

  return (
    <div className="cs-page">

      {/* ── Hero banner ── */}
      <div className="cs-hero">
        <button className="cs-back-btn" onClick={onBack}>← ফিরুন</button>
        <div className="cs-hero-inner">
          <div className="cs-hero-icon">⚖️</div>
          <div>
            <h1 className="cs-hero-title">বাংলাদেশের সংবিধান</h1>
            <p className="cs-hero-sub">১০ম – ৫০তম বিসিএস · সকল সংবিধান-সম্পর্কিত প্রশ্ন</p>
          </div>
        </div>
        <div className="cs-hero-stats">
          <div className="cs-hstat">
            <span className="cs-hstat-num">{counts.all}</span>
            <span className="cs-hstat-label">মোট প্রশ্ন</span>
          </div>
          <div className="cs-hstat">
            <span className="cs-hstat-num">{counts.article}</span>
            <span className="cs-hstat-label">অনুচ্ছেদ</span>
          </div>
          <div className="cs-hstat">
            <span className="cs-hstat-num">{counts.amendment}</span>
            <span className="cs-hstat-label">সংশোধনী</span>
          </div>
          <div className="cs-hstat">
            <span className="cs-hstat-num">28</span>
            <span className="cs-hstat-label">পরীক্ষায়</span>
          </div>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="cs-tabs-wrap">
        <div className="cs-tabs" role="tablist">
          {CATEGORIES.map(cat => (
            <button
              key={cat.key}
              role="tab"
              aria-selected={activeTab === cat.key}
              className={`cs-tab ${activeTab === cat.key ? 'cs-tab--active' : ''}`}
              style={{ '--tab-color': cat.color }}
              onClick={() => setActiveTab(cat.key)}
            >
              <span className="cs-tab-icon">{cat.icon}</span>
              <span className="cs-tab-label">{cat.label}</span>
              <span className="cs-tab-count">{counts[cat.key] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Toolbar ── */}
      <div className="cs-toolbar">
        <div className="cs-search-wrap">
          <span className="cs-search-icon">🔍</span>
          <input
            type="search"
            className="cs-search"
            placeholder="প্রশ্ন বা অপশন খুঁজুন..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button className="cs-search-clear" onClick={() => setSearch('')}>✕</button>
          )}
        </div>
        <span className="cs-result-count">{filtered.length} টি প্রশ্ন</span>
      </div>

      {/* ── Question list ── */}
      {filtered.length === 0 ? (
        <div className="cs-empty">
          <span>🔎</span>
          <p>"{search}" — কোনো প্রশ্ন পাওয়া যায়নি।</p>
        </div>
      ) : (
        <div className="cs-list">
          {filtered.map((q, i) => (
            <QuestionCard key={`${q.exam_slug}-${q.question_no}-${i}`} q={q} index={i} />
          ))}
        </div>
      )}
    </div>
  )
}
