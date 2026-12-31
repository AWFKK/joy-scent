<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOrigins = [
    'https://joyscent.com.tr',
    'https://www.joyscent.com.tr',
    'https://awfkk.github.io',
    'http://127.0.0.1:8765',
    'http://localhost:8765',
];
if ($origin !== '' && in_array($origin, $allowedOrigins, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Accept');
}

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if (PHP_SAPI !== 'cli' && ($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(405, ['error' => 'Method not allowed']);
}

if ($origin !== '' && !in_array($origin, $allowedOrigins, true) && PHP_SAPI !== 'cli') {
    respond(403, ['error' => 'Origin not allowed']);
}

try {
    $raw = PHP_SAPI === 'cli' ? stream_get_contents(STDIN) : file_get_contents('php://input');
    $payload = json_decode($raw ?: '{}', true);
    if (!is_array($payload)) {
        throw new InvalidArgumentException('JSON object required');
    }
    $values = clean_submission($payload);
    if ($values['website'] !== '') {
        respond(200, ['ok' => true]);
    }
    $config = load_mail_config();
    send_inquiry_emails($config, $values);
    archive_inquiry($values);
    respond(200, ['ok' => true]);
} catch (InvalidArgumentException $error) {
    respond(400, ['error' => $error->getMessage()]);
} catch (Throwable $error) {
    respond(502, ['error' => 'The inquiry could not be emailed']);
}

function respond(int $status, array $payload): void
{
    if (PHP_SAPI !== 'cli') {
        http_response_code($status);
    }
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit($status >= 400 ? 1 : 0);
}

function load_mail_config(): array
{
    $config = [
        'smtp_host' => getenv('SMTP_HOST') ?: '',
        'smtp_port' => getenv('SMTP_PORT') ?: '',
        'smtp_tls' => getenv('SMTP_TLS') ?: '',
        'smtp_user' => getenv('SMTP_USER') ?: '',
        'smtp_password' => getenv('SMTP_PASSWORD') ?: '',
        'smtp_from' => getenv('SMTP_FROM') ?: '',
        'from_name' => getenv('MAIL_FROM_NAME') ?: '',
        'mail_to' => getenv('MAIL_TO') ?: '',
    ];

    foreach ([__DIR__ . '/mail-config.php', dirname(__DIR__) . '/mail-config.php'] as $file) {
        if (is_file($file)) {
            $loaded = require $file;
            if (is_array($loaded)) {
                $config = array_merge($config, array_filter($loaded, static fn($value) => $value !== null && $value !== ''));
            }
            break;
        }
    }

    foreach ([dirname(__DIR__) . '/.env', __DIR__ . '/.env'] as $file) {
        if (!is_file($file)) {
            continue;
        }
        foreach (file($file, FILE_IGNORE_NEW_LINES) as $line) {
            $line = trim($line);
            if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) {
                continue;
            }
            [$key, $value] = explode('=', $line, 2);
            $map = [
                'SMTP_HOST' => 'smtp_host',
                'SMTP_PORT' => 'smtp_port',
                'SMTP_TLS' => 'smtp_tls',
                'SMTP_USER' => 'smtp_user',
                'SMTP_PASSWORD' => 'smtp_password',
                'SMTP_FROM' => 'smtp_from',
                'MAIL_FROM_NAME' => 'from_name',
                'MAIL_TO' => 'mail_to',
            ];
            $key = trim($key);
            if (isset($map[$key]) && $config[$map[$key]] === '') {
                $config[$map[$key]] = trim($value, " \t\"'");
            }
        }
        break;
    }

    $config['smtp_host'] = $config['smtp_host'] ?: 'smtp.hostinger.com';
    $config['smtp_port'] = $config['smtp_port'] ?: '465';
    $config['smtp_tls'] = strtolower($config['smtp_tls'] ?: 'ssl');
    $config['smtp_user'] = $config['smtp_user'] ?: 'info@joyscent.com.tr';
    $config['smtp_from'] = $config['smtp_from'] ?: 'info@joyscent.com.tr';
    $config['from_name'] = $config['from_name'] ?: 'Joy Scent';
    $config['mail_to'] = $config['mail_to'] ?: 'info@joyscent.com.tr';

    if ($config['smtp_password'] === '') {
        throw new RuntimeException('SMTP password is not configured');
    }
    return $config;
}

function clean_submission(array $body): array
{
    $values = [
        'name' => trim((string)($body['name'] ?? '')),
        'company' => trim((string)($body['company'] ?? '')),
        'email' => trim((string)($body['email'] ?? '')),
        'phone' => trim((string)($body['phone'] ?? '')),
        'message' => trim((string)($body['message'] ?? '')),
        'kind' => trim((string)($body['kind'] ?? 'inquiry')) ?: 'inquiry',
        'lang' => strtolower(trim((string)($body['lang'] ?? 'tr')) ?: 'tr'),
        'website' => trim((string)($body['website'] ?? '')),
    ];
    if (!in_array($values['kind'], ['contact', 'inquiry'], true)) {
        $values['kind'] = 'inquiry';
    }
    if (!in_array($values['lang'], ['tr', 'en'], true)) {
        $values['lang'] = 'tr';
    }
    if ($values['website'] !== '') {
        return $values;
    }
    if ($values['name'] === '' || $values['email'] === '' || $values['phone'] === '' || $values['message'] === '') {
        throw new InvalidArgumentException('Name, email, phone, and message are required');
    }
    if (!filter_var($values['email'], FILTER_VALIDATE_EMAIL)) {
        throw new InvalidArgumentException('A valid email address is required');
    }
    $digits = preg_replace('/\D+/', '', $values['phone']) ?? '';
    if (strlen($digits) < 7 || strlen($digits) > 15) {
        throw new InvalidArgumentException('A valid phone number is required');
    }
    if (strlen($values['name']) > 120 || strlen($values['company']) > 160 || strlen($values['message']) > 4000) {
        throw new InvalidArgumentException('One of the fields is too long');
    }
    return $values;
}

function form_label(array $values): string
{
    if ($values['kind'] === 'contact') {
        return $values['lang'] === 'en' ? 'Contact' : 'İletişim';
    }
    return $values['lang'] === 'en' ? 'Inquiry' : 'Görüşme talebi';
}

function send_inquiry_emails(array $config, array $values): void
{
    $label = form_label($values);
    $notifyBody = implode("\n", [
        'Form: ' . $label,
        'Name: ' . $values['name'],
        'Company: ' . ($values['company'] !== '' ? $values['company'] : '-'),
        'Email: ' . $values['email'],
        'Phone: ' . $values['phone'],
        '',
        $values['message'],
    ]);
    smtp_send(
        $config,
        $config['mail_to'],
        'Joy Scent ' . $label . ': ' . $values['name'],
        $notifyBody,
        $values['email']
    );

    if ($values['lang'] === 'en') {
        $replySubject = 'Joy Scent — we received your query';
        $replyBody = implode("\n", [
            'Hello ' . $values['name'] . ',',
            '',
            "We received your query / contact details. We'll get back to you soon.",
            '',
            'Form: ' . $label,
            'Email: ' . $values['email'],
            'Phone: ' . $values['phone'],
            '',
            'Joy Scent',
            $config['mail_to'],
        ]);
    } else {
        $replySubject = 'Joy Scent — talebiniz alındı';
        $replyBody = implode("\n", [
            'Merhaba ' . $values['name'] . ',',
            '',
            'İletişim / görüşme bilgilerinizi aldık. En kısa sürede size dönüş yapacağız.',
            '',
            'Form: ' . $label,
            'E-posta: ' . $values['email'],
            'Telefon: ' . $values['phone'],
            '',
            'Joy Scent',
            $config['mail_to'],
        ]);
    }
    smtp_send($config, $values['email'], $replySubject, $replyBody, $config['mail_to']);
}

function smtp_send(array $config, string $to, string $subject, string $body, string $replyTo): void
{
    $host = $config['smtp_host'];
    $port = (int)$config['smtp_port'];
    $tls = $config['smtp_tls'];
    $remote = ($tls === 'ssl' ? 'ssl://' : '') . $host;
    $socket = @stream_socket_client($remote . ':' . $port, $errno, $errstr, 20);
    if (!$socket) {
        throw new RuntimeException('SMTP connection failed');
    }
    stream_set_timeout($socket, 20);

    try {
        smtp_expect($socket, [220]);
        smtp_command($socket, 'EHLO joyscent.com.tr', [250]);
        if ($tls === 'starttls' || $tls === 'tls') {
            smtp_command($socket, 'STARTTLS', [220]);
            if (!stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                throw new RuntimeException('SMTP STARTTLS failed');
            }
            smtp_command($socket, 'EHLO joyscent.com.tr', [250]);
        }
        smtp_command($socket, 'AUTH LOGIN', [334]);
        smtp_command($socket, base64_encode($config['smtp_user']), [334]);
        smtp_command($socket, base64_encode($config['smtp_password']), [235]);
        smtp_command($socket, 'MAIL FROM:<' . $config['smtp_from'] . '>', [250]);
        smtp_command($socket, 'RCPT TO:<' . $to . '>', [250, 251]);
        smtp_command($socket, 'DATA', [354]);
        $headers = [
            'Date: ' . date('r'),
            'From: ' . encode_address($config['from_name'], $config['smtp_from']),
            'To: <' . $to . '>',
            'Reply-To: <' . $replyTo . '>',
            'Subject: ' . encode_header($subject),
            'MIME-Version: 1.0',
            'Content-Type: text/plain; charset=UTF-8',
            'Content-Transfer-Encoding: 8bit',
        ];
        $data = implode("\r\n", $headers) . "\r\n\r\n" . str_replace(["\r\n", "\r", "\n"], "\r\n", $body);
        $data = preg_replace('/^\./m', '..', $data) ?? $data;
        fwrite($socket, $data . "\r\n.\r\n");
        smtp_expect($socket, [250]);
        smtp_command($socket, 'QUIT', [221]);
    } finally {
        fclose($socket);
    }
}

function smtp_command($socket, string $command, array $okCodes): void
{
    fwrite($socket, $command . "\r\n");
    smtp_expect($socket, $okCodes);
}

function smtp_expect($socket, array $okCodes): void
{
    $response = '';
    while (($line = fgets($socket, 515)) !== false) {
        $response .= $line;
        if (isset($line[3]) && $line[3] === ' ') {
            break;
        }
    }
    $code = (int)substr($response, 0, 3);
    if (!in_array($code, $okCodes, true)) {
        throw new RuntimeException('SMTP request failed');
    }
}

function encode_header(string $value): string
{
    return '=?UTF-8?B?' . base64_encode($value) . '?=';
}

function encode_address(string $name, string $email): string
{
    return encode_header($name) . ' <' . $email . '>';
}

function archive_inquiry(array $values): void
{
    $path = dirname(__DIR__) . '/data/inquiries.json';
    if (!is_file($path) || !is_writable($path)) {
        return;
    }
    $items = json_decode((string)file_get_contents($path), true);
    if (!is_array($items)) {
        $items = [];
    }
    array_unshift($items, [
        'id' => 'i-' . bin2hex(random_bytes(5)),
        'createdAt' => gmdate('c'),
        'status' => 'new',
        'kind' => $values['kind'],
        'name' => $values['name'],
        'company' => $values['company'],
        'email' => $values['email'],
        'phone' => $values['phone'],
        'message' => $values['message'],
    ]);
    file_put_contents($path, json_encode($items, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) . "\n");
}
