use std::rc::Rc;
use indexes::by_name;
use super::super::model;

pub struct User<'a> {
    model: Option<model::Model<'a>>,
    iid: i64,
    props: UserProps,
}

struct UserProps {
    name: Rc<String>,
    age: i32,
}

impl<'a> User<'a> {
    pub fn name(&self) -> Rc<String> {
        self.props.name.clone()
    }

    pub fn set_name(&mut self, value: Rc<String>) {
        let keys_before = SetNameKeys::from_entity(self);
        self.props.name = value.clone();
        let keys_after = SetNameKeys::from_entity(self);
    }

    pub fn age(&self) -> i32 {
        self.props.age.clone()
    }

    pub fn set_age(&mut self, value: i32) {
        let keys_before = SetAgeKeys::from_entity(self);
        self.props.age = value.clone();
        let keys_after = SetAgeKeys::from_entity(self);
    }
}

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

pub struct UserEntities<'a> {
    indexes: UserIndexes<'a>,
}

pub struct UserIndexes<'a> {
    by_name: by_name::Index<'a>,
}

pub mod indexes {
    pub mod by_name {
        use std::rc::Rc;
        use std::cmp::Ordering;
        use std::cmp::PartialEq;
        use super::super::User;

        pub struct Key {
            name: Rc<String>,
            iid: i64,
        }

        impl Key {
            pub fn from_entity(entity: &User) -> Key {
                Key {
                    name: entity.name(),
                    iid: entity.iid,
                }
            }
        }

        impl PartialEq for Key {
            fn eq(&self, other: &Key) -> bool {
                self.name.eq(&other.name) &&
                    self.iid.eq(&other.iid)
            }
        }

        impl Eq for Key {
        }

        impl PartialOrd for Key {
            fn partial_cmp(&self, other: &Key) -> Option<Ordering> {
                let name_cmp = self.name.cmp(&other.name);
                if name_cmp != Ordering::Equal {
                    return Some(name_cmp)
                }
                let iid_cmp = self.iid.cmp(&other.iid);
                if iid_cmp != Ordering::Equal {
                    return Some(iid_cmp)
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

        pub struct Index<'a> {
            entries: Vec<IndexEntry<'a>>
        }

        impl<'a> Index<'a> {
            pub fn key_changed(entity: &'a User, old_key: &Key, new_key: &Key) {
                // FIXME - implement this
            }
        }

        struct IndexEntry<'a> {
            key: Key,
            value: &'a User<'a>,
        }
    }
}
