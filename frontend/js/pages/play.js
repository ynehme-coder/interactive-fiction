import { startPlay, getPlay, makeMove } from "../playApi.js";
import { setMessage } from "../ui.js";

const params = new URLSearchParams(location.search);

const statusEl = document.querySelector("#play-status");
const sceneEl = document.querySelector("#play-scene");
const titleEl = document.querySelector("#play-title");
const bodyEl = document.querySelector("#play-body");
const choicesEl = document.querySelector("#play-choices");
const endEl = document.querySelector("#play-end");
const messageEl = document.querySelector("#play-message");

let currentPlay = null;

// Turns "5" into 5, and anything that is not a positive integer into null
function toId(raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function buildChoiceButton(choice) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = choice.text;
  button.addEventListener("click", () => advance(choice.id));
  return button;
}

function buildPlayAgainButton() {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Play again";
  button.addEventListener("click", playAgain);
  return button;
}

function render(play) {
  currentPlay = play;
  const scene = play.currentScene;

  document.title = `${scene.title} | Interactive Fiction`;
  titleEl.textContent = scene.title;
  bodyEl.textContent = scene.body; // textContent: story text can never inject HTML

  if (scene.choices.length > 0) {
    choicesEl.replaceChildren(...scene.choices.map(buildChoiceButton));
    endEl.hidden = true;
  } else {
    // No choices: either a real ending, or an unfinished story
    endEl.textContent = scene.isEnding
      ? "The end."
      : "This scene has no choices, so the story stops here.";
    endEl.hidden = false;
    choicesEl.replaceChildren(buildPlayAgainButton());
  }
  sceneEl.hidden = false;
}

async function advance(choiceId) {
  const buttons = choicesEl.querySelectorAll("button");
  buttons.forEach((b) => (b.disabled = true)); // no double clicks while the request is in flight
  setMessage(messageEl, "Loading…", "loading");
  try {
    render(await makeMove(currentPlay.id, choiceId));
    setMessage(messageEl, "");
  } catch (error) {
    setMessage(messageEl, error.message, "error");
    buttons.forEach((b) => (b.disabled = false));
  }
}

async function playAgain() {
  setMessage(messageEl, "Loading…", "loading");
  try {
    const play = await startPlay(currentPlay.storyId);
    history.replaceState(null, "", `play.html?id=${play.id}`);
    render(play);
    setMessage(messageEl, "");
  } catch (error) {
    setMessage(messageEl, error.message, "error");
  }
}

async function begin() {
  const rawPlayId = params.get("id");
  const rawStoryId = params.get("storyId");

  setMessage(statusEl, "Loading…", "loading");
  try {
    let play;
    if (rawPlayId !== null) {
      const id = toId(rawPlayId);
      if (id === null) throw new Error("Invalid playthrough id in the address.");
      play = await getPlay(id);
    } else if (rawStoryId !== null) {
      const storyId = toId(rawStoryId);
      if (storyId === null) throw new Error("Invalid story id in the address.");
      play = await startPlay(storyId);
      // From now on this page is "playthrough N": a refresh must not start a new one
      history.replaceState(null, "", `play.html?id=${play.id}`);
    } else {
      throw new Error("No story selected. Go back and pick a story to play.");
    }
    render(play);
    setMessage(statusEl, "");
  } catch (error) {
    setMessage(statusEl, error.message, "error");
  }
}

begin();