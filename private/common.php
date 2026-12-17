<?php
declare(strict_types=1);
const PRIVATE_DIR = __DIR__;
function catalog(): array {static $tools;return $tools??=json_decode(file_get_contents(PRIVATE_DIR.'/catalog.json'),true,512,JSON_THROW_ON_ERROR);}
function settingsPath(): string {
    $path = PRIVATE_DIR.'/data/settings.json';
    $legacy = PRIVATE_DIR.'/settings.json';
    return !is_file($path) && is_file($legacy) ? $legacy : $path;
}
function settings(): array { $defaults=['brand'=>'ToolsInReach','description'=>'Every tool within reach. Free online utilities for documents, images, developers and everyday work.','base_url'=>'','disabled'=>[],'server_enabled'=>false]; $p=settingsPath();return is_file($p)?array_replace($defaults,json_decode(file_get_contents($p),true)?:[]):$defaults;}
function e(mixed $s): string{return htmlspecialchars((string)$s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function headers():void{header('Permissions-Policy: camera=(), microphone=(), geolocation=()');header('X-Content-Type-Options: nosniff');header('Referrer-Policy: no-referrer');header('X-Frame-Options: DENY');header("Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");}
function startSession():void{ini_set('session.use_strict_mode','1');ini_set('session.use_only_cookies','1');session_set_cookie_params(['httponly'=>true,'secure'=>getenv('TOOLSHUB_SECURE_COOKIES')==='1'||(!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off'),'samesite'=>'Strict']);session_start();if(empty($_SESSION['csrf']))$_SESSION['csrf']=bin2hex(random_bytes(32));}
function csrf():void{if(!is_string($_POST['csrf']??null)||!hash_equals($_SESSION['csrf'],$_POST['csrf'])){http_response_code(403);exit('Invalid request token');}}
function safeWrite(string $path, array $data): void {
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    $temp = tempnam(dirname($path), 'settings-');
    if ($temp === false) throw new RuntimeException('Cannot create temporary state file');
    try {
        if (!chmod($temp, 0600) || file_put_contents($temp, $json, LOCK_EX) !== strlen($json)
            || !rename($temp, $path)) {
            throw new RuntimeException('Cannot save state');
        }
    } finally {
        if (is_file($temp)) unlink($temp);
    }
}


function brandLink(string $brand): string { $content=$brand==='ToolsInReach'?'<img class="brand-logo brand-logo-light" src="assets/brand-logo.webp" alt="ToolsInReach.online — Every Tool Within Reach" width="1932" height="468"><img class="brand-logo brand-logo-dark" src="assets/brand-logo-dark.webp" alt="ToolsInReach.online — Every Tool Within Reach" width="1932" height="468">':e($brand); return '<a class="brand" href="./">'.$content.'</a>'; }
