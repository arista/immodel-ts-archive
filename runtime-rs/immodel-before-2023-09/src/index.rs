use std::cmp::Ordering;
use std::collections::HashMap;
use std::hash::Hash;
use std::marker::PhantomData;
use std::ptr::eq;

// The main interfaces an end-application will use to access an index
pub trait ItemSet<E> {
    fn count(&self) -> usize;
    fn is_empty(&self) -> bool;
    fn has(&self, item: &E) -> bool;
}

pub trait ItemSetMutations<E> {
    fn add(&self, item: &E);
    fn remove(&self, item: &E);
}

// Methods that an application framework will call to direct an index
// to add or remove entities, or to change an entity such that its key
// in the index is changed.
//
// Applications typically do not call these methods directly.  They
// are intended to be used by some framework that matches an
// application's data model to a set of indexes.  Such a framework
// will typically react to application changes in a data model, and
// make the appropriate calls to the indexes through these methods.
pub trait IndexMutations<'a, E, K, IK>
where
    Self: IndexBase<'a, E, K, IK>,
    IK: PartialEq,
{
    // Notify the index that an entity with the given key has been added
    fn add_with_key(&mut self, obj: &'a E, key: &K) {
        if self.is_indexable(key) {
            let ikey = self.to_indexable_key(key);
            self.add_entity_with_key(obj, &ikey, key);
        }
    }

    // Notify the index that an entity with the given key has been removed
    fn remove_with_key(&mut self, obj: &'a E, key: &K) {
        if self.is_indexable(key) {
            let ikey = self.to_indexable_key(key);
            self.remove_entity_with_key(obj, &ikey, key);
        }
    }

    // Notify the index that an entity has changed its key
    fn key_changed(&mut self, obj: &'a E, old_key: &K, new_key: &K) {
        let was_indexable = self.is_indexable(old_key);
        let is_indexable = self.is_indexable(new_key);
        if !is_indexable && !was_indexable {
        } else if is_indexable && !was_indexable {
            self.add_with_key(obj, new_key);
        } else if !is_indexable && was_indexable {
            self.remove_with_key(obj, old_key);
        } else {
            let old_ikey = self.to_indexable_key(old_key);
            let new_ikey = self.to_indexable_key(new_key);
            if old_ikey == new_ikey {
                self.entity_key_changed_to_equal(obj, &old_ikey, &new_ikey, old_key, new_key);
            } else {
                self.entity_key_changed(obj, &old_ikey, &new_ikey, old_key, new_key);
            }
        }
    }
}

// Represents the result of an IndexMutation method, effectively
// encapsulating any side effects such as a change in the number of
// elements.
#[derive(Copy, Clone)]
pub struct IndexMutationResult {
    count_change: IndexMutationCountChange,
}

impl IndexMutationResult {
    fn no_change() -> IndexMutationResult {
        IndexMutationResult {
            count_change: IndexMutationCountChange::None,
        }
    }

    fn increment() -> IndexMutationResult {
        IndexMutationResult {
            count_change: IndexMutationCountChange::Increment,
        }
    }

    fn decrement() -> IndexMutationResult {
        IndexMutationResult {
            count_change: IndexMutationCountChange::Decrement,
        }
    }

    fn combine(&self, r: IndexMutationResult) -> IndexMutationResult {
        match self.count_change {
            IndexMutationCountChange::None => r,
            IndexMutationCountChange::Increment => match r.count_change {
                IndexMutationCountChange::None => *self,
                IndexMutationCountChange::Increment => {
                    panic!("Cannot combine two IndexMutationCountChange::Increment values")
                }
                IndexMutationCountChange::Decrement => IndexMutationResult::no_change(),
            },
            IndexMutationCountChange::Decrement => match r.count_change {
                IndexMutationCountChange::None => *self,
                IndexMutationCountChange::Increment => IndexMutationResult::no_change(),
                IndexMutationCountChange::Decrement => {
                    panic!("Cannot combine two IndexMutationCountChange::Decrement values")
                }
            },
        }
    }
}

