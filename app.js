const builds = window.FORTNITE_BUILDS;
const siteContent = window.FORTNITE_SITE_CONTENT || {};
const search = document.querySelector("#search");
const groups = document.querySelector("#archive-groups");
const versionPanel = document.querySelector("#version-panel");
const buildModal = document.querySelector("#build-modal");
const welcomeModal = document.querySelector("#welcome-modal");
const welcomeSeenKey = "fortnite-archive-apex-welcome-seen-this-session-v2";
const textAt = (path, fallback = "") => path.split(".").reduce((value, key) => value?.[key], siteContent) ?? fallback;
const buildDialog = document.querySelector(".build-dialog");
const dialogTitle = document.querySelector("#dialog-title");
const dialogSubtitle = document.querySelector("#dialog-subtitle");
const dialogBuilds = document.querySelector("#dialog-builds");
const downloadCountsKey = "fortnite-archive-download-counts";
const readDownloadCounts = () => {
  try { return JSON.parse(localStorage.getItem(downloadCountsKey) || "{}"); }
  catch { return {}; }
};
let downloadCounts = readDownloadCounts();
const buildId = (build) => `${build.name}|${build.url}`;
const totalDownloadCount = () => Object.values(downloadCounts).reduce((total, count) => total + (Number(count) || 0), 0);
let activeView = "seasons";
let visibleCount = 36;

