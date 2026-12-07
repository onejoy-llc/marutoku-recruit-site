#!/usr/bin/env python3
"""お名前.com サーバー用のアップロード一式を作り直す。
使い方:  python3 build-upload.py
サイト本体（index.html / style.css / script.js）から「お名前サーバー用/」を作り、
本番用に「検索に出す設定・正式URL・SNS用タグ・sitemap.xml・robots.txt」を足す。
"""
import datetime, json, pathlib, re, shutil, zipfile

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / 'お名前サーバー用'
UP = OUT / 'アップロードするファイル'
BASE = 'https://marutoku-fukuoka.com/'   # 本番のURL（別ドメインに置くときはここを変える）
TODAY = datetime.date.today().isoformat()

html = (ROOT / 'index.html').read_text(encoding='utf-8')
title = re.search(r'<title>(.*?)</title>', html).group(1)
desc = re.search(r'<meta name="description" content="([^"]*)">', html).group(1)

head = f'''<meta name="keywords" content="中洲 風俗,中洲 風俗求人,福岡 風俗求人,中洲 ソープ 求人,高収入,未経験歓迎,まる徳グループ">
<meta name="robots" content="index, follow">
<link rel="canonical" href="{BASE}">
<meta property="og:type" content="website">
<meta property="og:url" content="{BASE}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:locale" content="ja_JP">
<meta property="og:site_name" content="福岡中洲風俗求人情報">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<meta name="geo.region" content="JP-40">
<meta name="geo.placename" content="福岡県福岡市博多区中洲">
<meta name="geo.position" content="33.5904;130.4017">
<meta name="ICBM" content="33.5904, 130.4017">
<meta name="google-site-verification" content="7SZJSXMwzWHu-g6_wxJM_ooyzZBjDIXPq0izEKyqmQw">'''
noindex = '<meta name="robots" content="noindex">'
assert html.count(noindex) == 1
html = html.replace(noindex, head)

if OUT.exists():
    shutil.rmtree(OUT)
UP.mkdir(parents=True)
(UP / 'index.html').write_text(html, encoding='utf-8')
shutil.copy(ROOT / 'style.css', UP / 'style.css')

# 応募フォーム：本番では send.php がメールを送る（送信先は mail-config.json。Gitには入れない）
cfg = json.loads((ROOT / 'mail-config.json').read_text(encoding='utf-8'))
for key in ('to', 'from'):
    assert re.fullmatch(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", cfg[key]), key
php = (ROOT / 'send.template.php').read_text(encoding='utf-8')
assert php.count('__TO__') == 1 and php.count('__FROM__') == 1
(UP / 'send.php').write_text(php.replace('__TO__', cfg['to']).replace('__FROM__', cfg['from']), encoding='utf-8')
js = (ROOT / 'script.js').read_text(encoding='utf-8')
assert js.count("const ENDPOINT = '';") == 1
(UP / 'script.js').write_text(js.replace("const ENDPOINT = '';", "const ENDPOINT = 'send.php';"), encoding='utf-8')
(UP / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {BASE}sitemap.xml\n', encoding='utf-8')
(UP / 'sitemap.xml').write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n'
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    f'  <url><loc>{BASE}</loc><lastmod>{TODAY}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>\n'
    '</urlset>\n', encoding='utf-8')
(UP / 'htaccess.txt').write_text(
    '# 旧サイトのURLを新しいページへ引き継ぐ設定（検索の評価を引き継ぐため）\n'
    '# アップロード後、ファイル名を「.htaccess」に変更してください\n'
    'RedirectMatch 301 ^/1/?$ /\n'
    'RedirectMatch 301 ^/form/?$ /#entry\n', encoding='utf-8')

files = sorted(p.name for p in UP.iterdir())
with zipfile.ZipFile(OUT / 'marutoku-site.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for name in files:
        z.write(UP / name, name)

(OUT / 'アップロード手順.txt').write_text(f'''まる徳グループ 求人サイト ― お名前.com サーバーへのアップロード手順
（作成日 {TODAY}）

■ アップロードするもの
「アップロードするファイル」フォルダの中のファイルです。
  ・index.html    … ページ本体
  ・style.css     … デザイン
  ・script.js     … 動き
  ・send.php      … 応募フォームの内容をメールで送るプログラム
  ・robots.txt    … 検索エンジンへの案内
  ・sitemap.xml   … 検索エンジンに渡すページ一覧
  ・htaccess.txt  … 旧URL（/1 と /form）を新しいページへ引き継ぐ設定（任意）
（marutoku-site.zip は同じファイルをまとめた予備です）

■ 手順
1. お名前.com Navi にログインし、レンタルサーバーのコントロールパネルを開く
2. 「ファイルマネージャー」を開く
3. 公開フォルダを開く
     例：public_html → ドメイン名のフォルダ（例：marutoku-fukuoka.com）
4. そのフォルダに、上のファイルをアップロードする
     ※ すべて同じ場所（同じ階層）に置いてください
     ※ フォルダごとではなく、中のファイルを置きます
5. （任意）htaccess.txt の名前を、ファイルマネージャー上で「.htaccess」に変更する
     ※ すでに .htaccess がある場合は上書きしないでください
6. ブラウザで {BASE} を開いて表示を確認する

■ 応募フォームの確認（必ずおこなってください）
1. 公開したページの応募フォームに、テストの内容を入れて「応募する」を押す
2. 「ご応募ありがとうございます」と出ることを確認する
3. 受け取り用のメールアドレスに届いているか確認する
     ※ 届かないときは、迷惑メールフォルダも確認してください
     ※ 迷惑メールに入る場合は、差出人（{cfg['from']}）を連絡先に追加するか、
        お名前.com のメール設定でこのアドレスを作成すると届きやすくなります

■ 公開したあとにやること（検索に早く出すため）
1. Google Search Console（https://search.google.com/search-console）を開く
2. 「URL検査」に {BASE} を入れて「インデックス登録をリクエスト」を押す
3. 「サイトマップ」に sitemap.xml と入れて送信する

■ 注意
・すでに同じ場所に index.html や index.php がある場合は、上書き・削除の前に必ずバックアップを取ってください。
・このフォルダの index.html は、Google検索に出る設定です。正式なURLは {BASE} です。
・写真や文字が古いまま見えるときは、ブラウザを再読み込みしてください。
''', encoding='utf-8')
print('作成しました:', OUT)
print('  ', ', '.join(files))
