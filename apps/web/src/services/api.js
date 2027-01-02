const configuredApiBase = import.meta.env.VITE_API_URL?.trim();

export const API_BASE = (
    configuredApiBase ||
    (import.meta.env.DEV ? 'http://localhost:5000' : '')
).replace(/\/+$/, '');

export function apiUrl(path) {
    if (!API_BASE) {
        throw new Error('API configuration missing. Set VITE_API_URL.');
    }

    if (!path.startsWith('/')) {
        throw new Error('API path must start with /.');
    }

    return `${API_BASE}${path}`;
}

export async function apiFetch(path, options = {}, retry = true) {
    const res = await fetch(apiUrl(path), {
        ...options,
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {}),
        },
    });

    if (res.status === 401 && retry && !path.startsWith('/api/auth/')) {
        const refreshRes = await fetch(apiUrl('/api/auth/refresh'), {
            method: 'POST',
            credentials: 'include',
        });

        if (refreshRes.ok) {
            return apiFetch(path, options, false);
        }
    }

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
        throw new Error(data.error || 'Request failed');
    }

    return data;
}