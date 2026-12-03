<script lang="ts" setup>
import { useKeycloak } from '@dsb-norge/vue-keycloak-js';

const keycloak = useKeycloak();
</script>

<template>
  <h1>Need Auth</h1>
  <p>keycloak.authenticated: {{ keycloak.authenticated }}</p>
  <p>keycloak.fullName: {{ keycloak.fullName }}</p>
  <p>keycloak.userName: {{ keycloak.userName }}</p>

  <p>keycloak.email: {{ keycloak.tokenParsed?.email }}</p>
</template>
