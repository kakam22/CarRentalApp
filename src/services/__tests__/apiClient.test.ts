import { apiClient, ApiError } from '../apiClient';
import { API_BASE_URL } from '../../config/api';

const mockFetch = jest.fn();

const response = (status: number, body?: unknown): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body)),
  }) as Response;

describe('apiClient', () => {
  beforeEach(() => {
    mockFetch.mockReset();
    globalThis.fetch = mockFetch as unknown as typeof fetch;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('builds the URL from the base URL and parses JSON', async () => {
    mockFetch.mockResolvedValue(response(200, [{ vehicleId: 1 }]));

    const data = await apiClient.get('/api/vehicles');

    expect(mockFetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/api/vehicles`,
      expect.objectContaining({ method: 'GET' })
    );
    expect(data).toEqual([{ vehicleId: 1 }]);
  });

  it('adds a leading slash when the endpoint has none', async () => {
    mockFetch.mockResolvedValue(response(200, {}));

    await apiClient.get('api/vehicles');

    expect(mockFetch.mock.calls[0][0]).toBe(`${API_BASE_URL}/api/vehicles`);
  });

  it('sends a JSON body and headers on POST', async () => {
    mockFetch.mockResolvedValue(response(201, { reservationId: 7 }));

    await apiClient.post('/api/reservations', { vehicle: { vehicleId: 1 } });

    const [, init] = mockFetch.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ vehicle: { vehicleId: 1 } }));
    expect(init.headers['Content-Type']).toBe('application/json');
  });

  it('returns an empty object for 204 No Content', async () => {
    mockFetch.mockResolvedValue(response(204));

    await expect(apiClient.delete('/api/vehicles/1')).resolves.toEqual({});
  });

  it('throws ApiError with the server message on an error status', async () => {
    mockFetch.mockResolvedValue(response(404, { message: 'Vehicle not found' }));

    await expect(apiClient.get('/api/vehicles/99')).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      message: 'Vehicle not found',
    });
  });

  it('uses a generic message when the error body has none', async () => {
    mockFetch.mockResolvedValue(response(500, 'oops'));

    await expect(apiClient.get('/api/vehicles')).rejects.toMatchObject({
      status: 500,
      message: 'Request failed with status 500',
    });
  });

  it('turns a network failure into ApiError with status 0 instead of crashing', async () => {
    mockFetch.mockRejectedValue(new TypeError('Network request failed'));

    const error = (await apiClient.get('/api/vehicles').catch((e: unknown) => e)) as ApiError;

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
  });

  it('aborts a request that hangs for 8 seconds', async () => {
    jest.useFakeTimers();
    mockFetch.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal!.addEventListener('abort', () => reject(new Error('Aborted')));
        })
    );

    const pending = apiClient.get('/api/vehicles').catch((e: unknown) => e as ApiError);
    jest.advanceTimersByTime(7999);
    expect(mockFetch.mock.calls[0][1].signal.aborted).toBe(false);
    jest.advanceTimersByTime(1);

    const error = (await pending) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
  });
});
