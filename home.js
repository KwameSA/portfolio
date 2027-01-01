// Fills in the project counts and the featured cards on the home page.

function drawFeaturedCard(project) {
  return `
    <article class="project-card">
      <img src="images/thumbnails/${project.id}.webp" alt="" loading="lazy" />
      <div class="card-text">
        <h3><a href="project.html?id=${project.id}">${project.shortTitle}</a></h3>
        <p>${project.summary}</p>
        <div class="labels">
          ${project.status === "in progress" ? '<span class="progress-label">In progress</span>' : ""}
          <span>${families[project.family]}</span>
          <span>${project.tag}</span>
        </div>
        <span class="read-project" aria-hidden="true">Read project →</span>
      </div>
    </article>`;
}

async function showHome() {
  const projects = await loadProjects();

  for (const count of document.querySelectorAll(".project-count")) {
    count.textContent = projects.filter((project) => project.family === count.dataset.family).length;
  }
  const featured = projects.filter((project) => project.featured);
  document.querySelector(".featured-cards").innerHTML = featured.map(drawFeaturedCard).join("");
}

showHome();
