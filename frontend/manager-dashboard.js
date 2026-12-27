
document.addEventListener("DOMContentLoaded", function () {

    const pageTitle = document.querySelector(".dashboard-topbar h2");

    if (!pageTitle || pageTitle.textContent.trim() !== "Manager Dashboard") {
        return;
    }

    // ==========================================
    // 1. SHARED DATA MANAGEMENT
    // ==========================================

    function readData(key) {
        try {
            const data = JSON.parse(localStorage.getItem(key));
            return Array.isArray(data) ? data : [];
        } catch (error) {
            return [];
        }
    }

    function readObject(key) {
        try {
            return JSON.parse(localStorage.getItem(key)) || {};
        } catch (error) {
            return {};
        }
    }

    function saveData(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }

    let projects = readData("worksphereProjects");
    let tasks = readData("worksphereTasks");
    let members = readData("worksphereMembers");

    let managerSettings = readObject("worksphereManagerSettings");

    let managerName = managerSettings.name || "Manager User";

    const sidebarName = document.querySelector(".sidebar-profile h4");
    const topbarName = document.querySelector(".topbar-user h4");

    function updateManagerName() {
        if (sidebarName) sidebarName.textContent = managerName;
        if (topbarName) topbarName.textContent = managerName;
    }

    updateManagerName();


    // ==========================================
    // 2. TOAST NOTIFICATION
    // ==========================================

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


    // ==========================================
    // 3. MANAGER PROJECT FILTER
    // ==========================================

    function getManagerProjects() {

        return projects.filter(project =>
            String(project.manager || "").trim().toLowerCase() ===
            managerName.trim().toLowerCase()
        );
    }

    function getManagerTasks() {

        const projectNames = getManagerProjects().map(project => project.name);

        return tasks
            .map((task, index) => ({
                ...task,
                originalIndex: index
            }))
            .filter(task => projectNames.includes(task.project));
    }

    function getTeamMembers() {
        return members.filter(member =>
            String(member.role || "").toLowerCase() === "employee"
        );
    }


    // ==========================================
    // 4. HELPER FUNCTIONS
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
            "Inactive": "status-pending"
        };

        badge.className = "status-badge " + (classes[status] || "status-pending");
        badge.textContent = status || "Pending";

        return badge;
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

        if (!task.dueDate || task.status === "Completed") {
            return false;
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const dueDate = new Date(task.dueDate + "T00:00:00");

        return !isNaN(dueDate.getTime()) && dueDate < today;
    }

    function createEmptyRow(tableBody, columns, message) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = columns;
        cell.textContent = message;

        row.appendChild(cell);
        tableBody.appendChild(row);
    }


    // ==========================================
    // 5. DASHBOARD NAVIGATION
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

    document.querySelectorAll(".dashboard-panel .panel-header a").forEach(link => {

        if (link.dataset.gotoSection) return;

        link.addEventListener("click", function (event) {
            event.preventDefault();
        });

    });

    const initialSection = window.location.hash.replace("#", "");

    showSection(
        sectionTitles[initialSection] ? initialSection : "overview"
    );


    // ==========================================
    // 6. OVERVIEW DASHBOARD
    // ==========================================

    function renderOverview() {

        const managerProjects = getManagerProjects();
        const managerTasks = getManagerTasks();
        const managerTeam = getTeamMembers();

        const activeProjects = managerProjects.filter(
            project => project.status === "In Progress"
        );

        const pendingTasks = managerTasks.filter(
            task => task.status === "Pending"
        );

        document.getElementById("managerActiveProjects").textContent =
            activeProjects.length;

        document.getElementById("managerTotalTasks").textContent =
            managerTasks.length;

        document.getElementById("managerTeamMembers").textContent =
            managerTeam.length;

        document.getElementById("managerPendingTasks").textContent =
            pendingTasks.length;

        document.getElementById("managerInProgressCount").textContent =
            managerTasks.filter(task => task.status === "In Progress").length;

        document.getElementById("managerCompletedCount").textContent =
            managerTasks.filter(task => task.status === "Completed").length;

        document.getElementById("managerPendingCount").textContent =
            pendingTasks.length;


        // Project table

        const table = document.getElementById("managerOverviewProjects");

        table.replaceChildren();

        if (managerProjects.length === 0) {

            createEmptyRow(
                table,
                5,
                "No projects assigned. Check your manager name in Settings."
            );

        } else {

            managerProjects.forEach(project => {

                const row = document.createElement("tr");

                const progress = Number(project.progress) || 0;

                row.append(
                    createCell(project.name),
                    createCell(project.manager),
                    createCell(progress + "%")
                );

                const statusCell = document.createElement("td");
                statusCell.appendChild(createBadge(project.status));
                row.appendChild(statusCell);

                row.appendChild(createCell(formatDate(project.deadline)));

                table.appendChild(row);

            });

        }


        // Recent task activity

        const activity = document.getElementById("managerRecentActivity");

        activity.replaceChildren();

        const recentTasks = [...managerTasks]
            .sort((a, b) => (b.originalIndex || 0) - (a.originalIndex || 0))
            .slice(0, 4);

        if (recentTasks.length === 0) {

            activity.textContent = "No recent task activity available.";

        } else {

            recentTasks.forEach(task => {

                const item = document.createElement("div");
                item.className = "activity-item";

                const avatar = document.createElement("div");
                avatar.className = "activity-avatar";
                avatar.textContent = (task.assignee || "U").charAt(0).toUpperCase();

                const details = document.createElement("div");

                const text = document.createElement("p");
                const strong = document.createElement("strong");

                strong.textContent = task.assignee || "Unassigned";

                text.append(
                    strong,
                    document.createTextNode(" · " + task.status)
                );

                const subtitle = document.createElement("span");
                subtitle.textContent = task.name + " · " + task.project;

                details.append(text, subtitle);
                item.append(avatar, details);

                activity.appendChild(item);

            });

        }

    }


    // ==========================================
    // 7. MY PROJECTS
    // ==========================================

    function renderProjects() {

        const table = document.getElementById("managerProjectsTable");

        table.replaceChildren();

        const managerProjects = getManagerProjects();

        if (managerProjects.length === 0) {

            createEmptyRow(table, 5, "No assigned projects found.");

            return;
        }

        managerProjects.forEach(project => {

            const row = document.createElement("tr");

            row.appendChild(createCell(project.name));
            row.appendChild(createCell(formatDate(project.deadline)));

            const priorityCell = document.createElement("td");
            priorityCell.appendChild(createBadge(project.priority));
            row.appendChild(priorityCell);

            const statusCell = document.createElement("td");
            statusCell.appendChild(createBadge(project.status));
            row.appendChild(statusCell);

            row.appendChild(
                createCell((Number(project.progress) || 0) + "%")
            );

            table.appendChild(row);

        });

    }


    // ==========================================
    // 8. TASK MANAGEMENT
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

        getManagerProjects().forEach(project => {

            const option = document.createElement("option");

            option.value = project.name;
            option.textContent = project.name;

            taskProject.appendChild(option);

        });


        taskAssignee.replaceChildren();

        const memberOption = document.createElement("option");
        memberOption.value = "";
        memberOption.textContent = "Select Team Member";

        taskAssignee.appendChild(memberOption);

        getTeamMembers().forEach(member => {

            const option = document.createElement("option");

            option.value = member.name;
            option.textContent = member.name;

            taskAssignee.appendChild(option);

        });

    }

    function openTaskForm(index = null) {

        populateTaskDropdowns();

        taskPanel.hidden = false;

        if (index !== null) {

            const task = tasks[index];

            if (!task || !getManagerProjects().some(
                project => project.name === task.project
            )) {
                showManagerToast("You cannot edit this task.");
                return;
            }

            taskEditIndex.value = index;

            document.getElementById("managerTaskFormTitle").textContent =
                "Edit Task";

            document.getElementById("managerTaskName").value = task.name;
            document.getElementById("managerTaskDescription").value =
                task.description || "";

            taskProject.value = task.project;
            taskAssignee.value = task.assignee;

            document.getElementById("managerTaskPriority").value =
                task.priority || "Medium";

            document.getElementById("managerTaskStatus").value =
                task.status || "Pending";

            document.getElementById("managerTaskDueDate").value =
                task.dueDate || "";

        } else {

            taskForm.reset();

            taskEditIndex.value = "";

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


    taskForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const managerProjects = getManagerProjects();

        const selectedProject = taskProject.value;

        if (!managerProjects.some(project => project.name === selectedProject)) {

            showManagerToast("Please select one of your assigned projects.");

            return;
        }

        const selectedMember = getTeamMembers().find(
            member => member.name === taskAssignee.value
        );

        if (!selectedMember) {

            showManagerToast("Please select a valid team member.");

            return;
        }

        const taskData = {

            name: document.getElementById("managerTaskName").value.trim(),

            description: document.getElementById("managerTaskDescription").value.trim(),

            project: selectedProject,

            assignee: taskAssignee.value,

            priority: document.getElementById("managerTaskPriority").value,

            status: document.getElementById("managerTaskStatus").value,

            dueDate: document.getElementById("managerTaskDueDate").value

        };

        const editingIndex = taskEditIndex.value;

        if (editingIndex !== "") {

            const index = Number(editingIndex);

            const existingTask = tasks[index];

            if (!existingTask || !managerProjects.some(
                project => project.name === existingTask.project
            )) {
                showManagerToast("You cannot edit this task.");
                return;
            }

            tasks[index] = taskData;

            showManagerToast("Task updated successfully!");

        } else {

            tasks.push(taskData);

            showManagerToast("New task assigned successfully!");

        }

        saveData("worksphereTasks", tasks);

        closeTaskForm();

        refreshDashboard();

    });


    function renderTasks() {

        populateTaskDropdowns();

        const table = document.getElementById("managerTasksTable");

        table.replaceChildren();

        const managerTasks = getManagerTasks();

        if (managerTasks.length === 0) {

            createEmptyRow(table, 7, "No tasks available for your assigned projects.");

            return;
        }

        managerTasks.forEach(task => {

            const row = document.createElement("tr");

            row.appendChild(createCell(task.name));
            row.appendChild(createCell(task.project));
            row.appendChild(createCell(task.assignee));

            const priorityCell = document.createElement("td");
            priorityCell.appendChild(createBadge(task.priority));
            row.appendChild(priorityCell);

            const statusCell = document.createElement("td");
            statusCell.appendChild(createBadge(task.status));
            row.appendChild(statusCell);

            row.appendChild(createCell(formatDate(task.dueDate)));

            const actionCell = document.createElement("td");

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "table-action edit-task";
            editButton.textContent = "Edit";
            editButton.dataset.index = task.originalIndex;

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "table-action delete-task";
            deleteButton.textContent = "Delete";
            deleteButton.dataset.index = task.originalIndex;

            actionCell.append(editButton, deleteButton);

            row.appendChild(actionCell);

            table.appendChild(row);

        });

    }


    // ==========================================
    // 9. MANAGER KANBAN BOARD
    // ==========================================

    function renderManagerKanban() {

        const todoColumn = document.getElementById("managerKanbanTodo");
        const progressColumn = document.getElementById("managerKanbanProgress");
        const doneColumn = document.getElementById("managerKanbanDone");

        const todoCount = document.getElementById("managerKanbanTodoCount");
        const progressCount = document.getElementById("managerKanbanProgressCount");
        const doneCount = document.getElementById("managerKanbanDoneCount");

        if (!todoColumn || !progressColumn || !doneColumn) return;

        const columns = {
            "Pending": todoColumn,
            "In Progress": progressColumn,
            "Completed": doneColumn
        };

        Object.values(columns).forEach(column => {
            column.replaceChildren();
        });

        const managerTasks = getManagerTasks();

        const counts = {
            "Pending": 0,
            "In Progress": 0,
            "Completed": 0
        };

        managerTasks.forEach(task => {

            if (!columns[task.status]) return;

            counts[task.status]++;

            const card = document.createElement("div");
            card.className = "kanban-card";
            card.draggable = true;
            card.dataset.taskIndex = task.originalIndex;

            const title = document.createElement("h5");
            title.textContent = task.name || "Untitled Task";

            const description = document.createElement("p");
            description.className = "kanban-card-description";
            description.textContent = task.description || "No description available.";

            const project = document.createElement("p");
            project.className = "kanban-card-project";
            project.textContent = "Project: " + (task.project || "-");

            const meta = document.createElement("div");
            meta.className = "kanban-card-meta";

            const assignee = document.createElement("span");
            assignee.className = "kanban-card-assignee";
            assignee.textContent = "Assigned: " + (task.assignee || "Unassigned");

            const date = document.createElement("span");
            date.className = "kanban-card-date";
            date.textContent = "Due: " + formatDate(task.dueDate);

            const priority = document.createElement("span");
            priority.className = "kanban-card-priority " +
                String(task.priority || "Medium").toLowerCase();

            priority.textContent = task.priority || "Medium";

            meta.append(assignee, date, priority);

            card.append(title, description, project, meta);

            card.addEventListener("dragstart", function (event) {

                event.dataTransfer.setData(
                    "text/plain",
                    String(task.originalIndex)
                );

                event.dataTransfer.effectAllowed = "move";

                card.classList.add("dragging");

            });

            card.addEventListener("dragend", function () {

                card.classList.remove("dragging");

                document.querySelectorAll(
                    "#tasks .kanban-cards"
                ).forEach(column => {
                    column.classList.remove("drag-over");
                });

            });

            columns[task.status].appendChild(card);

        });


        // Empty column messages

        Object.entries(columns).forEach(([status, column]) => {

            if (counts[status] === 0) {

                const empty = document.createElement("div");
                empty.className = "kanban-empty";
                empty.textContent = "No tasks here yet";

                column.appendChild(empty);

            }

        });


        // Update column counts

        if (todoCount) todoCount.textContent = counts["Pending"];
        if (progressCount) progressCount.textContent = counts["In Progress"];
        if (doneCount) doneCount.textContent = counts["Completed"];

    }


    // ==========================================
    // 10. KANBAN DRAG AND DROP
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

        column.addEventListener("drop", function (event) {

            event.preventDefault();

            column.classList.remove("drag-over");

            const taskIndex = Number(
                event.dataTransfer.getData("text/plain")
            );

            const newStatus = column.dataset.status;

            if (!Number.isInteger(taskIndex) ||
                taskIndex < 0 ||
                taskIndex >= tasks.length) {
                return;
            }

            const task = tasks[taskIndex];

            const managerProjectNames = getManagerProjects().map(
                project => project.name
            );

            if (!task || !managerProjectNames.includes(task.project)) {
                showManagerToast("You cannot update this task.");
                return;
            }

            if (!["Pending", "In Progress", "Completed"].includes(newStatus)) {
                return;
            }

            if (task.status === newStatus) return;

            task.status = newStatus;

            saveData("worksphereTasks", tasks);

            refreshDashboard();

            showManagerToast("Task status updated successfully!");

        });

    });


    // ==========================================
    // 11. TASK TABLE ACTIONS
    // ==========================================

    document.getElementById("managerTasksTable").addEventListener("click", function (event) {

        const button = event.target.closest("button");

        if (!button) return;

        const index = Number(button.dataset.index);

        const task = tasks[index];

        if (!task) return;

        if (button.classList.contains("edit-task")) {

            openTaskForm(index);

        }

        if (button.classList.contains("delete-task")) {

            if (!getManagerProjects().some(
                project => project.name === task.project
            )) {
                showManagerToast("You cannot delete this task.");
                return;
            }

            if (confirm("Are you sure you want to delete this task?")) {

                tasks.splice(index, 1);

                saveData("worksphereTasks", tasks);

                showManagerToast("Task deleted successfully!");

                refreshDashboard();

            }

        }

    });


    // ==========================================
    // 12. DEADLINES
    // ==========================================

    function renderDeadlines() {

        const table = document.getElementById("managerDeadlinesTable");

        table.replaceChildren();

        const managerTasks = getManagerTasks()
            .filter(task => task.status !== "Completed")
            .sort((a, b) => {
                return (a.dueDate || "").localeCompare(b.dueDate || "");
            });

        if (managerTasks.length === 0) {

            createEmptyRow(table, 5, "No pending deadlines.");

            return;
        }

        managerTasks.forEach(task => {

            const row = document.createElement("tr");

            row.appendChild(createCell(task.name));
            row.appendChild(createCell(task.project));
            row.appendChild(createCell(task.assignee));

            const dateCell = createCell(formatDate(task.dueDate));

            if (isOverdue(task)) {
                dateCell.style.color = "#dc3545";
                dateCell.style.fontWeight = "600";
            }

            row.appendChild(dateCell);

            const statusCell = document.createElement("td");
            statusCell.appendChild(
                createBadge(isOverdue(task) ? "Overdue" : task.status)
            );

            row.appendChild(statusCell);

            table.appendChild(row);

        });

    }


    // ==========================================
    // 13. TEAM MEMBERS
    // ==========================================

    function renderTeam() {

        const table = document.getElementById("managerTeamTable");

        table.replaceChildren();

        const team = getTeamMembers();
        const managerTasks = getManagerTasks();

        if (team.length === 0) {

            createEmptyRow(table, 5, "No employee records found.");

            return;
        }

        team.forEach(member => {

            const assignedTasks = managerTasks.filter(
                task => task.assignee === member.name
            );

            const row = document.createElement("tr");

            row.appendChild(createCell(member.name));
            row.appendChild(createCell(member.email));
            row.appendChild(createCell(member.role));

            const statusCell = document.createElement("td");
            statusCell.appendChild(createBadge(member.status));
            row.appendChild(statusCell);

            row.appendChild(createCell(assignedTasks.length));

            table.appendChild(row);

        });

    }


    // ==========================================
    // 14. REPORTS & ANALYTICS
    // ==========================================

    function renderReports() {

        const managerProjects = getManagerProjects();
        const managerTasks = getManagerTasks();

        const completed = managerTasks.filter(
            task => task.status === "Completed"
        ).length;

        const inProgress = managerTasks.filter(
            task => task.status === "In Progress"
        ).length;

        const pending = managerTasks.filter(
            task => task.status === "Pending"
        ).length;

        const overdue = managerTasks.filter(
            task => isOverdue(task)
        ).length;

        const totalTasks = managerTasks.length;

        document.getElementById("managerReportTotalTasks").textContent =
            totalTasks;

        document.getElementById("managerReportCompleted").textContent =
            completed;

        document.getElementById("managerReportProgress").textContent =
            inProgress;

        document.getElementById("managerReportOverdue").textContent =
            overdue;


        // Task status distribution pie chart

        const pieTotal = document.getElementById("managerPieTotal");
        const piePending = document.getElementById("managerPiePending");
        const pieProgress = document.getElementById("managerPieProgress");
        const pieCompleted = document.getElementById("managerPieCompleted");

        const pieChart = document.getElementById("managerTaskPieChart");

        if (pieTotal && piePending && pieProgress &&
            pieCompleted && pieChart) {

            pieTotal.textContent = totalTasks;
            piePending.textContent = pending;
            pieProgress.textContent = inProgress;
            pieCompleted.textContent = completed;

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
                    #22c55e ${progressEnd}% 100%
                )`;

            }

        }


        // Project performance table

        const table = document.getElementById("managerProjectReportTable");

        table.replaceChildren();

        if (managerProjects.length === 0) {

            createEmptyRow(table, 5, "No project report available.");

            return;
        }

        managerProjects.forEach(project => {

            const projectTasks = managerTasks.filter(
                task => task.project === project.name
            );

            const projectCompleted = projectTasks.filter(
                task => task.status === "Completed"
            ).length;

            const projectPending = projectTasks.filter(
                task => task.status === "Pending"
            ).length;

            const progress = projectTasks.length
                ? Math.round((projectCompleted / projectTasks.length) * 100)
                : (project.status === "Completed" ? 100 : 0);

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

        renderReports();

        showManagerToast("Reports refreshed successfully!");

    });


    // ==========================================
    // 15. MANAGER PROFILE SETTINGS
    // ==========================================

    const profileForm = document.getElementById("managerProfileForm");

    profileForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const newName = document.getElementById("managerProfileName").value.trim();

        const email = document.getElementById("managerProfileEmail").value.trim();

        if (!newName || !email) {

            showManagerToast("Please fill all profile details.");

            return;
        }

        managerSettings.name = newName;
        managerSettings.email = email;

        saveData("worksphereManagerSettings", managerSettings);

        managerName = newName;

        updateManagerName();

        refreshDashboard();

        showManagerToast("Profile updated successfully!");

    });


    function loadProfileSettings() {

        document.getElementById("managerProfileName").value =
            managerSettings.name || "Manager User";

        document.getElementById("managerProfileEmail").value =
            managerSettings.email || "";

    }

    loadProfileSettings();


    // ==========================================
    // 16. NOTIFICATION SETTINGS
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

        saveData("worksphereManagerNotifications", preferences);

        showManagerToast("Notification preferences saved!");

    });


    // ==========================================
    // 17. NOTIFICATIONS BUTTON
    // ==========================================

    const notificationButton = document.querySelector(".notification-btn");

    if (notificationButton) {

        notificationButton.addEventListener("click", function () {

            showManagerToast("You are all caught up! No new notifications.");

        });

    }


    // ==========================================
    // 18. REFRESH ALL DASHBOARD DATA
    // ==========================================

    function refreshDashboard() {

        projects = readData("worksphereProjects");
        tasks = readData("worksphereTasks");
        members = readData("worksphereMembers");

        renderOverview();
        renderProjects();
        renderTasks();
        renderManagerKanban();
        renderDeadlines();
        renderTeam();
        renderReports();

    }

    refreshDashboard();


    // ==========================================
    // 19. CROSS-TAB DATA REFRESH
    // ==========================================

    window.addEventListener("storage", function (event) {

        if (
            event.key === "worksphereProjects" ||
            event.key === "worksphereTasks" ||
            event.key === "worksphereMembers"
        ) {

            refreshDashboard();

            showManagerToast("Workspace data has been updated.");

        }

    });

});
