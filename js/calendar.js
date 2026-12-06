document.addEventListener("DOMContentLoaded", () => {
  renderCalendar();
});

function renderCalendar() {
  const grid = document.getElementById("calendar-grid");
  const title = document.getElementById("calendar-month-title");
  if (!grid) return;

  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  title.textContent = `${monthNames[month]} ${year} - Clubs Schedule`;

  const clubs = getClubs();
  const starredIds = JSON.parse(localStorage.getItem("dulles_starred_clubs") || "[]");
  const starredClubs = clubs.filter(c => starredIds.includes(c.id));

  // Show friendly empty state if no clubs are starred
  if (starredClubs.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1; margin-top: 1rem;">
        <h3>Your Personalized Club Calendar is Empty</h3>
        <p>Star the clubs you're interested in on the homepage (☆) to automatically track their meeting schedules here.</p>
        <a href="index.html" class="btn btn-login" style="text-decoration:none;">Browse & Star Clubs</a>
      </div>
    `;
    return;
  }

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  grid.innerHTML = "";

  // Blank slots for alignment
  for (let i = 0; i < firstDay; i++) {
    const emptyCell = document.createElement("div");
    emptyCell.className = "calendar-day empty";
    grid.appendChild(emptyCell);
  }

  // Populate days of current month
  for (let day = 1; day <= daysInMonth; day++) {
    const cell = document.createElement("div");
    cell.className = "calendar-day";
    if (day === today.getDate()) cell.classList.add("today");

    cell.innerHTML = `<span class="day-number">${day}</span>`;

    // Map meetings to corresponding days
    const dayOfWeek = new Date(year, month, day).getDay(); // 0: Sun, 1: Mon, etc.

    starredClubs.forEach(club => {
      let isMeetingDay = false;
      const datesLower = club.meetingDates.toLowerCase();

      if (datesLower.includes("monday") && dayOfWeek === 1) isMeetingDay = true;
      if (datesLower.includes("tuesday") && dayOfWeek === 2) isMeetingDay = true;
      if (datesLower.includes("wednesday") && dayOfWeek === 3) isMeetingDay = true;
      if (datesLower.includes("thursday") && dayOfWeek === 4) isMeetingDay = true;
      if (datesLower.includes("friday") && dayOfWeek === 5) isMeetingDay = true;

      if (isMeetingDay) {
        const eventTag = document.createElement("div");
        eventTag.className = "calendar-event";
        eventTag.textContent = club.name;
        eventTag.title = `${club.name} Meeting (${club.roomNumber})`;
        cell.appendChild(eventTag);
      }
    });

    grid.appendChild(cell);
  }
}