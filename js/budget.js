/* ============================================
   GLOBETROTTER — TRIP BUDGET
   ============================================ */

let budgetTrip = null;

const CATEGORY_COLORS = {
  Transport: '#D9A441',
  Stay: '#4C8C8B',
  Food: '#E4572E',
  Activities: '#0F3D42',
  Other: '#8A6414'
};

document.addEventListener('DOMContentLoaded', async () => {
  const user = UserStore.getCurrent();
  if (!user) return;

  const tripId = getQueryParam('tripId');
  try {
    budgetTrip = tripId ? await TripStore.getTripById(tripId) : null;
  } catch (err) {
    showToast(err.message || 'Unable to load this budget.', 'danger');
    return;
  }

  if (!budgetTrip || String(budgetTrip.userId) !== String(user.id)) {
    showToast('That trip could not be found.', 'danger');
    window.location.href = 'my-trips.html';
    return;
  }

  document.getElementById('trip-title').textContent = `${budgetTrip.name} — Budget`;
  document.getElementById('trip-subtitle').textContent =
    `${formatDate(budgetTrip.startDate)} \u2192 ${formatDate(budgetTrip.endDate)}`;
  document.getElementById('view-itinerary-link').href = `itinerary-view.html?tripId=${budgetTrip.id}`;

  populateForm();
  renderSummary();

  renderActivitiesBreakdown();

  document.getElementById('budget-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveBudget();
  });

  ['budget-transport', 'budget-stay', 'budget-food', 'budget-other'].forEach(id => {
    document.getElementById(id).addEventListener('input', renderSummaryFromForm);
  });
});

function populateForm() {
  const b = budgetTrip.budget || { transport: 0, stay: 0, food: 0, other: 0 };
  document.getElementById('budget-transport').value = b.transport || '';
  document.getElementById('budget-stay').value = b.stay || '';
  document.getElementById('budget-food').value = b.food || '';
  document.getElementById('budget-other').value = b.other || '';
  document.getElementById('budget-activities-display').value = formatCurrency(TripStore.activitiesCost(budgetTrip));
}

function readFormValues() {
  const values = {};
  for (const key of ['transport', 'stay', 'food', 'other']) {
    const raw = document.getElementById(`budget-${key}`).value;
    if (raw !== '' && (!Number.isFinite(Number(raw)) || Number(raw) < 0)) throw new Error('Budget amounts must be non-negative numbers.');
    values[key] = raw === '' ? 0 : Number(raw);
  }
  return values;
}

async function saveBudget() {
  const submit = document.querySelector('#budget-form button[type="submit"]');
  submit.disabled = true;
  try {
    const values = readFormValues();
    await TripStore.update(budgetTrip.id, { budget: values });
    budgetTrip = await TripStore.getTripById(budgetTrip.id);
    renderSummary();
    renderActivitiesBreakdown();
    showToast('Budget saved.', 'success');
  } catch (err) {
    showToast(err.message || 'Unable to save budget.', 'danger');
  } finally {
    submit.disabled = false;
  }
}

function renderSummaryFromForm() {
  const values = {};
  for (const key of ['transport', 'stay', 'food', 'other']) {
    const raw = document.getElementById(`budget-${key}`).value;
    values[key] = raw === '' || !Number.isFinite(Number(raw)) || Number(raw) < 0 ? 0 : Number(raw);
  }
  const activities = TripStore.activitiesCost(budgetTrip);
  renderSummaryWithValues(values, activities);
}

function renderSummary() {
  const activities = TripStore.activitiesCost(budgetTrip);
  const b = budgetTrip.budget || { transport: 0, stay: 0, food: 0, other: 0 };
  renderSummaryWithValues(b, activities);
}

function renderSummaryWithValues(values, activitiesCost) {
  const total = (Number(values.transport) || 0) + (Number(values.stay) || 0) +
    (Number(values.food) || 0) + (Number(values.other) || 0) + activitiesCost;
  const days = tripDayCount(budgetTrip.startDate, budgetTrip.endDate) || 1;

  document.getElementById('total-cost-display').textContent = formatCurrency(total);
  document.getElementById('per-day-display').textContent = formatCurrency(total / days);

  const categories = [
    { label: 'Transport', value: Number(values.transport) || 0 },
    { label: 'Stay', value: Number(values.stay) || 0 },
    { label: 'Food', value: Number(values.food) || 0 },
    { label: 'Activities', value: activitiesCost },
    { label: 'Other', value: Number(values.other) || 0 }
  ];
  const max = Math.max(1, ...categories.map(c => c.value));

  const barsWrap = document.getElementById('budget-bars');
  barsWrap.innerHTML = categories.map(cat => `
    <div class="bar-row">
      <span>${cat.label}</span>
      <div class="bar-track">
        <div class="bar-fill" data-color="${cat.label}" style-width="${Math.round((cat.value / max) * 100)}"></div>
      </div>
      <span class="bar-amount">${formatCurrency(cat.value)}</span>
    </div>
  `).join('');

  // apply computed widths and colors via JS (kept out of the HTML string to avoid inline style attributes)
  barsWrap.querySelectorAll('.bar-fill').forEach(el => {
    const pct = el.getAttribute('style-width');
    el.removeAttribute('style-width');
    el.style.setProperty('--bar-pct', pct + '%');
    el.classList.add('bar-fill-animated');
    const color = CATEGORY_COLORS[el.dataset.color];
    if (color) el.style.setProperty('--bar-color', color);
  });
}

