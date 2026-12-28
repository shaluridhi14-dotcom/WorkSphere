document.addEventListener("DOMContentLoaded", function () {

    const pageTitle = document.querySelector(".dashboard-topbar h2");

    if (!pageTitle || pageTitle.textContent.trim() !== "Manager Dashboard") {
        return;
    }

    // ==========================================
    // 1. API DATA AND MANAGER INFORMATION
    // ==========================================

    let currentUser = null;
    let projects = [];
    let tasks = [];
    let teams = [];
    let teamMembers = [];

    let managerSettings = readObject("worksphereManagerSettings");
    let managerName = "Manager User";

    const sidebarName = document.querySelector(".sidebar-profile h4");
    const topbarName = document.querySelector(".topbar-user h4");
    const sidebarAvatar = document.querySelector(".sidebar-profile .profile-avatar");
    const topbarAvatar = document.querySelector(".topbar-user .profile-avatar");

    function readObject(key) {
        try {
            return JSON.parse(localStorage.getItem(key)) || {};
        } catch (error) {
            return {};
        }
    }

    function saveObject(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }

    function updateManagerName() {

        if (sidebarName) sidebarName.textContent = managerName;
        if (topbarName) topbarName.textContent = managerName;

        const initial = managerName.charAt(0).toUpperCase();

        if (sidebarAvatar) sidebarAvatar.textContent = initial;
        if (topbarAvatar) topbarAvatar.textContent = initial;
    }

    function showManagerToast(message) {

        let toast = document.getElementById("managerToast");

        if (!toast) {

            toast = document.createElement("div");
            toast.id = "managerToast";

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

        clearTimeout(window.managerToastTimer);

        window.managerToastTimer = setTimeout(() => {
            toast.style.display = "none";
        }, 3000);
    }

    function showError(error) {
        console.error("Manager Dashboard Error:", error);
        showManagerToast(error.message || "Something went wrong.");
    }

    function getList(data) {
        if (Array.isArray(data)) return data;
        if (data && Array.isArray(data.results)) return data.results;
        return [];
    }


    // ==========================================
    // 2. HELPER FUNCTIONS
    // ==========================================

    function createCell(value) {
        const cell = document.createElement("td");
        cell.textContent = value ?? "-";
        return cell;
    }

    function createBadge(status) {

        const badge = document.createElement("span");

        const classes = {
            "In Progress": "status-progress",
            "Completed": "status-completed",
            "Pending": "status-pending",
            "Planning": "status-pending",
            "On Hold": "status-pending",
            "High": "high",
            "Medium": "medium",
            "Low": "low",
            "Active": "status-progress",
            "Inactive": "status-pending",
            "Overdue": "status-pending"
        };

        badge.className =
            "status-badge " + (classes[status] || "status-pending");

        badge.textContent = status || "Pending";

        return badge;
    }

    function createEmptyRow(tableBody, columns, message) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = columns;
        cell.textContent = message;

        row.appendChild(cell);
        tableBody.appendChild(row);
    }

    function formatDate(dateValue) {

        if (!dateValue) return "-";

        const date = new Date(dateValue + "T00:00:00");

        if (isNaN(date.getTime())) return "-";

        return date.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function isOverdue(task) {

        if (!task.deadline || task.status === "completed") {
            return false;
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const dueDate = new Date(task.deadline + "T00:00:00");

        return !isNaN(dueDate.getTime()) && dueDate < today;
    }

    function toUIStatus(status) {

        const statuses = {
            planned: "Planning",
            in_progress: "In Progress",
            completed: "Completed",
            on_hold: "On Hold",
            pending: "Pending",
            in_review: "On Hold"
        };

        return statuses[status] || status || "Pending";
    }

    function toAPIStatus(status) {

        const statuses = {
            "Planning": "planned",
            "In Progress": "in_progress",
            "Completed": "completed",
            "On Hold": "in_review",
            "Pending": "pending"
        };

        return statuses[status] || status;
    }

    function toUIPriority(priority) {

        if (!priority) return "Medium";

        return priority.charAt(0).toUpperCase() + priority.slice(1);
    }

    function toAPIPriority(priority) {
        return String(priority || "Medium").toLowerCase();
    }

    function getProjectById(id) {
        return projects.find(project => Number(project.id) === Number(id));
    }

    function getTaskById(id) {
        return tasks.find(task => Number(task.id) === Number(id));
    }

    function getProjectName(task) {

        if (task.project_name) return task.project_name;

        const project = getProjectById(task.project);

        return project ? project.name : "-";
    }

    function getMemberName(member) {

        const name = `${member.first_name || ""} ${member.last_name || ""}`.trim();

        return name || member.name || member.email || "Team Member";
    }

    function getAssignedMemberName(task) {

        if (task.assigned_to_name) return task.assigned_to_name;

        const member = teamMembers.find(
            item => Number(item.id) === Number(task.assigned_to)
        );

        return member ? getMemberName(member) : "Unassigned";
    }


    // ==========================================
    // 3. NAVIGATION
    // ==========================================

    const sections = document.querySelectorAll(".dashboard-section");

    const sidebarLinks = document.querySelectorAll(
        ".sidebar-nav .sidebar-link[data-section]"
    );

    const sectionTitles = {
        overview: "Manager Dashboard",
        projects: "My Projects",
        tasks: "Task Management",
        deadlines: "Deadlines",
        team: "Team Members",
        reports: "Reports & Analytics",
        settings: "Settings"
    };

    const sectionDescriptions = {
        overview: "Manage projects, monitor tasks and lead your team.",
        projects: "View and monitor your assigned projects.",
        tasks: "Assign tasks and monitor your team's work.",
        deadlines: "Track upcoming and overdue team tasks.",
        team: "View your team and monitor individual assignments.",
        reports: "Analyze project progress and team performance.",
        settings: "Manage your manager profile and preferences."
    };

    function showSection(sectionName) {

        const selectedSection = document.getElementById(sectionName);

        if (!selectedSection) return;

        sections.forEach(section => {
            section.hidden = true;
        });

        selectedSection.hidden = false;

        sidebarLinks.forEach(link => {
            link.classList.toggle(
                "active",
                link.dataset.section === sectionName
            );
        });

        pageTitle.textContent = sectionTitles[sectionName];

        const description = document.querySelector(".dashboard-topbar p");

        if (description) {
            description.textContent = sectionDescriptions[sectionName];
        }

        history.replaceState(null, "", "#" + sectionName);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

        if (sectionName === "overview") renderOverview();
        if (sectionName === "projects") renderProjects();

        if (sectionName === "tasks") {
            renderTasks();
            renderManagerKanban();
        }

        if (sectionName === "deadlines") renderDeadlines();
        if (sectionName === "team") renderTeam();
        if (sectionName === "reports") renderReports();
    }

    sidebarLinks.forEach(link => {

        link.addEventListener("click", function (event) {
            event.preventDefault();
            showSection(link.dataset.section);
        });

    });

    document.querySelectorAll("[data-goto-section]").forEach(element => {

        element.addEventListener("click", function (event) {
            event.preventDefault();
            showSection(element.dataset.gotoSection);
        });

    });

    const initialSection = window.location.hash.replace("#", "");

    showSection(
        sectionTitles[initialSection] ? initialSection : "overview"
    );


    // ==========================================
    // 4. TEAM DATA
    // ==========================================

    function prepareTeamMembers() {

        const uniqueMembers = new Map();

        teams.forEach(team => {

            const details = Array.isArray(team.members_details)
                ? team.members_details
                : [];

            details.forEach(member => {

                if (member && member.id !== undefined) {
                    uniqueMembers.set(Number(member.id), member);
                }

            });

        });

        teamMembers = Array.from(uniqueMembers.values()).filter(
            member => member.role === "employee" && member.is_active !== false
        );
    }


    // ==========================================
    // 5. DASHBOARD OVERVIEW
    // ==========================================

    function renderOverview() {

        const activeProjects = projects.filter(
            project => project.status === "in_progress"
        ).length;

        const pendingTasks = tasks.filter(
            task => task.status === "pending"
        ).length;

        document.getElementById("managerActiveProjects").textContent =
            activeProjects;

        document.getElementById("managerTotalTasks").textContent =
            tasks.length;

        document.getElementById("managerTeamMembers").textContent =
            teamMembers.length;

        document.getElementById("managerPendingTasks").textContent =
            pendingTasks;

        document.getElementById("managerInProgressCount").textContent =
            tasks.filter(task => task.status === "in_progress").length;

        document.getElementById("managerCompletedCount").textContent =
            tasks.filter(task => task.status === "completed").length;

        document.getElementById("managerPendingCount").textContent =
            pendingTasks;


        // Project overview table

        const table = document.getElementById("managerOverviewProjects");

        table.replaceChildren();

        if (projects.length === 0) {

            createEmptyRow(table, 5, "No projects assigned yet.");

        } else {

            projects.slice(0, 5).forEach(project => {

                const row = document.createElement("tr");

                row.append(
                    createCell(project.name),
                    createCell(project.manager_name || managerName),
                    createCell((Number(project.progress) || 0) + "%")
                );

                const statusCell = document.createElement("td");
                statusCell.appendChild(
                    createBadge(toUIStatus(project.status))
                );

                row.appendChild(statusCell);
                row.appendChild(createCell(formatDate(project.deadline)));

                table.appendChild(row);

            });

        }


        // Recent task activity

        const activity = document.getElementById("managerRecentActivity");

        activity.replaceChildren();

        const recentTasks = [...tasks]
            .sort((a, b) => {
                return new Date(b.updated_at || b.created_at || 0) -
                    new Date(a.updated_at || a.created_at || 0);
            })
            .slice(0, 4);

        if (recentTasks.length === 0) {

            activity.textContent = "No recent task activity available.";

        } else {

            recentTasks.forEach(task => {

                const item = document.createElement("div");
                item.className = "activity-item";

                const avatar = document.createElement("div");
                avatar.className = "activity-avatar";

                avatar.textContent = getAssignedMemberName(task)
                    .charAt(0).toUpperCase();

                const details = document.createElement("div");

                const text = document.createElement("p");
                const strong = document.createElement("strong");

                strong.textContent = getAssignedMemberName(task);

                text.append(
                    strong,
                    document.createTextNode(
                        " · " + toUIStatus(task.status)
                    )
                );

                const subtitle = document.createElement("span");

                subtitle.textContent =
                    task.title + " · " + getProjectName(task);

                details.append(text, subtitle);
                item.append(avatar, details);

                activity.appendChild(item);

            });

        }

    }


    // ==========================================
    // 6. MY PROJECTS
    // ==========================================

    function renderProjects() {

        const table = document.getElementById("managerProjectsTable");

        table.replaceChildren();

        if (projects.length === 0) {

            createEmptyRow(table, 5, "No assigned projects found.");

            return;
        }

        projects.forEach(project => {

            const row = document.createElement("tr");

            row.appendChild(createCell(project.name));
            row.appendChild(createCell(formatDate(project.deadline)));

            const priorityCell = document.createElement("td");
            priorityCell.appendChild(
                createBadge(toUIPriority(project.priority))
            );

            row.appendChild(priorityCell);

            const statusCell = document.createElement("td");
            statusCell.appendChild(
                createBadge(toUIStatus(project.status))
            );

            row.appendChild(statusCell);

            row.appendChild(
                createCell((Number(project.progress) || 0) + "%")
            );

            table.appendChild(row);

        });

    }


    // ==========================================
    // 7. TASK FORM AND DROPDOWNS
    // ==========================================

    const taskForm = document.getElementById("managerTaskForm");
    const taskPanel = document.getElementById("managerTaskFormPanel");

    const taskProject = document.getElementById("managerTaskProject");
    const taskAssignee = document.getElementById("managerTaskAssignee");

    const taskEditIndex = document.getElementById("managerTaskEditIndex");

    function populateTaskDropdowns() {

        taskProject.replaceChildren();

        const projectOption = document.createElement("option");
        projectOption.value = "";
        projectOption.textContent = "Select Project";

        taskProject.appendChild(projectOption);

        projects.forEach(project => {

            const option = document.createElement("option");

            option.value = project.id;
            option.textContent = project.name;

            taskProject.appendChild(option);

        });


        taskAssignee.replaceChildren();

        const memberOption = document.createElement("option");
        memberOption.value = "";
        memberOption.textContent = "Select Team Member";

        taskAssignee.appendChild(memberOption);

        teamMembers.forEach(member => {

            const option = document.createElement("option");

            option.value = member.id;
            option.textContent = getMemberName(member);

            taskAssignee.appendChild(option);

        });

    }

    function ensureTaskStatusOption(status) {

        const statusSelect = document.getElementById("managerTaskStatus");

        if (
            status === "On Hold" &&
            !Array.from(statusSelect.options).some(
                option => option.value === "On Hold"
            )
        ) {

            const option = document.createElement("option");

            option.value = "On Hold";
            option.textContent = "On Hold";

            statusSelect.appendChild(option);
        }
    }

    function openTaskForm(taskId = null) {

        populateTaskDropdowns();

        taskPanel.hidden = false;

        taskForm.reset();

        taskEditIndex.value = "";

        ensureTaskStatusOption("On Hold");

        if (taskId !== null) {

            const task = getTaskById(taskId);

            if (!task) {
                showManagerToast("Task not found.");
                return;
            }

            taskEditIndex.value = task.id;

            document.getElementById("managerTaskFormTitle").textContent =
                "Edit Task";

            document.getElementById("managerTaskName").value =
                task.title || "";

            document.getElementById("managerTaskDescription").value =
                task.description || "";

            taskProject.value = task.project;

            taskAssignee.value = task.assigned_to || "";

            document.getElementById("managerTaskPriority").value =
                toUIPriority(task.priority);

            const uiStatus = toUIStatus(task.status);

            ensureTaskStatusOption(uiStatus);

            document.getElementById("managerTaskStatus").value = uiStatus;

            document.getElementById("managerTaskDueDate").value =
                task.deadline || "";

        } else {

            document.getElementById("managerTaskFormTitle").textContent =
                "Assign New Task";

        }

        taskPanel.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    }

    function closeTaskForm() {

        taskPanel.hidden = true;

        taskForm.reset();

        taskEditIndex.value = "";
    }

    document.getElementById("assignTaskBtn").addEventListener("click", function () {

        showSection("tasks");
        openTaskForm();

    });

    document.getElementById("openTaskFormBtn").addEventListener("click", function () {
        openTaskForm();
    });

    document.getElementById("cancelManagerTaskBtn").addEventListener("click", closeTaskForm);


    // ==========================================
    // 8. CREATE AND UPDATE TASKS
    // ==========================================

    taskForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const selectedProject = getProjectById(taskProject.value);

        if (!selectedProject) {
            showManagerToast("Please select one of your projects.");
            return;
        }

        const selectedMember = teamMembers.find(
            member => Number(member.id) === Number(taskAssignee.value)
        );

        if (!selectedMember) {
            showManagerToast("Please select a valid team member.");
            return;
        }

        const taskData = {

            title: document.getElementById("managerTaskName").value.trim(),

            description: document.getElementById("managerTaskDescription").value.trim(),

            project: Number(selectedProject.id),

            assigned_to: Number(selectedMember.id),

            priority: toAPIPriority(
                document.getElementById("managerTaskPriority").value
            ),

            status: toAPIStatus(
                document.getElementById("managerTaskStatus").value
            ),

            deadline: document.getElementById("managerTaskDueDate").value

        };

        const editingId = taskEditIndex.value;

        const submitButton = taskForm.querySelector('button[type="submit"]');

        submitButton.disabled = true;

        try {

            if (editingId) {

                await apiRequest(`/tasks/${editingId}/`, {
                    method: "PATCH",
                    body: JSON.stringify(taskData)
                });

                showManagerToast("Task updated successfully!");

            } else {

                await apiRequest("/tasks/", {
                    method: "POST",
                    body: JSON.stringify(taskData)
                });

                showManagerToast("New task assigned successfully!");

            }

            closeTaskForm();

            await refreshDashboard();

        } catch (error) {

            showError(error);

        } finally {

            submitButton.disabled = false;

        }

    });


    // ==========================================
    // 9. TASK TABLE
    // ==========================================

    function renderTasks() {

        populateTaskDropdowns();

        const table = document.getElementById("managerTasksTable");

        table.replaceChildren();

        if (tasks.length === 0) {

            createEmptyRow(table, 7, "No tasks available for your projects.");

            return;
        }

        tasks.forEach(task => {

            const row = document.createElement("tr");

            row.appendChild(createCell(task.title));
            row.appendChild(createCell(getProjectName(task)));
            row.appendChild(createCell(getAssignedMemberName(task)));

            const priorityCell = document.createElement("td");

            priorityCell.appendChild(
                createBadge(toUIPriority(task.priority))
            );

            row.appendChild(priorityCell);

            const statusCell = document.createElement("td");

            statusCell.appendChild(
                createBadge(toUIStatus(task.status))
            );

            row.appendChild(statusCell);

            row.appendChild(createCell(formatDate(task.deadline)));

            const actionCell = document.createElement("td");

            const editButton = document.createElement("button");

            editButton.type = "button";
            editButton.className = "table-action edit-task";
            editButton.textContent = "Edit";
            editButton.dataset.id = task.id;

            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.className = "table-action delete-task";
            deleteButton.textContent = "Delete";
            deleteButton.dataset.id = task.id;

            actionCell.append(editButton, deleteButton);

            row.appendChild(actionCell);

            table.appendChild(row);

        });

    }


    // ==========================================
    // 10. KANBAN BOARD
    // ==========================================

    function renderManagerKanban() {

        const todoColumn = document.getElementById("managerKanbanTodo");
        const progressColumn = document.getElementById("managerKanbanProgress");
        const doneColumn = document.getElementById("managerKanbanDone");

        const todoCount = document.getElementById("managerKanbanTodoCount");
        const progressCount = document.getElementById("managerKanbanProgressCount");
        const doneCount = document.getElementById("managerKanbanDoneCount");

        const columns = {
            pending: todoColumn,
            in_progress: progressColumn,
            completed: doneColumn
        };

        Object.values(columns).forEach(column => {
            column.replaceChildren();
        });

        const counts = {
            pending: 0,
            in_progress: 0,
            completed: 0
        };

        tasks.forEach(task => {

            const status = task.status;

            if (!columns[status]) return;

            counts[status]++;

            const card = document.createElement("div");

            card.className = "kanban-card";
            card.draggable = true;
            card.dataset.taskId = task.id;

            const title = document.createElement("h5");
            title.textContent = task.title || "Untitled Task";

            const description = document.createElement("p");

            description.className = "kanban-card-description";
            description.textContent =
                task.description || "No description available.";

            const project = document.createElement("p");

            project.className = "kanban-card-project";
            project.textContent = "Project: " + getProjectName(task);

            const meta = document.createElement("div");
            meta.className = "kanban-card-meta";

            const assignee = document.createElement("span");

            assignee.className = "kanban-card-assignee";
            assignee.textContent =
                "Assigned: " + getAssignedMemberName(task);

            const date = document.createElement("span");

            date.className = "kanban-card-date";
            date.textContent = "Due: " + formatDate(task.deadline);

            const priority = document.createElement("span");

            priority.className =
                "kanban-card-priority " +
                String(task.priority || "medium").toLowerCase();

            priority.textContent = toUIPriority(task.priority);

            meta.append(assignee, date, priority);

            card.append(title, description, project, meta);

            card.addEventListener("dragstart", function (event) {

                event.dataTransfer.setData(
                    "text/plain",
                    String(task.id)
                );

                event.dataTransfer.effectAllowed = "move";

                card.classList.add("dragging");

            });

            card.addEventListener("dragend", function () {

                card.classList.remove("dragging");

                document.querySelectorAll("#tasks .kanban-cards").forEach(column => {
                    column.classList.remove("drag-over");
                });

            });

            columns[status].appendChild(card);

        });


        Object.entries(columns).forEach(([status, column]) => {

            if (counts[status] === 0) {

                const empty = document.createElement("div");

                empty.className = "kanban-empty";
                empty.textContent = "No tasks here yet";

                column.appendChild(empty);

            }

        });

        todoCount.textContent = counts.pending;
        progressCount.textContent = counts.in_progress;
        doneCount.textContent = counts.completed;

    }


    // ==========================================
    // 11. KANBAN DRAG AND DROP API UPDATE
    // ==========================================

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

            const taskId = Number(
                event.dataTransfer.getData("text/plain")
            );

            const task = getTaskById(taskId);

            const newStatus = toAPIStatus(column.dataset.status);

            if (!task) return;

            if (!["pending", "in_progress", "completed"].includes(newStatus)) {
                return;
            }

            if (task.status === newStatus) return;

            try {

                await apiRequest(`/tasks/${taskId}/`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        status: newStatus
                    })
                });

                await refreshDashboard();

                showManagerToast("Task status updated successfully!");

            } catch (error) {

                showError(error);

            }

        });

    });


    // ==========================================
    // 12. TASK EDIT AND DELETE ACTIONS
    // ==========================================

    document.getElementById("managerTasksTable").addEventListener("click", async function (event) {

        const button = event.target.closest("button");

        if (!button) return;

        const taskId = Number(button.dataset.id);

        const task = getTaskById(taskId);

        if (!task) return;

        if (button.classList.contains("edit-task")) {

            openTaskForm(taskId);

        }

        if (button.classList.contains("delete-task")) {

            if (!confirm("Are you sure you want to delete this task?")) {
                return;
            }

            try {

                await apiRequest(`/tasks/${taskId}/`, {
                    method: "DELETE"
                });

                showManagerToast("Task deleted successfully!");

                await refreshDashboard();

            } catch (error) {

                showError(error);

            }

        }

    });


    // ==========================================
    // 13. DEADLINES
    // ==========================================

    function renderDeadlines() {

        const table = document.getElementById("managerDeadlinesTable");

        table.replaceChildren();

        const pendingTasks = tasks
            .filter(task => task.status !== "completed")
            .sort((a, b) => {
                return (a.deadline || "").localeCompare(b.deadline || "");
            });

        if (pendingTasks.length === 0) {

            createEmptyRow(table, 5, "No pending deadlines.");

            return;
        }

        pendingTasks.forEach(task => {

            const row = document.createElement("tr");

            row.appendChild(createCell(task.title));
            row.appendChild(createCell(getProjectName(task)));
            row.appendChild(createCell(getAssignedMemberName(task)));

            const dateCell = createCell(formatDate(task.deadline));

            if (isOverdue(task)) {
                dateCell.style.color = "#dc3545";
                dateCell.style.fontWeight = "600";
            }

            row.appendChild(dateCell);

            const statusCell = document.createElement("td");

            statusCell.appendChild(
                createBadge(isOverdue(task) ? "Overdue" : toUIStatus(task.status))
            );

            row.appendChild(statusCell);

            table.appendChild(row);

        });

    }


    // ==========================================
    // 14. TEAM MEMBERS
    // ==========================================

    function renderTeam() {

        const table = document.getElementById("managerTeamTable");

        table.replaceChildren();

        if (teamMembers.length === 0) {

            createEmptyRow(
                table,
                5,
                "No team members found. Add employees to your team first."
            );

            return;
        }

        teamMembers.forEach(member => {

            const assignedTasks = tasks.filter(
                task => Number(task.assigned_to) === Number(member.id)
            );

            const row = document.createElement("tr");

            row.appendChild(createCell(getMemberName(member)));
            row.appendChild(createCell(member.email));
            row.appendChild(createCell(member.role));

            const statusCell = document.createElement("td");

            const status = member.is_active === false ? "Inactive" : "Active";

            statusCell.appendChild(createBadge(status));

            row.appendChild(statusCell);
            row.appendChild(createCell(assignedTasks.length));

            table.appendChild(row);

        });

    }


    // ==========================================
    // 15. REPORTS AND ANALYTICS
    // ==========================================

    function renderReports() {

        const completed = tasks.filter(
            task => task.status === "completed"
        ).length;

        const inProgress = tasks.filter(
            task => task.status === "in_progress"
        ).length;

        const pending = tasks.filter(
            task => task.status === "pending"
        ).length;

        const overdue = tasks.filter(
            task => isOverdue(task)
        ).length;

        const totalTasks = tasks.length;

        document.getElementById("managerReportTotalTasks").textContent =
            totalTasks;

        document.getElementById("managerReportCompleted").textContent =
            completed;

        document.getElementById("managerReportProgress").textContent =
            inProgress;

        document.getElementById("managerReportOverdue").textContent =
            overdue;


        // Pie chart

        const pieChart = document.getElementById("managerTaskPieChart");

        document.getElementById("managerPieTotal").textContent = totalTasks;

        document.getElementById("managerPiePending").textContent = pending;

        document.getElementById("managerPieProgress").textContent = inProgress;

        document.getElementById("managerPieCompleted").textContent = completed;

        if (totalTasks === 0) {

            pieChart.style.background = "#e5e7eb";

        } else {

            const pendingPercent = (pending / totalTasks) * 100;

            const progressPercent = (inProgress / totalTasks) * 100;

            const completedPercent = (completed / totalTasks) * 100;

            const progressEnd = pendingPercent + progressPercent;

            pieChart.style.background = `conic-gradient(
                #f59e0b 0% ${pendingPercent}%,
                #3b82f6 ${pendingPercent}% ${progressEnd}%,
                #22c55e ${progressEnd}% ${pendingPercent + progressPercent + completedPercent}%
            )`;

        }


        // Project performance table

        const table = document.getElementById("managerProjectReportTable");

        table.replaceChildren();

        if (projects.length === 0) {

            createEmptyRow(table, 5, "No project report available.");

            return;
        }

        projects.forEach(project => {

            const projectTasks = tasks.filter(
                task => Number(task.project) === Number(project.id)
            );

            const projectCompleted = projectTasks.filter(
                task => task.status === "completed"
            ).length;

            const projectPending = projectTasks.filter(
                task => task.status === "pending"
            ).length;

            const progress = projectTasks.length
                ? Math.round((projectCompleted / projectTasks.length) * 100)
                : (project.status === "completed" ? 100 : 0);

            const row = document.createElement("tr");

            row.appendChild(createCell(project.name));
            row.appendChild(createCell(projectTasks.length));
            row.appendChild(createCell(projectCompleted));
            row.appendChild(createCell(projectPending));
            row.appendChild(createCell(progress + "%"));

            table.appendChild(row);

        });

    }

    document.getElementById("refreshManagerReports").addEventListener("click", function () {

        refreshDashboard()
            .then(() => showManagerToast("Reports refreshed successfully!"))
            .catch(showError);

    });


    // ==========================================
    // 16. PROFILE SETTINGS
    // ==========================================

    const profileForm = document.getElementById("managerProfileForm");

   function loadProfileSettings() {

    document.getElementById("managerProfileName").value =
        `${currentUser.first_name || ""} ${currentUser.last_name || ""}`.trim();

    document.getElementById("managerProfileEmail").value =
        currentUser.email || "";

}

profileForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const fullNameValue =
        document.getElementById("managerProfileName").value.trim();

    const emailValue =
        document.getElementById("managerProfileEmail").value.trim();

    if (!fullNameValue || !emailValue) {
        showManagerToast("Please fill in all profile details.");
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

        localStorage.setItem(
            "worksphereCurrentUser",
            JSON.stringify(currentUser)
        );

        loadProfileSettings();

        if (typeof updateUserDetails === "function") {
            updateUserDetails();
        }

        showManagerToast("Profile updated successfully.");

    } catch (error) {

        console.error("Manager profile update error:", error);

        showManagerToast(
            error.message || "Unable to update profile."
        );
    }

});


    // ==========================================
    // 17. NOTIFICATION PREFERENCES
    // ==========================================

    const notificationForm = document.getElementById("managerNotificationForm");

    const savedNotifications = readObject("worksphereManagerNotifications");

    document.getElementById("managerProjectNotifications").checked =
        savedNotifications.project !== false;

    document.getElementById("managerTaskNotifications").checked =
        savedNotifications.task !== false;

    document.getElementById("managerTeamNotifications").checked =
        savedNotifications.team !== false;

    notificationForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const preferences = {

            project: document.getElementById("managerProjectNotifications").checked,

            task: document.getElementById("managerTaskNotifications").checked,

            team: document.getElementById("managerTeamNotifications").checked

        };

        saveObject("worksphereManagerNotifications", preferences);

        showManagerToast("Notification preferences saved!");

    });


    // ==========================================
    // 18. NOTIFICATIONS BUTTON
    // ==========================================

    const notificationButton = document.querySelector(".notification-btn");

    if (notificationButton) {

        notificationButton.addEventListener("click", function () {

            showManagerToast("You are all caught up!");

        });

    }


    // ==========================================
    // 19. REFRESH DASHBOARD DATA
    // ==========================================

    async function refreshDashboard() {

        const [projectData, taskData, teamData] = await Promise.all([

            apiRequest("/projects/"),

            apiRequest("/tasks/"),

            apiRequest("/teams/")

        ]);

        projects = getList(projectData);
        tasks = getList(taskData);
        teams = getList(teamData);

        prepareTeamMembers();

        renderOverview();
        renderProjects();
        renderTasks();
        renderManagerKanban();
        renderDeadlines();
        renderTeam();
        renderReports();

    }


    // ==========================================
    // 20. AUTHENTICATION AND INITIAL LOAD
    // ==========================================

    async function initializeDashboard() {

        try {

            currentUser = await apiRequest("/accounts/profile/");

            if (currentUser.role !== "manager") {

                showManagerToast("Access denied. Manager account required.");

                setTimeout(() => {
                    window.location.href = "login.html";
                }, 1500);

                return;
            }

            managerName =
                `${currentUser.first_name || ""} ${currentUser.last_name || ""}`.trim()
                || "Manager User";

            updateManagerName();

            loadProfileSettings();

            await refreshDashboard();

        } catch (error) {

            console.error("Dashboard initialization failed:", error);

            showManagerToast(
                "Unable to load dashboard. Please login again."
            );

            setTimeout(() => {
                window.location.href = "login.html";
            }, 2000);

        }

    }

    initializeDashboard();


    // ==========================================
    // 21. LOGOUT
    // ==========================================

    const logoutButton = document.querySelector(".logout-link");

    if (logoutButton) {

        logoutButton.addEventListener("click", async function (event) {

            event.preventDefault();

            try {

                await apiRequest("/accounts/logout/", {
                    method: "POST"
                });

            } catch (error) {

                console.error("Logout error:", error);

            } finally {

                localStorage.removeItem("worksphereCurrentUser");

                window.location.href = "login.html";

            }

        });

    }

});