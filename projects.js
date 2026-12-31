// Loads data/projects.json and checks it, so a page never shows a project with a mistake in it.
// Load this file before any script that calls loadProjects().

const categories = ["systems", "development", "data", "cloud"];
const families = {
  software: "Software and AI engineering",
  systems: "Systems analysis and architecture",
  data: "Data and analytics",
};
const tags = ["AI", "Analytics", "Cloud", "Data modeling", "Framework", "Full stack", "ML", "Python", "Security", "SQL", "Time series", "Web app"];
const statuses = ["done", "in progress"];
const descriptionSections = ["purpose", "role", "outcome", "learned"];
const linkNames = ["repository", "live", "demo"];

// Returns the list of projects in the order they appear in the file.
// Throws an error that names every project and field that needs fixing.
async function loadProjects() {
  const response = await fetch("data/projects.json");
  if (!response.ok) throw new Error(`data/projects.json did not load (status ${response.status}).`);

  const projects = await response.json();
  const mistakes = findMistakes(projects);
  if (mistakes.length > 0) throw new Error(`Fix data/projects.json.\n${mistakes.join("\n")}`);
  return projects;
}

function findMistakes(projects) {
  const mistakes = [];
  const usedIds = new Set();

  projects.forEach((project, index) => {
    const name = project.id || `Entry ${index + 1}`;
    const expect = (isRight, problem) => {
      if (!isRight) mistakes.push(`${name}: ${problem}`);
    };

    expect(project.id, "id is missing");
    expect(!usedIds.has(project.id), "id is used by an earlier project");
    usedIds.add(project.id);

    expect(project.title, "title is missing");
    expect(project.shortTitle, "shortTitle is missing");
    expect(project.summary, "summary is missing");
    expect(categories.includes(project.category), `category "${project.category}" is not one of ${categories.join(", ")}`);
    expect(project.family in families, `family "${project.family}" is not one of ${Object.keys(families).join(", ")}`);
    expect(tags.includes(project.tag), `tag "${project.tag}" is not one of ${tags.join(", ")}`);
    expect(statuses.includes(project.status), `status "${project.status}" is not one of ${statuses.join(", ")}`);
    expect(typeof project.featured === "boolean", "featured is not true or false");

    for (const section of descriptionSections) {
      expect(project.description?.[section], `description.${section} is missing`);
    }

    expect(Array.isArray(project.builtWith), "builtWith is missing, write [] when no tools are named");

    expect(project.links, "links is missing, write {} when there are none");
    for (const [linkName, address] of Object.entries(project.links ?? {})) {
      expect(linkNames.includes(linkName), `links.${linkName} is not one of ${linkNames.join(", ")}`);
      expect(address.startsWith("https://"), `links.${linkName} does not start with https://`);
    }

    expect(project.documents, "documents is missing, write [] when there are none");
    for (const [position, { file, label }] of (project.documents ?? []).entries()) {
      expect(file, `document ${position + 1} has no file`);
      expect(label, `document ${position + 1} has no label`);
    }

    expect(project.images?.length > 0, "images is missing or empty");
    for (const [position, image] of (project.images ?? []).entries()) {
      expect(image.src, `image ${position + 1} has no src`);
      expect(image.alt, `image ${position + 1} has no alt`);
    }
  });

  return mistakes;
}
