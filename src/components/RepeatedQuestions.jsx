import { useMemo, useState } from 'react'
import './RepeatedQuestions.css'

const TOPIC_META = {
  'BANGLADESH-AFFAIRS':                            { color: '#1d4ed8', bg: '#eff6ff', icon: '🇧🇩' },
  'ENGLISH-LANGUAGE':                              { color: '#15803d', bg: '#f0fdf4', icon: '🔤' },
  'INTERNATIONAL-AFFAIRS':                         { color: '#9d174d', bg: '#fdf2f8', icon: '🌍' },
  'BANGLA-LITERATURE':                             { color: '#92400e', bg: '#fffbeb', icon: '📖' },
  'MATHEMATICAL-REASONING':                        { color: '#5b21b6', bg: '#f5f3ff', icon: '🔢' },
  'GENERAL-SCIENCE':                               { color: '#065f46', bg: '#ecfdf5', icon: '🔬' },
  'BANGLA-LANGUAGE':                               { color: '#92400e', bg: '#fefce8', icon: '✍️' },
  'ENGLISH-LITERATURE':                            { color: '#064e3b', bg: '#ecfdf5', icon: '📚' },
  'MENTAL-ABILITY':                                { color: '#701a75', bg: '#fdf4ff', icon: '🧠' },
  'COMPUTER-AND-INFORMATION-TECHNOLOGY':           { color: '#0c4a6e', bg: '#f0f9ff', icon: '💻' },
  'GEOGRAPHY-ENVIRONMENT-AND-DIGESTER-MANAGEMENT': { color: '#14532d', bg: '#f0fdf4', icon: '🌏' },
  'ETHICS-VALUES-GOOD-GOVERNANCE':                 { color: '#7c2d12', bg: '#fff7ed', icon: '⚖️' },
  'UNKNOWN':                                       { color: '#334155', bg: '#f1f5f9', icon: '❓' },
}

function getBcsNumber(examStr) {
  const m = examStr.match(/^(\d+)/)
  return m ? parseInt(m[1], 10) : null
}

function buildRepeatedData(topics) {
  const results = []
  for (const topic of topics) {
    const meta = TOPIC_META[topic.subject_key]
    if (!meta) continue

    const qMap = new Map()
    for (const q of topic.questions) {
      const n = getBcsNumber(q.exam)
      if (!n || n < 10 || n > 50) continue
      const key = q.question.trim().toLowerCase()
      if (!qMap.has(key)) qMap.set(key, [])
      qMap.get(key).push(q)
    }

    const repeated = []
    for (const [, group] of qMap) {
      if (group.length < 2) continue
      repeated.push({
        question: group[0].question,
        correct_answer: group[0].correct_answer,
        options: group[0].options,
        explanation: group[0].explanation || '',
        appearances: group
          .map(q => ({ exam: q.exam, exam_slug: q.exam_slug, question_no: q.question_no }))
          .sort((a, b) => (getBcsNumber(a.exam) || 0) - (getBcsNumber(b.exam) || 0)),
        count: group.length,
      })
    }

    if (repeated.length === 0) continue

    repeated.sort((a, b) => b.count - a.count)
    results.push({
      subject_key: topic.subject_key,
      subject: topic.subject,
      meta,
      repeated,
      totalRepeats: repeated.length,
    })
  }

  results.sort((a, b) => b.totalRepeats - a.totalRepeats)
  return results
}

