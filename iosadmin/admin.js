const TARGET_REPO = "Strangeriscool/iOS-Fortnite-builds";
const TARGET_FILE = "builds.js";
const SITE_FILE = "site-content.js";
const API_ROOT = "https://api.github.com";
const form = document.querySelector("#build-form");
const connectForm = document.querySelector("#connect-form");
const notice = document.querySelector("#notice");
const rows = document.querySelector("#build-rows");
let token = "";
let builds = [];
let fileSha = "";
let branch = "main";
let dirty = false;
let siteDirty = false;
let siteContent = {};
let siteTemplate = {};
let siteFileSha = "";

const $ = (selector) => document.querySelector(selector);
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const clone = (value) => JSON.parse(JSON.stringify(value));
const getPath = (object, path) => path.split(".").reduce((value, key) => value?.[key], object);
const setPath = (object, path, value) => {
  const keys = path.split(".");
  const last = keys.pop();
  const target = keys.reduce((value, key) => value[key] ||= {}, object);
  target[last] = value;
};
const siteFields = [
  { title: "Site identity", fields: [
    ["Browser tab title", "documentTitle", "text"], ["Browser description", "metaDescription", "textarea"],
    ["Brand name", "brand.main", "text"], ["Brand subtitle", "brand.tagline", "text"], ["Brand image path or URL", "brand.image", "image"],
  ] },
  { title: "Navigation", fields: [["Builds link", "nav.builds", "text"], ["Projects link", "nav.projects", "text"], ["About link", "nav.about", "text"]] },
  { title: "Archive page", fields: [
    ["Page title", "archive.title", "text"], ["Intro text", "archive.description", "textarea"], ["Build count label", "archive.summaryLabel", "text"],
    ["Total downloads label", "archive.totalDownloadsLabel", "text"], ["Search accessibility label", "archive.searchLabel", "text"], ["Search placeholder", "archive.searchPlaceholder", "text"],
    ["Seasons tab", "archive.seasonsTab", "text"], ["Versions tab", "archive.versionsTab", "text"], ["Versions list title", "archive.versionsTitle", "text"],
    ["Builds suffix", "archive.buildsSuffix", "text"], ["Seasons suffix", "archive.seasonsSuffix", "text"], ["Season popup heading", "archive.dialogKicker", "text"],
    ["Single build count text", "archive.archivedOne", "text"], ["Multiple build count text", "archive.archivedMany", "text"], ["Missing event text", "archive.noEvent", "text"],
    ["Download button", "archive.downloadButton", "text"], ["Load more button", "archive.loadMoreButton", "text"], ["Empty search message", "archive.emptySearch", "textarea"], ["Archive legal note", "archive.legal", "textarea"],
  ] },
  { title: "Welcome popup", fields: [
    ["Show popup on launch", "popup.enabled", "checkbox"], ["Background image path or URL", "popup.image", "image"], ["Small heading", "popup.kicker", "text"],
    ["Main heading", "popup.title", "text"], ["Description", "popup.description", "textarea"], ["Main button text", "popup.primaryLabel", "text"],
    ["Main button opens project", "popup.primaryProject", "project"], ["Dismiss button text", "popup.dismissLabel", "text"],
  ] },
  { title: "Season images", fields: Object.entries(siteTemplate.images?.seasons || {}).map(([season, path]) => [`${season} artwork`, `images.seasons.${season}`, "image"]) },
  { title: "Projects page", fields: [["Page title", "projectsPage.title", "text"], ["Intro text", "projectsPage.description", "textarea"]] },
  ...["Apex", "Lyra", "EZFN", "Era"].map((project) => ({ title: `${project} project`, fields: [
    ["Card title", `projectsPage.cards.${project}.title`, "text"], ["Platforms shown on card", `projectsPage.cards.${project}.platforms`, "text"],
    ["Card image path or URL", `projectsPage.cards.${project}.image`, "image"], ["Image description", `projectsPage.cards.${project}.alt`, "text"],
    ["Detail heading", `projectsPage.cards.${project}.detailTitle`, "text"], ["Detail description", `projectsPage.cards.${project}.detailDescription`, "textarea"],
    ["Detail button text", `projectsPage.cards.${project}.buttonLabel`, "text"], ["Detail button URL", `projectsPage.cards.${project}.buttonUrl`, "text"],
  ] })),
  { title: "About page", fields: [
    ["Page title", "about.title", "text"], ["Intro text", "about.description", "textarea"], ["Credits heading", "about.creditsTitle", "text"], ["Credits intro", "about.creditsIntro", "textarea"],
    ...[0, 1, 2].flatMap((index) => [[`Credit ${index + 1} name`, `about.credits.${index}.name`, "text"], [`Credit ${index + 1} builds`, `about.credits.${index}.builds`, "text"]]),
    ["Issues heading", "about.issuesTitle", "text"], ["Issues text", "about.issuesDescription", "textarea"], ["Issues button", "about.issuesButton", "text"], ["Issues URL", "about.issuesUrl", "text"],
    ["Support heading", "about.supportTitle", "text"], ["Support text", "about.supportDescription", "textarea"], ["Support prompt", "about.supportPrompt", "text"], ["Support handle", "about.supportHandle", "text"],
    ["Other builds heading", "about.otherTitle", "text"], ["Other builds text", "about.otherDescription", "textarea"], ["Other builds button", "about.otherButton", "text"], ["Other builds URL", "about.otherUrl", "text"],
    ["Unofficial archive note", "about.disclaimer", "textarea"],
  ] },
];
function setNotice(message, type = "info") {
  notice.hidden = !message;
  notice.className = `notice ${type}`;
  notice.textContent = message;
}
function authHeaders() {
  return { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28" };
}
async function github(path, options = {}) {
  const response = await fetch(`${API_ROOT}${path}`, { ...options, headers: { ...authHeaders(), ...(options.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `GitHub returned ${response.status}`);
  return data;
}
function parseBuilds(source) {
  const match = source.match(/window\.FORTNITE_BUILDS\s*=\s*(\[[\s\S]*\])\s*;?/);
  if (!match) throw new Error(`Couldn't find window.FORTNITE_BUILDS in ${TARGET_FILE}.`);
  const parsed = JSON.parse(match[1]);
  if (!Array.isArray(parsed)) throw new Error("The build data isn't a list.");
  return parsed;
}
function decodeBase64(value) {
  const binary = atob(value.replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
function encodeBase64(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  return btoa(binary);
}
async function loadBuildFile() {
  const file = await github(`/repos/${TARGET_REPO}/contents/${TARGET_FILE}?ref=${encodeURIComponent(branch)}`);
  if (!file.content || file.encoding !== "base64") throw new Error("GitHub didn't return a base64 build file.");
  builds = parseBuilds(decodeBase64(file.content));
  fileSha = file.sha;
  dirty = false;
  render();
}
function parseAssignedObject(source, name) {
  const match = source.match(new RegExp(`window\\.${name}\\s*=\\s*(\\{[\\s\\S]*?\\});`));
  if (!match) return null;
  return JSON.parse(match[1]);
}
async function loadSiteFile() {
  const file = await github(`/repos/${TARGET_REPO}/contents/${SITE_FILE}?ref=${encodeURIComponent(branch)}`);
  if (!file.content || file.encoding !== "base64") throw new Error(`GitHub didn't return ${SITE_FILE}.`);
  const source = decodeBase64(file.content);
  siteTemplate = parseAssignedObject(source, "FORTNITE_SITE_TEMPLATE") || parseAssignedObject(source, "FORTNITE_SITE_CONTENT");
  siteContent = parseAssignedObject(source, "FORTNITE_SITE_CONTENT") || clone(siteTemplate || {});
  if (!siteTemplate || !siteContent) throw new Error(`Couldn't read the site content in ${SITE_FILE}.`);
  const seasonImageGroup = siteFields.find((group) => group.title === "Season images");
  seasonImageGroup.fields = Object.keys(siteTemplate.images?.seasons || {}).map((season) => [`${season} artwork`, `images.seasons.${season}`, "image"]);
  siteFileSha = file.sha;
  siteDirty = false;
  renderSiteFields();
}
function renderSiteFields() {
  $("#site-content-groups").innerHTML = siteFields.map((group, groupIndex) => `<details class="content-group" ${groupIndex < 2 ? "open" : ""}><summary>${escapeHtml(group.title)}</summary><div class="content-fields">${group.fields.map(([label, path, type]) => {
    const id = `content-${path.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;
    const value = getPath(siteContent, path);
    const safeValue = escapeHtml(value ?? "");
    let control;
    if (type === "checkbox") control = `<input id="${id}" data-content-path="${escapeHtml(path)}" type="checkbox" ${value ? "checked" : ""}/>`;
    else if (type === "textarea") control = `<textarea id="${id}" data-content-path="${escapeHtml(path)}" rows="3">${safeValue}</textarea>`;
    else if (type === "project") control = `<select id="${id}" data-content-path="${escapeHtml(path)}"><option>Apex</option><option>Lyra</option><option>EZFN</option><option>Era</option></select>`;
    else control = `<input id="${id}" data-content-path="${escapeHtml(path)}" type="text" value="${safeValue}" placeholder="${type === "image" ? "assets/file.png or https://…" : ""}"/>`;
    return `<label class="content-field ${type === "checkbox" ? "checkbox-field" : ""}" for="${id}"><span>${escapeHtml(label)}</span>${control}</label>`;
  }).join("")}</div></details>`).join("");
  for (const select of document.querySelectorAll('#site-content-groups select[data-content-path]')) select.value = getPath(siteContent, select.dataset.contentPath) || "Apex";
  $("#site-content-status").textContent = siteDirty ? "Unsaved website content changes." : "Changes are drafts until saved to GitHub.";
  $("#save-site-content").disabled = !siteDirty || !token;
}
$("#site-content-groups").addEventListener("input", handleSiteFieldChange);
$("#site-content-groups").addEventListener("change", handleSiteFieldChange);
function handleSiteFieldChange(event) {
  const control = event.target.closest("[data-content-path]");
  if (!control) return;
  setPath(siteContent, control.dataset.contentPath, control.type === "checkbox" ? control.checked : control.value);
  siteDirty = true;
  $("#site-content-status").textContent = "Unsaved website content changes.";
  $("#save-site-content").disabled = !token;
}
$("#restore-template").addEventListener("click", () => {
  if (!window.confirm("Restore all website text and images to the original template?")) return;
  siteContent = clone(siteTemplate);
  siteDirty = true;
  renderSiteFields();
});
connectForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  token = $("#token").value.trim();
  if (!token) return;
  setNotice("Connecting and loading archive data…");
  try {
    await Promise.all([loadBuildFile(), loadSiteFile()]);
    $("#connection-state").textContent = "Connected to archive";
    $("#connection-dot").classList.add("connected");
    $("#connect-panel").classList.add("connected-panel");
    $("#workspace").hidden = false;
    $("#branch-name").textContent = branch;
    setNotice(`Loaded ${builds.length} builds and website content from ${TARGET_REPO}.`, "success");
  } catch (error) {
    token = "";
    $("#token").value = "";
    setNotice(`${error.message} Check that the token has Contents read and write access to ${TARGET_REPO}.`, "error");
  }
});

function render() {
  const query = $("#filter-builds").value.trim().toLowerCase();
  const visible = builds.map((build, index) => ({ build, index })).filter(({ build }) => `${build.name} ${build.version} ${build.chapter} ${build.season} ${build.event} ${build.cl}`.toLowerCase().includes(query));
  rows.innerHTML = visible.map(({ build, index }) => `<tr>
    <td><strong>${escapeHtml(build.name)}</strong><small>Version ${escapeHtml(build.version)}</small></td>
    <td>${escapeHtml(build.chapter)}<small>${escapeHtml(build.season)}</small></td>
    <td>${!build.event || build.event === "Archive build" || build.event === "—" ? "No event" : escapeHtml(build.event)}</td>
    <td>${escapeHtml(build.cl)}</td>
    <td class="row-actions"><button class="quiet" data-edit="${index}">Edit</button><button class="danger" data-delete="${index}">Delete</button></td>
  </tr>`).join("");
  $("#empty-state").hidden = visible.length > 0;
  $("#build-total").textContent = builds.length;
  $("#chapter-total").textContent = new Set(builds.map((build) => build.chapter)).size;
  $("#commit-changes").disabled = !dirty || !token;
}

function readBuildForm() {
  return {
    name: $("#build-name").value.trim(),
    version: $("#build-version").value.trim(),
    chapter: $("#build-chapter").value,
    season: $("#build-season").value.trim(),
    cl: $("#build-cl").value.trim() || "—",
    event: $("#build-event").value.trim() || "Archive build",
    url: $("#build-url").value.trim(),
  };
}
function clearForm() {
  form.reset();
  $("#edit-index").value = "";
  $("#form-title").textContent = "Add a build";
  $("#save-build").textContent = "Add build";
  $("#cancel-edit").hidden = true;
}
function editBuild(index) {
  const build = builds[index];
  if (!build) return;
  $("#edit-index").value = index;
  $("#build-name").value = build.name || "";
  $("#build-version").value = build.version || "";
  const chapterSelect = $("#build-chapter");
  if (![...chapterSelect.options].some((option) => option.value === build.chapter)) chapterSelect.add(new Option(build.chapter, build.chapter));
  chapterSelect.value = build.chapter || "Chapter 1";
  $("#build-season").value = build.season || "";
  $("#build-cl").value = build.cl || "";
  $("#build-event").value = build.event === "Archive build" ? "" : (build.event || "");
  $("#build-url").value = build.url || "";
  $("#form-title").textContent = "Edit build";
  $("#save-build").textContent = "Update build";
  $("#cancel-edit").hidden = false;
  $("#build-name").focus();
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!token) return setNotice("Connect to GitHub before editing builds.", "error");
  const build = readBuildForm();
  const editing = $("#edit-index").value;
  if (editing === "") builds.unshift(build);
  else builds[Number(editing)] = build;
  dirty = true;
  clearForm();
  render();
  $("#form-message").textContent = "Unsaved changes";
});
$("#cancel-edit").addEventListener("click", clearForm);
$("#filter-builds").addEventListener("input", render);
$("#reload-data").addEventListener("click", async () => {
  if ((dirty || siteDirty) && !window.confirm("Discard your unsaved edits and reload the latest archive data and website content?")) return;
  try {
    await Promise.all([loadBuildFile(), loadSiteFile()]);
    setNotice(`Reloaded ${builds.length} builds and website content from GitHub.`, "success");
    $("#form-message").textContent = "";
  } catch (error) { setNotice(error.message, "error"); }
});
rows.addEventListener("click", (event) => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");
  if (editButton) editBuild(Number(editButton.dataset.edit));
  if (deleteButton) {
    const index = Number(deleteButton.dataset.delete);
    if (!builds[index]) return;
    if (!window.confirm(`Delete ${builds[index].name}? This takes effect only after you commit the changes.`)) return;
    builds.splice(index, 1);
    dirty = true;
    render();
  }
});

$("#commit-changes").addEventListener("click", async () => {
  if (!dirty || !token) return;
  const button = $("#commit-changes");
  button.disabled = true;
  button.textContent = "Committing…";
  try {
    const latest = await github(`/repos/${TARGET_REPO}/contents/${TARGET_FILE}?ref=${encodeURIComponent(branch)}`);
    if (latest.sha !== fileSha) throw new Error("The archive changed since you loaded it. Reload the data and reapply your edits to avoid overwriting someone else's changes.");
    const source = `window.FORTNITE_BUILDS = ${JSON.stringify(builds)};\n`;
    const result = await github(`/repos/${TARGET_REPO}/contents/${TARGET_FILE}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Update iOS Fortnite build archive", content: encodeBase64(source), sha: fileSha, branch }),
    });
    fileSha = result.content.sha;
    dirty = false;
    $("#form-message").textContent = `Committed ${result.commit.sha.slice(0, 7)}`;
    setNotice("Archive changes committed successfully.", "success");
  } catch (error) {
    setNotice(error.message, "error");
  } finally {
    button.textContent = "Commit changes";
    render();
  }
});

$("#save-site-content").addEventListener("click", async () => {
  if (!siteDirty || !token) return;
  const button = $("#save-site-content");
  button.disabled = true;
  button.textContent = "Saving…";
  try {
    const latest = await github(`/repos/${TARGET_REPO}/contents/${SITE_FILE}?ref=${encodeURIComponent(branch)}`);
    if (latest.sha !== siteFileSha) throw new Error("The website content changed since you loaded it. Reload and reapply your edits to avoid overwriting someone else's changes.");
    const source = `window.FORTNITE_SITE_TEMPLATE = ${JSON.stringify(siteTemplate, null, 2)};\nwindow.FORTNITE_SITE_CONTENT = ${JSON.stringify(siteContent, null, 2)};\n`;
    const result = await github(`/repos/${TARGET_REPO}/contents/${SITE_FILE}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Update iOS archive website content", content: encodeBase64(source), sha: siteFileSha, branch }),
    });
    siteFileSha = result.content.sha;
    siteDirty = false;
    $("#site-content-status").textContent = `Saved in commit ${result.commit.sha.slice(0, 7)}. The live site may take a few minutes to rebuild.`;
    setNotice("Website content saved successfully.", "success");
  } catch (error) {
    $("#site-content-status").textContent = "Website content was not saved.";
    setNotice(error.message, "error");
  } finally {
    button.textContent = "Save site content";
    button.disabled = !siteDirty || !token;
  }
});

window.addEventListener("beforeunload", (event) => {
  if (dirty || siteDirty) { event.preventDefault(); event.returnValue = ""; }
});
