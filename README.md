# TODO

ブラウザだけで動くTODOアプリです。インストールもビルドも不要です。

## 使い方

`index.html` をブラウザで開きます。

```sh
open index.html
```

データは開いたブラウザの localStorage に保存されます。別のブラウザや端末とは共有されず、閲覧データを消去するとTODOも消えます。

## テスト

macOS に付属する JavaScriptCore で実行します。

```sh
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
$JSC todos.js tests/todos.test.js            # すべて
$JSC todos.js tests/todos.test.js -- rename  # 名前に「rename」を含むものだけ
```
