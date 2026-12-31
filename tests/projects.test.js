const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const repo = path.join(__dirname, "..");
const projectsFile = fs.readFileSync(path.join(repo, "data", "projects.json"), "utf8");

// Runs projects.js with a stand-in for the browser's fetch that answers with the given text.
function loadFrom(text, status = 200) {
  const response = { ok: status === 200, status, json: async () => JSON.parse(text) };
  const browser = { fetch: async () => response };
  vm.runInNewContext(fs.readFileSync(path.join(repo, "projects.js"), "utf8"), browser);
  return browser.loadProjects();
}

test("data/projects.json has no mistakes", async () => {
  const projects = await loadFrom(projectsFile);
  assert.ok(projects.length > 0);
});

test("every image and thumbnail file exists, with the same capitals", () => {
  for (const project of JSON.parse(projectsFile)) {
    const thumbnail = { src: `images/thumbnails/${project.id}.webp` };
    for (const { src } of [thumbnail, ...project.images]) {
      const file = path.join(repo, src);
      const folder = path.dirname(file);
      const found = fs.existsSync(folder) && fs.readdirSync(folder).includes(path.basename(file));
      assert.ok(found, `${project.id}: ${src} does not exist`);
    }
  }
});

function makeProject(id) {
  return {
    id,
    title: "A title",
    shortTitle: "Title",
    summary: "Text",
    category: "data",
    family: "data",
    tag: "SQL",
    status: "done",
    featured: false,
    description: { purpose: "Text", role: "Text", outcome: "Text", learned: "Text" },
    builtWith: ["SQL"],
    links: { live: "https://example.com" },
    documents: [{ file: "report.pdf", label: "Text" }],
    images: [
      { src: "images/1.png", alt: "Text" },
      { src: "images/2.png", alt: "Text" },
    ],
  };
}

// Each line makes one mistake in the second of two good projects and gives the message it should cause.
const mistakes = [
  [(project) => delete project.id, "Entry 2: id is missing"],
  [(project) => (project.id = "First"), "First: id is used by an earlier project"],
  [(project) => delete project.title, "Second: title is missing"],
  [(project) => delete project.shortTitle, "Second: shortTitle is missing"],
  [(project) => (project.summary = ""), "Second: summary is missing"],
  [(project) => (project.category = "dta"), 'Second: category "dta" is not one of'],
  [(project) => (project.family = "sofware"), 'Second: family "sofware" is not one of'],
  [(project) => (project.tag = "cloud"), 'Second: tag "cloud" is not one of'],
  [(project) => (project.status = "finished"), 'Second: status "finished" is not one of'],
  [(project) => (project.featured = "yes"), "Second: featured is not true or false"],
  [(project) => delete project.description, "Second: description.purpose is missing"],
  [(project) => delete project.description.learned, "Second: description.learned is missing"],
  [(project) => delete project.builtWith, "Second: builtWith is missing"],
  [(project) => (project.builtWith = "SQL"), "Second: builtWith is missing"],
  [(project) => delete project.links, "Second: links is missing"],
  [(project) => (project.links.website = "https://example.com"), "Second: links.website is not one of"],
  [(project) => (project.links.live = "example.com"), "Second: links.live does not start with https://"],
  [(project) => delete project.documents, "Second: documents is missing"],
  [(project) => delete project.documents[0].file, "Second: document 1 has no file"],
  [(project) => (project.documents[0].label = ""), "Second: document 1 has no label"],
  [(project) => delete project.images, "Second: images is missing or empty"],
  [(project) => (project.images = []), "Second: images is missing or empty"],
  [(project) => delete project.images[1].src, "Second: image 2 has no src"],
  [(project) => (project.images[1].alt = ""), "Second: image 2 has no alt"],
];

test("every mistake is reported with its project and field", async () => {
  for (const [makeMistake, message] of mistakes) {
    const projects = [makeProject("First"), makeProject("Second")];
    makeMistake(projects[1]);
    await assert.rejects(loadFrom(JSON.stringify(projects)), (error) => error.message.includes(message), message);
  }
});

test("a file that does not load stops with a message", async () => {
  await assert.rejects(loadFrom("", 404), /data\/projects\.json did not load \(status 404\)/);
});
