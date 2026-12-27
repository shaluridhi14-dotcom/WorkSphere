
/* =================================
   LANDING PAGE NAVIGATION
================================= */

document.addEventListener("DOMContentLoaded", function () {

    const menuToggle = document.getElementById("menuToggle");
    const primaryNav = document.getElementById("primaryNav");
    const navActions = document.querySelector(".nav-actions");

    if (!menuToggle || !primaryNav || !navActions) return;

    function closeMenu() {
        primaryNav.classList.remove("is-open");
        navActions.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");
    }

    menuToggle.addEventListener("click", function () {
        const isOpen = menuToggle.getAttribute("aria-expanded") === "true";

        if (isOpen) {
            closeMenu();
        } else {
            primaryNav.classList.add("is-open");
            navActions.classList.add("is-open");
            menuToggle.setAttribute("aria-expanded", "true");
            menuToggle.setAttribute("aria-label", "Close navigation");
        }
    });

    primaryNav.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", closeMenu);
    });

    window.addEventListener("resize", function () {
        if (window.innerWidth > 760) closeMenu();
    });

});



/* =================================
   LOGIN
================================= */

document.addEventListener("DOMContentLoaded", function () {

    const togglePassword = document.getElementById("togglePassword");
    const passwordInput = document.getElementById("password");

    // Show / Hide Password
    if (togglePassword && passwordInput) {

        togglePassword.addEventListener("click", function () {

            const isPassword = passwordInput.type === "password";

            passwordInput.type = isPassword ? "text" : "password";

            togglePassword.textContent = isPassword ? "Hide" : "Show";

            togglePassword.setAttribute(
                "aria-label",
                isPassword ? "Hide password" : "Show password"
            );

        });

    }


    // Login Form
    const loginForm = document.getElementById("loginForm");
    const loginMessage = document.getElementById("loginMessage");

    if (loginForm && loginMessage) {

        loginForm.addEventListener("submit", function (event) {

            event.preventDefault();

            const email = document.getElementById("email").value.trim();

            const password = passwordInput.value;

            const role = document.getElementById("loginRole").value;

            const rememberMe = document.getElementById("rememberMe").checked;


            // Validate Fields
            if (!email || !password || !role) {

                loginMessage.textContent = "Please fill in all fields.";

                loginMessage.style.color = "#dc3545";

                loginMessage.classList.add("show");

                return;

            }


            // Dashboard Mapping
            const dashboards = {

                admin: "admin-dashboard.html",

                manager: "manager-dashboard.html",

                employee: "employee-dashboard.html"

            };


            // Validate Role
            if (!dashboards[role]) {

                loginMessage.textContent = "Please select a valid role.";

                loginMessage.style.color = "#dc3545";

                loginMessage.classList.add("show");

                return;

            }


            // Store Demo User Information
            const currentUser = {

                email: email,

                role: role

            };

            localStorage.setItem(
                "worksphereCurrentUser",
                JSON.stringify(currentUser)
            );


            // Remember Me
            if (rememberMe) {

                localStorage.setItem("worksphereRememberedEmail", email);

            } else {

                localStorage.removeItem("worksphereRememberedEmail");

            }


            // Success Message
            loginMessage.textContent = "Login Successful. Redirecting...";

            loginMessage.style.color = "#09bf39";

            loginMessage.classList.add("show");


            // Redirect According to Role
            setTimeout(function () {

                window.location.href = dashboards[role];

            }, 700);

        });

    }


    // Single Sign-On Navigation
    const ssoButton = document.getElementById("ssoButton");

    if (ssoButton) {

        ssoButton.addEventListener("click", function () {

            window.location.href = "sso.html";

        });

    }


    // Remembered Email
    const rememberedEmail = localStorage.getItem(
        "worksphereRememberedEmail"
    );

    const emailField = document.getElementById("email");

    const rememberCheckbox = document.getElementById("rememberMe");

    if (rememberedEmail && emailField && rememberCheckbox) {

        emailField.value = rememberedEmail;

        rememberCheckbox.checked = true;

    }

});


/* =================================
   REGISTER + PASSWORD VALIDATION
================================= */

