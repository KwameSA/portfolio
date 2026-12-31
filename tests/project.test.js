const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const repo = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(repo, file), "utf8");
const realProjects = JSON.parse(read("data/projects.json"));

function makeProject(id, changes = {}) {
  return {
    id,
    title: `${id} title`,
    shortTitle: `${id} short`,
    family: "data",
    status: "done",
    description: { purpose: "Text", role: "Text", outcome: "Text", learned: "Text" },
    builtWith: [],
    links: {},
    documents: [],
    images: ["1", "2", "3"].map((name) => ({ src: `images/${id}/${name}.png`, alt: `${id} picture ${name}` })),
    ...changes,
  };
}

// Stands in for one element on the page and remembers what the script does to it.
function makeElement() {
  const element = { attributes: {} };
  element.setAttribute = (name, value) => (element.attributes[name] = value);
  element.removeAttribute = (name) => delete element.attributes[name];
  element.addEventListener = (event, action) => (element[event] = action);
  return element;
}

// Runs project.js against a stand-in for the browser at the given address.
async function openProject(id, projects) {
  const elements = {};
  const smallPictures = (projects.find((project) => project.id === id)?.images ?? []).map(makeElement);
  const document = {
    querySelector: (name) => (elements[name] ??= makeElement()),
    querySelectorAll: () => smallPictures,
  };
  const browser = { URLSearchParams, location: { search: `?id=${id}` }, document, testProjects: projects };
  vm.runInNewContext(`${read("projects.js")}\nloadProjects = async () => testProjects;\n${read("project.js")}`, browser);
  await new Promise(setImmediate);

  return {
    title: document.title,
    drawn: elements[".project-page"].innerHTML,
    click: (name) => elements[name].click(),
    clickSmallPicture: (index) => smallPictures[index].click(),
    screenshot: () => ({
      src: elements[".full-size img"].src,
      alt: elements[".full-size img"].alt,
      opens: elements[".full-size"].href,
      position: elements[".position"].textContent,
      marked: smallPictures.flatMap((picture, index) => (picture.attributes["aria-current"] === "true" ? [index] : [])),
    }),
  };
}

test("the buttons and small pictures change the screenshot, its link, its count and its mark together", async () => {
  const page = await openProject("Second", [makeProject("First"), makeProject("Second")]);
  const expectScreenshot = (number) =>
    assert.deepStrictEqual(page.screenshot(), {
      src: `images/Second/${number}.png`,
      alt: `Second picture ${number}`,
      opens: `images/Second/${number}.png`,
      position: `Screenshot ${number} of 3`,
      marked: [number - 1],
    });

  expectScreenshot(1);
  page.click(".next");
  expectScreenshot(2);
  page.clickSmallPicture(2);
  expectScreenshot(3);
  page.click(".next");
  expectScreenshot(1);
  page.click(".previous");
  expectScreenshot(3);
});

test("each project links to the ones before and after it in the file", async () => {
  const projects = ["First", "Second", "Third"].map((id) => makeProject(id));
  const expected = { First: ["Second"], Second: ["First", "Third"], Third: ["Second"] };
  for (const [id, neighbours] of Object.entries(expected)) {
    const { drawn, title } = await openProject(id, projects);
    assert.deepStrictEqual([...drawn.matchAll(/project\.html\?id=(\w+)/g)].map((match) => match[1]), neighbours);
    assert.strictEqual(title, `${id} title | Samuel Akuffo`);
  }
});

test("built with, links and write-ups appear only when the project has them", async () => {
  const full = makeProject("Full", {
    status: "in progress",
    builtWith: ["SQL", "Python"],
    links: { repository: "https://example.com/code", live: "https://example.com/live" },
    documents: [{ file: "report.pdf", label: "Report" }],
  });
  const projects = [full, makeProject("Bare")];

  const { drawn } = await openProject("Full", projects);
  assert.match(drawn, /Built with<\/h2><p>SQL, Python</);
  assert.match(drawn, /href="https:\/\/example\.com\/live"[^>]*>Live demo<[\s\S]*href="https:\/\/example\.com\/code"[^>]*>Repository</);
  assert.match(drawn, /viewer\.html\?doc=report\.pdf">Report</);
  assert.match(drawn, />In progress</);

  const bare = (await openProject("Bare", projects)).drawn;
  for (const words of ["Built with", "Links", "Live demo", "Repository", "Demo video", "Write-ups", "In progress"]) {
    assert.ok(!bare.includes(words), words);
  }
});

test("an address that names no project says so and links to all work", async () => {
  const { drawn } = await openProject("Missing", [makeProject("First")]);
  assert.match(drawn, /There is no project at this address/);
  assert.match(drawn, /href="work\.html"/);
});

test("every small picture and write-up on every project page exists, with the same capitals", async () => {
  for (const { id, images } of realProjects) {
    const { drawn } = await openProject(id, realProjects);
    const smallPictures = [...drawn.matchAll(/src="(images\/small\/[^"]+)"/g)].map((match) => match[1]);
    const documents = [...drawn.matchAll(/viewer\.html\?doc=([^"]+)"/g)].map((match) => `files/${match[1]}`);
    assert.strictEqual(smallPictures.length, images.length);
    for (const name of [...smallPictures, ...documents]) {
      const file = path.join(repo, name);
      const folder = path.dirname(file);
      assert.ok(fs.existsSync(folder) && fs.readdirSync(folder).includes(path.basename(file)), `${id}: ${name} does not exist`);
    }
  }
});
