import assert from "node:assert/strict";
import { it } from "node:test";
import type { PluginTopBarItem, PluginTopBarMountContext } from "learnharness-plugin-api";
import { BUTTON_WIDTH, DrawButton, type SessionAction } from "../src/draw-button.ts";

function page(sessionId: string) {
  const controller = new AbortController();
  const self = { controller, reads: 0, front: true, fail: undefined as Error | undefined, shown: [] as boolean[],
    context: { signal: controller.signal, readContext() {
      self.reads++;
      if (self.fail) throw self.fail;
      return self.front ? { placement: "top-bar", surface: "session", sessionId, kind: "teaching", view: {} } : undefined;
    } } as unknown as PluginTopBarMountContext };
  return self;
}
function fixture() {
  const pending = new Set<string>(), toggled: SessionAction[] = [], errors: unknown[] = [];
  const self = { pending, toggled, errors, mounted: 0, throws: undefined as Error | undefined };
  const button = new DrawButton({ pending: id => pending.has(id), toggle(context) { if (self.throws) throw self.throws; toggled.push(context); },
    mounted: () => { self.mounted++; }, report: error => { errors.push(error); } });
  return { ...self, self, button };
}

it("reads the session only while the button is on the page in front", () => {
  const f = fixture(), a = page("a");
  assert.equal(f.button.currentSession(), undefined);
  const off = f.button.attach(a.context, () => {});
  assert.equal(f.self.mounted, 1); assert.equal(f.button.currentSession()?.sessionId, "a");
  // A page kept behind another one answers nothing; the one in front does.
  a.front = false;
  assert.equal(f.button.currentSession(), undefined);
  const b = page("b"); f.button.attach(b.context, () => {});
  assert.equal(f.button.currentSession()?.sessionId, "b");
  b.controller.abort(); a.front = true;
  assert.equal(f.button.currentSession()?.sessionId, "a");
  off();
  assert.equal(f.button.currentSession(), undefined); assert.deepEqual(f.errors, []);
});

it("shows unsent drawings of its own session without reading the page again", () => {
  const f = fixture(), a = page("a");
  f.button.attach(a.context, value => a.shown.push(value));
  f.pending.add("b"); f.button.refresh();
  f.pending.add("a"); f.button.refresh(); f.button.refresh();
  f.pending.delete("a"); f.button.refresh();
  assert.deepEqual(a.shown, [false, false, true, true, false]); assert.equal(a.reads, 1);
});

it("opens the pad for the page it was pressed on and reports failures", () => {
  const f = fixture(), a = page("a");
  f.button.press(a.context);
  assert.deepEqual(f.toggled.map(context => context.sessionId), ["a"]);
  a.front = false; f.button.press(a.context);
  assert.equal(f.toggled.length, 1);
  a.front = true; f.self.throws = new Error("no surface"); f.button.press(a.context);
  a.fail = new Error("gone"); f.button.press(a.context);
  assert.equal(f.toggled.length, 1); assert.deepEqual(f.errors, [f.self.throws, a.fail]);
});

it("registers a control the host accepts", () => {
  const f = fixture(); let item!: PluginTopBarItem;
  f.button.register({ registerTopBarItem(value) { item = value; return () => {}; } });
  assert.match(item.id, /^[A-Za-z0-9][A-Za-z0-9._-]*$/); assert.deepEqual(item.sessions, ["teaching", "practice"]);
  assert.equal(item.width, BUTTON_WIDTH); assert.ok(BUTTON_WIDTH > 0 && BUTTON_WIDTH <= 192);
});
