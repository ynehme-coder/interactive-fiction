// TODO: GET /api/scenes/:id
export async function getScene(sceneId) {
    const response = await fetch(`/api/scenes/${sceneId}`);

    if (!response.ok) {
        throw new Error("Failed to fetch scene");
    }

    return await response.json();
}

// TODO: PATCH /api/scenes/:id
export async function updateScene(sceneId, updates) {
    const response = await fetch(`/api/scenes/${sceneId}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(updates)
    });

    if (!response.ok) {
        throw new Error("Failed to update scene");
    }

    return await response.json();
}

// TODO: DELETE /api/scenes/:id
export async function deleteScene(sceneId) {
    const response = await fetch(`/api/scenes/${sceneId}`, {
        method: "DELETE"
    });

    if (!response.ok) {
        throw new Error("Failed to delete scene");
    }

    return response.status === 204 ? null : await response.json();
}
