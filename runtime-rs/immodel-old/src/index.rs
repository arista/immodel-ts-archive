use std::cmp::Ordering;
use std::marker::PhantomData;
use crate::utils::add_i32_to_usize;

// Common trait implemented by all indexes
pub trait Index {
    fn count(&self) -> usize;
    fn is_empty(&self) -> bool;
}

// Trait representing the mutations that can operate on an index
//
// Type parameters:
//   E - the type of object being indexed
//   K - the type of the potentially indexable hash or sort key
//
pub trait IndexMutations<E, K> {
    // Adds an entity with the given key, returns the change in the
    // number of elements
    fn add(obj: &E, key: &K) -> i32;

    // Removes an entity with the given key, returns the change in the
    // number of elements
    fn remove(obj: &E, key: &K) -> i32;

    // Notifies the index that an object's key has changed, returns
    // the change in the number of elements
    fn key_changed(obj: &E, old_key: &K, new_key: &K) -> i32;
}

// A MutableIndex combines Index with IndexMutations
pub trait MutableIndex<E, K>: Index + IndexMutations<E, K> {}

// Trait implemented by indexes that store their elements in a sorted
// order
//
// Type parameters:
//   E - the type of entity being indexed
//   IK - the type of the indexable sort key
//
pub trait SortIndex<'a, E, IK>: Index {
    fn first(&self) -> Option<&'a E>;
    fn last(&self) -> Option<&'a E>;
    // FIXME - add iterator methods
}

// Base trait implemented by structs acting as configuration for
// indexes.
//
// Type parameters:
//   K - the type of the potentially indexable hash key
//   IK - the type of the indexable hash key
//
// K vs. IK: Typically K is the "raw" property value extracted from
// the entity, while IK is the actual value used as the hash key.  The
// "is_indexable" method determines which values of K should be
// included in the index, and "to_indexable_key" converts the value to
// IK if so.
//
// The most typical example is an optional K, and an non-optional IK -
// e.g., K = Option<i32>, IK = i32.  In this case, is_indexable()
// would return false for None values, and to_indexable_key() would
// return an unwrapped version of K.
//
pub trait IndexConfig<'a, K, IK> {
    fn name() -> Option<&'a str>;
    fn is_indexable(&self, k: &K) -> bool;
    fn to_indexable_key(&self, k: &K) -> IK;
    fn are_keys_equal(&self, k1: &IK, k2: &IK) -> bool;
    fn dependency_tracker(&self) -> Option<&'a DependencyTracker>;
}

// The configuration for a SortIndex extends IndexConfig to add a
// comparison method for keys
pub trait SortIndexConfig<'a, K, IK>: IndexConfig<'a, K, IK> {
    fn compare(k1: &IK, k2: &IK) -> Ordering;
}

// FIXME - document and implement this
pub struct DependencyTracker {}

impl DependencyTracker {
    fn is_tracking_dependencies(&self) -> bool {
        // FIXME - implement this
        false
    }

    fn create_value_supplier(&self, name: Option<&str>) -> ValueSupplier {
        // FIXME - implement this
        ValueSupplier {}
    }
}

// FIXME - document and implement this
pub struct ValueSupplier {}

impl ValueSupplier {
    fn value_accessed(&mut self) {
        // FIXME - implement this
    }

    fn value_changed(&mut self) {
        // FIXME - implement this
    }
}

pub struct ValueSupplierField {
    value_supplier: Option<ValueSupplier>
}

// FIXME - document this
impl ValueSupplierField {
    fn new() -> ValueSupplierField {
        ValueSupplierField { value_supplier: None }
    }

    fn value_accessed(&mut self, dependency_tracker: &DependencyTracker, name: Option<&str>) {
        match &mut self.value_supplier {
            Some(vs) => vs.value_accessed(),
            None => {
                let mut vs = dependency_tracker.create_value_supplier(name);
                vs.value_accessed();
                self.value_supplier = Some(vs);
            }
        }
    }

