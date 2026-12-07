document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const clubId = params.get("id");
  const clubs = getClubs();
  const club = clubs.find(c => c.id === clubId);

  if (!club) {
    document.getElementById("detail-container").innerHTML = "<h2>Club not found.</h2>";
    return;
  }

  renderDetails(club);
});

function renderDetails(club) {
  const container = document.getElementById("detail-container");
  const isAdmin = checkAdmin();

  if (isAdmin) {
    const clubs = getClubs();
    
    const allCategoriesSet = new Set();
    clubs.forEach(c => {
      if (Array.isArray(c.categories)) {
        c.categories.forEach(cat => allCategoriesSet.add(cat));
      } else if (c.category) {
        allCategoriesSet.add(c.category);
      }
    });
    const availableCategories = Array.from(allCategoriesSet);

    const currentCategories = Array.isArray(club.categories)
      ? club.categories
      : (club.category ? [club.category] : []);

    const categoryCheckboxes = availableCategories.map(cat => {
      const isChecked = currentCategories.includes(cat) ? "checked" : "";
      return `
        <label style="display: flex; align-items: center; gap: 0.6rem; cursor: pointer; padding: 0.3rem 0; font-weight: normal;">
          <input type="checkbox" name="admin-category" value="${cat}" ${isChecked} style="width: 18px; height: 18px; cursor: pointer;">
          <span>${cat}</span>
        </label>
      `;
    }).join("");

    container.innerHTML = `
      <div class="club-detail-card">
        <h2>Editing: ${club.name}</h2>
        <form id="edit-club-form" onsubmit="event.preventDefault(); saveClubDetails('${club.id}', false);">
          <div class="form-group">
            <label>Club Name</label>
            <input type="text" id="name" value="${club.name}">
          </div>

          <div class="form-group">
            <label>Categories (Select all that apply)</label>
            <div style="display: flex; flex-direction: column; gap: 0.4rem; padding: 1rem; border: 1px solid var(--border-color); border-radius: 4px; background: var(--bg-card);">
              ${categoryCheckboxes}
            </div>
          </div>

          <div class="form-group"><label>Description</label><textarea id="description">${club.description}</textarea></div>
          <div class="form-group"><label>Officers</label><input type="text" id="officers" value="${club.officers}"></div>
          <div class="form-group"><label>Sponsor</label><input type="text" id="sponsor" value="${club.sponsor}"></div>
          <div class="form-group"><label>Sponsor Email</label><input type="email" id="sponsorEmail" value="${club.sponsorEmail}"></div>
          <div class="form-group"><label>Club Email</label><input type="email" id="clubEmail" value="${club.clubEmail}"></div>
          <div class="form-group"><label>Meeting Dates</label><input type="text" id="meetingDates" value="${club.meetingDates}"></div>
          <div class="form-group"><label>Room Number</label><input type="text" id="roomNumber" value="${club.roomNumber}"></div>
          <div class="form-group"><label>Remind Code</label><input type="text" id="remindCode" value="${club.remindCode}"></div>
          <div class="form-group"><label>Interest Form URL</label><input type="text" id="interestForm" value="${club.interestForm}"></div>
          <div class="form-group"><label>Application Form URL</label><input type="text" id="applicationForm" value="${club.applicationForm}"></div>
          <div class="form-group"><label>Form Due Date</label><input type="text" id="formDueDate" value="${club.formDueDate}"></div>
          <div class="form-group">
            <label>Application Status</label>
            <select id="applicationOpen">
              <option value="true" ${club.applicationOpen ? 'selected' : ''}>Open</option>
              <option value="false" ${!club.applicationOpen ? 'selected' : ''}>Closed</option>
            </select>
          </div>
          <div class="form-group"><label>Requirements</label><textarea id="requirements">${club.requirements}</textarea></div>
          
          <div style="display:flex; gap:1rem; margin-top:1.5rem;">
            <button type="button" class="btn btn-secondary" onclick="saveClubDetails('${club.id}', false)">Save Changes</button>
            <button type="button" class="btn btn-login" onclick="saveClubDetails('${club.id}', true)">Save & Notify Subscribers</button>
          </div>
        </form>
      </div>
    `;

    // Live auto-save on every keystroke/change so edits are preserved even if the tab sleeps
    const editForm = document.getElementById("edit-club-form");
    if (editForm) {
      const autoSaveDraft = () => {
        const checkedCats = Array.from(editForm.querySelectorAll('input[name="admin-category"]:checked'))
          .map(cb => cb.value);

        const draftData = {
          clubId: club.id,
          categories: checkedCats,
          fields: {},
          timestamp: Date.now()
        };

        editForm.querySelectorAll("input, textarea, select").forEach(el => {
          if (el.name === "admin-category") return;
          const key = el.id || el.name;
          if (!key) return;
          draftData.fields[key] = (el.type === "checkbox" || el.type === "radio") ? el.checked : el.value;
        });

        localStorage.setItem("dulles_edit_draft", JSON.stringify(draftData));
      };

      editForm.addEventListener("input", autoSaveDraft);
      editForm.addEventListener("change", autoSaveDraft);
    }

    // Restore unsaved edits if the user logged back in after a timeout
    restoreClubDraft(club.id);
  } else {
    const categoryTags = (club.categories || [club.category || 'General'])
      .map(cat => `<span class="category-tag" style="margin-right:4px;">${cat}</span>`)
      .join("");

    const hasValidInterest = club.interestForm && !club.interestForm.includes("placeholder");
    const hasValidApp = club.applicationForm && !club.applicationForm.includes("placeholder");

    let formButtonsHTML = "";
    if (hasValidInterest) {
      formButtonsHTML += `<a href="${club.interestForm}" target="_blank" class="form-link-btn">📋 View Interest Form</a>`;
    }
    if (hasValidApp) {
      formButtonsHTML += `<a href="${club.applicationForm}" target="_blank" class="form-link-btn" style="background-color: var(--dulles-red);">📄 View Application Form</a>`;
    }
    if (!hasValidInterest && !hasValidApp) {
      formButtonsHTML = `<span class="muted-badge">Form Links Not Yet Available</span>`;
    }

    container.innerHTML = `
      <a href="index.html" class="breadcrumb-link">← Back to All Clubs</a>

      <div class="club-detail-container">
        <div class="detail-hero">
          <div>
            <div style="margin-bottom: 0.5rem;">${categoryTags}</div>
            <h2>${club.name}</h2>
            <p style="color: var(--text-secondary); max-width: 650px; margin-top: 0.5rem;">${club.description}</p>
          </div>
          <button class="btn btn-login" onclick="openNotifyModal()">🔔 Notify Me</button>
        </div>

        <div class="detail-grid">
          <div class="detail-box">
            <h3>📍 Meeting & Location</h3>
            <div class="detail-item"><strong>Room:</strong> ${club.roomNumber}</div>
            <div class="detail-item"><strong>Schedule:</strong> ${club.meetingDates}</div>
            <div class="detail-item">
              <strong>Remind:</strong> 
              <button type="button" class="copy-code-btn" onclick="copyRemindCode('${club.remindCode}', this)" title="Click to copy Remind code">
                ${club.remindCode} 📋
              </button>
            </div>
          </div>

          <div class="detail-box">
            <h3>👤 Leadership & Contact</h3>
            <div class="detail-item"><strong>Officers:</strong> ${club.officers}</div>
            <div class="detail-item"><strong>Sponsor:</strong> ${club.sponsor}</div>
            <div class="detail-item"><strong>Sponsor Email:</strong> <a href="mailto:${club.sponsorEmail}">${club.sponsorEmail}</a></div>
            <div class="detail-item"><strong>Club Email:</strong> <a href="mailto:${club.clubEmail}">${club.clubEmail}</a></div>
          </div>

          <div class="detail-box detail-box-full">
            <h3>📝 Applications & Requirements</h3>
            <div style="display:flex; align-items:center; gap: 1rem; margin-bottom: 1rem; flex-wrap: wrap;">
              <span><strong>Status:</strong></span>
              <span class="status-badge ${club.applicationOpen ? 'badge-open' : 'badge-closed'}">
                ${club.applicationOpen ? 'Application Open' : 'Application Closed'}
              </span>
              <span><strong>Due Date:</strong> ${club.formDueDate}</span>
            </div>
            <div class="detail-item" style="margin-bottom: 1rem;"><strong>Requirements:</strong> ${club.requirements}</div>
            <div>
              ${formButtonsHTML}
            </div>
          </div>
        </div>
      </div>
    `;
  }
}

