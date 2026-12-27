
document.addEventListener("DOMContentLoaded", function () {

    const pageTitle = document.querySelector(".dashboard-topbar h2");

    if (!pageTitle || pageTitle.textContent.trim() !== "Employee Dashboard") {
        return;
    }

    /* =================================
       1. STORAGE HELPERS
    ================================= */

    function readData(key) {
        try {
            const data = JSON.parse(localStorage.getItem(key));
            return Array.isArray(data) ? data : [];
        } catch {
            return [];
        }
    }

    function readObject(key) {
        try {
            const data = JSON.parse(localStorage.getItem(key));

            return data && typeof data === "object" && !Array.isArray(data)
                ? data
                : {};

        } catch {
            return {};
        }
    }

    function saveData(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }

    let projects = readData("worksphereProjects");
    let tasks = readData("worksphereTasks");
    let members = readData("worksphereMembers");

    let profile = readObject("worksphereEmployeeSettings");
    let employeeName = profile.name || "Employee User";


    /* =================================
       2. DOM HELPERS
    ================================= */

    const $ = id => document.getElementById(id);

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
                position: fixed;
                top: 25px;
                right: 25px;
                background: #172b50;
                color: white;
                padding: 14px 22px;
                border-radius: 8px;
                font-size: 13px;
                z-index: 9999;
                box-shadow: 0 5px 20px rgba(0,0,0,0.15);
                max-width: 320px;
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


    /* =================================
       3. EMPLOYEE DATA FILTERS
    ================================= */

    function getEmployeeTasks() {

        return tasks
            .map((task, index) => ({
                ...task,
                originalIndex: index
            }))
            .filter(task =>
                String(task.assignee || "").trim().toLowerCase() ===
                employeeName.trim().toLowerCase()
            );
    }

    function getEmployeeProjects() {

        const employeeTasks = getEmployeeTasks();

        const assignedProjectNames = [
            ...new Set(employeeTasks.map(task => task.project).filter(Boolean))
        ];

        return projects.filter(project =>
            assignedProjectNames.some(name =>
                String(name).trim().toLowerCase() ===
                String(project.name).trim().toLowerCase()
            )
        );
    }


    /* =================================
       4. COMMON HELPERS
    ================================= */

    function getStatus(status) {

        const value = String(status || "Pending").toLowerCase();

        if (value === "completed") return "Completed";

        if (value === "in progress") return "In Progress";

        return "Pending";
    }

    function getStatusClass(status) {

        const value = getStatus(status);

        if (value === "Completed") return "status-completed";

        if (value === "In Progress") return "status-progress";

        return "status-pending";
    }

    function getPriorityClass(priority) {

        const value = String(priority || "").toLowerCase();

        if (value === "high") return "status-pending";

        if (value === "medium") return "status-progress";

        return "status-completed";
    }

    function formatDate(date) {

        if (!date) return "Not set";

        const parsed = new Date(date + "T00:00:00");

        if (isNaN(parsed.getTime())) return escapeHTML(date);

        return parsed.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function isOverdue(task) {

        if (!task.dueDate || getStatus(task.status) === "Completed") {
            return false;
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const due = new Date(task.dueDate + "T00:00:00");

        return !isNaN(due.getTime()) && due < today;
    }

    function makeBadge(value, className) {

        return `<span class="status-badge ${className}">
            ${escapeHTML(value)}
        </span>`;
    }

    function emptyMessage(id, show) {

        const element = $(id);

        if (element) element.hidden = !show;
    }

    function getTaskCounts() {

        const employeeTasks = getEmployeeTasks();

        return {
            total: employeeTasks.length,

            completed: employeeTasks.filter(
                task => getStatus(task.status) === "Completed"
            ).length,

            progress: employeeTasks.filter(
                task => getStatus(task.status) === "In Progress"
            ).length,

            pending: employeeTasks.filter(
                task => getStatus(task.status) === "Pending"
            ).length,

            overdue: employeeTasks.filter(isOverdue).length
        };
    }


    /* =================================
       5. PROFILE DISPLAY
    ================================= */

    function updateProfileDisplay() {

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
       6. NAVIGATION
    ================================= */

    const sectionTitles = {

        overview: [
            "Employee Dashboard",
            "Manage your tasks and track your progress."
        ],

        tasks: [
            "My Tasks",
            "View and update your assigned tasks."
        ],

        projects: [
            "My Projects",
            "View your assigned projects."
        ],

        deadlines: [
            "My Deadlines",
            "Track your upcoming deadlines."
        ],

        team: [
            "Team Members",
            "View your workspace team."
        ],

        activity: [
            "Activity",
            "Your recent task activity."
        ],

        reports: [
            "Reports & Analytics",
            "Track your task performance and overall progress."
        ],

        settings: [
            "Settings",
            "Manage your profile and preferences."
        ]

    };


    function showSection(sectionName) {

        if (!sectionTitles[sectionName]) return;

        document.querySelectorAll(".dashboard-section").forEach(section => {

            section.hidden = section.id !== sectionName;

        });

        document.querySelectorAll(".sidebar-nav .sidebar-link").forEach(link => {

            link.classList.toggle(
                "active",
                link.dataset.section === sectionName
            );

        });

        pageTitle.textContent = sectionTitles[sectionName][0];

        const description = document.querySelector(".dashboard-topbar p");

        if (description) {
            description.textContent = sectionTitles[sectionName][1];
        }

        history.replaceState(null, "", "#" + sectionName);

        if (sectionName === "settings") loadSettings();

        if (sectionName === "tasks") {
            renderTasks();
            renderEmployeeKanban();
        }

        if (sectionName === "projects") renderProjects();

        if (sectionName === "deadlines") renderDeadlines();

        if (sectionName === "team") renderTeam();

        if (sectionName === "activity") renderActivity();

        if (sectionName === "reports") renderReports();

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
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
       7. OVERVIEW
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

        $("employeeCompletionRate").textContent =
            rate + "% completion rate";

        $("employeeProgressCount").textContent = counts.progress;

        $("employeeCompletedCount").textContent = counts.completed;

        $("employeePendingCount").textContent = counts.pending;


        // Latest assigned tasks

        const recentTasks = getEmployeeTasks().slice(-5).reverse();

        $("employeeOverviewTasksTable").innerHTML = recentTasks.map(task => `

            <tr>
                <td><strong>${escapeHTML(task.name)}</strong></td>

                <td>${escapeHTML(task.project)}</td>

                <td>
                    ${makeBadge(
                        task.priority || "Medium",
                        getPriorityClass(task.priority)
                    )}
                </td>

                <td>
                    ${makeBadge(
                        getStatus(task.status),
                        getStatusClass(task.status)
                    )}
                </td>

                <td>${formatDate(task.dueDate)}</td>
            </tr>

        `).join("");

        emptyMessage("employeeOverviewEmpty", recentTasks.length === 0);


        // Upcoming deadlines

        const upcoming = getEmployeeTasks()
            .filter(task =>
                task.dueDate &&
                getStatus(task.status) !== "Completed"
            )
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
            .slice(0, 4);

        $("employeeUpcomingDeadlines").innerHTML = upcoming.map(task => {

            const day = new Date(
                task.dueDate + "T00:00:00"
            ).getDate();

            return `

                <div class="activity-item">

                    <div class="activity-avatar">${day}</div>

                    <div>
                        <p><strong>${escapeHTML(task.name)}</strong></p>

                        <span>
                            ${escapeHTML(task.project)} ·
                            ${formatDate(task.dueDate)}
                        </span>
                    </div>

                </div>

            `;

        }).join("");

        if (!upcoming.length) {

            $("employeeUpcomingDeadlines").innerHTML =
                "<p>No upcoming deadlines.</p>";

        }

    }


    /* =================================
       8. MY TASKS TABLE
    ================================= */

    function renderTasks() {

        const employeeTasks = getEmployeeTasks();

        $("employeeTasksTable").innerHTML = employeeTasks.map(task => `

            <tr>

                <td>
                    <strong>${escapeHTML(task.name)}</strong>
                    <br>
                    <small>${escapeHTML(task.description || "")}</small>
                </td>

                <td>${escapeHTML(task.project)}</td>

                <td>
                    ${makeBadge(
                        task.priority || "Medium",
                        getPriorityClass(task.priority)
                    )}
                </td>

                <td>
                    ${makeBadge(
                        getStatus(task.status),
                        getStatusClass(task.status)
                    )}
                </td>

                <td>${formatDate(task.dueDate)}</td>

                <td>

                    <button
                        class="secondary-btn employee-update-btn"
                        data-task-index="${task.originalIndex}"
                        type="button">

                        Update Status

                    </button>

                </td>

            </tr>

        `).join("");

        emptyMessage("employeeTasksEmpty", employeeTasks.length === 0);

        document.querySelectorAll(".employee-update-btn").forEach(button => {

            button.addEventListener("click", function () {

                updateTaskStatus(
                    Number(button.dataset.taskIndex)
                );

            });

        });

    }


    /* =================================
       9. UPDATE TASK STATUS
    ================================= */

    function updateTaskStatus(index) {

        const task = tasks[index];

        if (!task) return;

        const isAssignedToEmployee =
            String(task.assignee || "").trim().toLowerCase() ===
            employeeName.trim().toLowerCase();

        if (!isAssignedToEmployee) return;

        const currentStatus = getStatus(task.status);

        if (currentStatus === "Completed") {

            showToast("This task is already completed.");

            return;
        }

        const nextStatus = currentStatus === "Pending"
            ? "In Progress"
            : "Completed";

        const confirmed = confirm(
            `Change "${task.name}" status to ${nextStatus}?`
        );

        if (!confirmed) return;

        tasks[index].status = nextStatus;

        saveData("worksphereTasks", tasks);

        renderAll();

        showToast(`Task status updated to ${nextStatus}.`);

    }


    /* =================================
       10. EMPLOYEE KANBAN BOARD
    ================================= */

    function renderEmployeeKanban() {

        const todoColumn = $("employeeKanbanTodo");

        const progressColumn = $("employeeKanbanProgress");

        const doneColumn = $("employeeKanbanDone");

        if (!todoColumn || !progressColumn || !doneColumn) return;

        const columns = {

            "Pending": todoColumn,

            "In Progress": progressColumn,

            "Completed": doneColumn

        };

        Object.values(columns).forEach(column => {
            column.replaceChildren();
        });

        const employeeTasks = getEmployeeTasks();

        const counts = {

            "Pending": 0,

            "In Progress": 0,

            "Completed": 0

        };


        employeeTasks.forEach(task => {

            const status = getStatus(task.status);

            counts[status]++;

            const card = document.createElement("div");

            card.className = "kanban-card";

            card.draggable = true;

            card.dataset.taskIndex = task.originalIndex;


            // Task title

            const title = document.createElement("h5");

            title.textContent = task.name || "Untitled Task";


            // Description

            const description = document.createElement("p");

            description.className = "kanban-card-description";

            description.textContent =
                task.description || "No description available.";


            // Project

            const project = document.createElement("p");

            project.className = "kanban-card-project";

            project.textContent =
                "Project: " + (task.project || "-");


            // Card metadata

            const meta = document.createElement("div");

            meta.className = "kanban-card-meta";


            const date = document.createElement("span");

            date.className = "kanban-card-date";

            date.textContent = "Due: " + formatDate(task.dueDate);


            const priority = document.createElement("span");

            priority.className = "kanban-card-priority " +
                String(task.priority || "Medium").toLowerCase();

            priority.textContent = task.priority || "Medium";


            meta.append(date, priority);

            card.append(title, description, project, meta);


            // Drag start

            card.addEventListener("dragstart", function (event) {

                event.dataTransfer.setData(
                    "text/plain",
                    String(task.originalIndex)
                );

                event.dataTransfer.effectAllowed = "move";

                card.classList.add("dragging");

            });


            // Drag end

            card.addEventListener("dragend", function () {

                card.classList.remove("dragging");

                document.querySelectorAll(
                    "#tasks .kanban-cards"
                ).forEach(column => {

                    column.classList.remove("drag-over");

                });

            });


            columns[status].appendChild(card);

        });


        // Empty columns

        Object.entries(columns).forEach(([status, column]) => {

            if (counts[status] === 0) {

                const empty = document.createElement("div");

                empty.className = "kanban-empty";

                empty.textContent = "No tasks here yet";

                column.appendChild(empty);

            }

        });


        // Update counts

        $("employeeKanbanTodoCount").textContent =
            counts["Pending"];

        $("employeeKanbanProgressCount").textContent =
            counts["In Progress"];

        $("employeeKanbanDoneCount").textContent =
            counts["Completed"];

    }


    /* =================================
       11. KANBAN DRAG AND DROP
    ================================= */

    document.querySelectorAll(
        "#tasks .kanban-cards"
    ).forEach(column => {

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


        column.addEventListener("drop", function (event) {

            event.preventDefault();

            column.classList.remove("drag-over");

            const taskIndex = Number(
                event.dataTransfer.getData("text/plain")
            );

            const newStatus = column.dataset.status;

            if (
                !Number.isInteger(taskIndex) ||
                taskIndex < 0 ||
                taskIndex >= tasks.length
            ) {
                return;
            }

            const task = tasks[taskIndex];

            if (!task) return;


            // Employee can update only their own tasks

            const isAssignedToEmployee =
                String(task.assignee || "").trim().toLowerCase() ===
                employeeName.trim().toLowerCase();

            if (!isAssignedToEmployee) {

                showToast("You cannot update this task.");

                return;
            }


            if (!["Pending", "In Progress", "Completed"].includes(newStatus)) {
                return;
            }

            if (getStatus(task.status) === newStatus) return;


            // Save updated status

            task.status = newStatus;

            saveData("worksphereTasks", tasks);

            renderAll();

            showToast("Task status updated successfully!");

        });

    });


    /* =================================
       12. MY PROJECTS
    ================================= */

    function renderProjects() {

        const employeeProjects = getEmployeeProjects();

        $("employeeProjectsTable").innerHTML = employeeProjects.map(project => `

            <tr>

                <td><strong>${escapeHTML(project.name)}</strong></td>

                <td>${escapeHTML(project.manager || "Not assigned")}</td>

                <td>
                    ${makeBadge(
                        project.priority || "Medium",
                        getPriorityClass(project.priority)
                    )}
                </td>

                <td>
                    ${makeBadge(
                        project.status || "Active",
                        getStatusClass(project.status)
                    )}
                </td>

                <td>${formatDate(project.deadline)}</td>

                <td>

                    <div class="progress-track">

                        <div
                            class="progress-fill"
                            style="width:${Math.min(100, Math.max(0, Number(project.progress) || 0))}%">
                        </div>

                    </div>

                    ${Number(project.progress) || 0}%

                </td>

            </tr>

        `).join("");

        emptyMessage("employeeProjectsEmpty", employeeProjects.length === 0);

    }


    /* =================================
       13. DEADLINES
    ================================= */

    function renderDeadlines() {

        const employeeTasks = getEmployeeTasks()
            .slice()
            .sort((a, b) => {

                return (a.dueDate || "9999-12-31").localeCompare(
                    b.dueDate || "9999-12-31"
                );

            });

        $("employeeDeadlinesTable").innerHTML = employeeTasks.map(task => `

            <tr>

                <td><strong>${escapeHTML(task.name)}</strong></td>

                <td>${escapeHTML(task.project)}</td>

                <td>${formatDate(task.dueDate)}</td>

                <td>

                    ${makeBadge(
                        isOverdue(task)
                            ? "Overdue"
                            : getStatus(task.status),

                        isOverdue(task)
                            ? "status-pending"
                            : getStatusClass(task.status)
                    )}

                </td>

                <td>
                    ${makeBadge(
                        task.priority || "Medium",
                        getPriorityClass(task.priority)
                    )}
                </td>

            </tr>

        `).join("");

        emptyMessage("employeeDeadlinesEmpty", employeeTasks.length === 0);

    }


    /* =================================
       14. TEAM MEMBERS
    ================================= */

    function renderTeam() {

        const employeeTeam = members.filter(member =>
            String(member.role || "").toLowerCase() === "employee"
        );

        $("employeeTeamTable").innerHTML = employeeTeam.map(member => `

            <tr>

                <td><strong>${escapeHTML(member.name)}</strong></td>

                <td>${escapeHTML(member.email)}</td>

                <td>${escapeHTML(member.role)}</td>

                <td>

                    ${makeBadge(
                        member.status || "Active",

                        String(member.status || "Active").toLowerCase() === "inactive"
                            ? "status-pending"
                            : "status-completed"
                    )}

                </td>

            </tr>

        `).join("");

        emptyMessage("employeeTeamEmpty", employeeTeam.length === 0);

    }


    /* =================================
       15. ACTIVITY
    ================================= */

    function renderActivity() {

        const recentTasks = getEmployeeTasks().slice().reverse();

        $("employeeActivityList").innerHTML = recentTasks.map(task => `

            <div class="activity-item">

                <div class="activity-avatar">✓</div>

                <div>

                    <p><strong>${escapeHTML(task.name)}</strong></p>

                    <span>
                        ${escapeHTML(task.project)} ·
                        Status: ${escapeHTML(getStatus(task.status))}
                    </span>

                </div>

            </div>

        `).join("");

        emptyMessage("employeeActivityEmpty", recentTasks.length === 0);

    }


    /* =================================
       16. REPORTS & ANALYTICS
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
       17. TASK DISTRIBUTION PIE CHART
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

        const pendingPercent = total
            ? Math.round((pending / total) * 100)
            : 0;

        const progressPercent = total
            ? Math.round((progress / total) * 100)
            : 0;

        const completedPercent = total
            ? Math.round((completed / total) * 100)
            : 0;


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
                ">
                </div>

                <div style="
                    min-width:220px;
                    display:flex;
                    flex-direction:column;
                    gap:20px;
                ">

                    <div style="display:flex;align-items:center;justify-content:space-between;gap:30px;">

                        <div style="display:flex;align-items:center;gap:10px;">

                            <span style="
                                width:13px;
                                height:13px;
                                border-radius:50%;
                                background:#f0a34a;
                            "></span>

                            <span style="color:#586575;font-size:14px;">
                                Pending
                            </span>

                        </div>

                        <strong style="color:#172b50;">
                            ${pending}
                            <small style="color:#8490a0;font-weight:400;">
                                (${pendingPercent}%)
                            </small>
                        </strong>

                    </div>


                    <div style="display:flex;align-items:center;justify-content:space-between;gap:30px;">

                        <div style="display:flex;align-items:center;gap:10px;">

                            <span style="
                                width:13px;
                                height:13px;
                                border-radius:50%;
                                background:#4385d5;
                            "></span>

                            <span style="color:#586575;font-size:14px;">
                                In Progress
                            </span>

                        </div>

                        <strong style="color:#172b50;">
                            ${progress}
                            <small style="color:#8490a0;font-weight:400;">
                                (${progressPercent}%)
                            </small>
                        </strong>

                    </div>


                    <div style="display:flex;align-items:center;justify-content:space-between;gap:30px;">

                        <div style="display:flex;align-items:center;gap:10px;">

                            <span style="
                                width:13px;
                                height:13px;
                                border-radius:50%;
                                background:#35a477;
                            "></span>

                            <span style="color:#586575;font-size:14px;">
                                Completed
                            </span>

                        </div>

                        <strong style="color:#172b50;">
                            ${completed}
                            <small style="color:#8490a0;font-weight:400;">
                                (${completedPercent}%)
                            </small>
                        </strong>

                    </div>


                    <div style="
                        border-top:1px solid #e5e9f0;
                        padding-top:15px;
                        color:#172b50;
                        font-size:14px;
                    ">
                        Total Tasks:
                        <strong>${total}</strong>
                    </div>

                </div>

            </div>

            ${total === 0 ? `
                <p style="
                    text-align:center;
                    color:#8490a0;
                    font-size:13px;
                    margin-top:5px;
                ">
                    No task data available yet.
                </p>
            ` : ""}

        `;

    }


    /* =================================
       18. SETTINGS
    ================================= */

    function loadSettings() {

        $("employeeProfileName").value = employeeName;

        $("employeeProfileEmail").value = profile.email || "";

        $("employeeProfileRole").value = "Employee";

        const notifications = readObject(
            "worksphereEmployeeNotifications"
        );

        $("employeeTaskNotifications").checked =
            notifications.tasks !== false;

        $("employeeDeadlineNotifications").checked =
            notifications.deadlines !== false;

        $("employeeTeamNotifications").checked =
            notifications.team !== false;

    }


    // Profile settings

    $("employeeProfileForm").addEventListener("submit", function (event) {

        event.preventDefault();

        const name = $("employeeProfileName").value.trim();

        const email = $("employeeProfileEmail").value.trim();

        if (!name || !email) {

            showToast("Please complete your profile details.");

            return;
        }

        profile = {
            name,
            email
        };

        employeeName = name;

        saveData("worksphereEmployeeSettings", profile);

        updateProfileDisplay();

        renderAll();

        showToast("Profile updated successfully.");

    });


    // Notification settings

    $("employeeNotificationForm").addEventListener("submit", function (event) {

        event.preventDefault();

        const notifications = {

            tasks: $("employeeTaskNotifications").checked,

            deadlines: $("employeeDeadlineNotifications").checked,

            team: $("employeeTeamNotifications").checked

        };

        saveData("worksphereEmployeeNotifications", notifications);

        showToast("Notification preferences saved.");

    });


    /* =================================
       19. NOTIFICATIONS
    ================================= */

    const notificationBtn = document.querySelector(".notification-btn");

    if (notificationBtn) {

        notificationBtn.addEventListener("click", function () {

            showToast("You are all caught up!");

        });

    }


    /* =================================
       20. REFRESH ALL DATA
    ================================= */

    function renderAll() {

        projects = readData("worksphereProjects");

        tasks = readData("worksphereTasks");

        members = readData("worksphereMembers");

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
       21. CROSS-TAB DATA REFRESH
    ================================= */

    window.addEventListener("storage", function (event) {

        if ([

            "worksphereProjects",

            "worksphereTasks",

            "worksphereMembers"

        ].includes(event.key)) {

            renderAll();

            showToast("Workspace data has been updated.");

        }

    });


    /* =================================
       22. INITIALIZATION
    ================================= */

    updateProfileDisplay();

    loadSettings();

    renderAll();

    showSection("overview");

});
