<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router';

import AppHeader from '@/components/AppHeader.vue';
</script>

<template>
  <div class="d-flex min-vh-100 flex-column">
    <AppHeader />
    <main class="container mt-5 flex-grow-1">
      <RouterView />
    </main>
    <footer class="container mt-auto border-top py-4 text-center">
      <RouterLink :to="{ name: 'Gdpr' }">Privacy</RouterLink>
    </footer>
  </div>
</template>