function restoreClubDraft(clubId) {
  const savedDraftRaw = localStorage.getItem("dulles_edit_draft");
  if (!savedDraftRaw) return;

  const draft = JSON.parse(savedDraftRaw);
  if (draft.clubId !== clubId) return;

  const editForm = document.getElementById("edit-club-form");
  if (!editForm) return;

  if (Array.isArray(draft.categories)) {
    editForm.querySelectorAll('input[name="admin-category"]').forEach(cb => {
      cb.checked = draft.categories.includes(cb.value);
    });
  }

  Object.entries(draft.fields || {}).forEach(([key, value]) => {
    const field = document.getElementById(key) || editForm.elements[key];
    if (!field) return;
    if (field.type === "checkbox" || field.type === "radio") {
      field.checked = value;
    } else {
      field.value = value;
    }
  });

  const notice = document.createElement("div");
  notice.style.cssText = "background:#d1ecf1; color:#0c5460; border:1px solid #bee5eb; padding:0.75rem 1rem; border-radius:6px; margin-bottom:1rem; font-size:0.9rem; display:flex; justify-content:space-between; align-items:center;";
  notice.innerHTML = `
    <span><strong>Draft Restored:</strong> Your unsaved edits from before your session timed out have been recovered.</span>
    <button type="button" onclick="discardClubDraft()" style="background:none; border:none; color:#0c5460; font-weight:bold; cursor:pointer; text-decoration:underline;">Discard</button>
  `;
  editForm.prepend(notice);
}

