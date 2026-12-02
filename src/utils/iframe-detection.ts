
/**
 * Detects if the application is running inside an iframe
 * @returns boolean indicating if running in iframe
 */
export const isRunningInIframe = (): boolean => {
  try {
    return window.self !== window.top;
  } catch (error) {
    // If we can't access window.top due to cross-origin restrictions,
    // we're likely in an iframe
    return true;
  }
};
