use std::cell::RefCell;
use std::rc::Weak;

pub struct Container {
}

pub struct Contained {
    container: Weak<RefCell<Container>>,
    str: String,
}

impl Contained {
    pub fn container(&self) -> Weak<RefCell<Container>> {
        self.container.clone()
    }

    pub fn str(&self) -> &String {
        &self.str
    }

    pub fn new(container: Weak<RefCell<Container>>, str: String) -> Contained {
        Contained {
            container: container.clone(),
            str: str.clone(),
        }
    }
}



pub mod model {
use super::entities::user;

pub struct Model {
pub entities: ModelEntities,
    }

    pub struct ModelEntities {
        pub user: user::UserEntities,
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
            iid: i64,
            props: UserProps,
        }

        #[derive(Clone)]
        struct UserProps {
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

            pub fn iid(&self) -> i64 {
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
            indexes: UserIndexes,
        }

        pub struct UserIndexes {
            by_name: by_name::Index,
        }

        pub mod indexes {
            pub mod by_name {
                use super::super::User;
                use std::cmp::Ordering;
                use std::cmp::PartialEq;
                use std::collections::BTreeMap;
                use std::rc::Rc;

                #[derive(Clone)]
                pub struct Key {
                    name: Rc<String>,
                    iid: i64,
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
                    entries: BTreeMap<Key, User>,
                }

                impl Index {
                    pub fn key_changed(&mut self, entity: User, key_before: &Key, key_after: &Key) {
                        self.entries.remove(key_before);
                        self.entries.insert(key_after.clone(), entity);
                    }
                }
            }
        }
    }
}