#[derive(Copy, Clone)]
enum IndexMutationCountChange {
    None,
    Increment,
    Decrement,
}

// Internal methods implemented by all indexes.  These are typically
// called by the ItemSetMutations implementations for each of the
// indexes.
pub trait IndexBase<'a, E, K, IK> {
    fn is_indexable(&self, key: &K) -> bool;
    fn to_indexable_key(&self, key: &K) -> IK;
    fn add_entity_with_key(
        &mut self,
        entity: &'a E,
        key: &IK,
        original_key: &K,
    ) -> IndexMutationResult;
    fn remove_entity_with_key(
        &mut self,
        entity: &'a E,
        key: &IK,
        original_key: &K,
    ) -> IndexMutationResult;
    fn entity_key_changed_to_equal(
        &mut self,
        entity: &'a E,
        old_ikey: &IK,
        new_ikey: &IK,
        old_key: &K,
        new_key: &K,
    ) -> IndexMutationResult;
    fn entity_key_changed(
        &mut self,
        entity: &'a E,
        old_ikey: &IK,
        new_ikey: &IK,
        old_key: &K,
        new_key: &K,
    ) -> IndexMutationResult;
}

// Base trait for configuring an Index
pub trait IndexConfig<E, K, IK> {
    fn is_indexable(&self, k: &K) -> bool;
    fn to_indexable_key(&self, k: &K) -> IK;
    fn keys_equal(&self, k1: &IK, k2: &IK) -> bool;
    fn to_key(&self, e: &E) -> K;
    fn on_add(&self, e: &E);
    fn on_remove(&self, e: &E);
}

//--------------------------------------------------

// Trait for configuring a SortIndex
pub trait SortIndexConfig<E, K, IK>: IndexConfig<E, K, IK> {
    fn compare(&self, k1: IK, k2: IK) -> Ordering;
}

// A SortIndex
pub struct SortIndex<'a, E, K, IK, C>
where
    C: SortIndexConfig<E, K, IK>,
{
    config: C,
    entries: Vec<SortIndexEntry<'a, E, IK>>,
    __phantom_k: PhantomData<K>,
}

// SortIndex top-level methods
impl<'a, E, K, IK, C> SortIndex<'a, E, K, IK, C>
where
    C: SortIndexConfig<E, K, IK>,
{
    pub fn create(config: C) -> SortIndex<'a, E, K, IK, C> {
        SortIndex {
            config: config,
            entries: Vec::new(),
            __phantom_k: PhantomData,
        }
    }
}

// SortIndex implements IndexMutations
impl<'a, E, K, IK, C> IndexMutations<'a, E, K, IK> for SortIndex<'a, E, K, IK, C>
where
    C: SortIndexConfig<E, K, IK>,
    IK: Copy + PartialEq,
{
}

// Methods in SortIndex supporting its IndexBase implementation
trait SortIndexBase<'a, E, K, IK> {
    fn to_key(&self, obj: &E) -> K;
    fn insertion_point(&self, key: &IK) -> usize;
    fn entity_is_at(&self, entity: &E, ix: usize) -> bool;
}

// Methods in SortIndex supprting the various traits that it
// implements
impl<'a, E, K, IK, C> SortIndexBase<'a, E, K, IK> for SortIndex<'a, E, K, IK, C>
where
    IK: Copy,
    C: SortIndexConfig<E, K, IK>,
{
    fn to_key(&self, obj: &E) -> K {
        self.config.to_key(obj)
    }

    fn insertion_point(&self, _key: &IK) -> usize {
        // FIXME - implement this
        0
    }

    fn entity_is_at(&self, entity: &E, ix: usize) -> bool {
        ix < self.entries.len() && self.entries[ix].has_entity(entity)
    }
}

