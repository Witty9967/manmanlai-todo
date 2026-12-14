const STORAGE_KEY = 'manmanlai-todos-v1';
const HISTORY_KEY = 'manmanlai-task-history-v1';

const elements = {
  form: document.querySelector('#add-form'),
  input: document.querySelector('#task-input'),
  priorityInput: document.querySelector('#task-priority'),
  suggestions: document.querySelector('#task-suggestions'),
  list: document.querySelector('#task-list'),
  empty: document.querySelector('#empty-state'),
  emptyTitle: document.querySelector('#empty-title'),
  emptyCopy: document.querySelector('#empty-copy'),
  activeCount: document.querySelector('#active-count'),
  completedCount: document.querySelector('#completed-count'),
  total: document.querySelector('#task-total'),
  progressRing: document.querySelector('#progress-ring'),
  progressPercent: document.querySelector('#progress-percent'),
  progressCaption: document.querySelector('#progress-caption'),
  progressSubtitle: document.querySelector('#progress-subtitle'),
  clearCompleted: document.querySelector('#clear-completed'),
  filters: [...document.querySelectorAll('.filter-tab')],
  calendarMonth: document.querySelector('#calendar-month'),
  calendarDays: document.querySelector('#calendar-days'),
};

let tasks = loadTasks();
let taskHistory = loadTaskHistory(tasks);
saveTaskHistory();
let currentFilter = 'all';
let shownMonth = beijingToday();

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((task) => task && typeof task.text === 'string')
      .map((task) => ({
        id: String(task.id || makeId()),
        text: task.text.slice(0, 160),
        completed: Boolean(task.completed),
        priority: ['high', 'medium', 'low'].includes(task.priority) ? task.priority : 'medium',
      }));
  } catch {
    return [];
  }
}

function makeId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // The app remains usable if browser storage is unavailable.
  }
}

function loadTaskHistory(existingTasks) {
  try {
    const stored = localStorage.getItem(HISTORY_KEY);
    if (stored === null) return [...new Set(existingTasks.map((task) => task.text))];
    const saved = JSON.parse(stored);
    return Array.isArray(saved)
      ? [...new Set(saved.filter((text) => typeof text === 'string'))]
      : [];
  } catch {
    return [...new Set(existingTasks.map((task) => task.text))];
  }
}

function saveTaskHistory() {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(taskHistory));
  } catch {
    // Suggestions remain available for the current page session.
  }
}

function beijingToday() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: 'numeric', day: 'numeric',
  }).formatToParts(new Date());
  const part = (type) => Number(parts.find((item) => item.type === type).value);
  return { year: part('year'), month: part('month'), day: part('day') };
}

function renderCalendar() {
  const { year, month, day } = shownMonth;
  elements.calendarMonth.textContent = `${year}年${month}月`;
  const firstWeekday = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month, 0).getDate();
  const today = beijingToday();
  const todayIsShown = year === today.year && month === today.month;
  const allDone = tasks.length > 0 && tasks.every((task) => task.completed);
  const cells = [];
  for (let i = 0; i < firstWeekday; i += 1) {
    const blank = document.createElement('span');
    blank.className = 'calendar-day is-blank';
    blank.setAttribute('aria-hidden', 'true');
    cells.push(blank);
  }
  for (let date = 1; date <= daysInMonth; date += 1) {
    const cell = document.createElement('span');
    const isToday = todayIsShown && date === day;
    cell.className = `calendar-day${isToday ? (allDone ? ' is-done' : ' is-today') : ''}`;
    cell.textContent = date;
    cell.setAttribute('role', 'gridcell');
    if (isToday) cell.setAttribute('aria-label', `今天，${year}年${month}月${date}日${allDone ? '，所有待办已完成' : ''}`);
    cells.push(cell);
  }
  while (cells.length < 42) {
    const blank = document.createElement('span');
    blank.className = 'calendar-day is-blank';
    blank.setAttribute('aria-hidden', 'true');
    cells.push(blank);
  }
  elements.calendarDays.replaceChildren(...cells);
}

