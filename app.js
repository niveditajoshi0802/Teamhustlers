/* ── State ── */
const state = {
  search: '',
  subject: 'All Subjects',
  year: null,
  examType: 'All Types',
  difficulty: 'All',
  sort: 'popular',
  view: 'grid',
  filtered: [],
  bookmarks: JSON.parse(localStorage.getItem('qp-bookmarks') || '[]'),
  activeTab: 'browse',
  downloads: JSON.parse(localStorage.getItem('qp-downloads') || '[]'),
};

/* ── Subject Code Map ── */
const subjectClass = {
  'Computer Science': 'cs',
  'Mechanical Engineering': 'me',
  'Electronics': 'ec',
  'Civil Engineering': 'cv',
  'Management': 'mg',
  'Physics': 'ph',
  'Mathematics': 'ma',
  'Chemistry': 'ch',
};

const subjectIcon = {
  'Computer Science': 'ti-cpu',
  'Mechanical Engineering': 'ti-settings',
  'Electronics': 'ti-circuit-capacitor',
  'Civil Engineering': 'ti-building-arch',
  'Management': 'ti-chart-pie',
  'Physics': 'ti-atom',
  'Mathematics': 'ti-math-function',
  'Chemistry': 'ti-flask',
};

/* ── Filter & Sort ── */
function applyFilters() {
  let papers = [...DB.papers];

  if (state.activeTab === 'bookmarks') {
    papers = papers.filter(p => state.bookmarks.includes(p.id));
  } else if (state.activeTab === 'downloads') {
    papers = papers.filter(p => state.downloads.includes(p.id));
  }

  if (state.search.trim()) {
    const q = state.search.toLowerCase();
    papers = papers.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.subject.toLowerCase().includes(q) ||
      p.branch.toLowerCase().includes(q) ||
      p.university.toLowerCase().includes(q) ||
      p.tags.some(t => t.toLowerCase().includes(q))
    );
  }

  if (state.subject !== 'All Subjects') {
    papers = papers.filter(p => p.subject === state.subject);
  }

  if (state.year) {
    papers = papers.filter(p => p.year === state.year);
  }

  if (state.examType !== 'All Types') {
    papers = papers.filter(p => p.type === state.examType);
  }

  if (state.difficulty !== 'All') {
    papers = papers.filter(p => p.difficulty === state.difficulty);
  }

  // Sort
  switch (state.sort) {
    case 'popular': papers.sort((a, b) => b.downloads - a.downloads); break;
    case 'newest': papers.sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded)); break;
    case 'oldest': papers.sort((a, b) => new Date(a.dateAdded) - new Date(b.dateAdded)); break;
    case 'az': papers.sort((a, b) => a.title.localeCompare(b.title)); break;
    case 'year': papers.sort((a, b) => b.year - a.year); break;
  }

  state.filtered = papers;
  return papers;
}

