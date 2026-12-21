const API_URL = "/api/stories";

const form = document.querySelector('form[role="search"]');
const searchInput = document.querySelector("#story-search");
const statusSelect = document.querySelector("#publication-status");
const storiesList = document.querySelector("#stories-list");
const storiesStatus = document.querySelector("#stories-status");

let stories = [];

function isPublished(story) {
    return Boolean(story.published ?? story.isPublished);
}

function renderStories() {
    const query = searchInput.value.trim().toLowerCase();
    const publicationStatus = statusSelect.value;

    const filteredStories = stories.filter((story) => {
        const title = String(story.title ?? story.name ?? "").toLowerCase();
        const description = String(story.description ?? "").toLowerCase();
        const matchesText = title.includes(query) || description.includes(query);
        const matchesStatus =
            publicationStatus === "" ||
            String(isPublished(story)) === publicationStatus;

        return matchesText && matchesStatus;
    });

    storiesList.replaceChildren();

    for (const story of filteredStories) {
        const item = document.createElement("li");
        const title = document.createElement("h3");
        const description = document.createElement("p");
        const badge = document.createElement("span");

        title.textContent = story.title ?? story.name ?? "Untitled story";
        description.textContent = story.description ?? "No description yet.";
        badge.textContent = isPublished(story) ? "Published" : "Draft";

        item.append(title, description, badge);
        storiesList.append(item);
    }

    storiesStatus.textContent = filteredStories.length
        ? `Showing ${filteredStories.length} of ${stories.length} stories.`
        : "No stories match your search.";
}

form.addEventListener("submit", (event) => {
    event.preventDefault();
    renderStories();
});

searchInput.addEventListener("input", renderStories);
statusSelect.addEventListener("change", renderStories);

async function loadStories() {
    storiesStatus.textContent = "Loading stories…";

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error(`Request failed (${response.status})`);
        }

        const data = await response.json();
        stories = Array.isArray(data) ? data : data.stories ?? [];
        renderStories();
    } catch (error) {
        console.error("Could not load stories:", error);
        storiesStatus.textContent =
            "Could not load stories. Check that the API is running.";
    }
}

loadStories();