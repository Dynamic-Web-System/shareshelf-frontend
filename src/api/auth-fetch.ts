import { getKeycloak } from '@/keycloak';

const authFetch = async (
  url: string,
  options: RequestInit = {},
): Promise<Response> => {
  const keycloak = await getKeycloak();
  await keycloak.updateToken(30);

  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${keycloak.token}`);

  return fetch(url, { ...options, headers });
};

export { authFetch };
