(() => {
  const STORAGE_KEY = 'love-and-b.todos';
  const EMPTY_MESSAGES = {
    all: 'TODOはまだありません。',
    active: '未完了のTODOはありません。',
    done: '完了したTODOはありません。',
  };

  const $ = (id) => document.getElementById(id);
  const list = $('list');
  const newTodo = $('new-todo');

  let filter = 'all';
  let editingId = null;
  let todos = load();
  const rows = new Map(); // id -> { key, node }

  function load() {
    try {
      return Todos.parse(localStorage.getItem(STORAGE_KEY));
    } catch {
      showError('保存データを読み込めませんでした。ブラウザの設定を確認してください。');
      return [];
    }
  }

  function update(next) {
    todos = next;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
      $('error').hidden = true;
    } catch {
      showError('保存できませんでした。ページを閉じると変更が失われます。');
    }
    render();
  }

  function showError(message) {
    $('error').textContent = message;
    $('error').hidden = false;
  }

  function render() {
    const remaining = Todos.filter(todos, 'active').length;
    $('remaining').textContent = todos.length ? `残り ${remaining} 件` : '';
    $('clear-done').hidden = remaining === todos.length;
    for (const button of document.querySelectorAll('[data-filter]')) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
    }

    const visible = Todos.filter(todos, filter);
    $('empty').textContent = EMPTY_MESSAGES[filter];
    $('empty').hidden = visible.length > 0;
    renderList(visible);
  }

  // 変わった行だけを差し替える。全行を作り直すと、編集の確定(blur)と同時に
  // 押された別の行のボタンが消え、クリックが効かなくなる。
  function renderList(visible) {
    const focused = document.activeElement;
    const role = focused?.dataset.role;
    const focusedRow = focused?.closest('li');
    const focusedIndex = [...list.children].indexOf(focusedRow);

    const nodes = visible.map((todo) => {
      const editing = todo.id === editingId;
      const key = editing ? 'editing' : JSON.stringify(todo);
      const row = rows.get(todo.id);
      if (row?.key === key) return row.node;
      const node = editing ? createEditRow(todo) : createRow(todo);
      rows.set(todo.id, { key, node });
      return node;
    });

    const keep = new Set(nodes);
    for (const node of [...list.children]) if (!keep.has(node)) node.remove();
    for (const [id, row] of rows) if (!keep.has(row.node)) rows.delete(id);
    nodes.forEach((node, i) => {
      if (list.children[i] !== node) list.insertBefore(node, list.children[i] ?? null);
    });

    // キーボード操作中の行が差し替わったら、同じボタンか隣の行へフォーカスを戻す
    if (role && !focused.isConnected) {
      const sameRow = nodes.find((node) => node.dataset.id === focusedRow.dataset.id);
      const row = sameRow ?? nodes[Math.min(focusedIndex, nodes.length - 1)];
      (row?.querySelector(`[data-role="${role}"]`) ?? newTodo).focus();
    }
  }

  function element(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  function createRow(todo) {
    const checkbox = element('input', { type: 'checkbox', checked: todo.done });
    checkbox.dataset.role = 'toggle';
    checkbox.addEventListener('change', () => update(Todos.toggle(todos, todo.id)));

    const edit = element('button', { type: 'button', textContent: '編集', ariaLabel: `「${todo.text}」を編集` });
    edit.dataset.role = 'edit';
    edit.addEventListener('click', () => startEdit(todo.id));

    const remove = element('button', { type: 'button', textContent: '削除', ariaLabel: `「${todo.text}」を削除` });
    remove.dataset.role = 'remove';
    remove.addEventListener('click', () => update(Todos.remove(todos, todo.id)));

    const label = element('label', {}, checkbox, element('span', { textContent: todo.text }));
    const row = element('li', { className: todo.done ? 'done' : '' }, label, edit, remove);
    row.dataset.id = todo.id;
    return row;
  }

  function createEditRow(todo) {
    const input = element('input', { type: 'text', value: todo.text, maxLength: 200, ariaLabel: 'TODOを編集' });
    // Enterはkeydownではなくformのsubmitで受け、日本語変換を確定するEnterと区別する
    const form = element('form', {}, input);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      finishEdit(todo.id, input.value, true);
    });
    input.addEventListener('blur', () => finishEdit(todo.id, input.value, false));
    input.addEventListener('keydown', (event) => {
      // keyCode 229 は日本語変換中のキー入力(SafariはisComposingだけでは判定できない)
      if (event.key === 'Escape' && !event.isComposing && event.keyCode !== 229) {
        finishEdit(todo.id, todo.text, true);
      }
    });

    const row = element('li', { className: 'editing' }, form);
    row.dataset.id = todo.id;
    return row;
  }

  function startEdit(id) {
    editingId = id;
    render();
    const input = rows.get(id).node.querySelector('input');
    input.focus();
    input.select();
  }

  function finishEdit(id, text, restoreFocus) {
    // 行を取り除くときにもblurが発生するため、二重に確定しないようにする
    if (editingId !== id) return;
    editingId = null;
    update(Todos.rename(todos, id, text));
    if (restoreFocus) rows.get(id)?.node.querySelector('[data-role="edit"]').focus();
  }

  $('add-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    const next = Todos.add(todos, newTodo.value, id);
    newTodo.focus();
    if (next === todos) return;
    newTodo.value = '';
    if (filter === 'done') filter = 'all'; // 追加したTODOが見えるようにする
    update(next);
  });

  $('filters').addEventListener('click', (event) => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    filter = button.dataset.filter;
    render();
  });

  $('clear-done').addEventListener('click', () => {
    update(Todos.clearDone(todos));
    newTodo.focus();
  });

  // 別のタブでの変更を反映する(keyがnullなのは全消去されたとき)
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    todos = load();
    if (!Todos.filter(todos, filter).some((t) => t.id === editingId)) editingId = null;
    render();
  });

  render();
})();
