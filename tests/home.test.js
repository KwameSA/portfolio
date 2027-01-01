const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const repo = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(repo, file), "utf8");
const homePage = read("index.html");

const projects = [
  { id: "Shop", family: "software", featured: true, status: "in progress" },
  { id: "Network", family: "systems", featured: false, status: "done" },
  { id: "Forecast", family: "data", featured: true, status: "done" },
  { id: "Containers", family: "software", featured: false, status: "done" },
];

// Runs home.js against a stand-in for the browser that holds the counts written in index.html.
async function drawHome() {
  const counts = [...homePage.matchAll(/data-family="(\w*)"/g)].map((match) => ({ dataset: { family: match[1] } }));
  const featuredCards = {};
  const document = { querySelectorAll: () => counts, querySelector: () => featuredCards };
  vm.runInNewContext(`${read("projects.js")}\nloadProjects = async () => testProjects;\n${read("home.js")}`, { document, testProjects: projects });
  await new Promise(setImmediate);
  return { counts: Object.fromEntries(counts.map((count) => [count.dataset.family, count.textContent])), cards: featuredCards.innerHTML };
}

test("each kind of work shows how many projects it has", async () => {
  const { counts } = await drawHome();
  assert.deepStrictEqual(counts, { software: 2, systems: 1, data: 1 });
});

test("each kind of work opens the Work page on the same kind it counts", () => {
  const pairs = [...homePage.matchAll(/\?kind=(\w+)"[\s\S]*?data-family="(\w*)"/g)];
  assert.strictEqual(pairs.length, 3);
  for (const [, kind, family] of pairs) assert.strictEqual(kind, family);
});

test("only the featured projects have cards, in the file's order", async () => {
  const { cards } = await drawHome();
  const shown = [...cards.matchAll(/project\.html\?id=(\w+)/g)].map((match) => match[1]);
  assert.deepStrictEqual(shown, ["Shop", "Forecast"]);
  assert.strictEqual(cards.split(">In progress<").length - 1, 1);
});

test("the photo and the link preview picture exist, with the same capitals", () => {
  const preview = homePage.match(/og:image" content="https:\/\/kwamesa\.github\.io\/portfolio\/([^"]+)"/)[1];
  const photo = homePage.match(/<img src="([^"]+)"/)[1];
  const pictures = fs.readdirSync(path.join(repo, "images")).map((name) => `images/${name}`);
  for (const file of [preview, photo]) assert.ok(pictures.includes(file), `${file} does not exist`);
});
