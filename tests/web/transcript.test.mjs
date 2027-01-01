import assert from "node:assert/strict";
import { test } from "node:test";
import { $ } from "./dom.mjs";
import { state } from "../../web/js/store.js";
import { renderLog } from "../../web/js/transcript.js";

const message = (id, fields) => ({
  id, channel: "general", author: "a", machine: null, kind: "msg", body: `text ${id}`, reply_to: null,
  mentions: [], meta: null, created_at: 1000 + id, reply_count: 0, ...fields,
});

/** Draw these messages and return their rows. */
function rows(...messages) {
  state.messages.set(state.current, messages);
  renderLog();
  return $("#msgs").all("li").filter((li) => li.dataset.id);
}

const errors = [];
console.error = (...args) => errors.push(args);

for (const [what, bad, shown] of [
  ["quotes nested 5000 deep", { body: ">".repeat(5000) + "deep", meta: { format: "markdown" } }, "deep"],
  ["lists nested 30000 deep", { body: "- ".repeat(30000) + "deep", meta: { format: "markdown" } }, "deep"],
  ["an action that is an object", { kind: "status", meta: { task: 1, action: { toString: 1, valueOf: 1 } } }, "text 2"],
  ["an action named like a method", { kind: "status", meta: { task: 1, action: "constructor" } }, "text 2"],
  ["a task that is an object", { kind: "status", meta: { task: { toString: 1 }, action: "done" } }, "text 2"],
]) {
  test(`one message does not keep the others from showing: ${what}`, () => {
    errors.length = 0;
    const drawn = rows(message(1), message(2, bad), message(3));
    assert.deepEqual(drawn.map((li) => li.dataset.id), [1, 2, 3]);
    assert.ok(drawn[1].textContent.includes(shown));
    assert.ok(!drawn[1].textContent.includes("native code"));
    assert.ok(drawn[2].textContent.includes("text 3"));
    assert.deepEqual(errors, []);
  });
}

test("a message that cannot be drawn is shown as plain text", () => {
  errors.length = 0;
  const broken = { get format() { throw new Error("broken"); } };
  const drawn = rows(message(1), message(2, { body: "**still** there", meta: broken }), message(3));
  assert.deepEqual(drawn.map((li) => li.dataset.id), [1, 2, 3]);
  assert.ok(drawn[1].textContent.includes("**still** there"));
  assert.equal(errors.length, 1);
});

test("nesting is drawn up to a limit, and the rest as typed", () => {
  const [row] = rows(message(1, { body: `${"> ".repeat(30)}deep`, meta: { format: "markdown" } }));
  assert.equal(row.all("blockquote").length, 21);
  assert.ok(row.textContent.includes(`${"> ".repeat(9)}deep`));
});
