import React, { useEffect, useState } from "react";
import "./App.css";
import {
  clearCompletedTasks,
  createTask,
  deleteTask as removeTask,
  loadTasks,
  renameTask,
  saveTasks,
  toggleTask as flipTask
} from "./tasks";

function App() {
  const [tasks, setTasks] = useState(() => loadTasks(localStorage));
  const [taskTitle, setTaskTitle] = useState("");
  const [filter, setFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");

  useEffect(() => {
    saveTasks(localStorage, tasks);
  }, [tasks]);

  function addTask(event) {
    event.preventDefault();

    const newTask = createTask(taskTitle);
    if (!newTask) return;

    setTasks((currentTasks) => [...currentTasks, newTask]);
    setTaskTitle("");
  }

  function toggleTask(taskId) {
    setTasks((currentTasks) => flipTask(currentTasks, taskId));
  }

  function deleteTask(taskId) {
    setTasks((currentTasks) => removeTask(currentTasks, taskId));
    if (editingId === taskId) cancelEditing();
  }

  function startEditing(task) {
    setEditingId(task.id);
    setEditingTitle(task.title);
  }

  function cancelEditing() {
    setEditingId(null);
    setEditingTitle("");
  }

  function saveEdit(event) {
    event.preventDefault();

    if (!editingTitle.trim()) return;

    setTasks((currentTasks) =>
      renameTask(currentTasks, editingId, editingTitle)
    );
    cancelEditing();
  }

  function clearCompleted() {
    if (!hasCompleted) return;
    const confirmed = window.confirm(
      `Remove ${completedCount} completed task${completedCount === 1 ? "" : "s"}? This cannot be undone.`
    );
    if (!confirmed) return;

    setTasks((currentTasks) => clearCompletedTasks(currentTasks));
    // Cancel an in-progress edit if its task is being removed.
    const editedTask = tasks.find((task) => task.id === editingId);
    if (editedTask && editedTask.completed) cancelEditing();
  }

  const completedCount = tasks.filter((task) => task.completed).length;
  const hasCompleted = completedCount > 0;
  const filterCounts = {
    all: tasks.length,
    pending: tasks.length - completedCount,
    completed: completedCount
  };

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const visibleTasks = tasks.filter((task) => {
    if (filter === "pending" && task.completed) return false;
    if (filter === "completed" && !task.completed) return false;
    return task.title.toLowerCase().includes(normalizedSearch);
  });

  const isFiltering = filter !== "all" || normalizedSearch !== "";
  let emptyMessage = "No tasks yet. Add your first task above.";
  if (tasks.length > 0 && isFiltering) {
    emptyMessage = normalizedSearch
      ? "No tasks match your search."
      : `No ${filter} tasks.`;
  }

  function clearFilters() {
    setFilter("all");
    setSearchTerm("");
  }

  return (
    <main className="app-container">
      <header className="page-header">
        <p className="eyebrow">PERSONAL PRODUCTIVITY</p>
        <h1>To-Do Manager</h1>
        <p className="subtitle">Keep track of the things you need to do.</p>
      </header>

      <section className="task-card">
        <form className="add-task-form" onSubmit={addTask}>
          <input
            type="text"
            value={taskTitle}
            onChange={(event) => setTaskTitle(event.target.value)}
            placeholder="What do you need to do?"
            aria-label="New task"
          />
          <button type="submit">Add task</button>
        </form>

        <div className="task-summary">
          <span>{tasks.length} total tasks</span>
          <span>{completedCount} completed</span>
          <button
            type="button"
            className="clear-completed"
            onClick={clearCompleted}
            disabled={!hasCompleted}
          >
            Clear Completed
          </button>
        </div>

        <nav className="filters" aria-label="Filter tasks">
          {["all", "pending", "completed"].map((filterName) => (
            <button
              key={filterName}
              type="button"
              className={filter === filterName ? "filter active" : "filter"}
              aria-pressed={filter === filterName}
              onClick={() => setFilter(filterName)}
            >
              {filterName.charAt(0).toUpperCase() + filterName.slice(1)}
              <span className="filter-count">{filterCounts[filterName]}</span>
            </button>
          ))}
          <input
            type="search"
            className="search-input"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search tasks"
            aria-label="Search tasks"
          />
        </nav>

        <ul className="task-list">
          {visibleTasks.length === 0 ? (
            <li className="empty-state">
              {emptyMessage}
              {tasks.length > 0 && isFiltering && (
                <button
                  type="button"
                  className="clear-filters"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              )}
            </li>
          ) : (
            visibleTasks.map((task) =>
              editingId === task.id ? (
                <li className="task-item" key={task.id}>
                  <form className="edit-task-form" onSubmit={saveEdit}>
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(event) => setEditingTitle(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") cancelEditing();
                      }}
                      aria-label={`Edit title of ${task.title}`}
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="save-button"
                      disabled={!editingTitle.trim()}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="cancel-button"
                      onClick={cancelEditing}
                    >
                      Cancel
                    </button>
                  </form>
                </li>
              ) : (
                <li className="task-item" key={task.id}>
                  <label className="task-label">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => toggleTask(task.id)}
                    />
                    <span className={task.completed ? "completed" : ""}>
                      {task.title}
                    </span>
                  </label>
                  <div className="task-actions">
                    <button
                      type="button"
                      className="edit-button"
                      onClick={() => startEditing(task)}
                      aria-label={`Edit ${task.title}`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => deleteTask(task.id)}
                      aria-label={`Delete ${task.title}`}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              )
            )
          )}
        </ul>
      </section>

      <footer className="page-footer">
        Tasks are saved in this browser on this device.
      </footer>
    </main>
  );
}

export default App;
