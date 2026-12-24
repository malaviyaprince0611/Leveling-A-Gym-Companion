/** WebGPU inference is replaced by the native LiteRT model in Capacitor builds. */
export const WEB_QWEN_DOWNLOAD_MB = 570;
export const isWebQwenReady = () => false;
export const prepareWebQwen = async () => {
    throw new Error("Browser WebGPU GymTrainerAi is unavailable in the native app. Use the bundled on-device model.");
};
export const replyWithWebQwen = async () => {
    throw new Error("Browser WebGPU GymTrainerAi is unavailable in the native app. Use the bundled on-device model.");
};
export const forgetWebQwen = () => {};
