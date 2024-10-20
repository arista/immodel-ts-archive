pub mod dependency_tracking {
    use std::rc::Rc;

    pub struct DependencyTracker {
        current_consumer: Option<Rc<dyn ValueConsumer>>,
    }

    impl DependencyTracker {
        pub fn with_current_consumer<F, T>(&mut self, consumer: Rc<dyn ValueConsumer>, f: F) -> T
        where
            F: FnOnce() -> T,
            T: Copy,
        {
            let old_consumer = self.current_consumer.clone();
            self.current_consumer = Some(consumer.clone());
            let ret = f();
            self.current_consumer = old_consumer;
            ret
        }

        pub fn has_current_consumer(&self) -> bool {
            self.current_consumer.is_some()
        }

        pub fn current_consumer(&self) -> Rc<dyn ValueConsumer> {
            self.current_consumer.as_ref().unwrap().clone()
        }
    }

    pub trait ValueConsumer {
        fn consumer_id(&self) -> i64;
        fn on_value_changed(&self) -> ();
    }

    pub struct ValueSupplier {
        consumers: Option<Vec<Rc<dyn ValueConsumer>>>,
    }

    impl ValueSupplier {
        pub fn add_current_consumer(&mut self, dependency_tracker: &DependencyTracker) {
            if dependency_tracker.has_current_consumer() {
                self.add_consumer(dependency_tracker.current_consumer());
            }
        }

        pub fn add_consumer(&mut self, consumer: Rc<dyn ValueConsumer>) {
            match &mut self.consumers {
                Some(consumers) => {
                    if !ValueSupplier::has_consumer(consumers, consumer.clone()) {
                        consumers.push(consumer.clone());
                    }
                }
                None => {
                    self.consumers = Some(vec![consumer.clone()]);
                }
            }
        }

        pub fn notify_value_changed(&mut self) {
            // Remove the current list of consumers and notify them
            self.consumers.take().and_then(|consumers| {
                Some(for consumer in consumers {
                    consumer.on_value_changed();
                })
            });
        }

        fn has_consumer(
            consumers: &Vec<Rc<dyn ValueConsumer>>,
            consumer: Rc<dyn ValueConsumer>,
        ) -> bool {
            consumers
                .iter()
                .find(|&c| c.consumer_id() == consumer.consumer_id())
                .is_some()
        }
    }
}

pub mod index_types {
    pub trait IndexBase<E> {
        fn count(&self) -> usize;
    }

    pub trait SetIndex<E>: IndexBase<E> {}

    pub trait HashSetIndex<E>: SetIndex<E> {}

    pub trait ListSetIndex<E>: SetIndex<E> {}

    pub trait MapIndex<E, K, V>: IndexBase<E> {
        /*
        fn has_key(&self, key: K) -> bool;
        fn get(&self, key: K) -> V;
        fn try_get(&self, key: K) -> Option<V>;
        */
    }

    pub trait UniqueMapIndex<E, K>: MapIndex<E, K, E> {}

    pub trait UniqueHashMapIndex<E, K>: UniqueMapIndex<E, K> {}

    pub trait UniqueSortedIndex<E, K>: UniqueMapIndex<E, K> {}

    pub trait UniqueSortedListIndex<E, K>: UniqueSortedIndex<E, K> {}

    pub trait UniqueBTreeIndex<E, K>: UniqueSortedIndex<E, K> {}

    pub trait ManyMapIndex<E, K, V>: MapIndex<E, K, V> {}

    pub trait ManyHashMapIndex<E, K, V>: ManyMapIndex<E, K, V> {}

    pub trait ManySortedIndex<E, K, V>: ManyMapIndex<E, K, V> {}

    pub trait ManySortedListIndex<E, K, V>: ManySortedIndex<E, K, V> {}

    pub trait ManyBTreeIndex<E, K, V>: ManySortedIndex<E, K, V> {}
}

pub mod index_impl_configs {
    pub trait IndexImplConfig<E> {
        fn should_include(&self, entity: E) -> bool;
    }

    pub trait MapIndexImplConfig<E, K>: IndexImplConfig<E> {
        fn to_key(&self, entity: E) -> K;
    }

    pub trait UniqueMapIndexImplConfig<E, K>: MapIndexImplConfig<E, K> {}

