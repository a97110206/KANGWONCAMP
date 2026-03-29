const STORAGE_KEY = "school-planner-state-v1";
const DAY_NAMES = ["일", "월", "화", "수", "목", "금", "토"];

const defaultEvents = [
  {
    id: 1,
    type: "일정",
    title: "아침 조회",
    date: "2026-03-29",
    time: "08:30",
    note: "담임 전달사항 확인",
    submitted: false,
    status: "일정",
  },
  {
    id: 2,
    type: "일정",
    title: "학생회 회의",
    date: "2026-03-29",
    time: "16:00",
    note: "다음 주 행사 의견 정리",
    submitted: false,
    status: "일정",
  },
  {
    id: 3,
    type: "과제",
    title: "수학 학습지 제출",
    date: "2026-03-30",
    time: "08:00",
    note: "내일 아침 전까지 완료",
    submitted: false,
    status: "미제출",
  },
  {
    id: 4,
    type: "시험",
    title: "과학 단원 평가",
    date: "2026-04-02",
    time: "10:00",
    note: "3단원 핵심 내용 확인",
    submitted: false,
    status: "예정",
  },
  {
    id: 5,
    type: "시험",
    title: "과학 시험",
    date: "2026-03-07",
    time: "09:00",
    note: "중원 · 일정",
    submitted: false,
    status: "예정",
  },
];

const defaultState = {
  activeTab: "calendar",
  viewMode: "month",
  currentMonth: "2026-03-01",
  selectedDate: "2026-03-05",
  editingId: null,
  events: defaultEvents,
};

let state = loadState();

const elements = {
  tabButtons: [...document.querySelectorAll("[data-tab-target]")],
  tabPanels: [...document.querySelectorAll("[data-tab-panel]")],
  monthTitle: document.getElementById("monthTitle"),
  selectedDateLabel: document.getElementById("selectedDateLabel"),
  selectedDateHeadline: document.getElementById("selectedDateHeadline"),
  selectedDateCount: document.getElementById("selectedDateCount"),
  selectedDateBadge: document.getElementById("selectedDateBadge"),
  viewModeLabel: document.getElementById("viewModeLabel"),
  dayNameRow: document.getElementById("dayNameRow"),
  calendarGrid: document.getElementById("calendarGrid"),
  selectedEvents: document.getElementById("selectedEvents"),
  statsGrid: document.getElementById("statsGrid"),
  taskList: document.getElementById("taskList"),
  examList: document.getElementById("examList"),
  guidePanel: document.getElementById("guidePanel"),
  plannerForm: document.getElementById("plannerForm"),
  typeInput: document.getElementById("typeInput"),
  dateInput: document.getElementById("dateInput"),
  titleInput: document.getElementById("titleInput"),
  timeInput: document.getElementById("timeInput"),
  noteInput: document.getElementById("noteInput"),
  submittedInput: document.getElementById("submittedInput"),
  submitButton: document.getElementById("submitButton"),
};

bindEvents();
render();

function bindEvents() {
  elements.tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.activeTab = button.dataset.tabTarget;
      persistAndRender();
    });
  });

  document.querySelectorAll("[data-view-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      state.viewMode = button.dataset.viewMode;
      persistAndRender();
    });
  });

  document.getElementById("prevMonthButton").addEventListener("click", () => {
    state.currentMonth = formatDate(addMonths(parseDate(state.currentMonth), -1));
    persistAndRender();
  });

  document.getElementById("nextMonthButton").addEventListener("click", () => {
    state.currentMonth = formatDate(addMonths(parseDate(state.currentMonth), 1));
    persistAndRender();
  });

  document.getElementById("todayButton").addEventListener("click", () => {
    const today = new Date("2026-03-29T09:00:00");
    state.activeTab = "calendar";
    state.currentMonth = formatDate(new Date(today.getFullYear(), today.getMonth(), 1));
    state.selectedDate = formatDate(today);
    state.viewMode = "month";
    persistAndRender();
  });

  document.getElementById("resetFormButton").addEventListener("click", resetForm);
  document.getElementById("toggleGuideButton").addEventListener("click", () => {
    elements.guidePanel.classList.toggle("is-collapsed");
  });
  document.getElementById("resetDataButton").addEventListener("click", () => {
    state = structuredClone(defaultState);
    persistAndRender();
    resetForm();
  });

  elements.plannerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveEventFromForm();
  });
}

