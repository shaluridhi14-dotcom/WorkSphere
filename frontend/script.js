
/* =========================================
   WORKSPHERE - FRONTEND & DJANGO API
========================================= */

const API_BASE_URL = "https://worksphere-backend-green.vercel.app/api";


/* =========================================
   COMMON API HELPERS
========================================= */

// Read CSRF token from browser cookies
async function getCsrfToken() {
    const response = await fetch(
        `${API_BASE_URL}/accounts/csrf/`,
        {
            method: "GET",
            credentials: "include"
        }
    );

    if (!response.ok) {
        throw new Error("Unable to obtain CSRF token.");
    }

    const data = await response.json();
    return data.csrfToken;
}


async function apiRequest(endpoint, options = {}) {
    const method = (options.method || "GET").toUpperCase();

    const headers = {
        "Content-Type": "application/json",
        ...options.headers
    };

    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
        headers["X-CSRFToken"] = await getCsrfToken();
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        method,
        headers,
        credentials: "include"
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.detail ||
            data.message ||
            JSON.stringify(data) ||
            "API request failed."
        );
    }

    return data;
}

// Common message helper
function showMessage(element, message, color) {

    if (!element) return;

    element.textContent = message;
    element.style.color = color;
    element.classList.add("show");

}


/* =========================================
   LANDING PAGE NAVIGATION
========================================= */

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

        const isOpen =
            menuToggle.getAttribute("aria-expanded") === "true";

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

        if (window.innerWidth > 760) {
            closeMenu();
        }

    });

});


/* =========================================
   LOGIN - DJANGO SESSION AUTHENTICATION
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const togglePassword = document.getElementById("togglePassword");
    const passwordInput = document.getElementById("password");

    const loginForm = document.getElementById("loginForm");
    const loginMessage = document.getElementById("loginMessage");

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
    if (loginForm && loginMessage && passwordInput) {

        loginForm.addEventListener("submit", async function (event) {

            event.preventDefault();

            const email = document.getElementById("email").value.trim();

            const password = passwordInput.value;

            const role = document.getElementById("loginRole").value;

            const rememberMe =
                document.getElementById("rememberMe").checked;


            // Validate Fields
            if (!email || !password || !role) {

                showMessage(
                    loginMessage,
                    "Please fill in all fields.",
                    "#dc3545"
                );

                return;

            }


            // Dashboard Mapping
            const dashboards = {

                admin: "admin-dashboard.html",
                manager: "manager-dashboard.html",
                employee: "employee-dashboard.html"

            };


            if (!dashboards[role]) {

                showMessage(
                    loginMessage,
                    "Please select a valid role.",
                    "#dc3545"
                );

                return;

            }


            showMessage(
                loginMessage,
                "Signing in...",
                "#172b50"
            );


            try {

                // Django Login API
                const data = await apiRequest("/accounts/login/", {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({

                        email: email,
                        password: password

                    })

                });


                const user = data.user;

                if (!user || !user.role) {
                    throw new Error("Invalid server response.");
                }


                // Check Selected Role
                if (user.role !== role) {

                    try {

                        await apiRequest("/accounts/logout/", {
                            method: "POST"
                        });

                    } catch (logoutError) {

                        console.error("Logout error:", logoutError);

                    }

                    throw new Error(
                        `This account belongs to the ${user.role} role. Please select the correct role.`
                    );

                }


                // Save Current User Information
                localStorage.setItem(
                    "worksphereCurrentUser",
                    JSON.stringify(user)
                );


                // Remember Email
                if (rememberMe) {

                    localStorage.setItem(
                        "worksphereRememberedEmail",
                        email
                    );

                } else {

                    localStorage.removeItem(
                        "worksphereRememberedEmail"
                    );

                }


                showMessage(
                    loginMessage,
                    "Login Successful. Redirecting...",
                    "#09bf39"
                );


                // Redirect According to Actual Backend Role
                setTimeout(function () {

                    window.location.href = dashboards[user.role];

                }, 700);


            } catch (error) {

                showMessage(
                    loginMessage,
                    error.message || "Unable to connect to server.",
                    "#dc3545"
                );

            }

        });

    }


    // SSO Navigation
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


/* =========================================
REGISTER - DJANGO API INTEGRATION
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    // Password Show / Hide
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


    if (!registerForm || !registerMessage || !password || !confirmPassword) {
        return;
    }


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

    // Password Strength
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


    // Confirm Password
    function checkPasswordMatch() {

        if (!confirmPassword.value) {

            if (matchMessage) {
                matchMessage.textContent = "";
            }

            return false;

        }

        const matched = password.value === confirmPassword.value;

        if (matchMessage) {

            matchMessage.textContent = matched
                ? "✓ Passwords match"
                : "✗ Passwords do not match";

            matchMessage.style.color = matched
                ? "#26996b"
                : "#dc3545";

        }

        return matched;

    }


    password.addEventListener("input", checkPassword);

    confirmPassword.addEventListener("input", checkPasswordMatch);


    // Registration Submit
    registerForm.addEventListener("submit", async function (event) {

        event.preventDefault();


        const fullName = document.getElementById("fullName").value.trim();

        const email = document.getElementById("registerEmail").value.trim();

        const role = document.getElementById("userRole").value;

        const terms = document.getElementById("terms").checked;


        if (
            !fullName ||
            !email ||
            !role ||
            !password.value ||
            !confirmPassword.value
        ) {

            showMessage(
                registerMessage,
                "Please fill in all fields.",
                "#dc3545"
            );

            return;

        }


        if (!terms) {

            showMessage(
                registerMessage,
                "Please accept the Terms and Conditions.",
                "#dc3545"
            );

            return;

        }


        if (!checkPassword()) {

            showMessage(
                registerMessage,
                "Please create a strong password.",
                "#dc3545"
            );

            password.focus();

            return;

        }


        if (!checkPasswordMatch()) {

            showMessage(
                registerMessage,
                "Passwords do not match.",
                "#dc3545"
            );

            confirmPassword.focus();

            return;

        }


        // Only Employee Self-Registration Allowed
        if (role !== "employee") {

            showMessage(
                registerMessage,
                "Public registration is available for Employees only. Contact an Administrator for other roles.",
                "#dc3545"
            );

            return;

        }


        // Split Full Name
        const nameParts = fullName.split(/\s+/);

        const firstName = nameParts.shift();

        const lastName = nameParts.join(" ");


        showMessage(
            registerMessage,
            "Creating your account...",
            "#172b50"
        );


        try {

            const data = await apiRequest("/accounts/register/", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    first_name: firstName,
                    last_name: lastName,
                    email: email,
                    password: password.value,
                    confirm_password: confirmPassword.value

                })

            });


            showMessage(
                registerMessage,
                "Account created successfully! Redirecting to login...",
                "#09bf39"
            );


            registerForm.reset();

            checkPassword();

            checkPasswordMatch();


            setTimeout(function () {

                window.location.href = "login.html";

            }, 1500);


        } catch (error) {

            showMessage(
                registerMessage,
                error.message || "Registration failed.",
                "#dc3545"
            );

        }

    });

});


/* =========================================
   COMMON DASHBOARD TOAST
========================================= */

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



