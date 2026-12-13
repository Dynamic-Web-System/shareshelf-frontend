import VueKeyCloak from '@dsb-norge/vue-keycloak-js';
import { createApp } from 'vue';

import 'bootstrap/dist/css/bootstrap.min.css';
import '@/style.css';
import App from '@/App.vue';
import { setKeycloakReady } from '@/keycloak';
import router from '@/router';

const app = createApp(App);

app.use(router);

app.use(VueKeyCloak, {
  config: {
    realm: import.meta.env.VITE_KEYCLOAK_REALM,
    url: import.meta.env.VITE_KEYCLOAK_URL,
    clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID,
  },
  init: {
    onLoad: 'check-sso',
    enableLogging: import.meta.env.DEV,
  },
  onReady: (keycloak) => {
    setKeycloakReady(keycloak);
  },
});

app.mount('#app');