function iconMarkup() {
  return '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 7 17 17M17 7 7 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
}

function editIconMarkup() {
  return '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m14 5 5 5M4 20l4.2-.9L19 8.3a2.1 2.1 0 0 0-3-3L5.2 16.1 4 20Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

function saveIconMarkup() {
  return '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

function visibleTasks() {
  if (currentFilter === 'active') return tasks.filter((task) => !task.completed);
  if (currentFilter === 'completed') return tasks.filter((task) => task.completed);
  return tasks;
}

function renderTask(task) {
  const item = document.createElement('li');
  item.className = `task-item${task.completed ? ' is-completed' : ''}`;

  const checkbox = document.createElement('input');
  checkbox.className = 'task-check';
  checkbox.type = 'checkbox';
  checkbox.checked = task.completed;
  checkbox.setAttribute('aria-label', `${task.completed ? '标记为未完成' : '标记为完成'}：${task.text}`);
  checkbox.addEventListener('change', () => {
    task.completed = checkbox.checked;
    saveTasks();
    render();
  });

  const text = document.createElement('span');
  text.className = 'task-text';
  text.textContent = task.text;

  const priority = document.createElement('select');
  priority.className = `task-priority priority-${task.priority}`;
  priority.setAttribute('aria-label', `“${task.text}”的优先级`);
  [['high', '高'], ['medium', '中'], ['low', '低']].forEach(([value, label]) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    option.selected = task.priority === value;
    priority.append(option);
  });
  priority.addEventListener('change', () => {
    task.priority = priority.value;
    priority.className = `task-priority priority-${task.priority}`;
    saveTasks();
  });

  const edit = document.createElement('button');
  edit.className = 'edit-button';
  edit.type = 'button';
  edit.innerHTML = editIconMarkup();
  edit.setAttribute('aria-label', `编辑任务：${task.text}`);
  edit.addEventListener('click', () => {
    const editor = item.querySelector('.task-edit-input');
    if (editor) {
      const updated = editor.value.trim();
      if (updated) task.text = updated.slice(0, 160);
      saveTasks();
      render();
      return;
    }
    const input = document.createElement('input');
    input.className = 'task-edit-input';
    input.type = 'text';
    input.maxLength = 160;
    input.value = task.text;
    input.setAttribute('aria-label', '编辑任务内容');
    text.replaceWith(input);
    edit.innerHTML = saveIconMarkup();
    edit.setAttribute('aria-label', `保存任务：${task.text}`);
    input.focus();
    input.select();
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') { event.preventDefault(); edit.click(); }
      if (event.key === 'Escape') render();
    });
  });

  const remove = document.createElement('button');
  remove.className = 'delete-button';
  remove.type = 'button';
  remove.innerHTML = iconMarkup();
  remove.setAttribute('aria-label', `删除任务：${task.text}`);
  remove.addEventListener('click', () => {
    tasks = tasks.filter((candidate) => candidate.id !== task.id);
    saveTasks();
    render();
  });

  item.append(checkbox, text, priority, edit, remove);
  return item;
}

function render() {
  const active = tasks.filter((task) => !task.completed).length;
  const completed = tasks.length - active;
  const shownTasks = visibleTasks();
  const progress = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;

  elements.activeCount.textContent = active;
  elements.completedCount.textContent = completed;
  elements.total.textContent = `${tasks.length} 项`;
  elements.progressPercent.innerHTML = `${progress}<span>%</span>`;
  elements.progressRing.style.setProperty('--progress', `${progress * 3.6}deg`);
  elements.progressRing.setAttribute('aria-label', `完成进度 ${progress}%`);
  elements.progressCaption.textContent = tasks.length === 0 ? '开始你的第一步' : completed === tasks.length ? '今天做得真棒' : `已完成 ${completed} 件`;
  elements.progressSubtitle.textContent = tasks.length === 0 ? '完成一件小事，积累一点成就感' : active ? `还有 ${active} 件事，慢慢来就好` : '今天的清单已经全部完成';
  elements.clearCompleted.hidden = completed === 0;
  renderCalendar();

  elements.list.replaceChildren(...shownTasks.map(renderTask));
  elements.empty.hidden = shownTasks.length > 0;
  if (shownTasks.length === 0) {
    const isFiltered = tasks.length > 0 && currentFilter !== 'all';
    elements.emptyTitle.textContent = isFiltered ? (currentFilter === 'active' ? '没有进行中的任务' : '还没有完成的任务') : '清单还是空的';
    elements.emptyCopy.textContent = isFiltered ? '切换筛选条件，看看其他任务。' : '写下第一件想做的事，让今天有个好开始。';
  }
}