// SortIndex implements IndexBase, to support IndexMutations
impl<'a, E, K, IK, C> IndexBase<'a, E, K, IK> for SortIndex<'a, E, K, IK, C>
where
    IK: Copy,
    C: SortIndexConfig<E, K, IK>,
{
    fn is_indexable(&self, key: &K) -> bool {
        self.config.is_indexable(key)
    }

    fn to_indexable_key(&self, key: &K) -> IK {
        self.config.to_indexable_key(key)
    }

    fn add_entity_with_key(
        &mut self,
        entity: &'a E,
        key: &IK,
        _original_key: &K,
    ) -> IndexMutationResult {
        let ix = self.insertion_point(key);
        if !self.entity_is_at(entity, ix) {
            let entry = SortIndexEntry::create(key, entity);
            self.entries.insert(ix, entry);
            IndexMutationResult::increment()
        } else {
            IndexMutationResult::no_change()
        }
    }

    fn remove_entity_with_key(
        &mut self,
        entity: &'a E,
        key: &IK,
        _original_key: &K,
    ) -> IndexMutationResult {
        let ix = self.insertion_point(key);
        if !self.entity_is_at(entity, ix) {
            self.entries.remove(ix);
            IndexMutationResult::decrement()
        } else {
            IndexMutationResult::no_change()
        }
    }

    fn entity_key_changed_to_equal(
        &mut self,
        _entity: &'a E,
        _old_ikey: &IK,
        _new_ikey: &IK,
        _old_key: &K,
        _new_key: &K,
    ) -> IndexMutationResult {
        IndexMutationResult::no_change()
    }

    fn entity_key_changed(
        &mut self,
        entity: &'a E,
        old_ikey: &IK,
        new_ikey: &IK,
        _old_key: &K,
        _new_key: &K,
    ) -> IndexMutationResult {
        let old_ix = self.insertion_point(old_ikey);
        let new_ix = self.insertion_point(new_ikey);
        if self.entity_is_at(entity, old_ix) {
            // If it's within 1 of the current position, then it's
            // effectively replacing the entry without having to move
            // anything
            if new_ix == old_ix || new_ix == old_ix + 1 || new_ix == old_ix - 1 {
                self.entries[new_ix].key = *new_ikey;
            } else {
                self.entries.remove(old_ix);
                // If the new_ix is after the old_ix, then it will
                // need to be reduced by 1 since the element at old_ix
                // is being removed
                let actual_new_ix = if new_ix >= old_ix { new_ix - 1 } else { new_ix };
                let new_entry = SortIndexEntry::create(new_ikey, entity);
                self.entries.insert(actual_new_ix, new_entry);
            }
        }
        IndexMutationResult::no_change()
    }
}

// One entry in a SortIndex, pairing an entity with its key
struct SortIndexEntry<'a, E, IK> {
    key: IK,
    entity: &'a E,
}

impl<'a, E, IK> SortIndexEntry<'a, E, IK>
where
    IK: Copy,
{
    // Returns true if the entity contained by this entry is the same
    // as the specified entity
    fn has_entity(&self, entity: &'a E) -> bool {
        eq(self.entity, entity)
    }

    fn create(key: &IK, entity: &'a E) -> SortIndexEntry<'a, E, IK> {
        SortIndexEntry { key: *key, entity }
    }
}

//--------------------------------------------------

// Trait for configuring HashIndexes
pub trait HashIndexConfig<E, K, IK>: IndexConfig<E, K, IK> {
    fn sort_keys(&self) -> bool;
    fn compare_keys(&self, k1: &IK, k2: &IK) -> Ordering;
}

// Trait for configuring a UniqueHashIndex
pub trait UniqueHashIndexConfig<E, K, IK>: HashIndexConfig<E, K, IK> {
    fn on_uniqueness_violation(&self, key: &IK, old_value: &E, new_value: &E) -> &E;
}

// A UniqueHashIndex
pub struct UniqueHashIndex<'a, E, K, IK, C>
where
    C: UniqueHashIndexConfig<E, K, IK>,
{
    config: C,
    entries: HashMap<IK, UniqueHashIndexEntry<'a, E>>,
    __phantom_k: PhantomData<K>,
}

// One entry in a UniqueHashIndex, pairing an entity with its key
struct UniqueHashIndexEntry<'a, E> {
    maybe_entity: Option<&'a E>,
}

