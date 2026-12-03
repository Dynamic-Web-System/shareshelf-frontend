// oxlint-disable eslint/init-declarations
let esolveKeycloakReady!: () => void;

export const keycloakReady = new Promise<void>((resolve) => {
  esolveKeycloakReady = resolve;
});

export const setKeycloakReady = (): void => {
  esolveKeycloakReady();
};
