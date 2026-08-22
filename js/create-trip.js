/* ============================================
   GLOBETROTTER — CREATE / EDIT TRIP
   ============================================ */

let selectedCover = 0;

document.addEventListener('DOMContentLoaded', async () => {
  const user = UserStore.getCurrent();
  if (!user) return;

  renderCoverSwatches();

  const tripId = getQueryParam('tripId');
  let editingTrip = null;
  try {
    editingTrip = tripId ? await TripStore.getTripById(tripId) : null;
  } catch (err) {
    showToast(err.message || 'Unable to load this trip.', 'danger');
    return;
  }

  if (editingTrip) {
    document.getElementById('form-eyebrow').textContent = 'Edit Trip';
    document.getElementById('form-title').textContent = 'Edit trip details';
    document.getElementById('trip-submit-btn').textContent = 'Save Changes';
    document.getElementById('trip-name').value = editingTrip.name;
    document.getElementById('trip-start').value = editingTrip.startDate;
    document.getElementById('trip-end').value = editingTrip.endDate;
    document.getElementById('trip-description').value = editingTrip.description;
    selectCover(editingTrip.coverIndex || 0);
  }

  document.getElementById('trip-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await handleSubmit(user.id, editingTrip);
  });
});

function renderCoverSwatches() {
  const wrap = document.getElementById('cover-swatches');
  wrap.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cover-swatch' + (i === selectedCover ? ' is-selected' : '');
    btn.dataset.cover = String(i);
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', i === selectedCover ? 'true' : 'false');
    btn.setAttribute('aria-label', 'Cover style ' + (i + 1));
    btn.addEventListener('click', () => selectCover(i));
    wrap.appendChild(btn);
  }
}

function selectCover(index) {
  selectedCover = index;
  document.querySelectorAll('.cover-swatch').forEach(el => {
    const isSelected = Number(el.dataset.cover) === index;
    el.classList.toggle('is-selected', isSelected);
    el.setAttribute('aria-checked', isSelected ? 'true' : 'false');
  });
}

async function handleSubmit(userId, editingTrip) {
  const errorBanner = document.getElementById('trip-error');
  errorBanner.classList.remove('is-visible');

  const nameField = document.getElementById('field-name');
  const startField = document.getElementById('field-start');
  const endField = document.getElementById('field-end');
  [nameField, startField, endField].forEach(clearFieldError);

  const name = document.getElementById('trip-name').value.trim();
  const startDate = document.getElementById('trip-start').value;
  const endDate = document.getElementById('trip-end').value;
  const description = document.getElementById('trip-description').value;

  let valid = true;
  if (name.length < 2) {
    setFieldError(nameField, 'Give your trip a name.');
    valid = false;
  }
  if (!startDate) {
    setFieldError(startField, 'Choose a start date.');
    valid = false;
  }
  if (!endDate || (startDate && endDate < startDate)) {
    setFieldError(endField, 'End date must be on or after the start date.');
    valid = false;
  }
  if (!valid) return;

  const submit = document.getElementById('trip-submit-btn');
  submit.disabled = true;
  try {
    if (editingTrip) {
      await TripStore.update(editingTrip.id, { name, startDate, endDate, description, coverIndex: selectedCover });
      showToast('Trip details updated.', 'success');
      window.location.href = 'my-trips.html';
    } else {
      const trip = await TripStore.create({ userId, name, startDate, endDate, description, coverIndex: selectedCover });
      showToast('Trip created — let\'s build the itinerary.', 'success');
      window.location.href = `itinerary-builder.html?tripId=${trip.id}`;
    }
  } catch (err) {
    errorBanner.textContent = err.message || 'Unable to save this trip right now.';
    errorBanner.classList.add('is-visible');
  } finally {
    submit.disabled = false;
  }
}
