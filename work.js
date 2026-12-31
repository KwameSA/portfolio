// Draws the filters and the project cards on the Work page.
// Each filter is a link, and the page shows the kind of work named in its address, such as work.html?kind=cloud.

const filters = [
  { kind: "all", name: "All", phoneName: "All", includes: () => true },
  { kind: "software", name: families.software, phoneName: "Software", includes: (project) => project.family === "software" },
  { kind: "systems", name: families.systems, phoneName: "Systems", includes: (project) => project.family === "systems" },
  { kind: "data", name: families.data, phoneName: "Data", includes: (project) => project.family === "data" },
  { kind: "cloud", name: "Cloud", phoneName: "Cloud", includes: (project) => project.tag === "Cloud" },
];

function drawFilter(filter, chosen, projects) {
  const marked = filter === chosen ? 'aria-current="true"' : "";
  const count = projects.filter(filter.includes).length;
  return `
    <a href="work.html?kind=${filter.kind}" ${marked}>
      <span class="full-name">${filter.name}</span><span class="phone-name">${filter.phoneName}</span>&nbsp;(${count})
    </a>`;
}

function drawCard(project) {
  return `
    <article class="project-card ${project.featured ? "featured" : ""}">
      <img src="images/thumbnails/${project.id}.webp" alt="" loading="lazy" />
      <div class="card-text">
        <div class="card-labels">
          ${project.featured ? '<span class="featured-label">Featured</span>' : ""}
          ${project.status === "in progress" ? '<span class="progress-label">In progress</span>' : ""}
          <span>${project.tag}</span>
        </div>
        <h2><a href="project.html?id=${project.id}">${project.shortTitle}</a></h2>
        <p>${project.summary}</p>
        <span class="screenshot-count">${project.images.length} screenshots</span>
        <span class="read-project" aria-hidden="true">Read project →</span>
      </div>
    </article>`;
}

async function showWork() {
  const projects = await loadProjects();
  const kind = new URLSearchParams(location.search).get("kind");
  const chosen = filters.find((filter) => filter.kind === kind) ?? filters[0];

  document.querySelector(".work-filters").innerHTML = filters.map((filter) => drawFilter(filter, chosen, projects)).join("");
  document.querySelector(".project-cards").innerHTML = projects.filter(chosen.includes).map(drawCard).join("");
}

showWork();