// One entry in a UniqueHashIndex, pairing an entity with its key
impl<'a, E> UniqueHashIndexEntry<'a, E> {
    fn is_empty(&self) -> bool {
        self.maybe_entity.is_none()
    }

    // Returns true if the entity contained by this entry is the same
    // as the specified entity
    fn has_entity(&self, entity: &'a E) -> bool {
        self.maybe_entity.map_or(false, |e| eq(e, entity))
    }

    fn set_entity(&mut self, entity: &'a E) {
        self.maybe_entity = Some(entity);
    }

    fn get_entity(&mut self) -> &'a E {
        self.maybe_entity.unwrap()
    }

    fn create(entity: &'a E) -> UniqueHashIndexEntry<'a, E> {
        UniqueHashIndexEntry {
            maybe_entity: Some(entity),
        }
    }
}

// UniqueHashIndex implements IndexMutations
impl<'a, E, K, IK, C> IndexMutations<'a, E, K, IK> for UniqueHashIndex<'a, E, K, IK, C>
where
    C: UniqueHashIndexConfig<E, K, IK>,
    IK: Copy + Eq + Hash,
{
}

// UniqueHashIndex implements IndexBase, to support IndexMutations
impl<'a, E, K, IK, C> IndexBase<'a, E, K, IK> for UniqueHashIndex<'a, E, K, IK, C>
where
    IK: Copy + Eq + Hash,
    C: UniqueHashIndexConfig<E, K, IK>,
{
    fn is_indexable(&self, key: &K) -> bool {
        self.config.is_indexable(key)
    }

    fn to_indexable_key(&self, key: &K) -> IK {
        self.config.to_indexable_key(key)
    }

    fn add_entity_with_key(
        &mut self,
        entity: &'a E,
        key: &IK,
        _original_key: &K,
    ) -> IndexMutationResult {
        let maybe_entry = self.entries.get_mut(key);

        // There is no entry for the key - add one
        if maybe_entry.is_none() {
            let new_entry = UniqueHashIndexEntry::create(entity);
            self.entries.insert(*key, new_entry);
            IndexMutationResult::increment()
        } else {
            let entry = maybe_entry.unwrap();

            // There is an entry for the key, but it doesn't contain an
            // entity - set it
            if entry.is_empty() {
                entry.set_entity(entity);
                IndexMutationResult::increment()
            }
            // There is an entry for the key, but it already contains
            // a different entity.  This is a uniqueuess constraint
            // violation, so ask the configuration which one the
            // application wants.
            else if !entry.has_entity(entity) {
                let existing = entry.get_entity();
                let chosen = self.config.on_uniqueness_violation(key, existing, entity);

                // The application has chosen to retain the old value
                // - no change needed
                if eq(chosen, existing) {
                    IndexMutationResult::no_change()
                }
                // The application has chosen to use the new value -
                // swap it in
                else if eq(chosen, entity) {
                    entry.set_entity(entity);
                    IndexMutationResult::no_change()
                }
                // The application has chosen neither - that's an
                // error
                else {
                    panic!(
                        "on_uniqueness_violation must return either the old_value or the new_value"
                    );
                }
            }
            // There is an entry for the key and it already contains the
            // entity - nothing needs to be done
            else {
                IndexMutationResult::no_change()
            }
        }
    }

    fn remove_entity_with_key(
        &mut self,
        entity: &'a E,
        key: &IK,
        _original_key: &K,
    ) -> IndexMutationResult {
        let entry = self.entries.get(key);
        if entry.is_none() || entry.unwrap().has_entity(entity) {
            IndexMutationResult::no_change()
        } else {
            self.entries.remove(key);
            IndexMutationResult::decrement()
        }
    }

    fn entity_key_changed_to_equal(
        &mut self,
        _entity: &'a E,
        _old_ikey: &IK,
        _new_ikey: &IK,
        _old_key: &K,
        _new_key: &K,
    ) -> IndexMutationResult {
        IndexMutationResult::no_change()
    }

    fn entity_key_changed(
        &mut self,
        entity: &'a E,
        old_ikey: &IK,
        new_ikey: &IK,
        old_key: &K,
        new_key: &K,
    ) -> IndexMutationResult {
        let remove_result = self.remove_entity_with_key(entity, old_ikey, old_key);
        let add_result = self.add_entity_with_key(entity, new_ikey, new_key);
        let result = remove_result.combine(add_result);
        result
    }
}

