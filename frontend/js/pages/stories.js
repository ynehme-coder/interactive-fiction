// TODO: Implement each helper with fetch() and handle non-success responses.

// TODO: GET /api/stories
export async function listStories() {
    const response = await fetch("/api/stories");

    if (!response.ok) {
        throw new Error("Failed to fetch stories");
    }

    return await response.json();
}

// TODO: POST /api/stories
export async function createStory(storyData) {
    const response = await fetch("/api/stories", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(storyData)
    });

    if (!response.ok) {
        throw new Error("Failed to create story");
    }

    return await response.json();
}

// TODO: GET /api/stories/:id
export async function getStory(storyId) {
    const response = await fetch(`/api/stories/${storyId}`);

    if (!response.ok) {
        throw new Error("Failed to fetch story");
    }

    return await response.json();
}

// TODO: PATCH /api/stories/:id
export async function updateStory(storyId, updates) {
    const response = await fetch(`/api/stories/${storyId}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(updates)
    });

    if (!response.ok) {
        throw new Error("Failed to update story");
    }

    return await response.json();
}

// TODO: DELETE /api/stories/:id
export async function deleteStory(storyId) {
    const response = await fetch(`/api/stories/${storyId}`, {
        method: "DELETE"
    });

    if (!response.ok) {
        throw new Error("Failed to delete story");
    }

    return response.status === 204 ? null : await response.json();
}