const chapterOrder = ["Chapter 1", "Chapter 2", "Chapter 5"];
const chapterForBuild = (build) => build.season === "Chapter 2 Remix" ? "Chapter 5" : build.chapter;
const defaultSeasonArtwork = {
  "Chapter 1|Season 3": "assets/seasons/Season_3_-_Battle_Pass_-_Fortnite.webp",
  "Chapter 1|Season 4": "assets/seasons/Season_4_-_Battle_Pass_-_Fortnite.webp",
  "Chapter 1|Season 5": "assets/seasons/Season_5_-_Battle_Pass_-_Fortnite.webp",
  "Chapter 1|Season 6": "assets/seasons/Season_6_-_Battle_Pass_-_Fortnite.webp",
  "Chapter 1|Season 7": "assets/seasons/Season_7_-_Key_Art_-_Fortnite.webp",
  "Chapter 1|Season 8": "assets/seasons/Season_8_29_-_Loading_Screen_-_Fortnite.webp",
  "Chapter 1|Season 9": "assets/seasons/Key_Art_Season_9_-_Battle_Pass_-_Fortnite.webp",
  "Chapter 1|Season 10": "assets/seasons/Key_Art_-_Battle_Pass_Season_10_-_Fortnite.webp",
  "Chapter 2|Season 1": "assets/seasons/Chapter_2_Season_1_-_Keyart_-_Fortnite.webp",
  "Chapter 2|Season 2": "assets/seasons/Chapter_2-_Season_2.webp",
  "Chapter 2|Season 3": "assets/seasons/Chapter_2_Season_3_-_Key_Art_-_Fortnite.webp",
  "Chapter 2|Chapter 2 Remix": "assets/seasons/Chapter_2_Remix_(News_Tab)_-_Promo_-_Fortnite.webp",
  "Chapter 5|Season 4": "assets/seasons/Chapter_5_Season_4_29_-_Keyart_-_Fortnite.webp",
};
const seasonArtwork = { ...defaultSeasonArtwork, ...(siteContent.images?.seasons || {}) };
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));
function applySiteContent() {
  document.title = textAt("documentTitle", document.title);
  document.querySelector("#meta-description").content = textAt("metaDescription", "");
  document.querySelector("#brand-copy").innerHTML = `${escapeHtml(textAt("brand.main", "iOS FORTNITE"))}<span>${escapeHtml(textAt("brand.tagline", "ARCHIVE"))}</span>`;
  const brandImage = document.querySelector(".brand-mark");
  if (textAt("brand.image")) brandImage.innerHTML = `<img src="${escapeHtml(textAt("brand.image"))}" alt=""/>`;
  for (const [id, key, fallback] of [["nav-builds", "builds", "iOS Builds"], ["nav-projects", "projects", "Projects"], ["nav-about", "about", "About"]]) {
    document.querySelector(`#${id}`).textContent = textAt(`nav.${key}`, fallback);
  }
  for (const [id, key, fallback] of [["archive-title", "title", "Fortnite Build Archive"], ["archive-description", "description", "Explore the iOS archive: classic builds, version history, and memorable in-game events."], ["summary-label", "summaryLabel", "ARCHIVE BUILDS"], ["downloads-label", "totalDownloadsLabel", "Total downloads"], ["seasons-tab", "seasonsTab", "Seasons"], ["versions-tab", "versionsTab", "Versions"], ["archive-legal", "legal", "An unofficial community archive."]]) {
    document.querySelector(`#${id}`).textContent = textAt(`archive.${key}`, fallback);
  }
  const searchLabel = textAt("archive.searchLabel", "Search iOS builds");
  search.placeholder = textAt("archive.searchPlaceholder", `${searchLabel}...`);
  search.setAttribute("aria-label", searchLabel);
  document.querySelector("#projects-title").textContent = textAt("projectsPage.title", "Projects");
  document.querySelector("#projects-description").textContent = textAt("projectsPage.description", "iOS projects will appear here.");
  for (const card of document.querySelectorAll("#projects-page .project-card[data-project]")) {
    const id = card.dataset.project;
    const entry = siteContent.projectsPage?.cards?.[id];
    if (!entry) continue;
    card.querySelector("img").src = entry.image || "";
    card.querySelector("img").alt = entry.alt || entry.title || id;
    card.querySelector("h2").textContent = entry.title || id;
    card.querySelector("span").textContent = entry.platforms || "";
    card.setAttribute("aria-label", `Open ${entry.title || id} project`);
  }
  for (const [id, key, fallback] of [["about-title", "title", "About"], ["about-description", "description", "Credits, help, and information about this archive."], ["credits-title", "creditsTitle", "Credits"], ["credits-intro", "creditsIntro", "Credits to all of the people who helped find these IPAs:"], ["issues-title", "issuesTitle", "Questions / Issues"], ["issues-description", "issuesDescription", "If you have a question or find a problem, contact us on Discord."], ["support-title", "supportTitle", "Support"], ["support-description", "supportDescription", "Need help redirecting the IPAs?"], ["support-prompt", "supportPrompt", "DM me on Discord:"], ["support-handle", "supportHandle", "@strangeriscool"], ["other-title", "otherTitle", "Other Platform Builds"], ["other-description", "otherDescription", "Looking for PC, Android, Switch, or PS4 builds?"], ["about-disclaimer", "disclaimer", "This is an unofficial community archive."]]) {
    document.querySelector(`#${id}`).textContent = textAt(`about.${key}`, fallback);
  }
  document.querySelector("#credits-list").innerHTML = (siteContent.about?.credits || []).map((credit) => `<li><strong>${escapeHtml(credit.name || "")}</strong><span>${escapeHtml(credit.builds || "")}</span></li>`).join("");
  for (const [id, key, fallback] of [["issues-link", "issuesButton", "Join the Discord ↗"], ["other-link", "otherButton", "Browse The Archive ↗"]]) document.querySelector(`#${id}`).textContent = textAt(`about.${key}`, fallback);
  document.querySelector("#issues-link").href = textAt("about.issuesUrl", "#");
  document.querySelector("#other-link").href = textAt("about.otherUrl", "#");
  document.querySelector("#welcome-kicker").textContent = textAt("popup.kicker", "iOS PROJECT SPOTLIGHT");
  document.querySelector("#welcome-title").textContent = textAt("popup.title", "APEX");
  document.querySelector("#welcome-description").textContent = textAt("popup.description", "Check out the Apex project in the iOS archive.");
  document.querySelector("#welcome-primary").textContent = textAt("popup.primaryLabel", "Explore Apex");
  document.querySelector("#welcome-dismiss").textContent = textAt("popup.dismissLabel", "Maybe later");
  document.querySelector(".welcome-dialog").style.backgroundImage = textAt("popup.image") ? `url("${textAt("popup.image")}")` : "none";
  welcomeModal.dataset.project = textAt("popup.primaryProject", "Apex");
  welcomeModal.dataset.enabled = String(siteContent.popup?.enabled !== false);
  document.querySelector("#dialog-kicker").textContent = textAt("archive.dialogKicker", "FORTNITE · iOS ARCHIVE");
}
const seasonOrder = (season) => season === "Chapter 2 Remix" ? 100 : Number(season.replace("Season ", "")) || 0;
const isMatch = (build) => {
  const query = search.value.trim().toLowerCase();
  return `${build.name} ${build.version} ${build.cl} ${build.event} ${build.chapter} ${build.season}`.toLowerCase().includes(query);
};
const ordered = (items) => {
  return [...items];
};

