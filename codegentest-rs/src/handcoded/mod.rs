pub mod model {
    use super::entities::user;
    use std::cell::RefCell;
    use std::rc::Rc;
    use std::rc::Weak;

    #[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
    pub struct IID(i64);

    pub struct Model {
        pub entities: ModelEntities,
        next_iid: i64,
    }

    impl Model {
        pub fn new() -> Rc<RefCell<Model>> {
            let ret = Rc::new(RefCell::new(Model {
                entities: ModelEntities::new(),
                next_iid: 1,
            }));
            ret.borrow_mut().entities.assign_model(&ret);
            ret
        }

        pub fn generate_iid(&mut self) -> IID {
            let iid = self.next_iid;
            self.next_iid += 1;
            IID(iid)
        }
    }

    pub struct ModelEntities {
        pub model: Option<Weak<RefCell<Model>>>,
        pub user: user::UserEntities,
    }

    impl ModelEntities {
        pub fn assign_model(&mut self, model: &Rc<RefCell<Model>>) {
            self.model = Some(Rc::downgrade(model));
            self.user.assign_model(model);
        }

        pub fn new() -> ModelEntities {
            ModelEntities {
                model: None,
                user: user::UserEntities::new(),
            }
        }
    }
}

pub mod entities {
    pub mod user {
        use super::super::model;
        use indexes::by_name;
        use std::cell::{Ref, RefCell, RefMut};
        use std::cmp::Ordering;
        use std::rc::{Rc, Weak};

        #[derive(Clone)]
        pub struct User(Rc<RefCell<UserData>>);

        pub struct UserData {
            model: Weak<RefCell<model::Model>>,
            iid: model::IID,
            props: UserProps,
        }

        #[derive(Clone)]
        pub struct UserProps {
            name: Rc<String>,
            age: i32,
        }

        impl User {
            fn data(&self) -> Ref<UserData> {
                self.0.borrow()
            }

            fn data_mut(&self) -> RefMut<UserData> {
                self.0.borrow_mut()
            }

            fn model_mut(&self) -> Rc<RefCell<model::Model>> {
                // Weak<RefCell<model::Model>>
                self.data_mut().model.
                // Option<Rc<RefCell<model::Model>>>
                    upgrade().
                // Rc<RefCell<model::Model>>
                    unwrap()
            }

            pub fn iid(&self) -> model::IID {
                let data = self.data();
                data.iid
            }

            pub fn name(&self) -> Rc<String> {
                let data = self.data();
                data.props.name.clone()
            }

            pub fn set_name(&mut self, value: Rc<String>) {
                let mut data_mut = self.data_mut();
                let _keys_before = SetNameKeys::from_entity(self);
                data_mut.props.name = value.clone();
                let _keys_after = SetNameKeys::from_entity(self);
            }

            pub fn age(&self) -> i32 {
                let data = self.data();
                data.props.age
            }

            pub fn set_age(&mut self, value: &i32) {
                if self.data().props.age.cmp(&value) != Ordering::Equal {
                    let mut data_mut = self.data_mut();

                    let keys_before = SetAgeKeys::from_entity(self);
                    data_mut.props.age = value.clone();
                    let keys_after = SetAgeKeys::from_entity(self);

                    let model_ref = self.model_mut();
                    let mut model: RefMut<model::Model> = model_ref.borrow_mut();
                    let entities = &mut model.entities.user;
                    {
                        let index = &mut entities.indexes.by_name;
                        let key_before = keys_before.by_name;
                        let key_after = keys_after.by_name;
                        index.key_changed(self.clone(), &key_before, &key_after);
                    }
                }
            }
        }

        struct SetNameKeys {
            _by_name: by_name::Key,
        }

        impl SetNameKeys {
            pub fn from_entity(entity: &User) -> SetNameKeys {
                SetNameKeys {
                    _by_name: by_name::Key::from_entity(entity),
                }
            }
        }

        struct SetAgeKeys {
            by_name: by_name::Key,
        }

        impl SetAgeKeys {
            pub fn from_entity(entity: &User) -> SetAgeKeys {
                SetAgeKeys {
                    by_name: by_name::Key::from_entity(entity),
                }
            }
        }

