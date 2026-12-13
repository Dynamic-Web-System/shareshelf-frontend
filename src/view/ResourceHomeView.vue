<script lang="ts" setup>
import { useKeycloak } from '@dsb-norge/vue-keycloak-js';
import { onMounted, ref } from 'vue';

import { createResource, getResources } from '@/api/resources';
import type { Resource } from '@/types/resources';

const keycloak = useKeycloak();
const resources = ref<Resource[]>([]);
const loading = ref(true);
const error = ref('');
const showForm = ref(false);
const saving = ref(false);
const createError = ref('');
const name = ref('');
const description = ref('');
const availableFrom = ref('');
const availableUntil = ref('');

const resetForm = () => {
  name.value = '';
  description.value = '';
  availableFrom.value = '';
  availableUntil.value = '';
  createError.value = '';
};

const toggleForm = () => {
  showForm.value = !showForm.value;
  resetForm();
};

const submitResource = async () => {
  createError.value = '';
  saving.value = true;
  try {
    // The datetime-local value has no time zone, so toISOString() makes it UTC
    const created = await createResource({
      name: name.value,
      description: description.value,
      available_from: new Date(availableFrom.value).toISOString(),
      available_until: new Date(availableUntil.value).toISOString(),
    });
    resources.value.push(created);
    resetForm();
    showForm.value = false;
  } catch (error_) {
    createError.value =
      error_ instanceof Error ? error_.message : 'Something went wrong';
  } finally {
    saving.value = false;
  }
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

onMounted(async () => {
  try {
    resources.value = await getResources();
  } catch (error_) {
    error.value =
      error_ instanceof Error ? error_.message : 'Something went wrong';
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="page">
    <div class="container">
      <template v-if="keycloak.authenticated">
        <div class="actions">
          <button
            class="btn btn-primary btn-sm"
            type="button"
            @click="toggleForm"
          >
            {{ showForm ? 'Cancel' : 'Add resource' }}
          </button>
          <RouterLink
            :to="{ name: 'MyBookings' }"
            class="btn btn-primary btn-sm"
          >
            My bookings
          </RouterLink>
          <RouterLink
            v-if="keycloak.hasRealmRole?.('admin')"
            :to="{ name: 'AdminBookings' }"
            class="btn btn-outline-primary btn-sm"
          >
            All bookings
          </RouterLink>
        </div>
        <form v-if="showForm" class="add-form" @submit.prevent="submitResource">
          <input
            v-model="name"
            class="form-control form-control-sm"
            maxlength="100"
            placeholder="Name"
            required
          />
          <textarea
            v-model="description"
            class="form-control form-control-sm"
            placeholder="Description"
            rows="2"
          />
          <label class="form-label">
            Available from
            <input
              v-model="availableFrom"
              class="form-control form-control-sm"
              required
              type="datetime-local"
            />
          </label>
          <label class="form-label">
            Available until
            <input
              v-model="availableUntil"
              :min="availableFrom"
              class="form-control form-control-sm"
              required
              type="datetime-local"
            />
          </label>
          <p v-if="createError" class="message error">{{ createError }}</p>
          <button
            :disabled="saving"
            class="btn btn-success btn-sm"
            type="submit"
          >
            {{ saving ? 'Saving…' : 'Create' }}
          </button>
        </form>
      </template>

      <p v-if="loading" class="message">Loading…</p>
      <p v-else-if="error" class="message error">{{ error }}</p>
      <p v-else-if="resources.length === 0" class="message">
        No resources yet.
      </p>

      <template v-else>
        <RouterLink
          v-for="resource in resources"
          :key="resource.id"
          :to="{ name: 'ResourceDetails', params: { id: resource.id } }"
          class="window"
        >
          <div class="titlebar">
            <span>{{ resource.name }}</span>
            <span class="muted">#{{ resource.id }}</span>
          </div>
          <div class="content">
            <div>{{ resource.description }}</div>
            <div>
              <strong>Available:</strong>
              {{ formatDate(resource.availableFrom) }} –
              {{ formatDate(resource.availableUntil) }}
            </div>
          </div>
        </RouterLink>
      </template>
    </div>
  </div>
</template>

<style scoped>
* {
  box-sizing: border-box;
}

.page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #e9ecef;
  font-family: system-ui, sans-serif;
}

/* The tall centered column */
.container {
  width: 400px;
  max-width: 90vw;
  height: 85vh;
  background: #ffffff;
  border: 2px solid #343a40;
  border-radius: 8px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
}

/* One resource window per line; the whole window is a link */
.window {
  width: 100%;
  flex-shrink: 0;
  background: #f8f9fa;
  border: 1px solid #6c757d;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
  color: inherit;
  text-decoration: none;
  transition:
    transform 0.1s,
    box-shadow 0.1s;
}

.window:hover,
.window:focus-visible {
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}

.titlebar {
  background: #343a40;
  color: #fff;
  font-size: 12px;
  padding: 3px 6px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 3px 3px 0 0;
}

.muted {
  opacity: 0.85;
}

.content {
  padding: 6px;
  font-size: 12px;
  color: #333;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.add-form {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border: 1px solid #6c757d;
  border-radius: 4px;
  background: #f8f9fa;
  font-size: 12px;
}

.add-form .form-label {
  margin: 0;
  width: 100%;
}

.message {
  margin: auto;
  font-size: 14px;
  color: #6c757d;
}

.message.error {
  color: #c0392b;
}
.actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.actions .btn {
  flex: 1;
}
</style>
