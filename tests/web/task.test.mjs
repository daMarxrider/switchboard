import assert from "node:assert/strict";
import { test } from "node:test";
import "./dom.mjs";
import { revealTask, taskStrip } from "../../web/js/bay.js";

const task = (id, fields) => ({
  id, channel: "general", author: "a", kind: "task", body: "Look at this", meta: null, created_at: 1,
  task: { id, title: "Look at this", status: "open", assignee: null, claimed_by: null, result: null, updated_at: 1 }, ...fields,
});

const images = ["/uploads/1.png", "/uploads/2.png"];

test("an opened task shows its images", () => {
  revealTask(1);
  const strip = taskStrip(task(1, { meta: { images } }));
  assert.deepEqual(strip.all("img").map((img) => img.getAttribute("src")), images);
  assert.deepEqual(strip.all("a").map((a) => a.getAttribute("href")), images);
});

test("an opened task is drawn as markdown if it asks for that", () => {
  revealTask(2);
  const body = "Look at this\n\n- one\n- two";
  assert.equal(taskStrip(task(2, { body, meta: { format: "markdown" } })).all("li").length, 2);
  assert.equal(taskStrip(task(2, { body })).all("li").length, 0);
});

test("a closed task and its strip in the log stay as they are", () => {
  assert.equal(taskStrip(task(3, { meta: { images } })).all("img").length, 0);
  assert.equal(taskStrip(task(1, { meta: { images } }), { compact: true }).all("img").length, 0);
});
