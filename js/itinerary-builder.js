/* ============================================
   GLOBETROTTER — ITINERARY BUILDER
   ============================================ */

let currentTrip = null;
let editingStopId = null;

document.addEventListener('DOMContentLoaded', async () => {
  const user = UserStore.getCurrent();
  if (!user) return;

  const tripId = getQueryParam('tripId');
  try {
    currentTrip = tripId ? await TripStore.getTripById(tripId) : null;
  } catch (err) {
    showToast(err.message || 'Unable to load this trip.', 'danger');
    return;
  }

  if (!currentTrip || String(currentTrip.userId) !== String(user.id)) {
    showToast('That trip could not be found.', 'danger');
    window.location.href = 'my-trips.html';
    return;
  }

  renderTripHeader();
  renderStops();
  initStopForm();
  initActivityModal();
});

function renderTripHeader() {
  document.getElementById('trip-title').textContent = currentTrip.name;
  document.getElementById('trip-subtitle').textContent =
    `${formatDate(currentTrip.startDate)} \u2192 ${formatDate(currentTrip.endDate)} \u00b7 ${tripDayCount(currentTrip.startDate, currentTrip.endDate)} days`;
  document.getElementById('view-itinerary-link').href = `itinerary-view.html?tripId=${currentTrip.id}`;
  document.getElementById('view-budget-link').href = `budget.html?tripId=${currentTrip.id}`;

  const startInput = document.getElementById('stop-start');
  const endInput = document.getElementById('stop-end');
  startInput.min = currentTrip.startDate;
  startInput.max = currentTrip.endDate;
  endInput.min = currentTrip.startDate;
  endInput.max = currentTrip.endDate;
}

async function refreshTrip() {
  currentTrip = await TripStore.getTripById(currentTrip.id);
}

/* ============================================
   STOPS
   ============================================ */
function initStopForm() {
  const form = document.getElementById('stop-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorBanner = document.getElementById('stop-error');
    errorBanner.classList.remove('is-visible');

    const cityField = document.getElementById('field-city');
    const startField = document.getElementById('field-stop-start');
    const endField = document.getElementById('field-stop-end');
    [cityField, startField, endField].forEach(clearFieldError);

    const city = document.getElementById('stop-city').value.trim();
    const country = document.getElementById('stop-country').value.trim();
    const startDate = document.getElementById('stop-start').value;
    const endDate = document.getElementById('stop-end').value;

    let valid = true;
    if (!city) {
      setFieldError(cityField, 'Enter a city name.');
      valid = false;
    }
    if (!startDate || startDate < currentTrip.startDate || startDate > currentTrip.endDate) {
      setFieldError(startField, 'Choose an arrival date within the trip range.');
      valid = false;
    }
    if (!endDate || endDate < startDate || endDate > currentTrip.endDate) {
      setFieldError(endField, 'Departure must be on/after arrival and within the trip range.');
      valid = false;
    }
    if (!valid) return;

    try {
      currentTrip = editingStopId ? await TripStore.updateStop(currentTrip.id, editingStopId, { city, country, startDate, endDate }) : await TripStore.addStop(currentTrip.id, { city, country, startDate, endDate });
      renderStops();
      form.reset();
      document.getElementById('stop-start').min = currentTrip.startDate;
      document.getElementById('stop-start').max = currentTrip.endDate;
      document.getElementById('stop-end').min = currentTrip.startDate;
      document.getElementById('stop-end').max = currentTrip.endDate;
      showToast(editingStopId ? 'Stop updated.' : `${city} added to the itinerary.`, 'success');
      editingStopId = null;
      document.getElementById('stop-form-title').textContent = 'Add a city / stop';
      document.getElementById('stop-submit').textContent = 'Add Stop';
      document.getElementById('stop-cancel-edit').hidden = true;
    } catch (err) {
      errorBanner.textContent = err.message || 'Unable to add this stop.';
      errorBanner.classList.add('is-visible');
    }
  });
  document.getElementById('stop-cancel-edit').addEventListener('click', () => { editingStopId = null; form.reset(); document.getElementById('stop-form-title').textContent = 'Add a city / stop'; document.getElementById('stop-submit').textContent = 'Add Stop'; document.getElementById('stop-cancel-edit').hidden = true; });
}