function renderRows(items, limit = items.length) {
  return ordered(items).slice(0, limit).map((build) => `<article class="version-row">
    <div class="version-name">${escapeHtml(build.name)}<small>Version ${escapeHtml(build.version)} · CL ${escapeHtml(build.cl)}</small></div>
    <div class="version-event">${!build.event || build.event === "Archive build" || build.event === "—" ? escapeHtml(textAt("archive.noEvent", "No event")) : escapeHtml(build.event)}</div>
    <div class="version-chapter">${escapeHtml(build.chapter)} · ${escapeHtml(build.season)}</div>
    <a class="download-button" href="${escapeHtml(build.url)}" target="_blank" rel="noreferrer" data-build-id="${escapeHtml(buildId(build))}">↓ ${escapeHtml(textAt("archive.downloadButton", "Download"))} <span class="build-download-count">${downloadCounts[buildId(build)] || 0}</span></a>
  </article>`).join("");
}

function bindDownloadCounts(container) {
  container.querySelectorAll(".download-button[data-build-id]").forEach((link) => link.addEventListener("click", () => {
    const id = link.dataset.buildId;
    downloadCounts[id] = (Number(downloadCounts[id]) || 0) + 1;
    try { localStorage.setItem(downloadCountsKey, JSON.stringify(downloadCounts)); } catch {}
    const rowCount = link.querySelector(".build-download-count");
    if (rowCount) rowCount.textContent = downloadCounts[id];
    const seasonCard = groups.querySelector(`.season-card[data-season="${CSS.escape(buildDialog.dataset.season || "")}"][data-chapter="${CSS.escape(buildDialog.dataset.chapter || "")}"]`);
    if (seasonCard) {
      const seasonCount = seasonCard.querySelector(".season-download-count b");
      if (seasonCount) seasonCount.textContent = builds.filter((build) => build.season === seasonCard.dataset.season && chapterForBuild(build) === seasonCard.dataset.chapter).reduce((total, build) => total + (Number(downloadCounts[buildId(build)]) || 0), 0);
    }
    document.querySelector("#total-download-count").textContent = totalDownloadCount();
  }));
}