function discardClubDraft() {
  localStorage.removeItem("dulles_edit_draft");
  location.reload();
}

async function saveClubDetails(clubId, sendNotification) {
  const clubs = getClubs();
  const index = clubs.findIndex(c => c.id === clubId);

  if (index !== -1) {
    const oldClub = { ...clubs[index] };
    const checkedBoxes = document.querySelectorAll('input[name="admin-category"]:checked');
    const selectedCategories = Array.from(checkedBoxes).map(cb => cb.value);

    const updatedClub = {
      ...oldClub,
      name: document.getElementById("name").value,
      categories: selectedCategories,
      description: document.getElementById("description").value,
      officers: document.getElementById("officers").value,
      sponsor: document.getElementById("sponsor").value,
      sponsorEmail: document.getElementById("sponsorEmail").value,
      clubEmail: document.getElementById("clubEmail").value,
      meetingDates: document.getElementById("meetingDates").value,
      roomNumber: document.getElementById("roomNumber").value,
      remindCode: document.getElementById("remindCode").value,
      interestForm: document.getElementById("interestForm").value,
      applicationForm: document.getElementById("applicationForm").value,
      formDueDate: document.getElementById("formDueDate").value,
      applicationOpen: document.getElementById("applicationOpen").value === "true",
      requirements: document.getElementById("requirements").value
    };

    // Detect exactly which fields changed so subscribers know what was updated
    const fieldLabels = {
      name: "Club Name",
      description: "Description",
      officers: "Officers",
      sponsor: "Sponsor",
      sponsorEmail: "Sponsor Email",
      clubEmail: "Club Email",
      meetingDates: "Meeting Dates",
      roomNumber: "Room Number",
      remindCode: "Remind Code",
      interestForm: "Interest Form URL",
      applicationForm: "Application Form URL",
      formDueDate: "Form Due Date",
      requirements: "Requirements"
    };

    const changeList = [];
    for (const [key, label] of Object.entries(fieldLabels)) {
      if ((oldClub[key] || "") !== (updatedClub[key] || "")) {
        changeList.push(`<li><strong>${label}:</strong> ${updatedClub[key] || "Cleared"}</li>`);
      }
    }
    if (oldClub.applicationOpen !== updatedClub.applicationOpen) {
      changeList.push(`<li><strong>Application Status:</strong> ${updatedClub.applicationOpen ? "Open" : "Closed"}</li>`);
    }
    const oldCats = (oldClub.categories || []).slice().sort().join(", ");
    const newCats = selectedCategories.slice().sort().join(", ");
    if (oldCats !== newCats) {
      changeList.push(`<li><strong>Categories:</strong> ${newCats || "None"}</li>`);
    }

    const changesHtml = changeList.length > 0
      ? `<ul>${changeList.join("")}</ul>`
      : "<p>General club information was reviewed and updated.</p>";

    clubs[index] = updatedClub;
    saveClubs(clubs);
    localStorage.removeItem("dulles_edit_draft");

    if (sendNotification) {
      const allSubs = JSON.parse(localStorage.getItem("dulles_subscribers") || "{}");
      const clubSubscribers = allSubs[clubId] || [];

      if (clubSubscribers.length === 0) {
        alert("Club details saved. There are currently no subscribers registered for this club yet.");
      } else {
        try {
          const res = await fetch('/api/notify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: "update",
              clubId,
              clubName: updatedClub.name,
              emails: clubSubscribers,
              changes: changesHtml
            })
          });
          if (!res.ok) throw new Error("Failed to send notification emails.");
          alert(`Club details updated and notification emails sent to ${clubSubscribers.length} subscriber(s)!`);
        } catch (err) {
          alert(`Club details saved, but email delivery encountered an error: ${err.message}`);
        }
      }
    } else {
      alert("Club details saved successfully.");
    }

    window.location.href = `club.html?id=${clubId}`;
  }
}

