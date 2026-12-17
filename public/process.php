<?php
declare(strict_types=1);

require __DIR__.'/../private/common.php';
headers();
header('Cache-Control: no-store');

function fail(string $message, int $status = 400): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => $message]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    fail('Use POST', 405);
}
if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 55 * 1024 * 1024) {
    fail('Request size limit exceeded', 413);
}
startSession();
header("Cache-Control: no-store");
if (!is_string($_POST['csrf'] ?? null) || !hash_equals($_SESSION['csrf'], $_POST['csrf'])) {
    fail('Invalid request token', 403);
}

$config = settings();
if (!$config['server_enabled']) fail('Server processing is disabled', 503);
$socket = getenv('TOOLSHUB_WORKER_SOCKET');
if (!$socket && (getenv('TOOLSHUB_ALLOW_LOCAL_WORKER') !== '1' || !function_exists('proc_open'))) {
    fail('An isolated worker is required for server processing', 503);
}

$id = $_POST['id'] ?? '';
$tool = null;
foreach (catalog() as $candidate) {
    if ($candidate['id'] === $id && $candidate['engine'] === 'server') {
        $tool = $candidate;
        break;
    }
}
if (!$tool || in_array($id, $config['disabled'], true)) fail('Unknown or disabled tool', 404);

$now = time();
$history = array_values(array_filter($_SESSION['jobs'] ?? [], fn ($time) => $time > $now - 60));
if (count($history) >= 6) {
    header('Retry-After: 60');
    fail('Too many jobs; retry later', 429);
}
$history[] = $now;
$_SESSION['jobs'] = $history;
session_write_close();

require PRIVATE_DIR.'/store.php';
try {
    $allowed = transaction(fn (&$state) => throttle($state, 'processing:'.ipKey(), 18, 60));
} catch (Throwable $error) {
    fail('Processing limits are unavailable', 503);
}
if (!$allowed) {
    header('Retry-After: 60');
    fail('Too many jobs; retry later', 429);
}


$slot = null;
for ($i = 0; $i < 2; $i++) {
    $lock = @fopen(PRIVATE_DIR.'/data/worker-'.$i.'.lock', 'c');
    if ($lock && flock($lock, LOCK_EX | LOCK_NB)) {
        $slot = $lock;
        break;
    }
    if ($lock) fclose($lock);
}
if (!$slot) {
    header('Retry-After: 5');
    fail('Server busy; retry shortly', 429);
}
register_shutdown_function(static function () use ($slot): void {
    flock($slot, LOCK_UN);
    fclose($slot);
});

function cleanDir(string $directory): void {
    foreach (new FilesystemIterator($directory, FilesystemIterator::SKIP_DOTS) as $entry) {
        if ($entry->isDir() && !$entry->isLink()) cleanDir($entry->getPathname());
        else @unlink($entry->getPathname());
    }
    @rmdir($directory);
}

$directory = sys_get_temp_dir().'/toolshub-'.bin2hex(random_bytes(16));
if (!@mkdir($directory, 0700)) fail('Unable to create job directory', 500);
register_shutdown_function(static fn () => cleanDir($directory));

$values = [];
$names = [];
$total = 0;
foreach ($tool['fields'] as $field) {
    $key = $field['name'];
    if ($field['type'] !== 'file') {
        $value = $_POST[$key] ?? '';
        if (!is_string($value) || strlen($value) > 200000 || preg_match('//u', $value) !== 1) fail('Invalid input');
        $values[$key] = $value;
        continue;
    }

    $upload = $_FILES[$key] ?? null;
    if (!is_array($upload) || !is_array($upload['name'] ?? null)) fail('Select a file');
    $count = count($upload['name']);
    if ($count < 1 || count($names) + $count > 20 || (!$field['multiple'] && $count !== 1)) {
        fail('Invalid number of files');
    }
    for ($i = 0; $i < $count; $i++) {
        $name = $upload['name'][$i] ?? null;
        $size = $upload['size'][$i] ?? null;
        $path = $upload['tmp_name'][$i] ?? null;
        $error = $upload['error'][$i] ?? null;
        if ($error === UPLOAD_ERR_INI_SIZE || $error === UPLOAD_ERR_FORM_SIZE) {
            fail('File size limit exceeded', 413);
        }
        if ($error !== UPLOAD_ERR_OK || !is_string($name) || !is_string($path) || !is_int($size)) {
            fail('Upload did not complete');
        }
        $total += $size;
        if ($size <= 0) fail('Empty upload');
        if ($size > 25 * 1024 * 1024 || $total > 50 * 1024 * 1024) fail('File size limit exceeded', 413);
        $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
        $ext = preg_match('/^[a-z0-9]{1,8}$/D', $ext) ? $ext : 'bin';
        $name = 'input-'.count($names).'.'.$ext;
        if (!move_uploaded_file($path, $directory.'/'.$name)) fail('Upload failed');
        $names[] = $name;
    }
}

