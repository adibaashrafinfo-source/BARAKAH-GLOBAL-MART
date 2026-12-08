<?php
// 1) Copy this file to config.php  2) Fill in your cPanel MySQL details  3) Change JWT_SECRET
return [
    'db_host' => 'localhost',
    'db_name' => 'cpaneluser_barakah',     // cPanel > MySQL Databases
    'db_user' => 'cpaneluser_barakah',
    'db_pass' => 'CHANGE_ME',

    // Long random string. Generate one: https://www.random.org/strings/ or run: php -r "echo bin2hex(random_bytes(32));"
    'jwt_secret' => 'CHANGE_ME_TO_A_LONG_RANDOM_STRING',
    'token_ttl_days' => 30,

    // Where uploaded product images are saved (filesystem) and served from (URL)
    'upload_dir' => __DIR__ . '/../uploads',
    'upload_url' => '/uploads',
    'max_upload_mb' => 3,

    // Your live domain (used in sitemap.xml)
    'site_url' => 'https://barakahglobalmart.com',

    // Frontend origins allowed to call the API (only needed if frontend is on another domain, e.g. Vercel preview)
    'cors_origins' => ['https://barakahglobalmart.com', 'https://www.barakahglobalmart.com'],

    'debug' => false,   // true shows SQL errors — never leave on in production
];
