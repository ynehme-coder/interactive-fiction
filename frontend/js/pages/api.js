// TODO: Implement each helper with fetch() and handle non-success responses.

import { title } from "node:process";

// TODO: GET /api/stories
export async function listStories() {
    const response = await fetch("/api/stories");

    if(!response.ok){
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
}

// TODO: GET /api/stories/:id/scenes
export async function listScenes(storyId) {
    const response = await fetch(`/api/scenes/${StoryId}`);

    if(!response.ok){
        throw new Error("Failed to fetch scenes");
    }

    return await response.json();
}

// TODO: POST /api/stories/:id/scenes
export async function createScene(storyId, sceneData) {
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

// TODO: GET /api/scenes/:id
export async function getScene(sceneId) {}

// TODO: PATCH /api/scenes/:id
export async function updateScene(sceneId, updates) {}

// TODO: DELETE /api/scenes/:id
export async function deleteScene(sceneId) {}
