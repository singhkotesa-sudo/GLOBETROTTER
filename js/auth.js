/* ============================================
   GLOBETROTTER — AUTH FORMS
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
  initLoginForm();
  initSignupForm();
  if (getQueryParam('reason') === 'session-expired') {
    const banner = document.getElementById('login-error');
    if (banner) {
      banner.textContent = 'Your session has expired. Please log in again.';
      banner.classList.add('is-visible');
    }
  }
});

function initLoginForm() {
  const form = document.getElementById('login-form');
  if (!form) return;

  const errorBanner = document.getElementById('login-error');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBanner.classList.remove('is-visible');

    const emailField = document.getElementById('field-email');
    const passwordField = document.getElementById('field-password');
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    let valid = true;
    clearFieldError(emailField);
    clearFieldError(passwordField);

    if (!isValidEmail(email)) {
      setFieldError(emailField, 'Enter a valid email address.');
      valid = false;
    }
    if (!password) {
      setFieldError(passwordField, 'Password is required.');
      valid = false;
    }
    if (!valid) return;

    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      await UserStore.login({ email, password });
      window.location.href = 'dashboard.html';
    } catch (err) {
      errorBanner.textContent = err.message || 'Incorrect email or password. Please try again.';
      errorBanner.classList.add('is-visible');
    } finally {
      submit.disabled = false;
    }
  });
}

function initSignupForm() {
  const form = document.getElementById('signup-form');
  if (!form) return;

  const errorBanner = document.getElementById('signup-error');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBanner.classList.remove('is-visible');

    const nameField = document.getElementById('field-name');
    const emailField = document.getElementById('field-email');
    const passwordField = document.getElementById('field-password');
    const confirmField = document.getElementById('field-confirm');

    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const confirm = document.getElementById('signup-confirm').value;

    [nameField, emailField, passwordField, confirmField].forEach(clearFieldError);
    let valid = true;

    if (name.length < 2) {
      setFieldError(nameField, 'Please enter your name.');
      valid = false;
    }
    if (!isValidEmail(email)) {
      setFieldError(emailField, 'Enter a valid email address.');
      valid = false;
    }
    if (password.length < 8) {
      setFieldError(passwordField, 'Password must be at least 8 characters.');
      valid = false;
    }
    if (confirm !== password || !confirm) {
      setFieldError(confirmField, 'Passwords do not match.');
      valid = false;
    }
    if (!valid) return;

    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      await UserStore.register({ name, email, password });
      window.location.href = 'dashboard.html';
    } catch (err) {
      errorBanner.textContent = err.message || 'Unable to create your account right now.';
      errorBanner.classList.add('is-visible');
    } finally {
      submit.disabled = false;
    }
  });
}
