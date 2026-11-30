// Models loaded after startup pass through warm() before joining the scene: main.js uploads their
// textures one per frame and compiles shaders in the background, so a new model never freezes a frame.
export let warm = async (obj) => obj;
export const setWarm = (f) => { warm = f; };
