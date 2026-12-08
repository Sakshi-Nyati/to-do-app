import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  BACKUP_STORAGE_KEY,
  STORAGE_KEY,
  clearCompletedTasks,
  createTask,
  deleteTask,
  loadTasks,
  normalizeTitle,
  renameTask,
  saveTasks,
  toggleTask
} from "./tasks.js";

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    }
  };
}

const sample = () => [
  { id: "1", title: "Pending one", completed: false },
  { id: "2", title: "Done one", completed: true },
  { id: "3", title: "Pending two", completed: false },
  { id: "4", title: "Done two", completed: true }
];

describe("title validation", () => {
  test("rejects empty, whitespace-only and non-string titles", () => {
    for (const bad of ["", " ", "   \t\n ", undefined, null, 42]) {
      assert.equal(normalizeTitle(bad), null);
      assert.equal(createTask(bad), null);
    }
  });

  test("trims valid titles", () => {
    assert.equal(normalizeTitle("  Buy milk  "), "Buy milk");
    assert.deepEqual(createTask("  Buy milk ", "x"), {
      id: "x",
      title: "Buy milk",
      completed: false
    });
  });

  test("renaming to a blank title leaves tasks unchanged", () => {
    const tasks = sample();
    assert.equal(renameTask(tasks, "1", "   "), tasks);
  });
});

describe("task operations", () => {
  test("toggle flips only the target task", () => {
    const result = toggleTask(sample(), "1");
    assert.equal(result[0].completed, true);
    assert.deepEqual(result.slice(1), sample().slice(1));
  });

  test("delete removes only the target task", () => {
    assert.deepEqual(
      deleteTask(sample(), "2").map((t) => t.id),
      ["1", "3", "4"]
    );
  });

  test("rename trims and updates only the target task", () => {
    const result = renameTask(sample(), "3", "  Renamed ");
    assert.equal(result[2].title, "Renamed");
    assert.equal(result[0].title, "Pending one");
  });
});

describe("TODO-012 clear completed", () => {
  test("removes all completed tasks and keeps pending ones unmodified", () => {
    const tasks = sample();
    const result = clearCompletedTasks(tasks);
    assert.deepEqual(result, [tasks[0], tasks[2]]);
    assert.equal(result[0], tasks[0]);
  });

  test("is a no-op when nothing is completed", () => {
    const pending = sample().filter((t) => !t.completed);
    assert.deepEqual(clearCompletedTasks(pending), pending);
  });

  test("does not mutate its input", () => {
    const tasks = sample();
    clearCompletedTasks(tasks);
    assert.deepEqual(tasks, sample());
  });

  test("cleared tasks do not reappear after a reload (AC4)", () => {
    const storage = fakeStorage();
    saveTasks(storage, clearCompletedTasks(sample()));
    assert.deepEqual(
      loadTasks(storage).map((t) => t.id),
      ["1", "3"]
    );
  });
});

describe("persistence and data preservation", () => {
  test("returns an empty list when nothing is stored", () => {
    assert.deepEqual(loadTasks(fakeStorage()), []);
  });

  test("round-trips saved tasks unchanged", () => {
    const storage = fakeStorage();
    saveTasks(storage, sample());
    assert.deepEqual(loadTasks(storage), sample());
  });

  test("keeps previously saved tasks and unknown fields, defaulting missing ones", () => {
    const legacy = [
      { id: "a", title: "Legacy", completed: true, note: "keep me" },
      { id: "b", title: "No completed flag" }
    ];
    const storage = fakeStorage({ [STORAGE_KEY]: JSON.stringify(legacy) });
    const loaded = loadTasks(storage);
    assert.deepEqual(loaded[0], legacy[0]);
    assert.deepEqual(loaded[1], { id: "b", title: "No completed flag", completed: false });
    assert.equal(BACKUP_STORAGE_KEY in storage.data, false);
  });

  test("backs up malformed JSON instead of losing it", () => {
    const storage = fakeStorage({ [STORAGE_KEY]: "{not json" });
    assert.deepEqual(loadTasks(storage), []);
    assert.equal(storage.data[BACKUP_STORAGE_KEY], "{not json");
    assert.equal(storage.data[STORAGE_KEY], "{not json");
  });

  test("backs up a non-array value", () => {
    const raw = JSON.stringify({ a: 1 });
    const storage = fakeStorage({ [STORAGE_KEY]: raw });
    assert.deepEqual(loadTasks(storage), []);
    assert.equal(storage.data[BACKUP_STORAGE_KEY], raw);
  });

  test("keeps valid tasks and backs up the original when some entries are unusable", () => {
    const raw = JSON.stringify([{ id: "a", title: "ok", completed: false }, null, 5]);
    const storage = fakeStorage({ [STORAGE_KEY]: raw });
    assert.equal(loadTasks(storage).length, 1);
    assert.equal(storage.data[BACKUP_STORAGE_KEY], raw);
  });

  test("tolerates a storage that throws on read", () => {
    const storage = {
      getItem() {
        throw new Error("denied");
      },
      setItem() {}
    };
    assert.deepEqual(loadTasks(storage), []);
  });
});
