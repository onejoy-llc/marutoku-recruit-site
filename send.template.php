<?php
/* 求人応募フォームの内容をメールで送る。
   送信先・差出人は build-upload.py が mail-config.json から埋め込む。 */
declare(strict_types=1);

const MAIL_TO   = '__TO__';
const MAIL_FROM = '__FROM__';
const SITE_NAME = 'まる徳グループ 求人サイト';

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function finish(int $code, array $body): void {
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}
function field(string $key, int $max): string {
    $v = $_POST[$key] ?? '';
    if (!is_string($v)) return '';
    $v = str_replace("\0", '', $v);
    $v = trim(str_replace(["\r\n", "\r"], "\n", $v));
    return mb_substr($v, 0, $max, 'UTF-8');
}
function oneLine(string $v): string {
    return trim(preg_replace('/[\r\n\t]+/u', ' ', $v) ?? '');
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    finish(405, ['ok' => false, 'error' => 'method']);
}

/* 他サイトからの送信を受け付けない */
$host = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '') ?? '');
$from = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
if ($from !== '') {
    $fromHost = strtolower((string) parse_url($from, PHP_URL_HOST));
    if ($fromHost === '' || $fromHost !== $host) finish(403, ['ok' => false, 'error' => 'origin']);
}

/* 迷惑送信よけ：人には見えない欄に入力があれば、送らずに成功として返す */
if (field('website', 200) !== '') finish(200, ['ok' => true]);

mb_language('uni');
date_default_timezone_set('Asia/Tokyo');
mb_internal_encoding('UTF-8');

$shops   = ['エンブレイスダイヤモンド', 'フェアリー', '極SPA', '社長秘書', 'E-Girls HAKATA', '未定・どこでも可'];
$exps    = ['未経験', '経験あり（同業）', '経験あり（他業種）'];
$methods = ['メール', '電話', 'LINE'];

$shop    = field('shop', 40);
$name    = oneLine(field('name', 60));
$age     = field('age', 3);
$email   = oneLine(field('email', 200));
$phone   = oneLine(field('phone', 30));
$exp     = field('experience', 40);
$method  = field('contact_method', 20);
$message = field('message', 500);

$errors = [];
if ($shop !== '' && !in_array($shop, $shops, true)) $errors[] = 'shop';
if ($name === '') $errors[] = 'name';
if (!ctype_digit($age) || (int) $age < 18 || (int) $age > 99) $errors[] = 'age';
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors[] = 'email';
if ($phone !== '' && !preg_match('/^[0-9+\-() ]{6,30}$/', $phone)) $errors[] = 'phone';
if (!in_array($exp, $exps, true)) $errors[] = 'experience';
if (!in_array($method, $methods, true)) $errors[] = 'contact_method';
if ($errors) finish(422, ['ok' => false, 'error' => 'invalid', 'fields' => $errors]);

$body = implode("\n", [
    SITE_NAME . ' の応募フォームから、お問い合わせがありました。',
    '',
    '――――――――――――――――――――',
    '希望店舗　　　：' . ($shop !== '' ? $shop : '（未選択）'),
    'お名前　　　　：' . $name,
    '年齢　　　　　：' . $age . '歳',
    'メールアドレス：' . $email,
    '電話番号　　　：' . ($phone !== '' ? $phone : '（未入力）'),
    '業界経験　　　：' . $exp,
    'ご希望の連絡方法：' . $method,
    '――――――――――――――――――――',
    '',
    '【ご質問・ご要望】',
    $message !== '' ? $message : '（なし）',
    '',
    '――――――――――――――――――――',
    '送信日時：' . date('Y-m-d H:i'),
    '送信元　：https://' . $host . '/',
    '※ このメールに返信すると、応募者のメールアドレス宛てに届きます。',
]);

$subject = '【求人応募】' . $name . ' 様' . ($shop !== '' ? '（' . $shop . '）' : '');
$headers = implode("\r\n", [
    'From: ' . mb_encode_mimeheader(SITE_NAME) . ' <' . MAIL_FROM . '>',
    'Reply-To: ' . $email,
    'X-Mailer: PHP',
]);

$sent = @mb_send_mail(MAIL_TO, $subject, $body, $headers, '-f ' . MAIL_FROM);
if (!$sent) $sent = @mb_send_mail(MAIL_TO, $subject, $body, $headers);  // -f を使えないサーバー向け
if (!$sent) finish(500, ['ok' => false, 'error' => 'send']);
finish(200, ['ok' => true]);
