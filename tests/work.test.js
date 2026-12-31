const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const repo = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(repo, file), "utf8");

const projects = [
  { id: "Shop", family: "software", tag: "Web app", featured: true, status: "in progress", images: [1, 2] },
  { id: "Network", family: "systems", tag: "Cloud", featured: false, status: "done", images: [1] },
  { id: "Forecast", family: "data", tag: "ML", featured: false, status: "done", images: [1] },
  { id: "Containers", family: "software", tag: "Cloud", featured: false, status: "done", images: [1] },
];

// Runs work.js against a stand-in for the browser and returns what it drew at the given address.
async function drawWork(search) {
  const drawn = { ".work-filters": {}, ".project-cards": {} };
  const browser = { URLSearchParams, location: { search }, document: { querySelector: (name) => drawn[name] } };
  vm.runInNewContext(`${read("projects.js")}\nloadProjects = async () => testProjects;\n${read("work.js")}`, { ...browser, testProjects: projects });
  await new Promise(setImmediate);

  const filterRow = drawn[".work-filters"].innerHTML;
  const cards = drawn[".project-cards"].innerHTML;
  return {
    cards,
    shown: [...cards.matchAll(/project\.html\?id=(\w+)/g)].map((match) => match[1]),
    marked: [...filterRow.matchAll(/\?kind=(\w+)" aria-current/g)].map((match) => match[1]),
    counts: Object.fromEntries([...filterRow.matchAll(/\?kind=(\w+)"[^(]+\((\d+)\)/g)].map((match) => [match[1], Number(match[2])])),
  };
}

test("each filter shows its own projects, in the file's order, and is the one marked", async () => {
  const expected = {
    all: ["Shop", "Network", "Forecast", "Containers"],
    software: ["Shop", "Containers"],
    systems: ["Network"],
    data: ["Forecast"],
    cloud: ["Network", "Containers"],
  };
  for (const [kind, ids] of Object.entries(expected)) {
    const page = await drawWork(`?kind=${kind}`);
    assert.deepStrictEqual(page.shown, ids);
    assert.deepStrictEqual(page.marked, [kind]);
  }
});

test("an address with no kind, or one that does not exist, shows everything", async () => {
  for (const search of ["", "?kind=clowd"]) {
    const page = await drawWork(search);
    assert.strictEqual(page.shown.length, projects.length);
    assert.deepStrictEqual(page.marked, ["all"]);
  }
});

test("the counts cover every project, whichever filter is chosen", async () => {
  const page = await drawWork("?kind=data");
  assert.deepStrictEqual(page.counts, { all: 4, software: 2, systems: 1, data: 1, cloud: 2 });
});

test("only the projects that are featured or in progress say so", async () => {
  const { cards } = await drawWork("");
  assert.strictEqual(cards.split(">Featured<").length - 1, 1);
  assert.strictEqual(cards.split(">In progress<").length - 1, 1);
});
