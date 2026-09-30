import {
  CUSTOM_WAVE_CONFIG_MAX_LENGTH,
  DATE_FORMAT_MAX_LENGTH,
  DEFAULT_CLOCK_COLORS,
  DEFAULT_SETTINGS,
  FIDGET_SCALE_MAX,
  FIDGET_SCALE_MIN,
  FIDGET_SCALE_STEP,
  SCHEDULE_DAYS,
  WAVE_BACKGROUNDS,
  formatScheduleMoment,
  getContentBreakLockEnd,
  getFocusState,
  getNextContentBreakLockStart,
  getSystemColorScheme,
  normalizeHost,
  saveSettings
} from "./shared.js";
import { formatDate } from "./date-format.js";
import { parseWaveConfig } from "./wave-config.js";

export function createSettingsPanel(root, options = {}) {
  let settings = options.getSettings();
  let activeTab = options.initialTab || "general";
  let lastRemoved = null;
  let lockedRemoveHost = "";
  let nameSaveTimer = 0;
  let dateFormatSaveTimer = 0;
  let customEditorOpen = settings.waveBackground === "custom";
  let customWaveDraft = settings.customWaveConfig;
  let customWaveStatus = "";
  let customWaveStatusKind = "";

  if (customEditorOpen) {
    try {
      customWaveDraft = parseWaveConfig(customWaveDraft).canonical;
    } catch (error) {
      customWaveStatus = savedCustomWaveError(error);
      customWaveStatusKind = "error";
    }
  }

  root.innerHTML = `
    <div class="settings-tabs" role="tablist" aria-label="Settings sections">
      <button type="button" class="settings-tab" data-settings-tab="general" role="tab">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/>
          <path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>General</span>
      </button>
      <button type="button" class="settings-tab" data-settings-tab="block" role="tab">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/>
          <path d="M7 17 17 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
        <span>Block list</span>
      </button>
      <button type="button" class="settings-tab" data-settings-tab="gadgets" role="tab">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="12" cy="6.5" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="16.8" cy="15" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="7.2" cy="15" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="12" cy="12" r="2.2" fill="currentColor"/>
        </svg>
        <span>Gadgets</span>
      </button>
    </div>

    <section class="settings-section settings-pane" data-settings-panel="general" role="tabpanel">
      <div class="setting-row">
        <span class="setting-label">Name</span>
        <input class="setting-input" data-name-input type="text" maxlength="28" autocomplete="off" spellcheck="false" aria-label="Name">
      </div>

      <div class="setting-row">
        <label class="setting-label" for="dateFormatInput">Date format</label>
        <div class="date-format-control">
          <input class="setting-input" id="dateFormatInput" data-date-format-input type="text" maxlength="${DATE_FORMAT_MAX_LENGTH}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Date format" aria-describedby="dateFormatHelp">
          <p class="date-format-help" id="dateFormatHelp">
            Preview: <output data-date-format-preview aria-live="polite"></output>
          </p>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label">Progress bars</span>
        <div class="segmented" role="group" aria-label="Progress bars">
          <button type="button" class="seg-button" data-progress="false">Off</button>
          <button type="button" class="seg-button" data-progress="true">On</button>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label">Clock format</span>
        <div class="segmented" role="group" aria-label="Clock format">
          <button type="button" class="seg-button" data-hour24="false">12h</button>
          <button type="button" class="seg-button" data-hour24="true">24h</button>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label">Show seconds</span>
        <div class="segmented" role="group" aria-label="Show seconds">
          <button type="button" class="seg-button" data-seconds="false">Off</button>
          <button type="button" class="seg-button" data-seconds="true">On</button>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label">Shapes</span>
        <div class="segmented" role="group" aria-label="Shapes">
          <button type="button" class="seg-button" data-shape="boxy">Boxy</button>
          <button type="button" class="seg-button" data-shape="round">Round</button>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label">Accent color</span>
        <div class="color-control">
          <button type="button" class="link-button" data-clock-color-reset hidden>Reset</button>
          <input type="color" class="color-input" data-clock-color-input aria-label="Accent color">
        </div>
      </div>

      <div class="setting-row">
        <label class="setting-label" for="waveBackgroundSelect">Background</label>
        <div class="select-control">
          <select class="setting-input" id="waveBackgroundSelect" data-wave-background>
            <option value="off">Off</option>
            <option value="soft-arc">Soft Arc</option>
            <option value="glitched">Glitched</option>
            <option value="mood">Mood</option>
            <option value="signal-bloom">Signal Bloom</option>
            <option value="custom">Custom waves</option>
          </select>
          <svg class="select-chevron" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      </div>

      <div class="custom-wave-editor" data-custom-wave-editor hidden>
        <label class="custom-wave-label" for="customWaveConfig">Custom wave config</label>
        <textarea class="custom-wave-input" id="customWaveConfig" data-custom-wave-input rows="4" maxlength="${CUSTOM_WAVE_CONFIG_MAX_LENGTH}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="customWaveHelp customWaveStatus" placeholder="waves:v1:{}"></textarea>
        <p class="custom-wave-help" id="customWaveHelp">
          Copy a compact config from the Share menu on
          <a href="https://waves.ruverse.ai/" target="_blank" rel="noreferrer">Waves</a>.
        </p>
        <div class="custom-wave-actions">
          <button type="button" class="custom-wave-apply" data-custom-wave-apply>Apply</button>
          <p class="custom-wave-status" id="customWaveStatus" data-custom-wave-status role="status" aria-live="polite" hidden></p>
        </div>
      </div>
    </section>

    <section class="settings-section settings-pane" data-settings-panel="block" role="tabpanel">
      <div class="settings-heading-row">
        <button type="button" class="undo-button" data-block-undo hidden aria-label="Undo remove" title="Undo remove">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M9 7H15a4.5 4.5 0 0 1 0 9H8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M11.5 4 8 7l3.5 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span>Undo</span>
        </button>
      </div>
      <p class="modal-sub">Sites you add here can't be opened while No distractions is active.</p>

      <div class="setting-row">
        <span class="setting-label-with-info">
          <span class="setting-label">Break delay</span>
          <span class="info-tooltip">
            <button type="button" class="info-tooltip-trigger" aria-label="About break delay" aria-describedby="breakDelayTooltip">
              <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="1.5"/>
                <path d="M10 8.7v5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                <circle cx="10" cy="5.9" r="1" fill="currentColor"/>
              </svg>
            </button>
            <span class="info-tooltip-content" id="breakDelayTooltip" role="tooltip">
              Adds a wait before each content break. The wait increases from 5 seconds to 10 minutes as you take more breaks that day.
            </span>
          </span>
        </span>
        <div class="segmented" role="group" aria-label="Break delay">
          <button type="button" class="seg-button" data-break-delay="false">Off</button>
          <button type="button" class="seg-button" data-break-delay="true">On</button>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label-with-info">
          <span class="setting-label">Lock content breaks</span>
          <span class="info-tooltip">
            <button type="button" class="info-tooltip-trigger" aria-label="About locking content breaks" aria-describedby="contentLockTooltip">
              <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="1.5"/>
                <path d="M10 8.7v5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
                <circle cx="10" cy="5.9" r="1" fill="currentColor"/>
              </svg>
            </button>
            <span class="info-tooltip-content" id="contentLockTooltip" role="tooltip">
              Content breaks can't be started on these days and hours. Moving and meditating stay available. A "To" time earlier than "From" runs overnight.
            </span>
          </span>
        </span>
        <div class="segmented" role="group" aria-label="Lock content breaks">
          <button type="button" class="seg-button" data-content-lock="false">Off</button>
          <button type="button" class="seg-button" data-content-lock="true">On</button>
        </div>
      </div>

      <div class="content-lock-editor ui-control" data-content-lock-editor role="group" aria-label="Content break lock hours" hidden>
        <div class="segmented content-lock-days" role="group" aria-label="Days">
          ${SCHEDULE_DAYS.map(({ day, short, long }) =>
            `<button type="button" class="seg-button" data-content-lock-day="${day}" aria-label="${long}">${short}</button>`).join("")}
        </div>
        <div class="content-lock-times">
          <label class="content-lock-time">
            <span>From</span>
            <input class="setting-input" data-content-lock-start type="time" required>
          </label>
          <label class="content-lock-time">
            <span>To</span>
            <input class="setting-input" data-content-lock-end type="time" required>
          </label>
        </div>
        <p class="content-lock-status" data-content-lock-status role="status"></p>
      </div>

      <form class="block-add" data-block-form>
        <input data-block-input type="text" placeholder="x.com" autocomplete="off" spellcheck="false" aria-label="Website to block">
        <button type="submit">Add</button>
      </form>

      <ul class="block-list" data-block-list aria-label="Blocked sites"></ul>
      <p class="block-empty" data-block-empty>No sites yet. Add one above to get started.</p>
    </section>

    <section class="settings-section settings-pane" data-settings-panel="gadgets" role="tabpanel">
      <div class="setting-row">
        <span class="setting-label">Motivational quote</span>
        <div class="segmented" role="group" aria-label="Motivational quote">
          <button type="button" class="seg-button" data-motivational-quote="false">Off</button>
          <button type="button" class="seg-button" data-motivational-quote="true">On</button>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label">Fidget</span>
        <div class="segmented" role="group" aria-label="Fidget">
          <button type="button" class="seg-button" data-fidget="off">Off</button>
          <button type="button" class="seg-button" data-fidget="spinner">Spinner</button>
          <button type="button" class="seg-button" data-fidget="clicky">Clicky</button>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label">Sticky note list</span>
        <div class="segmented" role="group" aria-label="Sticky note list">
          <button type="button" class="seg-button" data-sticky-note-list="false">Off</button>
          <button type="button" class="seg-button" data-sticky-note-list="true">On</button>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label">Pomodoro</span>
        <div class="segmented" role="group" aria-label="Pomodoro">
          <button type="button" class="seg-button" data-pomodoro="false">Off</button>
          <button type="button" class="seg-button" data-pomodoro="true">On</button>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label">Pomodoro sessions</span>
        <div class="range-control">
          <input class="range-input" data-pomodoro-goal type="range" min="1" max="24" step="1" aria-label="Pomodoro session goal">
          <output class="range-value" data-pomodoro-goal-output>6</output>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label">Dictionary</span>
        <div class="segmented" role="group" aria-label="Dictionary">
          <button type="button" class="seg-button" data-dictionary="false">Off</button>
          <button type="button" class="seg-button" data-dictionary="true">On</button>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label">Fidget scale</span>
        <div class="range-control">
          <input class="range-input" data-fidget-scale type="range" min="${FIDGET_SCALE_MIN}" max="${FIDGET_SCALE_MAX}" step="${FIDGET_SCALE_STEP}" aria-label="Fidget scale">
          <output class="range-value" data-fidget-scale-output>2x</output>
        </div>
      </div>
    </section>
  `;

  const tabButtons = Array.from(root.querySelectorAll("[data-settings-tab]"));
  const panels = Array.from(root.querySelectorAll("[data-settings-panel]"));
  const nameInput = root.querySelector("[data-name-input]");
  const dateFormatInput = root.querySelector("[data-date-format-input]");
  const dateFormatPreview = root.querySelector("[data-date-format-preview]");
  const clockColorInput = root.querySelector("[data-clock-color-input]");
  const clockColorReset = root.querySelector("[data-clock-color-reset]");
  const blockForm = root.querySelector("[data-block-form]");
  const blockInput = root.querySelector("[data-block-input]");
  const blockList = root.querySelector("[data-block-list]");
  const blockEmpty = root.querySelector("[data-block-empty]");
  const blockUndo = root.querySelector("[data-block-undo]");
  const contentLockEditor = root.querySelector("[data-content-lock-editor]");
  const contentLockStart = root.querySelector("[data-content-lock-start]");
  const contentLockEnd = root.querySelector("[data-content-lock-end]");
  const contentLockStatus = root.querySelector("[data-content-lock-status]");
  const fidgetScaleInput = root.querySelector("[data-fidget-scale]");
  const fidgetScaleOutput = root.querySelector("[data-fidget-scale-output]");
  const waveBackgroundSelect = root.querySelector("[data-wave-background]");
  const customWaveEditor = root.querySelector("[data-custom-wave-editor]");
  const customWaveInput = root.querySelector("[data-custom-wave-input]");
  const customWaveApply = root.querySelector("[data-custom-wave-apply]");
  const customWaveStatusEl = root.querySelector("[data-custom-wave-status]");
  const colorSchemeQuery = window.matchMedia?.("(prefers-color-scheme: dark)");

  colorSchemeQuery?.addEventListener("change", () => {
    if (!settings.clockColor) {
      clockColorInput.value = DEFAULT_CLOCK_COLORS[getSystemColorScheme()];
    }
  });

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeTab = button.dataset.settingsTab;
      render();
      focusCurrentTab();
    });
  });

  root.querySelectorAll("[data-progress]").forEach((button) => {
    button.addEventListener("click", () => patchSettings({ showProgressBars: button.dataset.progress === "true" }));
  });

  root.querySelectorAll("[data-hour24]").forEach((button) => {
    button.addEventListener("click", () => patchSettings({ hour24: button.dataset.hour24 === "true" }));
  });

  root.querySelectorAll("[data-seconds]").forEach((button) => {
    button.addEventListener("click", () => patchSettings({ showSeconds: button.dataset.seconds === "true" }));
  });

  root.querySelectorAll("[data-shape]").forEach((button) => {
    button.addEventListener("click", () => patchSettings({ shape: button.dataset.shape }));
  });

  waveBackgroundSelect.addEventListener("change", async () => {
    const value = WAVE_BACKGROUNDS.includes(waveBackgroundSelect.value)
      ? waveBackgroundSelect.value
      : DEFAULT_SETTINGS.waveBackground;

    if (value === "custom") {
      customEditorOpen = true;
      customWaveDraft = settings.customWaveConfig;
      customWaveStatus = "";
      customWaveStatusKind = "";

      try {
        const parsed = parseCandidate(customWaveDraft);
        customWaveDraft = parsed.canonical;
        customWaveStatus = "Saved custom waves applied.";
        customWaveStatusKind = "success";
        renderCustomWaveEditor();
        await patchSettings({
          customWaveConfig: parsed.canonical,
          waveBackground: "custom"
        });
      } catch (error) {
        if (customWaveDraft) {
          customWaveStatus = candidateError(error);
          customWaveStatusKind = "error";
        }
        render();
        customWaveInput.focus();
      }
      return;
    }

    customEditorOpen = false;
    customWaveDraft = "";
    customWaveStatus = "";
    customWaveStatusKind = "";
    await patchSettings({ waveBackground: value });
  });

  customWaveInput.addEventListener("input", () => {
    customWaveDraft = customWaveInput.value;
    customWaveStatus = "";
    customWaveStatusKind = "";
    renderCustomWaveEditor();
  });

  customWaveApply.addEventListener("click", async () => {
    customWaveDraft = customWaveInput.value;

    try {
      const parsed = parseCandidate(customWaveDraft);
      customWaveDraft = parsed.canonical;
      customWaveStatus = "Custom waves applied.";
      customWaveStatusKind = "success";
      await patchSettings({
        customWaveConfig: parsed.canonical,
        waveBackground: "custom"
      });
    } catch (error) {
      customWaveStatus = candidateError(error);
      customWaveStatusKind = "error";
      renderCustomWaveEditor();
    }
  });

  root.querySelectorAll("[data-fidget]").forEach((button) => {
    button.addEventListener("click", () => patchSettings({ fidget: button.dataset.fidget, fidgetHidden: false }));
  });

  root.querySelectorAll("[data-sticky-note-list]").forEach((button) => {
    button.addEventListener("click", () => patchSettings({ stickyNoteListEnabled: button.dataset.stickyNoteList === "true", stickyNoteListHidden: false }));
  });

  root.querySelectorAll("[data-motivational-quote]").forEach((button) => {
    button.addEventListener("click", () => patchSettings({ motivationalQuoteEnabled: button.dataset.motivationalQuote === "true" }));
  });

  root.querySelectorAll("[data-pomodoro]").forEach((button) => {
    button.addEventListener("click", () => patchSettings({ pomodoroEnabled: button.dataset.pomodoro === "true", pomodoroHidden: false }));
  });

  root.querySelectorAll("[data-dictionary]").forEach((button) => {
    button.addEventListener("click", () => patchSettings({ dictionaryEnabled: button.dataset.dictionary === "true", dictionaryHidden: false }));
  });

  root.querySelector("[data-pomodoro-goal]").addEventListener("input", (event) => {
    patchSettings({ pomodoroSessionGoal: Number(event.target.value) });
  });

  fidgetScaleInput.addEventListener("input", () => {
    patchSettings({ fidgetScale: Number(fidgetScaleInput.value) });
  });

  root.querySelectorAll("[data-break-delay]").forEach((button) => {
    button.addEventListener("click", () => patchSettings({ contentBreakDelayEnabled: button.dataset.breakDelay === "true" }));
  });

  root.querySelectorAll("[data-content-lock]").forEach((button) => {
    button.addEventListener("click", () => patchContentLock({ enabled: button.dataset.contentLock === "true" }));
  });

  root.querySelectorAll("[data-content-lock-day]").forEach((button) => {
    button.addEventListener("click", () => {
      const day = Number(button.dataset.contentLockDay);
      const days = settings.contentBreakLock.days;
      patchContentLock({ days: days.includes(day) ? days.filter((item) => item !== day) : [...days, day] });
    });
  });

  [[contentLockStart, "start"], [contentLockEnd, "end"]].forEach(([input, key]) => {
    input.addEventListener("change", () => {
      const minutes = parseTimeInput(input.value);
      if (minutes !== null) {
        patchContentLock({ [key]: minutes });
      }
    });
    // A cleared field falls back to the saved time once the user leaves it.
    input.addEventListener("blur", () => {
      if (parseTimeInput(input.value) === null) {
        renderContentLock();
      }
    });
  });

  // Keep "locked until …" current while the panel stays open.
  window.setInterval(() => {
    if (!contentLockEditor.hidden) {
      renderContentLockStatus();
    }
  }, 30000);

  nameInput.addEventListener("input", () => {
    window.clearTimeout(nameSaveTimer);
    const value = nameInput.value;
    nameSaveTimer = window.setTimeout(() => patchSettings({ name: value }), 180);
  });
  nameInput.addEventListener("change", () => patchSettings({ name: nameInput.value }));
  nameInput.addEventListener("blur", () => patchSettings({ name: nameInput.value }));

  dateFormatInput.addEventListener("input", () => {
    renderDateFormatPreview(dateFormatInput.value);
    window.clearTimeout(dateFormatSaveTimer);
    const value = dateFormatInput.value;
    dateFormatSaveTimer = window.setTimeout(() => patchSettings({ dateFormat: value }), 180);
  });
  dateFormatInput.addEventListener("change", () => patchSettings({ dateFormat: dateFormatInput.value }));
  dateFormatInput.addEventListener("blur", () => patchSettings({ dateFormat: dateFormatInput.value }));

  clockColorInput.addEventListener("input", saveClockColor);
  clockColorInput.addEventListener("change", saveClockColor);
  clockColorReset.addEventListener("click", () => patchSettings({ clockColor: "" }));

  blockForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const host = normalizeHost(blockInput.value);
    blockInput.value = "";
    blockInput.focus();

    if (!host || settings.blockList.includes(host)) {
      return;
    }

    lastRemoved = null;
    lockedRemoveHost = "";
    await patchSettings({ blockList: [...settings.blockList, host] });
  });

  blockList.addEventListener("change", async (event) => {
    const checkbox = event.target.closest("[data-block-children]");
    if (!checkbox) return;
    if (getLocked()) {
      renderBlockList();
      return;
    }
    const host = checkbox.dataset.host;
    const exactHosts = settings.blockExactHosts.filter((item) => item !== host);
    if (!checkbox.checked) exactHosts.push(host);
    await patchSettings({ blockExactHosts: exactHosts });
  });

  blockList.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-block-remove]");
    if (!button) {
      return;
    }

    const host = button.dataset.host;
    if (getLocked()) {
      lockedRemoveHost = host;
      renderBlockList();
      return;
    }

    lockedRemoveHost = "";
    lastRemoved = { host, index: settings.blockList.indexOf(host), exact: settings.blockExactHosts.includes(host) };
    await patchSettings({ blockList: settings.blockList.filter((item) => item !== host) });
  });

  blockUndo.addEventListener("click", async () => {
    if (!lastRemoved || settings.blockList.includes(lastRemoved.host)) {
      return;
    }

    const next = [...settings.blockList];
    lockedRemoveHost = "";
    next.splice(Math.max(0, lastRemoved.index), 0, lastRemoved.host);
    await patchSettings({
      blockList: next,
      blockExactHosts: lastRemoved.exact
        ? [...settings.blockExactHosts, lastRemoved.host] : settings.blockExactHosts
    });
  });

  function render(nextSettings = settings) {
    const wasCustom = settings.waveBackground === "custom";
    settings = nextSettings;

    if (!wasCustom && settings.waveBackground === "custom" && !customEditorOpen) {
      customEditorOpen = true;
      customWaveDraft = settings.customWaveConfig;
      try {
        customWaveDraft = parseCandidate(customWaveDraft).canonical;
      } catch (error) {
        customWaveStatus = savedCustomWaveError(error);
        customWaveStatusKind = "error";
      }
    }

    renderTabs();
    setActive("[data-progress]", (button) => (button.dataset.progress === "true") === settings.showProgressBars);
    setActive("[data-hour24]", (button) => (button.dataset.hour24 === "true") === settings.hour24);
    setActive("[data-seconds]", (button) => (button.dataset.seconds === "true") === settings.showSeconds);
    setActive("[data-shape]", (button) => button.dataset.shape === settings.shape);
    setActive("[data-fidget]", (button) => button.dataset.fidget === settings.fidget);
    setActive("[data-sticky-note-list]", (button) => (button.dataset.stickyNoteList === "true") === settings.stickyNoteListEnabled);
    setActive("[data-motivational-quote]", (button) => (button.dataset.motivationalQuote === "true") === settings.motivationalQuoteEnabled);
    setActive("[data-break-delay]", (button) => (button.dataset.breakDelay === "true") === settings.contentBreakDelayEnabled);

    if (document.activeElement !== nameInput) {
      nameInput.value = settings.name;
    }
    if (document.activeElement !== dateFormatInput) {
      dateFormatInput.value = settings.dateFormat;
    }
    renderDateFormatPreview(dateFormatInput.value);

    clockColorInput.value = settings.clockColor || DEFAULT_CLOCK_COLORS[getSystemColorScheme()];
    clockColorReset.hidden = !settings.clockColor;
    setActive("[data-pomodoro]", (button) => (button.dataset.pomodoro === "true") === settings.pomodoroEnabled);
    setActive("[data-dictionary]", (button) => (button.dataset.dictionary === "true") === settings.dictionaryEnabled);
    root.querySelector("[data-pomodoro-goal]").value = String(settings.pomodoroSessionGoal);
    root.querySelector("[data-pomodoro-goal-output]").value = String(settings.pomodoroSessionGoal);
    fidgetScaleInput.value = String(settings.fidgetScale);
    fidgetScaleInput.setAttribute("aria-valuetext", formatScale(settings.fidgetScale));
    fidgetScaleOutput.value = formatScale(settings.fidgetScale);
    waveBackgroundSelect.value = customEditorOpen
      ? "custom"
      : WAVE_BACKGROUNDS.includes(settings.waveBackground)
        ? settings.waveBackground
        : DEFAULT_SETTINGS.waveBackground;
    renderCustomWaveEditor();
    renderContentLock();
    renderBlockList();
  }

  function renderContentLock() {
    const lock = settings.contentBreakLock;
    setActive("[data-content-lock]", (button) => (button.dataset.contentLock === "true") === lock.enabled);
    setActive("[data-content-lock-day]", (button) => lock.days.includes(Number(button.dataset.contentLockDay)));
    contentLockEditor.hidden = !lock.enabled;
    if (document.activeElement !== contentLockStart) {
      contentLockStart.value = formatTimeInput(lock.start);
    }
    if (document.activeElement !== contentLockEnd) {
      contentLockEnd.value = formatTimeInput(lock.end);
    }
    renderContentLockStatus();
  }

  function renderContentLockStatus() {
    const lock = settings.contentBreakLock;
    const now = Date.now();
    const lockedUntil = getContentBreakLockEnd(lock, now);
    const nextLock = getNextContentBreakLockStart(lock, now);
    let message = "Choose at least one day.";
    if (lockedUntil === Infinity) {
      message = "Content breaks are locked all week.";
    } else if (lockedUntil) {
      message = `Locked now. Content breaks unlock ${formatScheduleMoment(lockedUntil, now, settings.hour24)}.`;
    } else if (nextLock) {
      message = `Content breaks lock ${formatScheduleMoment(nextLock, now, settings.hour24)}.`;
    }
    if (contentLockStatus.textContent !== message) {
      contentLockStatus.textContent = message;
    }
  }

  function renderCustomWaveEditor() {
    customWaveEditor.hidden = !customEditorOpen;
    if (document.activeElement !== customWaveInput) {
      customWaveInput.value = customWaveDraft;
    }
    customWaveInput.setAttribute("aria-invalid", String(customWaveStatusKind === "error"));
    customWaveStatusEl.textContent = customWaveStatus;
    customWaveStatusEl.dataset.kind = customWaveStatusKind;
    customWaveStatusEl.hidden = !customWaveStatus;
  }

  function renderTabs() {
    tabButtons.forEach((button) => {
      const isActive = button.dataset.settingsTab === activeTab;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-selected", String(isActive));
      button.tabIndex = isActive ? 0 : -1;
    });

    panels.forEach((panel) => {
      panel.hidden = panel.dataset.settingsPanel !== activeTab;
    });
  }

  function renderBlockList() {
    const locked = getLocked();
    if (!locked || !settings.blockList.includes(lockedRemoveHost)) {
      lockedRemoveHost = "";
    }

    const canUndo = lastRemoved && !settings.blockList.includes(lastRemoved.host);
    blockUndo.hidden = !canUndo;
    if (canUndo) {
      blockUndo.title = `Undo removing ${lastRemoved.host}`;
      blockUndo.setAttribute("aria-label", `Undo removing ${lastRemoved.host}`);
    }

    // Storage notifications can render again after the save promise resolves.
    // Preserve the currently focused row control on every render, without
    // stealing focus if the user has already moved outside the list.
    const active = document.activeElement;
    const focusedControl = blockList.contains(active)
      ? {
          host: active.dataset.host,
          selector: active.matches("[data-block-children]")
            ? "[data-block-children]" : "[data-block-remove]"
        }
      : null;

    blockList.replaceChildren();
    settings.blockList.forEach((host, index) => {
      const li = document.createElement("li");

      const name = document.createElement("span");
      name.className = "block-host";
      name.textContent = host;

      const actions = document.createElement("span");
      actions.className = "block-actions";

      const lock = document.createElement("span");
      lock.className = "settings-lock block-lock-inline";
      lock.id = `block-lock-${index}`;
      lock.setAttribute("role", "status");
      lock.textContent = "Locked while No distractions is active";
      lock.hidden = lockedRemoveHost !== host;

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "block-remove";
      remove.dataset.blockRemove = "";
      remove.dataset.host = host;
      remove.setAttribute("aria-label", `Remove ${host}`);
      if (!lock.hidden) {
        remove.setAttribute("aria-describedby", lock.id);
      }
      remove.textContent = "×";

      const children = document.createElement("label");
      children.className = "block-children";
      children.title = locked ? "Locked while No distractions is active" : "Also block subdomains";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.dataset.blockChildren = "";
      checkbox.dataset.host = host;
      checkbox.checked = !settings.blockExactHosts.includes(host);
      checkbox.disabled = locked;
      checkbox.setAttribute("aria-label", `Include children of ${host}`);
      const caption = document.createElement("span");
      caption.textContent = "Include children";
      children.append(checkbox, caption);
      actions.append(children, lock, remove);
      li.append(name, actions);
      blockList.append(li);
    });

    if (focusedControl) {
      [...blockList.querySelectorAll(focusedControl.selector)]
        .find((control) => control.dataset.host === focusedControl.host && !control.disabled)
        ?.focus({ preventScroll: true });
    }
    blockEmpty.hidden = settings.blockList.length > 0;
  }

  function setActive(selector, predicate) {
    root.querySelectorAll(selector).forEach((button) => {
      const isActive = predicate(button);
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
  }

  async function patchSettings(patch) {
    window.clearTimeout(nameSaveTimer);
    window.clearTimeout(dateFormatSaveTimer);
    settings = await saveSettings(patch);
    options.onAfterSave?.(settings);
    render(settings);
    return settings;
  }

  // Settings merge shallowly, so send the whole lock object with each change.
  function patchContentLock(patch) {
    return patchSettings({ contentBreakLock: { ...settings.contentBreakLock, ...patch } });
  }

  function saveClockColor() {
    patchSettings({ clockColor: clockColorInput.value });
  }

  function renderDateFormatPreview(value) {
    const format = value.trim() || DEFAULT_SETTINGS.dateFormat;
    dateFormatPreview.value = formatDate(new Date(), format) || "(empty output)";
  }

  function getLocked() {
    return options.isBlockLocked ? options.isBlockLocked(settings) : getFocusState(settings) === "focused";
  }

  function focusCurrentTab() {
    if (activeTab === "block") {
      blockInput.focus();
      return;
    }

    if (activeTab === "gadgets") {
      root.querySelector('[data-settings-panel="gadgets"] button')?.focus();
      return;
    }

    nameInput.focus();
  }

  return {
    render,
    focusCurrentTab,
    setActiveTab(tab) {
      activeTab = tab;
      render();
    }
  };
}

function formatScale(value) {
  const rounded = Math.round(Number(value) * 100) / 100;
  return `${rounded.toFixed(2).replace(/\.?0+$/, "")}x`;
}

// <input type="time"> values are "HH:MM" in 24-hour time regardless of locale.
function formatTimeInput(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

function parseTimeInput(value) {
  const match = /^(\d{2}):(\d{2})/.exec(value);
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) {
    return null;
  }
  return Number(match[1]) * 60 + Number(match[2]);
}

function parseCandidate(candidate) {
  if (candidate.length > CUSTOM_WAVE_CONFIG_MAX_LENGTH) {
    throw new TypeError(`Wave config must be ${CUSTOM_WAVE_CONFIG_MAX_LENGTH} characters or fewer`);
  }

  const parsed = parseWaveConfig(candidate);
  if (parsed.canonical.length > CUSTOM_WAVE_CONFIG_MAX_LENGTH) {
    throw new TypeError(`Wave config must be ${CUSTOM_WAVE_CONFIG_MAX_LENGTH} characters or fewer`);
  }
  return parsed;
}

function candidateError(error) {
  const detail = error instanceof Error ? error.message : "The value could not be decoded";
  return `Could not apply custom waves. ${detail}.`;
}

function savedCustomWaveError(error) {
  const detail = error instanceof Error ? error.message : "The value could not be decoded";
  return `Saved custom waves are invalid. Mood is showing instead. ${detail}.`;
}
