import { listStories } from "../storyApi.js";

const form = document.querySelector('form[role="search"]');
const searchInput = document.querySelector("#story-search");
const statusSelect = document.querySelector("#publication-status");
const storiesList = document.querySelector("#stories-list");
const storiesStatus = document.querySelector("#stories-status");

function buildStory(story) {
    const item = document.createElement("li");

    const title = document.createElement("h3");
    title.textContent = story.title;

    const summary = document.createElement("p");
    summary.textContent = story.summary || "No summary yet.";

    const isPublished =
        story.published === true ||
        story.published === "Published" ||
        story.published === "true";

    const badge = document.createElement("span");
    badge.className = isPublished
        ? "story-status is-published"
        : "story-status is-draft";
    badge.textContent = isPublished ? "Published" : "Draft";

    const actions = document.createElement("div");
    actions.className = "story-actions";

    if (isPublished) {
        const play = document.createElement("a");
        play.className = "story-action play-action";
        play.href = `play.html?storyId=${encodeURIComponent(story.id)}`;
        play.textContent = "Play";
        actions.append(play);
    }

    const edit = document.createElement("a");
    edit.className = "story-action edit-action";
    edit.href = `story-editor.html?id=${encodeURIComponent(story.id)}`;
    edit.textContent = "Edit";

    actions.append(edit);
    item.append(title, summary, badge, actions);
    return item;
}

async function loadStories() {
    storiesList.replaceChildren();
    storiesStatus.textContent = "Loading stories…"; // state 1: in flight

    const params = {};
    if (searchInput.value.trim()) params.q = searchInput.value.trim();
    if (statusSelect.value) params.published = statusSelect.value;

    try {
        const result = await listStories(params);
        storiesList.replaceChildren(...result.data.map(buildStory));
        storiesStatus.textContent = result.data.length
            ? `Showing ${result.data.length} of ${result.total} stories.` // state 2: result
            : "No stories match your search.";
    } catch (error) {
        console.error(error);
        storiesStatus.textContent = `Could not load stories: ${error.message}`; // state 3: failure
    }
}

form.addEventListener("submit", (event) => {
    event.preventDefault();
    loadStories();
});
statusSelect.addEventListener("change", loadStories);

loadStories();