function openNotifyModal() {
  const modal = document.getElementById("notify-modal");
  if (modal) modal.style.display = "flex";
}

function closeNotifyModal() {
  const modal = document.getElementById("notify-modal");
  if (modal) modal.style.display = "none";
}

async function submitNotification() {
  const emailInput = document.getElementById("notify-email");
  const email = emailInput ? emailInput.value.trim() : "";
  const params = new URLSearchParams(window.location.search);
  const clubId = params.get("id");
  const club = getClubs().find(c => c.id === clubId);
  const clubName = club ? club.name : clubId;

  if (!email) return;

  // Save subscriber locally until Cloudflare D1 is wired up
  const allSubs = JSON.parse(localStorage.getItem("dulles_subscribers") || "{}");
  if (!allSubs[clubId]) allSubs[clubId] = [];
  if (!allSubs[clubId].includes(email)) {
    allSubs[clubId].push(email);
    localStorage.setItem("dulles_subscribers", JSON.stringify(allSubs));
  }

  try {
    const res = await fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: "subscribe",
        clubId,
        clubName,
        email
      })
    });

    if (!res.ok) throw new Error("Server error while sending confirmation.");

    alert(`A confirmation email has been sent to ${email} for ${clubName}.`);
    emailInput.value = "";
    closeNotifyModal();
  } catch (err) {
    alert(`Could not send confirmation email: ${err.message}`);
  }
}

function openNotifyModal() {
  const modal = document.getElementById("notify-modal");
  if (modal) modal.style.display = "flex";
}

function closeNotifyModal() {
  const modal = document.getElementById("notify-modal");
  if (modal) modal.style.display = "none";
}

function submitNotification() {
  const email = document.getElementById("notify-email").value;
  const params = new URLSearchParams(window.location.search);
  const clubId = params.get("id");

  if (email) {
    fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clubId, email })
    });

    alert(`You will now receive notifications for updates to this club at ${email}`);
    closeNotifyModal();
  }
}

function copyRemindCode(code, btnElement) {
  navigator.clipboard.writeText(code).then(() => {
    const originalText = btnElement.innerHTML;
    btnElement.innerHTML = "✓ Copied!";
    setTimeout(() => {
      btnElement.innerHTML = originalText;
    }, 1800);
  });
}