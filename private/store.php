<?php
// A transactional application store. MySQL is optional; the file backend is for one host.
function initialState():array{return ['users'=>[],'history'=>[],'posts'=>[],'notices'=>[],'orders'=>[],'limits'=>[],'ad'=>['publisher'=>'','slot'=>'']];}
function transaction(callable $fn,bool $write=true):mixed{
 $dsn=getenv('TOOLSHUB_DSN')?:'';
 if($dsn){
  if(!str_starts_with($dsn,'mysql:'))throw new RuntimeException('MySQL DSN required');
  $db=new PDO($dsn,getenv('TOOLSHUB_DB_USER')?:'',getenv('TOOLSHUB_DB_PASSWORD')?:'',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
  if (!$write) {
   $payload = $db->query('SELECT payload FROM app_state WHERE id=1')->fetchColumn();
   if ($payload === false) throw new RuntimeException('Import schema.sql first');
   return $fn(array_replace(initialState(), json_decode($payload, true, 512, JSON_THROW_ON_ERROR)));
  }
  $db->beginTransaction();
  try {
   $payload = $db->query('SELECT payload FROM app_state WHERE id=1 FOR UPDATE')->fetchColumn();
   if ($payload === false) throw new RuntimeException('Import schema.sql first');
   $state = array_replace(initialState(), json_decode($payload, true, 512, JSON_THROW_ON_ERROR));
   $result = $fn($state);
   $update = $db->prepare('UPDATE app_state SET payload=? WHERE id=1');
   $update->execute([json_encode($state, JSON_THROW_ON_ERROR)]);
   $db->commit();
   return $result;
  } catch (Throwable $error) {
   if ($db->inTransaction()) $db->rollBack();
   throw $error;
  }
 }
 $dir=PRIVATE_DIR.'/data';if(!is_dir($dir)&&!mkdir($dir,0700,true))throw new RuntimeException('Storage unavailable');
 $lock=fopen($dir.'/state.lock','c');if(!$lock||!flock($lock,$write ? LOCK_EX : LOCK_SH))throw new RuntimeException('Storage unavailable');
 try{$p=$dir.'/state.json';$s=is_file($p)?array_replace(initialState(),json_decode(file_get_contents($p),true,512,JSON_THROW_ON_ERROR)):initialState();$out=$fn($s);if($write)safeWrite($p,$s);return $out;}finally{flock($lock,LOCK_UN);fclose($lock);}
}
function adminAuthenticated(): bool {
    $hash = getenv('TOOLSHUB_ADMIN_HASH');
    $fingerprint = $_SESSION['admin'] ?? null;
    return is_string($hash) && $hash !== '' && is_string($fingerprint)
        && hash_equals(hash('sha256', $hash), $fingerprint);
}
function value(string $key,int $max=1000):string{$v=$_POST[$key]??'';if(!is_string($v)||strlen($v)>$max)throw new InvalidArgumentException('Invalid '.$key);return trim($v);}
function currentUser():?array{$id=$_SESSION['uid']??'';if(!$id)return null;return transaction(fn($s)=>!empty($s['users'][$id]['blocked'])?null:($s['users'][$id]??null),false);}
function requireUser():array{$u=currentUser();if(!$u)throw new RuntimeException('Sign in first.');return $u;}
function throttle(array &$s,string $key,int $limit,int $seconds):bool{$now=time();foreach($s['limits'] as $k=>$v)if($v['until']<=$now)unset($s['limits'][$k]);$key=hash('sha256',$key);$r=$s['limits'][$key]??['count'=>0,'until'=>$now+$seconds];if($r['count']>=$limit)return false;$r['count']++;$s['limits'][$key]=$r;return true;}
function rate(string $key,int $limit,int $seconds):void{if(!transaction(fn(&$s)=>throttle($s,$key,$limit,$seconds)))throw new RuntimeException('Rate limit reached. Try again later.');}
function ipKey():string{return $_SERVER['REMOTE_ADDR']??'cli';}
function uid():string{return bin2hex(random_bytes(16));}
function formToken():string{return '<input type="hidden" name="csrf" value="'.e($_SESSION['csrf']).'">';}
function redirectTo(string $url):never{header('Location: '.$url, true,303);exit;}
function layoutStart(string $title):void{$cfg=settings();echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'.e($title).' | '.e($cfg['brand']).'</title><link rel="stylesheet" href="assets/style.css"><link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="assets/icon-192.png"><meta name="apple-mobile-web-app-title" content="ToolsInReach"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="#10243B"><link rel="icon" href="assets/icon-32.png" type="image/png"><script defer src="assets/app.js"></script><script defer src="assets/pwa.js"></script></head><body><header><div class="nav">'.brandLink($cfg['brand']).'<nav><a href="./">Tools</a><a href="blog.php">Blog</a><a href="account.php">Account</a><button class="ghost" id="theme">Theme</button></nav></div></header><main><h1>'.e($title).'</h1>';}
function layoutEnd():void{echo '</main><footer><a href="./?page=privacy">Privacy</a> · <a href="./?page=terms">Terms</a></footer></body></html>';}
