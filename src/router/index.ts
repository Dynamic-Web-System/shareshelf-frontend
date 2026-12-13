import { useKeycloak } from '@dsb-norge/vue-keycloak-js';
import { createRouter, createWebHistory } from 'vue-router';

import { keycloakReady } from '@/keycloak';

const INITIAL_TITLE = document.title;

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'Home',
      component: () => import('@/view/HomeView.vue'),
      meta: { title: 'Home' },
    },
    {
      path: '/need-auth',
      name: 'NeedAuth',
      component: () => import('@/view/NeedAuthView.vue'),
      meta: { title: 'Need Auth', requiresAuth: true },
    },
    {
      path: '/me',
      name: 'Me',
      component: () => import('@/view/MeView.vue'),
      meta: { title: 'My account', requiresAuth: true },
    },

    // Resource Service routes
    {
      path: '/resource-home',
      name: 'ResourceHome',
      component: () => import('@/view/ResourceHomeView.vue'),
      meta: { title: 'Resource Home', requiresAuth: false },
    },

    {
      path: '/resource-home/:id',
      name: 'ResourceDetails',
      component: () => import('@/view/ResourceDetailsView.vue'),
      meta: { title: 'Resource Details', requiresAuth: false },
    },
    {
      path: '/resource-home/mine',
      name: 'MyBookings',
      component: () => import('@/view/MyBookings.vue'),
      meta: { title: 'My Bookings', requiresAuth: true },
    },
    {
      path: '/resource-home/admin',
      name: 'AdminBookings',
      component: () => import('@/view/AllBookingsView.vue'),
      meta: { title: 'Admin Bookings', requiresAuth: true },
    },
  ],
});

router.beforeEach(async (to) => {
  const { title } = to.meta;

  if (to.meta.requiresAuth) {
    await keycloakReady;
    const keycloak = useKeycloak();

    if (!keycloak.authenticated) {
      await keycloak.login?.({ redirectUri: location.href });
      return false;
    }

    // Clear the fragment left by Keycloak.
    if (to.hash) {
      return {
        ...to,
        hash: '',
      };
    }
  }

  const resolvedTitle = typeof title === 'function' ? title(to) : title;
  document.title = `${resolvedTitle} \u00B7 ${INITIAL_TITLE}`;
});

export default router;