function renderSuggestions() {
  const query = elements.input.value.trim().toLocaleLowerCase();
  const suggestions = taskHistory
    .filter((text) => !query || text.toLocaleLowerCase().includes(query));
  elements.suggestions.replaceChildren(...suggestions.map((text) => {
    const row = document.createElement('div');
    row.className = 'suggestion-row';
    const option = document.createElement('button');
    option.className = 'suggestion-option';
    option.type = 'button';
    option.setAttribute('role', 'option');
    option.textContent = text;
    option.addEventListener('pointerdown', (event) => event.preventDefault());
    option.addEventListener('click', () => {
      elements.input.value = text;
      elements.suggestions.hidden = true;
      elements.form.requestSubmit();
    });
    const remove = document.createElement('button');
    remove.className = 'suggestion-delete';
    remove.type = 'button';
    remove.innerHTML = iconMarkup();
    remove.setAttribute('aria-label', `从历史建议中删除：${text}`);
    remove.addEventListener('pointerdown', (event) => event.preventDefault());
    remove.addEventListener('click', () => {
      taskHistory = taskHistory.filter((item) => item !== text);
      saveTaskHistory();
      renderSuggestions();
      elements.input.focus();
    });
    row.append(option, remove);
    return row;
  }));
  elements.suggestions.hidden = suggestions.length === 0;
}

elements.form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = elements.input.value.trim();
  if (!text) {
    elements.input.focus();
    return;
  }
  tasks.unshift({ id: makeId(), text, completed: false, priority: elements.priorityInput.value });
  taskHistory = [text, ...taskHistory.filter((previous) => previous !== text)];
  currentFilter = 'all';
  elements.filters.forEach((button) => {
    const selected = button.dataset.filter === currentFilter;
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  saveTasks();
  saveTaskHistory();
  render();
  elements.form.reset();
  elements.suggestions.hidden = true;
  elements.input.focus();
});

elements.input.addEventListener('focus', renderSuggestions);
elements.input.addEventListener('click', renderSuggestions);
elements.input.addEventListener('input', renderSuggestions);
elements.input.addEventListener('blur', () => {
  window.setTimeout(() => { elements.suggestions.hidden = true; }, 120);
});

elements.filters.forEach((button) => {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;
    elements.filters.forEach((filterButton) => {
      const selected = filterButton === button;
      filterButton.classList.toggle('is-active', selected);
      filterButton.setAttribute('aria-pressed', String(selected));
    });
    render();
  });
});

elements.clearCompleted.addEventListener('click', () => {
  tasks = tasks.filter((task) => !task.completed);
  if (currentFilter === 'completed') currentFilter = 'all';
  elements.filters.forEach((button) => {
    const selected = button.dataset.filter === currentFilter;
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  saveTasks();
  render();
});

document.querySelector('#previous-month').addEventListener('click', () => {
  const date = new Date(shownMonth.year, shownMonth.month - 2, 1);
  shownMonth = { year: date.getFullYear(), month: date.getMonth() + 1, day: 1 };
  renderCalendar();
});

document.querySelector('#next-month').addEventListener('click', () => {
  const date = new Date(shownMonth.year, shownMonth.month, 1);
  shownMonth = { year: date.getFullYear(), month: date.getMonth() + 1, day: 1 };
  renderCalendar();
});

document.querySelector('#go-today').addEventListener('click', () => {
  shownMonth = beijingToday();
  renderCalendar();
});

render();
