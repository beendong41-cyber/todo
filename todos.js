// TODOのデータ操作。DOMにもlocalStorageにも触れない純粋関数だけを置く。
// どの関数も元の配列を変更しない。
const Todos = {
  add(todos, text, id) {
    const trimmed = text.trim();
    return trimmed ? [...todos, { id, text: trimmed, done: false }] : todos;
  },

  toggle(todos, id) {
    return todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
  },

  // 空文字への変更は無視し、元のテキストを残す
  rename(todos, id, text) {
    const trimmed = text.trim();
    return trimmed ? todos.map((t) => (t.id === id ? { ...t, text: trimmed } : t)) : todos;
  },

  remove(todos, id) {
    return todos.filter((t) => t.id !== id);
  },

  clearDone(todos) {
    return todos.filter((t) => !t.done);
  },

  filter(todos, filter) {
    if (filter === 'active') return todos.filter((t) => !t.done);
    if (filter === 'done') return todos.filter((t) => t.done);
    return todos;
  },

  // 保存データの読み込み。壊れたデータや不正な項目は捨てる
  parse(json) {
    try {
      const data = JSON.parse(json);
      if (!Array.isArray(data)) return [];
      return data.filter(
        (t) => t && typeof t.id === 'string' && typeof t.text === 'string' && typeof t.done === 'boolean',
      );
    } catch {
      return [];
    }
  },
};
