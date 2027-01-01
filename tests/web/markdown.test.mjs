import assert from "node:assert/strict";
import { test } from "node:test";
import "./dom.mjs";
import { markdown } from "../../web/js/util.js";

const html = (text) => markdown(text, {}).html.replace(/^<div>|<\/div>$/g, "");

const LENGTH = 64000; // the longest message the server takes
const fill = (text) => text.repeat(LENGTH / text.length);

for (const [what, text] of [
  ["spaces inside a heading", `# a${fill(" ")}b`],
  ["marks inside a heading", `# ${fill("#")}b`],
  ["opening brackets", fill("[")],
  ["links without an end", fill("[a](http://<")],
  ["spaces below a line with a bar", `a|b\n${fill(" ")}b`],
  ["spaces in a list item", `- ${fill(" ")}a\u2028b`],
  ["a wide table with many empty rows", `${"a|".repeat(8000)}\n|-\n${"|\n".repeat(20000)}`],
]) {
  test(`a long message is drawn quickly: ${what}`, { timeout: 60000 }, () => {
    const start = performance.now();
    markdown(text, {});
    assert.ok(performance.now() - start < 1000, `took ${Math.round(performance.now() - start)} ms`);
  });
}

test("headings", () => {
  assert.equal(html("# Title"), "<h3>Title</h3>");
  assert.equal(html("##   Two words   ##  "), "<h4>Two words</h4>");
  assert.equal(html("### a # b"), "<h5>a # b</h5>");
  assert.equal(html("#no heading"), "<p>#no heading</p>");
});

test("links", () => {
  assert.equal(html("see [the **docs**](https://x.org/a_b)."), "<p>see <a>the <strong>docs</strong></a>.</p>");
  assert.equal(html("a[0] and [b](https://x.org)"), "<p>a[0] and <a>b</a></p>");
});

test("tables", () => {
  const head = "<thead><tr><th>a</th><th>b</th></tr></thead>";
  assert.equal(
    html("| a | b |\n|:--|--:|\n| 1 | 2 | 3 |\n| x |"),
    `<div><table>${head}<tbody><tr><td>1</td><td>2</td></tr><tr><td>x</td><td></td></tr></tbody></table></div>`,
  );
  assert.equal(html("a | b\nc | d"), "<p>a | b\nc | d</p>");
});
