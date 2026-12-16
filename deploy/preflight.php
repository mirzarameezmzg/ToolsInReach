<?php
// Run from CLI only; never copy into public/.
if(PHP_SAPI!=='cli')exit(1);
require __DIR__.'/../private/common.php';
$checks=['PHP >= 8.2'=>PHP_VERSION_ID>=80200,'Private storage writable'=>is_writable(PRIVATE_DIR.'/data'),'Catalog valid'=>count(catalog())===317,'Admin password hash set'=>(bool)getenv('TOOLSHUB_ADMIN_HASH'),'MySQL PDO driver (if using MySQL)'=>!getenv('TOOLSHUB_DSN')||in_array('mysql',PDO::getAvailableDrivers(),true),'Server process execution'=>function_exists('proc_open'),'Public URL configured'=>str_starts_with(settings()['base_url'],'https://')];foreach($checks as $k=>$v)echo ($v?'OK   ':'CHECK').' '.$k.PHP_EOL;echo 'This is not a security audit. Review README and RELEASE.md before enabling public uploads.'.PHP_EOL;
