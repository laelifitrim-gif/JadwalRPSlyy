const SHEET_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ0BLtBLC0mtxhI4Fn21yLxjdNDSJ6A1tCo-sefV1Qx69fK02Z8Inwk2_ogSx--SaTXMsZYUPL8UtHT/pub?output=csv";

// Global Data Store
let allSchedules = [];
const rooms = [
  { id: 1, name: "RPS Konsorsium Coding" },
  { id: 2, name: "RPS Konsorsium Jaringan" },
  { id: 3, name: "RPS Konsorsium IoT" },
  { id: 4, name: "Lab Sija 1" },
  { id: 5, name: "Lab Sija 2" },
];
const teachers = [
  { id: 1, name: "Sri Herawan Kusuma S.Kom" },
  { id: 2, name: "Gunawan Wibisono S.Kom" },
  { id: 3, name: "Idiarso S.Kom" },
  { id: 4, name: "Hermanto S.Pd" },
  { id: 5, name: "Syaefudin Aji Negara S.Pd GR" },
  { id: 6, name: "Kuntoro Triatmoko S.Kom" },
  { id: 7, name: "Sidik Nurcahyo S.Pd" },
  { id: 8, name: "Kiat Uji Purwani S.Kom" },
  { id: 9, name: "Endah Yuliani S.Pd" },
  { id: 10, name: "Eko Santoso S.Pd" },
];
const classes = [
  { id: 1, name: "10 PPLG 1" },
  { id: 2, name: "10 PPLG 2" },
  { id: 3, name: "10 PPLG 3" },
  { id: 4, name: "11 SIJA 1" },
  { id: 5, name: "11 SIJA 2" },
  { id: 6, name: "11 SIJA 3" },
  { id: 7, name: "12 SIJA 1" },
  { id: 8, name: "12 SIJA 2" },
  { id: 9, name: "12 SIJA 3" },
];

window.onerror = function (msg, url, lineNo, columnNo, error) {
  showToast(`Error: ${msg} (line ${lineNo})`, "error");
  return false;
};

// --- NAVIGASI SPA ---
document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const targetPage = link.getAttribute("data-page");

    document
      .querySelectorAll(".nav-link")
      .forEach((nl) => nl.classList.remove("active"));
    link.classList.add("active");

    document
      .querySelectorAll(".page")
      .forEach((page) => page.classList.remove("active"));
    document.getElementById(`page-${targetPage}`).classList.add("active");

    if (targetPage === "dashboard") updateDashboard();
    if (targetPage === "filter") loadFilterOptions();
    if (targetPage === "admin") loadAdminData();
  });
});

// --- TOAST NOTIFICATION ---
function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  const icon = type === "success" ? "✅" : "❌";
  toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(100%)";
    toast.style.transition = "all 0.3s ease-in";
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// --- CSV PARSER ---
function parseCSV(csvText) {
  const lines = csvText
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l !== "");
  if (lines.length < 2) return [];

  // Normalize headers to lowercase and remove spaces
  const headers = lines[0]
    .split(",")
    .map((h) => h.trim().toLowerCase().replace(/ /g, "_"));

  return lines.slice(1).map((line) => {
    const values = line.split(",").map((v) => v.trim());
    const obj = {};
    headers.forEach((header, i) => {
      if (values[i] !== undefined) {
        obj[header] = values[i];
      }
    });
    return obj;
  });
}

