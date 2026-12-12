<script lang="ts" setup>
import { useKeycloak } from '@dsb-norge/vue-keycloak-js';
import { useRouter } from 'vue-router';

const keycloak = useKeycloak();
const router = useRouter();

const deleteAccount = async () => {
  const confirmed = confirm('Are you sure you want to delete your account ?');

  if (confirmed) {
    const { token } = keycloak;
    const response = await fetch('/users/me', {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!response.ok) {
      alert('Failed to delete account');
      return;
    }
    await router.replace({ name: 'Home' });
    await keycloak.logoutFn?.();
  }
};
</script>

<template>
  <section class="container py-4">
    <h1 class="mb-4">My account</h1>

    <p class="fw-bold mb-1">Name</p>
    <p class="">{{ keycloak.fullName }}</p>

    <p class="fw-bold mb-1">Email</p>
    <p class="">{{ keycloak.tokenParsed?.email }}</p>

    <p class="fw-bold mb-1">Password</p>
    <p class="">
      <button
        type="button"
        class="btn btn-link p-0"
        :disabled="!keycloak.accountManagement"
        @click="keycloak.accountManagement!()"
      >
        Change my password in keycloak
      </button>
    </p>

    <div class="border-top mt-4">
      <button
        type="button"
        class="btn-solid theme-danger mt-4"
        @click="deleteAccount"
      >
        Delete my account
      </button>
    </div>
  </section>
</template>