function renderSeasons(filtered) {
  const query = search.value.trim().toLowerCase();
  groups.innerHTML = chapterOrder.map((chapterName) => {
    const chapterBuilds = filtered.filter((build) => chapterForBuild(build) === chapterName);
    const seasons = [...new Set(builds.filter((build) => chapterForBuild(build) === chapterName).map((build) => build.season))]
      .sort((a, b) => seasonOrder(a) - seasonOrder(b));
    const cards = seasons.filter((season) => {
      const seasonBuilds = chapterBuilds.filter((build) => build.season === season);
      return seasonBuilds.length > 0 || !query;
    }).map((season, index) => {
      const seasonBuilds = chapterBuilds.filter((build) => build.season === season);
      if (!seasonBuilds.length) return "";
      const title = season === "Chapter 2 Remix" ? "Remix" : season.replace("Chapter 2 ", "");
      const artwork = seasonArtwork[`${season === "Chapter 2 Remix" ? "Chapter 2" : chapterName}|${season}`];
      const dataChapter = chapterName;
      return `<button class="season-card" data-index="${index % 9}" data-chapter="${escapeHtml(dataChapter)}" data-season="${escapeHtml(season)}"${artwork ? ` style="--season-art: url('${escapeHtml(artwork)}')"` : ""}>
        <span class="card-copy"><strong>${escapeHtml(title)}</strong><span class="card-meta"><span>↓ <b>${seasonBuilds.length}</b> ${escapeHtml(textAt("archive.buildsSuffix", "builds"))}</span><span class="season-download-count">↓ <b>${seasonBuilds.reduce((total, build) => total + (Number(downloadCounts[buildId(build)]) || 0), 0)}</b></span></span></span>
      </button>`;
    }).join("");
    if (!cards) return "";
    return `<section class="chapter-section"><div class="chapter-heading"><h2>${chapterName}</h2><span>${seasons.filter((season) => chapterBuilds.some((build) => build.season === season)).length} ${escapeHtml(textAt("archive.seasonsSuffix", "seasons"))}</span></div><div class="season-grid">${cards}</div></section>`;
  }).join("");

  groups.querySelectorAll(".season-card").forEach((card) => card.addEventListener("click", () => {
    openSeason(card.dataset.chapter, card.dataset.season);
  }));
}

function openSeason(chapterName, season) {
  const items = builds.filter((build) => chapterForBuild(build) === chapterName && build.season === season && isMatch(build));
  dialogTitle.textContent = `${chapterName} · ${season === "Chapter 2 Remix" ? "Remix" : season.replace("Chapter 2 ", "")}`;
  buildDialog.dataset.chapter = chapterName;
  buildDialog.dataset.season = season;
  dialogSubtitle.textContent = `${items.length} ${textAt(items.length === 1 ? "archive.archivedOne" : "archive.archivedMany", items.length === 1 ? "archived build" : "archived builds")}`;
  dialogBuilds.innerHTML = items.length
    ? `<div class="version-list">${renderRows(items)}</div>`
    : `<div class="empty-state">${escapeHtml(textAt("archive.emptySearch", "No builds match the current filters."))}</div>`;
  bindDownloadCounts(dialogBuilds);
  buildModal.hidden = false;
  document.body.classList.add("modal-open");
  buildModal.querySelector(".dialog-close").focus();
}

function closeSeason() {
  buildModal.hidden = true;
  document.body.classList.remove("modal-open");
}

buildModal.querySelectorAll("[data-close-modal]").forEach((button) => button.addEventListener("click", closeSeason));

function closeWelcome() {
  welcomeModal.hidden = true;
  document.body.classList.remove("modal-open");
  try { sessionStorage.setItem(welcomeSeenKey, "1"); } catch {}
}

welcomeModal.querySelectorAll("[data-close-welcome]").forEach((button) => button.addEventListener("click", closeWelcome));
document.querySelector("#welcome-primary").addEventListener("click", () => {
  const project = welcomeModal.dataset.project || "Apex";
  closeWelcome();
  openProject(project);
});

function render() {
  const filtered = builds.filter(isMatch);
  document.querySelector("#build-count").textContent = builds.length;
  document.querySelector("#result-count").textContent = filtered.length;
  if (activeView === "seasons") {
    groups.hidden = false;
    versionPanel.hidden = true;
    renderSeasons(filtered);
  } else {
    groups.hidden = true;
    versionPanel.hidden = false;
    const page = filtered.slice(0, visibleCount);
    versionPanel.innerHTML = `<div class="panel-heading"><h2>${escapeHtml(textAt("archive.versionsTitle", "All iOS versions"))}</h2><span>${filtered.length} ${escapeHtml(textAt("archive.buildsSuffix", "builds"))}</span></div><div class="version-list">${renderRows(page)}</div>${filtered.length > visibleCount ? `<button class="load-more" id="load-more">${escapeHtml(textAt("archive.loadMoreButton", "Load more builds"))}</button>` : ""}`;
    bindDownloadCounts(versionPanel);
    document.querySelector("#load-more")?.addEventListener("click", () => { visibleCount += 36; render(); });
  }
}

