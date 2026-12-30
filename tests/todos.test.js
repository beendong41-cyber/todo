// macOS付属のJavaScriptCoreで実行する。実行方法はREADME.mdを参照。
const a = { id: 'a', text: '牛乳を買う', done: false };
const b = { id: 'b', text: '掃除', done: true };

const tests = {
  'add: 前後の空白を除いて末尾に追加する': () => equal(Todos.add([b], '  牛乳を買う ', 'a'), [b, a]),
  'add: 空白だけなら追加しない': () => equal(Todos.add([a], ' \u3000', 'x'), [a]),
  'toggle: 指定した項目だけ切り替える': () => equal(Todos.toggle([a, b], 'a'), [{ ...a, done: true }, b]),
  'rename: テキストを変更する': () => equal(Todos.rename([a, b], 'b', ' 洗濯 '), [a, { ...b, text: '洗濯' }]),
  'rename: 空なら元のテキストを残す': () => equal(Todos.rename([a], 'a', '  '), [a]),
  'remove: 指定した項目だけ削除する': () => equal(Todos.remove([a, b], 'a'), [b]),
  'clearDone: 完了した項目だけ削除する': () => equal(Todos.clearDone([a, b]), [a]),
  'filter: 状態で絞り込む': () => {
    equal(Todos.filter([a, b], 'all'), [a, b]);
    equal(Todos.filter([a, b], 'active'), [a]);
    equal(Todos.filter([a, b], 'done'), [b]);
  },
  'parse: 保存した内容を復元する': () => equal(Todos.parse(JSON.stringify([a, b])), [a, b]),
  'parse: 未保存や壊れたデータは空にする': () => {
    for (const json of [null, '', '{', '{}', 'null']) equal(Todos.parse(json), []);
  },
  'parse: 不正な項目だけ捨てる': () => equal(Todos.parse(JSON.stringify([null, { id: 1 }, a])), [a]),
};

function equal(actual, expected) {
  const [x, y] = [actual, expected].map((v) => JSON.stringify(v));
  if (x !== y) throw new Error(`期待値 ${y}\n  実際 ${x}`);
}

const pattern = globalThis.arguments?.[0] ?? ''; // argumentsは「--」を付けたときだけ定義される
const selected = Object.entries(tests).filter(([name]) => name.includes(pattern));
let failed = 0;
for (const [name, run] of selected) {
  try {
    run();
    print(`ok   ${name}`);
  } catch (error) {
    failed++;
    print(`FAIL ${name}\n  ${error.message}`);
  }
}
print(`${selected.length - failed}/${selected.length} 件成功`);
if (failed || !selected.length) throw new Error('テスト失敗'); // quit(1)では終了コードが0になる
