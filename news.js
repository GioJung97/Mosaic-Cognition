// ===== NEWS =====
// To add news, put a new entry in this list (order doesn't matter, newest shows first).
//   date:  "YYYY-MM-DD"
//   event: true  -> shows a countdown badge and an "Add to calendar" link until the day passes
//   start: optional exact start time with its UTC offset, e.g. "2026-12-03T13:00:00-08:00" (1 PM PST).
//          Without it the calendar entry is an all-day event.
//   hours: optional length for the calendar entry (default 1)
//   url:   optional page with the full story; the title links to it and a "Read more" link shows
const NEWS = [
  {
    date: "2026-12-03",
    title: "Stanford Cardinal Academy Student Showcase",
    text: "Students from Dr. Alexander Blum's fall reading and writing course at Cardinal Academy presented their original stories, written in their own words and turned into comics with MOSAIC.",
    where: "Stanford University · 1:00 PM PST",
    start: "2026-12-03T13:00:00-08:00",
    event: true,
    url: "news-showcase.html"
  }
];

(function () {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const fmt = d => d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function icsLink(n) {
    const d = n.date.replace(/-/g, "");
    let when;
    if (n.start) {
      const utc = t => t.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
      const s = new Date(n.start), e = new Date(s.getTime() + (n.hours || 1) * 3600000);
      when = ["DTSTART:" + utc(s), "DTEND:" + utc(e)];
    } else {
      const next = new Date(n.date + "T00:00:00"); next.setDate(next.getDate() + 1);
      const d2 = [next.getFullYear(), String(next.getMonth() + 1).padStart(2, "0"), String(next.getDate()).padStart(2, "0")].join("");
      when = ["DTSTART;VALUE=DATE:" + d, "DTEND;VALUE=DATE:" + d2];
    }
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MOSAIC//EN", "BEGIN:VEVENT",
      "UID:" + d + "-" + n.title.replace(/\W+/g, "") + "@mosaic",
      ...when,
      n.where ? "LOCATION:" + n.where.split(" · ")[0].replace(/[,;]/g, "\\$&") : "",
      "SUMMARY:MOSAIC " + n.title, "DESCRIPTION:" + n.text.replace(/[,;]/g, "\\$&"),
      "END:VEVENT", "END:VCALENDAR"].filter(Boolean).join("\r\n");
    return "data:text/calendar;charset=utf-8," + encodeURIComponent(ics);
  }

  // Opens Google Calendar with the event filled in; the visitor just clicks Save.
  function googleLink(n) {
    let dates;
    if (n.start) {
      const utc = t => t.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
      const st = new Date(n.start), en = new Date(st.getTime() + (n.hours || 1) * 3600000);
      dates = utc(st) + "/" + utc(en);
    } else {
      const next = new Date(n.date + "T00:00:00"); next.setDate(next.getDate() + 1);
      dates = n.date.replace(/-/g, "") + "/" + [next.getFullYear(), String(next.getMonth() + 1).padStart(2, "0"), String(next.getDate()).padStart(2, "0")].join("");
    }
    const q = new URLSearchParams({ action: "TEMPLATE", text: "MOSAIC " + n.title, dates, details: n.text });
    if (n.where) q.set("location", n.where.split(" · ")[0]);
    return "https://calendar.google.com/calendar/render?" + q.toString();
  }

  // Each item (card design from Lana's site): a date tile (month, day, weekday),
  // the details, and for upcoming events the calendar buttons.
  function render(n) {
    const d = new Date(n.date + "T00:00:00");
    const days = Math.round((d - today) / 86400000);
    const upcoming = n.event && days >= 0;
    const status = !n.event ? ""
      : days > 1 ? `In ${days} days`
      : days === 1 ? "Tomorrow"
      : days === 0 ? "Today"
      : "Past event";
    const month = d.toLocaleDateString("en-US", { month: "short" });
    const weekday = d.toLocaleDateString("en-US", { weekday: "short" });
    const actions = upcoming ? `<div class="news-actions">
          <a class="btn" href="${esc(googleLink(n))}" target="_blank" rel="noopener">Add to Google Calendar</a>
          <a class="btn ghost" href="${icsLink(n)}" download="mosaic-${n.date}.ics">Apple / Outlook (.ics)</a>
        </div>` : "";
    return `<article class="news ${upcoming ? "upcoming" : ""}">
        <div class="news-when" aria-hidden="true">
          <span class="m">${month}</span><span class="d">${d.getDate()}</span><span class="w">${weekday}</span>
        </div>
        <div class="news-body">
          <p class="news-status"><span class="sr-only">${fmt(d)}${status ? ". " : ""}</span>${status}</p>
          <h3>${n.url ? `<a href="${esc(n.url)}">${esc(n.title)}</a>` : esc(n.title)}</h3>
          <p class="text">${esc(n.text)}</p>
          ${n.where ? `<p class="meta">${esc(n.where)}</p>` : ""}
          ${n.url ? `<a class="read-more" href="${esc(n.url)}">Read more <span aria-hidden="true">&rarr;</span></a>` : ""}
        </div>
        ${actions}
      </article>`;
  }

  const sorted = NEWS.slice().sort((a, b) => b.date.localeCompare(a.date));
  document.querySelectorAll("[data-news]").forEach(el => {
    const limit = parseInt(el.getAttribute("data-news"), 10) || sorted.length;
    el.innerHTML = sorted.slice(0, limit).map(render).join("") || "<p class='muted'>No news yet.</p>";
  });
})();
