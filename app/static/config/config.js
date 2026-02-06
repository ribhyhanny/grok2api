let apiKey = '';
let currentConfig = {};
const byId = (id) => document.getElementById(id);
const NUMERIC_FIELDS = new Set([
  'timeout',
  'max_retry',
  'retry_backoff_base',
  'retry_backoff_factor',
  'retry_backoff_max',
  'retry_budget',
  'refresh_interval_hours',
  'super_refresh_interval_hours',
  'fail_threshold',
  'limit_mb',
  'save_delay_ms',
  'assets_max_concurrent',
  'media_max_concurrent',
  'usage_max_concurrent',
  'assets_delete_batch_size',
  'assets_batch_size',
  'assets_max_tokens',
  'usage_batch_size',
  'usage_max_tokens',
  'reload_interval_sec',
  'stream_idle_timeout',
  'video_idle_timeout',
  'nsfw_max_concurrent',
  'nsfw_batch_size',
  'nsfw_max_tokens'
]);

const LOCALE_MAP = {
  "app": {
    "label": "App Settings",
    "api_key": { title: "API Key", desc: "Token for calling the Grok2API service (optional)." },
    "app_key": { title: "Admin Password", desc: "Password for the Grok2API admin panel (required)." },
    "app_url": { title: "App URL", desc: "External access URL for the Grok2API service, used for file link access." },
    "image_format": { title: "Image Format", desc: "Generated image format (url or base64)." },
    "video_format": { title: "Video Format", desc: "Generated video format (html or url; url is a processed link)." }
  },
  "grok": {
    "label": "Grok Settings",
    "temporary": { title: "Temporary Chat", desc: "Whether to enable temporary chat mode." },
    "stream": { title: "Streaming Response", desc: "Whether to enable streaming output by default." },
    "thinking": { title: "Chain of Thought", desc: "Whether to enable model chain-of-thought output." },
    "dynamic_statsig": { title: "Dynamic Fingerprint", desc: "Whether to enable dynamic Statsig value generation." },
    "filter_tags": { title: "Filter Tags", desc: "Automatically filter special tags in Grok responses." },
    "timeout": { title: "Timeout", desc: "Timeout for Grok service requests (seconds)." },
    "base_proxy_url": { title: "Base Proxy URL", desc: "Base proxy address for requests to the Grok website." },
    "asset_proxy_url": { title: "Asset Proxy URL", desc: "Proxy address for static resources (images/videos) from the Grok website." },
    "cf_clearance": { title: "CF Clearance", desc: "Cloudflare verification cookie for passing Cloudflare checks." },
    "max_retry": { title: "Max Retries", desc: "Maximum number of retries when Grok service requests fail." },
    "retry_status_codes": { title: "Retry Status Codes", desc: "List of HTTP status codes that trigger a retry." },
    "retry_backoff_base": { title: "Backoff Base", desc: "Base delay for retry backoff (seconds)." },
    "retry_backoff_factor": { title: "Backoff Factor", desc: "Exponential multiplier for retry backoff." },
    "retry_backoff_max": { title: "Backoff Max", desc: "Maximum delay for a single retry wait (seconds)." },
    "retry_budget": { title: "Backoff Budget", desc: "Maximum total retry time for a single request (seconds)." },
    "stream_idle_timeout": { title: "Stream Idle Timeout", desc: "Streaming response idle timeout (seconds); connection is dropped when exceeded." },
    "video_idle_timeout": { title: "Video Idle Timeout", desc: "Video generation idle timeout (seconds); connection is dropped when exceeded." }
  },
  "token": {
    "label": "Token Pool Settings",
    "auto_refresh": { title: "Auto Refresh", desc: "Whether to enable automatic token refresh." },
    "refresh_interval_hours": { title: "Refresh Interval", desc: "Token refresh interval (hours)." },
    "super_refresh_interval_hours": { title: "Super Refresh Interval", desc: "Super token refresh interval (hours)." },
    "fail_threshold": { title: "Fail Threshold", desc: "Number of consecutive failures before a token is marked as unavailable." },
    "save_delay_ms": { title: "Save Delay", desc: "Delay for batching token changes before writing (milliseconds)." },
    "reload_interval_sec": { title: "Consistency Reload", desc: "Token state reload interval for multi-worker scenarios (seconds)." }
  },
  "cache": {
    "label": "Cache Settings",
    "enable_auto_clean": { title: "Auto Clean", desc: "Whether to enable automatic cache cleanup; when enabled, old entries are reclaimed at the limit." },
    "limit_mb": { title: "Cleanup Threshold", desc: "Cache size threshold (MB); cleanup is triggered when exceeded." }
  },
  "performance": {
    "label": "Concurrency & Performance",
    "media_max_concurrent": { title: "Media Max Concurrent", desc: "Max concurrent requests for video/media generation. Recommended: 50." },
    "nsfw_max_concurrent": { title: "NSFW Enable Max Concurrent", desc: "Max concurrent requests when batch-enabling NSFW mode. Recommended: 10." },
    "nsfw_batch_size": { title: "NSFW Enable Batch Size", desc: "Batch size for enabling NSFW mode. Recommended: 50." },
    "nsfw_max_tokens": { title: "NSFW Enable Max Tokens", desc: "Max number of tokens per batch NSFW enable to prevent accidental operations. Recommended: 1000." },
    "usage_max_concurrent": { title: "Token Refresh Max Concurrent", desc: "Max concurrent requests when batch-refreshing token usage. Recommended: 25." },
    "usage_batch_size": { title: "Token Refresh Batch Size", desc: "Batch size for refreshing token usage. Recommended: 50." },
    "usage_max_tokens": { title: "Token Refresh Max Tokens", desc: "Max number of tokens per batch usage refresh. Recommended: 1000." },
    "assets_max_concurrent": { title: "Assets Max Concurrent", desc: "Max concurrent requests when batch finding/deleting assets. Recommended: 25." },
    "assets_batch_size": { title: "Assets Batch Size", desc: "Batch size for finding/deleting assets. Recommended: 10." },
    "assets_max_tokens": { title: "Assets Max Tokens", desc: "Max number of tokens per batch asset find/delete. Recommended: 1000." },
    "assets_delete_batch_size": { title: "Assets Per-Account Delete Batch", desc: "Batch concurrency for deleting assets per account. Recommended: 10." }
  }
};