    fn value_changed(&mut self) {
        match &mut self.value_supplier {
            Some(vs) => vs.value_changed(),
            None => (),
        }
    }
}


// SortIndexImpl

pub struct SortIndexImplEntry<'a, E, IK> {
    key: IK,
    entity: &'a E
}

pub struct SortIndexImpl<'a, E, K, IK, C>
    where C: SortIndexConfig<'a, K, IK>
{
    config: &'a C,
    count: usize,
    entries: Vec<SortIndexImplEntry<'a, E, IK>>,
    content_dependents: ValueSupplierField,
    count_dependents: ValueSupplierField,

    // FIXME - otherwise it complains about not using K, but the K is
    // needed for the SortIndexConfig.  Is there a better way to do
    // this?  It doesn't add anything to the actual runtime, but it's
    // annoying.
    k_marker: PhantomData<K>
}

impl<'a, C, E, K, IK> SortIndexImpl<'a, E, K, IK, C>
    where C: SortIndexConfig<'a, K, IK>
{
    pub fn new(config: &'a C) -> SortIndexImpl<E, K, IK, C> {
        SortIndexImpl {
            config,
            count: 0,
            entries: Vec::new(),
            content_dependents: ValueSupplierField::new(),
            count_dependents: ValueSupplierField::new(),
            k_marker: PhantomData,
        }
    }

    fn is_indexable(&self, key: &K) -> bool {
        self.config.is_indexable(key)
    }

    fn to_indexable_key(&self, key: &K) -> IK {
        self.config.to_indexable_key(key)
    }

    fn are_keys_equal(&self, key1: &IK, key2: &IK) -> bool {
        self.config.are_keys_equal(key1, key2)
    }

    fn adjust_count(&mut self, amount: i32) -> i32 {
        if amount != 0 {
            add_i32_to_usize(&mut self.count, amount);
            self.count_changed();
        }
        amount
    }

    fn add(&mut self, entity: &E, key: &K) -> i32 {
        if self.is_indexable(key) {
            let indexable_key = self.to_indexable_key(key);
            self.add_entity_with_key(entity, indexable_key, key)
        }
        else {
            0
        }
    }

    fn remove(&mut self, entity: &E, key: &K) -> i32 {
        if self.is_indexable(key) {
            let indexable_key = self.to_indexable_key(key);
            self.remove_entity_with_key(entity, indexable_key, key)
        }
        else {
            0
        }
    }

    fn count_changed(&mut self) {
        // FIXME - implement this
    }

    fn add_entity_with_key(&mut self, entity: &E, key: IK, original_key: &K) -> i32 {
        // FIXME - implement this
        0
    }

    fn remove_entity_with_key(&mut self, entity: &E, key: IK, original_key: &K) -> i32 {
        // FIXME - implement this
        0
    }

    fn count(&self) -> usize {
        self.count_accessed();
        self.count
    }

    fn count_accessed(&self) {
        // FIXME - implement this
    }

    fn is_tracking_dependencies(&self) -> bool {
        match self.config.dependency_tracker() {
            None => false,
            Some(dt) => dt.is_tracking_dependencies()
        }
    }
}


/*
impl<'a, E, IK> Index for SortIndexImpl<'a, E, IK> {
    fn count(&self) -> usize {
        self.entries.len()
    }

    fn empty(&self) -> bool {
        self.entries.is_empty()
    }
}

impl<'a, E, IK> SortIndex<'a, E, IK> for SortIndexImpl<'a, E, IK> {
    fn first(&self) -> Option<&'a E> {
        if self.empty() { None }
        else {
            Some(self.entries[0].entity)
        }
    }
    
    fn last(&self) -> Option<&'a E> {
        if self.empty() { None }
        else {
            Some(self.entries[self.count() - 1].entity)
        }
    }
}
 */