document.addEventListener("DOMContentLoaded", function () {

    const passwordToggles = document.querySelectorAll("[data-toggle]");

    passwordToggles.forEach(button => {
        button.addEventListener("click", function () {
            const inputId = button.getAttribute("data-toggle");
            const field = document.getElementById(inputId);

            if (!field) return;

            const isPassword = field.type === "password";
            field.type = isPassword ? "text" : "password";
            button.textContent = isPassword ? "Hide" : "Show";
        });
    });

    const registerForm = document.getElementById("registerForm");
    const registerMessage = document.getElementById("registerMessage");

    const password = document.getElementById("registerPassword");
    const confirmPassword = document.getElementById("confirmPassword");

    if (!registerForm || !registerMessage || !password || !confirmPassword) return;

    const strengthBar = document.getElementById("strengthBar");
    const strengthText = document.getElementById("strengthText");
    const matchMessage = document.getElementById("matchMessage");

    const rules = {
        length: document.getElementById("lengthRule"),
        upper: document.getElementById("upperRule"),
        lower: document.getElementById("lowerRule"),
        number: document.getElementById("numberRule"),
        special: document.getElementById("specialRule")
    };

    const labels = {
        length: "At least 8 characters",
        upper: "One uppercase letter",
        lower: "One lowercase letter",
        number: "One number",
        special: "One special character"
    };

    function showRegisterMessage(message, color) {
        registerMessage.textContent = message;
        registerMessage.style.color = color;
        registerMessage.classList.add("show");
    }

    function checkPassword() {

        const value = password.value;

        const checks = {
            length: value.length >= 8,
            upper: /[A-Z]/.test(value),
            lower: /[a-z]/.test(value),
            number: /[0-9]/.test(value),
            special: /[^A-Za-z0-9]/.test(value)
        };

        let score = 0;

        Object.keys(checks).forEach(key => {
            const rule = rules[key];

            if (!rule) return;

            rule.classList.toggle("valid", checks[key]);

            if (checks[key]) {
                score++;
                rule.textContent = "✓ " + labels[key];
            } else {
                rule.textContent = "✗ " + labels[key];
            }
        });

        const strength = [
            "Password strength",
            "Very Weak",
            "Weak",
            "Medium",
            "Strong",
            "Very Strong"
        ];

        const colors = [
            "#dc3545",
            "#dc3545",
            "#e58b36",
            "#e5b13b",
            "#26996b",
            "#198754"
        ];

        if (strengthBar) {
            strengthBar.style.width = (score * 20) + "%";
            strengthBar.style.background = colors[score];
        }

        if (strengthText) {
            strengthText.textContent = strength[score];
        }

        checkPasswordMatch();

        return score === 5;
    }

    function checkPasswordMatch() {

        if (!confirmPassword.value) {
            matchMessage.textContent = "";
            return false;
        }

        const matched = password.value === confirmPassword.value;

        matchMessage.textContent = matched
            ? "✓ Passwords match"
            : "✗ Passwords do not match";

        matchMessage.style.color = matched ? "#26996b" : "#dc3545";

        return matched;
    }

    password.addEventListener("input", checkPassword);
    confirmPassword.addEventListener("input", checkPasswordMatch);

    registerForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const fullName = document.getElementById("fullName").value.trim();
        const email = document.getElementById("registerEmail").value.trim();
        const role = document.getElementById("userRole").value;
        const terms = document.getElementById("terms").checked;

        if (!fullName || !email || !role || !password.value || !confirmPassword.value) {
            showRegisterMessage("Please fill in all fields.", "#dc3545");
            return;
        }

        if (!terms) {
            showRegisterMessage("Please accept the Terms and Conditions.", "#dc3545");
            return;
        }

        if (!checkPassword()) {
            showRegisterMessage("Please create a strong password.", "#dc3545");
            password.focus();
            return;
        }

        if (!checkPasswordMatch()) {
            showRegisterMessage("Passwords do not match.", "#dc3545");
            confirmPassword.focus();
            return;
        }

        showRegisterMessage("Registered Successfully", "#09bf39");
    });

});


/* =================================
   COMMON DASHBOARD TOAST
================================= */

function showDashboardMessage(message) {

    let toast = document.getElementById("dashboardToast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "dashboardToast";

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
            max-width: 300px;
        `;

        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.style.display = "block";

    clearTimeout(window.dashboardToastTimer);

    window.dashboardToastTimer = setTimeout(function () {
        toast.style.display = "none";
    }, 3000);
}


/* =================================
   FORGOT PASSWORD FUNCTIONALITY
================================= */

document.addEventListener("DOMContentLoaded", function () {

    const forgotForm = document.getElementById("forgotPasswordForm");

    if (!forgotForm) {
        return;
    }

    const emailInput = document.getElementById("resetEmail");
    const submitButton = forgotForm.querySelector("button[type='submit']");

    const message = document.createElement("div");
    message.className = "auth-message";
    message.setAttribute("role", "status");

    forgotForm.appendChild(message);

    forgotForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const email = emailInput.value.trim();

        if (!email) {
            message.className = "auth-message error";
            message.textContent = "Please enter your email address.";
            return;
        }

        if (!emailInput.checkValidity()) {
            message.className = "auth-message error";
            message.textContent = "Please enter a valid email address.";
            return;
        }

        message.className = "auth-message success";
        message.textContent =
            "Your request has been received. If an account exists with this email, reset instructions can be sent.";

        submitButton.textContent = "Request Submitted";
        submitButton.disabled = true;

    });

});
/* =================================
   SINGLE SIGN-ON FUNCTIONALITY
================================= */

document.addEventListener("DOMContentLoaded", function () {

    const ssoForm = document.getElementById("ssoForm");

    if (!ssoForm) {
        return;
    }

    const emailInput = document.getElementById("ssoEmail");
    const submitButton = ssoForm.querySelector("button[type='submit']");

    const message = document.createElement("div");
    message.className = "auth-message";
    message.setAttribute("role", "status");

    ssoForm.appendChild(message);

    ssoForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const email = emailInput.value.trim();

        if (!email || !emailInput.checkValidity()) {

            message.className = "auth-message error";
            message.textContent = "Please enter a valid work email address.";

            return;
        }

        message.className = "auth-message success";

        message.textContent =
            "Your SSO request has been received. Organization authentication will be available after backend integration.";

        submitButton.textContent = "Request Submitted";
        submitButton.disabled = true;

    });

});