/* =========================================
   FORGOT PASSWORD - DJANGO API
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const forgotForm = document.getElementById("forgotPasswordForm");

    if (!forgotForm) return;

    const emailInput = document.getElementById("resetEmail");
    const submitButton = forgotForm.querySelector("button[type='submit']");

    const message = document.createElement("div");
    message.className = "auth-message";
    message.setAttribute("role", "status");
    forgotForm.appendChild(message);

    forgotForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email = emailInput.value.trim();

        if (!email || !emailInput.checkValidity()) {
            showMessage(
                message,
                "Please enter a valid email address.",
                "#dc3545"
            );
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Sending...";

        try {

            const data = await apiRequest("/accounts/password-reset/", {
                method: "POST",
                body: JSON.stringify({ email: email })
            });

            showMessage(
                message,
                data.message,
                "#198754"
            );

        } catch (error) {

            showMessage(
                message,
                error.message || "Unable to process your request.",
                "#dc3545"
            );

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Send Reset Link";

        }

    });

});

/* =========================================
   SINGLE SIGN-ON
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const ssoForm = document.getElementById("ssoForm");

    if (!ssoForm) return;

    const emailInput = document.getElementById("ssoEmail");

    const submitButton = ssoForm.querySelector(
        "button[type='submit']"
    );


    const message = document.createElement("div");

    message.className = "auth-message";

    message.setAttribute("role", "status");

    ssoForm.appendChild(message);


    ssoForm.addEventListener("submit", function (event) {

        event.preventDefault();

        const email = emailInput.value.trim();


        if (!email || !emailInput.checkValidity()) {

            message.className = "auth-message error";

            message.textContent =
                "Please enter a valid work email address.";

            return;

        }


        // SSO provider integration is not implemented yet.
        message.className = "auth-message error";

        message.textContent =
            "Single Sign-On is not configured yet. Please use your WorkSphere account to log in.";

        if (submitButton) {
            submitButton.disabled = false;
        }

    });

});

/* =========================================
   RESET PASSWORD - DJANGO API
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const resetForm = document.getElementById("resetPasswordForm");

    if (!resetForm) return;

    const newPassword = document.getElementById("newPassword");
    const confirmPassword = document.getElementById("confirmNewPassword");

    const submitButton = resetForm.querySelector("button[type='submit']");

    const message = document.createElement("div");
    message.className = "auth-message";
    message.setAttribute("role", "status");
    resetForm.appendChild(message);

    const params = new URLSearchParams(window.location.search);

    const uid = params.get("uid");
    const token = params.get("token");

    if (!uid || !token) {

        submitButton.disabled = true;

        showMessage(
            message,
            "Invalid or incomplete password reset link.",
            "#dc3545"
        );

        return;
    }

    resetForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (newPassword.value !== confirmPassword.value) {

            showMessage(
                message,
                "Passwords do not match.",
                "#dc3545"
            );

            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Resetting...";

        try {

            const data = await apiRequest(
                "/accounts/password-reset/confirm/",
                {
                    method: "POST",
                    body: JSON.stringify({
                        uid: uid,
                        token: token,
                        new_password: newPassword.value
                    })
                }
            );

            showMessage(
                message,
                data.message,
                "#198754"
            );

            resetForm.reset();

            setTimeout(function () {
                window.location.href = "login.html";
            }, 2000);

        } catch (error) {

            showMessage(
                message,
                error.message || "Password reset failed.",
                "#dc3545"
            );

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Reset Password";

        }

    });

});
