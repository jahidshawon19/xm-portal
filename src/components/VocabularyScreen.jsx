import { useMemo, useState } from 'react'
import './VocabularyScreen.css'

const CATEGORIES = [
  { key: 'all',      label: 'All',           labelBn: 'সব',              icon: '📚', color: '#4f46e5' },
  { key: 'synonym',  label: 'Synonym',       labelBn: 'সমার্থক',         icon: '≈',  color: '#1d4ed8' },
  { key: 'antonym',  label: 'Antonym',       labelBn: 'বিপরীত',          icon: '↔',  color: '#b91c1c' },
  { key: 'meaning',  label: 'Meaning',       labelBn: 'অর্থ',             icon: '💬', color: '#6d28d9' },
  { key: 'idiom',    label: 'Idiom/Phrase',  labelBn: 'ইডিয়ম',            icon: '🗣', color: '#b45309' },
  { key: 'spelling', label: 'Spelling',      labelBn: 'বানান',            icon: '✏️', color: '#065f46' },
]

const VOCAB_PATTERNS = [
  'synonym', 'antonym', 'meaning of', 'nearest in meaning',
  'opposite meaning', 'closest in meaning', 'similar in meaning',
  'similar meaning', 'the meaning', 'correct meaning', 'means:',
  'idiom', 'phrase', 'proverb', 'right word', 'appropriate word',
  'spelling', 'spelled', 'spelt', 'misspelt', 'correctly spelt',
  'correct spelling', 'word for', 'word meaning',
]

function isVocab(q) {
  const t = q.question.toLowerCase()
  if (VOCAB_PATTERNS.some(p => t.includes(p))) return true
  // catch 'X means' patterns like "'scuttle' means"
  if (/'[a-z -]+'.*means/.test(t) || /means.*'[a-z -]+'/.test(t)) return true
  return false
}

function subCat(q) {
  const t = q.question.toLowerCase()
  if (/synonym|nearest in meaning|closest in meaning|similar.*meaning/.test(t)) return 'synonym'
  if (/antonym|opposite.*meaning|opposite of/.test(t)) return 'antonym'
  if (/idiom|phrase|proverb/.test(t)) return 'idiom'
  if (/spelling|spelled|spelt|misspelt|correctly spelt|correct spelling/.test(t)) return 'spelling'
  return 'meaning'
}

function extractKeyWord(question) {
  // Pull out the word in single quotes e.g. 'Jovial', "White Elephant"
  const m = question.match(/'([^']+)'/)
  return m ? m[1] : null
}

function getBcsNum(exam) {
  const m = exam.match(/^(\d+)/)
  return m ? parseInt(m[1], 10) : 0
}

function buildVocabData(topics) {
  const eng = topics.find(t => t.subject_key === 'ENGLISH-LANGUAGE')
  if (!eng) return []
  return eng.questions
    .filter(isVocab)
    .map(q => ({ ...q, tag: subCat(q), bcsNum: getBcsNum(q.exam), keyWord: extractKeyWord(q.question) }))
    .sort((a, b) => a.bcsNum - b.bcsNum)
}