if ($socket) {
    require PRIVATE_DIR.'/worker_transport.php';
    $reply = sendWorkerJob($socket, $directory, $id, $values, $names);
    if (!empty($reply['busy'])) {
        header('Retry-After: 5');
        fail('Server busy; retry shortly', 429);
    }
    if (!empty($reply['unavailable'])) fail('Processing engine unavailable', 503);
    if (!empty($reply['timeout'])) fail('Job exceeded time limit', 504);
} else {
    $job = $directory.'/job.json';
    $payload = json_encode(['id' => $id, 'dir' => $directory, 'files' => $names, 'values' => $values]);
    if ($payload === false) fail('Input must be valid UTF-8');
    if (@file_put_contents($job, $payload) !== strlen($payload)) fail('Could not create job', 500);

    $python = getenv('TOOLSHUB_PYTHON') ?: 'python3';
    $stdout = $directory.'/stdout';
    $process = @proc_open(
        [$python, PRIVATE_DIR.'/worker.py', $job],
        [0 => ['pipe', 'r'], 1 => ['file', $stdout, 'w'], 2 => ['file', $directory.'/stderr', 'w']],
        $pipes,
        $directory,
        [
            'PATH' => getenv('PATH') ?: '/usr/bin:/bin',
            'HOME' => $directory,
            'TMPDIR' => $directory,
            'LANG' => 'C.UTF-8',
            'PYTHONNOUSERSITE' => '1',
        ]
    );
    if (!is_resource($process)) fail('Processing engine unavailable', 503);
    fclose($pipes[0]);
    $started = microtime(true);
    do {
        $status = proc_get_status($process);
        if (!$status['running']) break;
        if (microtime(true) - $started > 170) {
            proc_terminate($process, 9);
            proc_close($process);
            fail('Job exceeded time limit', 504);
        }
        usleep(100000);
    } while (true);
    proc_close($process);

    if ($status['exitcode'] === 124) fail('Job exceeded time limit', 504);
    $reply = json_decode(@file_get_contents($stdout, false, null, 0, 8192) ?: '', true);
}
if (!($reply['ok'] ?? false)) {
    $error = $reply['error'] ?? 'Processing engine failed; check installed dependencies';
    fail($error, str_starts_with($error, 'Missing engine:') ? 503 : 422);
}
$name = $reply['file'] ?? '';
if (!is_string($name) || !preg_match('/^result\.[a-z0-9]{1,8}$/D', $name)) fail('Invalid output', 500);
$path = $directory.'/'.$name;
if (is_link($path) || !is_file($path) || filesize($path) > 100 * 1024 * 1024) fail('Invalid output', 500);

$types = [
    'txt' => 'text/plain; charset=utf-8',
    'pdf' => 'application/pdf',
    'png' => 'image/png',
    'jpg' => 'image/jpeg',
    'webp' => 'image/webp',
    'gif' => 'image/gif',
    'zip' => 'application/zip',
    'mp4' => 'video/mp4',
    'webm' => 'video/webm',
    'mp3' => 'audio/mpeg',
    'wav' => 'audio/wav',
    'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];
header('Content-Type: '.($types[pathinfo($name, PATHINFO_EXTENSION)] ?? 'application/octet-stream'));
header('Content-Disposition: attachment; filename="'.$name.'"');
header('X-Result-Name: '.$name);
header('Content-Length: '.filesize($path));
readfile($path);
