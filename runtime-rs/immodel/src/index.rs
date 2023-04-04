use std::cmp::Ordering;
use std::marker::PhantomData;

// FIXME - declare that this is iterable somehow
trait ItemSet<E> {
    fn count(&self) -> usize;
    fn is_empty(&self) -> bool;
    fn has(&self, item: E) -> bool;
}

trait ItemSetMutations<E> {
    fn add(&self, item: E);
    fn remove(&self, item: E);
}

trait IndexMutations<E, K> {
    fn to_key(&self, obj: E) -> K;
    fn add_with_key(&self, obj: E, key: K) -> i32;
    fn remove_with_key(&self, obj: E, key: K) -> i32;
    fn key_changed(&self, obj: E, old_key: K, new_key: K) -> i32;
}

pub trait IndexConfig<E, K, IK> {
    fn is_indexable(&self, k: K) -> bool;
    fn to_indexable_key(&self, k: K) -> IK;
    fn keys_equal(&self, k1: IK, k2: IK) -> bool;
    fn to_key(&self, e: E) -> K;
    fn on_add(&self, e: E);
    fn on_remove(&self, e: E);
}

pub trait SortIndexConfig<K, IK, E>: IndexConfig<K, IK, E> {
    fn compare(&self, k1: IK, k2: IK) -> Ordering;
}

pub struct SortIndex<E, K, IK, C: SortIndexConfig<E, K, IK>> {
    config: C,
    entries: Vec<SortIndexEntry<E, IK>>,
    __phantom_k: PhantomData<K>
}

struct SortIndexEntry<E, IK> {
    key: IK,
    entity: E,
}

pub fn create_sort_index<E, K, IK, C: SortIndexConfig<E, K, IK>>(config: C) -> SortIndex<E, K, IK, C> {
    SortIndex {
        config: config,
        entries: Vec::new(),
        __phantom_k: PhantomData,
    }
}


impl<E, K, IK, C: SortIndexConfig<E, K, IK>> IndexMutations<E, K> for SortIndex<E, K, IK, C> {
    fn to_key(&self, obj: E) -> K {
        self.config.to_key(obj)
    }
    
    fn add_with_key(&self, obj: E, key: K) -> i32 {
        if self.config.is_indexable(key) {
            let indexable_key = self.config.to_indexable_key(key)
            self.add_entity_with_key(obj, indexable_key, key)
        }
        else {
            0
        }
    }

    fn add_entity_with_key(&self, entity: E, key: IK, originalKey: K) -> i32 {
    }
    
    fn remove_with_key(&self, obj: E, key: K) -> i32 {
        0
    }
    
    fn key_changed(&self, obj: E, old_key: K, new_key: K) -> i32 {
        0
    }
}
