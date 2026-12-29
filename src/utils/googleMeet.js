import { uid } from './helpers.js';

const CLIENT_ID_STORAGE_KEY = 'nta_google_client_id';
const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events';

// Cached access token in memory only (never persisted to localStorage)
let cachedAccessToken = null;
let cachedTokenExpiry = 0;

export function getGoogleClientId() {
  const envId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  if (envId) return envId;
  try {
    return (localStorage.getItem(CLIENT_ID_STORAGE_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function saveGoogleClientId(clientId) {
  const clean = String(clientId || '').trim();
  try {
    if (clean) localStorage.setItem(CLIENT_ID_STORAGE_KEY, clean);
    else localStorage.removeItem(CLIENT_ID_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  // Reset cached token whenever Client ID changes
  cachedAccessToken = null;
  cachedTokenExpiry = 0;
  return clean;
}

export function isEnvClientIdSet() {
  return Boolean((import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim());
}

export function hasActiveGoogleToken() {
  return Boolean(cachedAccessToken && Date.now() < cachedTokenExpiry - 60_000);
}

export function clearGoogleToken() {
  cachedAccessToken = null;
  cachedTokenExpiry = 0;
}

function waitForGoogleScript(timeoutMs = 6000) {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve();
      return;
    }
    const start = Date.now();
    const timer = setInterval(() => {
      if (window.google?.accounts?.oauth2) {
        clearInterval(timer);
        resolve();
      } else if (Date.now() - start >= timeoutMs) {
        clearInterval(timer);
        reject(
          new Error(
            'Google Sign-In script could not load. Please check your internet connection or disable ad-blockers for accounts.google.com.'
          )
        );
      }
    }, 150);
  });
}

export async function requestGoogleAccessToken(clientId, forceConsent = false) {
  if (!clientId) {
    throw new Error('Google OAuth Client ID is missing. Add it in Quick Setup below first.');
  }

  if (!forceConsent && hasActiveGoogleToken()) {
    return cachedAccessToken;
  }

  await waitForGoogleScript();

  return new Promise((resolve, reject) => {
    try {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: CALENDAR_SCOPE,
        callback: (response) => {
          if (response.error) {
            const msg =
              response.error === 'popup_closed_by_user'
                ? 'Google sign-in popup was closed before completing.'
                : response.error_description || response.error;
            reject(new Error(msg));
            return;
          }
          cachedAccessToken = response.access_token;
          cachedTokenExpiry = Date.now() + (Number(response.expires_in) || 3600) * 1000;
          resolve(response.access_token);
        },
        error_callback: (err) => {
          reject(
            new Error(
              err?.type === 'popup_blocked'
                ? 'Browser blocked the Google sign-in popup. Please allow popups for this site.'
                : 'Google sign-in failed. Verify your Client ID and Authorized JavaScript Origin.'
            )
          );
        }
      });

      tokenClient.requestAccessToken({
        prompt: forceConsent || !cachedAccessToken ? 'select_account' : ''
      });
    } catch (e) {
      reject(new Error(e?.message || 'Unable to start Google OAuth flow.'));
    }
  });
}

function buildIsoDateTime(dateStr, timeStr) {
  const safeDate = dateStr || new Date().toISOString().slice(0, 10);
  const safeTime = timeStr && timeStr.includes(':') ? timeStr : '07:00';
  return `${safeDate}T${safeTime}:00`;
}

export async function createGoogleMeetEvent({
  clientId,
  teacherName,
  topic,
  date,
  startTime,
  endTime,
  note
}) {
  const token = await requestGoogleAccessToken(clientId);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';

  const startIso = buildIsoDateTime(date, startTime);
  let endIso = buildIsoDateTime(date, endTime);
  // Ensure end is after start (fallback +45 min if equal/earlier)
  if (endIso <= startIso) {
    const startDateObj = new Date(startIso);
    startDateObj.setMinutes(startDateObj.getMinutes() + 45);
    const pad = (n) => String(n).padStart(2, '0');
    endIso = `${startDateObj.getFullYear()}-${pad(startDateObj.getMonth() + 1)}-${pad(
      startDateObj.getDate()
    )}T${pad(startDateObj.getHours())}:${pad(startDateObj.getMinutes())}:00`;
  }

  const eventPayload = {
    summary: `${teacherName} — ${topic || 'Tajweed Class'}`,
    description: note
      ? `${note}\n\nScheduled via Noor Tajweed Academy portal.`
      : 'Daily Urdu Tajweed class scheduled via Noor Tajweed Academy portal.',
    start: { dateTime: startIso, timeZone },
    end: { dateTime: endIso, timeZone },
    conferenceData: {
      createRequest: {
        requestId: uid('ntameet'),
        conferenceSolutionKey: { type: 'hangoutsMeet' }
      }
    }
  };

  const res = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(eventPayload)
    }
  );

  if (res.status === 401) {
    clearGoogleToken();
    throw new Error('Google session expired. Click Auto-Generate again to reconnect.');
  }

  if (!res.ok) {
    let detail = '';
    try {
      const errBody = await res.json();
      detail = errBody?.error?.message || '';
    } catch {
      // ignore parse failure
    }
    throw new Error(
      detail || `Google Calendar API returned HTTP ${res.status}. Ensure Calendar API is enabled.`
    );
  }

  const created = await res.json();
  const videoEntry = created?.conferenceData?.entryPoints?.find(
    (ep) => ep.entryPointType === 'video' && ep.uri
  );
  const meetUrl = created?.hangoutLink || videoEntry?.uri || '';

  if (!meetUrl) {
    throw new Error(
      'Calendar event was created, but Google did not return a Meet link. Check Google Meet availability for this account.'
    );
  }

  return {
    meetUrl,
    eventUrl: created.htmlLink || '',
    eventId: created.id || '',
    summary: created.summary || ''
  };
}
