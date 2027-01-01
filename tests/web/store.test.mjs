import assert from "node:assert/strict";
import { test } from "node:test";
import "./dom.mjs";
import { connect, loadChannel, state } from "../../web/js/store.js";

let stream;
globalThis.EventSource = class {
  handlers = {};
  constructor() {
    stream = this;
  }
  addEventListener(kind, fn) {
    this.handlers[kind] = fn;
  }
  send(kind, data) {
    this.handlers[kind]({ data: JSON.stringify(data), lastEventId: "" });
  }
};

const requests = []; // each { path, answer(messages), fail() }, answered by the test
globalThis.fetch = (path) =>
  new Promise((resolve, reject) => {
    requests.push({
      path,
      answer: (messages) => resolve({ ok: true, status: 200, json: async () => ({ messages }) }),
      fail: () => reject(new Error("offline")),
    });
  });

const message = (id, channel, fields) => ({ id, channel, kind: "msg", body: `text ${id}`, created_at: id, reply_count: 0, ...fields });
const ids = (channel) => state.messages.get(channel)?.map((m) => m.id);

connect(0);

test("a message that arrives while its channel loads is kept", async () => {
  const done = loadChannel("dev");
  stream.send("message", message(2, "dev"));
  stream.send("message", message(3, "other"));
  stream.send("message", message(4, "dev"));
  requests.pop().answer([message(1, "dev")]);
  await done;
  assert.deepEqual(ids("dev"), [1, 2, 4]);
  assert.equal(state.channels.get("dev").last_id, 4);
});

test("a message that the response has as well is there once", async () => {
  const done = loadChannel("both");
  stream.send("message", message(11, "both"));
  requests.pop().answer([message(10, "both"), message(11, "both")]);
  await done;
  assert.deepEqual(ids("both"), [10, 11]);
});

test("an update that arrives while the channel loads is kept, one of a message that is not loaded is not added", async () => {
  const done = loadChannel("updates");
  stream.send("message_update", message(21, "updates", { reply_count: 1 }));
  stream.send("message_update", message(5, "updates", { reply_count: 1 }));
  requests.pop().answer([message(20, "updates"), message(21, "updates")]);
  await done;
  assert.deepEqual(state.messages.get("updates").map((m) => [m.id, m.reply_count]), [[20, 0], [21, 1]]);
});

test("a channel opened twice at once is asked for once and loses nothing", async () => {
  requests.length = 0;
  const both = [loadChannel("twice"), loadChannel("twice")];
  assert.equal(requests.length, 1);
  stream.send("message", message(31, "twice"));
  requests[0].answer([message(30, "twice")]);
  await Promise.all(both);
  stream.send("message", message(32, "twice"));
  assert.deepEqual(ids("twice"), [30, 31, 32]);
});

test("a channel that failed to load can be loaded again", async () => {
  const done = loadChannel("flaky");
  requests.pop().fail();
  await assert.rejects(done);
  const again = loadChannel("flaky");
  requests.pop().answer([message(40, "flaky")]);
  await again;
  assert.deepEqual(ids("flaky"), [40]);
});