async function fetchSchedules() {
  try {
    // Coba fetch langsung (beberapa browser memblokir fetch lokal dengan parameter abal-abal)
    const res = await fetch(SHEET_URL);

    if (!res.ok) {
      throw new Error(`Google Sheets tidak merespon (Status: ${res.status})`);
    }

    const text = await res.text();

    // Cek apakah konten yang diterima benar-benar CSV atau halaman Error/Login Google
    if (!text.includes(",") && text.includes("<html")) {
      throw new Error(
        "Link salah (harus dipublish sebagai CSV, bukan Web Page)",
      );
    }

    const data = parseCSV(text);
    console.log("Parsed Data:", data);

    if (data.length === 0) {
      showToast("Jadwal di Google Sheets masih kosong", "warning");
      return [];
    }

    return data
      .filter((item) => item.hari)
      .map((item, index) => {
        const getVal = (keys) => {
          for (let k of keys) if (item[k]) return item[k];
          return "";
        };

        const roomName = getVal(["ruangan", "room"]);
        const teacherName = getVal(["guru", "teacher", "pengajar"]);
        const className = getVal(["kelas", "class"]);
        const startTime = getVal(["jam_mulai", "start", "jam_masuk"]);
        const endTime = getVal(["jam_selesai", "end", "jam_keluar"]);

        const roomObj = rooms.find((r) =>
          r.name.toLowerCase().includes(roomName.toLowerCase()),
        ) || { id: 0, name: roomName || "?" };

        return {
          id: index,
          day: item.hari,
          start_time: startTime || "1",
          end_time: endTime || "1",
          room_id: roomObj.id,
          room_name: roomObj.name,
          teacher_name: teacherName || "?",
          class_name: className || "?",
        };
      });
  } catch (error) {
    console.error("Fetch error details:", error);
    // Tampilkan error yang lebih spesifik
    if (error.message.includes("Failed to fetch")) {
      showToast(
        "Koneksi gagal. Gunakan browser Google Chrome atau pastikan internet aktif.",
        "error",
      );
    } else {
      showToast(`Gagal: ${error.message}`, "error");
    }
    return [];
  }
}

// --- LOGIKA WAKTU SEKOLAH ---
const schoolClock = [
  { jam: 1, start: "07:00", end: "07:45" },
  { jam: 2, start: "07:45", end: "08:30" },
  { jam: 3, start: "08:30", end: "09:15" },
  { jam: 4, start: "09:15", end: "10:00" },
  { jam: 5, start: "10:15", end: "11:00" },
  { jam: 6, start: "11:00", end: "11:45" },
  { jam: 7, start: "11:45", end: "12:30" },
  { jam: 8, start: "12:30", end: "13:15" },
  { jam: 9, start: "13:15", end: "14:00" },
  { jam: 10, start: "14:00", end: "14:45" },
  { jam: 11, start: "14:45", end: "15:30" },
  { jam: 12, start: "15:30", end: "16:15" },
];

function getCurrentSchoolInfo() {
  const now = new Date();
  const currentTime =
    now.getHours().toString().padStart(2, "0") +
    ":" +
    now.getMinutes().toString().padStart(2, "0");
  const dayNames = [
    "Minggu",
    "Senin",
    "Selasa",
    "Rabu",
    "Kamis",
    "Jumat",
    "Sabtu",
  ];
  const currentDay = dayNames[now.getDay()];

  if (currentTime >= "10:00" && currentTime < "10:15")
    return { isBreak: true, day: currentDay };
  const currentSlot = schoolClock.find(
    (slot) => currentTime >= slot.start && currentTime < slot.end,
  );
  return {
    isBreak: false,
    jamKe: currentSlot ? currentSlot.jam : null,
    day: currentDay,
  };
}

// --- DASHBOARD LOGIC ---
async function updateDashboard() {
  try {
    allSchedules = await fetchSchedules();
    const schoolInfo = getCurrentSchoolInfo();

    const activeSchedules = allSchedules.filter((s) => {
      return (
        s.day === schoolInfo.day &&
        schoolInfo.jamKe >= parseInt(s.start_time) &&
        schoolInfo.jamKe <= parseInt(s.end_time)
      );
    });

    renderRooms(rooms, activeSchedules, schoolInfo);
    renderActiveSchedules(activeSchedules, schoolInfo);
    renderOverallSchedules(allSchedules);
  } catch (error) {
    console.error("Dashboard error:", error);
  }
}

function renderRooms(roomsList, activeSchedules, schoolInfo) {
  const grid = document.getElementById("room-grid");
  if (!grid) return;
  grid.innerHTML = "";
  roomsList.forEach((room) => {
    const isActive = activeSchedules.some((s) => s.room_id === room.id);
    let statusClass = isActive ? "status-in-use" : "status-available";
    let statusText = isActive ? "Terpakai" : "Tersedia";

    if (schoolInfo.isBreak) {
      statusClass = "status-available";
      statusText = "ISTIRAHAT";
    }

    const card = document.createElement("div");
    card.className = "room-card";
    card.innerHTML = `<h3>${room.name}</h3><span class="status-badge ${statusClass}">${statusText}</span>`;
    grid.appendChild(card);
  });
}

