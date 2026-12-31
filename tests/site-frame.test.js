const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const repo = path.join(__dirname, "..");
const siteAddress = "https://example.com/portfolio/";

// Runs site-frame.js against a stand-in for the browser and returns what it drew.
function drawPage({ section = null, savedTheme = null, storageBlocked = false } = {}) {
  const elements = {};
  const themeClasses = new Set();
  const saved = { theme: savedTheme };
  let pressThemeButton;

  const browser = {
    URL,
    HTMLElement: class {
      getAttribute() {
        return section;
      }
      querySelector() {
        return { addEventListener: (event, action) => (pressThemeButton = action) };
      }
    },
    customElements: { define: (name, element) => (elements[name] = element) },
    localStorage: {
      getItem(key) {
        if (storageBlocked) throw new Error("storage is blocked");
        return saved[key];
      },
      setItem: (key, value) => (saved[key] = value),
    },
    document: {
      currentScript: { src: `${siteAddress}site-frame.js` },
      documentElement: {
        classList: {
          add: (name) => themeClasses.add(name),
          remove: (name) => themeClasses.delete(name),
          toggle: (name) => (themeClasses.delete(name) ? false : Boolean(themeClasses.add(name))),
        },
      },
    },
  };

  try {
    vm.runInNewContext(fs.readFileSync(path.join(repo, "site-frame.js"), "utf8"), browser);
  } catch (error) {
    if (!storageBlocked) throw error;
  }

  const draw = (name) => {
    const element = new elements[name]();
    element.connectedCallback();
    return element.innerHTML;
  };
  return { header: draw("site-header"), footer: draw("site-footer"), isDark: () => !themeClasses.has("light-theme"), saved, pressThemeButton: () => pressThemeButton() };
}

test("every header link is a full address to a file in the repo", () => {
  const links = [...drawPage().header.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  assert.ok(links.length > 0);
  for (const link of links) {
    assert.ok(link.startsWith(siteAddress), `${link} would break on a page in a subfolder`);
    const file = link.slice(siteAddress.length).split("#")[0];
    assert.ok(fs.existsSync(path.join(repo, file)), `${file} does not exist`);
  }
});

test("only the page's own section is marked in the menu", () => {
  const marked = (header) => [...header.matchAll(/aria-current="true">([^<]+)</g)].map((match) => match[1]);
  assert.deepStrictEqual(marked(drawPage({ section: "documents" }).header), ["Documents"]);
  assert.deepStrictEqual(marked(drawPage().header), []);
});

test("a section that is not in the menu stops with a message", () => {
  assert.throws(() => drawPage({ section: "documnets" }), /section="documnets"/);
});

test("the theme is dark unless the visitor saved light", () => {
  assert.strictEqual(drawPage().isDark(), true);
  assert.strictEqual(drawPage({ savedTheme: "dark" }).isDark(), true);
  assert.strictEqual(drawPage({ savedTheme: "light" }).isDark(), false);
});

test("the theme button switches the theme and saves the choice", () => {
  const page = drawPage();
  page.pressThemeButton();
  assert.strictEqual(page.isDark(), false);
  assert.strictEqual(page.saved.theme, "light");
  page.pressThemeButton();
  assert.strictEqual(page.isDark(), true);
  assert.strictEqual(page.saved.theme, "dark");
});

test("a browser that blocks storage still gets the header and the dark theme", () => {
  const page = drawPage({ storageBlocked: true });
  assert.match(page.header, /Documents/);
  assert.strictEqual(page.isDark(), true);
});
