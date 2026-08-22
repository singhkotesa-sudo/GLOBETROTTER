/* ============================================
   GLOBETROTTER — MY TRIPS
   ============================================ */

let allUserTrips = [];
let activeFilter = 'all';
let searchQuery = '';

document.addEventListener('DOMContentLoaded', async () => {
  const user = UserStore.getCurrent();
  if (!user) return;

  try { allUserTrips = await TripStore.allForUser(); renderTrips(); } catch (err) { showToast(err.message || 'Unable to load your trips.', 'danger'); }

  document.getElementById('trip-search').addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderTrips();
  });

  document.getElementById('filter-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-tab');
    if (!btn) return;
    document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('is-active'));
    btn.classList.add('is-active');
    activeFilter = btn.dataset.filter;
    renderTrips();
  });

  document.getElementById('my-trips-grid').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action="delete-trip"]');
    if (!btn) return;
    const tripId = btn.dataset.tripId;
    const trip = allUserTrips.find(item => item.id === tripId);
    confirmAction({
      title: 'Delete this trip?',
      message: `"${trip.name}" and its full itinerary will be permanently removed. This cannot be undone.`,
      confirmLabel: 'Delete Trip',
      danger: true,
      onConfirm: async () => {
        try {
          await TripStore.delete(tripId);
          showToast('Trip deleted.', 'success');
          const user = UserStore.getCurrent();
          allUserTrips = await TripStore.allForUser();
          renderTrips();
        } catch (err) {
          showToast(err.message || 'Unable to delete trip.', 'danger');
        }
      }
    });
  });
});

function matchesFilter(trip) {
  if (activeFilter === 'all') return true;
  const status = tripStatus(trip).label.toLowerCase().replace(' ', '-');
  return status === activeFilter;
}

function matchesSearch(trip) {
  if (!searchQuery) return true;
  return trip.name.toLowerCase().includes(searchQuery) ||
    trip.description.toLowerCase().includes(searchQuery);
}

function renderTrips() {
  const grid = document.getElementById('my-trips-grid');
  const empty = document.getElementById('trips-empty');
  grid.innerHTML = '';

  const filtered = allUserTrips.filter(t => matchesFilter(t) && matchesSearch(t));

  if (allUserTrips.length === 0) {
    empty.hidden = false;
    grid.hidden = true;
    document.getElementById('trips-empty-title').textContent = 'No trips yet';
    document.getElementById('trips-empty-text').textContent = 'Plan your first trip to start building an itinerary.';
    return;
  }

  if (filtered.length === 0) {
    empty.hidden = false;
    grid.hidden = true;
    document.getElementById('trips-empty-title').textContent = 'No matching trips';
    document.getElementById('trips-empty-text').textContent = 'Try a different search term or filter.';
    return;
  }

  empty.hidden = true;
  grid.hidden = false;

  filtered.forEach(trip => {
    grid.appendChild(renderTripTicket(trip, { showManageActions: true }));
  });
}
