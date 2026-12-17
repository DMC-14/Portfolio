<?php
// Portfolio Studio — Authentication & Data Helper
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

define('DATA_FILE', dirname(__DIR__) . '/data/portfolio.json');
define('ADMIN_CONFIG_FILE', dirname(__DIR__) . '/data/admin_auth.json');
define('MAX_LOGIN_ATTEMPTS', 5);
define('LOCKOUT_SECONDS', 300); // 5 minutes

function get_admin_config(): array {
    if (!file_exists(ADMIN_CONFIG_FILE)) {
        $default = [
            'username' => 'admin',
            'email' => 'cabanasdaniel395@gmail.com',
            // Default password: ChangeMe123! (change this from the dashboard)
            'password_hash' => password_hash('admin123', PASSWORD_DEFAULT),
            'failed_attempts' => 0,
            'locked_until' => 0
        ];
        file_put_contents(ADMIN_CONFIG_FILE, json_encode($default, JSON_PRETTY_PRINT));
        return $default;
    }
    $raw = file_get_contents(ADMIN_CONFIG_FILE);
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function save_admin_config(array $cfg): void {
    file_put_contents(ADMIN_CONFIG_FILE, json_encode($cfg, JSON_PRETTY_PRINT));
}

function is_logged_in(): bool {
    return !empty($_SESSION['admin_authenticated']) && $_SESSION['admin_authenticated'] === true;
}

function require_auth(): void {
    if (!is_logged_in()) {
        header('Location: login.php');
        exit;
    }
}

function csrf_token(): string {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(24));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf(?string $token): bool {
    return !empty($token) && !empty($_SESSION['csrf_token']) && hash_equals($_SESSION['csrf_token'], $token);
}

function load_portfolio_data(): array {
    if (!file_exists(DATA_FILE)) {
        return [];
    }
    $decoded = json_decode(file_get_contents(DATA_FILE), true);
    return is_array($decoded) ? $decoded : [];
}

function save_portfolio_data(array $data): bool {
    return file_put_contents(DATA_FILE, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)) !== false;
}

function h(?string $str): string {
    return htmlspecialchars((string)$str, ENT_QUOTES, 'UTF-8');
}
