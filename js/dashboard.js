/* ============================================
   GLOBETROTTER — DASHBOARD
   ============================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const user = UserStore.getCurrent();
  if (!user) return;

  document.getElementById('welcome-heading').textContent = `Welcome back, ${user.name.split(' ')[0]}`;

  try {
    const trips = await TripStore.allForUser();
    renderStats(trips);
    renderRecentTrips(trips);
    attachDeleteHandler();
  } catch (err) { showToast(err.message || 'Unable to load your trips.', 'danger'); }
});

function renderStats(trips) {
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = trips.filter(t => t.endDate >= today).length;
  const totalBudget = trips.reduce((sum, t) => sum + TripStore.totalCost(t), 0);
  const totalStops = trips.reduce((sum, t) => sum + t.stops.length, 0);

  const statRow = document.getElementById('stat-row');
  statRow.innerHTML = `
    <div class="stat-box">
      <div class="stat-label">Total Trips</div>
      <div class="stat-value">${trips.length}</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Upcoming / Active</div>
      <div class="stat-value">${upcoming}</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Stops Planned</div>
      <div class="stat-value">${totalStops}</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Total Planned Budget</div>
      <div class="stat-value">${formatCurrency(totalBudget)}</div>
    </div>
  `;
}

function renderRecentTrips(trips) {
  const grid = document.getElementById('recent-trips-grid');
  const empty = document.getElementById('dash-empty');
  grid.innerHTML = '';

  if (trips.length === 0) {
    empty.hidden = false;
    grid.hidden = true;
    return;
  }

  empty.hidden = true;
  grid.hidden = false;

  const recent = [...trips]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 3);

  recent.forEach(trip => {
    grid.appendChild(renderTripTicket(trip, { showManageActions: true }));
  });
}

function attachDeleteHandler() {
  document.getElementById('recent-trips-grid').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action="delete-trip"]');
    if (!btn) return;
    const tripId = btn.dataset.tripId;
    const trip = (await TripStore.allForUser()).find(item => item.id === tripId);
    confirmAction({
      title: 'Delete this trip?',
      message: `"${trip.name}" and its full itinerary will be permanently removed.`,
      confirmLabel: 'Delete Trip',
      danger: true,
      onConfirm: async () => {
        try {
          await TripStore.delete(tripId);
          showToast('Trip deleted.', 'success');
          const user = UserStore.getCurrent();
          const trips = await TripStore.allForUser();
          renderStats(trips);
          renderRecentTrips(trips);
        } catch (err) {
          showToast(err.message || 'Unable to delete trip.', 'danger');
        }
      }
    });
  });
}
