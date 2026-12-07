import { useState, useEffect, useMemo } from 'react'
import './VideoClassesScreen.css'

const COMPLETED_STORAGE_KEY = 'bakervai_completed_lessons_v1'

function extractYouTubeInfo(urlOrId) {
  if (!urlOrId) return { videoId: null, listId: null }
  try {
    if (urlOrId.startsWith('http')) {
      const u = new URL(urlOrId)
      const listId = u.searchParams.get('list')
      let videoId = u.searchParams.get('v')
      if (!videoId && u.hostname === 'youtu.be') {
        videoId = u.pathname.slice(1)
      }
      if (!videoId && u.pathname.startsWith('/embed/')) {
        videoId = u.pathname.split('/embed/')[1]
      }
      return { videoId, listId }
    }
  } catch {
    // Fallback when raw ID is passed
  }
  return { videoId: urlOrId, listId: null }
}

export default function VideoClassesScreen({ onBack }) {
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [selectedSubject, setSelectedSubject] = useState(null)
  const [activeVideoIndex, setActiveVideoIndex] = useState(0)
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('ALL')
  const [completedMap, setCompletedMap] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(COMPLETED_STORAGE_KEY) || '{}')
    } catch {
      return {}
    }
  })

  useEffect(() => {
    fetch('/data/video_classes.json')
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
      .then(list => {
        setSubjects(list)
        setLoading(false)
      })
      .catch(err => {
        setError(err.message)
        setLoading(false)
      })
  }, [])

  const toggleLessonComplete = (lessonKey) => {
    setCompletedMap(prev => {
      const next = { ...prev }
      if (next[lessonKey]) delete next[lessonKey]
      else next[lessonKey] = true
      try {
        localStorage.setItem(COMPLETED_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage quota errors
      }
      return next
    })
  }

  const categories = useMemo(() => {
    const set = new Set(subjects.map(s => s.category).filter(Boolean))
    return ['ALL', ...Array.from(set)]
  }, [subjects])

  const filteredSubjects = useMemo(() => {
    return subjects.filter(s => {
      const matchesCat = activeCategory === 'ALL' || s.category === activeCategory
      if (!matchesCat) return false
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        s.subject.toLowerCase().includes(q) ||
        (s.description && s.description.toLowerCase().includes(q)) ||
        (s.category && s.category.toLowerCase().includes(q))
      )
    })
  }, [subjects, activeCategory, search])

  const handleSelectSubject = (subj) => {
    setSelectedSubject(subj)
    setActiveVideoIndex(0)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleBackToSubjects = () => {
    setSelectedSubject(null)
    setActiveVideoIndex(0)
  }

  const videos = selectedSubject?.videos || []
  const currentVideo = videos[activeVideoIndex] || null

  const embedSrc = useMemo(() => {
    if (!selectedSubject) return null
    const playlistInfo = extractYouTubeInfo(selectedSubject.playlistUrl)

    if (currentVideo) {
      const vidInfo = extractYouTubeInfo(currentVideo.youtubeId)
      if (!vidInfo.videoId) return null
      const params = new URLSearchParams({
        autoplay: '1',
        rel: '0',
        modestbranding: '1',
      })
      if (playlistInfo.listId) params.set('list', playlistInfo.listId)
      return `https://www.youtube-nocookie.com/embed/${vidInfo.videoId}?${params.toString()}`
    }

    if (playlistInfo.listId) {
      return `https://www.youtube-nocookie.com/embed/videoseries?list=${playlistInfo.listId}&autoplay=1&rel=0&modestbranding=1`
    }

    if (playlistInfo.videoId) {
      return `https://www.youtube-nocookie.com/embed/${playlistInfo.videoId}?autoplay=1&rel=0&modestbranding=1`
    }

    return null
  }, [selectedSubject, currentVideo])

  if (loading) {
    return (
      <div className="vc-loading">
        <div className="loader" />
        <p>ভিডিও ক্লাস লোড হচ্ছে...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="vc-error">
        <h2>⚠️ ভিডিও ক্লাস লোড করা যায়নি</h2>
        <p>{error}</p>
        <button className="vc-btn-primary" onClick={onBack}>হোমে ফিরে যান</button>
      </div>
    )
  }

  /* =========================================================
     VIEW 2: COURSE PLAYER + PLAYLIST + LESSON DETAILS
  ========================================================= */
  if (selectedSubject) {
    const playlistInfo = extractYouTubeInfo(selectedSubject.playlistUrl)
    const isEmbeddedPlaylistOnly = videos.length === 0 && Boolean(playlistInfo.listId)
    const activeLessonKey = currentVideo
      ? `${selectedSubject.subject_key}:${currentVideo.id || activeVideoIndex}`
      : `${selectedSubject.subject_key}:playlist`
    const isCompleted = Boolean(completedMap[activeLessonKey])

    const completedCount = videos.filter((v, idx) =>
      Boolean(completedMap[`${selectedSubject.subject_key}:${v.id || idx}`])
    ).length

    return (
      <div className="vc-page vc-classroom">
        {/* Breadcrumb & Top Actions */}
        <div className="vc-topbar">
          <button type="button" className="vc-back-btn" onClick={handleBackToSubjects}>
            ← সব বিষয়
          </button>

          <div className="vc-breadcrumb">
            {selectedSubject.category && (
              <span className="vc-cat-tag">{selectedSubject.category}</span>
            )}
            <span className="vc-subj-heading">{selectedSubject.subject}</span>
          </div>

          {selectedSubject.playlistUrl && (
            <a
              href={selectedSubject.playlistUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="vc-yt-link"
            >
              YouTube-এ খুলুন ↗
            </a>
          )}
        </div>

        {/* Main Responsive Workspace */}
        <div className="vc-workspace">
          {/* LEFT COLUMN: Video Player + Current Lesson & Playlist Details */}
          <div className="vc-primary-col">
            <div className="vc-player-shell">
              {embedSrc ? (
                <div className="vc-aspect-box">
                  <iframe
                    key={embedSrc}
                    src={embedSrc}
                    title={currentVideo?.title || selectedSubject.subject}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="vc-player-placeholder">
                  <span>🎬</span>
                  <p>এই বিষয়ের ভিডিও লিংক এখনো যুক্ত করা হয়নি।</p>
                </div>
              )}
            </div>

            {/* Lesson Controls Bar */}
            <div className="vc-controls-bar">
              <div className="vc-nav-group">
                <button
                  type="button"
                  className="vc-ctrl-btn"
                  disabled={videos.length <= 1 || activeVideoIndex === 0}
                  onClick={() => setActiveVideoIndex(i => Math.max(0, i - 1))}
                >
                  ← পূর্ববর্তী ক্লাস
                </button>
                <button
                  type="button"
                  className="vc-ctrl-btn"
                  disabled={videos.length <= 1 || activeVideoIndex >= videos.length - 1}
                  onClick={() => setActiveVideoIndex(i => Math.min(videos.length - 1, i + 1))}
                >
                  পরবর্তী ক্লাস →
                </button>
              </div>

              <button
                type="button"
                className={`vc-complete-btn ${isCompleted ? 'is-done' : ''}`}
                onClick={() => toggleLessonComplete(activeLessonKey)}
              >
                {isCompleted ? '✓ সম্পন্ন হয়েছে' : '○ সম্পন্ন হিসেবে চিহ্নিত করুন'}
              </button>
            </div>

            {/* Current Lesson & Playlist Details Card */}
            <div className="vc-details-card">
              <div className="vc-details-top">
                <span className="vc-live-pill">
                  {isEmbeddedPlaylistOnly
                    ? '▶ সম্পূর্ণ YouTube প্লেলিস্ট'
                    : `▶ লেসন ${activeVideoIndex + 1} / ${videos.length}`}
                </span>
                {currentVideo?.duration && (
                  <span className="vc-meta-chip">⏱ {currentVideo.duration}</span>
                )}
                {selectedSubject.instructor && (
                  <span className="vc-meta-chip">🎓 {selectedSubject.instructor}</span>
                )}
              </div>

              <h2 className="vc-lesson-title">
                {currentVideo
                  ? currentVideo.title
                  : `${selectedSubject.subject} — Complete Playlist`}
              </h2>

              {currentVideo?.summary && (
                <p className="vc-lesson-summary">{currentVideo.summary}</p>
              )}

              {selectedSubject.description && (
                <div className="vc-playlist-about">
                  <span className="vc-about-label">প্লেলিস্ট পরিচিতি</span>
                  <p>{selectedSubject.description}</p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Playlist Videos & Lesson Selection */}
          <aside className="vc-sidebar-col" aria-label="Playlist lessons">
            <div className="vc-sidebar-card">
              <div className="vc-sidebar-head">
                <div>
                  <h3>প্লেলিস্ট লেসনসমূহ</h3>
                  <p className="vc-sidebar-sub">
                    {isEmbeddedPlaylistOnly
                      ? 'YouTube প্লেয়ারের ভেতর থেকে সব ভিডিও নির্বাচন করুন'
                      : `${completedCount}/${videos.length} টি লেসন সম্পন্ন`}
                  </p>
                </div>
                <span className="vc-count-pill">
                  {isEmbeddedPlaylistOnly ? 'Playlist' : `${videos.length} ক্লাস`}
                </span>
              </div>

              {isEmbeddedPlaylistOnly ? (
                <div className="vc-playlist-guide">
                  <div className="vc-guide-icon">📑</div>
                  <p>
                    এই বিষয়ের সম্পূর্ণ <strong>YouTube Playlist</strong> সরাসরি ভিডিও প্লেয়ারে যুক্ত করা হয়েছে।
                  </p>
                  <p className="vc-guide-tip">
                    প্লেয়ারের উপরের ডানকোণায় প্লেলিস্ট আইকন (<strong>≡</strong>) ক্লিক করে যেকোনো লেসন বেছে নিতে পারবেন।
                  </p>
                </div>
              ) : (
                <div className="vc-lesson-list">
                  {videos.map((video, idx) => {
                    const isActive = idx === activeVideoIndex
                    const lessonKey = `${selectedSubject.subject_key}:${video.id || idx}`
                    const done = Boolean(completedMap[lessonKey])

                    return (
                      <button
                        key={video.id || idx}
                        type="button"
                        className={`vc-lesson-row ${isActive ? 'is-active' : ''} ${done ? 'is-done' : ''}`}
                        onClick={() => setActiveVideoIndex(idx)}
                        aria-current={isActive ? 'true' : undefined}
                      >
                        <span className="vc-lesson-num">
                          {isActive ? '▶' : done ? '✓' : idx + 1}
                        </span>
                        <div className="vc-lesson-info">
                          <span className="vc-lesson-name">{video.title}</span>
                          <div className="vc-lesson-tags">
                            <span className="vc-lesson-step">লেসন {idx + 1}</span>
                            {video.duration && <span>• {video.duration}</span>}
                            {done && <span className="vc-done-label">• সম্পন্ন</span>}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    )
  }

  /* =========================================================
     VIEW 1: SUBJECT / PLAYLIST DIRECTORY
  ========================================================= */
  return (
    <div className="vc-page">
      <div className="vc-hero">
        <button type="button" className="vc-hero-back" onClick={onBack}>
          ← হোমে ফিরুন
        </button>
        <div className="vc-hero-body">
          <div className="vc-hero-icon">🎬</div>
          <div>
            <h1 className="vc-hero-title">ভিডিও ক্লাস (Video Classes)</h1>
            <p className="vc-hero-sub">
              বিষয়ভিত্তিক প্লেলিস্ট নির্বাচন করে ওয়েবসাইটের ভেতরেই ক্লাস ও লেসন দেখুন
            </p>
          </div>
        </div>

        <div className="vc-hero-stats">
          <div className="vc-stat-box">
            <strong>{subjects.length}</strong>
            <span>বিষয় / প্লেলিস্ট</span>
          </div>
          <div className="vc-stat-box">
            <strong>{categories.length - 1}</strong>
            <span>ক্যাটাগরি</span>
          </div>
          <div className="vc-stat-box">
            <strong>{Object.keys(completedMap).length}</strong>
            <span>সম্পন্ন লেসন</span>
          </div>
        </div>
      </div>

      {/* Category Filter Pills & Search */}
      <div className="vc-filter-bar">
        <div className="vc-cat-pills" role="tablist" aria-label="Filter by category">
          {categories.map(cat => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat}
              className={`vc-cat-pill ${activeCategory === cat ? 'is-active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat === 'ALL' ? 'সব বিষয়' : cat}
            </button>
          ))}
        </div>

        <div className="vc-search-box">
          <span className="vc-search-ico">🔍</span>
          <input
            type="search"
            className="vc-search-input"
            placeholder="বিষয় বা টপিক খুঁজুন..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            aria-label="বিষয় খুঁজুন"
          />
          {search && (
            <button type="button" className="vc-search-clear" onClick={() => setSearch('')}>
              ✕
            </button>
          )}
        </div>
      </div>

      {filteredSubjects.length === 0 ? (
        <div className="vc-empty">
          <span>🔎</span>
          <p>"{search}" — কোনো ভিডিও প্লেলিস্ট পাওয়া যায়নি।</p>
        </div>
      ) : (
        <div className="vc-grid">
          {filteredSubjects.map(subj => {
            const isPlaylist = subj.playlistUrl?.includes('list=')
            const lessonCount = subj.videos?.length || 0

            return (
              <button
                key={subj.subject_key}
                type="button"
                className="vc-card"
                style={{ '--accent': subj.color || '#4f46e5' }}
                onClick={() => handleSelectSubject(subj)}
              >
                <div className="vc-card-top">
                  <span className="vc-card-icon">{subj.icon || '🎥'}</span>
                  {subj.category && (
                    <span className="vc-card-cat">{subj.category}</span>
                  )}
                </div>

                <h3 className="vc-card-title">{subj.subject}</h3>

                {subj.description && (
                  <p className="vc-card-desc">{subj.description}</p>
                )}

                <div className="vc-card-footer">
                  <span className="vc-card-badge">
                    {isPlaylist
                      ? '📑 YouTube Playlist'
                      : `🎬 ${lessonCount} টি ভিডিও লেসন`}
                  </span>
                  <span className="vc-card-cta">ক্লাস দেখুন →</span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}