//--------------------------------------------------

// Trait for configuring a ManyHashIndex
pub trait ManyHashIndexConfig<E, K, IK, K2, I2>: HashIndexConfig<E, K, IK> {
    fn create_secondary_index(&self, key: &IK) -> I2;
    fn next_key(&self, key: &IK) -> K2;
    fn suppress_default_value() -> bool;
}

struct ManyHashIndexEntry<IK, I2> {
    key: IK,
    secondary_index: I2,
}

struct ManyHashIndex<E, K, IK, C, K2, IK2, I2>
where
    C: ManyHashIndexConfig<E, K, IK, K2, I2>,
    I2: Copy
{
    config: C,
    entries: HashMap<IK, ManyHashIndexEntry<IK, I2>>,
    // FIXME - are these needed?
    _phantom_e: PhantomData<E>,
    _phantom_k: PhantomData<K>,
    _phantom_k2: PhantomData<K2>,
}

impl <'a, E, K, IK, C, K2, IK2, I2> ManyHashIndex<E, K, IK, C, K2, IK2, I2>
where
    C: ManyHashIndexConfig<E, K, IK, K2, I2>,
    IK: Eq + Hash + Copy,
    I2: Copy + IndexMutations<'a, E, K2, IK2>,
{
    fn create_secondary_index(&self, key: &IK) -> I2 {
        self.config.create_secondary_index(key)
    }

    fn next_key(&self, key: &IK) -> K2 {
        self.config.next_key(key)
    }

    fn ensure_entry_exists(&mut self, key: &IK) {
        if !self.entries.contains_key(key) {
            let secondary_index = self.create_secondary_index(key);
            let entry = ManyHashIndexEntry {
                key: *key,
                secondary_index,
            };
            self.entries.insert(*key, entry);
        }
    }
        
    fn get_or_create_entry(&'a mut self, key: &IK) -> &'a ManyHashIndexEntry<IK, I2> {
        self.ensure_entry_exists(key);
        self.entries.get(key).unwrap()
    }
}

// UniqueHashIndex implements IndexBase, to support IndexMutations
impl<'a, E, K, IK, C, K2, IK2, I2> IndexBase<'a, E, K, IK> for ManyHashIndex<E, K, IK, C, K2, IK2, I2>
where
    C: ManyHashIndexConfig<E, K, IK, K2, I2>,
    IK: Eq + Hash + Copy,
    I2: Copy + IndexMutations<'a, E, K, IK>,
{
    fn is_indexable(&self, key: &K) -> bool {
        self.config.is_indexable(key)
    }

    fn to_indexable_key(&self, key: &K) -> IK {
        self.config.to_indexable_key(key)
    }

    fn add_entity_with_key(
        &mut self,
        entity: &'a E,
        key: &IK,
        _original_key: &K,
    ) -> IndexMutationResult {
        let entry = self.get_or_create_entry(key);
        let next_key = self.next_key(key);
        entry.secondary_index.add_with_key(entity, next_key)
    }

    fn remove_entity_with_key(
        &mut self,
        entity: &'a E,
        key: &IK,
        _original_key: &K,
    ) -> IndexMutationResult {
        // FIXME - implement this
        IndexMutationResult::no_change()
    }

    fn entity_key_changed_to_equal(
        &mut self,
        _entity: &'a E,
        _old_ikey: &IK,
        _new_ikey: &IK,
        _old_key: &K,
        _new_key: &K,
    ) -> IndexMutationResult {
        IndexMutationResult::no_change()
    }

    fn entity_key_changed(
        &mut self,
        entity: &'a E,
        old_ikey: &IK,
        new_ikey: &IK,
        old_key: &K,
        new_key: &K,
    ) -> IndexMutationResult {
        // FIXME - implement this
        IndexMutationResult::no_change()
    }
}