const SECTION_ORDER = new Map(Object.keys(LOCALE_MAP).map((key, index) => [key, index]));

function getText(section, key) {
  if (LOCALE_MAP[section] && LOCALE_MAP[section][key]) {
    return LOCALE_MAP[section][key];
  }
  return {
    title: key.replace(/_/g, ' '),
    desc: 'No description available. Please refer to the configuration docs.'
  };
}

function getSectionLabel(section) {
  return (LOCALE_MAP[section] && LOCALE_MAP[section].label) || `${section} Settings`;
}

function sortByOrder(keys, orderMap) {
  if (!orderMap) return keys;
  return keys.sort((a, b) => {
    const ia = orderMap.get(a);
    const ib = orderMap.get(b);
    if (ia !== undefined && ib !== undefined) return ia - ib;
    if (ia !== undefined) return -1;
    if (ib !== undefined) return 1;
    return 0;
  });
}

function setInputMeta(input, section, key) {
  input.dataset.section = section;
  input.dataset.key = key;
}

function createOption(value, text, selectedValue) {
  const option = document.createElement('option');
  option.value = value;
  option.text = text;
  if (selectedValue !== undefined && selectedValue === value) option.selected = true;
  return option;
}

function buildBooleanInput(section, key, val) {
  const label = document.createElement('label');
  label.className = 'relative inline-flex items-center cursor-pointer';

  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = val;
  input.className = 'sr-only peer';
  setInputMeta(input, section, key);

  const slider = document.createElement('div');
  slider.className = "w-9 h-5 bg-[var(--accents-2)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-black";

  label.appendChild(input);
  label.appendChild(slider);

  return { input, node: label };
}

function buildSelectInput(section, key, val, options) {
  const input = document.createElement('select');
  input.className = 'geist-input h-[34px]';
  setInputMeta(input, section, key);
  options.forEach(opt => {
    input.appendChild(createOption(opt.val, opt.text, val));
  });
  return { input, node: input };
}

function buildJsonInput(section, key, val) {
  const input = document.createElement('textarea');
  input.className = 'geist-input font-mono text-xs';
  input.rows = 4;
  input.value = JSON.stringify(val, null, 2);
  setInputMeta(input, section, key);
  input.dataset.type = 'json';
  return { input, node: input };
}

function buildTextInput(section, key, val) {
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'geist-input';
  input.value = val;
  setInputMeta(input, section, key);
  return { input, node: input };
}

function buildSecretInput(section, key, val) {
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'geist-input flex-1 h-[34px]';
  input.value = val;
  setInputMeta(input, section, key);

  const wrapper = document.createElement('div');
  wrapper.className = 'flex items-center gap-2';

  const copyBtn = document.createElement('button');
  copyBtn.className = 'flex-none w-[32px] h-[32px] flex items-center justify-center bg-black text-white rounded-md hover:opacity-80 transition-opacity';
  copyBtn.type = 'button';
  copyBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;
  copyBtn.onclick = () => copyToClipboard(input.value, copyBtn);

  wrapper.appendChild(input);
  wrapper.appendChild(copyBtn);

  return { input, node: wrapper };
}

async function init() {
  apiKey = await ensureApiKey();
  if (apiKey === null) return;
  loadData();
}

async function loadData() {
  try {
    const res = await fetch('/api/v1/admin/config', {
      headers: buildAuthHeaders(apiKey)
    });
    if (res.ok) {
      currentConfig = await res.json();
      renderConfig(currentConfig);
    } else if (res.status === 401) {
      logout();
    }
  } catch (e) {
    showToast('Connection failed', 'error');
  }
}