function render() {
  renderTabs();
  renderCalendar();
  renderSelectedPanel();
  renderOverview();
  renderForm();
}

function renderTabs() {
  elements.tabButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.tabTarget === state.activeTab);
  });

  elements.tabPanels.forEach((panel) => {
    panel.classList.toggle("is-active", panel.dataset.tabPanel === state.activeTab);
  });
}

function renderCalendar() {
  const currentMonth = parseDate(state.currentMonth);
  elements.monthTitle.textContent = `${currentMonth.getFullYear()}년 ${currentMonth.getMonth() + 1}월`;
  elements.selectedDateLabel.textContent = formatKoreanDate(state.selectedDate, true);
  elements.selectedDateHeadline.textContent = formatKoreanDate(state.selectedDate, true);
  elements.viewModeLabel.textContent = state.viewMode === "month" ? "월" : state.viewMode === "week" ? "주" : "일";

  document.querySelectorAll("[data-view-mode]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.viewMode === state.viewMode);
  });

  elements.dayNameRow.innerHTML = DAY_NAMES.map((name) => `<span>${name}</span>`).join("");
  elements.dayNameRow.style.display = state.viewMode === "day" ? "none" : "grid";
  elements.calendarGrid.className = `calendar-grid ${state.viewMode === "week" ? "week-mode" : ""} ${state.viewMode === "day" ? "day-mode" : ""}`.trim();

  const cells = getVisibleCells();
  elements.calendarGrid.innerHTML = cells
    .map((date) => {
      const dateKey = formatDate(date);
      const items = getEventsByDate(dateKey);
      const primary = items[0];
      const isSelected = dateKey === state.selectedDate;
      const isToday = dateKey === "2026-03-29";
      const isCurrentMonth = date.getMonth() === currentMonth.getMonth();
      return `
        <button
          class="calendar-cell ${isSelected ? "is-selected" : ""} ${isToday ? "is-today" : ""} ${!isCurrentMonth ? "is-muted" : ""}"
          data-date="${dateKey}"
          type="button"
        >
          <span class="calendar-cell-head">
            <span class="day-number">${date.getDate()}</span>
            <span class="day-badge">${items.length}건</span>
          </span>
          <span class="calendar-cell-title">${primary ? escapeHtml(primary.title) : "일정 없음"}</span>
          <span class="calendar-cell-note">${primary ? escapeHtml(primary.note || getCellSubtitle(primary)) : "일정 없음"}</span>
        </button>
      `;
    })
    .join("");

  elements.calendarGrid.querySelectorAll("[data-date]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedDate = button.dataset.date;

      if (state.viewMode !== "month") {
        const selected = parseDate(state.selectedDate);
        state.currentMonth = formatDate(new Date(selected.getFullYear(), selected.getMonth(), 1));
      }

      persistAndRender();
    });
  });
}

function renderSelectedPanel() {
  const items = getEventsByDate(state.selectedDate);
  elements.selectedDateCount.textContent = `${items.length}건`;
  elements.selectedDateBadge.textContent = `${items.length}건`;

  if (!items.length) {
    elements.selectedEvents.innerHTML = `<div class="empty-state">선택한 날짜에 일정이 없습니다.</div>`;
    return;
  }

  elements.selectedEvents.innerHTML = items
    .map(
      (item) => `
        <article class="selected-event-card">
          <div class="selected-event-row">
            <div class="tag-row">
              <span class="tag-chip ${getTypeClass(item.type)}">${item.type}</span>
              ${item.type === "과제" ? `<span class="tag-chip task">${getDDay(item.date)}</span>` : ""}
              ${item.type === "시험" ? `<span class="tag-chip exam">${getDDay(item.date)}</span>` : ""}
            </div>
            <span class="muted-count">${escapeHtml(item.status)}</span>
          </div>
          <strong>${escapeHtml(item.title)}</strong>
          <p>${escapeHtml(item.note || "추가 메모가 없습니다.")}</p>
          <div class="time-text">${item.time || "--:--"}</div>
        </article>
      `,
    )
    .join("");
}