document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => {
  activeView = button.dataset.view;
  visibleCount = 36;
  document.querySelectorAll("[data-view]").forEach((item) => item.classList.toggle("active", item === button));
  render();
}));
search.addEventListener("input", render);
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    search.focus();
  }
  if (event.key === "Escape" && document.activeElement === search) search.blur();
  if (event.key === "Escape" && !buildModal.hidden) closeSeason();
  if (event.key === "Escape" && !welcomeModal.hidden) closeWelcome();
});
applySiteContent();
render();
document.querySelector("#total-download-count").textContent = totalDownloadCount();

const buildsPage = document.querySelector("#builds-page");
const projectsPage = document.querySelector("#projects-page");
const aboutPage = document.querySelector("#about-page");
const projectDetailPage = document.querySelector("#project-detail-page");
const projectDetailTitle = document.querySelector("#project-detail-title");
const projectDetailSubtitle = document.querySelector("#project-detail-subtitle");
const showPage = (page) => {
  buildsPage.hidden = page !== "builds";
  projectsPage.hidden = page !== "projects";
  aboutPage.hidden = page !== "about";
  projectDetailPage.hidden = !page.startsWith("project:");
  document.querySelectorAll(".site-header nav [data-page]").forEach((item) => item.classList.toggle("nav-current", item.dataset.page === (page.startsWith("project:") ? "projects" : page)));
  location.hash = page.startsWith("project:") ? `project-${encodeURIComponent(page.slice(8).toLowerCase())}` : page === "builds" ? "archive" : page;
  window.scrollTo(0, 0);
};
document.querySelectorAll(".site-header nav [data-page]").forEach((link) => link.addEventListener("click", (event) => {
  event.preventDefault();
  showPage(link.dataset.page);
}));

projectsPage.querySelectorAll(".project-card[data-project]").forEach((card) => card.addEventListener("click", () => {
  openProject(card.dataset.project);
}));
function openProject(project) {
  const details = siteContent.projectsPage?.cards?.[project];
  projectDetailTitle.textContent = details?.title || project;
  projectDetailSubtitle.textContent = details?.platforms || "iOS Project";
  const body = details ? [
    details.detailTitle && `<h2>${escapeHtml(details.detailTitle)}</h2>`,
    details.detailDescription && `<p>${escapeHtml(details.detailDescription)}</p>`,
    details.buttonLabel && details.buttonUrl && `<a class="about-action" href="${escapeHtml(details.buttonUrl)}" target="_blank" rel="noreferrer">${escapeHtml(details.buttonLabel)}</a>`,
  ].filter(Boolean).join("") : "";
  projectDetailContent.innerHTML = body ? `<article class="about-card project-info">${body}</article>` : "";
  showPage(`project:${project}`);
}
document.querySelector("#project-back").addEventListener("click", () => showPage("projects"));

const projectHash = location.hash.match(/^#project-(apex|lyra|ezfn|era)$/i);
const initialPage = projectHash ? `project:${projectHash[1]}` : location.hash === "#projects" ? "projects" : location.hash === "#about" ? "about" : "builds";
if (projectHash) openProject(projectHash[1][0].toUpperCase() + projectHash[1].slice(1));
showPage(initialPage);
try {
  if (welcomeModal.dataset.enabled === "true" && sessionStorage.getItem(welcomeSeenKey) !== "1") {
    welcomeModal.hidden = false;
    document.body.classList.add("modal-open");
    welcomeModal.querySelector(".welcome-close").focus();
  }
} catch {
  if (welcomeModal.dataset.enabled === "true") {
    welcomeModal.hidden = false;
    document.body.classList.add("modal-open");
  }
}
