import {
  getStory, createStory, updateStory, deleteStory, publishStory, createScene,
} from "../storyApi.js";
import { setMessage, formatError } from "../ui.js";

// ---- Which story? No ?id= means "create mode" ----
const params = new URLSearchParams(location.search);
const rawId = params.get("id");
const storyId = rawId === null ? null : Number(rawId);

// ---- Elements ----
const pageTitle = document.querySelector("#page-title");
const statusEl = document.querySelector("#editor-status");
const storyForm = document.querySelector("#story-form");
const saveButton = document.querySelector("#save-button");
const formMessage = document.querySelector("#form-message");
const editOnly = document.querySelector("#edit-only");
const startForm = document.querySelector("#start-form");
const startSelect = document.querySelector("#start-scene");
const startMessage = document.querySelector("#start-message");
const sceneList = document.querySelector("#scene-list");
const sceneForm = document.querySelector("#scene-form");
const sceneMessage = document.querySelector("#scene-message");
const publishState = document.querySelector("#publish-state");
const publishButton = document.querySelector("#publish-button");
const publishMessage = document.querySelector("#publish-message");
const deleteButton = document.querySelector("#delete-button");
const deleteMessage = document.querySelector("#delete-message");

// ---- Rendering ----
function renderStory(story) {
  pageTitle.textContent = `Edit: ${story.title}`;
  document.title = `Edit: ${story.title} | Interactive Fiction`;

  storyForm.elements.title.value = story.title;
  storyForm.elements.summary.value = story.summary;
  saveButton.textContent = "Save changes";

  // Start scene dropdown
  const none = new Option("(none)", "");
  const options = story.scenes.map((s) => new Option(s.title, String(s.id)));
  startSelect.replaceChildren(none, ...options);
  startSelect.value = story.startSceneId === null ? "" : String(story.startSceneId);

  // Scene list
  if (story.scenes.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No scenes yet. Add the first one below.";
    sceneList.replaceChildren(li);
  } else {
    sceneList.replaceChildren(
      ...story.scenes.map((scene) => {
        const li = document.createElement("li");
        const link = document.createElement("a");
        link.href = `scene.html?id=${scene.id}`;
        link.textContent = scene.title;
        li.append(link);
        if (scene.isEnding) li.append(" (ending)");
        if (scene.id === story.startSceneId) li.append(" (start)");
        return li;
      })
    );
  }

  // Publish section
  publishState.textContent = story.published
    ? "This story is published."
    : "This story is a draft.";
  publishButton.disabled = story.published;

  editOnly.hidden = false;
}

async function loadStory() {
  setMessage(statusEl, "Loading story…", "loading");
  try {
    renderStory(await getStory(storyId));
    setMessage(statusEl, "");
  } catch (error) {
    storyForm.hidden = true;
    editOnly.hidden = true;
    setMessage(statusEl, error.message, "error");
  }
}

// ---- Publish refusal: show what is wrong as a readable list ----
function buildRefusal(error) {
  const box = document.createElement("div");
  const heading = document.createElement("p");
  heading.textContent = error.message;
  box.append(heading);

  const details = error.details;
  if (details && typeof details === "object") {
    const list = document.createElement("ul");
    const add = (text) => {
      const li = document.createElement("li");
      li.textContent = text;
      list.append(li);
    };
    if (details.noStartScene) add("No start scene is set.");
    for (const s of details.unreachable ?? []) {
      add(`Unreachable: "${s.title}" (scene ${s.id}). No choice leads to it.`);
    }
    for (const s of details.deadEnds ?? []) {
      add(`Dead end: "${s.title}" (scene ${s.id}). It has no choices and is not an ending.`);
    }
    if (list.children.length > 0) box.append(list);
  }
  return box;
}

// ---- Events ----
storyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  saveButton.disabled = true;
  setMessage(formMessage, storyId === null ? "Creating…" : "Saving…", "loading");

  const values = {
    title: storyForm.elements.title.value,
    summary: storyForm.elements.summary.value,
  };

  try {
    if (storyId === null) {
      const created = await createStory(values);
      location.href = `story-editor.html?id=${created.id}`; // continue in edit mode
      return;
    }
    const updated = await updateStory(storyId, values);
    pageTitle.textContent = `Edit: ${updated.title}`;
    setMessage(formMessage, "Saved.");
  } catch (error) {
    setMessage(formMessage, formatError(error), "error");
  } finally {
    saveButton.disabled = false;
  }
});

startForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = startForm.querySelector("button");
  button.disabled = true;
  setMessage(startMessage, "Saving…", "loading");
  try {
    const value = startSelect.value;
    await updateStory(storyId, { startSceneId: value === "" ? null : Number(value) });
    setMessage(startMessage, "Start scene saved.");
    await loadStory();
  } catch (error) {
    setMessage(startMessage, formatError(error), "error");
  } finally {
    button.disabled = false;
  }
});

sceneForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = sceneForm.querySelector("button");
  button.disabled = true;
  setMessage(sceneMessage, "Adding…", "loading");
  try {
    await createScene(storyId, {
      title: sceneForm.elements.title.value,
      body: sceneForm.elements.body.value,
      isEnding: sceneForm.elements.isEnding.checked,
    });
    sceneForm.reset();
    setMessage(sceneMessage, "Scene added.");
    await loadStory();
  } catch (error) {
    setMessage(sceneMessage, formatError(error), "error");
  } finally {
    button.disabled = false;
  }
});

publishButton.addEventListener("click", async () => {
  publishButton.disabled = true;
  setMessage(publishMessage, "Publishing…", "loading");
  try {
    await publishStory(storyId);
    setMessage(publishMessage, "Story published.");
    await loadStory(); // sets the button state from the saved story
  } catch (error) {
    publishMessage.className = "state state-error";
    publishMessage.replaceChildren(buildRefusal(error));
    publishButton.disabled = false;
  }
});

deleteButton.addEventListener("click", async () => {
  if (!window.confirm("Delete this story and all its scenes? This cannot be undone.")) return;
  deleteButton.disabled = true;
  setMessage(deleteMessage, "Deleting…", "loading");
  try {
    await deleteStory(storyId);
    location.href = "index.html";
  } catch (error) {
    setMessage(deleteMessage, formatError(error), "error");
    deleteButton.disabled = false;
  }
});

// ---- Start ----
if (storyId === null) {
  // create mode: only the first form is visible (the rest is hidden in the HTML)
} else if (!Number.isInteger(storyId) || storyId <= 0) {
  storyForm.hidden = true;
  setMessage(statusEl, "Invalid story id in the address.", "error");
} else {
  loadStory();
}