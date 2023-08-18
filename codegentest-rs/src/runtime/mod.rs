pub trait Index<V> {
    fn count() -> usize;
}

pub trait MapIndex<V, K>: Index<V> {
    fn get(key: K) -> V;
    fn try_get(key: K) -> Option<V>;
}
