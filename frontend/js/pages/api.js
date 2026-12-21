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
    // const response = await fetch("/api/stories");

    // if(!response.ok){
    //     throw new Error("Failed to fetch stories");
    // }

    // return await response.json();
}

// TODO: PATCH /api/stories/:id
export async function updateStory(storyId, updates) {}

// TODO: DELETE /api/stories/:id
export async function deleteStory(storyId) {}

// TODO: GET /api/stories/:id/scenes
export async function listScenes(storyId) {}

// TODO: POST /api/stories/:id/scenes
export async function createScene(storyId, sceneData) {}

// TODO: GET /api/scenes/:id
export async function getScene(sceneId) {}

// TODO: PATCH /api/scenes/:id
export async function updateScene(sceneId, updates) {}

// TODO: DELETE /api/scenes/:id
export async function deleteScene(sceneId) {}
