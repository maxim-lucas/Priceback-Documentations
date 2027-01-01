const m = new Map();
const AsyncStorage = {
  getItem: async (k) => (m.has(k) ? m.get(k) : null),
  setItem: async (k, v) => { m.set(k, v); },
  removeItem: async (k) => { m.delete(k); },
  multiGet: async (ks) => ks.map((k) => [k, m.has(k) ? m.get(k) : null]),
  multiSet: async (kv) => kv.forEach(([k, v]) => m.set(k, v)),
  getAllKeys: async () => [...m.keys()],
  clear: async () => m.clear(),
};
export default AsyncStorage;