    pub trait UniqueHashMapIndexImplConfig<E, K, MK>: UniqueMapIndexImplConfig<E, K> {
        fn to_map_key(&self, key: &K) -> MK;
    }
}

pub mod index_impls {
    //--------------------------------------------------
    // UniqueHashMapIndexImpl

    pub mod unique_hash_map_index_impl {
        use super::super::dependency_tracking::DependencyTracker;
        use super::super::dependency_tracking::ValueSupplier;
        use std::cell::RefCell;
        use std::hash::Hash;

        pub enum CountAdjust {
            Increase(usize),
            Decrease(usize),
            None,
        }

        use super::super::index_impl_configs::UniqueHashMapIndexImplConfig;
        use std::collections::HashMap;

        pub struct UniqueHashMapIndexImpl<'a, E, K, MK, C>
        where
            E: Eq + Clone,
            K: Clone,
            MK: Eq + Hash,
            C: UniqueHashMapIndexImplConfig<E, K, MK>,
        {
            count: usize,
            count_dependents: RefCell<ValueSupplier>,
            config: &'a C,
            entries: HashMap<MK, Entry<E, K>>,
            entries_dependents: RefCell<ValueSupplier>,
        }

        pub struct Entry<E, K> {
            key: K,
            entity: Option<E>,
        }

        impl<E, K> Entry<E, K> {
            pub fn new(key: K, entity: Option<E>) -> Entry<E, K> {
                Entry { key, entity }
            }
        }

        impl<'a, E, K, MK, C> UniqueHashMapIndexImpl<'a, E, K, MK, C>
        where
            E: Eq + Clone,
            K: Clone,
            MK: Eq + Hash,
            C: UniqueHashMapIndexImplConfig<E, K, MK>,
        {
            pub fn adjust_count(&mut self, adjust: CountAdjust) {
                match adjust {
                    CountAdjust::Increase(amount) => {
                        self.count += amount;
                        self.notify_count_dependents();
                    }
                    CountAdjust::Decrease(amount) => {
                        self.count -= amount;
                        self.notify_count_dependents();
                    }
                    CountAdjust::None => (),
                }
            }

            fn notify_count_dependents(&self) {
                self.count_dependents.borrow_mut().notify_value_changed();
            }

            pub fn count(&self, dependency_tracker: &DependencyTracker) -> usize {
                if dependency_tracker.has_current_consumer() {
                    self.count_dependents
                        .borrow_mut()
                        .add_current_consumer(dependency_tracker);
                }
                self.count
            }

            pub fn add_entity(&mut self, entity: E) -> () {
                if self.should_include(entity.clone()) {
                    let key = self.to_key(entity.clone());
                    self.add_entity_with_key(entity, &key);
                }
                self.count_dependents.borrow_mut().notify_value_changed();
            }

            pub fn add_entity_with_key(&mut self, entity: E, key: &K) -> CountAdjust {
                match self.get_entry_mut(key) {
                    // If there is no entry with the key, add a new
                    // one
                    None => {
                        self.create_entry_with_key(Some(entity), key);
                        self.notify_entries_dependents();
                        CountAdjust::Increase(1)
                    }
                    Some(entry) => {
                        match &entry.entity {
                            // If there is an entry, but it's empty,
                            // then it was created as a placeholder
                            // for when a value does get set.  From
                            // the application's point of view, act as
                            // if a new entry were created.
                            None => {
                                entry.entity.replace(entity);
                                CountAdjust::Increase(1)
                            }
                            Some(existing) => {
                                // If there is an entry with that key,
                                // and it already holds the entity,
                                // that is unexpected
                                if existing.eq(&entity) {
                                    panic!("Assertion failed: entity has already been added");
                                }
                                // If there is an entry with that key,
                                // but it holds a different entity,
                                // then that's an application error
                                else {
                                    panic!("Uniqueness constraint violated");
                                }
                            }
                        }
                    }
                }
            }

            fn notify_entries_dependents(&self) {
                self.entries_dependents.borrow_mut().notify_value_changed();
            }

            fn get_entry(&self, key: &K) -> Option<&Entry<E, K>> {
                let map_key = self.to_map_key(key);
                self.entries.get(&map_key)
            }

            fn get_entry_mut(&mut self, key: &K) -> Option<&mut Entry<E, K>> {
                let map_key = self.to_map_key(key);
                self.entries.get_mut(&map_key)
            }

            fn set_entry(&mut self, key: &K, entry: Entry<E, K>) {
                let map_key = self.to_map_key(key);
                self.entries.insert(map_key, entry);
            }

            fn create_entry_with_key(&mut self, entity: Option<E>, key: &K) {
                let new_entry = Entry::new(key.clone(), entity);
                self.set_entry(key, new_entry);
            }

            // Config methods

            pub fn should_include(&self, entity: E) -> bool {
                self.config.should_include(entity)
            }

            pub fn to_key(&self, entity: E) -> K {
                self.config.to_key(entity)
            }

            pub fn to_map_key(&self, key: &K) -> MK {
                self.config.to_map_key(key)
            }
        }
    }

