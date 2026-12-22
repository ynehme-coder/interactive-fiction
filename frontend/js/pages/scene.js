import { getScene, updateScene, deleteScene, listScenes } from "../storyApi.js";
import { setMessage, formatError } from "../ui.js";

const params = new URLSearchParams(location.search);
const sceneId = Number(params.get("id"));

const pageTitle = document.querySelector("#page-title");
const statusEl = document.querySelector("#scene-status");
const backLink = document.querySelector("#back-link");
const form = document.querySelector("#scene-form");
const saveButton = document.querySelector("#save-button");
const formMessage = document.querySelector("#form-message");
const choicesSection = document.querySelector("#choices-section");
const choicesList = document.querySelector("#choices");
const choicesHint = document.querySelector("#choices-hint");
const deleteSection = document.querySelector("#delete-section");
const deleteButton = document.querySelector("#delete-button");
const deleteMessage = document.querySelector("#delete-message");

let currentStoryId = null;

function renderScene(scene, siblings) {
  currentStoryId = scene.storyId;
  document.title = `${scene.title} | Interactive Fiction`;
  pageTitle.textContent = scene.title;
  backLink.href = `story-editor.html?id=${scene.storyId}`;
  backLink.textContent = "Back to the story";

  form.elements.title.value = scene.title;
  form.elements.body.value = scene.body;
  form.elements.isEnding.checked = scene.isEnding;

  // Choices leaving this scene, with the title of each target
  const titles = new Map(siblings.map((s) => [s.id, s.title]));
  if (scene.choices.length === 0) {
    choicesList.replaceChildren();
    choicesHint.textContent = scene.isEnding
      ? "This scene is an ending, so it needs no choices."
      : "No choices yet. A scene needs at least one choice, or must be marked as an ending, before the story can be published.";
  } else {
    choicesHint.textContent = "";
    choicesList.replaceChildren(
      ...scene.choices.map((choice) => {
        const li = document.createElement("li");
        const target = titles.get(choice.toSceneId) ?? `scene ${choice.toSceneId}`;
        li.textContent = `${choice.text} → ${target}`;
        return li;
      })
    );
  }

  form.hidden = false;
  choicesSection.hidden = false;
  deleteSection.hidden = false;
}

async function loadScene() {
  setMessage(statusEl, "Loading scene…", "loading");
  try {
    const scene = await getScene(sceneId);
    const siblings = await listScenes(scene.storyId);
    renderScene(scene, siblings);
    setMessage(statusEl, "");
  } catch (error) {
    form.hidden = true;
    choicesSection.hidden = true;
    deleteSection.hidden = true;
    setMessage(statusEl, error.message, "error");
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  saveButton.disabled = true;
  setMessage(formMessage, "Saving…", "loading");
  try {
    const updated = await updateScene(sceneId, {
      title: form.elements.title.value,
      body: form.elements.body.value,
      isEnding: form.elements.isEnding.checked,
    });
    pageTitle.textContent = updated.title;
    setMessage(formMessage, "Saved.");
    await loadScene(); // refreshes the hint about choices and endings
  } catch (error) {
    setMessage(formMessage, formatError(error), "error");
  } finally {
    saveButton.disabled = false;
  }
});

deleteButton.addEventListener("click", async () => {
  const warning =
    "Delete this scene? Choices that lead to it or leave it are deleted too, " +
    "and if it is the start scene the story will have no start scene.";
  if (!window.confirm(warning)) return;

  deleteButton.disabled = true;
  setMessage(deleteMessage, "Deleting…", "loading");
  try {
    await deleteScene(sceneId);
    location.href = `story-editor.html?id=${currentStoryId}`;
  } catch (error) {
    setMessage(deleteMessage, formatError(error), "error");
    deleteButton.disabled = false;
  }
});

if (!Number.isInteger(sceneId) || sceneId <= 0) {
  setMessage(statusEl, "Invalid scene id in the address.", "error");
} else {
  loadScene();
}