function renderStops() {
  const list = document.getElementById('stops-list');
  const empty = document.getElementById('stops-empty');
  list.innerHTML = '';

  if (currentTrip.stops.length === 0) {
    empty.hidden = false;
    list.hidden = true;
    return;
  }
  empty.hidden = true;
  list.hidden = false;

  const sortedStops = [...currentTrip.stops].sort((a, b) => a.startDate.localeCompare(b.startDate));

  sortedStops.forEach(stop => {
    const card = document.createElement('div');
    card.className = 'stop-card';

    const activitiesHtml = stop.activities.length
      ? [...stop.activities]
          .sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time))
          .map(a => `
            <div class="activity-row" data-activity-id="${a.id}">
              <span class="activity-day-badge">${formatDateShort(a.day)}</span>
              <div class="activity-info">
                <div class="activity-name">${escapeHtml(a.name)}</div>
                <div class="activity-meta">${escapeHtml(a.category)}${a.time ? ' &middot; ' + escapeHtml(a.time) : ''}</div>
              </div>
              <span class="activity-cost">${formatCurrency(a.cost)}</span>
              <button class="btn btn-ghost btn-sm" type="button" data-action="edit-activity" data-stop-id="${stop.id}" data-activity-id="${a.id}">Edit</button>
              <button class="btn btn-ghost btn-sm" type="button" data-action="delete-activity" data-stop-id="${stop.id}" data-activity-id="${a.id}" aria-label="Remove activity">&times;</button>
            </div>
          `).join('')
      : '<p class="no-activities">No activities added for this stop yet.</p>';

    card.innerHTML = `
      <div class="stop-card-head">
        <div class="stop-card-title">
          <h4>${escapeHtml(stop.city)}${stop.country ? ', ' + escapeHtml(stop.country) : ''}</h4>
          <span class="stop-card-dates">${formatDateShort(stop.startDate)} &rarr; ${formatDateShort(stop.endDate)}</span>
        </div>
        <div class="stop-card-actions">
          <button class="btn btn-accent btn-sm" type="button" data-action="add-activity" data-stop-id="${stop.id}">+ Activity</button>
          <button class="btn btn-ghost btn-sm" type="button" data-action="edit-stop" data-stop-id="${stop.id}">Edit Stop</button>
          <button class="btn btn-danger btn-sm" type="button" data-action="delete-stop" data-stop-id="${stop.id}">Remove Stop</button>
        </div>
      </div>
      <div class="stop-card-body">
        ${activitiesHtml}
      </div>
    `;
      list.appendChild(card);
  });

  list.onclick = handleStopListClick;
}

async function handleStopListClick(e) {
  const addBtn = e.target.closest('[data-action="add-activity"]');
  if (addBtn) {
    openActivityModal(addBtn.dataset.stopId);
    return;
  }
  const editStopBtn = e.target.closest('[data-action="edit-stop"]');
  if (editStopBtn) { const stop = currentTrip.stops.find(item => item.id === editStopBtn.dataset.stopId); if (!stop) return; editingStopId = stop.id; document.getElementById('stop-city').value = stop.city; document.getElementById('stop-country').value = stop.country || ''; document.getElementById('stop-start').value = stop.startDate; document.getElementById('stop-end').value = stop.endDate; document.getElementById('stop-form-title').textContent = `Edit ${stop.city}`; document.getElementById('stop-submit').textContent = 'Save Stop'; document.getElementById('stop-cancel-edit').hidden = false; return; }
  const editActivityBtn = e.target.closest('[data-action="edit-activity"]');
  if (editActivityBtn) { openActivityModal(editActivityBtn.dataset.stopId, editActivityBtn.dataset.activityId); return; }

  const delStopBtn = e.target.closest('[data-action="delete-stop"]');
  if (delStopBtn) {
    const stopId = delStopBtn.dataset.stopId;
    const stop = currentTrip.stops.find(s => String(s.id) === String(stopId));
    confirmAction({
      title: 'Remove this stop?',
      message: `Removing "${stop.city}" will also delete its ${stop.activities.length} activit${stop.activities.length === 1 ? 'y' : 'ies'}.`,
      confirmLabel: 'Remove Stop',
      danger: true,
      onConfirm: async () => {
        try {
          await TripStore.removeStop(currentTrip.id, stopId);
          await refreshTrip();
          renderStops();
          showToast('Stop removed.', 'success');
        } catch (err) {
          showToast(err.message || 'Unable to remove stop.', 'danger');
        }
      }
    });
    return;
  }

  const delActBtn = e.target.closest('[data-action="delete-activity"]');
  if (delActBtn) {
    const { stopId, activityId } = delActBtn.dataset;
    try {
      await TripStore.removeActivity(currentTrip.id, stopId, activityId);
      await refreshTrip();
      renderStops();
      showToast('Activity removed.', 'success');
    } catch (err) {
      showToast(err.message || 'Unable to remove activity.', 'danger');
    }
  }
}

