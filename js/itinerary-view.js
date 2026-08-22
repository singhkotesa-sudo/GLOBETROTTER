/* ============================================
   GLOBETROTTER — ITINERARY VIEW (read-only)
   ============================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const user = UserStore.getCurrent();
  if (!user) return;

  const tripId = getQueryParam('tripId');
  let trip = null;
  try {
    trip = tripId ? await TripStore.getTripById(tripId) : null;
  } catch (err) {
    showToast(err.message || 'Unable to load this itinerary.', 'danger');
    return;
  }

  if (!trip || String(trip.userId) !== String(user.id)) {
    showToast('That trip could not be found.', 'danger');
    window.location.href = 'my-trips.html';
    return;
  }

  document.getElementById('trip-title').textContent = trip.name;
  document.getElementById('trip-subtitle').textContent =
    `${formatDate(trip.startDate)} \u2192 ${formatDate(trip.endDate)}`;
  document.getElementById('edit-itinerary-link').href = `itinerary-builder.html?tripId=${trip.id}`;
  document.getElementById('view-budget-link').href = `budget.html?tripId=${trip.id}`;
  document.getElementById('empty-builder-link').href = `itinerary-builder.html?tripId=${trip.id}`;

  renderStats(trip);
  renderTimeline(trip);
});

function renderStats(trip) {
  const totalActivities = trip.stops.reduce((sum, s) => sum + s.activities.length, 0);
  const statRow = document.getElementById('itinerary-stats');
  statRow.innerHTML = `
    <div class="stat-box">
      <div class="stat-label">Trip Length</div>
      <div class="stat-value">${tripDayCount(trip.startDate, trip.endDate)} days</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Stops</div>
      <div class="stat-value">${trip.stops.length}</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Activities Planned</div>
      <div class="stat-value">${totalActivities}</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Activities Cost</div>
      <div class="stat-value">${formatCurrency(TripStore.activitiesCost(trip))}</div>
    </div>
  `;
}

function renderTimeline(trip) {
  const timeline = document.getElementById('timeline');
  const empty = document.getElementById('itinerary-empty');
  timeline.innerHTML = '';

  if (trip.stops.length === 0) {
    empty.hidden = false;
    timeline.hidden = true;
    document.getElementById('itinerary-stats').hidden = true;
    return;
  }
  empty.hidden = true;
  timeline.hidden = false;

  const allDays = eachDateInRange(trip.startDate, trip.endDate);

  allDays.forEach((date, index) => {
    const stopsToday = trip.stops.filter(s => date >= s.startDate && date <= s.endDate);

    const dayRow = document.createElement('div');
    dayRow.className = 'timeline-day';

    let contentHtml = '';
    if (stopsToday.length === 0) {
      contentHtml = '<p class="no-day-activity">No stop scheduled for this day.</p>';
    } else {
      contentHtml = stopsToday.map(stop => {
        const activitiesToday = stop.activities
          .filter(a => a.day === date)
          .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));

        const activitiesHtml = activitiesToday.length
          ? activitiesToday.map(a => `
              <div class="timeline-activity">
                <div class="ta-main">
                  <div>${a.time ? `<span class="ta-time">${escapeHtml(a.time)}</span>` : ''}<span class="ta-name">${escapeHtml(a.name)}</span></div>
                  ${a.notes ? `<div class="ta-notes">${escapeHtml(a.notes)}</div>` : ''}
                </div>
                <span class="ta-cost">${formatCurrency(a.cost)}</span>
              </div>
            `).join('')
          : '<p class="no-day-activity">No activities logged for this stop today.</p>';

        return `
          <div class="timeline-city-group">
            <h4>${escapeHtml(stop.city)}${stop.country ? ', ' + escapeHtml(stop.country) : ''}</h4>
            ${activitiesHtml}
          </div>
        `;
      }).join('');
    }

    dayRow.innerHTML = `
      <div class="timeline-day-label">
        <div class="day-num">Day ${index + 1}</div>
        <div class="day-date">${formatDateShort(date)}</div>
      </div>
      <div class="timeline-day-content">
        ${contentHtml}
      </div>
    `;
    timeline.appendChild(dayRow);
  });
}
