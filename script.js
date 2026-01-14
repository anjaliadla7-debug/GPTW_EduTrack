/* =====================================================
   COMMON HELPERS
===================================================== */
function getCurrentUser() {
    return JSON.parse(localStorage.getItem("currentUser"));
}

/* =====================================================
   LOGIN
===================================================== */
function login() {
    let role = document.getElementById("role").value;
    let user = document.getElementById("username").value;
    let pass = document.getElementById("password").value;
    let error = document.getElementById("error");

    error.innerText = "";

    if (!role || !user || !pass) {
        error.innerText = "Please fill all fields";
        return;
    }

    if (role === "admin" && user === "admin" && pass === "admin123") {
        localStorage.setItem("currentUser", JSON.stringify({ role: "ADMIN" }));
        location.href = "admin.html";
        return;
    }

    let students = JSON.parse(localStorage.getItem("students")) || [];
    let student = students.find(s => s.roll === user && s.roll === pass);

    if (student) {
        localStorage.setItem("currentUser", JSON.stringify(student));
        location.href = "student.html";
    } else {
        error.innerText = "Login failed or not approved by Admin";
    }
}

/* =====================================================
   SIGN UP
===================================================== */
function signup() {
    let roll = document.getElementById("roll").value;
    let name = document.getElementById("name").value;
    let branch = document.getElementById("branch").value;
    let year = document.getElementById("year").value;
    let msg = document.getElementById("msg");

    if (!roll || !name || !branch || !year) {
        msg.innerText = "Please fill all fields";
        return;
    }

    let req = JSON.parse(localStorage.getItem("signupRequests")) || [];
    if (req.find(r => r.roll === roll)) {
        msg.innerText = "Request already sent";
        return;
    }

    req.push({ roll, name, branch, year, role: "STUDENT" });
    localStorage.setItem("signupRequests", JSON.stringify(req));
    msg.innerText = "Request sent to Admin";
}

/* =====================================================
   ADMIN – APPROVE STUDENTS
===================================================== */
function loadRequests() {
    if (typeof requestBody === "undefined") return;

    let req = JSON.parse(localStorage.getItem("signupRequests")) || [];
    requestBody.innerHTML = "";

    req.forEach((r, i) => {
        requestBody.innerHTML += `
        <tr>
            <td>${r.roll}</td>
            <td>${r.name}</td>
            <td>${r.branch}</td>
            <td>${r.year}</td>
            <td><button onclick="approveRequest(${i})">Approve</button></td>
        </tr>`;
    });
}

function approveRequest(i) {
    let req = JSON.parse(localStorage.getItem("signupRequests")) || [];
    let students = JSON.parse(localStorage.getItem("students")) || [];

    let s = req.splice(i, 1)[0];
    students.push(s);

    localStorage.setItem("signupRequests", JSON.stringify(req));
    localStorage.setItem("students", JSON.stringify(students));
    loadRequests();
}

/* =====================================================
   ADMIN – STUDENTS + CR + REMOVE
===================================================== */
function loadStudents() {
    if (typeof tableBody === "undefined") return;

    let students = JSON.parse(localStorage.getItem("students")) || [];
    tableBody.innerHTML = "";
    total.innerText = students.length;

    students.forEach((s, i) => {
        tableBody.innerHTML += `
        <tr>
            <td>${s.roll}</td>
            <td>${s.name}</td>
            <td>${s.branch}</td>
            <td>${s.year}</td>
            <td>${s.role}</td>
            <td>
                <button onclick="makeCR(${i})">Make CR</button>
                <button onclick="removeStudent(${i})" style="background:red;color:white;">Remove</button>
            </td>
        </tr>`;
    });
}

function makeCR(i) {
    let students = JSON.parse(localStorage.getItem("students"));
    students.forEach(s => s.role = "STUDENT");
    students[i].role = "CR";
    localStorage.setItem("students", JSON.stringify(students));
    alert("CR assigned");
    loadStudents();
}

function removeStudent(i) {
    if (!confirm("Remove student?")) return;

    let students = JSON.parse(localStorage.getItem("students"));
    let s = students.splice(i, 1)[0];

    localStorage.removeItem("marks_" + s.roll);
    localStorage.removeItem("voted_" + s.roll);

    localStorage.setItem("students", JSON.stringify(students));
    loadStudents();
}