function QuestionCard({ item, index }) {
  const [open, setOpen] = useState(false)

  return (
    <div className={`rq-question-card ${open ? 'rq-question-card--open' : ''}`}>
      <button
        className="rq-question-header"
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
      >
        <span className="rq-question-number">#{index + 1}</span>
        <span className="rq-count-badge" title={`${item.count} বার এসেছে`}>
          🔁 {item.count}×
        </span>
        <span className="rq-question-text">{item.question}</span>
        <span className="rq-chevron" aria-hidden="true">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="rq-question-body">
          <div className="rq-appearances">
            <span className="rq-appearances-label">পরীক্ষায় এসেছে:</span>
            <div className="rq-exam-tags">
              {item.appearances.map((a, i) => (
                <span key={i} className="rq-exam-tag">{a.exam}</span>
              ))}
            </div>
          </div>

          {item.options && Object.keys(item.options).length > 0 && (
            <div className="rq-options">
              {Object.entries(item.options).map(([key, val]) => (
                <div
                  key={key}
                  className={`rq-option ${key === item.correct_answer ? 'rq-option--correct' : ''}`}
                >
                  <span className="rq-option-key">{key}</span>
                  <span className="rq-option-val">{val}</span>
                  {key === item.correct_answer && <span className="rq-correct-mark">✓</span>}
                </div>
              ))}
            </div>
          )}

          {item.explanation && (
            <div className="rq-explanation">
              <span className="rq-explanation-label">ব্যাখ্যা:</span>
              <p>{item.explanation}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function SubjectSection({ subject, activeSubject, onSelect }) {
  const meta = subject.meta
  const isActive = activeSubject === subject.subject_key

  return (
    <div className={`rq-subject ${isActive ? 'rq-subject--active' : ''}`}>
      <button
        className="rq-subject-header"
        style={{ '--s-color': meta.color, '--s-bg': meta.bg }}
        onClick={() => onSelect(isActive ? null : subject.subject_key)}
        aria-expanded={isActive}
      >
        <span className="rq-subject-icon">{meta.icon}</span>
        <div className="rq-subject-info">
          <span className="rq-subject-name">{subject.subject}</span>
          <span className="rq-subject-sub">{subject.totalRepeats} টি প্রশ্ন বারবার এসেছে</span>
        </div>
        <span className="rq-subject-badge" style={{ background: meta.color }}>
          {subject.totalRepeats}
        </span>
        <span className="rq-subject-chevron" aria-hidden="true">{isActive ? '▲' : '▼'}</span>
      </button>

      {isActive && (
        <div className="rq-subject-body">
          {subject.repeated.map((item, i) => (
            <QuestionCard key={i} item={item} index={i} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function RepeatedQuestions({ data, onBack }) {
  const [activeSubject, setActiveSubject] = useState(null)
  const [search, setSearch] = useState('')

  const subjects = useMemo(() => buildRepeatedData(data.topics), [data])

  const totalGroups = subjects.reduce((s, sub) => s + sub.totalRepeats, 0)
  const totalOccurrences = subjects.reduce(
    (s, sub) => s + sub.repeated.reduce((ss, q) => ss + q.count, 0),
    0
  )

  const filtered = search.trim()
    ? subjects
        .map(sub => ({
          ...sub,
          repeated: sub.repeated.filter(q =>
            q.question.toLowerCase().includes(search.toLowerCase())
          ),
        }))
        .filter(sub => sub.repeated.length > 0)
        .map(sub => ({ ...sub, totalRepeats: sub.repeated.length }))
    : subjects

  return (
    <div className="rq-page">
      <div className="rq-top-bar">
        <button className="rq-back-btn" onClick={onBack} aria-label="হোমে ফিরুন">
          ← ফিরুন
        </button>
        <div className="rq-top-title">
          <h1>বারবার আসা প্রশ্ন</h1>
          <p className="rq-top-sub">১০ম – ৫০তম বিসিএস · সকল বিষয়</p>
        </div>
      </div>

      <div className="rq-stats-row">
        <div className="rq-stat-card">
          <span className="rq-stat-num">{totalGroups}</span>
          <span className="rq-stat-label">পুনরাবৃত্ত প্রশ্ন</span>
        </div>
        <div className="rq-stat-card">
          <span className="rq-stat-num">{totalOccurrences}</span>
          <span className="rq-stat-label">মোট উপস্থিতি</span>
        </div>
        <div className="rq-stat-card">
          <span className="rq-stat-num">{subjects.length}</span>
          <span className="rq-stat-label">বিষয়</span>
        </div>
      </div>

      <div className="rq-search-row">
        <span className="rq-search-icon">🔍</span>
        <input
          type="search"
          className="rq-search-input"
          placeholder="প্রশ্ন খুঁজুন..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          aria-label="প্রশ্ন খুঁজুন"
        />
        {search && (
          <button className="rq-search-clear" onClick={() => setSearch('')} aria-label="clear">✕</button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rq-empty">
          <span>🔎</span>
          <p>"{search}" — কোনো প্রশ্ন পাওয়া যায়নি।</p>
        </div>
      ) : (
        <div className="rq-subjects-list">
          {filtered.map(sub => (
            <SubjectSection
              key={sub.subject_key}
              subject={sub}
              activeSubject={activeSubject}
              onSelect={setActiveSubject}
            />
          ))}
        </div>
      )}
    </div>
  )
}
