// Draws one project, the one named in the page's address, such as project.html?id=Falcon9.

const sectionTitles = { purpose: "Purpose", role: "Role", outcome: "Outcome", learned: "What I learned" };
const linkLabels = { live: "Live demo", repository: "Repository", demo: "Demo video" };

// Every screenshot has a small copy in images/small, under the same folder and file name with .webp added.
function smallCopyOf(image) {
  return `${image.src.replace("images/", "images/small/")}.webp`;
}

function drawScreenshots(images) {
  const smallPictures = images.map((image, index) => `
    <button type="button" aria-label="Show screenshot ${index + 1}"><img src="${smallCopyOf(image)}" alt="" /></button>`);
  return `
    <section class="screenshots" aria-label="Screenshots">
      <a class="full-size"><img /><span class="visually-hidden">, open full size</span></a>
      <button class="previous" type="button" aria-label="Previous screenshot">‹</button>
      <p class="position" aria-live="polite"></p>
      <button class="next" type="button" aria-label="Next screenshot">›</button>
      <div class="small-pictures">${smallPictures.join("")}</div>
    </section>`;
}

// Fills in the large picture and lets the buttons and the small pictures change it.
function startScreenshots(images) {
  const link = document.querySelector(".full-size");
  const picture = document.querySelector(".full-size img");
  const position = document.querySelector(".position");
  const row = document.querySelector(".small-pictures");
  const smallPictures = document.querySelectorAll(".small-pictures button");
  let current = 0;

  // Going past either end carries on from the other one.
  function show(index) {
    smallPictures[current].removeAttribute("aria-current");
    current = (index + images.length) % images.length;
    const chosen = smallPictures[current];
    chosen.setAttribute("aria-current", "true");

    link.href = images[current].src;
    picture.src = images[current].src;
    picture.alt = images[current].alt;
    position.textContent = `Screenshot ${current + 1} of ${images.length}`;
    // scrollIntoView() would also move the page when the row is below the screen.
    row.scrollLeft = chosen.offsetLeft - (row.clientWidth - chosen.clientWidth) / 2;
  }

  document.querySelector(".previous").addEventListener("click", () => show(current - 1));
  document.querySelector(".next").addEventListener("click", () => show(current + 1));
  smallPictures.forEach((button, index) => button.addEventListener("click", () => show(index)));
  show(0);
}

function drawFacts({ builtWith, links, documents }) {
  const linkNames = Object.keys(linkLabels).filter((name) => links[name]);
  return `
    <aside class="project-facts">
      ${builtWith.length > 0 ? `<h2>Built with</h2><p>${builtWith.join(", ")}</p>` : ""}
      ${linkNames.length > 0 ? "<h2>Links</h2>" : ""}
      ${linkNames.map((name) => `<a class="${name}-link" href="${links[name]}" target="_blank">${linkLabels[name]}</a>`).join("")}
      ${documents.length > 0 ? "<h2>Write-ups</h2>" : ""}
      ${documents.map(({ file, label }) => `<a href="viewer.html?doc=${file}">${label}</a>`).join("")}
    </aside>`;
}

function drawNeighbour(project, className, label) {
  return project ? `<a class="${className}" href="project.html?id=${project.id}"><span>${label}</span>${project.shortTitle}</a>` : "";
}

function drawProject(project, previous, next) {
  const sections = Object.entries(sectionTitles).map(([name, title]) => `
    <section><h2>${title}</h2><p>${project.description[name]}</p></section>`);
  return `
    <nav class="breadcrumb" aria-label="Breadcrumb"><a href="work.html">Work</a> / ${project.shortTitle}</nav>
    <h1>${project.title}</h1>
    <p class="project-summary">${project.summary}</p>
    <div class="labels">
      ${project.status === "in progress" ? '<span class="progress-label">In progress</span>' : ""}
      <span>${families[project.family]}</span>
      <span>${project.tag}</span>
    </div>
    <div class="screenshots-and-facts">${drawScreenshots(project.images)}${drawFacts(project)}</div>
    <div class="project-sections">${sections.join("")}</div>
    <nav class="other-projects" aria-label="Other projects">
      ${drawNeighbour(previous, "previous-project", "← Previous project")}
      <a class="all-work" href="work.html">All work</a>
      ${drawNeighbour(next, "next-project", "Next project →")}
    </nav>`;
}

async function showProject() {
  const projects = await loadProjects();
  const id = new URLSearchParams(location.search).get("id");
  const index = projects.findIndex((project) => project.id === id);
  const page = document.querySelector(".project-page");

  if (index === -1) {
    page.innerHTML = '<h1>There is no project at this address.</h1><p><a href="work.html">See all work</a></p>';
    return;
  }

  const project = projects[index];
  document.title = `${project.title} | Samuel Akuffo`;
  page.innerHTML = drawProject(project, projects[index - 1], projects[index + 1]);
  startScreenshots(project.images);
}

showProject();
