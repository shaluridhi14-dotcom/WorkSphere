
document.addEventListener("DOMContentLoaded", async function () {

    const pageTitle = document.querySelector(".dashboard-topbar h2");

    if (!pageTitle || !pageTitle.textContent.includes("Employee Dashboard")) {
        return;
    }

    /* =================================
       1. CONFIGURATION & DOM HELPERS
    ================================= */

    const $ = id => document.getElementById(id);

    let currentUser = null;
    let projects = [];
    let tasks = [];
    let teams = [];
    let stats = {};
    let notifications = {};

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    function showToast(message) {
        let toast = $("employeeToast");

        if (!toast) {
            toast = document.createElement("div");
            toast.id = "employeeToast";

            toast.style.cssText = `
                position:fixed;
                top:25px;
                right:25px;
                background:#172b50;
                color:white;
                padding:14px 22px;
                border-radius:8px;
                font-size:13px;
                z-index:9999;
                box-shadow:0 5px 20px rgba(0,0,0,0.15);
                max-width:320px;
            `;

            document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.style.display = "block";

        clearTimeout(window.employeeToastTimer);

        window.employeeToastTimer = setTimeout(() => {
            toast.style.display = "none";
        }, 3000);
    }

    function formatDate(date) {
        if (!date) return "Not set";

        const parsed = new Date(date + "T00:00:00");

        if (isNaN(parsed.getTime())) return "Not set";

        return parsed.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function getToday() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return today;
    }

    function isOverdue(task) {
        if (!task.deadline || task.status === "completed") {
            return false;
        }

        const deadline = new Date(task.deadline + "T00:00:00");

        return !isNaN(deadline.getTime()) && deadline < getToday();
    }

    function getTaskStatus(status) {
        const statuses = {
            pending: "Pending",
            in_progress: "In Progress",
            completed: "Completed",
            in_review: "On Hold"
        };

        return statuses[status] || "Pending";
    }

    function getProjectStatus(status) {
        const statuses = {
            planned: "Planning",
            in_progress: "In Progress",
            completed: "Completed",
            on_hold: "On Hold"
        };

        return statuses[status] || status || "Planning";
    }

    function getPriority(priority) {
        if (!priority) return "Medium";
        return priority.charAt(0).toUpperCase() + priority.slice(1);
    }

    function getStatusClass(status) {
        if (status === "completed") return "status-completed";
        if (status === "in_progress") return "status-progress";
        if (status === "in_review") return "status-pending";
        return "status-pending";
    }

    function getPriorityClass(priority) {
        if (priority === "high") return "status-pending";
        if (priority === "medium") return "status-progress";
        return "status-completed";
    }

    function makeBadge(value, className) {
        return `
            <span class="status-badge ${className}">
                ${escapeHTML(value)}
            </span>
        `;
    }

    function emptyMessage(id, show) {
        const element = $(id);
        if (element) element.hidden = !show;
    }

    function getFullName(user) {
        const name = `${user.first_name || ""} ${user.last_name || ""}`.trim();
        return name || user.email || "Employee User";
    }

    /* =================================
       2. AUTHENTICATION & API DATA
    ================================= */

    async function loadInitialData() {
        try {
            const profileData = await apiRequest("/accounts/profile/");

            if (!profileData || profileData.role !== "employee") {
                showToast("Employee account required.");
                window.location.href = "login.html";
                return false;
            }

            currentUser = profileData;

            const results = await Promise.allSettled([
                apiRequest("/projects/"),
                apiRequest("/tasks/"),
                apiRequest("/teams/"),
                apiRequest("/dashboard/stats/")
            ]);

            projects = results[0].status === "fulfilled" ? results[0].value : [];
            tasks = results[1].status === "fulfilled" ? results[1].value : [];
            teams = results[2].status === "fulfilled" ? results[2].value : [];
            stats = results[3].status === "fulfilled" ? results[3].value : {};

            if (!Array.isArray(projects)) projects = [];
            if (!Array.isArray(tasks)) tasks = [];
            if (!Array.isArray(teams)) teams = [];

            if (results.some(result => result.status === "rejected")) {
                console.warn("Some employee dashboard data could not be loaded.", results);
            }

            return true;

        } catch (error) {
            console.error("Employee dashboard loading error:", error);
            showToast("Session expired. Please log in again.");

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1500);

            return false;
        }
    }

    /* =================================
       3. PROFILE DISPLAY
    ================================= */

    let employeeName = "Employee User";

    function updateProfileDisplay() {
        if (!currentUser) return;

        employeeName = getFullName(currentUser);

        if ($("employeeSidebarName")) {
            $("employeeSidebarName").textContent = employeeName;
        }

        if ($("employeeTopbarName")) {
            $("employeeTopbarName").textContent = employeeName;
        }

        document.querySelectorAll(".profile-avatar").forEach(avatar => {
            avatar.textContent = employeeName.charAt(0).toUpperCase();
        });
    }

    /* =================================
       4. TASK DATA HELPERS
    ================================= */

    function getEmployeeTasks() {
        return tasks;
    }

    function getTaskCounts() {
        const employeeTasks = getEmployeeTasks();

        return {
            total: employeeTasks.length,
            completed: employeeTasks.filter(task => task.status === "completed").length,
            progress: employeeTasks.filter(task => task.status === "in_progress").length,
            pending: employeeTasks.filter(task => task.status === "pending").length,
            onHold: employeeTasks.filter(task => task.status === "in_review").length,
            overdue: employeeTasks.filter(isOverdue).length
        };
    }

    /* =================================
       5. NAVIGATION
    ================================= */

    const sectionTitles = {
        overview: ["Employee Dashboard", "Manage your tasks and track your progress."],
        tasks: ["My Tasks", "View and update your assigned tasks."],
        projects: ["My Projects", "View your assigned projects."],
        deadlines: ["My Deadlines", "Track your upcoming deadlines."],
        team: ["Team Members", "View your workspace team."],
        activity: ["Activity", "Your recent task activity."],
        reports: ["Reports & Analytics", "Track your task performance and overall progress."],
        settings: ["Settings", "Manage your profile and preferences."]
    };

    function showSection(sectionName) {
        if (!sectionTitles[sectionName]) return;

        document.querySelectorAll(".dashboard-section").forEach(section => {
            section.hidden = section.id !== sectionName;
        });

        document.querySelectorAll(".sidebar-nav .sidebar-link").forEach(link => {
            link.classList.toggle("active", link.dataset.section === sectionName);
        });

        pageTitle.textContent = sectionTitles[sectionName][0];

        const description = document.querySelector(".dashboard-topbar p");

        if (description) {
            description.textContent = sectionTitles[sectionName][1];
        }

        history.replaceState(null, "", "#" + sectionName);

        if (sectionName === "tasks") {
            renderTasks();
            renderEmployeeKanban();
        }

        if (sectionName === "projects") renderProjects();
        if (sectionName === "deadlines") renderDeadlines();
        if (sectionName === "team") renderTeam();
        if (sectionName === "activity") renderActivity();
        if (sectionName === "reports") renderReports();
        if (sectionName === "settings") loadSettings();

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    document.querySelectorAll(".sidebar-nav [data-section]").forEach(link => {
        link.addEventListener("click", function (event) {
            event.preventDefault();
            showSection(link.dataset.section);
        });
    });

    document.querySelectorAll("[data-goto-section]").forEach(link => {
        link.addEventListener("click", function (event) {
            event.preventDefault();
            showSection(link.dataset.gotoSection);
        });
    });

    if ($("employeeViewTasksBtn")) {
        $("employeeViewTasksBtn").addEventListener("click", () => {
            showSection("tasks");
        });
    }

    /* =================================
       6. OVERVIEW
    ================================= */

    function renderOverview() {
        const counts = getTaskCounts();

        $("employeeTotalTasks").textContent = counts.total;
        $("employeeProgressTasks").textContent = counts.progress;
        $("employeeCompletedTasks").textContent = counts.completed;
        $("employeeOverdueTasks").textContent = counts.overdue;

        const rate = counts.total
            ? Math.round((counts.completed / counts.total) * 100)
            : 0;

        $("employeeCompletionRate").textContent = rate + "% completion rate";
        $("employeeProgressCount").textContent = counts.progress;
        $("employeeCompletedCount").textContent = counts.completed;
        $("employeePendingCount").textContent = counts.pending;

        const recentTasks = [...tasks]
            .sort((a, b) =>
                new Date(b.updated_at || b.created_at || 0) -
                new Date(a.updated_at || a.created_at || 0)
            )
            .slice(0, 5);

        $("employeeOverviewTasksTable").innerHTML = recentTasks.map(task => `
            <tr>
                <td><strong>${escapeHTML(task.title)}</strong></td>
                <td>${escapeHTML(task.project_name || "—")}</td>
                <td>${makeBadge(getPriority(task.priority), getPriorityClass(task.priority))}</td>
                <td>${makeBadge(getTaskStatus(task.status), getStatusClass(task.status))}</td>
                <td>${formatDate(task.deadline)}</td>
            </tr>
        `).join("");

        emptyMessage("employeeOverviewEmpty", recentTasks.length === 0);

        const upcoming = [...tasks]
            .filter(task => task.deadline && task.status !== "completed")
            .sort((a, b) => a.deadline.localeCompare(b.deadline))
            .slice(0, 4);

        $("employeeUpcomingDeadlines").innerHTML = upcoming.map(task => {
            const day = new Date(task.deadline + "T00:00:00").getDate();

            return `
                <div class="activity-item">
                    <div class="activity-avatar">${day}</div>
                    <div>
                        <p><strong>${escapeHTML(task.title)}</strong></p>
                        <span>
                            ${escapeHTML(task.project_name || "—")} ·
                            ${formatDate(task.deadline)}
                        </span>
                    </div>
                </div>
            `;
        }).join("");

        if (!upcoming.length) {
            $("employeeUpcomingDeadlines").innerHTML = "<p>No upcoming deadlines.</p>";
        }
    }

    /* =================================
       7. MY TASKS TABLE
    ================================= */

    function renderTasks() {
        $("employeeTasksTable").innerHTML = tasks.map(task => {
            const canUpdate = task.status !== "completed";

            return `
                <tr>
                    <td>
                        <strong>${escapeHTML(task.title)}</strong>
                        <br>
                        <small>${escapeHTML(task.description || "")}</small>
                    </td>
                    <td>${escapeHTML(task.project_name || "—")}</td>
                    <td>${makeBadge(getPriority(task.priority), getPriorityClass(task.priority))}</td>
                    <td>${makeBadge(getTaskStatus(task.status), getStatusClass(task.status))}</td>
                    <td>${formatDate(task.deadline)}</td>
                    <td>
                        <button
                            class="secondary-btn employee-update-btn"
                            data-task-id="${task.id}"
                            type="button"
                            ${canUpdate ? "" : "disabled"}>
                            ${canUpdate ? "Update Status" : "Completed"}
                        </button>
                    </td>
                </tr>
            `;
        }).join("");

        emptyMessage("employeeTasksEmpty", tasks.length === 0);

        document.querySelectorAll(".employee-update-btn").forEach(button => {
            button.addEventListener("click", function () {
                updateTaskStatus(Number(button.dataset.taskId));
            });
        });
    }

    /* =================================
       8. UPDATE TASK STATUS THROUGH API
    ================================= */

    async function updateTaskStatus(taskId, selectedStatus = null) {
        const task = tasks.find(item => item.id === taskId);

        if (!task) return;

        if (task.status === "completed") {
            showToast("This task is already completed.");
            return;
        }

        const nextStatus = selectedStatus || (
            task.status === "pending" ? "in_progress" : "completed"
        );

        const statusLabels = {
            pending: "Pending",
            in_progress: "In Progress",
            completed: "Completed"
        };

        if (!statusLabels[nextStatus]) return;

        const confirmed = confirm(
            `Change "${task.title}" status to ${statusLabels[nextStatus]}?`
        );

        if (!confirmed) return;

        try {
            await apiRequest(`/tasks/${taskId}/`, {
                method: "PATCH",
                body: JSON.stringify({ status: nextStatus })
            });

            const updatedTask = await apiRequest(`/tasks/${taskId}/`);

            const index = tasks.findIndex(item => item.id === taskId);

            if (index !== -1) {
                tasks[index] = updatedTask;
            }

            renderAll();
            showToast("Task status updated successfully.");

        } catch (error) {
            console.error("Task update error:", error);
            showToast(error.message || "Unable to update task status.");
        }
    }

    /* =================================
       9. EMPLOYEE KANBAN BOARD
    ================================= */

    function renderEmployeeKanban() {
        const todoColumn = $("employeeKanbanTodo");
        const progressColumn = $("employeeKanbanProgress");
        const doneColumn = $("employeeKanbanDone");

        if (!todoColumn || !progressColumn || !doneColumn) return;

        const columns = {
            pending: todoColumn,
            in_progress: progressColumn,
            completed: doneColumn
        };

        Object.values(columns).forEach(column => column.replaceChildren());

        const counts = {
            pending: 0,
            in_progress: 0,
            completed: 0
        };

        tasks.forEach(task => {
            if (!columns[task.status]) return;

            counts[task.status]++;

            const card = document.createElement("div");
            card.className = "kanban-card";
            card.draggable = task.status !== "completed";
            card.dataset.taskId = task.id;

            const title = document.createElement("h5");
            title.textContent = task.title || "Untitled Task";

            const description = document.createElement("p");
            description.className = "kanban-card-description";
            description.textContent = task.description || "No description available.";

            const project = document.createElement("p");
            project.className = "kanban-card-project";
            project.textContent = "Project: " + (task.project_name || "—");

            const meta = document.createElement("div");
            meta.className = "kanban-card-meta";

            const date = document.createElement("span");
            date.className = "kanban-card-date";
            date.textContent = "Due: " + formatDate(task.deadline);

            const priority = document.createElement("span");
            priority.className = "kanban-card-priority " +
                String(task.priority || "medium").toLowerCase();
            priority.textContent = getPriority(task.priority);

            meta.append(date, priority);
            card.append(title, description, project, meta);

            card.addEventListener("dragstart", function (event) {
                event.dataTransfer.setData("text/plain", String(task.id));
                event.dataTransfer.effectAllowed = "move";
                card.classList.add("dragging");
            });

            card.addEventListener("dragend", function () {
                card.classList.remove("dragging");

                document.querySelectorAll("#tasks .kanban-cards").forEach(column => {
                    column.classList.remove("drag-over");
                });
            });

            columns[task.status].appendChild(card);
        });

        Object.entries(columns).forEach(([status, column]) => {
            if (counts[status] === 0) {
                const empty = document.createElement("div");
                empty.className = "kanban-empty";
                empty.textContent = "No tasks here yet";
                column.appendChild(empty);
            }
        });

        $("employeeKanbanTodoCount").textContent = counts.pending;
        $("employeeKanbanProgressCount").textContent = counts.in_progress;
        $("employeeKanbanDoneCount").textContent = counts.completed;
    }

    /* =================================
       10. KANBAN DRAG & DROP
    ================================= */

    document.querySelectorAll("#tasks .kanban-cards").forEach(column => {
        column.addEventListener("dragover", function (event) {
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            column.classList.add("drag-over");
        });

        column.addEventListener("dragleave", function (event) {
            if (!column.contains(event.relatedTarget)) {
                column.classList.remove("drag-over");
            }
        });

        column.addEventListener("drop", async function (event) {
            event.preventDefault();
            column.classList.remove("drag-over");

            const taskId = Number(event.dataTransfer.getData("text/plain"));

            const newStatus = {
                Pending: "pending",
                "In Progress": "in_progress",
                Completed: "completed"
            }[column.dataset.status];

            if (!taskId || !newStatus) return;

            const task = tasks.find(item => item.id === taskId);

            if (!task || task.status === newStatus) return;

            await updateTaskStatus(taskId, newStatus);
        });
    });

    /* =================================
       11. MY PROJECTS
    ================================= */

    function renderProjects() {
        $("employeeProjectsTable").innerHTML = projects.map(project => {
            const progress = Math.min(
                100,
                Math.max(0, Number(project.progress) || 0)
            );

            return `
                <tr>
                    <td><strong>${escapeHTML(project.name)}</strong></td>
                    <td>${escapeHTML(project.manager_name || "Not assigned")}</td>
                    <td>${makeBadge(getPriority(project.priority), getPriorityClass(project.priority))}</td>
                    <td>
                        ${makeBadge(
                            getProjectStatus(project.status),
                            project.status === "completed"
                                ? "status-completed"
                                : project.status === "in_progress"
                                    ? "status-progress"
                                    : "status-pending"
                        )}
                    </td>
                    <td>${formatDate(project.deadline)}</td>
                    <td>
                        <div class="progress-track">
                            <div class="progress-fill" style="width:${progress}%"></div>
                        </div>
                        ${progress}%
                    </td>
                </tr>
            `;
        }).join("");

        emptyMessage("employeeProjectsEmpty", projects.length === 0);
    }

    /* =================================
       12. DEADLINES
    ================================= */

    function renderDeadlines() {
        const sortedTasks = [...tasks].sort((a, b) => {
            return (a.deadline || "9999-12-31").localeCompare(
                b.deadline || "9999-12-31"
            );
        });

        $("employeeDeadlinesTable").innerHTML = sortedTasks.map(task => `
            <tr>
                <td><strong>${escapeHTML(task.title)}</strong></td>
                <td>${escapeHTML(task.project_name || "—")}</td>
                <td>${formatDate(task.deadline)}</td>
                <td>
                    ${makeBadge(
                        isOverdue(task) ? "Overdue" : getTaskStatus(task.status),
                        isOverdue(task) ? "status-pending" : getStatusClass(task.status)
                    )}
                </td>
                <td>${makeBadge(getPriority(task.priority), getPriorityClass(task.priority))}</td>
            </tr>
        `).join("");

        emptyMessage("employeeDeadlinesEmpty", sortedTasks.length === 0);
    }

    /* =================================
       13. TEAM MEMBERS - UPDATED
    ================================= */

    function renderTeam() {
        const teamMembers = new Map();

        teams.forEach(team => {
            const members = Array.isArray(team.members_details)
                ? team.members_details
                : [];

            // Add assigned employees
            members.forEach(member => {
                if (Number(member.id) === Number(currentUser.id)) return;

                teamMembers.set(String(member.id), {
                    id: member.id,
                    name: member.name ||
                        `${member.first_name || ""} ${member.last_name || ""}`.trim() ||
                        "Team Member",
                    email: member.email || "",
                    role: member.role || "employee",
                    is_active: member.is_active !== false
                });
            });

            // Add manager
            if (
                team.manager &&
                Number(team.manager) !== Number(currentUser.id)
            ) {
                teamMembers.set(String(team.manager), {
                    id: team.manager,
                    name: team.manager_name || "Team Manager",
                    email: team.manager_email || "",
                    role: "manager",
                    is_active: true
                });
            }
        });

        const memberList = [...teamMembers.values()];

        $("employeeTeamTable").innerHTML = memberList.map(member => `
            <tr>
                <td>
                    <strong>${escapeHTML(member.name)}</strong>
                </td>
                <td>${escapeHTML(member.email || "—")}</td>
                <td>${escapeHTML(member.role)}</td>
                <td>
                    ${makeBadge(
                        member.is_active ? "Active" : "Inactive",
                        member.is_active ? "status-completed" : "status-pending"
                    )}
                </td>
            </tr>
        `).join("");

        emptyMessage("employeeTeamEmpty", memberList.length === 0);
    }

    /* =================================
       14. ACTIVITY
    ================================= */

    function renderActivity() {
        const recentTasks = [...tasks].sort((a, b) =>
            new Date(b.updated_at || b.created_at || 0) -
            new Date(a.updated_at || a.created_at || 0)
        );

        $("employeeActivityList").innerHTML = recentTasks.map(task => `
            <div class="activity-item">
                <div class="activity-avatar">✓</div>
                <div>
                    <p><strong>${escapeHTML(task.title)}</strong></p>
                    <span>
                        ${escapeHTML(task.project_name || "—")} ·
                        Status: ${escapeHTML(getTaskStatus(task.status))}
                    </span>
                </div>
            </div>
        `).join("");

        emptyMessage("employeeActivityEmpty", recentTasks.length === 0);
    }

    /* =================================
       15. REPORTS & ANALYTICS
    ================================= */

    function renderReports() {
        const counts = getTaskCounts();

        $("employeeReportTotalTasks").textContent = counts.total;
        $("employeeReportPending").textContent = counts.pending;
        $("employeeReportProgress").textContent = counts.progress;
        $("employeeReportCompleted").textContent = counts.completed;

        renderTaskPieChart(counts);
    }

    /* =================================
       16. TASK PIE CHART
    ================================= */

    function renderTaskPieChart(counts) {
        const chartContainer = $("employeeTaskPieChart");

        if (!chartContainer) return;

        const total = counts.total;
        const pending = counts.pending;
        const progress = counts.progress;
        const completed = counts.completed;

        let chartBackground = "#e9edf3";

        if (total > 0) {
            const pendingEnd = (pending / total) * 100;
            const progressEnd = ((pending + progress) / total) * 100;

            chartBackground = `
                conic-gradient(
                    #f0a34a 0% ${pendingEnd}%,
                    #4385d5 ${pendingEnd}% ${progressEnd}%,
                    #35a477 ${progressEnd}% 100%
                )
            `;
        }

        const pendingPercent = total ? Math.round((pending / total) * 100) : 0;
        const progressPercent = total ? Math.round((progress / total) * 100) : 0;
        const completedPercent = total ? Math.round((completed / total) * 100) : 0;

        chartContainer.innerHTML = `
            <div style="
                display:flex;
                align-items:center;
                justify-content:center;
                flex-wrap:wrap;
                gap:55px;
                width:100%;
                padding:25px 15px;
            ">
                <div style="
                    width:220px;
                    height:220px;
                    border-radius:50%;
                    background:${chartBackground};
                    flex-shrink:0;
                    box-shadow:0 5px 20px rgba(23,43,80,0.10);
                "></div>

                <div style="
                    min-width:220px;
                    display:flex;
                    flex-direction:column;
                    gap:20px;
                ">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:30px;">
                        <span style="color:#586575;font-size:14px;">🟠 Pending</span>
                        <strong style="color:#172b50;">
                            ${pending}
                            <small style="color:#8490a0;font-weight:400;">(${pendingPercent}%)</small>
                        </strong>
                    </div>

                    <div style="display:flex;align-items:center;justify-content:space-between;gap:30px;">
                        <span style="color:#586575;font-size:14px;">🔵 In Progress</span>
                        <strong style="color:#172b50;">
                            ${progress}
                            <small style="color:#8490a0;font-weight:400;">(${progressPercent}%)</small>
                        </strong>
                    </div>

                    <div style="display:flex;align-items:center;justify-content:space-between;gap:30px;">
                        <span style="color:#586575;font-size:14px;">🟢 Completed</span>
                        <strong style="color:#172b50;">
                            ${completed}
                            <small style="color:#8490a0;font-weight:400;">(${completedPercent}%)</small>
                        </strong>
                    </div>

                    <div style="
                        border-top:1px solid #e5e9f0;
                        padding-top:15px;
                        color:#172b50;
                        font-size:14px;
                    ">
                        Total Tasks: <strong>${total}</strong>
                    </div>
                </div>
            </div>

            ${total === 0 ? `
                <p style="text-align:center;color:#8490a0;font-size:13px;">
                    No task data available yet.
                </p>
            ` : ""}
        `;
    }

    /* =================================
       17. SETTINGS
    ================================= */

    function loadSettings() {
        if (!currentUser) return;

        $("employeeProfileName").value = employeeName;
        $("employeeProfileEmail").value = currentUser.email || "";
        $("employeeProfileRole").value = "Employee";

        $("employeeProfileName").readOnly = false;
        $("employeeProfileEmail").readOnly = false;

        try {
            notifications = JSON.parse(
                localStorage.getItem("worksphereEmployeeNotifications")
            ) || {};
        } catch {
            notifications = {};
        }

        $("employeeTaskNotifications").checked = notifications.tasks !== false;
        $("employeeDeadlineNotifications").checked = notifications.deadlines !== false;
        $("employeeTeamNotifications").checked = notifications.team !== false;
    }

    // UPDATE EMPLOYEE PROFILE

    if ($("employeeProfileForm")) {
        $("employeeProfileForm").addEventListener("submit", async function (event) {
            event.preventDefault();

            const fullNameValue = $("employeeProfileName").value.trim();
            const emailValue = $("employeeProfileEmail").value.trim();

            if (!fullNameValue || !emailValue) {
                showToast("Please fill in all profile details.");
                return;
            }

            const nameParts = fullNameValue.split(/\s+/);

            const payload = {
                first_name: nameParts[0],
                last_name: nameParts.slice(1).join(" "),
                email: emailValue
            };

            try {
                const response = await apiRequest(
                    "/accounts/profile/update/",
                    {
                        method: "PATCH",
                        body: JSON.stringify(payload)
                    }
                );

                currentUser = {
                    ...currentUser,
                    ...response.user
                };

                employeeName = getFullName(currentUser);

                localStorage.setItem(
                    "worksphereCurrentUser",
                    JSON.stringify(currentUser)
                );

                updateProfileDisplay();
                loadSettings();

                showToast("Profile updated successfully.");

            } catch (error) {
                console.error("Employee profile update error:", error);
                showToast(error.message || "Unable to update profile.");
            }
        });
    }

    // SAVE NOTIFICATION PREFERENCES

    if ($("employeeNotificationForm")) {
        $("employeeNotificationForm").addEventListener("submit", function (event) {
            event.preventDefault();

            notifications = {
                tasks: $("employeeTaskNotifications").checked,
                deadlines: $("employeeDeadlineNotifications").checked,
                team: $("employeeTeamNotifications").checked
            };

            localStorage.setItem(
                "worksphereEmployeeNotifications",
                JSON.stringify(notifications)
            );

            showToast("Notification preferences saved on this device.");
        });
    }

    /* =================================
       18. NOTIFICATIONS
    ================================= */

    const notificationBtn = document.querySelector(".notification-btn");

    if (notificationBtn) {
        notificationBtn.addEventListener("click", function () {
            showToast("You are all caught up!");
        });
    }

    /* =================================
       19. LOGOUT
    ================================= */

    const logoutLink = document.querySelector(".logout-link");

    if (logoutLink) {
        logoutLink.addEventListener("click", async function (event) {
            event.preventDefault();

            try {
                await apiRequest("/accounts/logout/", {
                    method: "POST"
                });
            } catch (error) {
                console.error("Logout error:", error);
            }

            localStorage.removeItem("worksphereCurrentUser");
            window.location.href = "login.html";
        });
    }

    /* =================================
       20. REFRESH ALL DISPLAYED DATA
    ================================= */

    function renderAll() {
        renderOverview();
        renderTasks();
        renderEmployeeKanban();
        renderProjects();
        renderDeadlines();
        renderTeam();
        renderActivity();
        renderReports();
    }

    /* =================================
       21. INITIALIZATION
    ================================= */

    const authenticated = await loadInitialData();

    if (!authenticated) return;

    updateProfileDisplay();
    loadSettings();
    renderAll();

    const initialSection = window.location.hash.replace("#", "");

    showSection(
        sectionTitles[initialSection]
            ? initialSection
            : "overview"
    );

});
