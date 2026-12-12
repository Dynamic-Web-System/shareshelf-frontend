<script lang="ts" setup>
import { useKeycloak } from '@dsb-norge/vue-keycloak-js';
import { RouterLink } from 'vue-router';

const keycloak = useKeycloak();

const login = () => keycloak.login?.({ redirectUri: location.href });
const register = () => keycloak.register?.({ redirectUri: location.href });
const logout = () => keycloak.logoutFn?.();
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
            <span class="navbar-text me-3">{{
              keycloak.fullName || keycloak.userName
            }}</span>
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
