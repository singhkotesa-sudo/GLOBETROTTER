/* ============================================
   GLOBETROTTER — SHARED TRIP TICKET CARD
   Renders a "boarding pass" style card for a trip.
   Used on dashboard.html and my-trips.html
   ============================================ */

function tripStatus(trip) {
  const today = new Date().toISOString().slice(0, 10);
  if (trip.endDate < today) return { label: 'Completed', className: 'badge' };
  if (trip.startDate <= today && trip.endDate >= today) return { label: 'In progress', className: 'badge-gold' };
  return { label: 'Upcoming', className: 'badge-coral' };
}

function renderTripTicket(trip, options) {
  options = options || {};
  const showManageActions = options.showManageActions !== false;
  const status = tripStatus(trip);
  const days = tripDayCount(trip.startDate, trip.endDate);
  const stopCount = trip.stops.length;

  const wrapper = document.createElement('article');
  wrapper.className = 'ticket';
  wrapper.dataset.tripId = trip.id;

  wrapper.innerHTML = `
    <div class="ticket-main">
      <div class="ticket-route">
        <span class="badge ${status.className}">${status.label}</span>
        &nbsp;&middot;&nbsp; ${stopCount} stop${stopCount === 1 ? '' : 's'}
      </div>
      <h3 class="ticket-name">${escapeHtml(trip.name)}</h3>
      <div class="ticket-dates">${formatDate(trip.startDate)} &rarr; ${formatDate(trip.endDate)}</div>
      <p class="ticket-desc">${escapeHtml(trip.description) || 'No description added yet.'}</p>
      <div class="ticket-actions">
        <a class="btn btn-outline btn-sm" href="itinerary-view.html?tripId=${trip.id}">View Itinerary</a>
        <a class="btn btn-ghost btn-sm" href="itinerary-builder.html?tripId=${trip.id}">Edit Itinerary</a>
        ${showManageActions ? `
          <a class="btn btn-ghost btn-sm" href="create-trip.html?tripId=${trip.id}">Edit Details</a>
          <button class="btn btn-danger btn-sm" type="button" data-action="delete-trip" data-trip-id="${trip.id}">Delete</button>
        ` : ''}
      </div>
    </div>
    <div class="ticket-stub ticket-perforation">
      <span class="stub-num">${days}</span>
      <span class="stub-label">Day${days === 1 ? '' : 's'}</span>
    </div>
  `;
  return wrapper;
}