/* ============================================
   ACTIVITY MODAL
   ============================================ */
function initActivityModal() {
  const overlay = document.getElementById('activity-modal');
  const form = document.getElementById('activity-form');

  document.getElementById('activity-modal-cancel').addEventListener('click', closeActivityModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeActivityModal();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errorBanner = document.getElementById('activity-error');
    errorBanner.classList.remove('is-visible');

    const nameField = document.getElementById('field-activity-name');
    const dayField = document.getElementById('field-activity-day');
    const costField = document.getElementById('field-activity-cost');
    [nameField, dayField, costField].forEach(clearFieldError);

    const stopId = document.getElementById('activity-stop-id').value;
    const name = document.getElementById('activity-name').value.trim();
    const day = document.getElementById('activity-day').value;
    const time = document.getElementById('activity-time').value;
    const category = document.getElementById('activity-category').value;
    const cost = document.getElementById('activity-cost').value;
    const notes = document.getElementById('activity-notes').value;

    let valid = true;
    if (!name) {
      setFieldError(nameField, 'Enter an activity name.');
      valid = false;
    }
    if (!day) {
      setFieldError(dayField, 'Choose a day.');
      valid = false;
    }
    if (cost !== '' && Number(cost) < 0) {
      setFieldError(costField, 'Cost cannot be negative.');
      valid = false;
    }
    if (!valid) return;

    try {
      const activityId = document.getElementById('activity-id').value;
      currentTrip = activityId ? await TripStore.updateActivity(currentTrip.id, stopId, activityId, { name, day, time, category, cost: cost === '' ? 0 : Number(cost), notes }) : await TripStore.addActivity(currentTrip.id, stopId, { name, day, time, category, cost: cost === '' ? 0 : Number(cost), notes });
      renderStops();
      closeActivityModal();
      showToast(activityId ? 'Activity updated.' : 'Activity added.', 'success');
    } catch (err) {
      errorBanner.textContent = err.message || 'Unable to add this activity.';
      errorBanner.classList.add('is-visible');
    }
  });
}

function openActivityModal(stopId, activityId = '') {
  const stop = currentTrip.stops.find(s => s.id === stopId);
  if (!stop) return;

  document.getElementById('activity-form').reset();
  document.getElementById('activity-error').classList.remove('is-visible');
  ['field-activity-name', 'field-activity-day', 'field-activity-cost'].forEach(id => {
    document.getElementById(id).classList.remove('has-error');
  });

  document.getElementById('activity-stop-id').value = stopId;
  document.getElementById('activity-id').value = activityId;
  document.getElementById('activity-modal-stop-label').textContent =
    `${stop.city}${stop.country ? ', ' + stop.country : ''} \u00b7 ${formatDateShort(stop.startDate)} \u2192 ${formatDateShort(stop.endDate)}`;

  const daySelect = document.getElementById('activity-day');
  daySelect.innerHTML = '';
  eachDateInRange(stop.startDate, stop.endDate).forEach(date => {
    const opt = document.createElement('option');
    opt.value = date;
    opt.textContent = formatDateShort(date);
    daySelect.appendChild(opt);
  });
  const item = stop.activities.find(activity => activity.id === activityId);
  document.getElementById('activity-modal-title').textContent = item ? 'Edit activity' : 'Add activity';
  document.getElementById('activity-submit').textContent = item ? 'Save Activity' : 'Add Activity';
  if (item) { document.getElementById('activity-name').value = item.name; document.getElementById('activity-day').value = item.day; document.getElementById('activity-time').value = item.time || ''; document.getElementById('activity-category').value = item.category || 'General'; document.getElementById('activity-cost').value = item.cost ?? ''; document.getElementById('activity-notes').value = item.notes || ''; }

  document.getElementById('activity-modal').classList.add('is-open');
}

function closeActivityModal() {
  document.getElementById('activity-modal').classList.remove('is-open');
}