/* =====================================================
   DAY-WISE ATTENDANCE
===================================================== */
function loadAttendance() {
    if (typeof attBody === "undefined") return;

    let students = JSON.parse(localStorage.getItem("students")) || [];
    attBody.innerHTML = "";

    students.forEach(s => {
        attBody.innerHTML += `
        <tr>
            <td>${s.roll}</td>
            <td>${s.name}</td>
            <td><input type="checkbox" id="att_${s.roll}"></td>
        </tr>`;
    });
}

function saveAttendance() {
    let date = document.getElementById("attDate").value;
    if (!date) {
        alert("Please select date");
        return;
    }

    let students = JSON.parse(localStorage.getItem("students")) || [];
    let attendance = JSON.parse(localStorage.getItem("attendance")) || {};

    if (!attendance[date]) attendance[date] = {};

    students.forEach(s => {
        attendance[date][s.roll] =
            document.getElementById("att_" + s.roll).checked;
    });

    localStorage.setItem("attendance", JSON.stringify(attendance));
    alert("Attendance saved for " + date);
}

/* =====================================================
   STUDENT DASHBOARD
===================================================== */
function loadStudentDashboard() {
    if (typeof studentTable === "undefined") return;

    let u = getCurrentUser();
    if (!u || u.role === "ADMIN") return;

    studentTable.innerHTML = `
        <tr>
            <td>${u.roll}</td>
            <td>${u.name}</td>
            <td>${u.branch}</td>
            <td>${u.year}</td>
        </tr>`;

    sname.innerText = u.name;
    sbranch.innerText = u.branch;
    syear.innerText = u.year;

    let att = JSON.parse(localStorage.getItem("attendance")) || {};
    let total = 0, present = 0;

    for (let d in att) {
        if (att[d][u.roll] !== undefined) {
            total++;
            if (att[d][u.roll]) present++;
        }
    }

    attendance.innerText = total === 0 ? 0 : Math.round((present / total) * 100);
}

/* =====================================================
   POLL SYSTEM (UNCHANGED – WORKING)
===================================================== */
let chart = null;

function createPoll() {
    let q = pollQuestion.value;
    let opts = [opt1.value, opt2.value, opt3.value].filter(o => o);
    if (!q || opts.length < 2) return alert("Add question & options");

    let poll = { question: q, options: opts, votes: new Array(opts.length).fill(0), active: true };
    localStorage.setItem("poll", JSON.stringify(poll));
    renderPoll();
}

function vote(i) {
    let u = getCurrentUser();
    if (localStorage.getItem("voted_" + u.roll)) return alert("Already voted");

    let p = JSON.parse(localStorage.getItem("poll"));
    if (!p || !p.active) return;

    p.votes[i]++;
    localStorage.setItem("poll", JSON.stringify(p));
    localStorage.setItem("voted_" + u.roll, "true");
    loadStudentPoll();
}

function endPoll() {
    let p = JSON.parse(localStorage.getItem("poll"));
    p.active = false;
    localStorage.setItem("poll", JSON.stringify(p));
    renderPoll();
}

function loadStudentPoll() {
    if (typeof options === "undefined") return;

    let p = JSON.parse(localStorage.getItem("poll"));
    if (!p) return;

    question.innerText = p.question;
    options.innerHTML = "";

    let u = getCurrentUser();
    p.options.forEach((o, i) => {
        let b = document.createElement("button");
        b.innerText = o;
        if (!p.active || localStorage.getItem("voted_" + u.roll)) b.disabled = true;
        b.onclick = () => vote(i);
        options.appendChild(b);
        options.appendChild(document.createElement("br"));
        options.appendChild(document.createElement("br"));
    });

    renderPoll();
}

function renderPoll() {
    if (typeof pollChart === "undefined") return;
    let p = JSON.parse(localStorage.getItem("poll"));
    if (!p) return;

    let total = p.votes.reduce((a, b) => a + b, 0);
    let max = Math.max(...p.votes);
    let colors = p.votes.map(v => v === max && max > 0 ? "#2ecc71" : "#667eea");

    if (chart) chart.destroy();
    chart = new Chart(pollChart, {
        type: "bar",
        data: { labels: p.options, datasets: [{ data: p.votes, backgroundColor: colors }] },
        options: { plugins: { legend: { display: false } } }
    });

    if (!p.active && typeof pollStatus !== "undefined") {
        pollStatus.innerText = "🛑 Poll Ended";
        pollStatus.style.color = "red";
        pollStatus.style.fontWeight = "bold";
    }
}

/* =====================================================
   AUTO LOAD
===================================================== */
loadRequests();
loadStudents();
loadAttendance();
loadStudentDashboard();
loadStudentPoll();
renderPoll();
