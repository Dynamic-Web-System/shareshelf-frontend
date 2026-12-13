// oxlint-disable eslint/init-declarations
import type Keycloak from 'keycloak-js';

let esolveKeycloakReady!: () => void;
let keycloakInstance!: Keycloak;

export const keycloakReady = new Promise<void>((resolve) => {
  esolveKeycloakReady = resolve;
});

export const setKeycloakReady = (keycloak: Keycloak): void => {
  keycloakInstance = keycloak;
  esolveKeycloakReady();
};

export const getKeycloak = async (): Promise<Keycloak> => {
  await keycloakReady;
  return keycloakInstance;
};
