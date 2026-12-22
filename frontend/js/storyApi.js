import { api } from "./api.js";

// Stories
export function listStories(params = {}) {
  // params can hold q, published, page, perPage
  const query = new URLSearchParams(params).toString();
  return api(`/stories${query ? `?${query}` : ""}`);
}
export const createStory = (storyData) => api("/stories", { method: "POST", body: storyData });
export const getStory = (id) => api(`/stories/${id}`);
export const updateStory = (id, updates) => api(`/stories/${id}`, { method: "PATCH", body: updates });
export const deleteStory = (id) => api(`/stories/${id}`, { method: "DELETE" });
export const publishStory = (id) => api(`/stories/${id}/publish`, { method: "POST" });

// Scenes
export const listScenes = (storyId) => api(`/stories/${storyId}/scenes`);
export const createScene = (storyId, data) =>
  api(`/stories/${storyId}/scenes`, { method: "POST", body: data });
export const getScene = (id) => api(`/scenes/${id}`);
export const updateScene = (id, updates) => api(`/scenes/${id}`, { method: "PATCH", body: updates });
export const deleteScene = (id) => api(`/scenes/${id}`, { method: "DELETE" });