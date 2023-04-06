use std::cmp::Ordering;
use std::marker::PhantomData;

// FIXME - declare that this is iterable somehow
trait ItemSet<E> {
    fn count(&self) -> usize;
    fn is_empty(&self) -> bool;
    fn has(&self, item: &E) -> bool;
}

trait ItemSetMutations<E> {
    fn add(&self, item: &E);
    fn remove(&self, item: &E);
}

trait IndexMutations<'a, E, K> {
    fn to_key(&self, obj: &E) -> K;
    fn add_with_key(&mut self, obj: &'a E, key: &K) -> IndexMutationResult;
    fn remove_with_key(&mut self, obj: &'a E, key: &K) -> IndexMutationResult;
    fn key_changed(&mut self, obj: &'a E, old_key: &K, new_key: &K) -> IndexMutationResult;
}

struct IndexMutationResult {
    count_change: IndexMutationCountChange
}

impl IndexMutationResult {
    fn no_change() -> IndexMutationResult {
        IndexMutationResult {
            count_change: IndexMutationCountChange::None
        }
    }

    fn increment() -> IndexMutationResult {
        IndexMutationResult {
            count_change: IndexMutationCountChange::Increment
        }
    }

    fn decrement() -> IndexMutationResult {
        IndexMutationResult {
            count_change: IndexMutationCountChange::Decrement
        }
    }
}

enum IndexMutationCountChange {
    None,
    Increment,
    Decrement,
}

pub trait IndexConfig<E, K, IK> {
    fn is_indexable(&self, k: &K) -> bool;
    fn to_indexable_key(&self, k: &K) -> IK;
    fn keys_equal(&self, k1: &IK, k2: &IK) -> bool;
    fn to_key(&self, e: &E) -> K;
    fn on_add(&self, e: &E);
    fn on_remove(&self, e: &E);
}

pub trait SortIndexConfig<K, IK, E>: IndexConfig<K, IK, E> {
    fn compare(&self, k1: IK, k2: IK) -> Ordering;
}

pub struct SortIndex<'a, E, K, IK, C>
where
    C: SortIndexConfig<E, K, IK>
{
    config: C,
    entries: Vec<SortIndexEntry<'a, E, IK>>,
    __phantom_k: PhantomData<K>
}

impl<'a, E, K, IK, C> SortIndex<'a, E, K, IK, C>
where
    IK: Copy,
    C: SortIndexConfig<E, K, IK>
{
    fn is_indexable(&self, key: &K) -> bool {
        self.config.is_indexable(key)
    }

    fn to_indexable_key(&self, key: &K) -> IK {
        self.config.to_indexable_key(key)
    }

    fn add_entity_with_key(&mut self, entity: &'a E, key: &IK, original_key: &K) -> IndexMutationResult {
        let ix = self.insertion_point(key);
        if !self.entity_is_at(entity, ix) {
            let entry = SortIndexEntry::create(key, entity);
            self.entries.insert(ix, entry);
            IndexMutationResult::increment()
        }
        else {
            IndexMutationResult::no_change()
        }
    }

    fn remove_entity_with_key(&mut self, entity: &'a E, key: &IK, original_key: &K) -> IndexMutationResult {
        let ix = self.insertion_point(key);
        if !self.entity_is_at(entity, ix) {
            let entry = SortIndexEntry::create(key, entity);
            self.entries.remove(ix);
            IndexMutationResult::decrement()
                
        }
        else {
            IndexMutationResult::no_change()
        }
    }
    
    fn entity_key_changed_to_equal(&mut self, entity: &'a E, old_ikey: &IK, new_ikey: &IK, old_key: &K, new_key: &K) -> IndexMutationResult {
        IndexMutationResult::no_change()
    }
    
    fn entity_key_changed(&mut self, entity: &'a E, old_ikey: &IK, new_ikey: &IK, old_key: &K, new_key: &K) -> IndexMutationResult {
        let old_ix = self.insertion_point(old_ikey);
        let new_ix = self.insertion_point(new_ikey);
        if self.entity_is_at(entity, old_ix) {
            // If it's within 1 of the current position, then it's
            // effectively replacing the entry without having to move
            // anything
            if (new_ix == old_ix || new_ix == old_ix + 1 || new_ix == old_ix - 1) {
                self.entries[new_ix].key = *new_ikey;
            }
            else {
                self.entries.remove(old_ix);
                // If the new_ix is after the old_ix, then it will
                // need to be reduced by 1 since the element at old_ix
                // is being removed
                let actual_new_ix = if new_ix >= old_ix { new_ix - 1 } else { new_ix};
                let new_entry = SortIndexEntry::create(new_ikey, entity);
                self.entries.insert(actual_new_ix, new_entry);
            }
        }
        IndexMutationResult::no_change()
    }
    
    fn insertion_point(&self, key: &IK) -> usize {
        // FIXME - implement this
        0
    }

    fn entity_is_at(&self, entity: &E, ix: usize) -> bool {
        ix < self.entries.len() && self.entries[ix].has_entity(entity)
    }
}

struct SortIndexEntry<'a, E, IK> {
    key: IK,
    entity: &'a E,
}

impl<'a, E, IK> SortIndexEntry<'a, E, IK>
where
    IK: Copy
{
    fn has_entity(&self, entity: &'a E) -> bool {
        std::ptr::eq(self.entity, entity)
    }

    fn create(key: &IK, entity: &'a E) -> SortIndexEntry<'a, E, IK> {
        SortIndexEntry { key: *key, entity }
    }
}



pub fn create_sort_index<'a, E, K, IK, C>(config: C) -> SortIndex<'a, E, K, IK, C>
where
    C: SortIndexConfig<E, K, IK>
{
    SortIndex {
        config: config,
        entries: Vec::new(),
        __phantom_k: PhantomData,
    }
}

impl<'a, E, K, IK, C> IndexMutations<'a, E, K> for SortIndex<'a, E, K, IK, C>
where
    IK: Copy + PartialEq,
    C: SortIndexConfig<E, K, IK>
{
    fn to_key(&self, obj: &E) -> K {
        self.config.to_key(obj)
    }
    
    fn add_with_key(&mut self, obj: &'a E, key: &K) -> IndexMutationResult {
        if self.is_indexable(key) {
            let ikey = self.to_indexable_key(key);
            self.add_entity_with_key(obj, &ikey, key)
        }
        else {
            IndexMutationResult::no_change()
        }
    }
    
    fn remove_with_key(&mut self, obj: &'a E, key: &K) -> IndexMutationResult {
        if self.is_indexable(key) {
            let ikey = self.to_indexable_key(key);
            self.remove_entity_with_key(obj, &ikey, key)
        }
        else {
            IndexMutationResult::no_change()
        }
    }
    
    fn key_changed(&mut self, obj: &'a E, old_key: &K, new_key: &K) -> IndexMutationResult {
        let was_indexable = self.is_indexable(old_key);
        let is_indexable = self.is_indexable(new_key);
        if !is_indexable && !was_indexable {
            IndexMutationResult::no_change()
        }
        else if is_indexable && !was_indexable {
            self.add_with_key(obj, new_key)
        }
        else if !is_indexable && was_indexable {
            self.remove_with_key(obj, old_key)
        }
        else {
            let old_ikey = self.to_indexable_key(old_key);
            let new_ikey = self.to_indexable_key(new_key);
            if old_ikey == new_ikey {
                self.entity_key_changed_to_equal(obj, &old_ikey, &new_ikey, old_key, new_key)
            }
            else {
                self.entity_key_changed(obj, &old_ikey, &new_ikey, old_key, new_key)
            }
        }
    }
}
