<script lang="ts" setup>
import { useKeycloak } from '@dsb-norge/vue-keycloak-js';
import { RouterLink, useRouter } from 'vue-router';

const keycloak = useKeycloak();
const router = useRouter();

const login = () => keycloak.login?.({ redirectUri: location.href });
const register = () => keycloak.register?.({ redirectUri: location.href });
const logout = async () => {
  await router.replace({ name: 'Home' });
  await keycloak.logoutFn?.();
};
</script>

<template>
  <header>
    <nav class="navbar md:navbar-expand bg-1">
      <div class="container-fluid">
        <RouterLink :to="{ name: 'Home' }" class="navbar-brand">
          Shareshelf
        </RouterLink>

        <div v-if="keycloak.ready" class="ms-auto">
          <template v-if="keycloak.authenticated">
            <RouterLink :to="{ name: 'Me' }" class="btn btn-link me-2">
              {{ keycloak.fullName || keycloak.userName }}
            </RouterLink>
            <button
              type="button"
              class="btn btn-outline-secondary"
              @click="logout"
            >
              Disconnect
            </button>
          </template>
          <template v-else>
            <button
              type="button"
              class="btn btn-outline-primary me-2"
              @click="login"
            >
              Login
            </button>
            <button type="button" class="btn btn-primary" @click="register">
              Create an account
            </button>
          </template>
        </div>
      </div>
    </nav>
  </header>
</template>
