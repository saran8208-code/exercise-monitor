/* ========= TAB SWITCHING ========= */
function openTab(tabName) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));

  document.getElementById(tabName).classList.add("active");
  document.querySelector(`.tab[onclick="openTab('${tabName}')"]`).classList.add("active");
}

/* ========= LOAD ALL RECORDS ========= */
function getRecords() {
  return JSON.parse(localStorage.getItem("exerciseRecords") || "{}");
}

/* ============================================================
                      DAILY REPORT
============================================================ */
let dailyChart;

function showDailyReport() {
  const date = document.getElementById("dailyDate").value;
  if (!date) return alert("Select a date!");

  const records = getRecords();
  const dayData = records[date];

  if (!dayData) {
    alert("No exercise data for this day.");
    return;
  }

  const exercises = Object.keys(dayData);
  const targets = exercises.map(e => dayData[e].target);
  const completed = exercises.map(e => dayData[e].completed);

  const ctx = document.getElementById("dailyChart").getContext("2d");

  if (dailyChart) dailyChart.destroy();

  dailyChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: exercises,
      datasets: [
        { label: "Target", backgroundColor: "green", data: targets },
        { label: "Completed", backgroundColor: "blue", data: completed }
      ]
    },
    options: { scales: { y: { beginAtZero: true }}}
  });
}

/* ============================================================
                      WEEKLY REPORT
============================================================ */
let weeklyChart;

function getWeekRange(anyDate) {
  const d = new Date(anyDate);
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() - day + 1); // Monday
  const weekStart = new Date(d);

  const week = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(weekStart);
    day.setUTCDate(weekStart.getUTCDate() + i);
    week.push(day.toISOString().split("T")[0]);
  }

  return week;
}

function showWeeklyReport() {
  const date = document.getElementById("weekDate").value;
  if (!date) return alert("Select a week date!");

  const records = getRecords();
  const weekDays = getWeekRange(date);

  const labels = [];
  const targetTotals = [];
  const completedTotals = [];

  weekDays.forEach(day => {
    const data = records[day];

    labels.push(day.substr(5)); // MM-DD

    if (!data) {
      targetTotals.push(0);
      completedTotals.push(0);
    } else {
      let t = 0;
      let c = 0;
      Object.values(data).forEach(ex => {
        t += ex.target;
        c += ex.completed;
      });
      targetTotals.push(t);
      completedTotals.push(c);
    }
  });

  const ctx = document.getElementById("weeklyChart").getContext("2d");

  if (weeklyChart) weeklyChart.destroy();

  weeklyChart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: "Target Total", borderColor: "green", data: targetTotals },
        { label: "Completed Total", borderColor: "blue", data: completedTotals }
      ]
    },
    options: { scales: { y: { beginAtZero: true }}}
  });
}

/* ============================================================
                      MONTHLY HEATMAP
============================================================ */
function showMonthlyReport() {
  const month = document.getElementById("monthPicker").value;
  if (!month) return alert("Select a month!");

  const [year, monthNum] = month.split("-");
  const daysInMonth = new Date(year, monthNum, 0).getDate();

  const container = document.getElementById("heatmap");
  container.innerHTML = ""; // clear grid

  const records = getRecords();

  for (let d = 1; d <= daysInMonth; d++) {
    const dayStr = `${year}-${monthNum}-${String(d).padStart(2, "0")}`;

    const box = document.createElement("div");
    box.className = "day-box";
    box.innerHTML = d;

    const dayData = records[dayStr];

    if (!dayData) {
      box.style.background = "#ccc"; // no data
    } else {
      let t = 0, c = 0;
      Object.values(dayData).forEach(ex => {
        t += ex.target;
        c += ex.completed;
      });

      if (c === 0) box.style.background = "red";    // missed
      else if (c < t) box.style.background = "orange"; // partial
      else box.style.background = "green"; // completed all
    }

    container.appendChild(box);
  }
}
