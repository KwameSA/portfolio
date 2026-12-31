const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const repo = path.join(__dirname, "..");
const styles = fs
  .readdirSync(repo)
  .filter((file) => file.endsWith(".css"))
  .map((file) => fs.readFileSync(path.join(repo, file), "utf8"))
  .join("\n");

function coloursIn(css) {
  return Object.fromEntries([...css.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2]]));
}

const [fixedList, darkList] = [...styles.matchAll(/:root \{([^}]+)\}/g)].map((match) => coloursIn(match[1]));
const lightList = coloursIn(styles.match(/\.light-theme \{([^}]+)\}/)[1]);
const themes = { dark: { ...fixedList, ...darkList }, light: { ...fixedList, ...lightList } };

// The WCAG contrast ratio, from 1 (the same colour) to 21 (black on white).
function contrast(one, other) {
  const [darker, lighter] = [one, other]
    .map((hex) => {
      const [red, green, blue] = hex.match(/\w\w/g).map((pair) => {
        const part = parseInt(pair, 16) / 255;
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    })
    .sort((a, b) => a - b);
  return (lighter + 0.05) / (darker + 0.05);
}

// Each pair is a colour, what it sits on, and the lowest contrast WCAG AA allows: 4.5 for text, 3 for edges.
const pairs = [
  ...["--page", "--soft", "--card"].flatMap((background) => [
    ["--text", background, 4.5],
    ["--quiet-text", background, 4.5],
    ["--heading", background, 4.5],
    ["--link", background, 4.5],
    ["--outline", background, 3],
  ]),
  ["--on-green", "--green-button", 4.5],
  ["--on-green", "--green-button-hover", 4.5],
  ["--on-navy", "--navy", 4.5],
  ["--on-navy-soft", "--navy", 4.5],
  ["--gold", "--navy", 4.5],
];

test("every colour a style uses is defined", () => {
  const defined = coloursIn(styles);
  const used = [...styles.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]);
  assert.ok(used.length > 0);
  assert.deepStrictEqual(used.filter((name) => !(name in defined)), []);
});

test("the dark and light themes list the same colours", () => {
  assert.deepStrictEqual(Object.keys(lightList).sort(), Object.keys(darkList).sort());
});

for (const [theme, colours] of Object.entries(themes)) {
  test(`text and edges are readable in the ${theme} theme`, () => {
    for (const [colour, background, lowest] of pairs) {
      const ratio = contrast(colours[colour], colours[background]);
      assert.ok(ratio >= lowest, `${colour} on ${background} measures ${ratio.toFixed(2)} and needs ${lowest}`);
    }
  });
}