function renderActiveSchedules(schedules, schoolInfo) {
  const tableBody = document.getElementById("active-schedules");
  if (!tableBody) return;
  if (schoolInfo.isBreak) {
    tableBody.innerHTML =
      '<tr><td colspan="4" class="empty">☕ SEDANG JAM ISTIRAHAT (10:00 - 10:15)</td></tr>';
    return;
  }
  if (schedules.length === 0) {
    tableBody.innerHTML =
      '<tr><td colspan="4" class="empty">Belum ada jadwal aktif saat ini.</td></tr>';
    return;
  }
  tableBody.innerHTML = schedules
    .map(
      (s) => `
        <tr><td>${s.room_name}</td><td>${s.teacher_name}</td><td>${s.class_name}</td><td>Jam ${s.start_time} - ${s.end_time}</td></tr>
    `,
    )
    .join("");
}

function renderOverallSchedules(schedules) {
  const tableBody = document.getElementById("all-dashboard-schedules");
  if (!tableBody) return;
  if (schedules.length === 0) {
    tableBody.innerHTML =
      '<tr><td colspan="6" class="empty">Belum ada data jadwal. Silakan cek Google Sheets.</td></tr>';
    return;
  }

  const schoolInfo = getCurrentSchoolInfo();
  const dayOrder = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"];

  const sortedSchedules = [...schedules].sort((a, b) => {
    const dayA = dayOrder.indexOf(a.day);
    const dayB = dayOrder.indexOf(b.day);
    if (dayA !== dayB) return dayA - dayB;
    return parseInt(a.start_time) - parseInt(b.start_time);
  });

  tableBody.innerHTML = sortedSchedules
    .map((s) => {
      let statusText = "Akan Datang";
      let statusClass = "badge-upcoming";

      const currentDayIndex = dayOrder.indexOf(schoolInfo.day);
      const scheduleDayIndex = dayOrder.indexOf(s.day);

      if (scheduleDayIndex < currentDayIndex) {
        statusText = "Selesai";
        statusClass = "badge-finished";
      } else if (scheduleDayIndex === currentDayIndex) {
        if (schoolInfo.jamKe > parseInt(s.end_time)) {
          statusText = "Selesai";
          statusClass = "badge-finished";
        } else if (
          schoolInfo.jamKe >= parseInt(s.start_time) &&
          schoolInfo.jamKe <= parseInt(s.end_time)
        ) {
          statusText = "Berlangsung";
          statusClass = "badge-ongoing";
        }
      }

      return `
            <tr>
                <td>${s.day}</td>
                <td>Jam ${s.start_time} - ${s.end_time}</td>
                <td>${s.room_name}</td>
                <td>${s.teacher_name}</td>
                <td>${s.class_name}</td>
                <td><span class="badge ${statusClass}">${statusText}</span></td>
            </tr>
        `;
    })
    .join("");
}

// --- FILTER LOGIC ---
async function loadFilterOptions() {
  const roomSelect = document.getElementById("filter-room");
  const teacherSelect = document.getElementById("filter-teacher");
  if (roomSelect)
    roomSelect.innerHTML =
      '<option value="">Pilih Ruangan...</option>' +
      rooms.map((r) => `<option value="${r.id}">${r.name}</option>`).join("");
  if (teacherSelect)
    teacherSelect.innerHTML =
      '<option value="">Pilih Guru...</option>' +
      teachers
        .map((t) => `<option value="${t.id}">${t.name}</option>`)
        .join("");
}

document.getElementById("filter-room")?.addEventListener("change", runFilter);
document
  .getElementById("filter-teacher")
  ?.addEventListener("change", runFilter);

async function runFilter() {
  const roomId = document.getElementById("filter-room").value;
  const teacherId = document.getElementById("filter-teacher").value;

  let filtered = allSchedules;
  if (roomId) filtered = filtered.filter((s) => s.room_id == roomId);
  if (teacherId) {
    const teacherObj = teachers.find((t) => t.id == teacherId);
    filtered = filtered.filter((s) => s.teacher_name === teacherObj.name);
  }
  renderFilterResults(filtered);
}

