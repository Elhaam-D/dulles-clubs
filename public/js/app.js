let currentView = "grid";
let selectedCategory = "All";
let selectedLetter = "All";

document.addEventListener("DOMContentLoaded", () => {
  renderCategoryFilters();
  renderAlphaBar();
  renderClubs();
});

function getStarredClubs() {
  return JSON.parse(localStorage.getItem("dulles_starred_clubs") || "[]");
}

function toggleStar(event, clubId) {
  event.stopPropagation();
  let starred = getStarredClubs();
  if (starred.includes(clubId)) {
    starred = starred.filter(id => id !== clubId);
  } else {
    starred.push(clubId);
  }
  localStorage.setItem("dulles_starred_clubs", JSON.stringify(starred));
  renderClubs();
}

function setView(view) {
  currentView = view;
  document.getElementById("grid-view-btn").classList.toggle("active", view === "grid");
  document.getElementById("list-view-btn").classList.toggle("active", view === "list");
  
  const container = document.getElementById("clubs-container");
  container.className = view === "grid" ? "clubs-grid" : "clubs-list";
  renderClubs();
}

// Explicit refined categories list (splits up mixed categories like Spirit & Faith)
const OFFICIAL_CATEGORIES = [
  "All",
  "Honor Societies",
  "STEM & Academic Competitions",
  "Business & CTE",
  "Arts, Music & Performance",
  "Cultural & Identity",
  "Service, Leadership & Community",
  "School Spirit & Athletics",
  "Faith & Fellowship",
  "Student Life",
  "Special Interest & Hobbies"
];

function renderCategoryFilters() {
  const filterContainer = document.getElementById("category-filters");
  filterContainer.innerHTML = OFFICIAL_CATEGORIES.map(cat => `
    <button class="filter-pill ${selectedCategory === cat ? 'active' : ''}" onclick="selectCategory('${cat}')">
      ${cat}
    </button>
  `).join("");
}

function selectCategory(cat) {
  selectedCategory = cat;
  renderCategoryFilters();
  renderClubs();
}

function renderAlphaBar() {
  const letters = ["All", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];
  const alphaContainer = document.getElementById("alpha-bar");
  alphaContainer.innerHTML = letters.map(letter => `
    <button class="alpha-btn ${selectedLetter === letter ? 'active' : ''}" onclick="selectLetter('${letter}')">
      ${letter}
    </button>
  `).join("");
}

function selectLetter(letter) {
  selectedLetter = letter;
  renderAlphaBar();
  renderClubs();
}

function handleFilterChange() {
  renderClubs();
}

function resetAllFilters() {
  selectedCategory = "All";
  selectedLetter = "All";
  document.getElementById("club-search").value = "";
  document.getElementById("open-only-toggle").checked = false;
  document.getElementById("sort-select").value = "starred";
  renderCategoryFilters();
  renderAlphaBar();
  renderClubs();
}

function renderClubs() {
  const clubs = getClubs();
  const starred = getStarredClubs();
  const searchQuery = (document.getElementById("club-search")?.value || "").toLowerCase().trim();
  const openOnly = document.getElementById("open-only-toggle")?.checked || false;
  const sortMode = document.getElementById("sort-select")?.value || "starred";

  // 1. Filter
  let filtered = clubs.filter(club => {
    const clubCats = Array.isArray(club.categories) ? club.categories : [club.category || "General"];
    
    // Category match
    if (selectedCategory !== "All" && !clubCats.includes(selectedCategory)) {
      return false;
    }

    // Letter match
    if (selectedLetter !== "All" && !club.name.trim().toUpperCase().startsWith(selectedLetter)) {
      return false;
    }

    // Open applications toggle
    if (openOnly && !club.applicationOpen) {
      return false;
    }

    // Search query match (Searches name, description, categories, sponsor, AND officers)
    if (searchQuery) {
      const searchableText = `${club.name} ${club.sponsor} ${club.officers || ''} ${club.description} ${clubCats.join(" ")}`.toLowerCase();
      if (!searchableText.includes(searchQuery)) {
        return false;
      }
    }

    return true;
  });

  // 2. Sort
  filtered.sort((a, b) => {
    if (sortMode === "starred") {
      const aStar = starred.includes(a.id) ? 0 : 1;
      const bStar = starred.includes(b.id) ? 0 : 1;
      if (aStar !== bStar) return aStar - bStar;
      return a.name.localeCompare(b.name);
    } else if (sortMode === "za") {
      return b.name.localeCompare(a.name);
    } else {
      return a.name.localeCompare(b.name);
    }
  });

  // Update results counter
  const countEl = document.getElementById("results-count");
  if (countEl) {
    countEl.textContent = `Showing ${filtered.length} of ${clubs.length} clubs`;
  }

  const container = document.getElementById("clubs-container");

  // 3. Empty State
  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>No clubs match your current filters</h3>
        <p>Try adjusting your search keywords, category, or letter filter.</p>
        <button class="btn btn-login" onclick="resetAllFilters()">Reset All Filters</button>
      </div>
    `;
    return;
  }

  // 4. Render Cards
  container.innerHTML = filtered.map(club => {
    const isStarred = starred.includes(club.id);
    const clubCats = Array.isArray(club.categories) ? club.categories : [club.category || "General"];
    const catBadges = clubCats.map(c => `<span class="category-tag">${c}</span>`).join(" ");

    return `
      <div class="club-card" onclick="window.location.href='club.html?id=${club.id}'">
        <div class="card-header">
          <div>
            <div style="margin-bottom:0.4rem;">${catBadges}</div>
            <h3>${club.name}</h3>
          </div>
          <button class="star-btn ${isStarred ? 'starred' : ''}" onclick="toggleStar(event, '${club.id}')" title="Star Club">
            ${isStarred ? '★' : '☆'}
          </button>
        </div>
        <p class="card-desc">${club.description}</p>
        <div class="card-footer">
          <span class="sponsor-text"><strong>Sponsor:</strong> ${club.sponsor}</span>
          <span class="status-badge ${club.applicationOpen ? 'badge-open' : 'badge-closed'}">
            ${club.applicationOpen ? 'Open' : 'Closed'}
          </span>
        </div>
      </div>
    `;
  }).join("");
}