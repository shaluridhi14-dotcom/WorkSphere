
/* =================================
   ADMIN DASHBOARD NAVIGATION
================================= */

document.addEventListener("DOMContentLoaded", function () {

    const pageTitle = document.getElementById("pageTitle");
    const sections = document.querySelectorAll(".dashboard-section");
    const sidebarLinks = document.querySelectorAll(
        ".sidebar-nav .sidebar-link[data-section]"
    );

    if (!pageTitle || !document.getElementById("overview")) return;

    function showSection(sectionName) {

        const selectedSection = document.getElementById(sectionName);
        if (!selectedSection) return;

        sections.forEach(section => section.hidden = true);
        selectedSection.hidden = false;

        sidebarLinks.forEach(link => {
            link.classList.toggle("active", link.dataset.section === sectionName);
        });

        const titles = {
            overview: "Dashboard",
            projects: "Projects",
            tasks: "Tasks",
            team: "Team Members",
            reports: "Reports & Analytics",
            settings: "Settings"
        };

        pageTitle.textContent = titles[sectionName] || "Dashboard";

        history.replaceState(null, "", "#" + sectionName);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    sidebarLinks.forEach(link => {
        link.addEventListener("click", function (event) {
            event.preventDefault();
            showSection(link.dataset.section);
        });
    });

    document.querySelectorAll("[data-section]").forEach(element => {
        if (element.closest(".sidebar-nav")) return;

        element.addEventListener("click", function (event) {
            event.preventDefault();
            showSection(element.dataset.section);
        });
    });

    const initialSection = window.location.hash.replace("#", "");

    showSection(
        initialSection && document.getElementById(initialSection)
            ? initialSection
            : "overview"
    );

    const notificationBtn = document.getElementById("adminNotifications");

    if (notificationBtn) {
        notificationBtn.addEventListener("click", function () {
            showDashboardMessage("You are all caught up! No new notifications.");
        });
    }

});


/* =================================
   ADMIN PROJECT MANAGEMENT
================================= */

document.addEventListener("DOMContentLoaded", function () {

    const projectTable = document.getElementById("projectsTableBody");
    const projectModal = document.getElementById("projectModal");
    const projectForm = document.getElementById("projectForm");

    if (!projectTable || !projectModal || !projectForm) return;

    const createBtn = document.getElementById("createProjectBtn");
    const closeBtn = document.getElementById("closeProjectModal");
    const cancelBtn = document.getElementById("cancelProjectBtn");

    const searchInput = document.getElementById("projectSearch");
    const statusFilter = document.getElementById("projectStatusFilter");
    const priorityFilter = document.getElementById("projectPriorityFilter");
    const noProjectsMessage = document.getElementById("noProjectsMessage");

    const projectName = document.getElementById("projectName");
    const projectManager = document.getElementById("projectManager");
    const projectDeadline = document.getElementById("projectDeadline");
    const projectPriority = document.getElementById("projectPriority");
    const projectStatus = document.getElementById("projectStatus");
    const projectDescription = document.getElementById("projectDescription");
    const modalTitle = document.getElementById("projectModalTitle");

    let editingIndex = null;
    let projects = [];

    function convertToISO(dateText) {
        const date = new Date(dateText);
        if (isNaN(date.getTime())) return "";

        return [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");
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

    function getInitialProjects() {
        return Array.from(projectTable.querySelectorAll("tr")).map(row => {
            const cells = row.querySelectorAll("td");

            return {
                name: cells[0]?.textContent.trim() || "",
                manager: cells[1]?.textContent.trim() || "",
                priority: cells[2]?.textContent.trim() || "Medium",
                progress: parseInt(cells[3]?.querySelector("span")?.textContent) || 0,
                status: cells[4]?.textContent.trim() || "Planning",
                deadline: convertToISO(cells[5]?.textContent.trim() || ""),
                description: ""
            };
        });
    }

    function saveProjects() {
        localStorage.setItem("worksphereProjects", JSON.stringify(projects));
    }

    const savedProjects = localStorage.getItem("worksphereProjects");

    try {
        projects = savedProjects ? JSON.parse(savedProjects) : getInitialProjects();
        if (!Array.isArray(projects)) projects = getInitialProjects();
    } catch (error) {
        projects = getInitialProjects();
    }

    saveProjects();

    function getStatusClass(status) {
        return {
            "In Progress": "active",
            "Completed": "completed",
            "Planning": "pending",
            "On Hold": "pending"
        }[status] || "pending";
    }

    function renderProjects() {

        projectTable.replaceChildren();

        const searchValue = searchInput.value.toLowerCase();

        const filteredProjects = projects
            .map((project, index) => ({ ...project, originalIndex: index }))
            .filter(project => {
                return (
                    (project.name.toLowerCase().includes(searchValue) ||
                     project.manager.toLowerCase().includes(searchValue)) &&
                    (!statusFilter.value || project.status === statusFilter.value) &&
                    (!priorityFilter.value || project.priority === priorityFilter.value)
                );
            });

        filteredProjects.forEach(project => {

            const row = document.createElement("tr");

            const nameCell = document.createElement("td");
            const strong = document.createElement("strong");
            strong.textContent = project.name;
            nameCell.appendChild(strong);

            const managerCell = document.createElement("td");
            managerCell.textContent = project.manager;

            const priorityCell = document.createElement("td");
            const priorityBadge = document.createElement("span");
            priorityBadge.className = "status-badge " + project.priority.toLowerCase();
            priorityBadge.textContent = project.priority;
            priorityCell.appendChild(priorityBadge);

            const progressCell = document.createElement("td");
            const wrapper = document.createElement("div");
            wrapper.className = "project-progress";

            const track = document.createElement("div");
            track.className = "progress-track";

            const fill = document.createElement("div");
            fill.className = "progress-fill";
            fill.style.width = project.progress + "%";

            track.appendChild(fill);

            const progressText = document.createElement("span");
            progressText.textContent = project.progress + "%";

            wrapper.append(track, progressText);
            progressCell.appendChild(wrapper);

            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");
            statusBadge.className = "status-badge " + getStatusClass(project.status);
            statusBadge.textContent = project.status;
            statusCell.appendChild(statusBadge);

            const deadlineCell = document.createElement("td");
            deadlineCell.textContent = formatDate(project.deadline);

            const actionCell = document.createElement("td");

            [
                ["View", "view-project"],
                ["Edit", "edit-project"],
                ["Delete", "delete-project"]
            ].forEach(([label, className]) => {
                const button = document.createElement("button");
                button.type = "button";
                button.className = "table-action " + className;
                button.textContent = label;
                button.dataset.index = project.originalIndex;
                actionCell.appendChild(button);
            });

            row.append(
                nameCell, managerCell, priorityCell,
                progressCell, statusCell, deadlineCell, actionCell
            );

            projectTable.appendChild(row);
        });

        noProjectsMessage.hidden = filteredProjects.length !== 0;
    }

    function openProjectModal() {
        projectModal.hidden = false;
        projectModal.classList.add("active");
    }

    function closeProjectForm() {
        projectModal.classList.remove("active");
        projectModal.hidden = true;
        projectForm.reset();
        editingIndex = null;
        modalTitle.textContent = "Create New Project";
    }

    createBtn?.addEventListener("click", function () {
        editingIndex = null;
        projectForm.reset();
        modalTitle.textContent = "Create New Project";
        openProjectModal();
    });

    closeBtn?.addEventListener("click", closeProjectForm);
    cancelBtn?.addEventListener("click", closeProjectForm);

    projectModal.addEventListener("click", event => {
        if (event.target === projectModal) closeProjectForm();
    });

    projectForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const projectData = {
            name: projectName.value.trim(),
            manager: projectManager.value.trim(),
            deadline: projectDeadline.value,
            priority: projectPriority.value,
            status: projectStatus.value,
            description: projectDescription.value.trim(),
            progress: projectStatus.value === "Completed"
                ? 100
                : (editingIndex !== null ? projects[editingIndex].progress : 0)
        };

        if (editingIndex !== null) {
            projects[editingIndex] = projectData;
            showDashboardMessage("Project updated successfully.");
        } else {
            projects.push(projectData);
            showDashboardMessage("New project created successfully.");
        }

        saveProjects();
        renderProjects();
        closeProjectForm();
    });

    projectTable.addEventListener("click", function (event) {
        const button = event.target.closest("button");
        if (!button) return;

        const index = Number(button.dataset.index);
        const project = projects[index];

        if (!project) return;

        if (button.classList.contains("view-project")) {
            alert(
                "Project Details\n\n" +
                "Name: " + project.name + "\n" +
                "Manager: " + project.manager + "\n" +
                "Priority: " + project.priority + "\n" +
                "Status: " + project.status + "\n" +
                "Progress: " + project.progress + "%\n" +
                "Deadline: " + formatDate(project.deadline) + "\n" +
                "Description: " + (project.description || "No description available.")
            );
        }

        if (button.classList.contains("edit-project")) {
            editingIndex = index;

            projectName.value = project.name;
            projectManager.value = project.manager;
            projectDeadline.value = project.deadline;
            projectPriority.value = project.priority;
            projectStatus.value = project.status;
            projectDescription.value = project.description || "";

            modalTitle.textContent = "Edit Project";
            openProjectModal();
        }

        if (button.classList.contains("delete-project")) {
            if (confirm(`Are you sure you want to delete "${project.name}"?`)) {
                projects.splice(index, 1);
                saveProjects();
                renderProjects();
                showDashboardMessage("Project deleted successfully.");
            }
        }
    });

    searchInput.addEventListener("input", renderProjects);
    statusFilter.addEventListener("change", renderProjects);
    priorityFilter.addEventListener("change", renderProjects);

    renderProjects();

});


/* =================================
   ADMIN TASK MANAGEMENT + KANBAN
================================= */

document.addEventListener("DOMContentLoaded", function () {

    const table = document.getElementById("tasksTableBody");
    const modal = document.getElementById("taskModal");
    const form = document.getElementById("taskForm");

    if (!table || !modal || !form) return;

    const createBtn = document.getElementById("createTaskBtn");
    const closeBtn = document.getElementById("closeTaskModal");
    const cancelBtn = document.getElementById("cancelTaskBtn");

    const nameInput = document.getElementById("taskName");
    const descriptionInput = document.getElementById("taskDescription");
    const projectInput = document.getElementById("taskProject");
    const assigneeInput = document.getElementById("taskAssignee");
    const dueDateInput = document.getElementById("taskDueDate");
    const priorityInput = document.getElementById("taskPriority");
    const statusInput = document.getElementById("taskStatus");

    const searchInput = document.getElementById("taskSearch");
    const projectFilter = document.getElementById("taskProjectFilter");
    const statusFilter = document.getElementById("taskStatusFilter");
    const priorityFilter = document.getElementById("taskPriorityFilter");

    const modalTitle = document.getElementById("taskModalTitle");
    const noTasksMessage = document.getElementById("noTasksMessage");

    // Kanban elements
    const kanbanTodo = document.getElementById("kanbanTodo");
    const kanbanProgress = document.getElementById("kanbanProgress");
    const kanbanDone = document.getElementById("kanbanDone");

    const kanbanTodoCount = document.getElementById("kanbanTodoCount");
    const kanbanProgressCount = document.getElementById("kanbanProgressCount");
    const kanbanDoneCount = document.getElementById("kanbanDoneCount");

    let editingIndex = null;

    const defaultTasks = [
        {
            name: "Design Homepage",
            description: "Create the homepage design.",
            project: "Website Redesign",
            assignee: "John Smith",
            priority: "High",
            status: "In Progress",
            dueDate: "2026-12-27"
        },
        {
            name: "API Integration",
            description: "Integrate the required APIs.",
            project: "Mobile Application",
            assignee: "Sarah Wilson",
            priority: "Medium",
            status: "Pending",
            dueDate: "2027-01-05"
        },
        {
            name: "Database Setup",
            description: "Configure the project database.",
            project: "CRM Development",
            assignee: "Michael Brown",
            priority: "High",
            status: "Completed",
            dueDate: "2026-12-20"
        }
    ];

    let tasks = [];

    try {
        const savedTasks = localStorage.getItem("worksphereTasks");
        tasks = savedTasks ? JSON.parse(savedTasks) : defaultTasks;
        if (!Array.isArray(tasks)) tasks = defaultTasks;
    } catch (error) {
        tasks = defaultTasks;
    }

    function saveTasks() {
        localStorage.setItem("worksphereTasks", JSON.stringify(tasks));
    }

    function formatDate(date) {
        if (!date) return "-";

        const parsedDate = new Date(date + "T00:00:00");

        if (isNaN(parsedDate.getTime())) return "-";

        return parsedDate.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function updateStats() {

        document.getElementById("totalTasksCount").textContent = tasks.length;

        document.getElementById("inProgressTasksCount").textContent =
            tasks.filter(task => task.status === "In Progress").length;

        document.getElementById("completedTasksCount").textContent =
            tasks.filter(task => task.status === "Completed").length;

        document.getElementById("pendingTasksCount").textContent =
            tasks.filter(task => task.status === "Pending").length;
    }

    function createCell(value) {
        const cell = document.createElement("td");
        cell.textContent = value;
        return cell;
    }


    /* =================================
       KANBAN BOARD RENDERING
    ================================= */

    function renderKanban() {

        if (!kanbanTodo || !kanbanProgress || !kanbanDone) return;

        kanbanTodo.replaceChildren();
        kanbanProgress.replaceChildren();
        kanbanDone.replaceChildren();

        const columns = {
            "Pending": kanbanTodo,
            "In Progress": kanbanProgress,
            "Completed": kanbanDone
        };

        const counts = {
            "Pending": 0,
            "In Progress": 0,
            "Completed": 0
        };

        tasks.forEach((task, index) => {

            const column = columns[task.status];

            // On Hold tasks are excluded from Kanban
            if (!column) return;

            counts[task.status]++;

            const card = document.createElement("div");
            card.className = "kanban-card";
            card.draggable = true;
            card.dataset.taskIndex = index;

            const title = document.createElement("h5");
            title.textContent = task.name || "Untitled Task";

            const description = document.createElement("p");
            description.className = "kanban-card-description";
            description.textContent =
                task.description || "No description available.";

            const project = document.createElement("p");
            project.className = "kanban-card-project";
            project.textContent = "Project: " + (task.project || "-");

            const meta = document.createElement("div");
            meta.className = "kanban-card-meta";

            const assignee = document.createElement("span");
            assignee.className = "kanban-card-assignee";
            assignee.textContent = task.assignee || "Unassigned";

            const priority = document.createElement("span");
            priority.className =
                "kanban-card-priority " +
                (task.priority || "medium").toLowerCase();

            priority.textContent = task.priority || "Medium";

            const dueDate = document.createElement("span");
            dueDate.className = "kanban-card-date";
            dueDate.textContent = "Due: " + formatDate(task.dueDate);

            meta.append(assignee, priority);

            card.append(title, description, project, meta, dueDate);

            column.appendChild(card);
        });

        // Update counts
        kanbanTodoCount.textContent = counts["Pending"];
        kanbanProgressCount.textContent = counts["In Progress"];
        kanbanDoneCount.textContent = counts["Completed"];

        // Empty column messages
        Object.values(columns).forEach(column => {

            if (column.children.length === 0) {

                const emptyMessage = document.createElement("div");

                emptyMessage.className = "kanban-empty";
                emptyMessage.textContent = "No tasks here";

                column.appendChild(emptyMessage);
            }
        });
    }


    /* =================================
       KANBAN DRAG AND DROP
    ================================= */

    document.querySelectorAll(".kanban-cards").forEach(column => {

        column.addEventListener("dragstart", function (event) {

            const card = event.target.closest(".kanban-card");

            if (!card) return;

            card.classList.add("dragging");

            event.dataTransfer.setData(
                "text/plain",
                card.dataset.taskIndex
            );

            event.dataTransfer.effectAllowed = "move";
        });

        column.addEventListener("dragend", function (event) {

            const card = event.target.closest(".kanban-card");

            if (card) {
                card.classList.remove("dragging");
            }

            column.classList.remove("drag-over");
        });

        column.addEventListener("dragover", function (event) {

            event.preventDefault();

            column.classList.add("drag-over");

            event.dataTransfer.dropEffect = "move";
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
                !tasks[taskIndex] ||
                !["Pending", "In Progress", "Completed"].includes(newStatus)
            ) {
                return;
            }

            if (tasks[taskIndex].status === newStatus) return;

            tasks[taskIndex].status = newStatus;

            saveTasks();
            renderTasks();

            showDashboardMessage(
                "Task moved to " + newStatus + " successfully!"
            );
        });

    });


    /* =================================
       TASK TABLE RENDERING
    ================================= */

    function renderTasks() {

        table.replaceChildren();

        const search = searchInput.value.toLowerCase().trim();

        const filteredTasks = tasks
            .map((task, index) => ({ ...task, originalIndex: index }))
            .filter(task =>
                (task.name.toLowerCase().includes(search) ||
                 task.assignee.toLowerCase().includes(search)) &&
                (!projectFilter.value || task.project === projectFilter.value) &&
                (!statusFilter.value || task.status === statusFilter.value) &&
                (!priorityFilter.value || task.priority === priorityFilter.value)
            );

        filteredTasks.forEach(task => {

            const row = document.createElement("tr");

            const nameCell = document.createElement("td");
            const strong = document.createElement("strong");
            strong.textContent = task.name;
            nameCell.appendChild(strong);

            const priorityCell = document.createElement("td");
            const priorityBadge = document.createElement("span");
            priorityBadge.className = "status-badge " + task.priority.toLowerCase();
            priorityBadge.textContent = task.priority;
            priorityCell.appendChild(priorityBadge);

            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");

            statusBadge.className = "status-badge " + (
                task.status === "In Progress" ? "active" :
                task.status === "Completed" ? "completed" : "pending"
            );

            statusBadge.textContent = task.status;
            statusCell.appendChild(statusBadge);

            const actionCell = document.createElement("td");

            [
                ["View", "view-task"],
                ["Edit", "edit-task"],
                ["Delete", "delete-task"]
            ].forEach(([label, className]) => {

                const button = document.createElement("button");

                button.type = "button";
                button.className = "table-action " + className;
                button.textContent = label;
                button.dataset.index = task.originalIndex;

                actionCell.appendChild(button);
            });

            row.append(
                nameCell,
                createCell(task.project),
                createCell(task.assignee),
                priorityCell,
                statusCell,
                createCell(formatDate(task.dueDate)),
                actionCell
            );

            table.appendChild(row);
        });

        noTasksMessage.hidden = filteredTasks.length !== 0;

        updateStats();
        renderKanban();
    }


    /* =================================
       TASK MODAL
    ================================= */

    function openModal() {
        modal.hidden = false;
        modal.classList.add("active");
    }

    function closeModal() {
        modal.classList.remove("active");
        modal.hidden = true;
        form.reset();
        editingIndex = null;
        modalTitle.textContent = "Create New Task";
    }

    createBtn.addEventListener("click", function () {

        form.reset();

        editingIndex = null;
        modalTitle.textContent = "Create New Task";

        openModal();
    });

    closeBtn.addEventListener("click", closeModal);
    cancelBtn.addEventListener("click", closeModal);

    modal.addEventListener("click", event => {

        if (event.target === modal) {
            closeModal();
        }
    });


    /* =================================
       CREATE / UPDATE TASK
    ================================= */

    form.addEventListener("submit", function (event) {

        event.preventDefault();

        const taskData = {
            name: nameInput.value.trim(),
            description: descriptionInput.value.trim(),
            project: projectInput.value,
            assignee: assigneeInput.value,
            priority: priorityInput.value,
            status: statusInput.value,
            dueDate: dueDateInput.value
        };

        if (editingIndex !== null) {

            tasks[editingIndex] = taskData;

            showDashboardMessage("Task updated successfully!");

        } else {

            tasks.push(taskData);

            showDashboardMessage("New task created successfully!");
        }

        saveTasks();
        renderTasks();
        closeModal();
    });


    /* =================================
       TASK TABLE ACTIONS
    ================================= */

    table.addEventListener("click", function (event) {

        const button = event.target.closest("button");

        if (!button) return;

        const index = Number(button.dataset.index);
        const task = tasks[index];

        if (!task) return;

        if (button.classList.contains("view-task")) {

            alert(
                "Task: " + task.name +
                "\nDescription: " + (task.description || "No description") +
                "\nProject: " + task.project +
                "\nAssigned To: " + task.assignee +
                "\nPriority: " + task.priority +
                "\nStatus: " + task.status +
                "\nDue Date: " + formatDate(task.dueDate)
            );
        }

        if (button.classList.contains("edit-task")) {

            editingIndex = index;

            nameInput.value = task.name;
            descriptionInput.value = task.description || "";
            projectInput.value = task.project;
            assigneeInput.value = task.assignee;
            priorityInput.value = task.priority;
            statusInput.value = task.status;
            dueDateInput.value = task.dueDate;

            modalTitle.textContent = "Edit Task";

            openModal();
        }

        if (button.classList.contains("delete-task")) {

            if (confirm("Are you sure you want to delete this task?")) {

                tasks.splice(index, 1);

                saveTasks();
                renderTasks();

                showDashboardMessage("Task deleted successfully!");
            }
        }
    });


    /* =================================
       TASK FILTERS
    ================================= */

    searchInput.addEventListener("input", renderTasks);
    projectFilter.addEventListener("change", renderTasks);
    statusFilter.addEventListener("change", renderTasks);
    priorityFilter.addEventListener("change", renderTasks);

    saveTasks();
    renderTasks();

});


/* =================================
   ADMIN TEAM MANAGEMENT
================================= */

document.addEventListener("DOMContentLoaded", function () {

    const table = document.getElementById("membersTableBody");
    const modal = document.getElementById("memberModal");
    const form = document.getElementById("memberForm");

    if (!table || !modal || !form) return;

    const addBtn = document.getElementById("addMemberBtn");
    const closeBtn = document.getElementById("closeMemberModal");
    const cancelBtn = document.getElementById("cancelMemberBtn");

    const nameInput = document.getElementById("memberName");
    const emailInput = document.getElementById("memberEmail");
    const roleInput = document.getElementById("memberRole");
    const statusInput = document.getElementById("memberStatus");
    const projectsInput = document.getElementById("memberProjects");

    const searchInput = document.getElementById("memberSearch");
    const roleFilter = document.getElementById("memberRoleFilter");
    const statusFilter = document.getElementById("memberStatusFilter");

    const modalTitle = document.getElementById("memberModalTitle");
    const noMembersMessage = document.getElementById("noMembersMessage");

    const defaultMembers = [
        {
            name: "John Smith",
            email: "john@example.com",
            role: "Manager",
            projects: 3,
            status: "Active"
        },
        {
            name: "Sarah Wilson",
            email: "sarah@example.com",
            role: "Manager",
            projects: 2,
            status: "Active"
        },
        {
            name: "Michael Brown",
            email: "michael@example.com",
            role: "Employee",
            projects: 2,
            status: "Active"
        }
    ];

    let members = [];
    let editingIndex = null;

    try {
        const saved = localStorage.getItem("worksphereMembers");
        members = saved ? JSON.parse(saved) : defaultMembers;

        if (!Array.isArray(members)) members = defaultMembers;
    } catch (error) {
        members = defaultMembers;
    }

    function saveMembers() {
        localStorage.setItem("worksphereMembers", JSON.stringify(members));
    }

    function createCell(value) {
        const cell = document.createElement("td");
        cell.textContent = value;
        return cell;
    }

    function updateMemberStats() {

        document.getElementById("totalMembersCount").textContent = members.length;

        document.getElementById("totalManagersCount").textContent =
            members.filter(member => member.role === "Manager").length;

        document.getElementById("totalEmployeesCount").textContent =
            members.filter(member => member.role === "Employee").length;

        document.getElementById("activeMembersCount").textContent =
            members.filter(member => member.status === "Active").length;
    }

    function renderMembers() {

        table.replaceChildren();

        const search = searchInput.value.toLowerCase().trim();

        const filtered = members
            .map((member, index) => ({ ...member, originalIndex: index }))
            .filter(member =>
                (member.name.toLowerCase().includes(search) ||
                 member.email.toLowerCase().includes(search)) &&
                (!roleFilter.value || member.role === roleFilter.value) &&
                (!statusFilter.value || member.status === statusFilter.value)
            );

        filtered.forEach(member => {

            const row = document.createElement("tr");

            const nameCell = document.createElement("td");
            const strong = document.createElement("strong");
            strong.textContent = member.name;
            nameCell.appendChild(strong);

            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");

            statusBadge.className = "status-badge " +
                (member.status === "Active" ? "active" : "pending");

            statusBadge.textContent = member.status;
            statusCell.appendChild(statusBadge);

            const actionCell = document.createElement("td");

            [
                ["View", "view-member"],
                ["Edit", "edit-member"],
                ["Delete", "delete-member"]
            ].forEach(([label, className]) => {

                const button = document.createElement("button");

                button.type = "button";
                button.className = "table-action " + className;
                button.textContent = label;
                button.dataset.index = member.originalIndex;

                actionCell.appendChild(button);
            });

            row.append(
                nameCell,
                createCell(member.email),
                createCell(member.role),
                createCell(member.projects),
                statusCell,
                actionCell
            );

            table.appendChild(row);
        });

        noMembersMessage.hidden = filtered.length !== 0;

        updateMemberStats();
    }

    function openModal() {
        modal.hidden = false;
        modal.classList.add("active");
    }

    function closeModal() {
        modal.classList.remove("active");
        modal.hidden = true;
        form.reset();
        editingIndex = null;
        modalTitle.textContent = "Add Team Member";
    }

    addBtn.addEventListener("click", function () {

        editingIndex = null;
        form.reset();
        projectsInput.value = 0;

        modalTitle.textContent = "Add Team Member";

        openModal();
    });

    closeBtn.addEventListener("click", closeModal);
    cancelBtn.addEventListener("click", closeModal);

    modal.addEventListener("click", function (event) {

        if (event.target === modal) {
            closeModal();
        }
    });

    form.addEventListener("submit", function (event) {

        event.preventDefault();

        const memberData = {
            name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            role: roleInput.value,
            status: statusInput.value,
            projects: Number(projectsInput.value)
        };

        const duplicateEmail = members.some((member, index) =>
            member.email.toLowerCase() === memberData.email.toLowerCase() &&
            index !== editingIndex
        );

        if (duplicateEmail) {
            showDashboardMessage("This email address is already registered.");
            return;
        }

        if (editingIndex !== null) {

            members[editingIndex] = memberData;

            showDashboardMessage("Team member updated successfully.");

        } else {

            members.push(memberData);

            showDashboardMessage("New team member added successfully.");
        }

        saveMembers();
        renderMembers();
        closeModal();
    });

    table.addEventListener("click", function (event) {

        const button = event.target.closest("button");

        if (!button) return;

        const index = Number(button.dataset.index);
        const member = members[index];

        if (!member) return;

        if (button.classList.contains("view-member")) {

            alert(
                "Member Details\n\n" +
                "Name: " + member.name +
                "\nEmail: " + member.email +
                "\nRole: " + member.role +
                "\nAssigned Projects: " + member.projects +
                "\nStatus: " + member.status
            );
        }

        if (button.classList.contains("edit-member")) {

            editingIndex = index;

            nameInput.value = member.name;
            emailInput.value = member.email;
            roleInput.value = member.role;
            statusInput.value = member.status;
            projectsInput.value = member.projects;

            modalTitle.textContent = "Edit Team Member";

            openModal();
        }

        if (button.classList.contains("delete-member")) {

            if (confirm("Delete " + member.name + " from the team?")) {

                members.splice(index, 1);

                saveMembers();
                renderMembers();

                showDashboardMessage("Team member deleted successfully.");
            }
        }
    });

    searchInput.addEventListener("input", renderMembers);
    roleFilter.addEventListener("change", renderMembers);
    statusFilter.addEventListener("change", renderMembers);

    saveMembers();
    renderMembers();

});


/* =================================
   ADMIN REPORTS & ANALYTICS
================================= */

document.addEventListener("DOMContentLoaded", function () {

    const reportsTableBody = document.getElementById("reportsTableBody");
    const noReportsMessage = document.getElementById("noReportsMessage");
    const refreshReportsBtn = document.getElementById("refreshReportsBtn");

    if (!reportsTableBody) return;

    function getReportData(key) {

        try {
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch (error) {
            return [];
        }
    }

    function updateReports() {

        const projects = getReportData("worksphereProjects");
        const tasks = getReportData("worksphereTasks");

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const completedTasks = tasks.filter(
            task => task.status === "Completed"
        );

        const pendingTasks = tasks.filter(
            task => task.status === "Pending"
        );

        const inProgressTasks = tasks.filter(
            task => task.status === "In Progress"
        );

        const overdueTasks = tasks.filter(task => {

            if (!task.dueDate || task.status === "Completed") {
                return false;
            }

            const dueDate = new Date(task.dueDate);
            dueDate.setHours(0, 0, 0, 0);

            return !isNaN(dueDate) && dueDate < today;
        });

        const activeProjects = projects.filter(
            project => project.status === "In Progress"
        );

        const completionRate = tasks.length
            ? Math.round((completedTasks.length / tasks.length) * 100)
            : 0;

        document.getElementById("reportTotalProjects").textContent =
            projects.length;

        document.getElementById("reportActiveProjects").textContent =
            activeProjects.length;

        document.getElementById("reportTaskCompletion").textContent =
            completionRate + "%";

        document.getElementById("reportOverdueTasks").textContent =
            overdueTasks.length;

        document.getElementById("reportPendingTasks").textContent =
            pendingTasks.length;

        document.getElementById("reportInProgressTasks").textContent =
            inProgressTasks.length;

        document.getElementById("reportCompletedTasks").textContent =
            completedTasks.length;

        // Chart counts
        document.getElementById("chartPendingCount").textContent =
            pendingTasks.length;

        document.getElementById("chartProgressCount").textContent =
            inProgressTasks.length;

        document.getElementById("chartCompletedCount").textContent =
            completedTasks.length;

        // Chart percentages
        const totalChartTasks = tasks.length || 1;

        document.getElementById("chartPendingBar").style.width =
            (pendingTasks.length / totalChartTasks) * 100 + "%";

        document.getElementById("chartProgressBar").style.width =
            (inProgressTasks.length / totalChartTasks) * 100 + "%";

        document.getElementById("chartCompletedBar").style.width =
            (completedTasks.length / totalChartTasks) * 100 + "%";

        // Project performance table
        reportsTableBody.replaceChildren();

        if (projects.length === 0) {
            noReportsMessage.hidden = false;
            return;
        }

        noReportsMessage.hidden = true;

        projects.forEach(project => {

            const projectTasks = tasks.filter(
                task => task.project === project.name
            );

            const projectCompletedTasks = projectTasks.filter(
                task => task.status === "Completed"
            ).length;

            const progress = projectTasks.length
                ? Math.round(
                    (projectCompletedTasks / projectTasks.length) * 100
                )
                : (project.status === "Completed" ? 100 : 0);

            const row = document.createElement("tr");

            const values = [
                project.name,
                project.manager || "Not Assigned",
                projectTasks.length,
                projectCompletedTasks
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const progressCell = document.createElement("td");

            const progressWrapper = document.createElement("div");
            progressWrapper.className = "report-progress";

            const progressTrack = document.createElement("div");
            progressTrack.className = "report-progress-bar";

            const progressFill = document.createElement("div");
            progressFill.className = "report-progress-fill";
            progressFill.style.width = progress + "%";

            progressTrack.appendChild(progressFill);

            const progressText = document.createElement("span");
            progressText.textContent = progress + "%";

            progressWrapper.append(progressTrack, progressText);
            progressCell.appendChild(progressWrapper);

            const statusCell = document.createElement("td");

            const statusBadge = document.createElement("span");
            statusBadge.className = "status-badge";
            statusBadge.textContent = project.status || "Pending";

            statusCell.appendChild(statusBadge);

            row.append(progressCell, statusCell);

            reportsTableBody.appendChild(row);
        });
    }

    if (refreshReportsBtn) {

        refreshReportsBtn.addEventListener("click", function () {

            updateReports();

            if (typeof showDashboardMessage === "function") {
                showDashboardMessage("Reports refreshed successfully!");
            }
        });
    }

    updateReports();

});


/* =================================
   ADMIN SETTINGS MANAGEMENT
================================= */

document.addEventListener("DOMContentLoaded", function () {

    const profileForm = document.getElementById("adminSettingsForm");
    const workspaceForm = document.getElementById("workspaceSettingsForm");
    const notificationForm = document.getElementById("notificationSettingsForm");

    if (!profileForm) return;

    function loadSettings() {

        let profile = {};
        let workspace = {};
        let notifications = {};

        try {
            profile = JSON.parse(
                localStorage.getItem("worksphereAdminSettings") || "{}"
            );

            workspace = JSON.parse(
                localStorage.getItem("worksphereWorkspaceSettings") || "{}"
            );

            notifications = JSON.parse(
                localStorage.getItem("worksphereNotificationSettings") || "{}"
            );

        } catch (error) {
            console.error("Unable to load admin settings.", error);
        }

        document.getElementById("adminName").value =
            profile.name || "";

        document.getElementById("adminEmail").value =
            profile.email || "";

        document.getElementById("workspaceName").value =
            workspace.name || "WorkSphere";

        document.getElementById("workspaceTimezone").value =
            workspace.timezone || "Asia/Kolkata";

        document.getElementById("projectNotifications").checked =
            notifications.project !== false;

        document.getElementById("taskNotifications").checked =
            notifications.task !== false;

        document.getElementById("teamNotifications").checked =
            notifications.team !== false;
    }

    // Save profile
    profileForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const profile = {
            name: document.getElementById("adminName").value.trim(),
            email: document.getElementById("adminEmail").value.trim()
        };

        localStorage.setItem(
            "worksphereAdminSettings",
            JSON.stringify(profile)
        );

        showDashboardMessage("Profile settings saved successfully!");
    });

    // Save workspace preferences
    workspaceForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const workspace = {
            name: document.getElementById("workspaceName").value.trim(),
            timezone: document.getElementById("workspaceTimezone").value
        };

        localStorage.setItem(
            "worksphereWorkspaceSettings",
            JSON.stringify(workspace)
        );

        showDashboardMessage("Workspace preferences saved!");
    });

    // Save notification preferences
    notificationForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const notifications = {
            project: document.getElementById("projectNotifications").checked,
            task: document.getElementById("taskNotifications").checked,
            team: document.getElementById("teamNotifications").checked
        };

        localStorage.setItem(
            "worksphereNotificationSettings",
            JSON.stringify(notifications)
        );

        showDashboardMessage("Notification preferences saved!");
    });

    loadSettings();

});
