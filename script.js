
// ======================================
// DAYLIST 2.0 - APPLICATION LOGIC
// ======================================

const $ = id => document.getElementById(id);

const KEY = "daylist_v2_tasks";
const THEME = "daylist_v2_theme";

let tasks = loadTasks();
let calendarDate = new Date();
let selectedDate = dateKey(new Date());

function loadTasks() {
    try {
        const data = JSON.parse(localStorage.getItem(KEY) || "[]");
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function saveTasks() {
    localStorage.setItem(KEY, JSON.stringify(tasks));
}

function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}

function isOverdue(task) {
    return task.dueDate && task.dueDate < dateKey(new Date()) && !task.completed;
}

function formatDate(value) {
    if (!value) return "No deadline";
    return new Date(value + "T00:00:00").toLocaleDateString("en-IN", {
        day:"numeric", month:"short", year:"numeric"
    });
}

// ======================================
// NAVIGATION
// ======================================

function showPage(page) {
    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));

    $(page).classList.add("active");

    const button = document.querySelector(`[data-page="${page}"]`);
    if (button) button.classList.add("active");

    $("pageTitle").textContent = {
        dashboard:"Dashboard",
        tasks:"My Tasks",
        calendar:"Calendar",
        focus:"Focus Room",
        analytics:"Analytics",
        settings:"Settings"
    }[page];

    if (page === "calendar") renderCalendar();
    if (page === "analytics") renderChart();
}

document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => showPage(button.dataset.page));
});

document.querySelectorAll("[data-goto]").forEach(button => {
    button.addEventListener("click", () => showPage(button.dataset.goto));
});

// ======================================
// DATE
// ======================================

$("headerDate").textContent = new Date().toLocaleDateString("en-IN", {
    day:"numeric", month:"short", year:"numeric"
});

// ======================================
// ADD TASK
// ======================================

$("taskForm").addEventListener("submit", event => {
    event.preventDefault();

    const text = $("taskInput").value.trim();
    if (!text) return;

    tasks.unshift({
        id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
        text,
        category:$("categoryInput").value,
        priority:$("priorityInput").value,
        dueDate:$("dueDateInput").value,
        completed:false,
        createdAt:new Date().toISOString()
    });

    saveTasks();
    $("taskForm").reset();
    renderAll();
});

// ======================================
// TASK DISPLAY
// ======================================

