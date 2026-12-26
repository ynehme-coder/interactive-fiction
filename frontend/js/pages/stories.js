import { listStories } from "../storyApi.js";

const PER_PAGE = 6; // the server caps perPage at 50 whatever the client asks

const form = document.querySelector('form[role="search"]');
const searchInput = document.querySelector("#story-search");
const statusSelect = document.querySelector("#publication-status");
const storiesList = document.querySelector("#stories-list");
const storiesStatus = document.querySelector("#stories-status");
const pagination = document.querySelector("#pagination");
const prevButton = document.querySelector("#prev-page");
const nextButton = document.querySelector("#next-page");
const pageInfo = document.querySelector("#page-info");

let page = 1;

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
    pagination.hidden = true;
    storiesStatus.textContent = "Loading stories…"; // state 1: in flight

    const params = { page, perPage: PER_PAGE };
    if (searchInput.value.trim()) params.q = searchInput.value.trim();
    if (statusSelect.value) params.published = statusSelect.value;

    try {
        const result = await listStories(params);

        // The page we asked for no longer exists (stories were deleted): jump to the last one
        if (result.data.length === 0 && page > 1 && result.totalPages > 0) {
            page = result.totalPages;
            return loadStories();
        }

        storiesList.replaceChildren(...result.data.map(buildStory));

        if (result.data.length === 0) {
            storiesStatus.textContent = "No stories match your search."; // state 2: empty result
        } else {
            const first = (result.page - 1) * result.perPage + 1;
            const last = first + result.data.length - 1;
            storiesStatus.textContent = `Showing ${first}-${last} of ${result.total} stories.`;
        }

        pageInfo.textContent = `Page ${result.page} of ${result.totalPages}`;
        prevButton.disabled = result.page <= 1;
        nextButton.disabled = result.page >= result.totalPages;
        pagination.hidden = result.totalPages <= 1;
    } catch (error) {
        console.error(error);
        storiesStatus.textContent = `Could not load stories: ${error.message}`; // state 3: failure
    }
}

form.addEventListener("submit", (event) => {
    event.preventDefault();
    page = 1; // a new search starts at page 1
    loadStories();
});
statusSelect.addEventListener("change", () => {
    page = 1;
    loadStories();
});
prevButton.addEventListener("click", () => {
    page -= 1;
    loadStories();
});
nextButton.addEventListener("click", () => {
    page += 1;
    loadStories();
});

loadStories();