        pub struct UserEntities {
            model: Option<Weak<RefCell<model::Model>>>,
            indexes: UserIndexes,
        }

        impl UserEntities {
            pub fn new() -> UserEntities {
                UserEntities {
                    model: None,
                    indexes: UserIndexes::new(),
                }
            }

            fn model_mut(&self) -> Rc<RefCell<model::Model>> {
                self.model.as_ref().unwrap().upgrade().unwrap()
            }

            pub fn assign_model(&mut self, model: &Rc<RefCell<model::Model>>) {
                self.model = Some(Rc::downgrade(model));
                self.indexes.assign_model(model);
            }

            pub fn create(&mut self, props: &UserProps) -> User {
                let model = self.model_mut();
                let iid = model.borrow_mut().generate_iid();
                let ret = User(Rc::new(RefCell::new(UserData {
                    model: Rc::downgrade(&model),
                    iid,
                    props: props.clone(),
                })));
                let entities = &mut model.borrow_mut().entities.user;
                {
                    let key = by_name::Key::from_entity(&ret);
                    let index = &mut entities.indexes.by_name;
                    index.add_with_key(ret.clone(), &key);
                }
                ret
            }
        }

        pub struct UserIndexes {
            model: Option<Weak<RefCell<model::Model>>>,
            by_name: by_name::Index,
        }

        impl UserIndexes {
            pub fn new() -> UserIndexes {
                UserIndexes {
                    model: None,
                    by_name: by_name::Index::new(),
                }
            }

            pub fn assign_model(&mut self, model: &Rc<RefCell<model::Model>>) {
                self.model = Some(Rc::downgrade(model));
                self.by_name.assign_model(model);
            }
        }

        pub mod indexes {
            pub mod by_name {
                use super::super::model;
                use super::super::User;
                use std::cell::RefCell;
                use std::cmp::Ordering;
                use std::cmp::PartialEq;
                use std::collections::BTreeMap;
                use std::rc::Rc;
                use std::rc::Weak;

                #[derive(Clone)]
                pub struct Key {
                    name: Rc<String>,
                    iid: model::IID,
                }

                impl Key {
                    pub fn from_entity(entity: &User) -> Key {
                        Key {
                            name: entity.name().clone(),
                            iid: entity.iid().clone(),
                        }
                    }
                }

                impl PartialEq for Key {
                    fn eq(&self, other: &Key) -> bool {
                        self.name.eq(&other.name) && self.iid.eq(&other.iid)
                    }
                }

                impl Eq for Key {}

                impl PartialOrd for Key {
                    fn partial_cmp(&self, other: &Key) -> Option<Ordering> {
                        let name_cmp = self.name.cmp(&other.name);
                        if name_cmp != Ordering::Equal {
                            return Some(name_cmp);
                        }
                        let iid_cmp = self.iid.cmp(&other.iid);
                        if iid_cmp != Ordering::Equal {
                            return Some(iid_cmp);
                        }
                        Some(Ordering::Equal)
                    }
                }

                impl Ord for Key {
                    fn cmp(&self, other: &Key) -> Ordering {
                        // FIXME - some better warning if the comparison doesn't work
                        self.partial_cmp(other).unwrap()
                    }
                }

                pub struct Index {
                    model: Option<Weak<RefCell<model::Model>>>,
                    entries: BTreeMap<Key, User>,
                }

                impl Index {
                    pub fn add_with_key(&mut self, entity: User, key: &Key) {
                        self.entries.insert(key.clone(), entity);
                    }

                    pub fn key_changed(&mut self, entity: User, key_before: &Key, key_after: &Key) {
                        self.entries.remove(key_before);
                        self.entries.insert(key_after.clone(), entity);
                    }

                    pub fn new() -> Index {
                        Index {
                            model: None,
                            entries: BTreeMap::new(),
                        }
                    }

                    pub fn assign_model(&mut self, model: &Rc<RefCell<model::Model>>) {
                        self.model = Some(Rc::downgrade(model));
                    }
                }
            }
        }
    }
}