/* ── Single question card ── */
function VocabCard({ q, index }) {
  const [open, setOpen] = useState(false)
  const cat = CATEGORIES.find(c => c.key === q.tag) || CATEGORIES[1]
  const isSpelling = q.tag === 'spelling'

  return (
    <div className={`vc-card ${open ? 'vc-card--open' : ''}`} style={{ '--cat': cat.color }}>
      <button className="vc-card-header" onClick={() => setOpen(v => !v)} aria-expanded={open}>
        <div className="vc-card-top">
          <span className="vc-exam-badge">{q.exam}</span>
          <span className="vc-cat-tag">{cat.icon} {cat.label}</span>
          {q.keyWord && (
            <span className="vc-keyword" style={{ color: cat.color }}>"{q.keyWord}"</span>
          )}
        </div>
        <p className="vc-qtext">{q.question}</p>
        <div className="vc-card-foot">
          <span className="vc-idx">#{index + 1}</span>
          <span className="vc-chev">{open ? '▲' : '▼'}</span>
        </div>
      </button>

      {open && (
        <div className="vc-card-body">
          <div className={`vc-options ${isSpelling ? 'vc-options--spell' : ''}`}>
            {Object.entries(q.options).map(([key, val]) => {
              const correct = key === q.correct_answer
              return (
                <div key={key} className={`vc-opt ${correct ? 'vc-opt--correct' : ''}`}>
                  <span className="vc-opt-key">{key}</span>
                  <span className="vc-opt-val">{val}</span>
                  {correct && <span className="vc-check">✓</span>}
                </div>
              )
            })}
          </div>
          {q.explanation && (
            <div className="vc-expl">
              <span className="vc-expl-label">Explanation</span>
              <p>{q.explanation}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function VocabularyScreen({ data, onBack }) {
  const [activeTab, setActiveTab] = useState('all')
  const [search, setSearch]       = useState('')

  const allQuestions = useMemo(() => buildVocabData(data.topics), [data])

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
        Object.values(q.options).some(v => v.toLowerCase().includes(s)) ||
        (q.keyWord && q.keyWord.toLowerCase().includes(s))
      )
    }
    return qs
  }, [allQuestions, activeTab, search])

  return (
    <div className="vocab-page">

      {/* ── Hero ── */}
      <div className="vocab-hero">
        <button className="vocab-back" onClick={onBack}>← ফিরুন</button>
        <div className="vocab-hero-inner">
          <div className="vocab-hero-icon">📖</div>
          <div>
            <h1 className="vocab-hero-title">English Vocabulary</h1>
            <p className="vocab-hero-sub">১০ম – ৫০তম বিসিএস · Synonym · Antonym · Idiom · Spelling</p>
          </div>
        </div>
        <div className="vocab-stats">
          {[
            { num: counts.all,      label: 'Total' },
            { num: counts.synonym,  label: 'Synonym' },
            { num: counts.antonym,  label: 'Antonym' },
            { num: counts.idiom,    label: 'Idiom' },
            { num: counts.meaning,  label: 'Meaning' },
            { num: counts.spelling, label: 'Spelling' },
          ].map(s => (
            <div key={s.label} className="vocab-stat">
              <span className="vocab-stat-num">{s.num}</span>
              <span className="vocab-stat-label">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="vocab-tabs-scroll">
        <div className="vocab-tabs" role="tablist">
          {CATEGORIES.map(cat => (
            <button
              key={cat.key}
              role="tab"
              aria-selected={activeTab === cat.key}
              className={`vocab-tab ${activeTab === cat.key ? 'vocab-tab--active' : ''}`}
              style={{ '--tc': cat.color }}
              onClick={() => setActiveTab(cat.key)}
            >
              <span className="vocab-tab-icon">{cat.icon}</span>
              <span className="vocab-tab-label">{cat.label}</span>
              <span className="vocab-tab-label-bn">{cat.labelBn}</span>
              <span className="vocab-tab-count">{counts[cat.key] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Toolbar ── */}
      <div className="vocab-toolbar">
        <div className="vocab-search-wrap">
          <span className="vocab-search-icon">🔍</span>
          <input
            type="search"
            className="vocab-search"
            placeholder="Search word, meaning, or question..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            aria-label="Search vocabulary"
          />
          {search && (
            <button className="vocab-search-clear" onClick={() => setSearch('')} aria-label="clear">✕</button>
          )}
        </div>
        <span className="vocab-count-label">{filtered.length} questions</span>
      </div>

      {/* ── List ── */}
      {filtered.length === 0 ? (
        <div className="vocab-empty">
          <span>🔎</span>
          <p>No questions found for "<strong>{search}</strong>"</p>
        </div>
      ) : (
        <div className="vocab-list">
          {filtered.map((q, i) => (
            <VocabCard key={`${q.exam_slug}-${q.question_no}-${i}`} q={q} index={i} />
          ))}
        </div>
      )}
    </div>
  )
}
