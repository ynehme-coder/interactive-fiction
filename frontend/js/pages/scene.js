import { getScene, updateScene, deleteScene } from "../storyApi.js";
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
const deleteSection = document.querySelector("#delete-section");
const deleteButton = document.querySelector("#delete-button");
const deleteMessage = document.querySelector("#delete-message");

let currentStoryId = null;

function renderScene(scene) {
  currentStoryId = scene.storyId;
  document.title = `${scene.title} | Interactive Fiction`;
  pageTitle.textContent = scene.title;
  backLink.href = `story-editor.html?id=${scene.storyId}`;
  backLink.textContent = "Back to the story";

  form.elements.title.value = scene.title;
  form.elements.body.value = scene.body;
  form.elements.isEnding.checked = scene.isEnding;

  // The choices list and the add-choice form are handled by choices.js
  form.hidden = false;
  choicesSection.hidden = false;
  deleteSection.hidden = false;
}

async function loadScene() {
  setMessage(statusEl, "Loading scene…", "loading");
  try {
    renderScene(await getScene(sceneId));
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
    await loadScene();
    // Tell choices.js: the "ending" flag may have changed, so its hint and list need a refresh
    document.dispatchEvent(new CustomEvent("scene:saved"));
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