    /*
        //--------------------------------------------------
        // IndexImpl

        pub mod index_impl {
            use super::super::index_types::IndexBase;
            use std::marker::PhantomData;

            pub trait IndexImplConfig<E>: Copy {
                fn should_include(&self, entity: E) -> bool;
            }

            pub struct IndexImpl<E, C: IndexImplConfig<E>> {
                _e_placeholder: PhantomData<E>,
                config: C,
                count: usize,
            }

            impl<E, C: IndexImplConfig<E>> IndexImpl<E, C> {
                pub fn new(config: C) -> IndexImpl<E, C> {
                    IndexImpl {
                        _e_placeholder: PhantomData,
                        config,
                        count: 0,
                    }
                }

                pub fn adjust_count(&mut self, amount: usize) {
                    self.count += amount;
                }

                pub fn is_empty(&self) -> bool {
                    self.count == 0
                }

                pub fn should_include(&self, entity: E) -> bool {
                    self.config.should_include(entity)
                }
            }

            impl<E, C: IndexImplConfig<E>> IndexBase<E> for IndexImpl<E, C> {
                fn count(&self) -> usize {
                    self.count
                }
            }
        }

        //--------------------------------------------------
        // SetIndexImpl

        pub mod set_index_impl {
            use super::super::index_types::IndexBase;
            use super::super::index_types::SetIndex;
            use super::index_impl::IndexImpl;
            use super::index_impl::IndexImplConfig;
            use std::marker::PhantomData;

            pub trait SetIndexImplConfig<E>: IndexImplConfig<E> {}

            pub struct SetIndexImpl<E, C: SetIndexImplConfig<E>> {
                _e_placeholder: PhantomData<E>,
                extends: IndexImpl<E, C>,
            }

            impl<E, C: SetIndexImplConfig<E>> SetIndexImpl<E, C> {
                pub fn new(config: C) -> SetIndexImpl<E, C> {
                    SetIndexImpl {
                        _e_placeholder: PhantomData,
                        extends: IndexImpl::new(config),
                    }
                }
            }

            impl<E, C: SetIndexImplConfig<E>> SetIndex<E> for SetIndexImpl<E, C> {}

            impl<E, C: SetIndexImplConfig<E>> IndexBase<E> for SetIndexImpl<E, C> {
                fn count(&self) -> usize {
                    self.extends.count()
                }
            }
        }

        //--------------------------------------------------
        // HashSetIndexImpl

        pub mod hash_set_index_impl {
            use super::super::index_types::HashSetIndex;
            use super::super::index_types::IndexBase;
            use super::super::index_types::SetIndex;
            use super::set_index_impl::SetIndexImpl;
            use super::set_index_impl::SetIndexImplConfig;
            use std::marker::PhantomData;

            pub trait HashSetIndexImplConfig<E>: SetIndexImplConfig<E> {}

            pub struct HashSetIndexImpl<E, C: HashSetIndexImplConfig<E>> {
                _e_placeholder: PhantomData<E>,
                extends: SetIndexImpl<E, C>,
            }

            impl<E, C: HashSetIndexImplConfig<E>> HashSetIndexImpl<E, C> {
                pub fn new(config: C) -> HashSetIndexImpl<E, C> {
                    HashSetIndexImpl {
                        _e_placeholder: PhantomData,
                        extends: SetIndexImpl::new(config),
                    }
                }
            }

            impl<E, C: HashSetIndexImplConfig<E>> HashSetIndex<E> for HashSetIndexImpl<E, C> {}

            impl<E, C: HashSetIndexImplConfig<E>> SetIndex<E> for HashSetIndexImpl<E, C> {}

            impl<E, C: HashSetIndexImplConfig<E>> IndexBase<E> for HashSetIndexImpl<E, C> {
                fn count(&self) -> usize {
                    self.extends.count()
                }
            }
        }

        //--------------------------------------------------
        // ListSetIndexImpl

        pub mod list_set_index_impl {
            use super::super::index_types::IndexBase;
            use super::super::index_types::ListSetIndex;
            use super::super::index_types::SetIndex;
            use super::set_index_impl::SetIndexImpl;
            use super::set_index_impl::SetIndexImplConfig;
            use std::marker::PhantomData;

            pub trait ListSetIndexImplConfig<E>: SetIndexImplConfig<E> {}

            pub struct ListSetIndexImpl<E, C: ListSetIndexImplConfig<E>> {
                _e_placeholder: PhantomData<E>,
                extends: SetIndexImpl<E, C>,
            }

            impl<E, C: ListSetIndexImplConfig<E>> ListSetIndexImpl<E, C> {
                pub fn new(config: C) -> ListSetIndexImpl<E, C> {
                    ListSetIndexImpl {
                        _e_placeholder: PhantomData,
                        extends: SetIndexImpl::new(config),
                    }
                }
            }

            impl<E, C: ListSetIndexImplConfig<E>> ListSetIndex<E> for ListSetIndexImpl<E, C> {}

            impl<E, C: ListSetIndexImplConfig<E>> SetIndex<E> for ListSetIndexImpl<E, C> {}

            impl<E, C: ListSetIndexImplConfig<E>> IndexBase<E> for ListSetIndexImpl<E, C> {
                fn count(&self) -> usize {
                    self.extends.count()
                }
            }
        }

        //--------------------------------------------------
        // MapIndexImpl

        pub mod map_index_impl {
            use super::super::index_types::IndexBase;
            use super::super::index_types::MapIndex;
            use super::index_impl::IndexImpl;
            use super::index_impl::IndexImplConfig;
            use std::marker::PhantomData;

            pub trait MapIndexImplConfig<E, K, V>: IndexImplConfig<E> {
                fn to_key(&self, entity: E) -> K;
            }

            pub struct MapIndexImpl<E, K, V, C: MapIndexImplConfig<E, K, V>> {
                _e_placeholder: PhantomData<E>,
                _k_placeholder: PhantomData<K>,
                _v_placeholder: PhantomData<V>,
                extends: IndexImpl<E, C>,
            }

            impl<E, K, V, C: MapIndexImplConfig<E, K, V>> MapIndexImpl<E, K, V, C> {
                pub fn new(config: C) -> MapIndexImpl<E, K, V, C> {
                    MapIndexImpl {
                        _e_placeholder: PhantomData,
                        _k_placeholder: PhantomData,
                        _v_placeholder: PhantomData,
                        extends: IndexImpl::new(config),
                    }
                }
            }

            impl<E, K, V, C: MapIndexImplConfig<E, K, V>> MapIndex<E, K, V> for MapIndexImpl<E, K, V, C> {}

            impl<E, K, V, C: MapIndexImplConfig<E, K, V>> IndexBase<E> for MapIndexImpl<E, K, V, C> {
                fn count(&self) -> usize {
                    self.extends.count()
                }
            }
        }

        //--------------------------------------------------
        // UniqueMapIndexImpl

        pub mod unique_map_index_impl {
            use super::super::index_types::IndexBase;
            use super::super::index_types::MapIndex;
            use super::super::index_types::UniqueMapIndex;
            use super::map_index_impl::MapIndexImpl;
            use super::map_index_impl::MapIndexImplConfig;
            use std::marker::PhantomData;

            pub trait UniqueMapIndexImplConfig<E, K>: MapIndexImplConfig<E, K, E> {}

            pub struct UniqueMapIndexImpl<E, K, C: UniqueMapIndexImplConfig<E, K>> {
                _e_placeholder: PhantomData<E>,
                _k_placeholder: PhantomData<K>,
                extends: MapIndexImpl<E, K, E, C>,
            }

            impl<E, K, C: UniqueMapIndexImplConfig<E, K>> UniqueMapIndexImpl<E, K, C> {
                pub fn new(config: C) -> UniqueMapIndexImpl<E, K, C> {
                    UniqueMapIndexImpl {
                        _e_placeholder: PhantomData,
                        _k_placeholder: PhantomData,
                        extends: MapIndexImpl::new(config),
                    }
                }
            }

            impl<E, K, C: UniqueMapIndexImplConfig<E, K>> UniqueMapIndex<E, K> for UniqueMapIndexImpl<E, K, C> {}

            impl<E, K, C: UniqueMapIndexImplConfig<E, K>> MapIndex<E, K, E> for UniqueMapIndexImpl<E, K, C> {}

            impl<E, K, C: UniqueMapIndexImplConfig<E, K>> IndexBase<E> for UniqueMapIndexImpl<E, K, C> {
                fn count(&self) -> usize {
                    self.extends.count()
                }
            }
        }

        //--------------------------------------------------
        // UniqueHashMapIndexImpl

        pub mod unique_hash_map_index_impl {
            use super::super::index_types::IndexBase;
            use super::super::index_types::MapIndex;
            use super::super::index_types::UniqueHashMapIndex;
            use super::super::index_types::UniqueMapIndex;
            use super::unique_map_index_impl::UniqueMapIndexImpl;
            use super::unique_map_index_impl::UniqueMapIndexImplConfig;
            use std::marker::PhantomData;

            pub trait UniqueHashMapIndexImplConfig<E, K>: UniqueMapIndexImplConfig<E, K> {}

            pub struct UniqueHashMapIndexImpl<E, K, C: UniqueHashMapIndexImplConfig<E, K>> {
                _e_placeholder: PhantomData<E>,
                _k_placeholder: PhantomData<K>,
                extends: UniqueMapIndexImpl<E, K, C>,
            }

            impl<E, K, C: UniqueHashMapIndexImplConfig<E, K>> UniqueHashMapIndexImpl<E, K, C> {
                pub fn new(config: C) -> UniqueHashMapIndexImpl<E, K, C> {
                    UniqueHashMapIndexImpl {
                        _e_placeholder: PhantomData,
                        _k_placeholder: PhantomData,
                        extends: UniqueMapIndexImpl::new(config),
                    }
                }
            }

            impl<E, K, C: UniqueHashMapIndexImplConfig<E, K>> UniqueHashMapIndex<E, K>
                for UniqueHashMapIndexImpl<E, K, C>
            {
            }

            impl<E, K, C: UniqueHashMapIndexImplConfig<E, K>> UniqueMapIndex<E, K>
                for UniqueHashMapIndexImpl<E, K, C>
            {
            }

            impl<E, K, C: UniqueHashMapIndexImplConfig<E, K>> MapIndex<E, K, E>
                for UniqueHashMapIndexImpl<E, K, C>
            {
            }

            impl<E, K, C: UniqueHashMapIndexImplConfig<E, K>> IndexBase<E> for UniqueHashMapIndexImpl<E, K, C> {
                fn count(&self) -> usize {
                    self.extends.count()
                }
            }
        }

        //--------------------------------------------------
        // UniqueSortedListIndexImpl

        pub mod unique_sorted_list_index_impl {
            use super::super::index_types::IndexBase;
            use super::super::index_types::MapIndex;
            use super::super::index_types::UniqueMapIndex;
            use super::super::index_types::UniqueSortedIndex;
            use super::super::index_types::UniqueSortedListIndex;
            use super::unique_map_index_impl::UniqueMapIndexImpl;
            use super::unique_map_index_impl::UniqueMapIndexImplConfig;
            use std::marker::PhantomData;

            pub trait UniqueSortedListIndexImplConfig<E, K>: UniqueMapIndexImplConfig<E, K> {}

            pub struct UniqueSortedListIndexImpl<E, K, C: UniqueSortedListIndexImplConfig<E, K>> {
                _e_placeholder: PhantomData<E>,
                _k_placeholder: PhantomData<K>,
                extends: UniqueMapIndexImpl<E, K, C>,
            }

            impl<E, K, C: UniqueSortedListIndexImplConfig<E, K>> UniqueSortedListIndexImpl<E, K, C> {
                pub fn new(config: C) -> UniqueSortedListIndexImpl<E, K, C> {
                    UniqueSortedListIndexImpl {
                        _e_placeholder: PhantomData,
                        _k_placeholder: PhantomData,
                        extends: UniqueMapIndexImpl::new(config),
                    }
                }
            }

            impl<E, K, C: UniqueSortedListIndexImplConfig<E, K>> UniqueSortedListIndex<E, K>
                for UniqueSortedListIndexImpl<E, K, C>
            {
            }

            impl<E, K, C: UniqueSortedListIndexImplConfig<E, K>> UniqueSortedIndex<E, K>
                for UniqueSortedListIndexImpl<E, K, C>
            {
            }

            impl<E, K, C: UniqueSortedListIndexImplConfig<E, K>> UniqueMapIndex<E, K>
                for UniqueSortedListIndexImpl<E, K, C>
            {
            }

            impl<E, K, C: UniqueSortedListIndexImplConfig<E, K>> MapIndex<E, K, E>
                for UniqueSortedListIndexImpl<E, K, C>
            {
            }

            impl<E, K, C: UniqueSortedListIndexImplConfig<E, K>> IndexBase<E>
                for UniqueSortedListIndexImpl<E, K, C>
            {
                fn count(&self) -> usize {
                    self.extends.count()
                }
            }
        }

        //--------------------------------------------------
        // UniqueBTreeIndexImpl

        pub mod unique_btree_index_impl {
            use super::super::index_types::IndexBase;
            use super::super::index_types::MapIndex;
            use super::super::index_types::UniqueBTreeIndex;
            use super::super::index_types::UniqueMapIndex;
            use super::super::index_types::UniqueSortedIndex;
            use super::unique_map_index_impl::UniqueMapIndexImpl;
            use super::unique_map_index_impl::UniqueMapIndexImplConfig;
            use std::marker::PhantomData;

            pub trait UniqueBTreeIndexImplConfig<E, K>: UniqueMapIndexImplConfig<E, K> {}

            pub struct UniqueBTreeIndexImpl<E, K, C: UniqueBTreeIndexImplConfig<E, K>> {
                _e_placeholder: PhantomData<E>,
                _k_placeholder: PhantomData<K>,
                extends: UniqueMapIndexImpl<E, K, C>,
            }

            impl<E, K, C: UniqueBTreeIndexImplConfig<E, K>> UniqueBTreeIndexImpl<E, K, C> {
                pub fn new(config: C) -> UniqueBTreeIndexImpl<E, K, C> {
                    UniqueBTreeIndexImpl {
                        _e_placeholder: PhantomData,
                        _k_placeholder: PhantomData,
                        extends: UniqueMapIndexImpl::new(config),
                    }
                }
            }

            impl<E, K, C: UniqueBTreeIndexImplConfig<E, K>> UniqueBTreeIndex<E, K>
                for UniqueBTreeIndexImpl<E, K, C>
            {
            }

            impl<E, K, C: UniqueBTreeIndexImplConfig<E, K>> UniqueSortedIndex<E, K>
                for UniqueBTreeIndexImpl<E, K, C>
            {
            }

            impl<E, K, C: UniqueBTreeIndexImplConfig<E, K>> UniqueMapIndex<E, K>
                for UniqueBTreeIndexImpl<E, K, C>
            {
            }

            impl<E, K, C: UniqueBTreeIndexImplConfig<E, K>> MapIndex<E, K, E>
                for UniqueBTreeIndexImpl<E, K, C>
            {
            }

            impl<E, K, C: UniqueBTreeIndexImplConfig<E, K>> IndexBase<E> for UniqueBTreeIndexImpl<E, K, C> {
                fn count(&self) -> usize {
                    self.extends.count()
                }
            }
        }

        //--------------------------------------------------
        // ManyMapIndexImpl

        pub mod many_map_index_impl {
            use super::super::index_types::IndexBase;
            use super::super::index_types::ManyMapIndex;
            use super::super::index_types::MapIndex;
            use super::map_index_impl::MapIndexImpl;
            use super::map_index_impl::MapIndexImplConfig;
            use std::marker::PhantomData;

            pub trait ManyMapIndexImplConfig<E, K, V>: MapIndexImplConfig<E, K, V> {}

            pub struct ManyMapIndexImpl<E, K, V, C: ManyMapIndexImplConfig<E, K, V>> {
                _e_placeholder: PhantomData<E>,
                _k_placeholder: PhantomData<K>,
                _v_placeholder: PhantomData<K>,
                extends: MapIndexImpl<E, K, V, C>,
            }

            impl<E, K, V, C: ManyMapIndexImplConfig<E, K, V>> ManyMapIndexImpl<E, K, V, C> {
                pub fn new(config: C) -> ManyMapIndexImpl<E, K, V, C> {
                    ManyMapIndexImpl {
                        _e_placeholder: PhantomData,
                        _k_placeholder: PhantomData,
                        _v_placeholder: PhantomData,
                        extends: MapIndexImpl::new(config),
                    }
                }
            }

            impl<E, K, V, C: ManyMapIndexImplConfig<E, K, V>> ManyMapIndex<E, K, V>
                for ManyMapIndexImpl<E, K, V, C>
            {
            }

            impl<E, K, V, C: ManyMapIndexImplConfig<E, K, V>> MapIndex<E, K, V>
                for ManyMapIndexImpl<E, K, V, C>
            {
            }

            impl<E, K, V, C: ManyMapIndexImplConfig<E, K, V>> IndexBase<E> for ManyMapIndexImpl<E, K, V, C> {
                fn count(&self) -> usize {
                    self.extends.count()
                }
            }
        }

        //--------------------------------------------------
        // ManyHashMapIndexImpl

        pub mod many_hash_map_index_impl {
            use super::super::index_types::IndexBase;
            use super::super::index_types::ManyHashMapIndex;
            use super::super::index_types::ManyMapIndex;
            use super::super::index_types::MapIndex;
            use super::many_map_index_impl::ManyMapIndexImpl;
            use super::many_map_index_impl::ManyMapIndexImplConfig;
            use std::marker::PhantomData;

            pub trait ManyHashMapIndexImplConfig<E, K, V>: ManyMapIndexImplConfig<E, K, V> {}

            pub struct ManyHashMapIndexImpl<E, K, V, C: ManyHashMapIndexImplConfig<E, K, V>> {
                _e_placeholder: PhantomData<E>,
                _k_placeholder: PhantomData<K>,
                _v_placeholder: PhantomData<K>,
                extends: ManyMapIndexImpl<E, K, V, C>,
            }

            impl<E, K, V, C: ManyHashMapIndexImplConfig<E, K, V>> ManyHashMapIndexImpl<E, K, V, C> {
                pub fn new(config: C) -> ManyHashMapIndexImpl<E, K, V, C> {
                    ManyHashMapIndexImpl {
                        _e_placeholder: PhantomData,
                        _k_placeholder: PhantomData,
                        _v_placeholder: PhantomData,
                        extends: ManyMapIndexImpl::new(config),
                    }
                }
            }

            impl<E, K, V, C: ManyHashMapIndexImplConfig<E, K, V>> ManyHashMapIndex<E, K, V>
                for ManyHashMapIndexImpl<E, K, V, C>
            {
            }

            impl<E, K, V, C: ManyHashMapIndexImplConfig<E, K, V>> ManyMapIndex<E, K, V>
                for ManyHashMapIndexImpl<E, K, V, C>
            {
            }

            impl<E, K, V, C: ManyHashMapIndexImplConfig<E, K, V>> MapIndex<E, K, V>
                for ManyHashMapIndexImpl<E, K, V, C>
            {
            }

            impl<E, K, V, C: ManyHashMapIndexImplConfig<E, K, V>> IndexBase<E>
                for ManyHashMapIndexImpl<E, K, V, C>
            {
                fn count(&self) -> usize {
                    self.extends.count()
                }
            }
        }

        //--------------------------------------------------
        // ManySortedListIndexImpl

        pub mod many_sorted_list_index_impl {
            use super::super::index_types::IndexBase;
            use super::super::index_types::ManyMapIndex;
            use super::super::index_types::ManySortedIndex;
            use super::super::index_types::ManySortedListIndex;
            use super::super::index_types::MapIndex;
            use super::many_map_index_impl::ManyMapIndexImpl;
            use super::many_map_index_impl::ManyMapIndexImplConfig;
            use std::marker::PhantomData;

            pub trait ManySortedListIndexImplConfig<E, K, V>: ManyMapIndexImplConfig<E, K, V> {}

            pub struct ManySortedListIndexImpl<E, K, V, C: ManySortedListIndexImplConfig<E, K, V>> {
                _e_placeholder: PhantomData<E>,
                _k_placeholder: PhantomData<K>,
                _v_placeholder: PhantomData<K>,
                extends: ManyMapIndexImpl<E, K, V, C>,
            }

            impl<E, K, V, C: ManySortedListIndexImplConfig<E, K, V>> ManySortedListIndexImpl<E, K, V, C> {
                pub fn new(config: C) -> ManySortedListIndexImpl<E, K, V, C> {
                    ManySortedListIndexImpl {
                        _e_placeholder: PhantomData,
                        _k_placeholder: PhantomData,
                        _v_placeholder: PhantomData,
                        extends: ManyMapIndexImpl::new(config),
                    }
                }
            }

            impl<E, K, V, C: ManySortedListIndexImplConfig<E, K, V>> ManySortedListIndex<E, K, V>
                for ManySortedListIndexImpl<E, K, V, C>
            {
            }

            impl<E, K, V, C: ManySortedListIndexImplConfig<E, K, V>> ManySortedIndex<E, K, V>
                for ManySortedListIndexImpl<E, K, V, C>
            {
            }

            impl<E, K, V, C: ManySortedListIndexImplConfig<E, K, V>> ManyMapIndex<E, K, V>
                for ManySortedListIndexImpl<E, K, V, C>
            {
            }

            impl<E, K, V, C: ManySortedListIndexImplConfig<E, K, V>> MapIndex<E, K, V>
                for ManySortedListIndexImpl<E, K, V, C>
            {
            }

            impl<E, K, V, C: ManySortedListIndexImplConfig<E, K, V>> IndexBase<E>
                for ManySortedListIndexImpl<E, K, V, C>
            {
                fn count(&self) -> usize {
                    self.extends.count()
                }
            }
        }

        //--------------------------------------------------
        // ManyBTreeIndexImpl

        pub mod many_btree_index_impl {
            use super::super::index_types::IndexBase;
            use super::super::index_types::ManyBTreeIndex;
            use super::super::index_types::ManyMapIndex;
            use super::super::index_types::ManySortedIndex;
            use super::super::index_types::MapIndex;
            use super::many_map_index_impl::ManyMapIndexImpl;
            use super::many_map_index_impl::ManyMapIndexImplConfig;
            use std::marker::PhantomData;

            pub trait ManyBTreeIndexImplConfig<E, K, V>: ManyMapIndexImplConfig<E, K, V> {}

            pub struct ManyBTreeIndexImpl<E, K, V, C: ManyBTreeIndexImplConfig<E, K, V>> {
                _e_placeholder: PhantomData<E>,
                _k_placeholder: PhantomData<K>,
                _v_placeholder: PhantomData<K>,
                extends: ManyMapIndexImpl<E, K, V, C>,
            }

            impl<E, K, V, C: ManyBTreeIndexImplConfig<E, K, V>> ManyBTreeIndexImpl<E, K, V, C> {
                pub fn new(config: C) -> ManyBTreeIndexImpl<E, K, V, C> {
                    ManyBTreeIndexImpl {
                        _e_placeholder: PhantomData,
                        _k_placeholder: PhantomData,
                        _v_placeholder: PhantomData,
                        extends: ManyMapIndexImpl::new(config),
                    }
                }
            }

            impl<E, K, V, C: ManyBTreeIndexImplConfig<E, K, V>> ManyBTreeIndex<E, K, V>
                for ManyBTreeIndexImpl<E, K, V, C>
            {
            }

            impl<E, K, V, C: ManyBTreeIndexImplConfig<E, K, V>> ManySortedIndex<E, K, V>
                for ManyBTreeIndexImpl<E, K, V, C>
            {
            }

            impl<E, K, V, C: ManyBTreeIndexImplConfig<E, K, V>> ManyMapIndex<E, K, V>
                for ManyBTreeIndexImpl<E, K, V, C>
            {
            }

            impl<E, K, V, C: ManyBTreeIndexImplConfig<E, K, V>> MapIndex<E, K, V>
                for ManyBTreeIndexImpl<E, K, V, C>
            {
            }

            impl<E, K, V, C: ManyBTreeIndexImplConfig<E, K, V>> IndexBase<E>
                for ManyBTreeIndexImpl<E, K, V, C>
            {
                fn count(&self) -> usize {
                    self.extends.count()
                }
            }
        }
    */
}