function renderFilterResults(data) {
  const body = document.getElementById("filter-results-body");
  if (!body) return;
  if (data.length === 0) {
    body.innerHTML =
      '<tr><td colspan="4" class="empty">Tidak ada jadwal ditemukan.</td></tr>';
    return;
  }
  body.innerHTML = data
    .map(
      (s) => `
        <tr><td>${s.day}</td><td>Jam ${s.start_time} - ${s.end_time}</td><td>${s.room_name} / ${s.teacher_name}</td><td>${s.class_name}</td></tr>
    `,
    )
    .join("");
}

const EDIT_SHEET_URL =
  "https://docs.google.com/spreadsheets/d/1YjgE_824Rc4hVmASLsphxJRD5Mix3dA9ZV2MUcSNsfw/edit?usp=sharing"; // Link Edit ke user

const btnLogin = document.getElementById("btn-login");
if (btnLogin) {
  btnLogin.addEventListener("click", () => {
    const pass = document.getElementById("admin-pass").value;
    if (pass === "admin123") {
      document.getElementById("admin-login-section").style.display = "none";
      document.getElementById("admin-dashboard-section").style.display =
        "block";
      loadAdminData();
      showToast("Login Berhasil!");
    } else {
      showToast("Password salah!", "error");
    }
  });
}

function loadAdminData() {
  const container = document.getElementById("admin-dashboard-section");
  if (!container) return;

  container.innerHTML = `
        <div class="login-card" style="max-width: 600px; text-align: center; margin-top: 2rem;">
            <h3>Mode Maintenance: Google Sheets</h3>
            <p style="margin-bottom: 2rem; color: var(--text-muted); line-height: 1.6;">
                Database lokal (SQLite) telah dihapus untuk memudahkan pemeliharaan.<br>
                Sekarang Anda bisa mengelola seluruh jadwal melalui **Google Sheets**.
            </p>
            
            <div style="background: rgba(59, 130, 246, 0.1); padding: 1.5rem; border-radius: 16px; margin-bottom: 2rem; border: 1px solid var(--accent-blue);">
                <p style="font-weight: 600; margin-bottom: 0.5rem; color: var(--accent-blue);">Langkah Mengedit:</p>
                <ol style="text-align: left; font-size: 0.9rem; color: var(--text-muted); padding-left: 1.2rem;">
                    <li>Buka Google Sheet Anda di browser.</li>
                    <li>Edit data di kolom (Hari, Jam Mulai, Guru, dsb).</li>
                    <li>Simpan, lalu refresh website ini setelah ~1 menit.</li>
                </ol>
            </div>

            <a href="${EDIT_SHEET_URL}" target="_blank" class="btn-primary" style="display: inline-block; text-decoration: none; padding: 1rem 2rem; width: 100%;">
                🚀 Buka Google Sheet (Halaman Edit)
            </a>
            
            <p style="font-size: 0.8rem; color: var(--accent-red); margin-top: 1rem;">
                *Jika tombol di atas tidak jalan, pastikan Anda sudah memasukkan link Edit di script.js baris 296.
            </p>

            <button id="btn-logout-new" class="btn-secondary" style="margin-top: 2rem; width: 100%;">Keluar</button>
        </div>
    `;

  document.getElementById("btn-logout-new").addEventListener("click", () => {
    location.reload();
  });
}

// --- PRINT LOGIC ---
const printFunc = () => window.print();
document
  .getElementById("btn-print-filter")
  ?.addEventListener("click", printFunc);
document
  .getElementById("btn-print-admin")
  ?.addEventListener("click", printFunc);

// Update Waktu
function updateTime() {
  const now = new Date();
  const options = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  };
  const timeEl = document.getElementById("current-time");
  if (timeEl) timeEl.innerText = now.toLocaleDateString("id-ID", options);
}

setInterval(updateTime, 1000);
updateTime();
updateDashboard();
setInterval(updateDashboard, 60000); // Sinkronisasi tiap 1 menit dengan Google Sheets