function renderTasks() {
    const search = $("searchInput").value.toLowerCase().trim();
    const filter = $("filterInput").value;
    const sort = $("sortInput").value;

    let visible = tasks.filter(task => {
        const matchesSearch = task.text.toLowerCase().includes(search);

        let matchesFilter = true;
        if (filter === "active") matchesFilter = !task.completed;
        if (filter === "completed") matchesFilter = task.completed;
        if (filter === "overdue") matchesFilter = isOverdue(task);

        return matchesSearch && matchesFilter;
    });

    if (sort === "priority") {
        const rank = {High:0, Medium:1, Low:2};
        visible.sort((a,b) => rank[a.priority] - rank[b.priority]);
    }

    if (sort === "date") {
        visible.sort((a,b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"));
    }

    if (sort === "newest") {
        visible.sort((a,b) => b.createdAt.localeCompare(a.createdAt));
    }

    $("taskList").innerHTML = "";

    visible.forEach(task => {
        const row = document.createElement("div");
        row.className = "task-row" + (task.completed ? " completed" : "");

        const check = document.createElement("input");
        check.type = "checkbox";
        check.checked = task.completed;
        check.setAttribute("aria-label", "Complete task");

        check.addEventListener("change", () => {
            task.completed = check.checked;
            saveTasks();
            renderAll();
        });

        const info = document.createElement("div");
        info.className = "task-info";

        const name = document.createElement("strong");
        name.textContent = task.text;

        const meta = document.createElement("p");

        const category = document.createElement("span");
        category.className = "tag";
        category.textContent = task.category;

        const priority = document.createElement("span");
        priority.className = "tag " + task.priority.toLowerCase();
        priority.textContent = task.priority;

        const due = document.createElement("span");
        due.className = isOverdue(task) ? "overdue" : "";
        due.textContent = " · " + formatDate(task.dueDate);

        meta.append(category, priority, due);
        info.append(name, meta);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const edit = document.createElement("button");
        edit.textContent = "✎";
        edit.title = "Edit task";
        edit.addEventListener("click", () => editTask(task));

        const del = document.createElement("button");
        del.textContent = "×";
        del.title = "Delete task";
        del.addEventListener("click", () => deleteTask(task.id));

        actions.append(edit, del);
        row.append(check, info, actions);
        $("taskList").append(row);
    });

    $("emptyTasks").classList.toggle("hidden", visible.length > 0);
    $("taskCount").textContent = visible.length + " tasks";
}

function editTask(task) {
    const text = prompt("Edit task name:", task.text);
    if (text === null) return;
    if (!text.trim()) return alert("Task name cannot be empty.");

    task.text = text.trim();

    const category = prompt("Category (Personal, Study, Work, Health, Other):", task.category);
    if (category && ["Personal","Study","Work","Health","Other"].includes(category.trim())) {
        task.category = category.trim();
    }

    const priority = prompt("Priority (High, Medium, Low):", task.priority);
    if (priority && ["High","Medium","Low"].includes(priority.trim())) {
        task.priority = priority.trim();
    }

    const dueDate = prompt("Due date (YYYY-MM-DD), or leave empty:", task.dueDate || "");
    if (dueDate !== null) task.dueDate = dueDate;

    saveTasks();
    renderAll();
}

function deleteTask(id) {
    if (!confirm("Delete this task?")) return;
    tasks = tasks.filter(task => task.id !== id);
    saveTasks();
    renderAll();
}

// ======================================
// SEARCH, FILTER, SORT
// ======================================

["searchInput","filterInput","sortInput"].forEach(id => {
    $(id).addEventListener("input", renderTasks);
    $(id).addEventListener("change", renderTasks);
});

$("clearCompleted").addEventListener("click", () => {
    if (!tasks.some(t => t.completed)) return alert("No completed tasks.");
    if (!confirm("Clear all completed tasks?")) return;

    tasks = tasks.filter(t => !t.completed);
    saveTasks();
    renderAll();
});

// ======================================
// DASHBOARD STATISTICS
// ======================================

function renderDashboard() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const overdue = tasks.filter(isOverdue).length;
    const percent = total ? Math.round(completed / total * 100) : 0;

    $("totalCount").textContent = total;
    $("completedCount").textContent = completed;
    $("pendingCount").textContent = pending;
    $("overdueCount").textContent = overdue;

    $("progressPercent").textContent = percent + "%";
    $("progressBar").style.width = percent + "%";
    $("progressText").textContent = `${completed} of ${total} tasks completed`;

    const upcoming = tasks
        .filter(t => !t.completed)
        .sort((a,b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"))
        .slice(0,5);

    $("upcomingTasks").innerHTML = "";

    if (!upcoming.length) {
        $("upcomingTasks").textContent = "No upcoming tasks. Enjoy your free time!";
    }

    upcoming.forEach(task => {
        const item = document.createElement("div");
        item.className = "task-row";

        const name = document.createElement("strong");
        name.textContent = task.text;

        const date = document.createElement("span");
        date.className = "muted";
        date.textContent = formatDate(task.dueDate);

        item.append(name, date);
        $("upcomingTasks").append(item);
    });
}

// ======================================
// CALENDAR
// ======================================

function renderCalendar() {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    $("calendarTitle").textContent = calendarDate.toLocaleDateString("en-IN", {
        month:"long", year:"numeric"
    });

    const firstDay = new Date(year, month, 1).getDay();
    const days = new Date(year, month + 1, 0).getDate();

    const grid = $("calendarGrid");
    grid.innerHTML = "";

    ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].forEach(day => {
        const cell = document.createElement("div");
        cell.textContent = day;
        cell.style.color = "var(--muted)";
        cell.style.padding = "10px 0";
        cell.style.fontSize = "10px";
        grid.append(cell);
    });

    for (let i = 0; i < firstDay; i++) {
        grid.append(document.createElement("div"));
    }

    for (let day = 1; day <= days; day++) {
        const key = dateKey(new Date(year,month,day));
        const cell = document.createElement("button");
        cell.className = "calendar-day";
        cell.textContent = day;

        if (tasks.some(t => t.dueDate === key)) cell.classList.add("has-task");
        if (selectedDate === key) cell.classList.add("selected");

        cell.addEventListener("click", () => {
            selectedDate = key;
            renderCalendar();
            showDateTasks();
        });

        grid.append(cell);
    }

    showDateTasks();
}

function showDateTasks() {
    const matches = tasks.filter(t => t.dueDate === selectedDate);
    $("selectedDateTasks").textContent = "";

    const heading = document.createElement("strong");
    heading.textContent = "Tasks for " + formatDate(selectedDate);
    $("selectedDateTasks").append(heading);

    if (!matches.length) {
        $("selectedDateTasks").append(document.createTextNode(" · No tasks scheduled."));
    }

    matches.forEach(task => {
        const line = document.createElement("div");
        line.textContent = (task.completed ? "✓ " : "○ ") + task.text;
        $("selectedDateTasks").append(line);
    });
}

$("prevMonth").addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth()-1);
    renderCalendar();
});

