import { getScene, listScenes } from "../storyApi.js";
import { createChoice, deleteChoice } from "../playApi.js";
import { setMessage, formatError } from "../ui.js";

const sceneId = Number(new URLSearchParams(location.search).get("id"));

const choicesList = document.querySelector("#choices");
const choicesHint = document.querySelector("#choices-hint");
const form = document.querySelector("#choice-form");
const targetSelect = document.querySelector("#choice-target");
const messageEl = document.querySelector("#choice-message");

function buildChoiceItem(choice, titles) {
  const li = document.createElement("li");

  const label = document.createElement("span");
  const target = titles.get(choice.toSceneId) ?? `scene ${choice.toSceneId}`;
  label.textContent = `${choice.text} → ${target} `;

  const del = document.createElement("button");
  del.type = "button";
  del.textContent = "Delete";
  del.setAttribute("aria-label", `Delete choice "${choice.text}"`);
  del.addEventListener("click", () => removeChoice(choice, del));

  li.append(label, del);
  return li;
}

function render(scene, siblings) {
  const titles = new Map(siblings.map((s) => [s.id, s.title]));

  // The choices leaving this scene, each with a delete button
  choicesList.replaceChildren(...scene.choices.map((c) => buildChoiceItem(c, titles)));

  if (scene.choices.length === 0) {
    choicesHint.textContent = scene.isEnding
      ? "This scene is an ending, so it needs no choices."
      : "No choices yet. A scene needs at least one choice, or must be marked as an ending, before the story can be published.";
  } else {
    choicesHint.textContent = "";
  }

  // Target dropdown: ONLY scenes of this story (so Rule 1 is easy to respect from the UI;
  // the server checks it anyway). Keep the user's selection across refreshes.
  const previous = targetSelect.value;
  targetSelect.replaceChildren(
    ...siblings.map((s) => new Option(s.id === scene.id ? `${s.title} (this scene)` : s.title, String(s.id)))
  );
  if (previous) targetSelect.value = previous;
}

// Throws on failure: callers decide how to show it
async function load() {
  const scene = await getScene(sceneId);
  const siblings = await listScenes(scene.storyId);
  render(scene, siblings);
}

async function removeChoice(choice, button) {
  if (!window.confirm(`Delete the choice "${choice.text}"?`)) return;
  button.disabled = true;
  setMessage(messageEl, "Deleting…", "loading");
  try {
    await deleteChoice(choice.id);
    await load();
    setMessage(messageEl, "Choice deleted.");
  } catch (error) {
    setMessage(messageEl, formatError(error), "error");
    button.disabled = false;
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector("button");
  button.disabled = true;
  setMessage(messageEl, "Adding…", "loading");
  try {
    await createChoice(sceneId, {
      text: form.elements.text.value,
      toSceneId: Number(form.elements.toSceneId.value),
    });
    form.elements.text.value = "";
    await load();
    setMessage(messageEl, "Choice added.");
  } catch (error) {
    setMessage(messageEl, formatError(error), "error");
  } finally {
    button.disabled = false;
  }
});

// scene.js announces a save: the ending flag may have changed
document.addEventListener("scene:saved", () => {
  load().catch((error) => setMessage(messageEl, formatError(error), "error"));
});

if (Number.isInteger(sceneId) && sceneId > 0) {
  setMessage(messageEl, "Loading choices…", "loading");
  load()
    .then(() => setMessage(messageEl, ""))
    .catch((error) => setMessage(messageEl, formatError(error), "error"));
}