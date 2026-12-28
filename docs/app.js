const $ = (s) => document.querySelector(s);
const goals = ["Reading", "Sketching", "Hiking"];
const labels = ["Missed", "Done", "Skipped", "No record"];
const marks = ["×", "✓", "–", ""];
const key = "goaltracker-showcase-v1";
const initial = () =>
  goals.map((_, g) =>
    Array.from({ length: g === 2 ? 32 : 112 }, (_, i) => {
      const n = Math.floor(
        20.5 * (1 + Math.sin(127 * i + g * 71 + 0.07 * i * i)),
      );
      if (i === 21 || i === 22) return 3;
      return n < 2 ? 0 : n < 7 ? 2 : n === 15 ? 3 : 1;
    }),
  );
const seed = () =>
  initial().map((a, g) => {
    const tail = [
      [0, 1, 1, 1, 2, 1, 1, 1],
      [0, 1, 2, 0, 1, 1, 1, 1],
      [0, 1, 2, 1, 0],
    ][g];
    return a.slice(0, -tail.length).concat(tail);
  });
let data = seed(),
  selected = 0;
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (
    Array.isArray(saved) &&
    saved.length === 3 &&
    data.every(
      (a, i) =>
        Array.isArray(saved[i]) &&
        saved[i].length === a.length &&
        saved[i].every((v) => [0, 1, 2, 3].includes(v)),
    )
  )
    data = saved;
} catch {}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    $("aside span").textContent = "Saved in this browser";
  } catch {
    $("aside span").textContent = "Changes last until reload";
  }
}
function draw(message = "") {
  const values = data[selected],
    weekly = selected === 2,
    unit = weekly ? "week" : "day";
  const duration = (n) => n + " " + unit + (n === 1 ? "" : "s");
  const date = (i, fmt = { day: "numeric", month: "short" }) =>
    new Date(
      Date.UTC(
        2026,
        5,
        28 - (values.length - 1 - i) * (weekly ? 7 : 1) - (weekly ? 6 : 0),
      ),
    ).toLocaleDateString("en-GB", { ...fmt, timeZone: "UTC" });
  const when = (i) => (weekly ? "Week of " : "") + date(i);
  const runs = [];
  let active = null,
    total = 0,
    done = 0;
  values.forEach((v, i) => {
    if (v === 0) {
      active = null;
      total++;
    }
    if (v === 1) {
      if (!active) {
        active = { start: i, count: 0 };
        runs.push(active);
      }
      active.end = i;
      active.count++;
      total++;
      done++;
    }
  });
  const current = active?.count || 0;
  runs.sort((a, b) => b.count - a.count || b.end - a.end);
  $("#stamp").textContent = goals[selected] + "  /  Current streak";
  $("h1").textContent = duration(current);
  $("#summary").textContent =
    "Best " +
    duration(runs[0]?.count || 0) +
    "  ·  " +
    (total ? Math.round((done * 100) / total) + "% complete" : "No results");
  $("nav").innerHTML = goals
    .map(
      (name, i) =>
        `<button aria-pressed="${selected === i}">${name}<span>${i === 2 ? "Weekly" : "Daily"}</span></button>`,
    )
    .join("");
  document.querySelectorAll("nav button").forEach(
    (btn, i) =>
      (btn.onclick = () => {
        selected = i;
        draw();
        document
          .querySelectorAll("nav button")
          [i].focus({ preventScroll: true });
      }),
  );
  $("#period").textContent = weekly ? "Last four weeks" : "Last seven days";
  $("#rows").innerHTML = values
    .map((v, i) =>
      i < values.length - (weekly ? 4 : 7)
        ? ""
        : `<button data-index="${i}" class="s${v}"><b>${weekly ? "Week of" : date(i, { weekday: "short" })}</b> ${date(i)} <em>${labels[v]} <i>${marks[v]}</i></em></button>`,
    )
    .join("");
  document.querySelectorAll("#rows button").forEach(
    (btn) =>
      (btn.onclick = () => {
        const i = +btn.dataset.index;
        values[i] = (values[i] + 1) % 3;
        save();
        draw(when(i) + " · " + labels[values[i]]);
        $(`[data-index="${i}"]`).focus({ preventScroll: true });
      }),
  );
  $("footer").textContent = message
    ? message + " · " + duration(current) + " in a row"
    : "A skip holds your streak. A miss ends it.";
  $("#range").textContent = weekly
    ? "32 weeks of hiking"
    : "16 weeks of " + goals[selected].toLowerCase();
  $("#grid").className = weekly ? "weekly" : "daily";
  $("#grid").innerHTML =
    (weekly
      ? ""
      : ["M", "T", "W", "T", "F", "S", "S"]
          .map((s) => "<small>" + s + "</small>")
          .join("")) +
    values
      .map(
        (v, i) =>
          `<button class="s${v}" aria-label="${when(i)}, ${labels[v]}">${marks[v]}</button>`,
      )
      .join("");
  $("#detail").textContent =
    when(0) +
    " – " +
    date(values.length - 1) +
    "  ·  " +
    done +
    " of " +
    total +
    " completed";
  document.querySelectorAll("#grid button").forEach((btn, i) => {
    const inspect = () =>
      ($("#detail").textContent = when(i) + " · " + labels[values[i]]);
    btn.onpointerenter = btn.onclick = btn.onfocus = inspect;
    btn.tabIndex = i === values.length - 1 ? 0 : -1;
    btn.onkeydown = (e) => {
      const diff = {
        ArrowUp: weekly ? -8 : -1,
        ArrowDown: weekly ? 8 : 1,
        ArrowLeft: weekly ? -1 : -7,
        ArrowRight: weekly ? 1 : 7,
      }[e.key];
      if (diff) {
        e.preventDefault();
        document.querySelectorAll("#grid button")[i + diff]?.focus();
      }
    };
  });
  $("#key").innerHTML = [1, 2, 0, 3]
    .map((v) => `<span><i class="s${v}">${marks[v]}</i>${labels[v]}</span>`)
    .join("");
  $("#runs").innerHTML =
    runs
      .slice(0, 5)
      .map(
        (r) =>
          `<div>${date(r.start)}${r.start === r.end ? "" : " – " + date(r.end)}<b>${duration(r.count)}</b><div><div style="width:${(100 * r.count) / runs[0].count}%"></div></div></div>`,
      )
      .join("") || "Complete a check-in to start a streak.";
}
$("#reset").onclick = () => {
  data = seed();
  selected = 0;
  save();
  draw("Demo reset");
};
save();
draw();