function renderConfig(data) {
  const container = byId('config-container');
  if (!container) return;
  container.replaceChildren();

  const fragment = document.createDocumentFragment();
  const sections = sortByOrder(Object.keys(data), SECTION_ORDER);

  sections.forEach(section => {
    const items = data[section];
    const localeSection = LOCALE_MAP[section];
    const keyOrder = localeSection ? new Map(Object.keys(localeSection).map((k, i) => [k, i])) : null;

    const card = document.createElement('div');
    card.className = 'config-section';

    const header = document.createElement('div');
    header.innerHTML = `<div class="config-section-title">${getSectionLabel(section)}</div>`;
    card.appendChild(header);

    const grid = document.createElement('div');
    grid.className = 'config-grid';

    const keys = sortByOrder(Object.keys(items), keyOrder);

    keys.forEach(key => {
      const val = items[key];
      const text = getText(section, key);

      // Container
      const fieldCard = document.createElement('div');
      fieldCard.className = 'config-field';

      // Title
      const titleEl = document.createElement('div');
      titleEl.className = 'config-field-title';
      titleEl.textContent = text.title;
      fieldCard.appendChild(titleEl);

      // Description (Muted)
      const descEl = document.createElement('p');
      descEl.className = 'config-field-desc';
      descEl.textContent = text.desc;
      fieldCard.appendChild(descEl);

      // Input Wrapper
      const inputWrapper = document.createElement('div');
      inputWrapper.className = 'config-field-input';

      // Input Logic
      let built;
      if (typeof val === 'boolean') {
        built = buildBooleanInput(section, key, val);
      }
      else if (key === 'image_format') {
        built = buildSelectInput(section, key, val, [
          { val: 'url', text: 'URL' },
          { val: 'base64', text: 'Base64' }
        ]);
      }
      else if (key === 'video_format') {
        built = buildSelectInput(section, key, val, [
          { val: 'html', text: 'HTML' },
          { val: 'url', text: 'URL' }
        ]);
      }
      else if (Array.isArray(val) || typeof val === 'object') {
        built = buildJsonInput(section, key, val);
      }
      else {
        if (key === 'api_key' || key === 'app_key') {
          built = buildSecretInput(section, key, val);
        } else {
          built = buildTextInput(section, key, val);
        }
      }

      if (built) {
        inputWrapper.appendChild(built.node);
      }
      fieldCard.appendChild(inputWrapper);
      grid.appendChild(fieldCard);
    });

    card.appendChild(grid);

    if (grid.children.length > 0) {
      fragment.appendChild(card);
    }
  });

  container.appendChild(fragment);
}

async function saveConfig() {
  const btn = byId('save-btn');
  const originalText = btn.innerText;
  btn.disabled = true;
  btn.innerText = 'Saving...';

  try {
    const newConfig = typeof structuredClone === 'function'
      ? structuredClone(currentConfig)
      : JSON.parse(JSON.stringify(currentConfig));
    const inputs = document.querySelectorAll('input[data-section], textarea[data-section], select[data-section]');

    inputs.forEach(input => {
      const s = input.dataset.section;
      const k = input.dataset.key;
      let val = input.value;

      if (input.type === 'checkbox') {
        val = input.checked;
      } else if (input.dataset.type === 'json') {
        try { val = JSON.parse(val); } catch (e) { throw new Error(`Invalid JSON: ${getText(s, k).title}`); }
      } else if (k === 'app_key' && val.trim() === '') {
        throw new Error('app_key cannot be empty (admin password)');
      } else if (NUMERIC_FIELDS.has(k)) {
        if (val.trim() !== '' && !Number.isNaN(Number(val))) {
          val = Number(val);
        }
      }

      if (!newConfig[s]) newConfig[s] = {};
      newConfig[s][k] = val;
    });

    const res = await fetch('/api/v1/admin/config', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(apiKey)
      },
      body: JSON.stringify(newConfig)
    });

    if (res.ok) {
      btn.innerText = 'Saved';
      showToast('Configuration saved', 'success');
      setTimeout(() => {
        btn.innerText = originalText;
        btn.style.backgroundColor = '';
      }, 2000);
    } else {
      showToast('Save failed', 'error');
    }
  } catch (e) {
    showToast('Error: ' + e.message, 'error');
  } finally {
    if (btn.innerText === 'Saving...') {
      btn.disabled = false;
      btn.innerText = originalText;
    } else {
      btn.disabled = false;
    }
  }
}

async function copyToClipboard(text, btn) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);

    btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
    btn.style.backgroundColor = '#10b981';
    btn.style.borderColor = '#10b981';

    setTimeout(() => {
      btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;
      btn.style.backgroundColor = '';
      btn.style.borderColor = '';
    }, 2000);
  } catch (err) {
    console.error('Failed to copy', err);
  }
}

window.onload = init;
