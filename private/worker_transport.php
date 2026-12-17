<?php
declare(strict_types=1);

function writeWorkerBytes($stream, string $data): void {
    while ($data !== '') {
        $written = @fwrite($stream, $data);
        if (!$written) throw new RuntimeException('Worker connection interrupted');
        $data = substr($data, $written);
    }
}

function sendWorkerJob(string $socket, string $directory, string $id, array $values, array $names): array {
    $connection = @stream_socket_client('unix://'.$socket, $errno, $error, 2);
    if (!$connection) return ['error' => 'Processing engine unavailable', 'unavailable' => true];
    try {
        stream_set_timeout($connection, 175);
        $sizes = [];
        foreach ($names as $name) $sizes[$name] = filesize($directory.'/'.$name);
        writeWorkerBytes($connection, json_encode([
            'id' => $id, 'values' => $values, 'files' => (object) $sizes,
        ], JSON_THROW_ON_ERROR)."\n");
        foreach ($sizes as $name => $size) {
            $input = fopen($directory.'/'.$name, 'rb');
            try {
                if (@stream_copy_to_stream($input, $connection, $size) !== $size) {
                    throw new RuntimeException('Worker did not receive complete input');
                }
            } finally {
                fclose($input);
            }
        }
        $reply = json_decode(fgets($connection, 8192) ?: '', true);
        if (!is_array($reply)) {
            return ['error' => 'Processing engine did not respond', 'timeout' => stream_get_meta_data($connection)['timed_out']];
        }
        if (($reply['ok'] ?? false) !== true) return $reply;
        $name = $reply['file'] ?? null;
        $size = $reply['size'] ?? null;
        if (!is_string($name) || !preg_match('/^result\.[a-z0-9]{1,8}$/D', $name)
            || !is_int($size) || $size < 0 || $size > 100 * 1024 * 1024) {
            return ['error' => 'Invalid worker response'];
        }
        $output = fopen($directory.'/'.$name, 'xb');
        if ($output === false) throw new RuntimeException('Could not store worker output');
        try {
            if (stream_copy_to_stream($connection, $output, $size) !== $size) {
                return ['error' => 'Worker response was incomplete'];
            }
        } finally {
            fclose($output);
        }
        return $reply;
    } catch (RuntimeException $e) {
        return ['error' => $e->getMessage(), 'unavailable' => true];
    } finally {
        fclose($connection);
    }
}