/* ------------------ Activities breakdown ------------------ */
function renderActivitiesBreakdown() {
  const wrap = document.getElementById('activities-list');
  if (!wrap) return;
  const trip = budgetTrip;
  if (!trip) { wrap.innerHTML = '<p class="muted">No trip data.</p>'; return; }
  const rows = [];
  trip.stops.forEach(stop => {
    stop.activities.forEach(act => {
      rows.push({ stopId: stop.id, stopName: escapeHtml(stop.city || stop.country || 'Stop'), actId: act.id, name: act.name, cost: Number(act.cost) || 0, day: act.day });
    });
  });
  if (rows.length === 0) { wrap.innerHTML = '<p class="muted">No activities in itinerary.</p>'; return; }
  wrap.innerHTML = rows.map(r => `
    <div class="activity-row" data-stop="${r.stopId}" data-act="${r.actId}">
      <div class="activity-meta"><strong>${escapeHtml(r.name)}</strong> <span class="muted">(${r.stopName}${r.day? ' • '+r.day: ''})</span></div>
      <div class="activity-actions">
        <input type="number" class="activity-cost" value="${r.cost.toFixed(2)}" step="0.01" min="0">
        <button class="btn btn-small btn-outline activity-save">Save</button>
        <button class="btn btn-small btn-danger activity-remove">Remove</button>
      </div>
    </div>
  `).join('');

  // attach handlers
  wrap.querySelectorAll('.activity-save').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const row = e.target.closest('.activity-row');
      const stopId = row.dataset.stop; const actId = row.dataset.act;
      const input = row.querySelector('.activity-cost');
      if (input.value === '' || !Number.isFinite(Number(input.value)) || Number(input.value) < 0) { showToast('Cost must be a non-negative number.', 'danger'); return; }
      const val = Number(input.value);
      btn.disabled = true;
      try {
        await updateActivityCost(budgetTrip.id, stopId, actId, val);
      } catch (err) {
        showToast(err.message || 'Unable to update the activity cost.', 'danger');
      } finally {
        btn.disabled = false;
      }
    });
  });
  wrap.querySelectorAll('.activity-remove').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const row = e.target.closest('.activity-row');
      const stopId = row.dataset.stop; const actId = row.dataset.act;
      confirmAction({ title: 'Remove this activity?', message: 'This activity will be removed from your itinerary.', confirmLabel: 'Remove Activity', danger: true, onConfirm: async () => {
        try {
          budgetTrip = await TripStore.removeActivity(budgetTrip.id, stopId, actId);
          renderActivitiesBreakdown(); renderSummary();
          showToast('Activity removed.', 'success');
        } catch (err) {
          showToast(err.message || 'Unable to remove activity.', 'danger');
        }
      }});
    });
  });

  // export button
  const exp = document.getElementById('export-budget-csv');
  if (exp) {
    exp.removeEventListener('click', handleExportClick);
    exp.addEventListener('click', handleExportClick);
  }
}

async function updateActivityCost(tripId, stopId, actId, cost) {
  const trip = await TripStore.getTripById(tripId);
  if (!trip) return;
  const stop = trip.stops.find(s => String(s.id) === String(stopId));
  if (!stop) return;
  const act = stop.activities.find(a => String(a.id) === String(actId));
  if (!act) return;
  budgetTrip = await TripStore.updateActivity(tripId, stopId, actId, { cost: Number(cost) });
  document.getElementById('budget-activities-display').value = formatCurrency(TripStore.activitiesCost(budgetTrip));
  renderSummary();
  showToast('Activity cost updated.', 'success');
}

function handleExportClick() {
  const trip = budgetTrip;
  if (!trip) return;
  const lines = [ ['Trip','Category','Item','Amount'] ];
  // budget categories
  const b = trip.budget || { transport:0,stay:0,food:0,other:0 };
  lines.push([trip.name, 'Transport', 'Transport', b.transport || 0]);
  lines.push([trip.name, 'Stay', 'Stay', b.stay || 0]);
  lines.push([trip.name, 'Food', 'Food', b.food || 0]);
  lines.push([trip.name, 'Other', 'Other', b.other || 0]);
  // activities
  trip.stops.forEach(stop => {
    stop.activities.forEach(act => {
      lines.push([trip.name, 'Activities', `${act.name} @ ${stop.city||stop.country||''}`, act.cost || 0]);
    });
  });
  const csv = lines.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `${trip.name.replace(/\s+/g,'_')}_budget.csv`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}
