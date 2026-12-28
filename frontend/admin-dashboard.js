
/* =========================================
   WORKSPHERE ADMIN DASHBOARD
   Django REST API Integration
========================================= */

document.addEventListener("DOMContentLoaded", async function () {

    let currentUser = null;
    let projects = [];
    let tasks = [];
    let members = [];
    let teams = [];

    let editingProjectId = null;
    let editingTaskId = null;

    const $ = id => document.getElementById(id);

    /* =========================================
       COMMON HELPERS
    ========================================= */

    function notify(message) {
        if (typeof showDashboardMessage === "function") {
            showDashboardMessage(message);
        } else {
            alert(message);
        }
    }

    function setText(id, value) {
        const element = $(id);
        if (element) element.textContent = value ?? "";
    }

    function createCell(value) {
        const cell = document.createElement("td");
        cell.textContent = value ?? "-";
        return cell;
    }

    function createButton(label, className, id) {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "table-action " + className;
        button.textContent = label;
        button.dataset.id = id;

        return button;
    }

    function fullName(user) {
        if (!user) return "User";

        return (
            `${user.first_name || ""} ${user.last_name || ""}`.trim()
            || user.email
            || "User"
        );
    }

    function formatDate(value) {
        if (!value) return "-";

        const date = new Date(value + "T00:00:00");

        if (isNaN(date.getTime())) return "-";

        return date.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    async function request(endpoint, options = {}) {
        return apiRequest(endpoint, options);
    }

    function getMemberById(id) {
        return members.find(member => member.id === Number(id));
    }

    function getProjectById(id) {
        return projects.find(project => project.id === Number(id));
    }

    function priorityToAPI(priority) {
        return String(priority || "medium").toLowerCase();
    }

    function priorityToUI(priority) {
        const value = String(priority || "medium");
        return value.charAt(0).toUpperCase() + value.slice(1);
    }

    function projectStatusToAPI(status) {
        const values = {
            "Planning": "planned",
            "In Progress": "in_progress",
            "Completed": "completed",
            "On Hold": "on_hold"
        };

        return values[status] || status;
    }

    function taskStatusToAPI(status) {
        const values = {
            "Pending": "pending",
            "In Progress": "in_progress",
            "Completed": "completed",
            "On Hold": "in_review"
        };

        return values[status] || status;
    }

    function statusToUI(status) {
        const values = {
            planned: "Planning",
            in_progress: "In Progress",
            completed: "Completed",
            on_hold: "On Hold",
            pending: "Pending",
            in_review: "On Hold"
        };

        return values[status] || status;
    }

    function getStatusClass(status) {
        const values = {
            "In Progress": "active",
            "Completed": "completed",
            "Planning": "pending",
            "Pending": "pending",
            "On Hold": "pending"
        };

        return values[status] || "pending";
    }

    function openModal(modal) {
        if (!modal) return;

        modal.hidden = false;
        modal.classList.add("active");
    }

    function closeModal(modal, form) {
        if (modal) {
            modal.classList.remove("active");
            modal.hidden = true;
        }

        if (form) form.reset();
    }

    function isValidArray(value) {
        return Array.isArray(value) ? value : [];
    }

    /* =========================================
       AUTHENTICATION
    ========================================= */

    async function loadInitialData() {
        try {
            const results = await Promise.all([
                request("/accounts/profile/"),
                request("/projects/"),
                request("/tasks/"),
                request("/accounts/users/"),
                request("/dashboard/stats/"),
                request("/teams/")
            ]);

            currentUser = results[0];
            projects = isValidArray(results[1]);
            tasks = isValidArray(results[2]);
            members = isValidArray(results[3]);
            teams = isValidArray(results[5]);

            if (currentUser.role !== "admin") {
                alert("Administrator access required.");
                window.location.href = "login.html";
                return false;
            }

            localStorage.setItem(
                "worksphereCurrentUser",
                JSON.stringify(currentUser)
            );

            updateUserDetails();
            updateDashboardStats(results[4]);

            return true;

        } catch (error) {
            console.error("Dashboard loading error:", error);

            notify(
                "Unable to load dashboard data. Please check your login and backend connection."
            );

            return false;
        }
    }

    function updateUserDetails() {
        if (!currentUser) return;

        const name = fullName(currentUser);
        const avatar = name.charAt(0).toUpperCase();

        document.querySelectorAll(
            ".sidebar-profile h4, .topbar-user h4"
        ).forEach(element => {
            element.textContent = name;
        });

        document.querySelectorAll(".profile-avatar")
            .forEach(element => {
                element.textContent = avatar;
            });

        document.querySelectorAll(
            ".sidebar-profile span, .topbar-user span"
        ).forEach(element => {
            element.textContent = "Administrator";
        });

        if ($("adminName")) {
            $("adminName").value = name;
        }

        if ($("adminEmail")) {
            $("adminEmail").value = currentUser.email;
        }
    }

    /* =========================================
       LOGOUT
    ========================================= */

    document.querySelectorAll(".logout-link").forEach(link => {
        link.addEventListener("click", async event => {
            event.preventDefault();

            if (!confirm("Are you sure you want to logout?")) {
                return;
            }

            try {
                await request("/accounts/logout/", {
                    method: "POST"
                });

                localStorage.removeItem("worksphereCurrentUser");
                window.location.href = "login.html";

            } catch (error) {
                console.error("Logout error:", error);
                notify("Unable to logout. Please try again.");
            }
        });
    });

    /* =========================================
       DASHBOARD NAVIGATION
    ========================================= */

    const pageTitle = $("pageTitle");

    const sections = document.querySelectorAll(
        ".dashboard-section"
    );

    const sidebarLinks = document.querySelectorAll(
        ".sidebar-nav .sidebar-link[data-section]"
    );

    const sectionTitles = {
        overview: "Dashboard",
        projects: "Projects",
        tasks: "Tasks",
        team: "Team Members",
        reports: "Reports & Analytics",
        settings: "Settings"
    };

    function showSection(sectionName) {
        const selectedSection = $(sectionName);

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

        if (pageTitle) {
            pageTitle.textContent =
                sectionTitles[sectionName] || "Dashboard";
        }

        history.replaceState(null, "", "#" + sectionName);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    sidebarLinks.forEach(link => {
        link.addEventListener("click", event => {
            event.preventDefault();
            showSection(link.dataset.section);
        });
    });

    document.querySelectorAll("[data-section]").forEach(element => {
        if (element.closest(".sidebar-nav")) return;

        element.addEventListener("click", event => {
            event.preventDefault();
            showSection(element.dataset.section);
        });
    });

    const initialSection = location.hash.replace("#", "");

    showSection(
        $(initialSection) ? initialSection : "overview"
    );

    $("adminNotifications")?.addEventListener("click", () => {
        notify("Notification functionality is not connected yet.");
    });

    /* =========================================
       DASHBOARD STATISTICS
    ========================================= */

    function updateDashboardStats(stats = {}) {

        const overviewCards = $("overview")
            ?.querySelectorAll(".stats-grid .stat-card");

        if (overviewCards?.length >= 4) {
            overviewCards[0].querySelector("h2").textContent =
                stats.total_projects ?? 0;

            overviewCards[1].querySelector("h2").textContent =
                stats.total_employees ?? 0;

            overviewCards[2].querySelector("h2").textContent =
                (stats.total_tasks ?? 0) -
                (stats.completed_tasks ?? 0);

            overviewCards[3].querySelector("h2").textContent =
                stats.completed_tasks ?? 0;
        }

        const projectCards = $("projects")
            ?.querySelectorAll(".stats-grid .stat-card");

        if (projectCards?.length >= 4) {
            projectCards[0].querySelector("h2").textContent =
                stats.total_projects ?? projects.length;

            projectCards[1].querySelector("h2").textContent =
                stats.active_projects ?? 0;

            projectCards[2].querySelector("h2").textContent =
                stats.completed_projects ?? 0;

            projectCards[3].querySelector("h2").textContent =
                projects.filter(p => p.status === "on_hold").length;
        }

        updateOverviewTables();
    }

    function updateOverviewTables() {

        const recentTable = $("overview")
            ?.querySelector(".dashboard-panel .projects-table tbody");

        if (recentTable) {
            recentTable.replaceChildren();

            const recentProjects = [...projects]
                .sort((a, b) =>
                    new Date(b.created_at || 0) -
                    new Date(a.created_at || 0)
                )
                .slice(0, 5);

            recentProjects.forEach(project => {
                const row = document.createElement("tr");

                row.appendChild(createCell(project.name));
                row.appendChild(
                    createCell(project.manager_name || "Not assigned")
                );

                const progressCell = document.createElement("td");
                const wrapper = document.createElement("div");
                wrapper.className = "progress-cell";

                const track = document.createElement("div");
                track.className = "progress-track";

                const fill = document.createElement("div");
                fill.style.width = (project.progress || 0) + "%";

                track.appendChild(fill);

                const percent = document.createElement("span");
                percent.textContent = (project.progress || 0) + "%";

                wrapper.append(track, percent);
                progressCell.appendChild(wrapper);

                const statusCell = document.createElement("td");
                const badge = document.createElement("span");

                badge.className =
                    "status-badge " +
                    getStatusClass(statusToUI(project.status));

                badge.textContent = statusToUI(project.status);
                statusCell.appendChild(badge);

                row.appendChild(progressCell);
                row.appendChild(statusCell);
                row.appendChild(createCell(formatDate(project.deadline)));

                recentTable.appendChild(row);
            });

            if (!recentProjects.length) {
                const row = document.createElement("tr");
                const cell = createCell("No projects available.");
                cell.colSpan = 5;
                row.appendChild(cell);
                recentTable.appendChild(row);
            }
        }

        const overviewItems = $("overview")
            ?.querySelectorAll(".task-overview-item strong");

        if (overviewItems?.length >= 3) {
            overviewItems[0].textContent =
                tasks.filter(t => t.status === "in_progress").length;

            overviewItems[1].textContent =
                tasks.filter(t => t.status === "completed").length;

            overviewItems[2].textContent =
                tasks.filter(t => t.status === "pending").length;
        }

        const overdueCount = tasks.filter(task => {
            if (!task.deadline || task.status === "completed") {
                return false;
            }

            const deadline = new Date(task.deadline + "T00:00:00");
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            return deadline < today;
        }).length;

        if (overviewItems?.length >= 4) {
            overviewItems[3].textContent = overdueCount;
        }

        const activityList = $("overview")
            ?.querySelector(".activity-list");

        if (activityList) {
            activityList.replaceChildren();

            const activity = document.createElement("div");
            activity.className = "activity-item";

            const message = document.createElement("p");
            message.textContent =
                "Dashboard data is synchronized with the database.";

            activity.appendChild(message);
            activityList.appendChild(activity);
        }
    }

    /* =========================================
       PROJECT MANAGEMENT
    ========================================= */

    const projectTable = $("projectsTableBody");
    const projectModal = $("projectModal");
    const projectForm = $("projectForm");

    const projectName = $("projectName");
    const projectManager = $("projectManager");
    const projectDeadline = $("projectDeadline");
    const projectPriority = $("projectPriority");
    const projectStatus = $("projectStatus");
    const projectDescription = $("projectDescription");

    function getManagerId(value) {
        const searchValue = String(value || "")
            .trim()
            .toLowerCase();

        const manager = members.find(user => {
            if (user.role !== "manager" || !user.is_active) {
                return false;
            }

            return (
                fullName(user).toLowerCase() === searchValue ||
                (user.email || "").toLowerCase() === searchValue
            );
        });

        return manager?.id || null;
    }

    function updateManagerOptions() {
        if (!projectManager) return;

        const managers = members.filter(user =>
            user.role === "manager" && user.is_active
        );

        const listId = "availableProjectManagers";

        projectManager.setAttribute("list", listId);

        let datalist = $(listId);

        if (!datalist) {
            datalist = document.createElement("datalist");
            datalist.id = listId;
            document.body.appendChild(datalist);
        }

        datalist.replaceChildren();

        managers.forEach(manager => {
            const option = document.createElement("option");
            option.value = fullName(manager);
            option.label = manager.email;
            datalist.appendChild(option);
        });
    }

    function updateProjectDropdowns() {
        const taskProject = $("taskProject");
        const projectFilter = $("taskProjectFilter");

        const selectedTaskProject = taskProject?.value || "";
        const selectedFilter = projectFilter?.value || "";

        if (taskProject) {
            taskProject.innerHTML =
                '<option value="">Select Project</option>';
        }

        if (projectFilter) {
            projectFilter.innerHTML =
                '<option value="">All Projects</option>';
        }

        projects.forEach(project => {
            if (taskProject) {
                const option = document.createElement("option");
                option.value = project.id;
                option.textContent = project.name;
                taskProject.appendChild(option);
            }

            if (projectFilter) {
                const option = document.createElement("option");
                option.value = project.id;
                option.textContent = project.name;
                projectFilter.appendChild(option);
            }
        });

        if (taskProject) taskProject.value = selectedTaskProject;
        if (projectFilter) projectFilter.value = selectedFilter;
    }

    function renderProjects() {
        if (!projectTable) return;

        projectTable.replaceChildren();

        const search = ($("projectSearch")?.value || "")
            .toLowerCase()
            .trim();

        const statusFilter = $("projectStatusFilter")?.value || "";
        const priorityFilter = $("projectPriorityFilter")?.value || "";

        const filtered = projects.filter(project => {
            const name = (project.name || "").toLowerCase();
            const manager = (project.manager_name || "").toLowerCase();

            return (
                (name.includes(search) || manager.includes(search)) &&
                (!statusFilter ||
                    statusToUI(project.status) === statusFilter) &&
                (!priorityFilter ||
                    priorityToUI(project.priority) === priorityFilter)
            );
        });

        filtered.forEach(project => {
            const row = document.createElement("tr");

            const nameCell = document.createElement("td");
            const strong = document.createElement("strong");
            strong.textContent = project.name;
            nameCell.appendChild(strong);

            const managerCell = createCell(
                project.manager_name || "Not assigned"
            );

            const priorityCell = document.createElement("td");
            const priorityBadge = document.createElement("span");

            priorityBadge.className =
                "status-badge " +
                priorityToUI(project.priority).toLowerCase();

            priorityBadge.textContent = priorityToUI(project.priority);
            priorityCell.appendChild(priorityBadge);

            const progressCell = document.createElement("td");
            const wrapper = document.createElement("div");
            wrapper.className = "project-progress";

            const track = document.createElement("div");
            track.className = "progress-track";

            const fill = document.createElement("div");
            fill.className = "progress-fill";
            fill.style.width = (project.progress || 0) + "%";

            track.appendChild(fill);

            const percent = document.createElement("span");
            percent.textContent = (project.progress || 0) + "%";

            wrapper.append(track, percent);
            progressCell.appendChild(wrapper);

            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");

            statusBadge.className =
                "status-badge " +
                getStatusClass(statusToUI(project.status));

            statusBadge.textContent = statusToUI(project.status);
            statusCell.appendChild(statusBadge);

            const deadlineCell = createCell(formatDate(project.deadline));

            const actionCell = document.createElement("td");

            actionCell.append(
                createButton("View", "view-project", project.id),
                createButton("Edit", "edit-project", project.id),
                createButton("Delete", "delete-project", project.id)
            );

            row.append(
                nameCell,
                managerCell,
                priorityCell,
                progressCell,
                statusCell,
                deadlineCell,
                actionCell
            );

            projectTable.appendChild(row);
        });

        if ($("noProjectsMessage")) {
            $("noProjectsMessage").hidden = filtered.length > 0;
        }

        updateProjectDropdowns();
    }

    function openProjectForm(project = null) {
        if (!projectForm || !projectModal) return;

        projectForm.reset();
        editingProjectId = project?.id || null;

        setText(
            "projectModalTitle",
            project ? "Edit Project" : "Create New Project"
        );

        if (project) {
            projectName.value = project.name || "";
            projectManager.value = project.manager_name || "";
            projectDeadline.value = project.deadline || "";
            projectPriority.value = priorityToUI(project.priority);
            projectStatus.value = statusToUI(project.status);
            projectDescription.value = project.description || "";
        }

        openModal(projectModal);
    }

    $("createProjectBtn")?.addEventListener("click", () => {
        openProjectForm();
    });

    $("closeProjectModal")?.addEventListener("click", () => {
        closeModal(projectModal, projectForm);
        editingProjectId = null;
    });

    $("cancelProjectBtn")?.addEventListener("click", () => {
        closeModal(projectModal, projectForm);
        editingProjectId = null;
    });

    projectModal?.addEventListener("click", event => {
        if (event.target === projectModal) {
            closeModal(projectModal, projectForm);
            editingProjectId = null;
        }
    });

    projectForm?.addEventListener("submit", async event => {
        event.preventDefault();

        const managerId = getManagerId(projectManager.value);

        if (!managerId) {
            notify("Please select a registered and active Manager.");
            return;
        }

        const payload = {
            name: projectName.value.trim(),
            manager: managerId,
            deadline: projectDeadline.value,
            priority: priorityToAPI(projectPriority.value),
            status: projectStatusToAPI(projectStatus.value),
            description: projectDescription.value.trim()
        };

        if (payload.status === "completed") {
            payload.progress = 100;
        } else if (editingProjectId) {
            const existingProject = getProjectById(editingProjectId);
            payload.progress = existingProject?.progress || 0;
        } else {
            payload.progress = 0;
        }

        try {
            if (editingProjectId) {
                await request(`/projects/${editingProjectId}/`, {
                    method: "PATCH",
                    body: JSON.stringify(payload)
                });

                notify("Project updated successfully.");
            } else {
                await request("/projects/", {
                    method: "POST",
                    body: JSON.stringify(payload)
                });

                notify("Project created successfully.");
            }

            closeModal(projectModal, projectForm);
            editingProjectId = null;

            await refreshAllData();

        } catch (error) {
            console.error("Project save error:", error);
            notify(error.message || "Unable to save project.");
        }
    });

    projectTable?.addEventListener("click", async event => {
        const button = event.target.closest("button");
        if (!button) return;

        const id = Number(button.dataset.id);
        const project = getProjectById(id);

        if (!project) return;

        if (button.classList.contains("view-project")) {
            alert(
                "Project Details\n\n" +
                "Name: " + project.name + "\n" +
                "Manager: " + (project.manager_name || "-") + "\n" +
                "Priority: " + priorityToUI(project.priority) + "\n" +
                "Status: " + statusToUI(project.status) + "\n" +
                "Progress: " + (project.progress || 0) + "%\n" +
                "Deadline: " + formatDate(project.deadline) + "\n" +
                "Description: " + (project.description || "-")
            );
        }

        if (button.classList.contains("edit-project")) {
            openProjectForm(project);
        }

        if (button.classList.contains("delete-project")) {
            if (!confirm(`Delete project "${project.name}"?`)) return;

            try {
                await request(`/projects/${id}/`, {
                    method: "DELETE"
                });

                notify("Project deleted successfully.");
                await refreshAllData();

            } catch (error) {
                console.error(error);
                notify(error.message || "Unable to delete project.");
            }
        }
    });

    $("projectSearch")?.addEventListener("input", renderProjects);
    $("projectStatusFilter")?.addEventListener("change", renderProjects);
    $("projectPriorityFilter")?.addEventListener("change", renderProjects);

    /* =========================================
       TASK MANAGEMENT
    ========================================= */

    const taskTable = $("tasksTableBody");
    const taskModal = $("taskModal");
    const taskForm = $("taskForm");

    function updateAssigneeDropdown() {
        const select = $("taskAssignee");
        if (!select) return;

        const selected = select.value;

        select.innerHTML =
            '<option value="">Select Employee</option>';

        members
            .filter(member =>
                member.role === "employee" && member.is_active
            )
            .forEach(member => {
                const option = document.createElement("option");
                option.value = member.id;
                option.textContent = fullName(member);
                select.appendChild(option);
            });

        select.value = selected;
    }

    function renderTaskStats() {
        setText("totalTasksCount", tasks.length);

        setText(
            "inProgressTasksCount",
            tasks.filter(t => t.status === "in_progress").length
        );

        setText(
            "completedTasksCount",
            tasks.filter(t => t.status === "completed").length
        );

        setText(
            "pendingTasksCount",
            tasks.filter(t => t.status === "pending").length
        );
    }

    function renderKanban() {
        const columns = {
            pending: $("kanbanTodo"),
            in_progress: $("kanbanProgress"),
            completed: $("kanbanDone")
        };

        const counts = {
            pending: 0,
            in_progress: 0,
            completed: 0
        };

        Object.values(columns).forEach(column => {
            if (column) column.replaceChildren();
        });

        tasks.forEach(task => {
            const column = columns[task.status];
            if (!column) return;

            counts[task.status]++;

            const card = document.createElement("div");
            card.className = "kanban-card";
            card.draggable = true;
            card.dataset.taskId = task.id;

            const title = document.createElement("h5");
            title.textContent = task.title;

            const description = document.createElement("p");
            description.className = "kanban-card-description";
            description.textContent =
                task.description || "No description available.";

            const project = document.createElement("p");
            project.className = "kanban-card-project";
            project.textContent =
                "Project: " + (task.project_name || "-");

            const meta = document.createElement("div");
            meta.className = "kanban-card-meta";

            const assignee = document.createElement("span");
            assignee.className = "kanban-card-assignee";
            assignee.textContent =
                task.assigned_to_name || "Unassigned";

            const priority = document.createElement("span");
            priority.className =
                "kanban-card-priority " + task.priority;
            priority.textContent = priorityToUI(task.priority);

            const dueDate = document.createElement("span");
            dueDate.className = "kanban-card-date";
            dueDate.textContent =
                "Due: " + formatDate(task.deadline);

            meta.append(assignee, priority);

            card.append(
                title,
                description,
                project,
                meta,
                dueDate
            );

            column.appendChild(card);
        });

        Object.entries(columns).forEach(([status, column]) => {
            if (!column) return;

            const countId = {
                pending: "kanbanTodoCount",
                in_progress: "kanbanProgressCount",
                completed: "kanbanDoneCount"
            }[status];

            setText(countId, counts[status]);

            if (!column.children.length) {
                const empty = document.createElement("div");
                empty.className = "kanban-empty";
                empty.textContent = "No tasks here";
                column.appendChild(empty);
            }
        });
    }

    async function changeTaskStatus(taskId, status) {
        try {
            await request(`/tasks/${taskId}/`, {
                method: "PATCH",
                body: JSON.stringify({ status })
            });

            await refreshAllData();
            notify("Task status updated successfully.");

        } catch (error) {
            console.error(error);
            notify(error.message || "Unable to update task status.");
        }
    }

    document.querySelectorAll(".kanban-cards").forEach(column => {
        column.addEventListener("dragstart", event => {
            const card = event.target.closest(".kanban-card");
            if (!card) return;

            event.dataTransfer.setData(
                "text/plain",
                card.dataset.taskId
            );

            event.dataTransfer.effectAllowed = "move";
            card.classList.add("dragging");
        });

        column.addEventListener("dragend", event => {
            event.target.closest(".kanban-card")
                ?.classList.remove("dragging");

            column.classList.remove("drag-over");
        });

        column.addEventListener("dragover", event => {
            event.preventDefault();
            column.classList.add("drag-over");
        });

        column.addEventListener("dragleave", event => {
            if (!column.contains(event.relatedTarget)) {
                column.classList.remove("drag-over");
            }
        });

        column.addEventListener("drop", async event => {
            event.preventDefault();
            column.classList.remove("drag-over");

            const taskId = Number(
                event.dataTransfer.getData("text/plain")
            );

            const status = column.dataset.status;

            const validStatuses = [
                "Pending",
                "In Progress",
                "Completed"
            ];

            if (!taskId || !validStatuses.includes(status)) return;

            const apiStatus = taskStatusToAPI(status);
            const task = tasks.find(t => t.id === taskId);

            if (!task || task.status === apiStatus) return;

            await changeTaskStatus(taskId, apiStatus);
        });
    });

    function renderTasks() {
        if (!taskTable) return;

        taskTable.replaceChildren();

        const search = ($("taskSearch")?.value || "")
            .toLowerCase()
            .trim();

        const projectFilter = $("taskProjectFilter")?.value || "";
        const statusFilter = $("taskStatusFilter")?.value || "";
        const priorityFilter = $("taskPriorityFilter")?.value || "";

        const filtered = tasks.filter(task => {
            const name = (task.title || "").toLowerCase();
            const assignee =
                (task.assigned_to_name || "").toLowerCase();

            return (
                (name.includes(search) || assignee.includes(search)) &&
                (!projectFilter ||
                    task.project === Number(projectFilter)) &&
                (!statusFilter ||
                    statusToUI(task.status) === statusFilter) &&
                (!priorityFilter ||
                    priorityToUI(task.priority) === priorityFilter)
            );
        });

        filtered.forEach(task => {
            const row = document.createElement("tr");

            const titleCell = document.createElement("td");
            const strong = document.createElement("strong");
            strong.textContent = task.title;
            titleCell.appendChild(strong);

            const projectCell = createCell(task.project_name || "-");
            const assigneeCell = createCell(task.assigned_to_name || "-");

            const priorityCell = document.createElement("td");
            const priorityBadge = document.createElement("span");

            priorityBadge.className =
                "status-badge " + task.priority;
            priorityBadge.textContent = priorityToUI(task.priority);
            priorityCell.appendChild(priorityBadge);

            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");

            statusBadge.className =
                "status-badge " +
                getStatusClass(statusToUI(task.status));
            statusBadge.textContent = statusToUI(task.status);
            statusCell.appendChild(statusBadge);

            const deadlineCell = createCell(formatDate(task.deadline));

            const actionCell = document.createElement("td");

            actionCell.append(
                createButton("View", "view-task", task.id),
                createButton("Edit", "edit-task", task.id),
                createButton("Delete", "delete-task", task.id)
            );

            row.append(
                titleCell,
                projectCell,
                assigneeCell,
                priorityCell,
                statusCell,
                deadlineCell,
                actionCell
            );

            taskTable.appendChild(row);
        });

        if ($("noTasksMessage")) {
            $("noTasksMessage").hidden = filtered.length > 0;
        }

        renderTaskStats();
        renderKanban();
    }

    function openTaskForm(task = null) {
        if (!taskForm || !taskModal) return;

        taskForm.reset();
        editingTaskId = task?.id || null;

        setText(
            "taskModalTitle",
            task ? "Edit Task" : "Create New Task"
        );

        if (task) {
            $("taskName").value = task.title || "";
            $("taskDescription").value = task.description || "";
            $("taskProject").value = task.project;
            $("taskAssignee").value = task.assigned_to || "";
            $("taskDueDate").value = task.deadline || "";
            $("taskPriority").value = priorityToUI(task.priority);
            $("taskStatus").value = statusToUI(task.status);
        }

        openModal(taskModal);
    }

    $("createTaskBtn")?.addEventListener("click", () => {
        openTaskForm();
    });

    $("closeTaskModal")?.addEventListener("click", () => {
        closeModal(taskModal, taskForm);
        editingTaskId = null;
    });

    $("cancelTaskBtn")?.addEventListener("click", () => {
        closeModal(taskModal, taskForm);
        editingTaskId = null;
    });

    taskModal?.addEventListener("click", event => {
        if (event.target === taskModal) {
            closeModal(taskModal, taskForm);
            editingTaskId = null;
        }
    });

    taskForm?.addEventListener("submit", async event => {
        event.preventDefault();

        const assigneeValue = $("taskAssignee").value;

        const payload = {
            title: $("taskName").value.trim(),
            description: $("taskDescription").value.trim(),
            project: Number($("taskProject").value),
            assigned_to: assigneeValue ? Number(assigneeValue) : null,
            deadline: $("taskDueDate").value || null,
            priority: priorityToAPI($("taskPriority").value),
            status: taskStatusToAPI($("taskStatus").value)
        };

        try {
            if (editingTaskId) {
                await request(`/tasks/${editingTaskId}/`, {
                    method: "PATCH",
                    body: JSON.stringify(payload)
                });

                notify("Task updated successfully.");
            } else {
                await request("/tasks/", {
                    method: "POST",
                    body: JSON.stringify(payload)
                });

                notify("Task created successfully.");
            }

            closeModal(taskModal, taskForm);
            editingTaskId = null;

            await refreshAllData();

        } catch (error) {
            console.error("Task save error:", error);
            notify(error.message || "Unable to save task.");
        }
    });

    taskTable?.addEventListener("click", async event => {
        const button = event.target.closest("button");
        if (!button) return;

        const id = Number(button.dataset.id);
        const task = tasks.find(t => t.id === id);

        if (!task) return;

        if (button.classList.contains("view-task")) {
            alert(
                "Task Details\n\n" +
                "Title: " + task.title + "\n" +
                "Project: " + (task.project_name || "-") + "\n" +
                "Assigned To: " + (task.assigned_to_name || "-") + "\n" +
                "Priority: " + priorityToUI(task.priority) + "\n" +
                "Status: " + statusToUI(task.status) + "\n" +
                "Deadline: " + formatDate(task.deadline) + "\n" +
                "Description: " + (task.description || "-")
            );
        }

        if (button.classList.contains("edit-task")) {
            openTaskForm(task);
        }

        if (button.classList.contains("delete-task")) {
            if (!confirm(`Delete task "${task.title}"?`)) return;

            try {
                await request(`/tasks/${id}/`, {
                    method: "DELETE"
                });

                notify("Task deleted successfully.");
                await refreshAllData();

            } catch (error) {
                console.error(error);
                notify(error.message || "Unable to delete task.");
            }
        }
    });

    $("taskSearch")?.addEventListener("input", renderTasks);
    $("taskProjectFilter")?.addEventListener("change", renderTasks);
    $("taskStatusFilter")?.addEventListener("change", renderTasks);
    $("taskPriorityFilter")?.addEventListener("change", renderTasks);

    /* =========================================
       TEAM MEMBERS
    ========================================= */

    function renderMembers() {
        const table = $("membersTableBody");
        if (!table) return;

        table.replaceChildren();

        const search = ($("memberSearch")?.value || "")
            .toLowerCase()
            .trim();

        const role = $("memberRoleFilter")?.value || "";
        const status = $("memberStatusFilter")?.value || "";

        const teamMembers = members.filter(member =>
            member.role === "manager" ||
            member.role === "employee"
        );

        const filtered = teamMembers.filter(member => {
            const name = fullName(member).toLowerCase();
            const email = (member.email || "").toLowerCase();

            const memberRole =
                member.role.charAt(0).toUpperCase() +
                member.role.slice(1);

            const memberStatus =
                member.is_active ? "Active" : "Inactive";

            return (
                (name.includes(search) || email.includes(search)) &&
                (!role || memberRole === role) &&
                (!status || memberStatus === status)
            );
        });

        filtered.forEach(member => {
            const row = document.createElement("tr");

            const nameCell = document.createElement("td");
            const strong = document.createElement("strong");
            strong.textContent = fullName(member);
            nameCell.appendChild(strong);

            const roleCell = createCell(
                member.role.charAt(0).toUpperCase() +
                member.role.slice(1)
            );

            const statusCell = document.createElement("td");
            const badge = document.createElement("span");

            badge.className =
                "status-badge " +
                (member.is_active ? "active" : "pending");

            badge.textContent =
                member.is_active ? "Active" : "Inactive";

            statusCell.appendChild(badge);

            let assignedProjects = 0;

            if (member.role === "manager") {
                assignedProjects = projects.filter(
                    project => project.manager === member.id
                ).length;
            } else {
                assignedProjects = tasks
                    .filter(task => task.assigned_to === member.id)
                    .map(task => task.project)
                    .filter((id, index, array) =>
                        array.indexOf(id) === index
                    ).length;
            }

            const actionCell = document.createElement("td");

            actionCell.appendChild(
                createButton("View", "view-member", member.id)
            );

            row.append(
                nameCell,
                createCell(member.email),
                roleCell,
                createCell(assignedProjects),
                statusCell,
                actionCell
            );

            table.appendChild(row);
        });

        if ($("noMembersMessage")) {
            $("noMembersMessage").hidden = filtered.length > 0;
        }

        setText("totalMembersCount", teamMembers.length);

        setText(
            "totalManagersCount",
            teamMembers.filter(m => m.role === "manager").length
        );

        setText(
            "totalEmployeesCount",
            teamMembers.filter(m => m.role === "employee").length
        );

        setText(
            "activeMembersCount",
            teamMembers.filter(m => m.is_active).length
        );
    }

    /* =========================================
       TEAM DROPDOWN
    ========================================= */

    function updateTeamDropdown() {
        const teamSelect = $("memberTeam");
        const employeeSelect = $("memberEmployees");

        if (!teamSelect || !employeeSelect) return;

        teamSelect.replaceChildren();

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = "Select Team";

        teamSelect.appendChild(defaultOption);

        teams.forEach(team => {
            const option = document.createElement("option");

            option.value = team.id;
            option.textContent = team.name;

            teamSelect.appendChild(option);
        });

        employeeSelect.replaceChildren();

        members
            .filter(member =>
                member.role === "employee" && member.is_active
            )
            .forEach(member => {
                const option = document.createElement("option");

                option.value = member.id;
                option.textContent =
                    `${fullName(member)} (${member.email})`;

                employeeSelect.appendChild(option);
            });
    }

    /* =========================================
       OPEN ADD MEMBER MODAL
    ========================================= */

    function openMemberModal() {
        const modal = $("memberModal");
        const form = $("memberForm");

        if (!modal || !form) {
            notify("Team assignment form is missing from admin-dashboard.html.");
            return;
        }

        form.reset();
        updateTeamDropdown();

        if (!teams.length) {
            notify("No teams found. Please create a team first.");
            return;
        }

        if (!members.some(member =>
            member.role === "employee" && member.is_active
        )) {
            notify("No active registered employees available.");
            return;
        }

        openModal(modal);
    }

    $("addMemberBtn")?.addEventListener("click", openMemberModal);

    /* =========================================
       CLOSE ADD MEMBER MODAL
    ========================================= */

    $("closeMemberModal")?.addEventListener("click", () => {
        closeModal($("memberModal"), $("memberForm"));
    });

    $("cancelMemberBtn")?.addEventListener("click", () => {
        closeModal($("memberModal"), $("memberForm"));
    });

    $("memberModal")?.addEventListener("click", event => {
        if (event.target === $("memberModal")) {
            closeModal($("memberModal"), $("memberForm"));
        }
    });

    /* =========================================
       ASSIGN EMPLOYEES TO TEAM
    ========================================= */

    $("memberForm")?.addEventListener("submit", async event => {
        event.preventDefault();

        const teamId = Number($("memberTeam").value);

        const selectedEmployeeIds = Array.from(
            $("memberEmployees").selectedOptions
        ).map(option => Number(option.value));

        if (!teamId) {
            notify("Please select a team.");
            return;
        }

        if (!selectedEmployeeIds.length) {
            notify("Please select at least one employee.");
            return;
        }

        const selectedTeam = teams.find(
            team => team.id === teamId
        );

        if (!selectedTeam) {
            notify("Selected team was not found.");
            return;
        }

        const existingMembers = Array.isArray(selectedTeam.members)
            ? selectedTeam.members.map(Number)
            : [];

        const updatedMembers = [
            ...new Set([
                ...existingMembers,
                ...selectedEmployeeIds
            ])
        ];

        try {
            await request(`/teams/${teamId}/`, {
                method: "PATCH",
                body: JSON.stringify({
                    members: updatedMembers
                })
            });

            notify("Team members assigned successfully.");

            closeModal($("memberModal"), $("memberForm"));

            await refreshAllData();

        } catch (error) {
            console.error("Team member assignment error:", error);

            notify(
                error.message ||
                "Unable to assign team members."
            );
        }
    });

    /* =========================================
       VIEW MEMBER DETAILS
    ========================================= */

    $("membersTableBody")?.addEventListener("click", event => {
        const button = event.target.closest(".view-member");
        if (!button) return;

        const member = getMemberById(button.dataset.id);
        if (!member) return;

        alert(
            "Member Details\n\n" +
            "Name: " + fullName(member) + "\n" +
            "Email: " + member.email + "\n" +
            "Role: " + member.role + "\n" +
            "Status: " + (member.is_active ? "Active" : "Inactive")
        );
    });

    $("memberSearch")?.addEventListener("input", renderMembers);
    $("memberRoleFilter")?.addEventListener("change", renderMembers);
    $("memberStatusFilter")?.addEventListener("change", renderMembers);

    /* =========================================
       REPORTS AND ANALYTICS
    ========================================= */

    function updateReports() {
        const total = tasks.length;

        const pending = tasks.filter(
            t => t.status === "pending"
        );

        const inProgress = tasks.filter(
            t => t.status === "in_progress"
        );

        const completed = tasks.filter(
            t => t.status === "completed"
        );

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const overdue = tasks.filter(task => {
            if (!task.deadline || task.status === "completed") {
                return false;
            }

            const date = new Date(task.deadline + "T00:00:00");
            return date < today;
        });

        const activeProjects = projects.filter(
            p => p.status === "in_progress"
        );

        const completionRate = total
            ? Math.round((completed.length / total) * 100)
            : 0;

        setText("reportTotalProjects", projects.length);
        setText("reportActiveProjects", activeProjects.length);
        setText("reportTaskCompletion", completionRate + "%");
        setText("reportOverdueTasks", overdue.length);

        setText("reportPendingTasks", pending.length);
        setText("reportInProgressTasks", inProgress.length);
        setText("reportCompletedTasks", completed.length);

        setText("chartPendingCount", pending.length);
        setText("chartProgressCount", inProgress.length);
        setText("chartCompletedCount", completed.length);

        const denominator = total || 1;

        if ($("chartPendingBar")) {
            $("chartPendingBar").style.width =
                pending.length / denominator * 100 + "%";
        }

        if ($("chartProgressBar")) {
            $("chartProgressBar").style.width =
                inProgress.length / denominator * 100 + "%";
        }

        if ($("chartCompletedBar")) {
            $("chartCompletedBar").style.width =
                completed.length / denominator * 100 + "%";
        }

        const table = $("reportsTableBody");
        if (!table) return;

        table.replaceChildren();

        projects.forEach(project => {
            const projectTasks = tasks.filter(
                task => task.project === project.id
            );

            const completedCount = projectTasks.filter(
                task => task.status === "completed"
            ).length;

            const progress = projectTasks.length
                ? Math.round(
                    completedCount / projectTasks.length * 100
                )
                : project.progress || 0;

            const row = document.createElement("tr");

            row.append(
                createCell(project.name),
                createCell(project.manager_name || "Not assigned"),
                createCell(projectTasks.length),
                createCell(completedCount),
                createCell(progress + "%")
            );

            const statusCell = document.createElement("td");
            const badge = document.createElement("span");

            badge.className =
                "status-badge " +
                getStatusClass(statusToUI(project.status));

            badge.textContent = statusToUI(project.status);

            statusCell.appendChild(badge);
            row.appendChild(statusCell);

            table.appendChild(row);
        });

        if ($("noReportsMessage")) {
            $("noReportsMessage").hidden = projects.length > 0;
        }
    }

    $("refreshReportsBtn")?.addEventListener("click", async () => {
        try {
            await refreshAllData();
            notify("Reports refreshed successfully.");
        } catch (error) {
            notify(error.message || "Unable to refresh reports.");
        }
    });

    /* =========================================
       SETTINGS
    ========================================= */

    function loadSettings() {
        let workspace = {};
        let notifications = {};

        try {
            workspace = JSON.parse(
                localStorage.getItem("worksphereWorkspaceSettings") || "{}"
            );

            notifications = JSON.parse(
                localStorage.getItem("worksphereNotificationSettings") || "{}"
            );

        } catch (error) {
            console.error("Unable to load preferences.", error);
        }

        if ($("workspaceName")) {
            $("workspaceName").value =
                workspace.name || "WorkSphere";
        }

        if ($("workspaceTimezone")) {
            $("workspaceTimezone").value =
                workspace.timezone || "Asia/Kolkata";
        }

        if ($("projectNotifications")) {
            $("projectNotifications").checked =
                notifications.project !== false;
        }

        if ($("taskNotifications")) {
            $("taskNotifications").checked =
                notifications.task !== false;
        }

        if ($("teamNotifications")) {
            $("teamNotifications").checked =
                notifications.team !== false;
        }
    }

    $("adminSettingsForm")?.addEventListener("submit", async event => {
        event.preventDefault();

        const fullNameValue = $("adminName").value.trim();
        const emailValue = $("adminEmail").value.trim();

        if (!fullNameValue || !emailValue) {
            notify("Please fill in all profile details.");
            return;
        }

        const nameParts = fullNameValue.split(/\s+/);

        const payload = {
            first_name: nameParts[0],
            last_name: nameParts.slice(1).join(" "),
            email: emailValue
        };

        try {
            const response = await request(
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

            updateUserDetails();
            notify("Profile updated successfully.");

        } catch (error) {
            console.error("Profile update error:", error);
            notify(error.message || "Unable to update profile.");
        }
    });

    $("workspaceSettingsForm")?.addEventListener("submit", event => {
        event.preventDefault();

        const workspace = {
            name: $("workspaceName").value.trim(),
            timezone: $("workspaceTimezone").value
        };

        localStorage.setItem(
            "worksphereWorkspaceSettings",
            JSON.stringify(workspace)
        );

        notify("Workspace preferences saved in this browser.");
    });

    $("notificationSettingsForm")?.addEventListener("submit", event => {
        event.preventDefault();

        const notifications = {
            project: $("projectNotifications").checked,
            task: $("taskNotifications").checked,
            team: $("teamNotifications").checked
        };

        localStorage.setItem(
            "worksphereNotificationSettings",
            JSON.stringify(notifications)
        );

        notify("Notification preferences saved in this browser.");
    });

    /* =========================================
       REFRESH ALL DATA
    ========================================= */

    async function refreshAllData() {
        const results = await Promise.all([
            request("/projects/"),
            request("/tasks/"),
            request("/accounts/users/"),
            request("/dashboard/stats/"),
            request("/teams/")
        ]);

        projects = isValidArray(results[0]);
        tasks = isValidArray(results[1]);
        members = isValidArray(results[2]);
        teams = isValidArray(results[4]);

        updateDashboardStats(results[3]);

        updateManagerOptions();
        updateAssigneeDropdown();
        updateTeamDropdown();

        renderProjects();
        renderTasks();
        renderMembers();
        updateReports();
    }

    /* =========================================
       INITIALIZE DASHBOARD
    ========================================= */

    loadSettings();

    const loaded = await loadInitialData();

    if (loaded) {
        updateManagerOptions();
        updateAssigneeDropdown();
        updateTeamDropdown();

        renderProjects();
        renderTasks();
        renderMembers();
        updateReports();
    }

});
