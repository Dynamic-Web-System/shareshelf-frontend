<script setup lang="ts">
import { RouterLink } from 'vue-router';
</script>

<template>
  <div class="container py-5">
    <section class="mb-5">
      <h1 class="mb-4">ShareShelf</h1>
      <p class="lead mb-0">
        Borrow things from people nearby instead of buying something you only
        need once. Share what you have, find what you need, and make better use
        of the things around you.
      </p>
    </section>

    <div class="d-flex justify-content-center">
      <RouterLink :to="{ name: 'ResourceHome' }" class="btn btn-primary">
        Browse resources
      </RouterLink>
    </div>
  </div>
</template>