function renderOverview() {
  const tasks = state.events.filter((item) => item.type === "과제");
  const exams = state.events.filter((item) => item.type === "시험");
  const nextTask = getUpcoming(tasks)[0];
  const nextExam = getUpcoming(exams)[0];
  const completedCount = tasks.filter((item) => item.submitted).length;
  const incompleteCount = tasks.filter((item) => !item.submitted).length;

  const stats = [
    {
      label: "과제 D-day",
      value: nextTask ? getDDay(nextTask.date) : "-",
      detail: nextTask ? nextTask.title : "남은 과제가 없습니다.",
    },
    {
      label: "시험 D-day",
      value: nextExam ? getDDay(nextExam.date) : "-",
      detail: nextExam ? nextExam.title : "예정된 시험이 없습니다.",
    },
    {
      label: "제출 완료",
      value: `${completedCount}`,
      detail: "제출이 완료된 과제 수입니다.",
    },
    {
      label: "미완료",
      value: `${incompleteCount}`,
      detail: "아직 남아 있는 과제 수입니다.",
    },
  ];

  elements.statsGrid.innerHTML = stats
    .map(
      (item) => `
        <article class="surface stat-card">
          <p class="section-label">${item.label}</p>
          <strong>${item.value}</strong>
          <p>${item.detail}</p>
        </article>
      `,
    )
    .join("");

  renderItemList(elements.taskList, tasks, "과제");
  renderItemList(elements.examList, exams, "시험");
}

function renderItemList(container, items, type) {
  if (!items.length) {
    container.innerHTML = `<div class="empty-state">등록된 ${type} 항목이 없습니다.</div>`;
    return;
  }

  container.innerHTML = items
    .sort((left, right) => left.date.localeCompare(right.date))
    .map(
      (item) => `
        <article class="item-card">
          <div class="tag-row">
            <span class="tag-chip ${getTypeClass(item.type)}">${item.type}</span>
            <span class="tag-chip task">${item.status}</span>
            <span class="tag-chip schedule">${getDDay(item.date)}</span>
          </div>
          <strong>${escapeHtml(item.title)}</strong>
          <p>${escapeHtml(item.note || "메모 없음")}</p>
          <div class="item-meta-grid">
            <div>
              <span>일시</span>
              <strong>${formatShortDate(item.date)} ${item.time ? `| ${item.time}` : ""}</strong>
            </div>
            <div>
              <span>상태</span>
              <strong>${escapeHtml(item.status)}</strong>
            </div>
          </div>
          <div class="item-actions">
            <button class="item-action complete" type="button" data-complete-id="${item.id}">
              ${type === "과제" ? "제출 완료" : "완료"}
            </button>
            <button class="item-action edit" type="button" data-edit-id="${item.id}">수정</button>
            <button class="item-action delete" type="button" data-delete-id="${item.id}">삭제</button>
          </div>
        </article>
      `,
    )
    .join("");

  container.querySelectorAll("[data-complete-id]").forEach((button) => {
    button.addEventListener("click", () => toggleComplete(Number(button.dataset.completeId)));
  });

  container.querySelectorAll("[data-edit-id]").forEach((button) => {
    button.addEventListener("click", () => startEdit(Number(button.dataset.editId)));
  });

  container.querySelectorAll("[data-delete-id]").forEach((button) => {
    button.addEventListener("click", () => deleteEvent(Number(button.dataset.deleteId)));
  });
}

function renderForm() {
  if (!state.editingId) {
    elements.dateInput.value = state.selectedDate;
  }
  elements.submitButton.textContent = state.editingId ? "수정 저장" : "저장";
}

function saveEventFromForm() {
  const formData = new FormData(elements.plannerForm);
  const payload = {
    type: formData.get("type"),
    title: String(formData.get("title")).trim(),
    date: String(formData.get("date")),
    time: String(formData.get("time")),
    note: String(formData.get("note")).trim(),
    submitted: formData.get("submitted") === "on",
  };

  if (!payload.title || !payload.date) {
    return;
  }

  const nextItem = {
    id: state.editingId || Date.now(),
    ...payload,
    status: getStatusLabel(payload.type, payload.submitted),
  };

  if (state.editingId) {
    state.events = state.events.map((item) => (item.id === state.editingId ? nextItem : item));
  } else {
    state.events = [...state.events, nextItem];
  }

  const selected = parseDate(payload.date);
  state.selectedDate = payload.date;
  state.currentMonth = formatDate(new Date(selected.getFullYear(), selected.getMonth(), 1));
  state.activeTab = "calendar";
  state.editingId = null;
  persistAndRender();
  resetForm();
}

