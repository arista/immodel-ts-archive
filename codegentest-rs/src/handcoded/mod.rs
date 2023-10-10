pub mod model {
    use entities::user;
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

    pub mod entities {
        pub mod user {
            use super::super::super::model;
            use indexes::by_age;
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
                    if self.data().props.name.cmp(&value) != Ordering::Equal {
                        let keys_before = SetNameKeys::from_entity(self);
                        self.data_mut().props.name = value.clone();
                        let keys_after = SetNameKeys::from_entity(self);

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

                pub fn age(&self) -> i32 {
                    let data = self.data();
                    data.props.age
                }

                pub fn set_age(&mut self, value: &i32) {
                    if self.data().props.age.cmp(&value) != Ordering::Equal {
                        let keys_before = SetAgeKeys::from_entity(self);
                        self.data_mut().props.age = value.clone();
                        let keys_after = SetAgeKeys::from_entity(self);

                        let model_ref = self.model_mut();
                        let mut model: RefMut<model::Model> = model_ref.borrow_mut();
                        let entities = &mut model.entities.user;
                        {
                            let index = &mut entities.indexes.by_age;
                            let key_before = keys_before.by_age;
                            let key_after = keys_after.by_age;
                            index.key_changed(self.clone(), &key_before, &key_after);
                        }
                    }
                }
            }

            // Keys for the indexes that would be affected by changes to
            // the "name" property
            struct SetNameKeys {
                by_name: by_name::Key,
            }

            impl SetNameKeys {
                pub fn from_entity(entity: &User) -> SetNameKeys {
                    SetNameKeys {
                        by_name: by_name::Key::from_entity(entity),
                    }
                }
            }

            // Keys for the indexes that would be affected by changes to
            // the "age" property
            struct SetAgeKeys {
                by_age: by_age::Key,
            }

            impl SetAgeKeys {
                pub fn from_entity(entity: &User) -> SetAgeKeys {
                    SetAgeKeys {
                        by_age: by_age::Key::from_entity(entity),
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
                by_age: by_age::Index,
            }

            impl UserIndexes {
                pub fn new() -> UserIndexes {
                    UserIndexes {
                        model: None,
                        by_name: by_name::Index::new(),
                        by_age: by_age::Index::new(),
                    }
                }

                pub fn assign_model(&mut self, model: &Rc<RefCell<model::Model>>) {
                    self.model = Some(Rc::downgrade(model));
                    self.by_name.assign_model(model);
                    self.by_age.assign_model(model);
                }
            }

            pub mod indexes {
                pub mod by_name {
                    use super::super::model;
                    use super::super::User;
                    use std::cell::RefCell;
                    use std::cmp::PartialEq;
                    use std::collections::BTreeMap;
                    use std::rc::Rc;
                    use std::rc::Weak;

                    #[derive(Clone, PartialEq, Eq, PartialOrd, Ord)]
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

                    pub struct Index {
                        model: Option<Weak<RefCell<model::Model>>>,
                        entries: BTreeMap<Key, User>,
                    }

                    impl Index {
                        pub fn add_with_key(&mut self, entity: User, key: &Key) {
                            self.entries.insert(key.clone(), entity);
                        }

                        pub fn key_changed(
                            &mut self,
                            entity: User,
                            key_before: &Key,
                            key_after: &Key,
                        ) {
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

                pub mod by_age {
                    use super::super::model;
                    use super::super::User;
                    use std::cell::RefCell;
                    use std::cmp::PartialEq;
                    use std::collections::BTreeMap;
                    use std::rc::Rc;
                    use std::rc::Weak;

                    #[derive(Clone, PartialEq, Eq, PartialOrd, Ord)]
                    pub struct Key {
                        age: i32,
                        iid: model::IID,
                    }

                    impl Key {
                        pub fn from_entity(entity: &User) -> Key {
                            Key {
                                age: entity.age().clone(),
                                iid: entity.iid().clone(),
                            }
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

                        pub fn key_changed(
                            &mut self,
                            entity: User,
                            key_before: &Key,
                            key_after: &Key,
                        ) {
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
}

mod rcstring {
    use std::hash::Hash;
    use std::ops::Deref;
    use std::rc::Rc;

    #[derive(Clone, Hash, PartialEq, PartialOrd, Eq, Ord, Debug)]
    pub struct RcString(Rc<String>);

    impl RcString {
        // pub fn new<S: Into<String>>(value: S) -> RcString {
        //     RcString(Rc::new(value.into()))
        // }
    }

    impl Deref for RcString {
        type Target = str;
        fn deref(&self) -> &str {
            &self.0
        }
    }

    #[cfg(test)]
    mod tests {
        use super::*;
        use std::cmp::Ordering;
        use std::collections::hash_map::DefaultHasher;

        #[test]
        fn test_rccstring() {
            let rcs1 = RcString::new("a".to_owned() + "bc");
            let rcs2 = RcString::new("ab".to_owned() + "c");
            let rcs3 = RcString::new("def");

            assert_eq!(rcs1, rcs2);
            assert_ne!(rcs1, rcs3);
            assert_eq!(Ordering::Equal, rcs1.cmp(&rcs2));
            assert_eq!(Ordering::Less, rcs1.cmp(&rcs3));
            assert_eq!(Ordering::Greater, rcs3.cmp(&rcs1));

            let mut hasher = DefaultHasher::new();

            let h1 = rcs1.hash(&mut hasher);
            let h2 = rcs2.hash(&mut hasher);
            let h3 = rcs3.hash(&mut hasher);

            assert_eq!(h1, h2);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_creating() {
        let model = model::Model::new();
        /*
        let u1_props = model::entities::user::UserProps {
            name: "abc",
            age: 25,
        };
        */
    }
}