$("nextMonth").addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth()+1);
    renderCalendar();
});

// ======================================
// POMODORO TIMER
// ======================================

let timerSeconds = 25 * 60;
let timerInterval = null;
let sessions = Number(localStorage.getItem("daylistSessions") || 0);

function displayTimer() {
    const minutes = Math.floor(timerSeconds / 60);
    const seconds = timerSeconds % 60;
    $("timer").textContent =
        String(minutes).padStart(2,"0") + ":" +
        String(seconds).padStart(2,"0");
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    $("startTimer").textContent = "Start";
}

function resetTimer() {
    stopTimer();
    displayTimer();
    $("timerStatus").textContent = "Ready when you are.";
}

$("startTimer").addEventListener("click", () => {
    if (timerInterval) {
        stopTimer();
        return;
    }

    $("startTimer").textContent = "Pause";
    $("timerStatus").textContent = "Stay focused. You've got this!";

    timerInterval = setInterval(() => {
        timerSeconds--;
        displayTimer();

        if (timerSeconds <= 0) {
            stopTimer();
            $("timerStatus").textContent = "Session complete! Great work.";

            if (timerMode === 25) {
                sessions++;
                localStorage.setItem("daylistSessions", sessions);
                updateSessions();
            }

            alert("Timer finished!");
        }
    }, 1000);
});

$("resetTimer").addEventListener("click", resetTimer);

let timerMode = 25;

document.querySelectorAll("[data-minutes]").forEach(button => {
    button.addEventListener("click", () => {
        timerMode = Number(button.dataset.minutes);
        timerSeconds = timerMode * 60;

        document.querySelectorAll("[data-minutes]").forEach(b => b.classList.remove("active"));
        button.classList.add("active");

        resetTimer();
        displayTimer();
        $("timerStatus").textContent = button.textContent + " selected.";
    });
});

function updateSessions() {
    $("focusSessions").textContent = sessions + " focus sessions completed";
}

updateSessions();

// ======================================
// ANALYTICS
// ======================================

let chartInstance = null;

function renderChart() {
    const completed = tasks.filter(t => t.completed).length;
    const pending = tasks.length - completed;
    const percent = tasks.length ? Math.round(completed/tasks.length*100) : 0;

    $("completionRate").textContent = percent + "%";
    $("analyticsCompleted").textContent = completed;

    if (chartInstance) chartInstance.destroy();

    chartInstance = new Chart($("productivityChart"), {
        type:"doughnut",
        data:{
            labels:["Completed","Pending"],
            datasets:[{
                data:[completed,pending],
                backgroundColor:["#9a83d0","#eee8f7"],
                borderWidth:0
            }]
        },
        options:{
            responsive:true,
            maintainAspectRatio:false,
            plugins:{legend:{position:"bottom"}}
        }
    });
}

// ======================================
// DARK MODE
// ======================================

function applyTheme(theme) {
    document.body.classList.toggle("dark",theme==="dark");
    $("themeToggle").textContent = theme==="dark" ? "☀" : "☾";
}

applyTheme(localStorage.getItem(THEME) || "light");

function toggleTheme() {
    const next = document.body.classList.contains("dark") ? "light" : "dark";
    localStorage.setItem(THEME,next);
    applyTheme(next);
}

$("themeToggle").addEventListener("click",toggleTheme);
$("settingsTheme").addEventListener("click",toggleTheme);

// ======================================
// EXPORT AND IMPORT
// ======================================

$("exportBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(tasks,null,2)],{type:"application/json"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "daylist-backup.json";
    link.click();

    URL.revokeObjectURL(url);
});

$("importInput").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;

    try {
        const data = JSON.parse(await file.text());

        if (!Array.isArray(data) || !data.every(t =>
            t && typeof t.text === "string" &&
            typeof t.completed === "boolean" &&
            typeof t.id === "string"
        )) {
            throw new Error("Invalid backup");
        }

        tasks = data;
        saveTasks();
        renderAll();
        alert("Backup imported successfully!");
    } catch {
        alert("Invalid Daylist backup file.");
    }

    event.target.value = "";
});

$("resetData").addEventListener("click", () => {
    if (!confirm("Permanently delete all tasks?")) return;
    tasks = [];
    saveTasks();
    renderAll();
});

// ======================================
// INITIALIZE
// ======================================

function renderAll() {
    renderTasks();
    renderDashboard();
    if ($("calendar").classList.contains("active")) renderCalendar();
    if ($("analytics").classList.contains("active")) renderChart();
}

renderAll();
displayTimer();
