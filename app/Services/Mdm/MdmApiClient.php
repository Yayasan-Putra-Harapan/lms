<?php

namespace App\Services\Mdm;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Pool;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class MdmApiClient
{
    public function __construct(
        private ?string $baseUrl = null,
        private ?string $token = null,
        private ?int $timeout = null,
        private ?bool $verifySsl = null,
    ) {
        $this->baseUrl = rtrim($this->baseUrl ?? (string) config('services.mdm.base_url'), '/');
        $this->token = $this->token ?? config('services.mdm.token');
        $this->timeout = $this->timeout ?? (int) config('services.mdm.timeout', 15);
        $this->verifySsl = $this->verifySsl ?? (bool) config('services.mdm.verify_ssl', true);
    }

    /**
     * Build a configured HTTP client with Sanctum Bearer token.
     */
    protected function request(bool $requiresToken = true): PendingRequest
    {
        if ($this->baseUrl === '') {
            throw new RuntimeException('MDM_BASE_URL belum dikonfigurasi.');
        }

        if ($requiresToken && empty($this->token)) {
            throw new RuntimeException('MDM_API_TOKEN belum dikonfigurasi pada file .env.');
        }

        $client = Http::baseUrl($this->baseUrl)
            ->acceptJson()
            ->timeout($this->timeout)
            ->retry(2, 300, throw: false);

        if (! $this->verifySsl) {
            $client = $client->withoutVerifying();
        }

        if ($requiresToken && ! empty($this->token)) {
            $client = $client->withToken($this->token);
        }

        return $client;
    }

    /**
     * Perform a GET request to the MDM API.
     *
     * @param  array<string, mixed>  $query
     * @return array<string, mixed>
     *
     * @throws RequestException
     */
    public function get(string $endpoint, array $query = []): array
    {
        $response = $this->request()->get($endpoint, $query);
        $response->throw();

        return $response->json() ?? [];
    }

    /**
     * Fetch all paginated items from a Laravel Resource Collection endpoint.
     * Fetches page 1 first to read `meta.last_page`, then fetches remaining pages in parallel batches.
     *
     * @param  array<string, mixed>  $query
     * @return array<int, array<string, mixed>>
     *
     * @throws RequestException
     */
    public function fetchAllPages(string $endpoint, array $query = [], int $batchSize = 6): array
    {
        $firstPayload = $this->get($endpoint, array_merge($query, ['page' => 1]));
        $allItems = $this->extractDataItems($firstPayload);
        $lastPage = (int) ($firstPayload['meta']['last_page'] ?? 1);

        if ($lastPage <= 1) {
            return $allItems;
        }

        foreach (array_chunk(range(2, $lastPage), max(1, $batchSize)) as $chunk) {
            $endpoints = [];
            foreach ($chunk as $page) {
                $endpoints[$page] = $endpoint.'?'.http_build_query(array_merge($query, ['page' => $page]));
            }

            $responses = $this->getPool($endpoints);

            foreach ($chunk as $page) {
                $payload = $responses[$page] ?? $this->get($endpoint, array_merge($query, ['page' => $page]));
                foreach ($this->extractDataItems($payload) as $item) {
                    $allItems[] = $item;
                }
            }
        }

        return $allItems;
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<int, array<string, mixed>>
     */
    protected function extractDataItems(array $payload): array
    {
        $items = $payload['data'] ?? [];
        if (! is_array($items)) {
            return [];
        }

        $result = [];
        foreach ($items as $item) {
            if (is_array($item)) {
                $result[] = $item;
            }
        }

        return $result;
    }

    /**
     * Fetch multiple GET endpoints concurrently using Http::pool().
     *
     * @param  array<int|string, string>  $endpoints
     * @return array<int|string, array<string, mixed>|null>
     */
    public function getPool(array $endpoints): array
    {
        if ($endpoints === []) {
            return [];
        }

        if ($this->baseUrl === '') {
            throw new RuntimeException('MDM_BASE_URL belum dikonfigurasi.');
        }

        if (empty($this->token)) {
            throw new RuntimeException('MDM_API_TOKEN belum dikonfigurasi pada file .env.');
        }

        $responses = Http::pool(function (Pool $pool) use ($endpoints): array {
            $requests = [];
            foreach ($endpoints as $key => $endpoint) {
                $req = $pool->as((string) $key)
                    ->baseUrl($this->baseUrl)
                    ->acceptJson()
                    ->timeout($this->timeout)
                    ->withToken($this->token);

                if (! $this->verifySsl) {
                    $req = $req->withoutVerifying();
                }

                $requests[] = $req->get($endpoint);
            }

            return $requests;
        });

        $results = [];
        foreach ($endpoints as $key => $endpoint) {
            $res = $responses[(string) $key] ?? null;
            $results[$key] = ($res instanceof Response && $res->successful())
                ? ($res->json() ?? [])
                : null;
        }

        return $results;
    }

    /**
     * Verify connection and token validity against MDM /v1/auth/me or /v1/units.
     *
     * @return array{ok: bool, message: string, user?: array<string, mixed>|null}
     */
    public function checkConnection(): array
    {
        try {
            $payload = $this->get('/v1/auth/me');

            return [
                'ok' => true,
                'message' => 'Koneksi ke API Master Data berhasil.',
                'user' => $payload['data'] ?? null,
            ];
        } catch (\Throwable $e) {
            return [
                'ok' => false,
                'message' => $e->getMessage(),
                'user' => null,
            ];
        }
    }

    /**
     * Authenticate credentials against MDM /v1/auth/login.
     *
     * @return array<string, mixed>|null
     */
    public function authenticate(string $login, string $password, ?string $deviceName = null): ?array
    {
        $response = $this->request(requiresToken: false)->post('/v1/auth/login', [
            'login' => $login,
            'password' => $password,
            'device_name' => $deviceName ?? 'LMS Putra Harapan',
        ]);

        if ($response->status() === 401 || $response->status() === 403 || $response->status() === 422) {
            return null;
        }

        $response->throw();

        return $response->json();
    }
}