function toggleComplete(id) {
  state.events = state.events.map((item) => {
    if (item.id !== id) {
      return item;
    }

    if (item.type === "과제") {
      const submitted = !item.submitted;
      return {
        ...item,
        submitted,
        status: submitted ? "제출완료" : "미제출",
      };
    }

    return {
      ...item,
      status: item.status === "완료" ? "예정" : "완료",
    };
  });

  persistAndRender();
}

function startEdit(id) {
  const item = getEventById(id);

  if (!item) {
    return;
  }

  const selected = parseDate(item.date);
  state.activeTab = "calendar";
  state.selectedDate = item.date;
  state.currentMonth = formatDate(new Date(selected.getFullYear(), selected.getMonth(), 1));
  state.editingId = id;
  persistAndRender();

  elements.typeInput.value = item.type;
  elements.dateInput.value = item.date;
  elements.titleInput.value = item.title;
  elements.timeInput.value = item.time || "";
  elements.noteInput.value = item.note || "";
  elements.submittedInput.checked = Boolean(item.submitted);
  elements.submitButton.textContent = "수정 저장";
}

function deleteEvent(id) {
  state.events = state.events.filter((item) => item.id !== id);
  if (state.editingId === id) {
    state.editingId = null;
    resetForm();
  }
  persistAndRender();
}

function resetForm() {
  elements.plannerForm.reset();
  state.editingId = null;
  elements.dateInput.value = state.selectedDate;
  elements.typeInput.value = "일정";
  elements.submitButton.textContent = "저장";
}

function getVisibleCells() {
  const selected = parseDate(state.selectedDate);
  const currentMonth = parseDate(state.currentMonth);

  if (state.viewMode === "day") {
    return [selected];
  }

  if (state.viewMode === "week") {
    const start = new Date(selected);
    start.setDate(selected.getDate() - selected.getDay());
    return Array.from({ length: 7 }, (_, index) => addDays(start, index));
  }

  const firstOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
  const start = addDays(firstOfMonth, -firstOfMonth.getDay());
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
}

function getEventsByDate(dateKey) {
  return state.events
    .filter((item) => item.date === dateKey)
    .sort((left, right) => (left.time || "99:99").localeCompare(right.time || "99:99"));
}

function getUpcoming(items) {
  const today = parseDate("2026-03-29");
  return items
    .filter((item) => parseDate(item.date) >= today && (item.type !== "과제" || !item.submitted))
    .sort((left, right) => left.date.localeCompare(right.date));
}

function getDDay(dateKey) {
  const today = parseDate("2026-03-29");
  const target = parseDate(dateKey);
  const diff = Math.floor((target - today) / 86400000);

  if (diff === 0) {
    return "D-Day";
  }

  if (diff > 0) {
    return `D-${diff}`;
  }

  return `D+${Math.abs(diff)}`;
}

function getStatusLabel(type, submitted) {
  if (type === "과제") {
    return submitted ? "제출완료" : "미제출";
  }

  if (type === "시험") {
    return "예정";
  }

  return "일정";
}

function getTypeClass(type) {
  if (type === "과제") {
    return "task";
  }
  if (type === "시험") {
    return "exam";
  }
  return "schedule";
}

function getCellSubtitle(item) {
  if (item.time) {
    return item.time;
  }
  return item.status;
}

function getEventById(id) {
  return state.events.find((item) => item.id === id);
}

function persistAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render();
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);

  if (!raw) {
    return structuredClone(defaultState);
  }

  try {
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(defaultState),
      ...parsed,
      events: Array.isArray(parsed.events) ? parsed.events : structuredClone(defaultEvents),
    };
  } catch (error) {
    return structuredClone(defaultState);
  }
}

function parseDate(value) {
  return new Date(`${value}T00:00:00`);
}

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function addMonths(date, months) {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

function formatKoreanDate(value, includeDayName = false) {
  const date = parseDate(value);
  const base = `${date.getMonth() + 1}월 ${date.getDate()}일`;
  return includeDayName ? `${base} ${DAY_NAMES[date.getDay()]}요일` : base;
}

function formatShortDate(value) {
  const date = parseDate(value);
  return `${date.getMonth() + 1}.${date.getDate()} (${DAY_NAMES[date.getDay()]})`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
