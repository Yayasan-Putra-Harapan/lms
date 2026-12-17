<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'mdm' => [
        'base_url' => env('MDM_BASE_URL', 'https://mdm.putraharapan.my.id/api'),
        'token' => env('MDM_API_TOKEN'),
        'auth_enabled' => env('MDM_AUTH_ENABLED', false),
        'timeout' => (int) env('MDM_TIMEOUT', 15),
        'verify_ssl' => env('MDM_VERIFY_SSL', true),
        'cache_ttl' => (int) env('MDM_CACHE_TTL', 1800),
    ],

    'sso' => [
        'base_url' => rtrim((string) env('SSO_BASE_URL', 'https://sso.putraharapan.my.id'), '/'),
        'internal_url' => rtrim((string) env('SSO_INTERNAL_URL', env('SSO_BASE_URL', 'https://sso.putraharapan.my.id')), '/'),
        'client_id' => env('SSO_CLIENT_ID'),
        'client_secret' => env('SSO_CLIENT_SECRET'),
        'redirect' => env('SSO_REDIRECT_URI'),
        'scope' => env('SSO_SCOPE', 'openid profile email mdm'),
        'verify_ssl' => (bool) env('SSO_VERIFY_SSL', true),
    ],

];