/* ── Render Cards ── */
function renderCards(papers) {
  const grid = document.getElementById('papers-grid');
  const resultsInfo = document.getElementById('results-info');
  const count = papers.length;

  resultsInfo.innerHTML = `Showing <strong>${count}</strong> ${count === 1 ? 'paper' : 'papers'}`;

  if (count === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1">
        <div class="empty-glyph">§</div>
        <div class="empty-title">No papers found</div>
        <div class="empty-sub">Try adjusting your filters or search query</div>
      </div>`;
    return;
  }

  grid.innerHTML = papers.map((p, i) => createCardHTML(p, i)).join('');

  // Bind events
  grid.querySelectorAll('.paper-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.action-btn')) return;
      openModal(card.dataset.id);
    });
  });

  grid.querySelectorAll('.btn-view').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openModal(btn.dataset.id);
    });
  });

  grid.querySelectorAll('.btn-download').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      downloadPaper(btn.dataset.id);
    });
  });

  grid.querySelectorAll('.btn-bookmark').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleBookmark(btn.dataset.id);
    });
  });
}

function createCardHTML(p, i) {
  const sc = subjectClass[p.subject] || 'cs';
  const isBookmarked = state.bookmarks.includes(p.id);
  const delayStyle = `animation-delay: ${Math.min(i * 0.04, 0.4)}s`;
  const isListView = state.view === 'list';

  const metaHTML = `
    <div class="card-meta">
      <span class="meta-item"><i class="ti ti-calendar-event"></i> ${p.year}</span>
      <span class="meta-dot"></span>
      <span class="meta-item"><i class="ti ti-layers-intersect"></i> Sem ${p.semester}</span>
      <span class="meta-dot"></span>
      <span class="meta-item"><i class="ti ti-file-text"></i> ${p.type === 'End Semester' ? 'End Sem' : 'Mid Sem'}</span>
      <span class="meta-dot"></span>
      <span class="meta-item"><i class="ti ti-book"></i> ${p.pages}p</span>
    </div>`;

  const tagsHTML = p.tags.slice(0, 3).map(t => `<span class="tag">${t}</span>`).join('') +
    (p.tags.length > 3 ? `<span class="tag">+${p.tags.length - 3}</span>` : '');

  const footerHTML = `
    <div class="card-footer">
      <div class="download-count">
        <i class="ti ti-download"></i>
        ${p.downloads.toLocaleString()}
      </div>
      <div class="card-actions">
        <button class="action-btn btn-bookmark ${isBookmarked ? 'bookmarked' : ''}" data-id="${p.id}" title="${isBookmarked ? 'Remove bookmark' : 'Bookmark'}">
          <i class="ti ${isBookmarked ? 'ti-bookmark-filled' : 'ti-bookmark'}" style="color: ${isBookmarked ? 'var(--gold)' : ''}"></i>
        </button>
        <button class="action-btn btn-view" data-id="${p.id}">View</button>
        <button class="action-btn btn-download" data-id="${p.id}">↓ Get</button>
      </div>
    </div>`;

  return `
    <div class="paper-card ${isListView ? 'list-view' : ''}" data-id="${p.id}" style="${delayStyle}">
      <div>
        <div class="card-header">
          <div class="card-subject-row">
            <span class="subject-badge ${sc}">${p.subject}</span>
            <span class="diff-badge ${p.difficulty}">${p.difficulty}</span>
          </div>
          <div class="card-title">${p.title}</div>
          <div class="card-uni"><i class="ti ti-school" style="font-size:11px; margin-right:4px"></i>${p.university}</div>
        </div>
        ${metaHTML}
        <div class="card-tags">${tagsHTML}</div>
      </div>
      ${footerHTML}
    </div>`;
}

/* ── Subject count helper ── */
function getSubjectCount(subject) {
  if (subject === 'All Subjects') return DB.papers.length;
  return DB.papers.filter(p => p.subject === subject).length;
}

/* ── Render Sidebar ── */
function renderSidebar() {
  // Subjects
  const subjContainer = document.getElementById('subject-chips');
  subjContainer.innerHTML = DB.subjects.map(s => `
    <button class="chip ${state.subject === s ? 'active' : ''}" data-subject="${s}">
      <span>${s}</span>
      <span class="chip-count">${getSubjectCount(s)}</span>
    </button>
  `).join('');

  subjContainer.querySelectorAll('.chip').forEach(btn => {
    btn.addEventListener('click', () => {
      state.subject = btn.dataset.subject;
      refreshAll();
    });
  });

  // Years
  const yearContainer = document.getElementById('year-chips');
  yearContainer.innerHTML = DB.years.map(y => `
    <button class="year-chip ${state.year === y ? 'active' : ''}" data-year="${y}">${y}</button>
  `).join('');

  yearContainer.querySelectorAll('.year-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const y = parseInt(btn.dataset.year);
      state.year = state.year === y ? null : y;
      refreshAll();
    });
  });

  // Exam types
  const typeContainer = document.getElementById('type-chips');
  typeContainer.innerHTML = DB.examTypes.map(t => `
    <button class="chip ${state.examType === t ? 'active' : ''}" data-type="${t}">
      <span>${t}</span>
    </button>
  `).join('');

  typeContainer.querySelectorAll('.chip').forEach(btn => {
    btn.addEventListener('click', () => {
      state.examType = btn.dataset.type;
      refreshAll();
    });
  });

  // Difficulty
  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.diff === state.difficulty || (btn.dataset.diff === 'All' && state.difficulty === 'All'));
    btn.addEventListener('click', () => {
      state.difficulty = btn.dataset.diff;
      refreshAll();
    });
  });
}

/* ── Modal ── */
function openModal(id) {
  const paper = DB.papers.find(p => p.id === id);
  if (!paper) return;
  const sc = subjectClass[paper.subject] || 'cs';
  const isBookmarked = state.bookmarks.includes(paper.id);

  const modal = document.getElementById('modal');
  const overlay = document.getElementById('modal-overlay');

  modal.innerHTML = `
    <div class="modal-header">
      <button class="modal-close" id="modal-close"><i class="ti ti-x"></i></button>
      <div class="modal-subject-row">
        <span class="subject-badge ${sc}">${paper.subject}</span>
        <span class="diff-badge ${paper.difficulty}">${paper.difficulty}</span>
      </div>
      <div class="modal-title">${paper.title}</div>
      <div class="modal-uni"><i class="ti ti-school" style="font-size:12px; margin-right:5px"></i>${paper.university}</div>
    </div>
    <div class="modal-body">
      <div class="detail-grid">
        <div class="detail-card">
          <div class="detail-card-label">Branch</div>
          <div class="detail-card-value" style="font-size:0.9rem">${paper.branch}</div>
        </div>
        <div class="detail-card">
          <div class="detail-card-label">Exam Year</div>
          <div class="detail-card-value">${paper.year}</div>
        </div>
        <div class="detail-card">
          <div class="detail-card-label">Semester</div>
          <div class="detail-card-value">Semester ${paper.semester}</div>
        </div>
        <div class="detail-card">
          <div class="detail-card-label">Exam Type</div>
          <div class="detail-card-value" style="font-size:0.9rem">${paper.type}</div>
        </div>
        <div class="detail-card">
          <div class="detail-card-label">Pages</div>
          <div class="detail-card-value">${paper.pages}</div>
        </div>
        <div class="detail-card">
          <div class="detail-card-label">Downloads</div>
          <div class="detail-card-value" style="color:var(--gold)">${paper.downloads.toLocaleString()}</div>
        </div>
      </div>

      <div class="modal-tags-section">
        <div class="section-label">Topics Covered</div>
        <div class="modal-tags">
          ${paper.tags.map(t => `<span class="modal-tag">${t}</span>`).join('')}
        </div>
      </div>

      <div class="modal-preview">
        <div class="preview-bg">
          ${Array(24).fill('<div class="preview-bg-line"></div>').join('')}
        </div>
        <i class="ti ti-file-description preview-icon"></i>
        <div class="preview-text">${paper.title}</div>
        <div class="preview-pages">${paper.pages} pages · ${paper.type} · ${paper.year}</div>
      </div>

      <div class="section-label" style="margin-bottom:8px">Date Added</div>
      <div style="font-family:var(--font-mono);font-size:0.75rem;color:var(--muted);margin-bottom:1.5rem">
        ${new Date(paper.dateAdded).toLocaleDateString('en-IN', { year:'numeric', month:'long', day:'numeric' })}
      </div>

      <div class="modal-actions">
        <button class="modal-btn modal-btn-secondary" id="modal-bookmark">
          <i class="ti ${isBookmarked ? 'ti-bookmark-filled' : 'ti-bookmark'}"></i>
          ${isBookmarked ? 'Bookmarked' : 'Bookmark'}
        </button>
        <button class="modal-btn modal-btn-primary" id="modal-download" data-id="${paper.id}">
          <i class="ti ti-download"></i>
          Download Paper
        </button>
      </div>
    </div>
  `;

  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';

  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-download').addEventListener('click', () => downloadPaper(paper.id));
  document.getElementById('modal-bookmark').addEventListener('click', () => {
    toggleBookmark(paper.id);
    openModal(paper.id); // re-render modal
  });
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

/* ── Actions ── */
function downloadPaper(id) {
  const paper = DB.papers.find(p => p.id === id);
  if (!paper) return;

  if (!state.downloads.includes(id)) {
    state.downloads.push(id);
    localStorage.setItem('qp-downloads', JSON.stringify(state.downloads));
    paper.downloads++;
  }

  showToast(`<i class="ti ti-download"></i> Downloading "${paper.title.substring(0, 30)}..."`, false);
  updateNavBadges();
}

function toggleBookmark(id) {
  const idx = state.bookmarks.indexOf(id);
  if (idx === -1) {
    state.bookmarks.push(id);
    showToast(`<i class="ti ti-bookmark"></i> Bookmarked`, false);
  } else {
    state.bookmarks.splice(idx, 1);
    showToast(`<i class="ti ti-bookmark-off"></i> Bookmark removed`, false);
  }
  localStorage.setItem('qp-bookmarks', JSON.stringify(state.bookmarks));
  updateNavBadges();

  // Refresh if on bookmarks tab
  if (state.activeTab === 'bookmarks') refreshAll();
}

/* ── Toast ── */
function showToast(html, isError = false) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${isError ? 'error' : ''}`;
  toast.innerHTML = html;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'slideOut 0.3s ease both';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/* ── Nav badges ── */
function updateNavBadges() {
  const bkCount = document.getElementById('bookmark-count');
  const dlCount = document.getElementById('download-count');
  if (bkCount) bkCount.textContent = state.bookmarks.length || '';
  if (dlCount) dlCount.textContent = state.downloads.length || '';
}

/* ── Refresh everything ── */
function refreshAll() {
  renderSidebar();
  const papers = applyFilters();
  renderCards(papers);
  updateNavBadges();
}

/* ── Init ── */
function init() {
  // Search
  const searchInput = document.getElementById('search-input');
  let searchDebounce;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => {
      state.search = e.target.value;
      document.getElementById('search-count').textContent = state.filtered.length > 0 ? state.filtered.length : '';
      refreshAll();
    }, 200);
  });

  // Sort
  document.getElementById('sort-select').addEventListener('change', (e) => {
    state.sort = e.target.value;
    refreshAll();
  });

  // View toggle
  document.getElementById('view-grid').addEventListener('click', () => {
    state.view = 'grid';
    document.getElementById('papers-grid').classList.remove('list-view');
    document.getElementById('view-grid').classList.add('active');
    document.getElementById('view-list').classList.remove('active');
    refreshAll();
  });

  document.getElementById('view-list').addEventListener('click', () => {
    state.view = 'list';
    document.getElementById('papers-grid').classList.add('list-view');
    document.getElementById('view-list').classList.add('active');
    document.getElementById('view-grid').classList.remove('active');
    refreshAll();
  });

  // Nav tabs
  document.querySelectorAll('.nav-btn[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab;
      document.querySelectorAll('.nav-btn[data-tab]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      refreshAll();
    });
  });

  // Modal overlay click
  document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });

  // Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
    if (e.key === '/' && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput.focus();
    }
  });

  // Clear filters
  document.getElementById('clear-filters').addEventListener('click', () => {
    state.search = '';
    state.subject = 'All Subjects';
    state.year = null;
    state.examType = 'All Types';
    state.difficulty = 'All';
    searchInput.value = '';
    refreshAll();
    showToast('<i class="ti ti-filter-off"></i> Filters cleared', false);
  });

  // Ticker (duplicate content for seamless loop)
  const ticker = document.getElementById('ticker');
  ticker.innerHTML += ticker.innerHTML;

  // Animate stats
  animateStats();

  // Initial render
  refreshAll();
}

function animateStats() {
  const stats = [
    { el: document.getElementById('stat-papers'), target: DB.stats.totalPapers },
    { el: document.getElementById('stat-universities'), target: DB.stats.totalUniversities },
    { el: document.getElementById('stat-subjects'), target: DB.stats.totalSubjects },
    { el: document.getElementById('stat-downloads'), target: DB.stats.totalDownloads },
  ];

  stats.forEach(({ el, target }) => {
    let current = 0;
    const step = target / 60;
    const timer = setInterval(() => {
      current = Math.min(current + step, target);
      el.textContent = Math.round(current).toLocaleString();
      if (current >= target) clearInterval(timer);
    }, 16);
  });
}

document.addEventListener('DOMContentLoaded', init);
